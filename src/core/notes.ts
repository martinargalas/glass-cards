import { conditionEntities, evalCondition, type Condition } from "./conditions";
import type { HomeAssistant } from "./types";
/**
 * The messages of `sensor.glass_notifications` (packages/glass_notifications.yaml): what the
 * notifications card shows, and what a dock's button counts (`badge`).
 */
export interface Note {
  id: string;
  level: "info" | "warning" | "alert" | "snooze";
  title?: string;
  message?: string;
  icon?: string;
  time?: number;
  /** the bar's pill shows it until then (0: until dismissed) */
  expires?: number;
  /** defined in the card: dismissing snoozes it */
  local?: boolean;
  /** its filter in the list (security, devices, energy … or one of the user's own) */
  category?: string;
  /** where a tap on it in the list goes */
  link?: string;
  /** counted on the dock's button until dismissed */
  important?: boolean;
  /** the list keeps it until then */
  until?: number;
}

/** The messages on now: unexpired (the pill: `expires`; a list: kept `until`), no snoozes – and the snoozed ids. */
export function sensorNotes(notes: Note[] | undefined, list: boolean, now = Date.now() / 1000): { kept: Note[]; snoozed: Set<string> } {
  const all = (Array.isArray(notes) ? notes : []).filter((n) => (n.level === "snooze" || !list || !n.until ? !n.expires || n.expires > now : n.until > now));
  return { kept: all.filter((n) => n.level !== "snooze"), snoozed: new Set(all.filter((n) => n.level === "snooze").map((n) => n.id.replace(/^snooze:/, ""))) };
}

/** How many important messages wait (a dock's button counts them). */
export const importantCount = (notes: Note[] | undefined) => sensorNotes(notes, true).kept.filter((n) => n.important).length;

/** An alert the notifications card defines: shown while its condition holds. */
export interface NoteAlert {
  id: string;
  level?: "info" | "warning" | "alert";
  icon?: string;
  title?: string;
  message?: string;
  condition: Condition;
  category?: string;
  link?: string;
  important?: boolean;
}

/** What of a notifications card's config its messages come from (and its badge's look). */
export interface NotesSource {
  entity?: string;
  alerts?: NoteAlert[];
  place?: string;
  badge?: "important" | "all" | "none";
  badge_style?: "count" | "dot";
  badge_glass?: string;
  badge_color?: string;
}

export const NOTES_SENSOR = "sensor.glass_notifications";

/** An alert's condition as the editor leaves it: its emptied fields (a state, a limit cleared) dropped; no sensor – never on. */
export function filledCondition(cond: Condition): Condition {
  if (Array.isArray(cond) || typeof cond !== "object" || cond === null) return cond;
  const out = Object.fromEntries(Object.entries(cond).filter(([, v]) => v !== "" && v !== null && v !== undefined));
  if ("entity" in cond && !out.entity) return { condition: "or", conditions: [] } as Condition;
  return out as Condition;
}

/** The messages on now: the sensor's (unexpired, not snoozed) and the card's alerts whose condition holds. */
export function currentNotes(src: NotesSource, hass: HomeAssistant): Note[] {
  const { kept, snoozed } = sensorNotes(hass.states[src.entity ?? NOTES_SENSOR]?.attributes.notes as Note[] | undefined, src.place === "list");
  const local: Note[] = (src.alerts ?? [])
    .filter((a) => !snoozed.has(a.id) && !!a.condition && evalCondition(filledCondition(a.condition), hass))
    .map((a) => {
      // {state}: the condition entity's state, e.g. the error a robot reports
      const ent = (a.condition as { entity?: string } | undefined)?.entity;
      const fill = (t?: string) => t?.replace("{state}", ent ? (hass.states[ent]?.state ?? "") : "");
      // since when: the condition's entity changed last
      const since = ent ? Date.parse(hass.states[ent]?.last_changed ?? "") / 1000 : NaN;
      return {
        id: a.id,
        level: a.level ?? "warning",
        title: fill(a.title),
        message: fill(a.message),
        icon: a.icon,
        local: true,
        category: a.category,
        link: a.link,
        important: a.important,
        time: Number.isFinite(since) ? since : undefined,
      };
    });
  return [...local, ...kept];
}

/** The entities a source's messages depend on. */
export function notesEntities(src: NotesSource): string[] {
  const out = new Set<string>([src.entity ?? NOTES_SENSOR]);
  for (const a of src.alerts ?? []) conditionEntities(a.condition, undefined, out);
  return [...out];
}

/** The badge's number for a source: the important messages (default) or all of them; 0 – none shown. */
export function badgeCount(src: NotesSource, hass: HomeAssistant): number {
  if (src.badge === "none") return 0;
  const notes = currentNotes({ ...src, place: "list" }, hass);
  return (src.badge === "all" ? notes : notes.filter((n) => n.important)).length;
}

/**
 * The pop-ups with a notifications card in them (their #hash → its config): a dock's button that opens
 * one shows its badge, though the pop-up builds its cards only when it opens.
 */
export const badgeSources = new Map<string, NotesSource>();
const listeners = new Set<() => void>();
export function setBadgeSource(hash: string, src: NotesSource | undefined) {
  const was = JSON.stringify(badgeSources.get(hash) ?? null);
  if (src) badgeSources.set(hash, src);
  else badgeSources.delete(hash);
  if (was !== JSON.stringify(src ?? null)) listeners.forEach((f) => f());
}
export function onBadgeSources(f: () => void): () => void {
  listeners.add(f);
  return () => listeners.delete(f);
}

/** The first notifications card in a config tree (a pop-up's cards, its pages'). */
export function findNotesCard(node: unknown, depth = 0): NotesSource | undefined {
  if (!node || typeof node !== "object" || depth > 12) return undefined;
  if (Array.isArray(node)) {
    for (const x of node) {
      const f = findNotesCard(x, depth + 1);
      if (f) return f;
    }
    return undefined;
  }
  const o = node as Record<string, unknown>;
  if (o.type === "custom:glass-notifications") return o as NotesSource;
  for (const k of ["cards", "card", "pages", "sections"]) if (o[k]) {
    const f = findNotesCard(o[k], depth + 1);
    if (f) return f;
  }
  return undefined;
}
