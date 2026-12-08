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
