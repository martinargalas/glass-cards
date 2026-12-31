import type { ActionConfig, HassEntity, HomeAssistant } from "../core/types";
import { MOWER_GEO } from "./home.generated";
import { EFFECTS, WORLD, demoCalendar, demoCalendarWrite, demoForecast, demoHistory, demoLogbook, demoLogged, demoStatistics, demoWeather, type DemoState } from "./world";
import { assetUrl } from "../core/liquid-gl";
import { loadEditor } from "../editor/lazy";
import { demoScheduleApi, demoScheduleWS } from "./schedules";
import { MEDIA_PLATFORMS, MEDIA_STATES, browseDemoMedia, demoMaCommand, demoMediaService } from "./media";

// the demo's Music Assistant, at its address only (http://music-assistant.demo.invalid:8095)
(globalThis as { __glassMaDemo?: unknown }).__glassMaDemo = demoMaCommand;

/**
 * Demo mode: a made-up home the cards run on, inside any Home Assistant (`demo: true`
 * on glass-dashboard) or on a web page with no HA at all. The cards get a `hass` whose
 * states are the demo home's; switching, dimming or opening anything changes those
 * states here and never reaches a real device.
 *
 *   demoHass(realHass)      the real hass with the demo home's states (in HA)
 *   demoHass()              a stand-alone one (a web page)
 *   onDemoChange(cb)        called after the demo home changed
 */

type Attrs = Record<string, any>;
type ServiceData = Record<string, any> | undefined;

const states: Record<string, HassEntity> = {};
const listeners = new Set<() => void>();
const forecastSubs = new Set<() => void>();
const startedAt = new Date().toISOString();

function put(id: string, s: DemoState, log = true) {
  const old = states[id];
  const [state, attributes = {}] = typeof s === "string" ? [s, {}] : s;
  const changed = !old || old.state !== state;
  if (old && changed && log) demoLogged(id, state);
  const at = new Date().toISOString();
  states[id] = {
    entity_id: id,
    state,
    attributes: { ...(old?.attributes ?? {}), ...attributes },
    last_changed: changed ? (old ? at : startedAt) : old.last_changed,
    last_updated: old ? at : startedAt,
  };
}
for (const [id, s] of Object.entries({ ...WORLD, ...MEDIA_STATES })) put(id, s);

let pending = 0;
function changed() {
  // several services in one tap (a scene, "switch off everything"): one update
  if (pending) return;
  pending = requestAnimationFrame(() => {
    pending = 0;
    listeners.forEach((cb) => cb());
  });
}

