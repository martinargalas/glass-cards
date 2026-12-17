import { tr } from "../i18n";
import type { HomeAssistant } from "./types";

export type WasherPhase = "run" | "pause" | "done" | "off";

/**
 * Where a washer's (or dryer's, dishwasher's) phase comes from:
 *   entity   its job / operation / status sensor – or a binary sensor (on = running),
 *            or a power sensor in W (running above `run_above`)
 *   machine  SmartThings: the machine state (run / pause / stop), next to the job state;
 *            LocalThings: its machine state (active / pause / idle), next to its progress
 *   power    on until switched off (default `binary_sensor.<name>_power` with SmartThings)
 * and, for an integration of its own, the states that mean each phase.
 */
export interface WasherSource {
  entity: string;
  machine?: string;
  power?: string;
  run_states?: string[];
  pause_states?: string[];
  done_states?: string[];
  /** a power sensor as `entity`: running above this many W (default 5) */
  run_above?: number;
}

// the states of SmartThings, LocalThings, LG ThinQ, Home Connect, Miele, Electrolux, Haier, Whirlpool – lower case, `_` for spaces
const RUN = [
  "run", "running", "in_use", "inuse", "on_going", "ongoing", "active", "working",
  "wash", "washing", "pre_wash", "prewash", "main_wash", "soak", "soaking", "weight_sensing", "detecting", "sensing",
  "ai_wash", "air_wash", "delay_wash", "rinse", "rinsing", "ai_rinse", "spin", "spinning", "ai_spin",
  "dry", "drying", "steam", "steaming", "refresh", "refreshing", "cooling", "cool_down", "anti_crease", "wrinkle_prevent",
  // LocalThings writes them run together
  "weightsensing", "laundrysensing", "delaywash", "airwashing", "aidrying", "predrain", "dryingwithdooropen", "sanitizing",
];
const PAUSE = ["pause", "paused", "rinse_hold", "action_required", "actionrequired", "interrupted"];
const DONE = ["finish", "finished", "end", "ended", "program_ended", "complete", "completed", "done", "end_of_cycle"];

export const washerState = (s: string | undefined) => (s ?? "").toLowerCase().replace(/[\s-]+/g, "_");

/** `sensor.<name>_washer_job_state` → its SmartThings siblings */
export const washerIds = (job: string, machine?: string, power?: string) => {
  const base = (machine ?? job).match(/^sensor\.(.+?)_washer_(?:machine|job)_state$/)?.[1];
  return {
    machine: machine ?? (base ? `sensor.${base}_washer_machine_state` : undefined),
    power: power ?? (base ? `binary_sensor.${base}_power` : undefined),
  };
};

/** SmartThings' job state: the source names its machine state itself */
export const isSmartThingsJob = (id: string) => /^sensor\..+_washer_job_state$/.test(id);

/** run / pause / done (finished, still switched on) / off */
export function washerPhase(hass: HomeAssistant | undefined, src: WasherSource): WasherPhase {
  const ids = washerIds(src.entity, src.machine, src.power);
  const st = hass?.states[src.entity];
  if (!st) return "off";
  const s = washerState(st.state);
  const has = (list: string[] | undefined, def: string[]) => (list ? list.map(washerState) : def).includes(s);

  if (src.entity.startsWith("binary_sensor.")) return s === "on" ? "run" : "off";
  // a switch (an oven's, a plug's): on while it runs
  if (/^(switch|input_boolean)\./.test(src.entity)) return s === "on" ? "run" : "off";
  const watts = parseFloat(st.state);
  if (Number.isFinite(watts) && /^(W|kW)$/.test(st.attributes.unit_of_measurement ?? "")) {
    return watts * (st.attributes.unit_of_measurement === "kW" ? 1000 : 1) > (src.run_above ?? 5) ? "run" : "off";
  }

  if (has(src.done_states, DONE)) {
    // done until it's switched off (no power sensor: for 30 minutes). SmartThings stops reporting once the
    // washer is switched off and keeps "on" for days (17. 10.): after 3 hours "done" is over regardless.
    const power = hass?.states[ids.power ?? ""]?.state;
    const since = Date.now() - new Date(st.last_changed).getTime();
    return since < 3 * 3600000 && (power === "on" || (power === undefined && since < 30 * 60000)) ? "done" : "off";
  }
  const machine = hass?.states[ids.machine ?? ""];
  if (machine) {
    // SmartThings / LocalThings: the job state says what, the machine state whether – but a job of none (idle) is over
    if (s === "none" || s === "idle") return "off";
    const m = washerState(machine.state);
    return m === "run" || m === "active" ? "run" : m === "pause" ? "pause" : "off";
  }
  if (has(src.pause_states, PAUSE)) return "pause";
  return has(src.run_states, RUN) ? "run" : "off";
}

