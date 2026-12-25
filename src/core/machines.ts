import { sidebarLayout, withLayout } from "./card-sidebar";
import { locale, tr } from "../i18n";
import type { BaseCardConfig, HassEntity, HomeAssistant } from "./types";
import { HC_ACTIVE, alertsOf, choiceName, clockOf, homeConnect, programName, stateWord } from "./home-connect";
import { espresso, espressoStatus, type Espresso } from "./espresso";
import { completionOf, isSmartThingsJob, washerCycle, washerPhase } from "./washer";
import { deviceSidebar, type DeviceKind } from "./device-sidebar";
import { deviceEntities } from "./sidebar-template";
import { heatPumpRoles } from "../cards/heat-pump";

/**
 * A machine's brain for a tile's look: what a Home Connect appliance or a La Marzocco espresso machine is doing,
 * in the words and numbers the tile shows (glass-appliance with `view: tile` hands it to its glass-tile). The tile
 * knows no machines – it draws what this says: on or off, a run with its %, the state under the name, the small
 * tile's corner, the bar's text, the ring's.
 */
export interface MachineOpts {
  /** the progress shows in the bar alone: the bar says the % too */
  solo: boolean;
  /** the state is written under the name: the ring and the bar don't say it again */
  said: boolean;
}

export interface MachineView {
  /** the tile in its colour, the picture in colour */
  on: boolean;
  /** a run on its way: the ring (if asked for), the bar filling */
  running: boolean;
  paused: boolean;
  /** how far (0–100) */
  pct: number;
  /** under the name */
  state: string;
  /** the small tile's corner */
  small: string;
  bar: { icon: string; text: string };
  /** the ring's big text (default: the %) and its line under it */
  ring: { big?: string; small: string };
  /** steam round it (its effect: steam) */
  steam: boolean;
  /** its words move with the clock (a shot's seconds, the minutes to hot) */
  tick: boolean;
  /** running, but nothing says how far (`pct` is no share then) */
  noPct?: boolean;
  /** its time left in words (1 h 24 min), where it says one */
  left?: string;
}

export interface Machine {
  /** an integration we know (its entities found from the one picked): nothing else to fill in */
  known?: boolean;
  /** the tile draws it on its own (a computer: its health, its readings) – the machine only for the bar */
  plain?: boolean;
  /** tile options it starts with (a speaker: its round button plays / pauses) – the card's own win */
  tile?: Record<string, unknown>;
  /** the tile's entity (its switch, or the state it reads) */
  entity: string;
  icon?: string;
  effect?: string;
  /** the tile's switch: a machine one turns on (espresso), not one that only runs programs (a dishwasher) */
  toggle: boolean;
  panel: BaseCardConfig;
  watch: string[];
  view(hass: HomeAssistant, o: MachineOpts): MachineView;
}

/** what a machine of any integration is made of – the appliance's slots, by kind */
export interface MachineSlots {
  kind?: string;
  entity?: string;
  name?: string;
  /** coffee: on while it makes one; ready_at: when the boiler is hot (a timestamp); temperature: the boiler now; target: its target (a number) */
  brewing?: string;
  ready_at?: string;
  temperature?: string;
  target?: string;
  /** coffee: the shot's seconds */
  shot?: string;
  progress?: string;
  remaining?: string;
  completion?: string;
  /** the program / drink: a sensor saying it, or a select to pick it */
  program?: string;
  door?: string;
  /** what wants a hand (water, beans, bin full): on / problem while so */
  alerts?: string[];
  counters?: string[];
  battery?: string;
  charging?: string;
  /** purifier: the air it measures (PM2.5, AQI) and its filter's life left (%) */
  air_quality?: string;
  filter?: string;
  /** computer: its health; value: a reading on the bar (CPU, power) */
  status?: string;
  value?: string;
  run_states?: string[];
  pause_states?: string[];
  done_states?: string[];
  run_above?: number;
  machine?: string;
  power?: string;
}

export interface MachineConfig extends MachineSlots {
  /** a Home Connect appliance: any of its entities or the prefix they share */
  home_connect?: string;
  /** a La Marzocco espresso machine: its power switch or the prefix its entities share */
  la_marzocco?: string;
  /** la_marzocco: the shot's target in seconds (default 30) */
  shot_time?: number;
  /** mower: end the job where it is (default `mammotion.cancel_job` where Mammotion is); start / pause: instead of the domain's own */
  stop?: unknown;
  start?: unknown;
  pause?: unknown;
  /** the program's name to show instead of the appliance's own */
  program?: string;
}

const clamp = (n: number) => Math.max(0, Math.min(100, Number.isFinite(n) ? n : 0));

