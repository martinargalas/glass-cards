import type { HomeAssistant } from "./types";
import blueprintYaml from "../../blueprints/automation/glass_schedule.yaml?raw";

/**
 * The weekly heating schedules of the Glass schedule card: each one a Home Assistant schedule
 * helper (its blocks carrying the mode, temperature and preset in their data) and an automation
 * from the Glass schedule blueprint that puts each block's start onto its thermostats – radiator
 * valves, a room, the whole system's heat pump. The card creates both (an administrator) and
 * removes both again: nothing of a deleted schedule is left behind.
 */

/** A mode of the schedule: its name, its temperature, the devices' preset of that name. */
export interface ScheduleMode {
  id: string;
  name: string;
  temperature: number;
  preset?: string;
  color?: string;
  icon?: string;
}

/** What an hour of the week is: a mode's id, `t:<temperature>` (its own temperature), or "" (nothing – the devices keep theirs). */
export type Slot = string;
/** Monday first, 48 half hours a day (SLOTS). */
export type Week = Slot[][];

interface Block {
  from: string;
  to: string;
  data?: Record<string, unknown>;
}

export interface ScheduleItem {
  id: string;
  name: string;
  icon?: string;
  monday?: Block[];
  tuesday?: Block[];
  wednesday?: Block[];
  thursday?: Block[];
  friday?: Block[];
  saturday?: Block[];
  sunday?: Block[];
}

export const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"] as const;

export const DEFAULT_MODES: ScheduleMode[] = [
  { id: "comfort", name: "Comfort", temperature: 22, preset: "comfort", icon: "mdi:sofa-outline" },
  { id: "eco", name: "Eco", temperature: 19, preset: "eco", icon: "mdi:leaf" },
  { id: "away", name: "Away", temperature: 16, preset: "away", icon: "mdi:home-export-outline" },
];

export const BLUEPRINT_PATH = "glass-cards/glass_schedule.yaml";

/** The schedule's number when the cards created it (its id glass_schedule_<n>). */
export const managedNumber = (id: string): number | undefined => {
  const m = /^glass_schedule_(\d+)$/.exec(id);
  return m ? Number(m[1]) : undefined;
};

/** A day's slots: half hours – a radiator valve's 6:30 is a usual time. */
export const SLOTS = 48;

export const emptyWeek = (): Week => DAYS.map(() => Array<Slot>(SLOTS).fill(""));

const hour = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h + (m || 0) / 60;
};
/** A slot's start (slot 13 → 06:30). */
export const slotTime = (i: number) => `${String(Math.floor(i / 2) % 24).padStart(2, "0")}:${i % 2 ? "30" : "00"}`;
const hhmm = (i: number) => `${slotTime(i)}:00`;

/** A schedule's blocks as half hours of the week (a block's times rounded to them). */
export function toWeek(item: ScheduleItem, modes: ScheduleMode[]): Week {
  const week = emptyWeek();
  DAYS.forEach((d, i) => {
    for (const b of item[d] ?? []) {
      const data = b.data ?? {};
      const mode = typeof data.mode === "string" && modes.some((m) => m.id === data.mode) ? data.mode : undefined;
      const t = Number(data.temperature);
      const slot = mode ?? (Number.isFinite(t) ? `t:${t}` : modes[0]?.id ?? "");
      const from = Math.round(hour(b.from) * 2);
      const to = Math.max(from + 1, Math.round(hour(b.to) * 2));
      for (let h = from; h < Math.min(SLOTS, to); h++) week[i][h] = slot;
    }
  });
  return week;
}

/** A day's half hours as the schedule's blocks: one block a run of the same mode, its data what the automation needs. */
export function toBlocks(day: Slot[], modes: ScheduleMode[]): Block[] {
  const out: Block[] = [];
  let h = 0;
  while (h < SLOTS) {
    const s = day[h];
    let e = h + 1;
    while (e < SLOTS && day[e] === s) e++;
    if (s) {
      const m = modes.find((x) => x.id === s);
      const data: Record<string, unknown> = m ? { mode: m.id, temperature: m.temperature, ...(m.preset ? { preset: m.preset } : {}) } : { temperature: Number(s.slice(2)) };
      out.push({ from: hhmm(h), to: e === SLOTS ? "24:00:00" : hhmm(e), data });
    }
    h = e;
  }
  return out;
}

const days = (week: Week, modes: ScheduleMode[]) => Object.fromEntries(DAYS.map((d, i) => [d, toBlocks(week[i], modes)]));

export async function listSchedules(hass: HomeAssistant): Promise<ScheduleItem[]> {
  return hass.callWS<ScheduleItem[]>({ type: "schedule/list" });
}

/** A schedule's new week (its name and icon kept). */
export async function saveWeek(hass: HomeAssistant, item: ScheduleItem, week: Week, modes: ScheduleMode[]) {
  return hass.callWS<ScheduleItem>({ type: "schedule/update", schedule_id: item.id, name: item.name, ...(item.icon ? { icon: item.icon } : {}), ...days(week, modes) });
}

