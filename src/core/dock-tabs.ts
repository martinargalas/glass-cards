import { inStudio } from "./motion";
import { pageScope } from "./pages";

/**
 * Tabs shown at a dock: a glass-tabs card with `dock: left` (right, top, bottom) gives its tabs to the floating dock at that
 * edge of the same dashboard, which draws them as a capsule of its own after its buttons – as long as the card is on the
 * page. The edge names the dock, by where its own settings put it: the left dock is still that one where a phone has it at
 * the top (its `responsive` side). No such dock on this device: the card shows them itself, in its place.
 */
export type DockPlace = "left" | "right" | "top" | "bottom";
export const DOCK_PLACES: DockPlace[] = ["left", "right", "top", "bottom"];

export interface DockTab {
  id: string;
  name: string;
  /** what stands for the name where only icons fit: its icon, else a short word (a floor's number) */
  icon?: string;
  mark: string;
  count?: number;
}
export interface DockTabs {
  place: DockPlace;
  items: DockTab[];
  current?: string;
  /** one button with the picked tab, the others after a tap (style: dropdown) */
  drop: boolean;
  count_color?: string;
  /** the card they are of: Glass Studio picks it by its capsule at the dock */
  owner?: Element;
  pick(id: string): void;
}

type Scope = ReturnType<typeof pageScope>;
/** `place`: the edge its settings give it (its name here); `now`: where it stands on this device */
const docks = new Map<Element, { scope: Scope; place: DockPlace; now: DockPlace }>();
const tabs = new Map<object, { scope: Scope; tabs: DockTabs; key: string }>();
const EVENT = "glass-dock-tabs";
let told = false;
const tell = () => {
  if (told) return;
  told = true;
  queueMicrotask(() => {
    told = false;
    window.dispatchEvent(new Event(EVENT));
  });
};

/** Is it in there, through shadow roots? */
const isIn = (el: Element, box: Element) => {
  for (let n: Node | null = el; n; n = n instanceof ShadowRoot ? n.host : n.parentNode) if (n === box) return true;
  return false;
};

/** A floating dock says where it stands (undefined: nowhere, any more). */
export function placeDock(dock: Element, place: DockPlace | undefined, now = place) {
  const was = docks.get(dock);
  const scope = place && pageScope(dock);
  if (was?.place === place && was?.scope === scope && was?.now === now) return;
  if (place && now && scope) docks.set(dock, { scope, place, now });
  else docks.delete(dock);
  tell();
}

/** The docks a dashboard is still to build: a card's tabs wait for theirs, not shown in the page until it comes. */
const coming = new Map<Element, DockPlace[]>();
export function expectDocks(dashboard: Element, places: DockPlace[]) {
  if ((coming.get(dashboard) ?? []).join() === places.join()) return;
  if (places.length) coming.set(dashboard, places);
  else coming.delete(dashboard);
  tell();
}

export function hasDockAt(el: Element, place: DockPlace): boolean {
  const scope = pageScope(el);
  if ([...coming].some(([d, places]) => places.includes(place) && isIn(el, d))) return true;
  return [...docks.values()].some((d) => d.scope === scope && d.place === place);
}

/** The edge a card's dock stands at on this device. */
export function dockNow(el: Element, place: DockPlace): DockPlace | undefined {
  const scope = pageScope(el);
  return [...docks.values()].find((d) => d.scope === scope && d.place === place)?.now;
}

/** The docks drawn now (in the studio: its preview's), each with the edge it stands at – for the editor's choice. */
export function docksNow(): { place: DockPlace; now: DockPlace }[] {
  const all = [...docks].filter(([el]) => el.isConnected);
  const studio = all.filter(([el]) => inStudio(el));
  const seen = new Map<DockPlace, DockPlace>();
  for (const [, d] of studio.length ? studio : all) if (!seen.has(d.place)) seen.set(d.place, d.now);
  return [...seen].map(([place, now]) => ({ place, now }));
}

/** A card's tabs for the dock (undefined: none, any more). */
export function giveTabs(card: Element, t: DockTabs | undefined) {
  const was = tabs.get(card);
  if (!t) {
    if (was) {
      tabs.delete(card);
      tell();
    }
    return;
  }
  const { pick: _pick, owner: _owner, ...said } = t;
  const key = JSON.stringify(said);
  const scope = pageScope(card);
  if (was?.key === key && was.scope === scope) return;
  tabs.set(card, { scope, tabs: t, key });
  tell();
}

/** The tabs given to a dock: only the first dock at that edge takes them. */
export function tabsAt(dock: Element): DockTabs[] {
  const me = docks.get(dock);
  if (!me) return [];
  const first = [...docks].find(([, d]) => d.scope === me.scope && d.place === me.place);
  if (first?.[0] !== dock) return [];
  return [...tabs.values()].filter((t) => t.scope === me.scope && t.tabs.place === me.place && t.tabs.items.length).map((t) => t.tabs);
}

export function onDockTabs(cb: () => void): () => void {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
}
