import type { HomeAssistant } from "./types";
import { espresso, type Espresso } from "./espresso";
import { knownIntegration, type MachineConfig } from "./machines";
import { tr } from "../i18n";

/**
 * An appliance's sidebar laid out from its kind: a template of rows (a coffee machine's power, steam boiler, coffee
 * temperature…), each filled with an entity of the same device – found by its domain, its device class and its name.
 * A row nothing fits stays, empty, to be picked by hand or deleted. Glass Studio writes the rows into the card's
 * lists (`sidebar: lists`), so what the sidebar shows is what the settings list.
 */

export type SidebarList = "switches" | "pills" | "numbers" | "selects" | "buttons" | "charts" | "meters" | "programs";

interface Row {
  list: SidebarList;
  name: string;
  icon: string;
  /** the domains its entity may be of */
  domain: string[];
  /** its entity's id, name or translation key says it */
  match?: RegExp;
  /** or its device class */
  cls?: string[];
  /** the card's own entity, when of a domain above (a coffee machine's power switch) */
  main?: boolean;
  /** an espresso machine of known make: the entity found by its kind (core/espresso) */
  esp?: keyof Espresso;
  /** the nth of the machine's counters (an espresso machine's coffees, flushes) */
  counter?: number;
  /** a slot of the card that names it (`target`, `door`…) */
  slot?: string;
  /** charts / meters: their defaults */
  extra?: Record<string, unknown>;
}

const r = (list: SidebarList, name: string, icon: string, domain: string[], o: Partial<Row> = {}): Row => ({ list, name, icon, domain, ...o });

const CYCLE: Row[] = [
  r("switches", "Power", "mdi:power", ["switch"], { main: true, slot: "power", match: /power|main/ }),
  r("pills", "State", "mdi:state-machine", ["sensor"], { slot: "machine", match: /operation_state|machine_state|_state$|status/ }),
  r("pills", "Time left", "mdi:timer-sand", ["sensor"], { slot: "remaining", match: /remaining|time_left/ }),
  r("pills", "Ends", "mdi:flag-checkered", ["sensor"], { slot: "completion", match: /finish|completion|end_time/, cls: ["timestamp"] }),
  r("pills", "Door", "mdi:door", ["binary_sensor", "sensor"], { slot: "door", match: /door/, cls: ["door"] }),
  r("selects", "Program", "mdi:format-list-bulleted", ["select", "input_select"], { slot: "program", match: /program|cycle|mode/ }),
  r("buttons", "Start", "mdi:play", ["button", "script"], { match: /start/ }),
];

