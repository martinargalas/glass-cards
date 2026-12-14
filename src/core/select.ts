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

/** A choice of a group as a card offers it (glass-devices: its categories, its rooms) – for a picker elsewhere to show:
 *  a glass-tabs without tabs of its own, a pop-up's dock (bottom_menu: select). */
export interface SelectOption {
  id: string;
  name?: string;
  icon?: string;
}
const OPTIONS = "glass-select-options";
const offered = new Map<string, SelectOption[]>();

/** What a group can pick now, as its card says; the pickers showing it hear of a change. */
export function setOptions(group: string, list: SelectOption[]) {
  const prev = offered.get(group);
  if (prev && JSON.stringify(prev) === JSON.stringify(list)) return;
  offered.set(group, list);
  window.dispatchEvent(new CustomEvent(OPTIONS, { detail: { group } }));
}

export function getOptions(group: string): SelectOption[] | undefined {
  return offered.get(group);
}

/** Calls `fn` whenever what `group` can pick changes; returns the unsubscribe. */
export function onOptions(group: string, fn: (list: SelectOption[]) => void): () => void {
  const h = (e: Event) => {
    if ((e as CustomEvent).detail?.group === group) fn(offered.get(group) ?? []);
  };
  window.addEventListener(OPTIONS, h);
  return () => window.removeEventListener(OPTIONS, h);
}
