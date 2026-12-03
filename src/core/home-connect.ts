import { tr } from "../i18n";
import type { HassEntity, HomeAssistant } from "./types";

/**
 * A Home Connect appliance (Bosch, Siemens, Neff, Gaggenau – a dishwasher, a coffee machine) found
 * from one reference: any of its entities (`sensor.dishwasher_operation_state`) or the prefix its
 * entities share (`dishwasher`). With Home Assistant's entity registry at hand (hass.entities) the
 * rest are the same device's entities by what they are (their translation key) – right whatever the
 * entities were renamed to; without it (the demo) by the prefix and the integration's own names.
 */
export interface HomeConnect {
  /** what it is, from its programs: a dishwasher's wash cycles or a coffee machine's drinks */
  kind: "dishwasher" | "coffee" | "other";
  /** sensor: inactive, ready, delayedstart, run, pause, actionrequired, finished, error, aborting */
  state: string;
  progress: string;
  /** sensor: a timestamp – when the program ends */
  finish: string;
  /** sensor: open, closed, locked */
  door: string;
  /** select: the program to start / the one running */
  selected: string;
  active: string;
  power: string;
  stop: string;
  pause: string;
  resume: string;
  /** binary_sensor: on while the appliance lets it be started from here */
  remote: string;
  /** the program's options: switches (Extra dry, Speed+…) */
  options: string[];
  /** the program's options that are a choice (a coffee's strength, its temperature) – selects */
  choices: string[];
  /** … or an amount (a coffee's size in ml) – numbers */
  amounts: string[];
  /** what wants a hand: sensors present while so (Water tank empty, Drip tray full…) */
  alerts: string[];
  /** how many it made: counters (Coffees, Espressos…) */
  counters: string[];
}

/** A program on its way – the tile in its colour, the ring in the picture's place. */
export const HC_ACTIVE = new Set(["run", "pause", "delayedstart", "actionrequired", "aborting", "finished"]);
/** a switch on the device that is no option of the program */
const NOT_OPTION = /(^|_)(power|child_lock|lock|sabbath|light|sound|brightness|display|eco_as_default|cup_warmer)/;
/** a select or a number on the device that is no option of the program (its settings) */
const NOT_CHOICE = /(^|_)(selected_program|active_program|current_program|start_in|delayed_start|time_format|clock|language|water_hardness|cup_warmer|brightness|color|programs?)$/;
/** the options the integration names so (the demo, an install without the registry) */
const OPTION_SUFFIXES = ["extra_dry", "vario_speed", "intensive_zone", "hygiene", "half_load", "silence_on_demand", "brilliance_dry", "eco_dry", "zeolite_dry"];
const CHOICE_SUFFIXES = ["bean_amount", "coffee_temperature", "bean_container", "flow_rate", "coffee_milk_ratio", "hot_water_temperature"];
const AMOUNT_SUFFIXES = ["fill_quantity"];
const ALERT_SUFFIXES = ["bean_container_empty", "water_tank_empty", "drip_tray_full", "empty_milk_tank", "keep_milk_tank_cool", "descaling_in_20_cups", "descaling_in_15_cups", "descaling_in_10_cups", "descaling_in_5_cups", "device_should_be_descaled", "device_descaling_overdue", "device_descaling_blockage", "device_should_be_cleaned", "device_cleaning_overdue", "salt_nearly_empty", "rinse_aid_nearly_empty"];
const ALERT = /(_empty|_full|tank_cool|descal|_cleaned|cleaning_overdue|calc_n_clean|nearly_empty)/;
const COUNTER_SUFFIXES = ["coffee_counter", "espresso_counter", "coffee_and_milk_counter", "milk_counter", "hot_water_counter"];
const COUNTER = /counter/;

const KEYS: Record<"state" | "progress" | "finish" | "door" | "selected" | "active" | "power" | "stop" | "pause" | "resume" | "remote", [string, string[]]> = {
  state: ["sensor", ["operation_state"]],
  progress: ["sensor", ["program_progress"]],
  finish: ["sensor", ["program_finish_time", "finish_time"]],
  door: ["sensor", ["door"]],
  selected: ["select", ["selected_program"]],
  active: ["select", ["active_program"]],
  power: ["switch", ["power"]],
  stop: ["button", ["stop_program"]],
  pause: ["button", ["pause_program"]],
  resume: ["button", ["resume_program"]],
  remote: ["binary_sensor", ["remote_start", "remote_control_start_allowed", "remote_start_allowance"]],
};

const cache = new WeakMap<object, Map<string, HomeConnect>>();