/** A time left in words (1 h 24 min): minutes (hours / seconds by its unit), or an end time. */
export function leftOf(r: HassEntity | undefined): string {
  if (!r || r.state === "unknown" || r.state === "unavailable") return "";
  let min = Number(r.state);
  // h:mm (SmartThings' remaining time)
  const hm = r.state.match(/^(\d+):(\d{2})(?::\d{2})?$/);
  if (hm) min = Number(hm[1]) * 60 + Number(hm[2]);
  else if (!Number.isFinite(min)) {
    const at = Date.parse(r.state);
    if (!Number.isFinite(at)) return r.state;
    min = Math.max(0, Math.round((at - Date.now()) / 60000));
  } else if (/^h/.test(r.attributes.unit_of_measurement ?? "")) min *= 60;
  else if (/^s/.test(r.attributes.unit_of_measurement ?? "")) min /= 60;
  min = Math.round(min);
  return min >= 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${min} min`;
}

/**
 * An integration we know behind the entity picked – its device's other entities found from it, nothing
 * to name: by the registry (the integration's platform), else by the entities its device has (a demo, a
 * copy of them). The card's options stay generic; `la_marzocco` / `home_connect` of old still work.
 */
export function knownIntegration(hass: HomeAssistant | undefined, c: MachineConfig): { la_marzocco?: string; home_connect?: string } {
  if (c.la_marzocco) return { la_marzocco: c.la_marzocco };
  if (c.home_connect) return { home_connect: c.home_connect };
  const id = c.entity;
  if (!id || !hass || (c.kind && !["coffee", "dishwasher"].includes(c.kind))) return {};
  const plat = (hass as unknown as { entities?: Record<string, { platform?: string }> }).entities?.[id]?.platform;
  if (plat === "lamarzocco") return { la_marzocco: id };
  if (plat === "home_connect") return { home_connect: id };
  // by name, cheaply: the device's prefix and two of its entities
  const prefix = id.split(".")[1].replace(/_(operation_state|program_progress|program_finish_time|door|selected_program|active_program|power)$/, "");
  if (hass.states[`select.${prefix}_selected_program`] && hass.states[`sensor.${prefix}_operation_state`]) return { home_connect: id };
  if (hass.states[`binary_sensor.${prefix}_brewing_active`] && hass.states[`sensor.${prefix}_coffee_boiler_ready_time`]) return { la_marzocco: id };
  return {};
}

/** The machine a config names – undefined for none. */
export function machineOf(hass: HomeAssistant | undefined, cfg: MachineConfig): Machine | undefined {
  const known = knownIntegration(hass, cfg);
  const c = { ...cfg, ...known };
  if (c.la_marzocco) return { ...laMarzocco(hass, c), known: true };
  if (c.home_connect) return { ...homeConnectMachine(hass, c), known: true };
  if (!c.entity) return undefined;
  if (c.kind === "coffee") return coffeeMachine(c);
  if (c.kind === "dishwasher" || c.kind === "dryer" || c.kind === "oven") return programMachine(c);
  // a washing machine: as a dishwasher, its progress worked out from when it ends where it says none
  if (c.kind === "washer" || (!c.kind && isSmartThingsJob(c.entity))) return programMachine({ ...c, kind: "washer" });
  if (c.kind === "computer") return computerMachine(c);
  if (c.kind === "purifier") return purifierMachine(c);
  if (c.kind === "speaker") return speakerMachine(c);
  if (c.kind === "heat_pump" || c.kind === "aircon") return climateMachine(hass, c, c.kind);
  if (c.kind === "mower" || c.kind === "vacuum" || /^(lawn_mower|vacuum)\./.test(c.entity)) return robotMachine(hass, c);
  return undefined;
}

/** the appliance's look of its sidebar panel's own parts (capsules, switches): handed to the panel */
const PANEL_LOOK = ["chip_glass", "chip_color", "toggle_glass", "toggle_color"];
function panelLook(c: object): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const k of PANEL_LOOK) if ((c as Record<string, unknown>)[k] !== undefined) out[k] = (c as Record<string, unknown>)[k];
  return out;
}

function laMarzocco(hass: HomeAssistant | undefined, c: MachineConfig): Machine {
  const m = espresso(hass, c.la_marzocco!);
  return espressoMachine(m, c, { type: "custom:glass-espresso-panel", la_marzocco: c.la_marzocco, ...(c.shot_time ? { shot_time: c.shot_time } : {}), ...panelLook(c) });
}

/** a coffee machine of any integration: its switch, and what it has of the rest */
function coffeeMachine(c: MachineConfig): Machine {
  const m: Espresso = {
    power: c.entity!,
    steam: "",
    temp: c.target ?? "",
    current: c.temperature,
    steamLevel: "",
    prebrew: "",
    water: c.alerts?.[0] ?? "",
    brewing: c.brewing ?? "",
    backflush: "",
    shot: c.shot ?? "",
    coffeeReady: c.ready_at ?? "",
    steamReady: "",
    lastClean: "",
    counters: c.counters ?? [],
    flush: "",
  };
  return espressoMachine(m, c, devicePanel(c));
}

function espressoMachine(m: Espresso, c: MachineConfig, panel: BaseCardConfig): Machine {
  return {
    entity: m.power,
    icon: "mdi:coffee-maker-outline",
    effect: "steam",
    toggle: true,
    panel,
    watch: [m.power, m.water, m.brewing, m.backflush, m.shot, m.coffeeReady, m.temp, m.steam, m.current ?? "", c.program ?? "", ...(c.alerts ?? [])],
    view(hass, o) {
      const lm = espressoStatus(hass, m, c.shot_time ?? 30);
      const alert = lit(hass, c.alerts?.slice(1));
      if (alert && lm.phase !== "brewing") {
        lm.phase = "water";
        lm.word = name(hass, alert);
      }
      const t = Number(hass.states[m.current ?? ""]?.state ?? hass.states[m.temp]?.state);
      const unit = String(hass.states[m.current ?? ""]?.attributes.unit_of_measurement ?? hass.states[m.temp]?.attributes.unit_of_measurement ?? "°C");
      const deg = Number.isFinite(t) ? `${t.toLocaleString(locale(), { maximumFractionDigits: 1 })} ${unit}` : "";
      const at = lm.readyAt ? new Date(lm.readyAt).toLocaleTimeString(locale(), { hour: "2-digit", minute: "2-digit" }) : "";
      const target = Number(hass.states[m.temp]?.state);
      const ready = at ? tr("Ready at {0}").replace("{0}", at) : deg && Number.isFinite(target) ? `${deg} / ${target.toLocaleString(locale(), { maximumFractionDigits: 1 })} ${unit}` : lm.word;
      const secs = `${Math.round(lm.secs ?? 0)} s`;
      const brewing = lm.phase === "brewing";
      const heating = lm.phase === "heating";
      // the bar alone: how far it got too; the ring shown: the bar says only what the ring does not
      const [icon, text] = brewing
        ? o.solo || !deg
          ? ["mdi:timer-outline", `${lm.word} · ${secs}`]
          : ["mdi:thermometer", deg]
        : heating
          ? ["mdi:thermometer-chevron-up", o.solo ? `${Math.round(lm.pct)} % · ${ready}` : ready]
          : lm.phase === "ready"
            ? ["mdi:coffee", deg || stateOf(hass, c.program) || lm.word]
            : lm.phase === "water"
              ? ["mdi:alert-circle-outline", lm.word]
              : lm.phase === "backflush"
                ? ["mdi:water-sync", lm.word]
                : ["mdi:power-sleep", lm.phase === "off" && deg ? deg : lm.word];
      return {
        on: !["off", "standby", "unavailable", "unknown"].includes(hass.states[m.power]?.state ?? "off") && (!m.power.startsWith("binary_sensor.") || hass.states[m.power]?.state === "on"),
        running: brewing || heating,
        paused: false,
        pct: lm.pct,
        state: lm.word,
        small: brewing ? secs : heating && lm.readyAt ? `${Math.max(1, Math.ceil((lm.readyAt - Date.now()) / 60000))} min` : lm.word,
        bar: { icon, text },
        ring: { big: brewing ? secs : undefined, small: o.said ? "" : lm.word },
        steam: brewing,
        tick: brewing || heating,
      };
    },
  };
}

function homeConnectMachine(hass: HomeAssistant | undefined, c: MachineConfig): Machine {
  // what the integration has, each overridden by a sensor of the user's own (progress, time left, end, door)
  const found = homeConnect(hass, c.home_connect!);
  const hc = { ...found, progress: c.progress ?? found.progress, door: c.door ?? found.door };
  const leftOn = c.remaining ?? c.completion ?? found.finish;
  const endOn = c.completion ?? (c.remaining ? "" : found.finish);
  const coffee = hc.kind === "coffee";
  return {
    entity: hc.state,
    icon: coffee ? "mdi:coffee-maker-outline" : hc.kind === "dishwasher" ? "mdi:dishwasher" : undefined,
    // steam round a coffee machine while it makes one; nothing round a dishwasher
    effect: coffee ? "steam" : "none",
    toggle: false,
    panel: { type: "custom:glass-program-panel", home_connect: c.home_connect, ...panelLook(c) },
    watch: [hc.state, hc.progress, leftOn, endOn, hc.door, hc.selected, hc.active, hc.remote, ...hc.alerts],
    view(hass, o) {
      const st = hass.states[hc.state];
      const s = st?.state ?? "unavailable";
      const on = coffee ? !["inactive", "off", "unavailable", "unknown"].includes(s) : HC_ACTIVE.has(s);
      const running = !!st && HC_ACTIVE.has(s) && (!coffee || s !== "finished");
      const paused = s === "pause";
      const pct = running ? clamp(Number(hass.states[hc.progress]?.state)) : 0;
      const left = leftOf(hass.states[leftOn]);
      const at = clockOf(hass.states[endOn], locale());
      const door = hass.states[hc.door]?.state === "open";
      const act = hass.states[hc.active];
      const sel = act?.state && !["unknown", "unavailable"].includes(act.state) ? act : hass.states[hc.selected];
      const prog = c.program ?? programName(hass, sel);
      const word = stateWord(hass, st, hc.kind);
      const devIcon = coffee ? "mdi:coffee" : hc.kind === "dishwasher" ? "mdi:dishwasher" : "mdi:play-circle-outline";
      // what wants a hand (Water tank empty): first, while nothing runs
      const alerts = alertsOf(hass, hc).filter((a) => a.urgent);
      const p = `${Math.round(pct)} %`;
      const leftWords = tr("{0} left").replace("{0}", left);
      const [icon, text] =
        alerts.length && s !== "run"
          ? ["mdi:alert-circle-outline", alerts[0].name + (alerts.length > 1 ? ` +${alerts.length - 1}` : "")]
          : coffee && s === "run"
            ? [devIcon, o.solo ? `${prog || word} · ${p}` : (o.said && drinkText(hass, hc.choices, hc.amounts)) || word]
            : s === "run" && left
              ? ["mdi:timer-outline", o.solo ? `${p} · ${leftWords}` : leftWords + (at ? ` · ${at}` : "")]
              : s === "run" && o.solo
                ? ["mdi:timer-outline", `${p} · ${word}`]
                : s === "delayedstart"
                  ? ["mdi:clock-start", at ? `${word} · ${at}` : word]
                  : ["pause", "finished", "actionrequired", "error", "aborting", "run"].includes(s)
                    ? [s === "pause" ? "mdi:pause-circle-outline" : s === "finished" ? "mdi:check-circle-outline" : s === "run" ? "mdi:timer-outline" : "mdi:alert-circle-outline", word]
                    : door
                      ? ["mdi:door-open", tr("Door open")]
                      : prog && s !== "inactive"
                        ? [devIcon, prog]
                        : [devIcon, word];
      return {
        on,
        running,
        paused,
        pct,
        state: door && !on ? tr("Door open") : word,
        small: running && paused ? tr("Paused") : running ? left || p : word,
        bar: { icon, text },
        ring: { small: !on ? tr("Off") : paused ? tr("Paused") : c.program ?? (programName(hass, act) || (o.said ? "" : word)) },
        steam: s === "run",
        tick: false,
        left: running ? left : "",
      };
    },
  };
}

/** a coffee machine's drink as it makes it: its strength, temperature, size (Strong · 92 °C · 40 ml) */
function drinkText(hass: HomeAssistant, choices: string[], amounts: string[]): string {
  const live = (id: string) => hass.states[id] && !["unknown", "unavailable"].includes(hass.states[id].state);
  const ch = choices.filter(live).map((id) => choiceName(hass, hass.states[id], hass.states[id].state));
  const am = amounts.filter(live).map((id) => `${hass.states[id].state} ${hass.states[id].attributes.unit_of_measurement ?? ""}`.trim());
  return [...ch, ...am].slice(0, 3).join(" · ");
}

/** the first of these that is on now (a problem, an alert present) */
function lit(hass: HomeAssistant, ids?: string[]): string | undefined {
  return ids?.find((id) => ["on", "problem", "present", "true", "detected"].includes(String(hass.states[id]?.state).toLowerCase()));
}

/** an entity's own name without its device's in front ("Kávovar Water tank" → "Water tank") */
function name(hass: HomeAssistant, id: string, device?: string): string {
  const fn = String(hass.states[id]?.attributes.friendly_name ?? id.split(".")[1].replace(/_/g, " "));
  const dev = String(device ?? "").split(" ");
  const w = fn.split(" ");
  let i = 0;
  while (dev[0] && i < dev.length && i < w.length - 1 && w[i] === dev[i]) i++;
  return w.slice(i).join(" ");
}

const isOnNow = (st?: HassEntity) => !!st && !["off", "standby", "unavailable", "unknown", "docked", "idle", "not_home", "closed"].includes(st.state);

/**
 * A machine of any integration's side panel: glass-device-panel with what its slots name – the switch, the
 * readings in pills, the program to pick, the target − / +, the counters – and anything more the card lists
 * (pills, charts, meters, switches, buttons, selects, numbers).
 */
const SIDEBAR_LISTS = ["pills", "charts", "meters", "switches", "buttons", "selects", "numbers", "footer"];

/**
 * What a machine's sidebar shows: its own panel – and what the card adds (pills, charts…) under a panel of an
 * integration's (an espresso machine's boilers, a dishwasher's programs); a device panel has them in it already.
 */
/** a sidebar with anything to show: a card of its own, or a list with a row that has its entity (or an action) */
export function sidebarShows(p: BaseCardConfig): boolean {
  const c = p as Record<string, unknown>;
  if (c.type !== "custom:glass-device-panel") return true;
  if (c.card) return true;
  if (Array.isArray(c.cards) && c.cards.length) return true;
  return Object.entries(c).some(([k, v]) => k !== "type" && Array.isArray(v) && v.some((x) => typeof x === "string" || !!(x as { entity?: string; action?: unknown }).entity || !!(x as { action?: unknown }).action));
}

/** A card of the appliance's own (`panel`) with the rows added to its sidebar under it (none: the card alone). */
export function panelWithLists(panel: BaseCardConfig, c: Record<string, unknown>): BaseCardConfig {
  const lists = SIDEBAR_LISTS.filter((k) => ((c[k] as unknown[] | undefined) ?? []).length);
  if (!lists.length && !cardsOf(c)) return withLayout(panel, sidebarLayout(c, "panel_"));
  const out: Record<string, unknown> = { type: "custom:glass-device-panel", card: panel };
  for (const k of lists) out[k] = c[k];
  return withLayout(withCards(out, c) as BaseCardConfig, sidebarLayout(c, "panel_"));
}

/** any cards added to its sidebar (`sidebar_cards`): under its rows */
const cardsOf = (c: Record<string, unknown>) => (Array.isArray(c.sidebar_cards) && c.sidebar_cards.length ? (c.sidebar_cards as BaseCardConfig[]) : undefined);
const withCards = (out: Record<string, unknown>, c: Record<string, unknown>) => (cardsOf(c) ? { ...out, cards: cardsOf(c) } : out);

export function sidebarOf(m: Machine, c: Record<string, unknown>): BaseCardConfig {
  // its layout (panel_order, panel_gap …): as a panel of one column
  const lay = sidebarLayout(c, "panel_");
  const base = sidebarBase(m, c);
  const kids = cardsOf(c);
  // cards added to a panel that is not a device panel: that one on top of one
  if (kids && base.type !== "custom:glass-device-panel") return withLayout({ type: "custom:glass-device-panel", card: base, cards: kids } as BaseCardConfig, lay);
  return withLayout(withCards(base as Record<string, unknown>, c) as BaseCardConfig, lay);
}

function sidebarBase(m: Machine, c: Record<string, unknown>): BaseCardConfig {
  // laid out from its kind's template (Glass Studio): exactly its lists – a Home Connect appliance's programs on top
  if (c.sidebar === "lists") {
    const out: Record<string, unknown> = { type: "custom:glass-device-panel" };
    const prog = ((c.programs as { home_connect?: string }[] | undefined) ?? [])[0];
    if (prog?.home_connect) out.card = { type: "custom:glass-program-panel", home_connect: prog.home_connect, ...panelLook(c) };
    for (const k of SIDEBAR_LISTS) if (((c[k] as unknown[] | undefined) ?? []).length) out[k] = c[k];
    return out as BaseCardConfig;
  }
  if (m.panel.type === "custom:glass-device-panel") return m.panel;
  const lists = SIDEBAR_LISTS.filter((k) => ((c[k] as unknown[] | undefined) ?? []).length);
  if (!lists.length) return m.panel;
  const out: Record<string, unknown> = { type: "custom:glass-device-panel", card: m.panel };
  for (const k of lists) out[k] = c[k];
  return out as BaseCardConfig;
}

function devicePanel(mc: MachineConfig): BaseCardConfig {
  const c = mc as MachineConfig & Record<string, unknown>;
  const list = (k: string) => ((c[k] as unknown[] | undefined) ?? []).slice();
  const dom = (id?: string) => id?.split(".")[0] ?? "";
  const switches = [...(["switch", "input_boolean", "fan"].includes(dom(c.entity)) ? [{ entity: c.entity!, name: tr("Power"), icon: "mdi:power" }] : []), ...list("switches")];
  const pills = [
    ...[c.air_quality, c.filter, c.temperature, c.ready_at, c.remaining ?? c.completion, c.battery, c.door, ...(c.alerts ?? [])].filter((x): x is string => !!x),
    ...(dom(c.program) === "select" ? [] : c.program ? [c.program] : []),
    ...list("pills"),
  ];
  // a fan's modes and speed, a player's sources: from the entity itself
  const own = (k: "selects" | "numbers") =>
    dom(c.entity) === "fan" ? [{ entity: c.entity!, name: tr(k === "selects" ? "Mode" : "Speed") }] : dom(c.entity) === "media_player" && k === "selects" ? [{ entity: c.entity!, name: tr("Source") }] : [];
  const selects = [...own("selects"), ...(dom(c.program) === "select" || dom(c.program) === "input_select" ? [c.program!] : []), ...list("selects")];
  const numbers = [...own("numbers"), ...(["number", "input_number"].includes(dom(c.target)) ? [c.target!] : []), ...list("numbers")];
  const out: Record<string, unknown> = { type: "custom:glass-device-panel", switches, pills, selects, numbers, buttons: list("buttons"), charts: list("charts"), meters: list("meters"), counters: c.counters ?? [] };
  for (const k of Object.keys(out)) if (Array.isArray(out[k]) && !(out[k] as unknown[]).length) delete out[k];
  return out as BaseCardConfig;
}

/** A washing machine's sidebar: the appliance's own bar (its fill, its cycle's stages) on top, then the time left, the end and its power. */
function washerPanel(c: MachineConfig, completion?: string): BaseCardConfig {
  const own = c as MachineConfig & Record<string, unknown>;
  const bar: Record<string, unknown> = { type: "custom:glass-appliance", kind: "washer", entity: c.entity };
  for (const k of ["name", "icon", "machine", "remaining", "progress", "power", "run_states", "pause_states", "done_states", "run_above", "stages"]) if (own[k] !== undefined) bar[k] = own[k];
  if (completion) bar.completion = completion;
  const base = devicePanel({ ...c, remaining: undefined, completion: undefined } as MachineConfig) as Record<string, unknown>;
  const pills = [c.remaining, completion, c.power, ...((base.pills as unknown[] | undefined) ?? [])].filter((x, i, a) => !!x && a.indexOf(x) === i);
  return { ...base, card: bar, ...(pills.length ? { pills } : {}) } as unknown as BaseCardConfig;
}

/** the program machines: their picture, what they do while they run */
const PROGRAM: Record<string, { icon: string; run: string }> = {
  dishwasher: { icon: "mdi:dishwasher", run: "Washing" },
  washer: { icon: "mdi:washing-machine", run: "Washing" },
  dryer: { icon: "mdi:tumble-dryer", run: "Drying" },
  oven: { icon: "mdi:stove", run: "Baking" },
};

/** a dishwasher / washer / dryer / oven of any integration: its status read as run / pause / done / off (core/washer) */
function programMachine(c: MachineConfig): Machine {
  const kind = c.kind ?? "dishwasher";
  const look = PROGRAM[kind] ?? PROGRAM.dishwasher;
  const dom = c.entity!.split(".")[0];
  // a washer that says no end time of its own: SmartThings' next to its machine state
  const completion = completionOf(c);
  const src = { entity: c.entity!, machine: c.machine, power: c.power, run_states: c.run_states, pause_states: c.pause_states, done_states: c.done_states, run_above: c.run_above };
  // a washer's sidebar: its bar on top – how far, the stages of its cycle lit as they go – then when it ends and the rest
  const panel = kind === "washer" ? washerPanel(c, completion) : devicePanel(c);
  return {
    entity: c.entity!,
    icon: look.icon,
    effect: "none",
    // an oven on a switch is switched on and off from its tile; a machine that runs programs is not
    toggle: kind === "oven" && ["switch", "input_boolean"].includes(dom),
    panel,
    watch: [c.entity!, c.progress ?? "", c.remaining ?? "", completion ?? "", c.program ?? "", c.door ?? "", c.machine ?? "", c.power ?? "", ...(c.alerts ?? [])],
    view(hass, o) {
      const phase = washerPhase(hass, src);
      const running = phase === "run" || phase === "pause";
      const paused = phase === "pause";
      const own = Number(hass.states[c.progress ?? ""]?.state);
      // no progress of its own (a washer): from when it started to when it ends
      const share = Number.isFinite(own) ? own : kind === "washer" ? washerCycle(hass, { ...src, remaining: c.remaining, completion }) : NaN;
      const known = Number.isFinite(share);
      const pct = running ? clamp(share) : 0;
      const fin = hass.states[c.remaining ?? completion ?? ""];
      const left = leftOf(fin);
      const at = completion ? clockOf(hass.states[completion], locale()) : "";
      const door = ["on", "open"].includes(hass.states[c.door ?? ""]?.state ?? "");
      const prog = stateOf(hass, c.program);
      const word = tr(phase === "run" ? look.run : phase === "pause" ? "Paused" : phase === "done" ? "Finished" : "Off");
      const alert = lit(hass, c.alerts);
      const p = `${Math.round(pct)} %`;
      const leftWords = tr("{0} left").replace("{0}", left);
      const [icon, text] =
        alert && phase !== "run"
          ? ["mdi:alert-circle-outline", name(hass, alert, c.name)]
          : phase === "run" && left
            ? ["mdi:timer-outline", o.solo && known ? `${p} · ${leftWords}` : leftWords + (at ? ` · ${at}` : "")]
            : phase === "run" && o.solo && known
              ? ["mdi:timer-outline", o.said ? p + (prog ? ` · ${prog}` : "") : `${p} · ${word}`]
              : phase !== "off"
                ? [paused ? "mdi:pause-circle-outline" : phase === "done" ? "mdi:check-circle-outline" : "mdi:timer-outline", word]
                : door
                  ? ["mdi:door-open", tr("Door open")]
                  : [look.icon, prog || word];
      return {
        on: phase !== "off",
        running,
        paused,
        pct,
        state: door && phase === "off" ? tr("Door open") : word,
        small: paused ? tr("Paused") : running ? left || (known ? p : word) : word,
        bar: { icon, text },
        ring: { small: paused ? tr("Paused") : prog || (o.said ? "" : word) },
        steam: false,
        // a washer's share moves with the clock
        tick: kind === "washer" && running && !Number.isFinite(own),
        noPct: running && !known,
        left: running ? left : "",
      };
    },
  };
}

/** a computer: the tile draws its health and readings itself (status, value); the bar says them in words */
function computerMachine(c: MachineConfig): Machine {
  return {
    plain: true,
    entity: c.entity!,
    icon: "mdi:desktop-tower",
    effect: "edge",
    toggle: true,
    panel: devicePanel(c),
    watch: [c.entity!, c.status ?? "", c.value ?? "", ...(c.alerts ?? [])],
    view(hass) {
      const st = hass.states[c.entity!];
      const on = isOnNow(st);
      const health = hass.states[c.status ?? ""];
      const v = hass.states[c.value ?? ""];
      const word = health ? (hass.formatEntityState?.(health) ?? health.state) : on ? tr("On") : tr("Off");
      const val = v ? (hass.formatEntityState?.(v) ?? v.state) : "";
      return { on, running: false, paused: false, pct: 0, state: word, small: val || word, bar: { icon: c.value ? "mdi:chart-line" : "mdi:power", text: val || word }, ring: { small: "" }, steam: false, tick: false };
    },
  };
}

const ROBOT: Record<string, string> = { mowing: "Mowing", cleaning: "Cleaning", paused: "Paused", returning: "Returning", docked: "Docked", idle: "Idle", error: "Error" };

/**
 * A robot mower or vacuum of any integration (Home Assistant's lawn_mower / vacuum): its state, while at work its
 * job's progress, else its battery; charging. Its panel: start / pause / dock (a mower's end-the-job too).
 */
function robotMachine(hass: HomeAssistant | undefined, mc: MachineConfig): Machine {
  const c = mc as MachineConfig & Record<string, unknown>;
  const mower = c.kind === "mower" || c.entity!.startsWith("lawn_mower.");
  const d = mower ? "lawn_mower" : "vacuum";
  const id = c.entity!;
  const act = (service: string, icon: string, label: string) => ({ action: { action: "perform-action", perform_action: `${d}.${service}`, target: { entity_id: id } }, icon, name: tr(label) });
  // a Mammotion mower ends its job where it is; another's, if the card says how
  const svc = (hass as unknown as { services?: Record<string, Record<string, unknown>> })?.services;
  const stop = c.stop ?? (mower && svc?.mammotion?.cancel_job ? { action: "perform-action", perform_action: "mammotion.cancel_job", target: { entity_id: id } } : undefined);
  const own = (a: unknown, icon: string, label: string) => ({ action: a, icon, name: tr(label) });
  const buttons = [
    c.start ? own(c.start, "mdi:play", mower ? "Mow" : "Clean") : act(mower ? "start_mowing" : "start", "mdi:play", mower ? "Mow" : "Clean"),
    c.pause ? own(c.pause, "mdi:pause", "Pause") : act("pause", "mdi:pause", "Pause"),
    ...(mower ? [] : [act("stop", "mdi:stop", "Stop")]),
    act(mower ? "dock" : "return_to_base", "mdi:home-import-outline", "Go home"),
    ...(mower && stop ? [own(stop, "mdi:stop", "End the job")] : []),
    ...((c.buttons as unknown[] | undefined) ?? []),
  ];
  return {
    entity: id,
    icon: mower ? "mdi:robot-mower-outline" : "mdi:robot-vacuum",
    effect: mower ? "none" : "dust",
    // a vacuum's switch starts it / sends it home; a mower has none
    toggle: !mower,
    panel: { ...devicePanel(c), buttons },
    watch: [id, c.battery ?? "", c.progress ?? "", c.charging ?? "", c.remaining ?? "", ...(c.alerts ?? [])],
    view(hass, o) {
      const st = hass.states[id];
      const s = st?.state ?? "unavailable";
      const batt = Number(hass.states[c.battery ?? ""]?.state ?? st?.attributes.battery_level);
      const prog = Number(hass.states[c.progress ?? ""]?.state);
      const charging = ["on", "charging", "recharging", "charging_mid_mission"].includes(hass.states[c.charging ?? ""]?.state ?? "") || st?.attributes.battery_icon === "mdi:battery-charging";
      const job = ["mowing", "cleaning", "paused", "returning"].includes(s);
      const running = job && Number.isFinite(prog);
      const word = ROBOT[s] ? tr(ROBOT[s]) : s === "unavailable" ? tr("Unavailable") : (hass.formatEntityState?.(st!) ?? s);
      const alert = lit(hass, c.alerts);
      const b = Number.isFinite(batt) ? `${Math.round(batt)} %` : "";
      const left = leftOf(hass.states[c.remaining ?? ""]);
      const [icon, text] = alert
        ? ["mdi:alert-circle-outline", name(hass, alert, c.name)]
        : running
          ? ["mdi:progress-check", o.solo ? `${Math.round(prog)} %${left ? ` · ${left}` : ""}` : left ? tr("{0} left").replace("{0}", left) : b ? `${tr("Battery")} ${b}` : word]
          : charging
            ? ["mdi:battery-charging", b || tr("Charging")]
            : [Number.isFinite(batt) ? `mdi:battery${batt >= 95 ? "" : `-${Math.max(10, Math.round(batt / 10) * 10)}`}` : "mdi:battery-unknown", b || word];
      return {
        on: ["mowing", "cleaning", "returning"].includes(s),
        running,
        paused: s === "paused",
        pct: running ? clamp(prog) : 0,
        state: word,
        small: running ? `${Math.round(prog)} %` : charging && b ? b : word,
        bar: { icon, text },
        ring: { small: o.said ? "" : word },
        steam: false,
        tick: false,
        left: running ? left : "",
      };
    },
  };
}

/** an entity's state as people read it, or "" */
function stateOf(hass: HomeAssistant, id?: string): string {
  const st = id ? hass.states[id] : undefined;
  if (!st || ["unknown", "unavailable", "none", ""].includes(st.state)) return "";
  if (/^(input_)?select\./.test(st.entity_id)) return programName(hass, st);
  return hass.formatEntityState?.(st) ?? st.state;
}

/** an air purifier (a fan): the tile draws it as a fan (its airflow, the air streaming); the bar says the air it measures */
function purifierMachine(c: MachineConfig): Machine {
  return {
    plain: true,
    entity: c.entity!,
    icon: "mdi:air-purifier",
    effect: "air",
    toggle: true,
    panel: devicePanel(c),
    watch: [c.entity!, c.air_quality ?? "", c.filter ?? "", c.value ?? "", ...(c.alerts ?? [])],
    view(hass) {
      const st = hass.states[c.entity!];
      const on = isOnNow(st);
      const alert = lit(hass, c.alerts);
      const air = stateOf(hass, c.air_quality ?? c.value);
      const filter = Number(hass.states[c.filter ?? ""]?.state);
      const low = Number.isFinite(filter) && filter <= 10;
      const mode = st?.attributes.preset_mode ? String(st.attributes.preset_mode) : "";
      const word = st ? (hass.formatEntityState?.(st) ?? st.state) : tr("Unavailable");
      const [icon, text] = alert
        ? ["mdi:alert-circle-outline", name(hass, alert, c.name)]
        : low
          ? ["mdi:air-filter", `${tr("Filter")} ${Math.round(filter)} %`]
          : air
            ? ["mdi:blur", air]
            : ["mdi:fan", mode || word];
      return { on, running: false, paused: false, pct: 0, state: on && mode ? mode : word, small: air || word, bar: { icon, text }, ring: { small: "" }, steam: false, tick: false };
    },
  };
}

/** a speaker (a media player): the tile plays, pauses and sets its volume itself; the bar says what plays */
function speakerMachine(c: MachineConfig): Machine {
  return {
    plain: true,
    entity: c.entity!,
    icon: "mdi:speaker",
    effect: "waves",
    tile: { button: "play_pause" },
    toggle: true,
    panel: devicePanel(c),
    watch: [c.entity!, ...(c.alerts ?? [])],
    view(hass) {
      const st = hass.states[c.entity!];
      const a = st?.attributes ?? {};
      const on = !!st && !["off", "standby", "unavailable", "unknown"].includes(st.state);
      const word = st ? (hass.formatEntityState?.(st) ?? st.state) : tr("Unavailable");
      const what = [a.media_title, a.media_artist].filter(Boolean).join(" · ");
      const vol = typeof a.volume_level === "number" ? `${Math.round(a.volume_level * 100)} %` : "";
      return {
        on,
        running: false,
        paused: st?.state === "paused",
        pct: 0,
        state: word,
        small: vol || word,
        bar: { icon: st?.state === "playing" ? "mdi:music" : "mdi:speaker", text: (st?.state === "playing" && what) || vol || word },
        ring: { small: "" },
        steam: false,
        tick: false,
      };
    },
  };
}

/**
 * A heat pump or an air conditioner (a climate): the machine, beside the rooms' thermostats – what it does under
 * its name, the bar says the outside (a heat pump) or the room and its target (an air conditioner). Its sidebar is
 * the one a room's thermostat opens with `device_kind` (core/device-sidebar).
 */
function climateMachine(hass: HomeAssistant | undefined, c: MachineConfig, kind: DeviceKind): Machine {
  const id = c.entity!;
  const outside = kind === "heat_pump" && hass ? heatPumpRoles(deviceEntities(hass, id)).outside : undefined;
  return {
    plain: true,
    entity: id,
    icon: kind === "heat_pump" ? "mdi:heat-pump-outline" : "mdi:air-conditioner",
    effect: kind === "aircon" ? "air" : "none",
    toggle: true,
    panel: hass ? deviceSidebar(hass, kind, id) : ({ type: "custom:glass-device-panel" } as BaseCardConfig),
    watch: [id, outside ?? "", ...(c.alerts ?? [])],
    view(hass) {
      const st = hass.states[id];
      const a = st?.attributes ?? {};
      const on = !!st && !["off", "unavailable", "unknown"].includes(st.state);
      const fmtAttr = (k: string) =>
        a[k] === undefined || a[k] === null ? "" : ((hass as unknown as { formatEntityAttributeValue?: (s: unknown, k: string) => string }).formatEntityAttributeValue?.(st, k) ?? String(a[k]));
      const word = st ? (hass.formatEntityState?.(st) ?? st.state) : tr("Unavailable");
      // what it does (Heating, Cooling, Idle), its program beside it
      const doing = on ? [fmtAttr("hvac_action") || word, kind === "heat_pump" ? fmtAttr("preset_mode") : fmtAttr("fan_mode")].filter(Boolean).join(" · ") : word;
      const deg = (v: unknown) => (typeof v === "number" ? `${v.toLocaleString(locale(), { maximumFractionDigits: 1 })}°` : "");
      const out = outside ? hass.states[outside] : undefined;
      const outTxt = out && Number.isFinite(Number(out.state)) ? `${tr("Outside")} ${deg(Number(out.state))}` : "";
      const roomTxt = [deg(a.current_temperature), on && typeof a.temperature === "number" ? `→ ${deg(a.temperature)}` : ""].filter(Boolean).join(" ");
      const text = kind === "heat_pump" ? outTxt || roomTxt || word : roomTxt || word;
      const alert = lit(hass, c.alerts);
      return {
        on,
        running: on && ["heating", "cooling", "drying", "fan"].includes(String(a.hvac_action)),
        paused: false,
        pct: 0,
        state: doing,
        small: deg(a.current_temperature) || word,
        bar: alert ? { icon: "mdi:alert-circle-outline", text: name(hass, alert, c.name) } : { icon: kind === "heat_pump" ? "mdi:thermometer" : "mdi:home-thermometer-outline", text },
        ring: { small: "" },
        steam: false,
        tick: false,
      };
    },
  };
}
