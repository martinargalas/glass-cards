/**
 * A choice shared between cards on one screen (e.g. the appliance list picks what a
 * panel shows). Kept per browser tab only – nothing is stored in Home Assistant.
 */
const EVENT = "glass-select";
const key = (group: string) => `glass-select:${group}`;

/** What each group shows until something is picked (a picker's `default` / `picked_first`). */
const defaults = new Map<string, string>();

function stored(group: string): string | null {
  try {
    return sessionStorage.getItem(key(group));
  } catch {
    return null;
  }
}

export function getSelected(group: string, fallback?: string): string | undefined {
  return stored(group) ?? fallback ?? defaults.get(group);
}

/** The group's choice until one is picked: cards that rendered before it hear it too. */
export function setDefault(group: string, id: string) {
  if (defaults.get(group) === id) return;
  defaults.set(group, id);
  if (stored(group) === null) window.dispatchEvent(new CustomEvent(EVENT, { detail: { group, id } }));
}

export function setSelected(group: string, id: string) {
  try {
    sessionStorage.setItem(key(group), id);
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
}
const OPTIONS = "glass-select-options";
/** per group, what each card offering into it offers – the group's choices are all of them, each once */
const offered = new Map<string, Map<object, SelectOption[]>>();

const merged = (group: string): SelectOption[] => {
  const seen = new Map<string, SelectOption>();
  for (const list of offered.get(group)?.values() ?? []) for (const o of list) if (!seen.has(o.id)) seen.set(o.id, o);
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

/** Calls `fn` whenever what `group` can pick changes; returns the unsubscribe. */
export function onOptions(group: string, fn: (list: SelectOption[]) => void): () => void {
  const h = (e: Event) => {
    if ((e as CustomEvent).detail?.group === group) fn(merged(group));
  };
  window.addEventListener(OPTIONS, h);
  return () => window.removeEventListener(OPTIONS, h);
}