export function homeConnect(hass: HomeAssistant | undefined, ref: string): HomeConnect {
  const reg = (hass as unknown as { entities?: Record<string, { device_id?: string; translation_key?: string; platform?: string; hidden?: boolean }> })?.entities;
  const memo = reg ? (cache.get(reg) ?? cache.set(reg, new Map()).get(reg)!) : undefined;
  const hit = memo?.get(ref);
  if (hit && hass?.states[hit.selected]) return { ...hit, kind: kindOf(hass, hit) };
  const prefix = ref.includes(".") ? ref.split(".")[1].replace(/_(operation_state|program_progress|program_finish_time|door|selected_program|active_program|power)$/, "") : ref;
  const out = {} as HomeConnect;
  const o = out as unknown as Record<string, string>;
  for (const [k, [dom, sfx]] of Object.entries(KEYS)) o[k] = `${dom}.${prefix}_${sfx[0]}`;
  out.options = OPTION_SUFFIXES.map((s) => `switch.${prefix}_${s}`);
  out.choices = CHOICE_SUFFIXES.map((s) => `select.${prefix}_${s}`);
  out.amounts = AMOUNT_SUFFIXES.map((s) => `number.${prefix}_${s}`);
  out.alerts = ALERT_SUFFIXES.map((s) => `sensor.${prefix}_${s}`);
  out.counters = COUNTER_SUFFIXES.map((s) => `sensor.${prefix}_${s}`);
  // the registry: the device's own entities, by what they are
  const anchor = ref.includes(".") ? ref : out.state;
  const dev = reg?.[anchor]?.device_id;
  if (reg && dev) {
    const mine = Object.entries(reg).filter(([, e]) => e.device_id === dev && !e.hidden);
    out.options = [];
    out.choices = [];
    out.amounts = [];
    out.alerts = [];
    out.counters = [];
    for (const [id, e] of mine) {
      const dom = id.split(".")[0];
      const key = e.translation_key ?? id.split(".")[1].slice(prefix.length + 1);
      for (const [k, [d, keys]] of Object.entries(KEYS)) if (d === dom && keys.some((x) => key === x || key.endsWith("_" + x))) o[k] = id;
      if (dom === "switch" && !NOT_OPTION.test(key)) out.options.push(id);
      else if (dom === "select" && !NOT_CHOICE.test(key)) out.choices.push(id);
      else if (dom === "number" && !NOT_CHOICE.test(key)) out.amounts.push(id);
      else if (dom === "sensor" && COUNTER.test(key)) out.counters.push(id);
      else if (dom === "sensor" && ALERT.test(key)) out.alerts.push(id);
    }
  }
  out.kind = kindOf(hass, out);
  memo?.set(ref, out);
  return out;
}

/** a coffee machine's programs are drinks (consumer_products_coffee_maker_program_…), a dishwasher's wash cycles (dishcare_…) */
function kindOf(hass: HomeAssistant | undefined, hc: HomeConnect): HomeConnect["kind"] {
  const sel = hass?.states[hc.selected];
  const o = String(sel?.state ?? "") + " " + ((sel?.attributes.options as string[] | undefined) ?? []).join(" ");
  return /coffee_maker/.test(o) ? "coffee" : /dishcare|dishwasher/.test(o) ? "dishwasher" : "other";
}

const PROGRAMS: Record<string, string> = {
  // a dishwasher's
  intensiv_70: "Intensive 70°",
  auto_1: "Auto 35–45°",
  auto_2: "Auto 45–65°",
  auto_3: "Auto 65–75°",
  eco_50: "Eco 50°",
  quick_45: "Quick 45°",
  quick_65: "Quick 65°",
  glas_40: "Glass 40°",
  night_wash: "Silence",
  pre_rinse: "Pre-rinse",
  machine_care: "Machine care",
  kurz_60: "Short 60°",
  // a coffee machine's drinks
  ristretto: "Ristretto",
  espresso: "Espresso",
  espresso_doppio: "Espresso doppio",
  coffee: "Coffee",
  x_l_coffee: "XL coffee",
  caffe_grande: "Caffe grande",
  espresso_macchiato: "Espresso macchiato",
  cappuccino: "Cappuccino",
  latte_macchiato: "Latte macchiato",
  caffe_latte: "Caffe latte",
  milk_froth: "Milk froth",
  warm_milk: "Warm milk",
  americano: "Americano",
  flat_white: "Flat white",
  cortado: "Cortado",
  hot_water: "Hot water",
};

/** The program's name: Home Assistant's own words for the option (in the user's language), else ours. */
export function programName(hass: HomeAssistant | undefined, select: HassEntity | undefined, option?: string): string {
  const o = option ?? select?.state;
  if (!o || o === "unknown" || o === "unavailable") return "";
  const own = select ? hass?.formatEntityState?.(select, o) : undefined;
  if (own && own !== o) return own;
  const key = o.replace(/^.*_program_/, "").replace(/^(beverage|coffee_world|cleaning)_/, "");
  return PROGRAMS[key] ? tr(PROGRAMS[key]) : pretty(key);
}

const pretty = (k: string) => k.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

