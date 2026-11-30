import type { HassEntity } from "../core/types";
import { HISTORY, HOME } from "./home.generated";

/**
 * The demo home: Alex and Sam, six rooms, a heat pump, solar panels with a battery, a
 * washing machine, a robot vacuum and a lawn mower. Every name is made up – the same
 * home runs the web site's live demo and the demo dashboard inside Home Assistant
 * (examples/demo.yaml), so what the docs show is what you get.
 */

/** A state, or a state with its attributes. */
export type DemoState = string | [string, Record<string, any>];

const iso = (minutesFromNow: number) => new Date(Date.now() + minutesFromNow * 60000).toISOString();

/** A person's picture: initials on a soft gradient, no photo of anyone real. */
function avatar(initials: string, from: string, to: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="96" height="96" fill="url(#g)"/><text x="48" y="60" font-family="system-ui,sans-serif" font-size="38" font-weight="600" fill="white" text-anchor="middle">${initials}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/**
 * What's going on in the demo home right now – a lively evening rather than the quiet
 * moment the snapshot happened to catch (examples/demo.yaml shows these first).
 */
// day (7–19, as the demo's sun) or night: the light outside and the blinds follow it
const hourNow = new Date().getHours();
const daytime = hourNow >= 7 && hourNow < 19;
// the light outside: rising to a sunny afternoon's 60 klx
const lux = daytime ? Math.round(60000 * Math.sin(((hourNow + 0.5 - 7) / 12) * Math.PI)) : 0;
const blindAt = (name: string, position: number, tilt: number): DemoState => [
  position > 0 ? "open" : "closed",
  { friendly_name: name, current_position: position, current_tilt_position: tilt, device_class: "blind", supported_features: 255 },
];

const LIVE: Record<string, DemoState> = {
  "person.alex": ["home", { friendly_name: "Alex", entity_picture: avatar("A", "#7aa7ff", "#5161d6") }],
  "person.sam": ["Work", { friendly_name: "Sam", entity_picture: avatar("S", "#ffb37a", "#e0617d") }],
  "zone.work": ["0", { friendly_name: "Work", icon: "mdi:briefcase" }],
  "sensor.alex_phone_battery": ["82", { unit_of_measurement: "%", device_class: "battery" }],
  "sensor.alex_phone_battery_state": "charging",
  "sensor.sam_phone_battery": ["46", { unit_of_measurement: "%", device_class: "battery" }],
  "sensor.sam_phone_battery_state": "discharging",
  "media_player.apple_tv_4k": ["playing", { friendly_name: "Living room TV", media_title: "A nature documentary", app_name: "TV" }],
  "media_player.office": ["playing", { friendly_name: "Kitchen speaker", media_title: "Morning jazz", media_artist: "Radio" }],
  "sensor.washer_machine_state": ["run", { friendly_name: "Washer" }],
  "sensor.washer_job_state": ["rinse", { friendly_name: "Washer job" }],
  "sensor.washer_remaining_time": ["0:42", { friendly_name: "Washer time left" }],
  "sensor.washer_completion_time": [iso(42), { device_class: "timestamp", friendly_name: "Washer done at" }],
  "binary_sensor.washer_power": ["on", { friendly_name: "Washer power" }],
  "binary_sensor.heat_pump_compressor": ["on", { friendly_name: "Compressor" }],
  "sensor.glass_notifications": [
    "1",
    {
      friendly_name: "Notifications",
      notes: [
        { id: "window_open", level: "warning", title: "Window open", icon: "mdi:window-open-variant", time: Date.now() / 1000 - 1500 },
      ],
    },
  ],
  // the sun in the shading azimuth by day: the office and the kids' room shaded, the balcony open
  "sensor.sun_sensor_luminance": [String(lux), { friendly_name: "Sun sensor luminance", unit_of_measurement: "lx", device_class: "illuminance", state_class: "measurement" }],
  "sensor.blinds_shading_level": [daytime ? "mid" : "open", { friendly_name: "Blinds shading level" }],
  "sensor.blinds_target_tilt": [daytime ? "45" : "100", { friendly_name: "Blinds target tilt", unit_of_measurement: "%" }],
  "cover.office": blindAt("Office", 0, daytime ? 45 : 0),
  "cover.kids_room": blindAt("Kids room", 0, daytime ? 45 : 0),
  "cover.balcony": blindAt("Balcony", 100, 100),
  // a gate that only opens and closes (no position), and can be stopped
  "cover.gate": ["closed", { friendly_name: "Gate", device_class: "gate", supported_features: 1 | 2 | 8 }],
  // the weather now: what the forecast (demoForecast) starts with, by day or night
  "weather.home": [new Date().getHours() >= 7 && new Date().getHours() < 19 ? "partlycloudy" : "clear-night", { friendly_name: "Home", temperature: 14.6, temperature_unit: "°C", humidity: 64, pressure: 1016, pressure_unit: "hPa", wind_speed: 14, wind_speed_unit: "km/h", wind_bearing: 240, apparent_temperature: 13.2, cloud_coverage: 45, supported_features: 3 }],
  "sensor.heat_pump_outside_temperature": ["14.8", { unit_of_measurement: "°C", device_class: "temperature", state_class: "measurement", friendly_name: "Outside" }],
  // an air conditioner (the dial thermostat's modes: cooling, heating, the fan alone)
  // the device tiles' demo: an air purifier, a dishwasher mid-cycle, the living room's TV
  "fan.air_purifier": ["on", { friendly_name: "Air purifier", percentage: 60, percentage_step: 10, preset_modes: ["auto", "sleep"], supported_features: 1 }],
  "switch.dishwasher": ["on", { friendly_name: "Dishwasher", icon: "mdi:dishwasher" }],
  "sensor.dishwasher_progress": ["62", { friendly_name: "Dishwasher progress", unit_of_measurement: "%" }],
  "sensor.dishwasher_remaining": ["38", { friendly_name: "Dishwasher time left", unit_of_measurement: "min", device_class: "duration" }],
  "media_player.living_room_tv": ["on", { friendly_name: "Living room TV", volume_level: 0.18, source: "Netflix", supported_features: 21437 }],
  "climate.living_room_ac": [
    "cool",
    {
      friendly_name: "Air conditioner",
      hvac_modes: ["off", "cool", "heat", "fan_only", "auto"],
      hvac_action: "cooling",
      current_temperature: 23.5,
      temperature: 21,
      min_temp: 16,
      max_temp: 30,
      target_temp_step: 0.5,
      supported_features: 1 | 128 | 256,
    },
  ],
};

export const WORLD: Record<string, DemoState> = { ...HOME, ...LIVE };
// the family calendar a local one (add, change, delete), utilities as Google's (add, delete)
{
  const fam = WORLD["calendar.family"];
  if (Array.isArray(fam)) WORLD["calendar.family"] = [fam[0], { ...fam[1], supported_features: 7 }];
}

type Ctx = { set: (id: string, s: DemoState) => void; get: (id: string) => HassEntity | undefined; data: Record<string, any> };

const lights = (ctx: Ctx, list: [string, number][]) => {
  for (const [id, b] of list) ctx.set(id, b ? ["on", { brightness: b }] : ["off", { brightness: null }]);
};
const scene = (room: string, levels: Record<string, number>) => (ctx: Ctx) => lights(ctx, [[`light.${room}`, levels[room] ?? 0]]);
const blind = (room: string, cover: string) => ({
  [`script.open_blinds_${room}`]: (ctx: Ctx) => ctx.set(cover, ["open", { current_position: 100 }]),
  [`script.close_blinds_${room}`]: (ctx: Ctx) => ctx.set(cover, ["closed", { current_position: 0 }]),
  [`script.tilt_blinds_${room}_min`]: (ctx: Ctx) => ctx.set(cover, ["open", { current_tilt_position: 20 }]),
  [`script.tilt_blinds_${room}_mid`]: (ctx: Ctx) => ctx.set(cover, ["open", { current_tilt_position: 50 }]),
  [`script.tilt_blinds_${room}_max`]: (ctx: Ctx) => ctx.set(cover, ["open", { current_tilt_position: 90 }]),
});
const kitchenPreset = (upper: boolean, lower: boolean) => (ctx: Ctx) => {
  ctx.set("binary_sensor.kitchen_lights_upper_on", upper ? "on" : "off");
  ctx.set("binary_sensor.kitchen_lights_lower_on", lower ? "on" : "off");
  ctx.set("binary_sensor.kitchen_lights_all_on", upper && lower ? "on" : "off");
  ctx.set("binary_sensor.kitchen_lights_off_on", !upper && !lower ? "on" : "off");
  ctx.set("binary_sensor.kitchen_lights_any_on", upper || lower ? "on" : "off");
  ctx.set("light.kitchen_led", upper || lower ? ["on", { brightness: 200 }] : "off");
};

/** What scenes, scripts and helpers do in the demo home. */
export const EFFECTS: Record<string, (ctx: Ctx) => void> = {
  ...Object.fromEntries(
    (["living_room", "kitchen", "hallway"] as const).flatMap((room) => [
      [`scene.${room}_relax`, scene(room, { [room]: 110 })],
      [`scene.${room}_read`, scene(room, { [room]: 230 })],
      [`scene.${room}_concentrate`, scene(room, { [room]: 255 })],
      [`scene.${room}_natural_light`, scene(room, { [room]: 190 })],
      [`scene.${room}_nightlight`, scene(room, { [room]: 18 })],
    ]),
  ),
  ...blind("office", "cover.office"),
  ...blind("kids", "cover.kids_room"),
  ...blind("bedroom", "cover.balcony"),
  "select.kitchen_led_preset=Lights off": kitchenPreset(false, false),
  "select.kitchen_led_preset=Upper light": kitchenPreset(true, false),
  "select.kitchen_led_preset=Lower light": kitchenPreset(false, true),
  "select.kitchen_led_preset=All lights": kitchenPreset(true, true),
  "script.kids_radio_button_toggle": (ctx) => ctx.set("input_boolean.kids_radio", ctx.get("input_boolean.kids_radio")?.state === "on" ? "off" : "on"),
  "script.kids_bedtime": (ctx) => {
    const v = ctx.data.volba ?? ctx.data.choice;
    const on = v === "both" ? true : v === "off" ? false : !(ctx.get("input_boolean.kids_radio")?.state === "on" || ctx.get("input_boolean.star_projector")?.state === "on");
    ctx.set("input_boolean.kids_radio", on ? "on" : "off");
    ctx.set("input_boolean.star_projector", on ? "on" : "off");
  },
  "script.bathroom_lights_toggle": (ctx) => {
    const ids = ["switch.switch", "switch.switch_switch1", "switch.switch_switch2"];
    const on = !ids.some((id) => ctx.get(id)?.state === "on");
    for (const id of ids) ctx.set(id, on ? "on" : "off");
  },
  "script.vacuum_and_mop": (ctx) => {
    ctx.set("vacuum.vacuum", "cleaning");
    ctx.set("vacuum.mop", "cleaning");
  },
  "script.mower_pause": (ctx) => ctx.set("lawn_mower.mower", "paused"),
  "script.mower_unpause": (ctx) => ctx.set("lawn_mower.mower", "mowing"),
};

/* ── Made-up history, forecast and calendar ─────────────────────────────── */

/** A repeatable pseudo-random number for a name and a step, so a reload draws the same lines. */
function noise(seed: string, i: number) {
  let h = 2166136261;
  for (const ch of `${seed}:${i}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return ((h >>> 0) % 1000) / 1000;
}

/**
 * History for the cards' graphs: numbers drift around their current value with the day
 * (warmer in the afternoon), switches go on and off now and then; it ends at the state now.
 */
export function demoHistory(id: string, now: HassEntity, start: number, end: number): { s: string; lu: number }[] {
  const out: { s: string; lu: number }[] = [];
  // a few sensors have their real past (the heating pop-up's graphs): it ends now
  const real = HISTORY[id];
  if (real) {
    const first = real.findIndex(([ago]) => end - ago * 1000 >= start);
    for (const [ago, s] of real.slice(first < 0 ? -1 : Math.max(0, first - 1))) out.push({ s, lu: Math.max(start, end - ago * 1000) / 1000 });
    out.push({ s: now.state, lu: end / 1000 });
    return out;
  }
  const step = 10 * 60000;
  const value = parseFloat(now.state);
  const numeric = Number.isFinite(value);
  const outside = /outdoor|outside/.test(id);
  // a meter (kWh since ever) only grows: back in time it was lower, by a day's worth
  if (numeric && now.attributes.state_class === "total_increasing") {
    // what it adds in each step: solar with the sun, a home's use with its morning and evening
    // peaks – never less than nothing, so a chart of the differences reads like a real day
    const solar = /pv|solar|generation|production|export/.test(id);
    const rate = (t: number, i: number) => {
      const h = new Date(t).getHours() + new Date(t).getMinutes() / 60;
      const shape = solar ? Math.max(0, Math.sin(((h - 6) / 14) * Math.PI)) ** 1.4 : 0.3 + 0.55 * Math.exp(-(((h - 7.5) / 1.3) ** 2)) + 0.9 * Math.exp(-(((h - 19) / 2) ** 2));
      return shape * (0.85 + noise(id, i) * 0.3);
    };
    // a day's worth as a real home: about 22 kWh used, 30 kWh made on a sunny day
    let perDay = 0;
    for (let m = 0; m < 1440; m += 10) perDay += rate(new Date(start).setHours(0, m, 0, 0), 0) / 0.85 / 1.15;
    const k = ((solar ? 30 : 22) / perDay) * (step / 600000);
    const times: number[] = [];
    for (let t = start; t < end; t += step) times.push(t);
    let left = 0;
    const back: number[] = [];
    for (let i = times.length - 1; i >= 0; i--) {
      left += rate(times[i], i) * k;
      back[i] = left;
    }
    times.forEach((t, i) => out.push({ s: Math.max(0, value - back[i]).toFixed(2), lu: t / 1000 }));
    out.push({ s: now.state, lu: end / 1000 });
    return out;
  }
  for (let t = start, i = 0; t < end; t += step, i++) {
    const hour = new Date(t).getHours() + new Date(t).getMinutes() / 60;
    let s: string;
    if (numeric) {
      const day = Math.sin(((hour - 9) / 24) * Math.PI * 2);
      const swing = outside ? 4 : id.includes("temperature") ? 0.7 : Math.abs(value) * 0.15;
      const v = value + day * swing + (noise(id, i) - 0.5) * swing * 0.4 - Math.sin(((new Date(end).getHours() - 9) / 24) * Math.PI * 2) * swing;
      s = v.toFixed(1);
    } else s = noise(id, Math.floor(i / 6)) > 0.6 ? "on" : "off";
    out.push({ s, lu: t / 1000 });
  }
  out.push({ s: now.state, lu: end / 1000 });
  return out;
}

/**
 * Long-term statistics (what apexcharts-card asks for energy charts): per period a mean,
 * min, max and a growing sum, like HA's recorder keeps them.
 */
export function demoStatistics(id: string, now: HassEntity, start: number, end: number, period: string) {
  const step = { "5minute": 300000, hour: 3600000, day: 86400000, week: 7 * 86400000, month: 30 * 86400000 }[period] ?? 3600000;
  const value = Math.abs(parseFloat(now.state)) || 1;
  const out: { start: number; end: number; mean: number; min: number; max: number; sum: number; state: number; change: number }[] = [];
  let sum = 0;
  for (let t = start, i = 0; t < end; t += step, i++) {
    const hour = new Date(t).getHours();
    const day = step < 86400000 ? Math.max(0, Math.sin(((hour - 6) / 24) * Math.PI * 2)) : 1;
    const change = (value / (step < 86400000 ? 24 : 1)) * (0.4 + noise(id, i) * 0.9) * (id.includes("pv") || id.includes("generation") ? day : 1);
    sum += change;
    out.push({ start: t, end: t + step, mean: change, min: change * 0.7, max: change * 1.3, sum, state: sum, change });
  }
  return out;
}

const CONDITIONS = ["partlycloudy", "cloudy", "partlycloudy", "sunny", "rainy", "partlycloudy", "cloudy"];

/** The forecast weather/subscribe_forecast hands the clock & weather card. */
export function demoForecast(type: string) {
  const now = new Date();
  if (type === "daily") {
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, 12);
      const hi = 15 + Math.round(noise("hi", i) * 6);
      return {
        datetime: d.toISOString(),
        condition: CONDITIONS[i % CONDITIONS.length],
        temperature: hi,
        templow: hi - 6 - Math.round(noise("lo", i) * 3),
        precipitation: CONDITIONS[i % CONDITIONS.length] === "rainy" ? 4.2 : 0,
        precipitation_probability: CONDITIONS[i % CONDITIONS.length] === "rainy" ? 70 : Math.round(noise("pp", i) * 20),
      };
    });
  }
  const base = new Date(now);
  base.setMinutes(0, 0, 0);
  return Array.from({ length: 24 }, (_, i) => {
    const t = new Date(base.getTime() + (i + 1) * 3600000);
    const h = t.getHours();
    const rain = i >= 3 && i <= 5;
    return {
      datetime: t.toISOString(),
      condition: rain ? "rainy" : h >= 20 || h < 6 ? "clear-night" : i < 3 ? "partlycloudy" : "cloudy",
      temperature: Math.round((14 + 4 * Math.sin(((h - 9) / 24) * Math.PI * 2)) * 10) / 10,
      precipitation: rain ? 0.8 : 0,
      precipitation_probability: rain ? 65 : 10,
    };
  });
}

interface CalEv {
  summary: string;
  start: { date?: string; dateTime?: string };
  end: { date?: string; dateTime?: string };
  location?: string;
  description?: string;
  uid: string;
  rrule?: string;
  recurrence_id?: string;
}

/* what a visitor did to the demo's calendars (the calendar view adds, changes and deletes):
   kept until the page reloads */
const CAL_ADDED: Record<string, CalEv[]> = {};
/** deleted: an event's uid, or uid|recurrence_id for one day of a repeating one */
const CAL_GONE = new Set<string>();
/** changed: the same keys, the event as it is now */
const CAL_CHANGED = new Map<string, Partial<CalEv>>();
/** a repeating event's days from this time on deleted (or moved to a new series) */
const CAL_UNTIL = new Map<string, number>();
let calSeq = 0;

const p2 = (n: number) => String(n).padStart(2, "0");
const ymdOf = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const localDay = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const timeOf = (w: { date?: string; dateTime?: string }) => (w.dateTime ? Date.parse(w.dateTime) : localDay(w.date!).getTime());
/** a repeating event's day, as Home Assistant names it: 20261122 or 20261122T173000 */
const ridOf = (d: Date, allDay: boolean) => ymdOf(d).replace(/-/g, "") + (allDay ? "" : `T${p2(d.getHours())}${p2(d.getMinutes())}00`);
const ridTime = (r: string) => new Date(+r.slice(0, 4), +r.slice(4, 6) - 1, +r.slice(6, 8), +(r.slice(9, 11) || 0), +(r.slice(11, 13) || 0)).getTime();

/** a repeating event's days in the window (daily, weekly, monthly, yearly) */
function expand(e: CalEv, from: number, to: number): CalEv[] {
  const freq = /FREQ=(\w+)/.exec(e.rrule ?? "")?.[1];
  if (!freq) return [e];
  const allDay = !e.start.dateTime;
  const s0 = new Date(timeOf(e.start));
  const len = timeOf(e.end) - s0.getTime();
  const days = Math.round(len / 86400000);
  const until = CAL_UNTIL.get(e.uid) ?? Infinity;
  const out: CalEv[] = [];
  for (let i = 0; i < 800; i++) {
    const d = new Date(s0);
    if (freq === "DAILY") d.setDate(d.getDate() + i);
    else if (freq === "WEEKLY") d.setDate(d.getDate() + 7 * i);
    else if (freq === "MONTHLY") d.setMonth(d.getMonth() + i);
    else d.setFullYear(d.getFullYear() + i);
    const t = d.getTime();
    if (t >= to || t >= until) break;
    const end = allDay ? new Date(d.getFullYear(), d.getMonth(), d.getDate() + days) : new Date(t + len);
    if (end.getTime() <= from) continue;
    out.push({
      ...e,
      start: allDay ? { date: ymdOf(d) } : { dateTime: d.toISOString() },
      end: allDay ? { date: ymdOf(end) } : { dateTime: end.toISOString() },
      recurrence_id: ridOf(d, allDay),
    });
  }
  return out;
}

/** Calendar events in the asked window, as HA's calendar API returns them. */
export function demoCalendar(id: string, from: number, to: number) {
  const day = (d: number, h?: number, m = 0) => {
    const t = new Date();
    t.setDate(t.getDate() + d);
    if (h === undefined) return { date: ymdOf(t) };
    t.setHours(h, m, 0, 0);
    return { dateTime: t.toISOString() };
  };
  const base: Omit<CalEv, "uid">[] =
    id === "calendar.utilities"
      ? [
          { summary: "Paper and plastic", start: day(1), end: day(2) },
          { summary: "General waste", start: day(4), end: day(5) },
        ]
      : id === "calendar.holidays"
        ? [{ summary: "Holiday", start: day(5), end: day(6) }]
        : [
          { summary: "Swimming lesson", start: day(0, 17, 30), end: day(0, 18, 30), location: "City pool", rrule: "FREQ=WEEKLY" },
          { summary: "Dinner with Jamie", start: day(0, 19, 30), end: day(0, 22, 0) },
          { summary: "Dentist", start: day(1, 9, 0), end: day(1, 9, 45), location: "Main Street 12" },
          { summary: "Grandma's birthday", start: day(2), end: day(3) },
          { summary: "Car service", start: day(3, 8, 0), end: day(3, 10, 0) },
        ];
  const all = [...base.map((e, i) => ({ ...e, uid: `${id}-${i}` })), ...(CAL_ADDED[id] ?? [])];
  return all
    .flatMap((e) => expand(e, from, to))
    .filter((e) => !CAL_GONE.has(e.uid) && !(e.recurrence_id && CAL_GONE.has(`${e.uid}|${e.recurrence_id}`)))
    .map((e) => ({ ...e, ...(CAL_CHANGED.get(e.recurrence_id ? `${e.uid}|${e.recurrence_id}` : e.uid) ?? {}) }))
    .filter((e) => timeOf(e.start) < to && timeOf(e.end) > from);
}

/** calendar/event/create, update and delete on a demo calendar: kept in the page */
export function demoCalendarWrite(msg: Record<string, unknown>) {
  const id = String(msg.entity_id);
  const uid = String(msg.uid ?? "");
  const rid = msg.recurrence_id ? String(msg.recurrence_id) : undefined;
  const future = msg.recurrence_range === "THISANDFUTURE" && !!rid;
  const ev = (msg.event ?? {}) as Record<string, string | undefined>;
  const when = (v?: string) => (v && v.length > 10 ? { dateTime: new Date(v).toISOString() } : { date: v });
  const conv = (): Omit<CalEv, "uid"> => ({
    summary: ev.summary ?? "",
    start: when(ev.dtstart),
    end: when(ev.dtend),
    location: ev.location,
    description: ev.description,
    rrule: ev.rrule,
  });
  const key = rid ? `${uid}|${rid}` : uid;
  if (msg.type === "calendar/event/create") (CAL_ADDED[id] ??= []).push({ ...conv(), uid: `demo-${++calSeq}` });
  else if (msg.type === "calendar/event/delete") {
    if (future) CAL_UNTIL.set(uid, ridTime(rid!));
    else CAL_GONE.add(key);
  } else if (msg.type === "calendar/event/update") {
    // this day and the ones after it: the old series ends, a new one starts
    if (future) {
      CAL_UNTIL.set(uid, ridTime(rid!));
      (CAL_ADDED[id] ??= []).push({ ...conv(), uid: `demo-${++calSeq}` });
    } else CAL_CHANGED.set(key, { ...conv(), rrule: rid ? undefined : ev.rrule });
  }
  return null;
}