/** The entities a washer's phase reads – for render-on-change tracking. */
export const washerEntities = (src: WasherSource) => {
  const ids = washerIds(src.entity, src.machine, src.power);
  return [src.entity, ids.machine, ids.power].filter((x): x is string => !!x);
};

/** A washing machine's cycle; the machine's other states fall into these. `name` is translated (src/i18n). */
export const WASHER_STAGES: { state: string | string[]; name: string; icon?: string }[] = [
  {
    state: [
      "weight_sensing", "detecting", "sensing", "pre_wash", "prewash", "main_wash", "wash", "washing", "soak", "soaking", "ai_wash", "air_wash", "delay_wash",
      "weightsensing", "laundrysensing", "delaywash", "airwashing", "predrain",
    ],
    name: "Washing",
    icon: "mdi:washing-machine",
  },
  { state: ["rinse", "rinsing", "ai_rinse", "rinse_hold"], name: "Rinsing", icon: "mdi:water-sync" },
  { state: ["spin", "spinning", "ai_spin"], name: "Spinning", icon: "mdi:sync" },
  {
    state: ["finish", "finished", "end", "ended", "program_ended", "complete", "completed", "done", "end_of_cycle", "cooling", "cool_down", "anti_crease", "wrinkle_prevent"],
    name: "Done",
    icon: "mdi:check",
  },
];

/** A stage's name in the UI language. */
export const stageName = (g: { name: string }) => tr(g.name);

/** where it says when the cycle ends: its own `completion`, else SmartThings' `…_completion_time` next to the machine state */
export const completionOf = (src: { machine?: string; completion?: string }) =>
  src.completion ?? (src.machine?.endsWith("_machine_state") ? src.machine.replace(/_machine_state$/, "_completion_time") : undefined);

const stored = (key: string): number => {
  try {
    return Number(localStorage.getItem(key) ?? NaN);
  } catch {
    return NaN;
  }
};
const store = (key: string, v?: number) => {
  try {
    v === undefined ? localStorage.removeItem(key) : localStorage.setItem(key, String(v));
  } catch {
    /* private mode: the machine's own last change will do */
  }
};

/**
 * The cycle as a share done (0–100), for a washer that says no progress of its own: from when it started running
 * (kept across a pause and a reload) to when it will end (`completion`, else now + `remaining` minutes). NaN when
 * it isn't running or nothing says when it ends.
 */
export function washerCycle(hass: HomeAssistant | undefined, src: WasherSource & { remaining?: string; completion?: string }): number {
  const m = hass?.states[src.machine ?? src.entity];
  const key = `glass-washer-start:${src.machine ?? src.entity}`;
  const offKey = `glass-washer-off:${src.machine ?? src.entity}`;
  const phase = washerPhase(hass, src);
  if (!hass || !m || (phase !== "run" && phase !== "pause")) {
    store(key);
    // the last time it was seen not washing: the next cycle can't have started before
    store(offKey, Date.now());
    return NaN;
  }
  let start = stored(key);
  // SmartThings keeps "run" between two loads: the cycle began after the last end seen
  const off = stored(offKey);
  const changed = Math.max(Date.parse(m.last_changed), Number.isFinite(off) ? off : 0);
  // none kept, or left over from an earlier cycle (none runs 6 h): the machine's last change
  if (!Number.isFinite(start) || start < changed - 6 * 3600_000) start = changed;
  if (!Number.isFinite(start) || start > Date.now()) return NaN;
  store(key, start);
  let end = Date.parse(hass.states[completionOf(src) ?? ""]?.state ?? "");
  if (!Number.isFinite(end)) {
    const rem = hass.states[src.remaining ?? ""];
    const r = rem ? parseFloat(rem.state) : NaN;
    // minutes, or h:mm as SmartThings' remaining time says it
    const hm = rem?.state.match(/^(\d+):(\d{2})/);
    const min = hm ? Number(hm[1]) * 60 + Number(hm[2]) : /^h/.test(rem?.attributes.unit_of_measurement ?? "") ? r * 60 : r;
    if (Number.isFinite(min)) end = Date.now() + min * 60_000;
  }
  if (!Number.isFinite(end) || end <= start) return NaN;
  return Math.min(100, Math.max(0, ((Date.now() - start) / (end - start)) * 100));
}
