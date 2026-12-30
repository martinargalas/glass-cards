import { mergeConfig } from "../core/container";
import { phoneView, withPhone } from "../core/phone";

/**
 * The buttons of docks taken from one place to another: dragged in Dashboard Studio's preview, or copied, cut and
 * pasted (also on another dashboard).
 *
 * A button's `break` (a capsule of its own from it on) belongs to its place, not to the button: the capsules stay as
 * they are when a button leaves or comes. A button that picks a page or a room of its dock's `group` works only in a
 * dock of the same group.
 */
type Cfg = Record<string, any>;

const itemsOf = (dock: Cfg | undefined): Cfg[] => (Array.isArray(dock?.items) ? dock.items : []);

/** Does the button pick in its dock's group (a page, a room) instead of opening something. */
const picks = (item: Cfg, group: unknown) => !!group && !!item.id && !item.tap_action && !item.link && !item.home;

/** Does a button from a dock of `from` (its group) work in this dock. */
export const buttonFits = (dock: Cfg, item: Cfg, from: unknown) => !picks(item, from) || dock.group === from;

/**
 * How a button looks is its dock's (labels, show_icons, compact): moved, it looks as the others there. One that had no
 * name, or no icon, because its old dock did not show it gets one where the new dock does – `pop`, the pop-up it opens,
 * knows them; else from its link.
 */
function dressed(dock: Cfg, item: Cfg, pop?: { name?: string; icon?: string }): Cfg {
  const out = { ...item };
  if (!out.name && dock.labels) {
    const from = String(out.id ?? out.link ?? out.tap_action?.navigation_path ?? "").replace(/^.*[#/]/, "").replace(/[-_]+/g, " ").trim();
    const name = pop?.name ?? (from && from[0].toUpperCase() + from.slice(1));
    if (name) out.name = name;
  }
  if (!out.icon && !(dock.labels && dock.show_icons === false)) out.icon = pop?.icon ?? (out.home ? "mdi:home" : "mdi:circle-outline");
  return out;
}

/** The dock without its button `i`; a capsule that began with it begins with the next one. */
export function takeButton(dock: Cfg, i: number): Cfg {
  const items = [...itemsOf(dock)];
  const [out] = items.splice(i, 1);
  if (i && out?.break && items[i] && !items[i].break) items[i] = { ...items[i], break: true };
  return { ...dock, items };
}

/** The dock with a button before its button `i`; `ahead`: at the start of the capsule that button begins. */
export function putButton(dock: Cfg, item: Cfg, i: number, from?: unknown, ahead = false, pop?: { name?: string; icon?: string }): Cfg {
  const items = [...itemsOf(dock)];
  const { break: _, ...own } = structuredClone(item);
  // an id of another group means nothing here
  if (own.id && from !== dock.group) delete own.id;
  if (ahead && i && items[i]?.break) {
    const { break: __, ...next } = items[i];
    items[i] = next;
    own.break = true;
  }
  items.splice(i, 0, dressed(dock, own, pop));
  return { ...dock, items };
}

export type ButtonOp = { take: number } | { put: Cfg; i: number; from?: unknown; ahead?: boolean; pop?: { name?: string; icon?: string } };
const apply = (dock: Cfg, op: ButtonOp) => ("take" in op ? takeButton(dock, op.take) : putButton(dock, op.put, op.i, op.from, op.ahead, op.pop));

const id = (it: Cfg | undefined) => it && JSON.stringify([it.link, it.home, it.id, it.tap_action, it.link || it.home || it.id || it.tap_action ? "" : it.name]);

/** The dock as a device shows it. */
export const dockShown = (dock: Cfg, mode: string): Cfg =>
  dock.responsive?.[mode] ? mergeConfig(dock, dock.responsive[mode]) : dock;

/**
 * A change of the buttons a device shows, written where they come from. For the phone alone: to its own settings.
 * For all screens: to the dock, and to the device's own buttons if it has some – the same button in both.
 */
export function editButtons(dock: Cfg, mode: string, phoneOnly: boolean, op: ButtonOp): Cfg {
  if (phoneOnly) return withPhone(dock, apply(phoneView(dock), op));
  const own = dock.responsive?.[mode];
  if (!Array.isArray(own?.items)) return apply(dock, op);
  const shown = dockShown(dock, mode);
  const next = { ...dock, responsive: { ...dock.responsive, [mode]: { ...own, items: apply(shown, op).items } } };
  const at = (k: number) => itemsOf(dock).findIndex((it) => id(it) === id(own.items[k]));
  if ("take" in op) {
    const k = at(op.take);
    return k < 0 || itemsOf(dock).length < 2 ? next : { ...next, items: takeButton(dock, k).items };
  }
  if (itemsOf(dock).some((it) => id(it) === id(op.put))) return next;
  const before = op.i ? at(op.i - 1) : -1;
  return { ...next, items: putButton(dock, op.put, !op.i ? 0 : before < 0 ? itemsOf(dock).length : before + 1, op.from, false, op.pop).items };
}

/* ── copied and cut ──────────────────────────────────────────────────────── */

const KEY = "glass-cards-dock-button";
const KEEP = 24 * 3600 * 1000;
export interface ButtonClip {
  item: Cfg;
  /** the group of the dock it is from */
  group?: string;
  cut: boolean;
  time: number;
}
/** Kept here too: a browser without storage still pastes on this page. */
let mem: ButtonClip | undefined;

const read = (): ButtonClip | undefined => {
  try {
    const c = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return c?.item && typeof c.item === "object" ? c : undefined;
  } catch {
    return mem;
  }
};

// another tab copied, pasted what was cut, or emptied it
window.addEventListener("storage", (e) => {
  if (e.key === KEY) window.dispatchEvent(new Event("glass-clipboard"));
});

/** The copied button (for a day), or the one cut and not pasted yet. */
export function getButtonClip(): ButtonClip | undefined {
  const c = read();
  return c && !c.cut && Date.now() - c.time > KEEP ? undefined : c;
}

export const buttonName = (it: Cfg): string => String(it.name ?? it.id ?? it.link ?? it.icon ?? "");

export function setButtonClip(item?: Cfg, group?: string, cut = false) {
  mem = item ? { item: structuredClone(item), group, cut, time: Date.now() } : undefined;
  try {
    if (mem) localStorage.setItem(KEY, JSON.stringify(mem));
    else localStorage.removeItem(KEY);
  } catch {
    /* private mode: this page only */
  }
  // the Studio says so for a moment, the lists offer Paste
  window.dispatchEvent(new CustomEvent("glass-clipboard", { detail: item && { copied: buttonName(item), cut } }));
}