export const SIDEBAR_TEMPLATES: Record<string, Row[]> = {
  coffee: [
    r("switches", "Power", "mdi:power", ["switch"], { main: true, esp: "power", match: /power|main/ }),
    r("switches", "Steam boiler", "mdi:kettle-steam-outline", ["switch"], { esp: "steam", match: /steam/ }),
    r("pills", "Ready at", "mdi:clock-check-outline", ["sensor"], { esp: "coffeeReady", slot: "ready_at", match: /coffee.*ready|ready_time/ }),
    r("pills", "Last shot", "mdi:timer-outline", ["sensor"], { esp: "shot", slot: "shot", match: /shot|brew_time/ }),
    r("pills", "Water tank", "mdi:cup-water", ["binary_sensor"], { esp: "water", match: /water|tank/ }),
    r("pills", "Cleaned", "mdi:broom", ["sensor"], { esp: "lastClean", match: /clean/, cls: ["timestamp"] }),
    r("numbers", "Coffee temperature", "mdi:thermometer", ["number", "input_number"], { esp: "temp", slot: "target", match: /coffee.*temp|target_temp|temperature/ }),
    r("selects", "Steam", "mdi:weather-windy", ["select", "input_select"], { esp: "steamLevel", match: /steam/ }),
    r("selects", "Prebrew", "mdi:water-outline", ["select", "input_select"], { esp: "prebrew", match: /prebrew|preinfusion/ }),
    r("buttons", "Backflush", "mdi:water-sync", ["button", "script"], { esp: "flush", match: /backflush|flush|rinse|clean/ }),
    r("pills", "Coffees", "mdi:coffee", ["sensor"], { counter: 0, match: /coffees|drinks|cups|total_.*made/ }),
    r("pills", "Flushes", "mdi:water-sync", ["sensor"], { counter: 1, match: /flushes/ }),
  ],
  dishwasher: CYCLE,
  washer: CYCLE,
  dryer: CYCLE,
  oven: CYCLE,
  vacuum: [
    r("pills", "Battery", "mdi:battery", ["sensor"], { slot: "battery", cls: ["battery"], match: /battery/ }),
    r("pills", "Cleaned area", "mdi:texture-box", ["sensor"], { match: /area/ }),
    r("pills", "Cleaning time", "mdi:timer-outline", ["sensor"], { match: /cleaning_time|duration/ }),
    r("selects", "Suction", "mdi:fan", ["select"], { match: /suction|fan|power/ }),
    r("selects", "Mop", "mdi:water", ["select"], { match: /mop|water/ }),
  ],
  mower: [
    r("pills", "Battery", "mdi:battery", ["sensor"], { slot: "battery", cls: ["battery"], match: /battery/ }),
    r("pills", "Progress", "mdi:progress-check", ["sensor"], { slot: "progress", match: /progress/ }),
    r("pills", "Blade", "mdi:saw-blade", ["sensor"], { match: /blade/ }),
  ],
  computer: [
    r("pills", "Uptime", "mdi:clock-outline", ["sensor"], { match: /uptime|boot/ }),
    r("pills", "Temperature", "mdi:thermometer", ["sensor"], { cls: ["temperature"], match: /temp/ }),
    r("pills", "Network", "mdi:lan", ["binary_sensor"], { main: true, cls: ["connectivity"] }),
    r("pills", "Download", "mdi:arrow-down", ["sensor"], { match: /download|_rx|received/ }),
    r("pills", "Upload", "mdi:arrow-up", ["sensor"], { match: /upload|_tx|sent/ }),
    r("charts", "CPU", "mdi:cpu-64-bit", ["sensor"], { match: /cpu|processor/, extra: { hours: 24 } }),
    r("charts", "Memory", "mdi:memory", ["sensor"], { match: /memory|ram/, extra: { hours: 24 } }),
    r("meters", "Disk", "mdi:harddisk", ["sensor"], { match: /disk|storage|drive/, extra: { max: 100 } }),
  ],
  purifier: [
    r("switches", "Power", "mdi:power", ["fan", "switch"], { main: true }),
    r("pills", "Air quality", "mdi:air-filter", ["sensor"], { slot: "air_quality", cls: ["pm25", "aqi", "pm10"], match: /pm2|aqi|air_quality/ }),
    r("pills", "Filter", "mdi:air-filter", ["sensor"], { slot: "filter", match: /filter/ }),
    r("selects", "Mode", "mdi:tune-variant", ["fan", "select"], { main: true, match: /mode/ }),
    r("numbers", "Speed", "mdi:fan", ["fan", "number"], { main: true, match: /speed|level/ }),
  ],
  speaker: [r("selects", "Source", "mdi:import", ["media_player", "select"], { main: true, match: /source|input/ })],
  // a heat pump (Viessmann's names, which most makes share in English): what it heats with, its hot water, its health
  heat_pump: [
    r("selects", "Heating", "mdi:radiator", ["climate"], { main: true, extra: { attribute: "hvac_mode" } }),
    r("selects", "Program", "mdi:calendar-clock", ["climate"], { main: true, extra: { attribute: "preset_mode" } }),
    r("pills", "Outside", "mdi:thermometer", ["sensor"], { cls: ["temperature"], match: /outside|outdoor|ambient/ }),
    r("pills", "Flow", "mdi:thermometer-chevron-up", ["sensor"], { match: /(^|\s)supply_temperature|flow_temp|leaving_water|outlet_water/ }),
    r("pills", "Return", "mdi:thermometer-chevron-down", ["sensor"], { match: /return_temp|return_water|inlet_water/ }),
    r("pills", "Hot water", "mdi:water-boiler", ["sensor"], { match: /dhw_storage|dhw.*temp|hot_water.*temp|tank_temp/ }),
    r("pills", "Compressor", "mdi:heat-pump-outline", ["binary_sensor", "sensor"], { match: /compressor(?!_(hours|starts|phase))/ }),
    r("pills", "Energy today", "mdi:lightning-bolt", ["sensor"], { cls: ["energy"], match: /consumption_today|power_consumption_today|energy_today|today|daily/ }),
    r("pills", "SPF", "mdi:gauge", ["sensor"], { match: /spf_total|(^|\s)spf|(^|_)cop(_|$|\s)|performance_factor/ }),
    r("selects", "Hot water mode", "mdi:water-boiler", ["select", "water_heater"], { match: /dhw.*mode|dhw_operating|hot_water.*mode/, extra: { attribute: "operation_mode" } }),
    r("numbers", "Hot water", "mdi:water-thermometer", ["number", "water_heater"], { match: /(^|\s)dhw_temperature|dhw_target|hot_water.*target|domestic_hot_water/ }),
    r("numbers", "Comfort", "mdi:sofa-outline", ["number", "input_number"], { match: /comfort.*temp|comfort_heating/ }),
    r("numbers", "Normal", "mdi:home-thermometer-outline", ["number", "input_number"], { match: /normal.*temp/ }),
    r("numbers", "Reduced", "mdi:weather-night", ["number", "input_number"], { match: /reduced.*temp|eco.*temp/ }),
    r("numbers", "Curve shift", "mdi:arrow-up-down", ["number"], { match: /curve_shift|heating_curve_shift/ }),
    r("numbers", "Curve slope", "mdi:chart-line-variant", ["number"], { match: /curve_slope|heating_curve_slope/ }),
    r("buttons", "Hot water now", "mdi:water-plus", ["button", "script"], { match: /(^|\s)activate_onetime|one_time_charge_on|dhw_boost|hot_water_boost/ }),
  ],
  // an air conditioner: a climate's own modes (any make), and the switches its integration adds (Tuya's, Midea's…)
  aircon: [
    r("pills", "Room", "mdi:home-thermometer-outline", ["climate"], { main: true, extra: { attribute: "current_temperature" } }),
    r("pills", "Humidity", "mdi:water-percent", ["climate"], { main: true, extra: { attribute: "current_humidity" } }),
    r("pills", "Outside", "mdi:thermometer", ["sensor"], { cls: ["temperature"], match: /outside|outdoor|ambient/ }),
    r("pills", "Power", "mdi:lightning-bolt", ["sensor"], { cls: ["power"], match: /power/ }),
    r("numbers", "Target", "mdi:thermometer", ["climate"], { main: true }),
    r("selects", "Mode", "mdi:thermostat", ["climate"], { main: true, extra: { attribute: "hvac_mode" } }),
    r("selects", "Fan", "mdi:fan", ["climate"], { main: true, extra: { attribute: "fan_mode" } }),
    r("selects", "Swing", "mdi:arrow-oscillating", ["climate"], { main: true, extra: { attribute: "swing_mode" } }),
    r("selects", "Preset", "mdi:tune-variant", ["climate"], { main: true, extra: { attribute: "preset_mode" } }),
    r("switches", "Sleep", "mdi:sleep", ["switch"], { match: /sleep/ }),
    r("switches", "Turbo", "mdi:rocket-launch-outline", ["switch"], { match: /turbo|boost|strong|powerful/ }),
    r("switches", "Display", "mdi:led-on", ["switch", "light"], { match: /display|screen|led|panel_light/ }),
  ],
};

