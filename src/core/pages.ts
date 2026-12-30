/**
 * Pages of a paged panel (glass-panel `pages: true`): the panel tells how many pages its cards
 * take on this screen and which one shows; a menu (the dock's picked room, say) shows them and
 * turns them. One paged panel per dashboard – the room grid of a tablet dashboard. Each dashboard
 * keeps its own (the Studio's preview and the dashboard behind it don't turn each other's pages).
 */
const STATE = "glass-pages";
const GO = "glass-page-go";

type Scope = object;
interface State {
  count: number;
  current: number;
  layout: string;
  /** menus that show the pages themselves (a dock with a group): the panel's own dots step back */
  indicators: number;
}
const states = new WeakMap<Scope, State>();
const NONE: State = { count: 1, current: 0, layout: "", indicators: 0 };

/** The dashboard an element belongs to (its glass-dashboard, across shadow roots), else the page. */
export function pageScope(el: Element): Scope {
  let n: Node | null = el;
  for (let i = 0; n && i < 40; i++) {
    if ((n as Element).localName === "glass-dashboard") return n;
    n = (n as Element).parentNode ?? (n as ShadowRoot).host ?? null;
    if (n instanceof ShadowRoot) n = n.host;
  }
  return document;
}

const stateOf = (scope: Scope) => states.get(scope) ?? NONE;
const tell = (scope: Scope) => window.dispatchEvent(new CustomEvent(STATE, { detail: scope }));

export function pages(scope: Scope): { count: number; current: number } {
  return stateOf(scope);
}

/** The paged panel: its pages now (count 1 = none to turn); `layout` tells a new layout with as many pages. */
export function announcePages(scope: Scope, count: number, current: number, layout = "") {
  const s = stateOf(scope);
  if (count === s.count && current === s.current && layout === s.layout) return;
  states.set(scope, { ...s, count, current, layout });
  tell(scope);
}

/** Asks the scope's paged panel to show page `i` (wrapping round). */
export function goPage(scope: Scope, i: number) {
  const s = stateOf(scope);
  if (s.count < 2) return;
  const n = ((i % s.count) + s.count) % s.count;
  window.dispatchEvent(new CustomEvent(GO, { detail: { scope, i: n } }));
}

/** The next page – after the last, the first again. */
export function nextPage(scope: Scope) {
  goPage(scope, stateOf(scope).current + 1);
}

/** Any scope's pages changed: `fn` reads its own with pages(). */
export function onPages(fn: (scope: Scope) => void): () => void {
  const h = (e: Event) => fn((e as CustomEvent).detail as Scope);
  window.addEventListener(STATE, h);
  return () => window.removeEventListener(STATE, h);
}

export function onPageGo(scope: () => Scope, fn: (i: number) => void): () => void {
  const h = (e: Event) => {
    const d = (e as CustomEvent).detail as { scope: Scope; i: number };
    if (d.scope === scope()) fn(d.i);
  };
  window.addEventListener(GO, h);
  return () => window.removeEventListener(GO, h);
}

/** A menu that shows the pages itself; returns its release. */
export function claimIndicator(scope: Scope): () => void {
  const s = stateOf(scope);
  states.set(scope, { ...s, indicators: s.indicators + 1 });
  tell(scope);
  let done = false;
  return () => {
    if (done) return;
    done = true;
    const t = stateOf(scope);
    states.set(scope, { ...t, indicators: Math.max(0, t.indicators - 1) });
    tell(scope);
  };
}

export function hasIndicator(scope: Scope) {
  return stateOf(scope).indicators > 0;
}

/** A card on a page not shown (glass-offpage on it or a container round it) or folded away with its panel's column (glass-folded): it draws nothing, streams nothing. */
export function asleep(el: Element): boolean {
  let n: Node | null = el;
  for (let i = 0; n && i < 12; i++) {
    if ((n as Element).hasAttribute?.("glass-offpage") || (n as Element).hasAttribute?.("glass-folded")) return true;
    n = (n as Element).parentNode ?? (n as ShadowRoot).host ?? null;
    if (n instanceof ShadowRoot) n = n.host;
  }
  return false;
}
