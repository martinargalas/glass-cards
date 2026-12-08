import { DAYS, SLOTS, toBlocks, type ScheduleItem, type ScheduleMode, type Slot } from "../core/schedule-model";

/**
 * The demo home's heating schedules (the Glass schedule card's): kept in the page, as Home
 * Assistant's schedule helpers and their automations would be – made, changed and deleted here.
 */
const MODES: ScheduleMode[] = [
  { id: "comfort", name: "Comfort", temperature: 22, preset: "comfort" },
  { id: "eco", name: "Eco", temperature: 19, preset: "eco" },
  { id: "away", name: "Away", temperature: 16, preset: "away" },
];

const week = (fn: (day: number, h: number) => Slot) => Object.fromEntries(DAYS.map((d, i) => [d, toBlocks(Array.from({ length: SLOTS }, (_, k) => fn(i, k / 2)), MODES)]));

const items: ScheduleItem[] = [
  {
    id: "glass_schedule_1",
    name: "Whole house",
    icon: "mdi:calendar-clock",
    ...week((d, h) => {
      const we = d >= 5;
      if (h < (we ? 7 : 6) || h >= 22) return "eco";
      if (!we && h >= 8 && h < 16) return d === 2 ? "away" : "eco";
      return "comfort";
    }),
  },
  {
    id: "glass_schedule_2",
    name: "Bedroom",
    icon: "mdi:calendar-clock",
    ...week((d, h) => {
      const we = d >= 5;
      if (h < (we ? 8 : 6.5)) return "t:18.5";
      if (h < (we ? 10 : 7.5)) return "t:21";
      if (h >= 21) return h >= 22.5 ? "t:18.5" : "t:20";
      return "t:19";
    }),
  },
  {
    id: "glass_schedule_3",
    name: "Kids' room",
    icon: "mdi:calendar-clock",
    ...week((d, h) => {
      const we = d >= 5;
      if (h < 7 || h >= 20) return "eco";
      if (!we && h >= 8 && h < 14) return "eco";
      return "comfort";
    }),
  },
];

const automations: Record<string, Record<string, unknown>> = {
  glass_schedule_1: { alias: "Glass schedule – Whole house", use_blueprint: { path: "glass-cards/glass_schedule.yaml", input: { schedule_entity: "schedule.glass_schedule_1", targets: ["climate.heat_pump_heating"] } } },
  glass_schedule_2: { alias: "Glass schedule – Bedroom", use_blueprint: { path: "glass-cards/glass_schedule.yaml", input: { schedule_entity: "schedule.glass_schedule_2", targets: ["climate.radiator_4"] } } },
  glass_schedule_3: { alias: "Glass schedule – Kids' room", use_blueprint: { path: "glass-cards/glass_schedule.yaml", input: { schedule_entity: "schedule.glass_schedule_3", targets: ["climate.radiator_5", "climate.radiator_6"] } } },
};

const slug = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");

/** A schedule/* or blueprint/* message for the demo; undefined when it isn't one. */
export function demoScheduleWS(msg: Record<string, unknown>): { result: unknown } | undefined {
  const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));
  switch (msg.type) {
    case "schedule/list":
      return { result: clone(items) };
    case "schedule/create": {
      const { type: _t, id: _i, ...rest } = msg;
      const item = { ...rest, id: slug(String(msg.name)) } as unknown as ScheduleItem;
      items.push(item);
      return { result: clone(item) };
    }
    case "schedule/update": {
      const i = items.findIndex((x) => x.id === msg.schedule_id);
      if (i < 0) throw Object.assign(new Error("Schedule not found"), { code: "not_found" });
      const { type: _t, schedule_id: _s, id: _i, ...rest } = msg;
      items[i] = { ...items[i], ...rest } as ScheduleItem;
      return { result: clone(items[i]) };
    }
    case "schedule/delete": {
      const i = items.findIndex((x) => x.id === msg.schedule_id);
      if (i >= 0) items.splice(i, 1);
      return { result: null };
    }
    case "blueprint/list":
      return { result: {} };
    case "blueprint/save":
      return { result: null };
  }
  return undefined;
}

/** The demo schedules' automations (config/automation/config/glass_schedule_<n>). */
export function demoScheduleApi(method: string, path: string, data?: Record<string, unknown>): { result: unknown } | undefined {
  const m = /^config\/automation\/config\/(glass_schedule_\d+)$/.exec(path);
  if (!m) return undefined;
  if (method === "GET") return { result: automations[m[1]] ? JSON.parse(JSON.stringify(automations[m[1]])) : undefined };
  if (method === "POST") automations[m[1]] = data ?? {};
  if (method === "DELETE") delete automations[m[1]];
  return { result: { result: "ok" } };
}
