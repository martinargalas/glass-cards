/**
 * A choice shared between cards on one screen (e.g. the appliance list picks what a
 * panel shows). Kept per browser tab only – nothing is stored in Home Assistant.
 */
const EVENT = "glass-select";
/** Each dashboard (the address's first part) has its own: two dashboards with a group of the same name have other rooms. */
const key = (group: string) => `glass-select:${location.pathname.split("/")[1] ?? ""}:${group}`;
/** The ids the picker offered when one was picked (dropGone). */
const amongKey = (group: string) => `${key(group)}:among`;

/** What each group (key) shows until something is picked (a picker's `default` / `picked_first`). */
const defaults = new Map<string, string>();

function stored(group: string): string | null {
  try {
    return sessionStorage.getItem(key(group));
  } catch {
    return null;
  }
}

export function getSelected(group: string, fallback?: string): string | undefined {
  return stored(group) ?? fallback ?? defaults.get(key(group));
}

/** The group's choice until one is picked: cards that rendered before it hear it too. */
export function setDefault(group: string, id: string) {
  if (defaults.get(key(group)) === id) return;
  defaults.set(key(group), id);
  if (stored(group) === null) window.dispatchEvent(new CustomEvent(EVENT, { detail: { group, id } }));
}

/**
 * A picker with other ids than before (a room was removed from the dashboard): a choice it no longer has is
 * forgotten, else everything shown for the group stays empty. Only the picker it was made in, edited, forgets it –
 * one that shares no id with that one is another picker of the group.
 */
export function dropGone(group: string, ids: string[]) {
  const was = stored(group);
  if (was === null || ids.includes(was)) return;
  try {
    const among: string[] = JSON.parse(sessionStorage.getItem(amongKey(group)) ?? "[]");
    if (!among.some((id) => ids.includes(id))) return;
    sessionStorage.removeItem(key(group));
    sessionStorage.removeItem(amongKey(group));
  } catch {
    return;
  }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { group, id: getSelected(group) ?? ids[0] } }));
}

/** `among`: the ids the picker offers, for dropGone. */
export function setSelected(group: string, id: string, among?: string[]) {
  try {
    sessionStorage.setItem(key(group), id);
    if (among) sessionStorage.setItem(amongKey(group), JSON.stringify(among));
    else sessionStorage.removeItem(amongKey(group));
  } catch {
    /* private mode: the event below still updates the cards on screen */
  }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { group, id } }));
}

/** Calls `fn` whenever anything in any group is selected; returns the unsubscribe. */
export function onAnySelected(fn: () => void): () => void {
  window.addEventListener(EVENT, fn);
  return () => window.removeEventListener(EVENT, fn);
}

/** Calls `fn` whenever something in `group` is selected; returns the unsubscribe. */
export function onSelected(group: string, fn: (id: string) => void): () => void {
  const h = (e: Event) => {
    const d = (e as CustomEvent).detail;
    if (d?.group === group) fn(d.id);
  };
  window.addEventListener(EVENT, h);
  return () => window.removeEventListener(EVENT, h);
}

/** A choice of a group as cards offer it (glass-panel with `room_group`: the rooms of its cards) – for a picker
 *  elsewhere to show: a glass-tabs without tabs of its own, a pop-up's dock (bottom_menu: select). */
export interface SelectOption {
  id: string;
  name?: string;
  /** a narrow drop-down's shorter word for it (All rooms: Rooms) */
  short?: string;
  icon?: string;
  /** a floor's level (0: the ground floor) – the pickers put the floors in its order */
  level?: number;
  /** the devices on there (glass-tabs, `count_on`: how many of them, or of the lights) */
  on?: string[];
}
/** Floors in the house's order: every floor first, then up from the ground floor (`down`: from the top one), those without
 *  a level (the garden) last. Choices that are not floors stay as they are. */
export function inFloorOrder(list: SelectOption[], down = false): SelectOption[] {
  if (!list.some((o) => o.level !== undefined)) return list;
  const at = (o: SelectOption) => (o.id === "all" ? -Infinity : o.level === undefined ? Infinity : o.level * (down ? -1 : 1));
  return [...list].sort((a, b) => (at(a) === at(b) ? 0 : at(a) - at(b)));
}
const OPTIONS = "glass-select-options";
/** per group, what each card offering into it offers – the group's choices are all of them, each once */
const offered = new Map<string, Map<object, SelectOption[]>>();

const merged = (group: string): SelectOption[] => {
  const seen = new Map<string, SelectOption>();
  for (const list of offered.get(group)?.values() ?? []) for (const o of list) {
    const was = seen.get(o.id);
    // several panels' devices: each once
    seen.set(o.id, was ? (o.on ? { ...was, on: [...new Set([...(was.on ?? []), ...o.on])] } : was) : o);
  }
  return [...seen.values()];
};

/** What a card (`source`) offers in a group now – undefined: nothing any more (it is gone); the pickers showing
 *  the group hear of a change. Several cards may offer into one group (a panel per category, each its rooms). */
export function setOptions(group: string, list: SelectOption[] | undefined, source: object = offered) {
  let by = offered.get(group);
  const before = JSON.stringify(merged(group));
  if (list) {
    if (!by) offered.set(group, (by = new Map()));
    by.set(source, list);
  } else by?.delete(source);
  if (JSON.stringify(merged(group)) === before) return;
  window.dispatchEvent(new CustomEvent(OPTIONS, { detail: { group } }));
}

export function getOptions(group: string): SelectOption[] | undefined {
  return offered.get(group)?.size ? merged(group) : undefined;
}

/** Calls `fn` whenever what any group can pick changes; returns the unsubscribe. */
export function onAnyOptions(fn: () => void): () => void {
  window.addEventListener(OPTIONS, fn);
  return () => window.removeEventListener(OPTIONS, fn);
}

/** Calls `fn` whenever what `group` can pick changes; returns the unsubscribe. */
export function onOptions(group: string, fn: (list: SelectOption[]) => void): () => void {
  const h = (e: Event) => {
    if ((e as CustomEvent).detail?.group === group) fn(merged(group));
  };
  window.addEventListener(OPTIONS, h);
  return () => window.removeEventListener(OPTIONS, h);
}