export function onDemoChange(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/** Change a demo entity from outside (the web demo's "busy home" button…). */
export function setDemoState(id: string, state: string, attributes: Attrs = {}) {
  put(id, [state, attributes]);
  changed();
}
let weatherKey = "";
/** The demo's weather is the one over the house behind its cards (glass-dashboard `house:`); undefined = no house, its own again. */
export function setDemoWeather(weather: string | undefined, dark = false, garden?: string) {
  const key = weather ? `${weather}|${dark}|${garden}` : "";
  if (key === weatherKey) return;
  weatherKey = key;
  for (const [id, s] of Object.entries(demoWeather(weather, dark, garden))) put(id, s, false);
  forecastSubs.forEach((push) => push());
  changed();
}
// the docs' screenshots set a state the demo can't reach by a service (an open window, an alarm going off)
(globalThis as { __glassDemoState?: unknown }).__glassDemoState = setDemoState;

const ON_OFF: Record<string, [string, string]> = {
  media_player: ["playing", "paused"],
  cover: ["open", "closed"],
  lock: ["locked", "unlocked"],
  vacuum: ["cleaning", "docked"],
  lawn_mower: ["mowing", "docked"],
};
const isOn = (s?: HassEntity) => !!s && !["off", "closed", "idle", "paused", "standby", "docked", "unlocked", "unavailable", "unknown"].includes(s.state);

function ids(data: ServiceData, target?: Attrs): string[] {
  const raw = target?.entity_id ?? data?.entity_id;
  return (Array.isArray(raw) ? raw : raw ? [raw] : []).filter((id: string) => states[id]);
}

function switchTo(id: string, on: boolean, attrs: Attrs = {}) {
  const domain = id.split(".")[0];
  const [yes, no] = ON_OFF[domain] ?? ["on", "off"];
  if (domain === "light" && on && !states[id].attributes.brightness && !attrs.brightness) attrs = { brightness: 200, ...attrs };
  if (domain === "light" && !on) attrs = { brightness: null, ...attrs };
  if (domain === "cover") attrs = { current_position: on ? 100 : 0, ...attrs };
  put(id, [on ? yes : no, attrs]);
}

/** Covers on their way: a blind takes a few seconds, as a real one, and can be stopped. */
const travels = new Map<string, number>();
function travel(id: string, target: number) {
  clearInterval(travels.get(id));
  const has = states[id].attributes.current_position !== undefined;
  // only open / close (a gate): its state alone, open or closed after a while
  let at = has ? Number(states[id].attributes.current_position) : states[id].state === "open" ? 100 : 0;
  if (Math.abs(at - target) < 1) return;
  const up = target > at;
  put(id, [up ? "opening" : "closing", {}]);
  travels.set(
    id,
    window.setInterval(() => {
      at = up ? Math.min(target, at + 5) : Math.max(target, at - 5);
      const done = at === target;
      if (done) halt(id);
      put(id, [done ? (at > 0 ? "open" : "closed") : up ? "opening" : "closing", has ? { current_position: at } : {}]);
      changed();
    }, 250),
  );
}
/** A standing desk on its way: ~4 cm a second, its height reported as it goes. */
function deskTravel(id: string, target: number) {
  clearInterval(travels.get(id));
  let at = parseFloat(states[id].state);
  if (!Number.isFinite(at) || Math.abs(at - target) < 0.5) return put(id, String(target));
  travels.set(
    id,
    window.setInterval(() => {
      at = target > at ? Math.min(target, at + 1) : Math.max(target, at - 1);
      if (at === target) halt(id);
      put(id, String(at));
      changed();
    }, 250),
  );
}
function halt(id: string) {
  clearInterval(travels.get(id));
  travels.delete(id);
}

function lightAttrs(data: Attrs): Attrs {
  const a: Attrs = {};
  if (data.brightness_pct !== undefined) a.brightness = Math.round((Number(data.brightness_pct) / 100) * 255);
  if (data.brightness !== undefined) a.brightness = Number(data.brightness);
  if (data.color_temp_kelvin !== undefined) a.color_temp_kelvin = Number(data.color_temp_kelvin);
  if (data.hs_color !== undefined) a.hs_color = data.hs_color;
  if (data.rgb_color !== undefined) a.rgb_color = data.rgb_color;
  return a;
}

/** What a service does to the demo home: the common ones, near enough to look real. */
/** H:MM:SS ↔ seconds, as timer helpers keep their lengths */
const hmsSecs = (v: unknown) => String(v ?? "0").replace(/^\+/, "").split(":").map(Number).reduce((a, n) => a * 60 + (n || 0), 0);
const secsHms = (t: number) => {
  const n = Math.max(0, Math.round(t));
  return `${Math.floor(n / 3600)}:${String(Math.floor(n / 60) % 60).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
};
const timerEnds = new Map<string, number>();
function timerService(id: string, service: string, d: Attrs) {
  const a = states[id].attributes;
  const left = () => (states[id].state === "active" ? (Date.parse(a.finishes_at) - Date.now()) / 1000 : hmsSecs(a.remaining ?? a.duration));
  const run = (secs: number, duration = a.duration) => {
    window.clearTimeout(timerEnds.get(id));
    timerEnds.set(id, window.setTimeout(() => (put(id, ["idle", { remaining: states[id].attributes.duration, finishes_at: undefined }]), changed()), secs * 1000));
    put(id, ["active", { duration, remaining: secsHms(secs), finishes_at: new Date(Date.now() + secs * 1000).toISOString() }]);
  };
  if (service === "start") {
    if (d.duration) run(hmsSecs(d.duration), secsHms(hmsSecs(d.duration)));
    else run(states[id].state === "paused" ? hmsSecs(a.remaining) : hmsSecs(a.duration));
  } else if (service === "pause" && states[id].state === "active") {
    window.clearTimeout(timerEnds.get(id));
    put(id, ["paused", { remaining: secsHms(left()), finishes_at: undefined }]);
  } else if (service === "cancel" || service === "finish") {
    window.clearTimeout(timerEnds.get(id));
    put(id, ["idle", { remaining: a.duration, finishes_at: undefined }]);
  } else if (service === "change") {
    const by = hmsSecs(d.duration) * (String(d.duration ?? "").startsWith("-") ? -1 : 1);
    if (states[id].state === "active") run(Math.max(1, left() + by));
    else if (states[id].state === "paused") put(id, ["paused", { remaining: secsHms(Math.max(1, left() + by)) }]);
  }
}

/** A calendar period's start and end (day, week from Monday, month, year), `offset` periods back. */
function calendarSpan(period: string, offset: number): [number, number] {
  const n = new Date();
  let a: Date, b: Date;
  if (period === "week") {
    a = new Date(n.getFullYear(), n.getMonth(), n.getDate() - ((n.getDay() + 6) % 7) + offset * 7);
    b = new Date(a.getFullYear(), a.getMonth(), a.getDate() + 7);
  } else if (period === "month") {
    a = new Date(n.getFullYear(), n.getMonth() + offset, 1);
    b = new Date(a.getFullYear(), a.getMonth() + 1, 1);
  } else if (period === "year") {
    a = new Date(n.getFullYear() + offset, 0, 1);
    b = new Date(a.getFullYear() + 1, 0, 1);
  } else {
    a = new Date(n.getFullYear(), n.getMonth(), n.getDate() + offset);
    b = new Date(a.getFullYear(), a.getMonth(), a.getDate() + 1);
  }
  return [a.getTime(), b.getTime()];
}

async function callService(domain: string, service: string, data?: ServiceData, target?: Attrs): Promise<unknown> {
  const list = ids(data, target);
  const d = data ?? {};
  // a scene, script or automation run: the world knows what it does
  if ((domain === "scene" || domain === "script") && (service === "turn_on" || service === "toggle")) {
    for (const id of list) {
      WORLD_EFFECTS[id]?.(d);
      // a scene's state is when it last ran
      if (domain === "scene") put(id, new Date().toISOString());
    }
    if (domain === "script" && !list.length) WORLD_EFFECTS[`${domain}.${service}`]?.(d);
    changed();
    return;
  }
  // a script that runs a list of actions (one tap, several services), as dashboards use them
  if (domain === "script" && Array.isArray(d.actions)) {
    for (const x of d.actions as Attrs[]) {
      const [dm, sv] = String(x.service ?? x.action ?? "").split(".");
      if (dm && sv) void callService(dm, sv, { ...(x.data ?? {}), ...(x.entity_id ? { entity_id: x.entity_id } : {}) }, x.target);
    }
    return;
  }
  // the demo's speakers and YouTube Music: play, group, the library's picks
  if (domain === "media_player" && demoMediaService(service, list, d, (id) => states[id], put)) {
    changed();
    return;
  }
  // a timer helper (the timer card): start, pause, cancel, +1 min – and it rings off by itself
  if (domain === "timer") {
    for (const id of list) if (states[id]) timerService(id, service, d);
    changed();
    return;
  }
  if (domain === "script" && WORLD_EFFECTS[`script.${service}`]) {
    WORLD_EFFECTS[`script.${service}`](d);
    changed();
    return;
  }
  for (const id of list) {
    const s = states[id];
    const dom = id.split(".")[0];
    switch (service) {
      case "toggle":
        switchTo(id, !isOn(s));
        break;
      case "turn_on":
        // a player switched on is on (a TV), not playing yet; off is off – not paused
        if (dom === "media_player") put(id, "on");
        else switchTo(id, true, dom === "light" ? lightAttrs(d) : {});
        break;
      case "turn_off":
        if (dom === "media_player") put(id, "off");
        else switchTo(id, false);
        break;
      case "media_play":
        put(id, "playing");
        break;
      case "media_pause":
      case "media_stop":
        put(id, "paused");
        break;
      case "media_play_pause":
        put(id, s.state === "playing" ? "paused" : "playing");
        break;
      case "open_cover":
        travel(id, 100);
        break;
      case "close_cover":
        travel(id, 0);
        break;
      case "stop_cover": {
        halt(id);
        const p = s.attributes.current_position;
        // stopped half way: open, as Home Assistant has it
        put(id, [p === undefined ? (["opening", "closing"].includes(s.state) ? "open" : s.state) : Number(p) > 0 ? "open" : "closed", {}]);
        break;
      }
      case "set_cover_position":
        travel(id, Number(d.position));
        break;
      case "set_cover_tilt_position":
        put(id, [s.state, { current_tilt_position: Number(d.tilt_position) }]);
        break;
      case "set_percentage":
        put(id, [Number(d.percentage) > 0 ? "on" : "off", { percentage: Number(d.percentage) }]);
        break;
      case "set_temperature":
        put(id, [d.hvac_mode ?? s.state, { temperature: Number(d.temperature) }]);
        break;
      case "set_hvac_mode":
        put(id, [String(d.hvac_mode), {}]);
        break;
      case "set_preset_mode":
        put(id, [s.state, { preset_mode: d.preset_mode }]);
        break;
      case "set_fan_mode":
        put(id, [s.state, { fan_mode: d.fan_mode }]);
        break;
      case "set_swing_mode":
        put(id, [s.state, { swing_mode: d.swing_mode }]);
        break;
      case "set_operation_mode":
        put(id, [String(d.operation_mode), {}]);
        break;
      case "set_value":
        // a desk's height (a number in cm): on its way, a few cm a second, as a real one
        if (s.attributes.unit_of_measurement === "cm" && id.includes("desk")) deskTravel(id, Number(d.value));
        else put(id, String(d.value));
        break;
      case "increment":
      case "decrement": {
        // a number helper (the period bar's back / forward): one step, within its limits
        const step = Number(s.attributes.step ?? 1);
        const v = parseFloat(s.state) + (service === "increment" ? step : -step);
        const min = s.attributes.min ?? -Infinity;
        const max = s.attributes.max ?? Infinity;
        put(id, String(Math.min(max, Math.max(min, v))));
        break;
      }
      case "select_option":
        put(id, String(d.option));
        WORLD_EFFECTS[`${id}=${d.option}`]?.(d);
        break;
      case "select_next":
      case "select_previous": {
        const opts: string[] = s.attributes.options ?? [];
        const i = opts.indexOf(s.state) + (service === "select_next" ? 1 : -1);
        put(id, opts[(i + opts.length) % opts.length] ?? s.state);
        break;
      }
      case "set_datetime":
        put(id, String(d.datetime ?? d.time ?? d.date));
        break;
      case "lock":
        put(id, "locked");
        break;
      case "unlock":
      case "open":
        put(id, dom === "lock" ? "unlocked" : s.state);
        break;
      case "start":
      case "start_mowing":
        put(id, dom === "vacuum" ? "cleaning" : "mowing");
        break;
      case "pause":
        put(id, "paused");
        break;
      case "return_to_base":
      case "dock":
        put(id, "returning");
        setTimeout(() => {
          put(id, "docked");
          changed();
        }, 4000);
        break;
      // an alarm as a real one: away and night give 10 s to leave (a countdown on the card), home
      // arms at once; any code disarms it
      case "alarm_arm_home":
        put(id, ["armed_home", { arm_mode: "armed_home", next_state: null, delay: null }]);
        break;
      case "alarm_arm_away":
      case "alarm_arm_night": {
        const mode = service === "alarm_arm_away" ? "armed_away" : "armed_night";
        put(id, ["arming", { arm_mode: mode, next_state: mode, delay: 10 }]);
        const at = states[id].last_changed;
        setTimeout(() => {
          if (states[id]?.state !== "arming" || states[id].last_changed !== at) return;
          put(id, [mode, { next_state: null, delay: null }]);
          changed();
        }, 10000);
        break;
      }
      case "alarm_disarm":
        put(id, ["disarmed", { arm_mode: null, next_state: null, delay: null }]);
        break;
      case "trigger":
        break;
      default:
        WORLD_EFFECTS[`${domain}.${service}`]?.(d);
    }
    // the purifier's airflow follows its speed (none while off)
    if (id === "fan.air_purifier" || id === "fan.bedroom_purifier") airflow();
    if (id === "switch.gaming_pc") pcPower();
    // a switch the world follows (an espresso machine switched on heats up)
    if (dom === "switch" && states[id]?.state !== s.state) WORLD_EFFECTS[`${id}=${states[id].state}`]?.(d);
  }
  if (!list.length) WORLD_EFFECTS[`${domain}.${service}`]?.(d);
  changed();
}

/** The demo PC's power draw: a boot spike, then an idle desktop wandering 90–160 W while on; nothing while off. */
let pcTimer: number | undefined;
function pcPower() {
  const id = "sensor.gaming_pc_power";
  clearInterval(pcTimer);
  if (!states[id]) return;
  const net = (on: boolean) => {
    if (states["sensor.gaming_pc_download"]) put("sensor.gaming_pc_download", on ? (0.4 + Math.random() * 6).toFixed(1) : "0");
    if (states["sensor.gaming_pc_upload"]) put("sensor.gaming_pc_upload", on ? (0.1 + Math.random() * 1.2).toFixed(1) : "0");
  };
  if (states["switch.gaming_pc"]?.state !== "on") return (net(false), put(id, "0"));
  put(id, "212");
  net(true);
  pcTimer = window.setInterval(() => {
    if (states["switch.gaming_pc"]?.state !== "on") return (clearInterval(pcTimer), net(false), put(id, "0"), changed());
    put(id, String(Math.round(90 + Math.random() * 70)));
    net(true);
    changed();
  }, 3000);
}

/** The Mac mini's network: a few MB/s wandering every 3 s (the PC's follows its power – pcPower). */
let netTimer: number | undefined;
function networkTicker() {
  if (netTimer !== undefined) return;
  if (states["switch.gaming_pc"]?.state === "on") pcPower();
  netTimer = window.setInterval(() => {
    if (states["sensor.mac_mini_download"]) put("sensor.mac_mini_download", (6 + Math.random() * 16).toFixed(1));
    if (states["sensor.mac_mini_upload"]) put("sensor.mac_mini_upload", (1.2 + Math.random() * 4).toFixed(1));
    changed();
  }, 3000);
}

/** The demo thermostats' rooms: heating or cooling pulls the room's temperature towards the set point, 0.1° every 8 s; there it wanders a little. */
let roomTimer: number | undefined;
function roomTicker() {
  if (roomTimer !== undefined) return;
  roomTimer = window.setInterval(() => {
    let any = false;
    for (const [id, st] of Object.entries(states)) {
      if (!id.startsWith("climate.") || st.state === "off" || st.state === "unavailable") continue;
      const now = Number(st.attributes.current_temperature);
      const target = Number(st.attributes.temperature);
      if (!Number.isFinite(now) || !Number.isFinite(target)) continue;
      const d = target - now;
      const step = Math.abs(d) < 0.05 ? (Math.random() < 0.5 ? -0.1 : 0.1) : Math.sign(d) * 0.1;
      put(id, [st.state, { current_temperature: Math.round((now + step) * 10) / 10 }]);
      any = true;
    }
    if (any) changed();
  }, 8000);
}

/** The demo purifiers' airflow (m³/h): up to 300 at full speed, nothing while off. */
function airflow() {
  for (const [fan, sensor] of [
    ["fan.air_purifier", "sensor.air_purifier_airflow"],
    ["fan.bedroom_purifier", "sensor.bedroom_purifier_airflow"],
  ]) {
    const f = states[fan];
    if (!f || !states[sensor]) continue;
    const on = f.state === "on";
    put(sensor, String(on ? Math.round((3 * Number(f.attributes.percentage ?? 0)) / 10) * 10 : 0));
  }
}

/**
 * Side effects the world defines for scenes, scripts and helpers ("movie scene" dims
 * the lights and closes the blinds) – world.ts keeps them, so this file stays generic.
 */
const WORLD_EFFECTS: Record<string, (data: Attrs) => void> = Object.fromEntries(
  Object.entries(EFFECTS).map(([k, fn]) => [
    k,
    (data: Attrs) => fn({ set: put, get: (id: string) => states[id], data, later: (ms: number, then: () => void) => window.setTimeout(() => (then(), changed()), ms) }),
  ]),
);

/**
 * The demo's own pictures (`glass:demo/…`, beside the bundle) as addresses: Home Assistant's
 * picture card shows the cameras' views and events, and it knows no `glass:`.
 */
function bundledFiles(node: unknown): unknown {
  if (typeof node === "string") return /^glass:demo\/[\w.-]+$/.test(node) ? assetUrl(node) : node;
  if (Array.isArray(node)) return node.map(bundledFiles);
  if (node && typeof node === "object") return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, bundledFiles(v)]));
  return node;
}

/** A card's action (tap, hold…) in demo mode: run here instead of by HA's frontend. */
function runAction(action: ActionConfig, entity?: string): boolean {
  switch (action.action) {
    case "toggle":
      if (entity) void callService(entity.split(".")[0], "toggle", { entity_id: entity });
      return true;
    case "perform-action":
    case "call-service": {
      const svc = String(action.perform_action ?? action.service ?? "");
      const [domain, service] = svc.split(".");
      if (domain && service) void callService(domain, service, action.data ?? action.service_data, action.target);
      return true;
    }
    case "more-info":
      // no dialog for a made-up entity
      return true;
    default:
      // navigate, url, assist… are fine for HA's frontend to run
      return false;
  }
}

/** The sun for the demo: the real one in HA, else the website's day / night (dark mode), else
 *  by the clock (up 7–19). */
function sun(real?: HassEntity, dark?: boolean): HassEntity {
  if (real) return real;
  const h = dark === undefined ? new Date().getHours() : dark ? 22 : 12;
  const at = (hour: number, dayOffset = 0) => {
    const d = new Date();
    d.setDate(d.getDate() + dayOffset);
    d.setHours(hour, 0, 0, 0);
    return d.toISOString();
  };
  const up = h >= 7 && h < 19;
  return {
    entity_id: "sun.sun",
    state: up ? "above_horizon" : "below_horizon",
    attributes: {
      next_rising: at(7, h >= 7 ? 1 : 0),
      next_setting: at(19, h >= 19 ? 1 : 0),
      elevation: up ? 35 : -12,
      azimuth: 90 + ((h - 6) / 12) * 180,
      rising: h < 13,
      friendly_name: "Sun",
    },
    last_changed: startedAt,
    last_updated: startedAt,
  };
}

const fmtNumber = (v: string, lang: string) => {
  const n = Number(v);
  return Number.isFinite(n) ? n.toLocaleString(lang, { maximumFractionDigits: 1 }) : v;
};

/** HA's own formatting where there is one (in HA), else a plain one (web page). */
function formatter(base: Partial<HomeAssistant> | undefined, lang: string) {
  if (base?.formatEntityState) return base.formatEntityState.bind(base);
  const words: Record<string, string> = {
    on: "On", off: "Off", home: "Home", not_home: "Away", open: "Open", closed: "Closed", playing: "Playing", paused: "Paused", idle: "Idle", docked: "Docked",
    "clear-night": "Clear", cloudy: "Cloudy", fog: "Fog", hail: "Hail", lightning: "Lightning", "lightning-rainy": "Thunderstorm", partlycloudy: "Partly cloudy",
    pouring: "Pouring", rainy: "Rainy", snowy: "Snowy", "snowy-rainy": "Sleet", sunny: "Sunny", windy: "Windy", "windy-variant": "Windy",
  };
  return (s: HassEntity, state = s.state) => {
    const unit = s.attributes.unit_of_measurement;
    const v = unit ? fmtNumber(state, lang) : (words[state] ?? state.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()));
    return unit ? `${v} ${unit}` : v;
  };
}

/** The demo home's floors: a room card names its own (`floor`), whatever floors Home Assistant has. */
const FLOORS = {
  ground_floor: { floor_id: "ground_floor", name: "Ground floor", level: 0, icon: null },
  first_floor: { floor_id: "first_floor", name: "First floor", level: 1, icon: null },
  outside: { floor_id: "outside", name: "Outside", level: null, icon: "mdi:tree-outline" },
};

/**
 * The cards' hass in demo mode. With a real hass (inside HA) everything that is not a
 * card's business – the user, the theme, the language, the dashboards – stays HA's own;
 * the states, services, history, forecast and calendars are the demo home's.
 */
export function demoHass(base?: Partial<HomeAssistant>): HomeAssistant & { demo: { action: typeof runAction } } {
  networkTicker();
  roomTicker();
  const lang = base?.locale?.language ?? base?.language ?? navigator.language?.slice(0, 2) ?? "en";
  // the demo home's entities; anything else a dashboard names (a real alarm, cameras) is Home
  // Assistant's own – a demo dashboard can mix in real devices
  const all: Record<string, HassEntity> = { ...(base?.states ?? {}), ...states, "sun.sun": sun(base?.states?.["sun.sun"], base?.states ? undefined : base?.themes?.darkMode) };
  const realConn = base?.connection as any;
  const connection = {
    subscribeMessage: async (cb: (m: unknown) => void, msg: Record<string, unknown>) => {
      if (msg.type === "weather/subscribe_forecast" && states[String(msg.entity_id)]) {
        const push = () => cb({ type: msg.forecast_type, forecast: demoForecast(String(msg.forecast_type)) });
        push();
        forecastSubs.add(push);
        return async () => void forecastSubs.delete(push);
      }
      return realConn?.subscribeMessage ? realConn.subscribeMessage(cb, msg) : async () => {};
    },
  };
  // the registry: the demo's speakers come from the demo's own integrations (its Sonos, its Cast), whatever Home
  // Assistant has under the same ids – they group only with each other, never with a real speaker
  const baseEnts = ((base as { entities?: Record<string, Record<string, unknown>> } | undefined)?.entities ?? {}) as Record<string, Record<string, unknown>>;
  const entities = { ...baseEnts };
  for (const [id, platform] of Object.entries(MEDIA_PLATFORMS)) entities[id] = { ...(baseEnts[id] ?? {}), entity_id: id, platform };
  return {
    ...(base as HomeAssistant),
    ...({ entities, floors: { ...(base as { floors?: object } | undefined)?.floors, ...FLOORS } } as unknown as Partial<HomeAssistant>),
    states: all,
    language: base?.language ?? lang,
    locale: base?.locale ?? { language: lang, number_format: "language", time_format: "language" },
    themes: base?.themes ?? { darkMode: matchMedia?.("(prefers-color-scheme: dark)").matches ?? false },
    config: { latitude: 50.08, longitude: 14.43, time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone, unit_system: { temperature: "°C" }, ...(base?.config ?? {}) },
    user: base?.user ?? { id: "demo", name: "Demo", is_admin: false },
    connection: connection as HomeAssistant["connection"],
    formatEntityState: formatter(base, lang),
    localize: base?.localize ?? ((k: string) => k),
    // a service for real entities only (not the demo's) goes to Home Assistant
    callService: async (domain: string, service: string, data?: ServiceData, target?: Attrs, notifyOnError?: boolean, returnResponse?: boolean) => {
      const raw = target?.entity_id ?? data?.entity_id;
      const named = (Array.isArray(raw) ? raw : raw ? [raw] : []) as string[];
      // a real entity's service: as asked (a search's answer comes back with returnResponse)
      if (base?.callService && named.length && named.every((id) => !states[id]))
        return (base.callService as any)(domain, service, data, target, notifyOnError, returnResponse);
      return callService(domain, service, data, target);
    },
    callWS: async <T>(msg: Record<string, unknown>): Promise<T> => {
      const sched = demoScheduleWS(msg);
      if (sched) return sched.result as T;
      if (msg.type === "history/history_during_period") {
        const list = (msg.entity_ids as string[]) ?? [];
        const start = Date.parse(String(msg.start_time));
        const out: Record<string, { s: string; lu: number }[]> = {};
        for (const id of list) {
          const st = states[id];
          if (!st) continue;
          // with attributes (a climate's room temperature over the day): the history of a sensor at its value
          const cur = Number(st.attributes.current_temperature);
          if (msg.no_attributes === false && id.startsWith("climate.") && Number.isFinite(cur))
            (out as Record<string, unknown[]>)[id] = demoHistory(`${id}_temperature`, { ...st, state: String(cur), attributes: {} }, start, Date.now()).map((p) => ({
              ...p,
              a: { current_temperature: Number(p.s) },
            }));
          else out[id] = demoHistory(id, st, start, Date.now());
        }
        // ids that are not the demo's (a real device mixed in) go to HA
        const rest = list.filter((id) => !states[id]);
        if (rest.length && base?.callWS) Object.assign(out, await base.callWS<typeof out>({ ...msg, entity_ids: rest }).catch(() => ({})));
        return out as T;
      }
      if (msg.type === "logbook/get_events") return demoLogbook((msg.entity_ids as string[]) ?? [], Date.parse(String(msg.start_time)) / 1000) as T;
      // one value over a calendar period (a status bar's "Over a period"): from the demo's statistics
      if (msg.type === "recorder/statistic_during_period" && states[String(msg.statistic_id)]) {
        const id = String(msg.statistic_id);
        const cal = (msg.calendar ?? { period: "day" }) as { period: string; offset?: number };
        const [start, end] = calendarSpan(cal.period, cal.offset ?? 0);
        const rows = demoStatistics(id, states[id], start, Math.min(end, Date.now()), cal.period === "day" ? "hour" : "day");
        const out: Record<string, number | null> = {};
        for (const t of (msg.types as string[]) ?? ["change"]) {
          if (!rows.length) out[t] = null;
          else if (t === "change") out[t] = rows.reduce((x, r) => x + r.change, 0);
          else if (t === "max") out[t] = Math.max(...rows.map((r) => r.max));
          else if (t === "min") out[t] = Math.min(...rows.map((r) => r.min));
          else if (t === "mean") out[t] = rows.reduce((x, r) => x + r.mean, 0) / rows.length;
        }
        return out as T;
      }
      if (msg.type === "recorder/statistics_during_period") {
        const ids = (msg.statistic_ids as string[]) ?? [];
        const out: Record<string, unknown> = Object.fromEntries(
          ids.filter((id) => states[id]).map((id) => [id, demoStatistics(id, states[id], Date.parse(String(msg.start_time)), msg.end_time ? Date.parse(String(msg.end_time)) : Date.now(), String(msg.period ?? "hour"))]),
        );
        // a real meter mixed in (an inverter's totals): Home Assistant's own statistics
        const rest = ids.filter((id) => !states[id]);
        if (rest.length && base?.callWS) Object.assign(out, await base.callWS<typeof out>({ ...msg, statistic_ids: rest }).catch(() => ({})));
        return out as T;
      }
      // the demo's YouTube Music library
      if (msg.type === "media_player/browse_media") {
        const node = browseDemoMedia(msg);
        if (node) return node as T;
      }
      // the calendar view adds, changes and deletes the demo calendars' events
      if (typeof msg.type === "string" && msg.type.startsWith("calendar/event/") && states[String(msg.entity_id)]) return demoCalendarWrite(msg) as T;
      // the demo's pop-ups: HA's own copy when it has one (edited in Dashboard Studio), else the bundled one
      // the mower's lawn (glass-room-map asks Mammotion for it); no job on, so no route yet
      if (msg.type === "call_service" && msg.domain === "mammotion") {
        const empty = { type: "FeatureCollection", features: [] };
        return { response: msg.service === "get_geojson" ? structuredClone(MOWER_GEO) : empty } as T;
      }
      // any demo's pop-ups (glass-demo-popups, glass-demo-latest-popups, a kept copy's)
      if (msg.type === "lovelace/config" && typeof msg.url_path === "string" && /^glass-demo(-[\w-]+)?-popups$/.test(msg.url_path)) {
        const own = base?.callWS ? await base.callWS<T>(msg).catch(() => undefined) : undefined;
        // (the bundled ones come with the editor's file)
        const cfg = own ?? structuredClone((await loadEditor()).bundledPopups(msg.url_path));
        if (!cfg) throw Object.assign(new Error("No such dashboard"), { code: "config_not_found" });
        return bundledFiles(cfg) as T;
      }
      if (!base?.callWS) throw Object.assign(new Error("Not available in the demo"), { code: "not_found" });
      return base.callWS<T>(msg);
    },
    callApi: async <T>(method: "GET" | "POST", path: string, data?: Record<string, unknown>): Promise<T> => {
      const auto = demoScheduleApi(method, path, data);
      if (auto) return auto.result as T;
      const m = /^calendars\/([^?]+)\?start=([^&]+)&end=(.+)$/.exec(path);
      if (m && states[decodeURIComponent(m[1])]) return demoCalendar(decodeURIComponent(m[1]), Date.parse(decodeURIComponent(m[2])), Date.parse(decodeURIComponent(m[3]))) as T;
      // HA's REST history (apexcharts-card): one list of full states per entity
      const h = /^history\/period(?:\/([^?]+))?\?(.*)$/.exec(path);
      if (h) {
        const q = new URLSearchParams(h[2]);
        const ids = (q.get("filter_entity_id") ?? "").split(",").filter((id) => all[id]);
        const start = h[1] ? Date.parse(decodeURIComponent(h[1])) : Date.now() - 86400000;
        const end = q.get("end_time") ? Date.parse(q.get("end_time")!) : Date.now();
        return ids.map((id) =>
          demoHistory(id, all[id], start, end).map((p) => {
            const at = new Date(p.lu * 1000).toISOString();
            return { entity_id: id, state: p.s, attributes: all[id].attributes, last_changed: at, last_updated: at };
          }),
        ) as T;
      }
      if (!base?.callApi) return [] as T;
      return base.callApi<T>(method, path, data);
    },
    demo: { action: runAction },
  };
}