/** the attribute a climate's row reads must be there (a climate without swing: no swing row) */
const ATTR_LIST: Record<string, string> = { hvac_mode: "hvac_modes", fan_mode: "fan_modes", swing_mode: "swing_modes", preset_mode: "preset_modes", operation_mode: "operation_list" };
function attrThere(hass: HomeAssistant, id: string, row: Row): boolean {
  const attr = row.extra?.attribute as string | undefined;
  const dom = id.split(".")[0];
  if (!attr || !["climate", "water_heater"].includes(dom)) return true;
  const a = hass.states[id]?.attributes ?? {};
  const list = ATTR_LIST[attr];
  return list ? Array.isArray(a[list]) && (a[list] as unknown[]).length > 1 : a[attr] !== undefined && a[attr] !== null;
}

type Reg = Record<string, { device_id?: string; translation_key?: string; hidden?: boolean; entity_category?: string | null }>;
const regOf = (hass?: HomeAssistant) => (hass as unknown as { entities?: Reg } | undefined)?.entities;

/** The entities of the device the card's entity belongs to (the registry's), else those sharing its id's prefix. */
export function deviceEntities(hass: HomeAssistant | undefined, id: string | undefined): string[] {
  if (!hass || !id) return [];
  const reg = regOf(hass);
  const dev = reg?.[id]?.device_id;
  if (reg && dev) return Object.entries(reg).filter(([, e]) => e.device_id === dev && !e.hidden).map(([k]) => k);
  // no registry (a demo): the ids that start alike – switch.linea_mini → *.linea_mini…
  const prefix = id.split(".")[1]?.replace(/_(operation_state|machine_state|state|power|main|heating)$/, "");
  if (!prefix) return [id];
  return Object.keys(hass.states).filter((k) => k === id || k.split(".")[1]?.startsWith(prefix));
}