export async function renameSchedule(hass: HomeAssistant, item: ScheduleItem, name: string) {
  const { id, ...rest } = item;
  return hass.callWS<ScheduleItem>({ type: "schedule/update", schedule_id: id, ...rest, name });
}

/** The thermostats a schedule the cards created heats: its automation's. */
export async function scheduleTargets(hass: HomeAssistant, id: string): Promise<string[]> {
  const cfg = await hass.callApi?.<{ use_blueprint?: { input?: { targets?: string[] | string } } }>("GET", `config/automation/config/${id}`).catch(() => undefined);
  const t = cfg?.use_blueprint?.input?.targets;
  return Array.isArray(t) ? t : t ? [t] : [];
}

export async function setScheduleTargets(hass: HomeAssistant, item: ScheduleItem, targets: string[]) {
  await installBlueprint(hass);
  await hass.callApi!("POST", `config/automation/config/${item.id}`, automation(item, targets));
}

const automation = (item: ScheduleItem, targets: string[]) => ({
  alias: `Glass schedule – ${item.name}`,
  description: "Heats by the weekly schedule set in the Glass schedule card. Created by the card: change it there.",
  use_blueprint: { path: BLUEPRINT_PATH, input: { schedule_entity: `schedule.${item.id}`, targets, use_presets: true } },
});

/**
 * A new schedule: its helper (named glass_schedule_<n> for its id, then given its own name) and
 * its automation from the Glass schedule blueprint (saved into HA first, from the bundle).
 * Needs an administrator.
 */
export async function createSchedule(hass: HomeAssistant, opts: { name: string; targets: string[]; week: Week; modes: ScheduleMode[] }): Promise<ScheduleItem> {
  const taken = new Set((await listSchedules(hass)).map((s) => managedNumber(s.id)).filter((n) => n !== undefined));
  let n = 1;
  while (taken.has(n)) n++;
  const made = await hass.callWS<ScheduleItem>({ type: "schedule/create", name: `Glass schedule ${n}`, icon: "mdi:calendar-clock", ...days(opts.week, opts.modes) });
  const item = await renameSchedule(hass, made, opts.name || `Schedule ${n}`);
  await setScheduleTargets(hass, item, opts.targets);
  return item;
}

/** A schedule the cards created gone: its automation, then the helper (and with the last one the blueprint). */
export async function deleteSchedule(hass: HomeAssistant, id: string) {
  if (managedNumber(id) === undefined) return;
  await hass.callApi!("DELETE", `config/automation/config/${id}`).catch(() => undefined);
  await hass.callWS({ type: "schedule/delete", schedule_id: id }).catch(() => undefined);
  // the last one gone: the blueprint too – nothing of the card's is left behind
  const left = await listSchedules(hass).catch(() => undefined);
  if (left && !left.some((s) => managedNumber(s.id) !== undefined)) {
    await hass.callWS({ type: "blueprint/delete", domain: "automation", path: BLUEPRINT_PATH }).catch(() => undefined);
    installed = false;
  }
}

let installed = false;

/** The bundled blueprint's version: a hash of its text, kept in its source URL. */
const BLUEPRINT_V = (() => {
  let h = 5381;
  for (let i = 0; i < blueprintYaml.length; i++) h = ((h * 33) ^ blueprintYaml.charCodeAt(i)) >>> 0;
  return h.toString(36);
})();
const BLUEPRINT_URL = `https://github.com/martinargalas/glass-cards/blob/main/blueprints/automation/glass_schedule.yaml?v=${BLUEPRINT_V}`;

async function installBlueprint(hass: HomeAssistant) {
  if (installed) return;
  const list = await hass.callWS<Record<string, { metadata?: { source_url?: string } }>>({ type: "blueprint/list", domain: "automation" }).catch(() => ({}) as Record<string, never>);
  if (list[BLUEPRINT_PATH]?.metadata?.source_url !== BLUEPRINT_URL) {
    await hass.callWS({ type: "blueprint/save", domain: "automation", path: BLUEPRINT_PATH.replace(/\.yaml$/, ""), yaml: blueprintYaml, source_url: BLUEPRINT_URL, allow_override: true });
    if (list[BLUEPRINT_PATH]) await hass.callService("automation", "reload").catch(() => undefined);
  }
  installed = true;
}

/** The mode (or own temperature) of an hour: its name, temperature and colour key. */
export function slotInfo(slot: Slot, modes: ScheduleMode[]): { mode?: ScheduleMode; temperature?: number } {
  if (!slot) return {};
  const mode = modes.find((m) => m.id === slot);
  if (mode) return { mode, temperature: mode.temperature };
  const t = Number(slot.slice(2));
  return Number.isFinite(t) ? { temperature: t } : {};
}