/** A program option's value as people say it: Home Assistant's own words, else ours (Strong, 92 °C). */
export function choiceName(hass: HomeAssistant | undefined, select: HassEntity | undefined, option: string): string {
  const own = select ? hass?.formatEntityState?.(select, option) : undefined;
  if (own && own !== option) return own;
  // consumer_products_coffee_maker_enum_type_bean_amount_strong_plus → strong plus; …_coffee_temperature_92_c → 92 °C
  const key = select?.entity_id.split(".")[1].replace(/^.*?_(bean_amount|coffee_temperature|bean_container|flow_rate|coffee_milk_ratio|hot_water_temperature)$/, "$1") ?? "";
  let v = option.replace(/^.*enum_type_/, "");
  if (key && v.startsWith(key + "_")) v = v.slice(key.length + 1);
  const deg = v.match(/^(\d+)_([cf])$/i);
  if (deg) return `${deg[1]} °${deg[2].toUpperCase()}`;
  const pct = v.match(/^(\d+)_percent$/);
  if (pct) return `${pct[1]} %`;
  const plus = v.match(/^(.*?)((_plus)+)$/);
  const base = plus ? plus[1] : v;
  return tr(pretty(base)) + (plus ? "+".repeat(plus[2].length / 5) : "");
}

/** The appliance's state as people say it (Home Assistant's own words where it has them). */
export function stateWord(hass: HomeAssistant | undefined, st: HassEntity | undefined, kind: HomeConnect["kind"] = "dishwasher"): string {
  if (!st || st.state === "unavailable" || st.state === "unknown") return tr("Unavailable");
  const own = hass?.formatEntityState?.(st);
  if (own && own !== st.state) return own;
  const W: Record<string, string> = {
    inactive: kind === "coffee" ? "Standby" : "Off",
    ready: "Ready",
    delayedstart: "Delayed start",
    run: kind === "coffee" ? "Making" : "Washing",
    pause: "Paused",
    actionrequired: "Needs attention",
    finished: kind === "coffee" ? "Ready" : "Finished",
    error: "Error",
    aborting: "Stopping",
  };
  return W[st.state] ? tr(W[st.state]) : st.state;
}

/** What wants a hand now: the alerts present (Water tank empty…), their names short. */
export function alertsOf(hass: HomeAssistant | undefined, hc: HomeConnect): { id: string; name: string; urgent: boolean }[] {
  // urgent: it stops the machine now (the water, the beans, the tray) – not a reminder for later (descale in 20 cups)
  return hc.alerts.filter((id) => hass?.states[id]?.state === "present").map((id) => ({ id, name: alertName(hass, hc, id), urgent: !/_in_\d+_cups|nearly_empty|keep_milk/.test(id) }));
}

const ALERTS: Record<string, string> = {
  bean_container_empty: "Beans empty",
  water_tank_empty: "Water tank empty",
  drip_tray_full: "Drip tray full",
  empty_milk_tank: "Milk container empty",
  keep_milk_tank_cool: "Keep the milk cool",
  device_should_be_descaled: "Descale it",
  device_descaling_overdue: "Descale it",
  device_should_be_cleaned: "Clean it",
  device_cleaning_overdue: "Clean it",
  salt_nearly_empty: "Salt nearly empty",
  rinse_aid_nearly_empty: "Rinse aid nearly empty",
};
function alertName(hass: HomeAssistant | undefined, hc: HomeConnect, id: string) {
  const key = ((hass as unknown as { entities?: Record<string, { translation_key?: string }> })?.entities?.[id]?.translation_key ?? id.split(".")[1]).replace(/^.*?(bean_container_empty|water_tank_empty|drip_tray_full|empty_milk_tank|keep_milk_tank_cool|device_\w+|descaling_in_\d+_cups|salt_nearly_empty|rinse_aid_nearly_empty)$/, "$1");
  if (/^descaling_in_\d+_cups$/.test(key)) return tr("Descale in {n} cups").replace("{n}", key.match(/\d+/)![0]);
  return ALERTS[key] ? tr(ALERTS[key]) : partName(hass, hc, id);
}

/** An entity's own name without the device's in front ("Dishwasher Extra dry" → "Extra dry"). */
export function partName(hass: HomeAssistant | undefined, hc: HomeConnect, id: string): string {
  const fn = String(hass?.states[id]?.attributes.friendly_name ?? id.split(".")[1]);
  const dev = String(hass?.states[hc.state]?.attributes.friendly_name ?? "").split(" ");
  const w = fn.split(" ");
  let i = 0;
  while (i < dev.length - 1 && i < w.length - 1 && w[i] === dev[i]) i++;
  return w.slice(i).join(" ");
}

const LABELS: Record<string, string> = {
  bean_amount: "Strength",
  coffee_temperature: "Temperature",
  fill_quantity: "Size",
  flow_rate: "Flow",
  coffee_milk_ratio: "Milk",
  bean_container: "Beans",
  hot_water_temperature: "Water temperature",
};
/** A program option's name as people say it (a coffee's Strength, its Size), else its own. */
export function optionLabel(hass: HomeAssistant | undefined, hc: HomeConnect, id: string): string {
  const key = Object.keys(LABELS).find((k) => id.endsWith("_" + k) || (hass as unknown as { entities?: Record<string, { translation_key?: string }> })?.entities?.[id]?.translation_key === k);
  return key ? tr(LABELS[key]) : partName(hass, hc, id);
}

/** A finish time's clock (16:43) – "" without one. */
export function clockOf(st: HassEntity | undefined, lang: string): string {
  const at = st ? Date.parse(st.state) : NaN;
  return Number.isFinite(at) ? new Date(at).toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" }) : "";
}