/** what a row is found by: the entity's id, its name, its translation key */
const said = (hass: HomeAssistant, id: string) => {
  const e = regOf(hass)?.[id];
  const st = hass.states[id];
  return `${id.split(".")[1]} ${e?.translation_key ?? ""} ${String(st?.attributes.friendly_name ?? "").toLowerCase().replace(/\s+/g, "_")}`;
};

/** One row's entity: a known machine's, a slot's, the card's own, else the device's best fit (not one already taken). */
function find(hass: HomeAssistant, c: MachineConfig & Record<string, any>, row: Row, pool: string[], taken: Set<string>, esp?: Espresso): string {
  const ok = (id?: string) => !!id && !taken.has(id) && row.domain.includes(id.split(".")[0]) && (!hass.states || !!hass.states[id]);
  if (esp && row.esp && ok(esp[row.esp] as string)) return esp[row.esp] as string;
  if (esp && row.counter !== undefined && ok(esp.counters[row.counter])) return esp.counters[row.counter];
  if (row.slot && ok(c[row.slot])) return c[row.slot];
  if (row.main && ok(c.entity)) return c.entity!;
  const fits = pool.filter((id) => ok(id) && id !== c.entity);
  const byCls = row.cls ? fits.find((id) => row.cls!.includes(String(hass.states[id]?.attributes.device_class ?? ""))) : undefined;
  if (byCls && (!row.match || row.match.test(said(hass, byCls)) || row.cls)) return byCls;
  return (row.match && fits.find((id) => row.match!.test(said(hass, id)))) || "";
}

/**
 * The kind's rows, each with the entity of the device that fits it ("" where none does), the card's own rows kept
 * after them (a row of the same entity or name not twice). A Home Connect appliance: its programs as one row.
 */
