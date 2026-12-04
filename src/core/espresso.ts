import { tr } from "../i18n";
import type { HomeAssistant } from "./types";

/**
 * A La Marzocco espresso machine (Linea Micra, Linea Mini, GS3 – the lever machine on the counter) found
 * from one reference: its power switch (`switch.linea_micra`) or the prefix its entities share. With Home
 * Assistant's entity registry the rest are the same device's entities by what they are (their translation
 * key); without it (the demo) by the prefix and the integration's own names.
 */
export interface Espresso {
  /** switch: the machine on / in standby */
  power: string;
  steam: string;
  /** number: the coffee boiler's target temperature (°C) */
  temp: string;
  /** select: the steam boiler's level (1–3), the prebrew / preinfusion mode */
  steamLevel: string;
  prebrew: string;
  /** binary_sensor: problem while the water tank is empty; on while a shot is pulled; on while it backflushes */
  water: string;
  brewing: string;
  backflush: string;
  /** sensor: the shot's seconds */
  shot: string;
  /** sensor: timestamps – when the boilers are hot */
  coffeeReady: string;
  steamReady: string;
  lastClean: string;
  /** sensor: how many it made */
  counters: string[];
  /** sensor: the boiler's temperature now – warming up while short of the target (a machine without a ready time) */
  current?: string;
  /** button: a backflush now */
  flush: string;
}

const KEYS: Record<Exclude<keyof Espresso, "counters" | "current">, [string, string[], string]> = {
  power: ["switch", ["main"], ""],
  steam: ["switch", ["steam_boiler_enable", "steam_boiler"], "steam_boiler"],
  temp: ["number", ["coffee_temp", "coffee_target_temperature"], "coffee_target_temperature"],
  steamLevel: ["select", ["steam_temp_select", "steam_level"], "steam_level"],
  prebrew: ["select", ["prebrew_infusion_select", "prebrew_infusion_mode"], "prebrew_infusion_mode"],
  water: ["binary_sensor", ["water_tank"], "water_tank_empty"],
  brewing: ["binary_sensor", ["brew_active"], "brewing_active"],
  backflush: ["binary_sensor", ["backflush_enabled"], "backflush_active"],
  shot: ["sensor", ["shot_timer"], "shot_timer"],
  coffeeReady: ["sensor", ["coffee_boiler_ready_time"], "coffee_boiler_ready_time"],
  steamReady: ["sensor", ["steam_boiler_ready_time"], "steam_boiler_ready_time"],
  lastClean: ["sensor", ["last_cleaning_time"], "last_cleaning_time"],
  flush: ["button", ["start_backflush"], "start_backflush"],
};

const cache = new WeakMap<object, Map<string, Espresso>>();

export function espresso(hass: HomeAssistant | undefined, ref: string): Espresso {
  const reg = (hass as unknown as { entities?: Record<string, { device_id?: string; translation_key?: string; hidden?: boolean }> })?.entities;
  const memo = reg ? (cache.get(reg) ?? cache.set(reg, new Map()).get(reg)!) : undefined;
  const hit = memo?.get(ref);
  if (hit) return hit;
  const prefix = ref.includes(".") ? ref.split(".")[1] : ref;
  const out = { counters: [`sensor.${prefix}_total_coffees_made`, `sensor.${prefix}_total_flushes_made`] } as Espresso;
  const o = out as unknown as Record<string, string>;
  for (const [k, [dom, , sfx]] of Object.entries(KEYS)) o[k] = sfx ? `${dom}.${prefix}_${sfx}` : `${dom}.${prefix}`;
  const anchor = ref.includes(".") ? ref : out.power;
  const dev = reg?.[anchor]?.device_id;
  if (reg && dev) {
    const counters: string[] = [];
    for (const [id, e] of Object.entries(reg)) {
      if (e.device_id !== dev || e.hidden) continue;
      const dom = id.split(".")[0];
      const key = e.translation_key ?? "";
      for (const [k, [d, keys]] of Object.entries(KEYS)) if (d === dom && keys.includes(key)) o[k] = id;
      if (dom === "sensor" && /^drink_stats/.test(key)) counters.push(id);
    }
    if (counters.length) out.counters = counters;
  }
  memo?.set(ref, out);
  return out;
}

export type EspressoPhase = "unavailable" | "off" | "heating" | "ready" | "brewing" | "backflush" | "water";

export interface EspressoStatus {
  phase: EspressoPhase;
  /** heating: how far (0–100); brewing: the shot against its target */
  pct: number;
  /** heating: when it is hot (ms) */
  readyAt?: number;
  /** brewing: the shot's seconds */
  secs?: number;
  /** its state in a word */
  word: string;
}

/**
 * What the machine is doing now. Heating: from when Home Assistant learnt the boiler's ready time
 * (that sensor's last change) to that time – how far it got. Brewing: the shot timer against `target` s.
 */
export function espressoStatus(hass: HomeAssistant | undefined, m: Espresso, target = 30): EspressoStatus {
  const S = (id: string) => hass?.states[id];
  const p = S(m.power);
  if (!p || p.state === "unavailable") return { phase: "unavailable", pct: 0, word: tr("Unavailable") };
  if (S(m.backflush)?.state === "on") return { phase: "backflush", pct: 0, word: tr("Backflush") };
  if (p.state === "off" || p.state === "standby" || (p.entity_id.startsWith("binary_sensor.") && p.state !== "on")) return { phase: "off", pct: 0, word: tr("Standby") };
  if (S(m.water)?.state === "on") return { phase: "water", pct: 0, word: tr("Water tank empty") };
  if (S(m.brewing)?.state === "on") {
    const secs = Number(S(m.shot)?.state);
    const s = Number.isFinite(secs) ? secs : 0;
    return { phase: "brewing", pct: Math.min(100, (s / target) * 100), secs: s, word: tr("Brewing") };
  }
  const r = S(m.coffeeReady);
  const at = r ? Date.parse(r.state) : NaN;
  if (Number.isFinite(at) && at > Date.now()) {
    const from = Date.parse(r!.last_changed);
    const pct = at > from ? Math.max(0, Math.min(99, ((Date.now() - from) / (at - from)) * 100)) : 0;
    return { phase: "heating", pct, readyAt: at, word: tr("Warming up") };
  }
  // no ready time: the boiler's temperature against its target – warming up while 1.5 °C short
  const cur = Number(S(m.current ?? "")?.state);
  const goal = Number(S(m.temp)?.state);
  if (Number.isFinite(cur) && Number.isFinite(goal) && cur < goal - 1.5) {
    const pct = Math.max(0, Math.min(99, ((cur - 20) / Math.max(1, goal - 20)) * 100));
    return { phase: "heating", pct, word: tr("Warming up") };
  }
  return { phase: "ready", pct: 0, word: tr("Ready") };
}