export function fillSidebar(hass: HomeAssistant | undefined, c: MachineConfig & Record<string, any>): Partial<Record<SidebarList, Record<string, unknown>[]>> {
  const out: Partial<Record<SidebarList, Record<string, unknown>[]>> = {};
  const add = (l: SidebarList, x: Record<string, unknown>) => (out[l] ??= []).push(x);
  const known = knownIntegration(hass, c);
  const rows = known.home_connect ? [] : (SIDEBAR_TEMPLATES[c.kind ?? ""] ?? []);
  if (known.home_connect) add("programs", { name: tr("Programs"), icon: "mdi:format-list-checks", home_connect: known.home_connect });
  const esp = known.la_marzocco ? espresso(hass, known.la_marzocco) : undefined;
  const pool = deviceEntities(hass, c.entity);
  const taken = new Set<string>();
  const seen = new Set<string>();
  for (const row of rows) {
    let id = hass ? find(hass, c, row, pool, taken, esp) : "";
    if (id && hass && !attrThere(hass, id, row)) id = "";
    // the card's own entity may serve more rows (a fan: its power, its mode, its speed)
    if (id && id !== c.entity) taken.add(id);
    add(row.list, { entity: id, name: tr(row.name), icon: row.icon, ...(row.extra ?? {}) });
    seen.add(row.name.toLowerCase());
    if (id) seen.add(id);
  }
  // a robot: its start, pause and dock – actions, no entity of their own
  const robot = c.kind === "vacuum" || c.kind === "mower" ? (c.kind === "mower" ? "lawn_mower" : "vacuum") : "";
  if (robot && c.entity) {
    const act = (service: string, name: string, icon: string) => add("buttons", { name: tr(name), icon, action: { action: "perform-action", perform_action: `${robot}.${service}`, target: { entity_id: c.entity } } });
    act(robot === "vacuum" ? "start" : "start_mowing", robot === "vacuum" ? "Clean" : "Mow", "mdi:play");
    act("pause", "Pause", "mdi:pause");
    act(robot === "vacuum" ? "return_to_base" : "dock", "Back to its dock", "mdi:home-import-outline");
  }
  for (const l of ["switches", "pills", "numbers", "selects", "buttons", "charts", "meters", "programs"] as SidebarList[]) {
    for (const x of (c[l] as unknown[] | undefined) ?? []) {
      const item = (typeof x === "string" ? { entity: x } : x) as Record<string, unknown>;
      const own = (out[l] ?? []).find((y) => (item.name && String(y.name).toLowerCase() === String(item.name).toLowerCase()) || (item.entity && y.entity === item.entity));
      if (own) Object.assign(own, item, { entity: item.entity || own.entity });
      else add(l, item);
    }
  }
  return out;
}

/** Fills the rows left empty again from the device (its entity changed, an entity added since). */
export function refillSidebar(hass: HomeAssistant | undefined, c: MachineConfig & Record<string, any>): Record<string, unknown> {
  const fresh = fillSidebar(hass, { ...c, ...Object.fromEntries(Object.keys(SIDEBAR_LISTS_EMPTY).map((k) => [k, undefined])) });
  const next: Record<string, unknown> = { ...c };
  const used = new Set<string>();
  for (const l of Object.keys(SIDEBAR_LISTS_EMPTY) as SidebarList[]) for (const x of ((c[l] as Record<string, unknown>[] | undefined) ?? [])) if (x.entity) used.add(String(x.entity));
  for (const l of Object.keys(SIDEBAR_LISTS_EMPTY) as SidebarList[]) {
    const items = (c[l] as unknown[] | undefined)?.map((x): Record<string, unknown> => (typeof x === "string" ? { entity: x } : { ...(x as Record<string, unknown>) }));
    if (!items) continue;
    for (const x of items) {
      if (x.entity || x.action) continue;
      const hit = fresh[l]?.find((y) => String(y.name).toLowerCase() === String(x.name ?? "").toLowerCase() && y.entity && !used.has(String(y.entity)));
      if (hit) {
        x.entity = hit.entity;
        used.add(String(hit.entity));
      }
    }
    next[l] = items;
  }
  return next;
}
const SIDEBAR_LISTS_EMPTY: Record<SidebarList, true> = { switches: true, pills: true, numbers: true, selects: true, buttons: true, charts: true, meters: true, programs: true };
