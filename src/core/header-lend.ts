/**
 * A pop-up's header lent to a card in the same pop-up: the card's own controls (a schedule's tabs,
 * its undo / settings / new) shown in the header's bar instead of over the card – the card itself
 * stays its content only. Given back when the card goes (another page of the pop-up, the pop-up
 * closed); a card with no header in its pop-up keeps its controls.
 */
export interface HeaderItem {
  id: string;
  name?: string;
  icon?: string;
  title?: string;
  /** a choice (a tab): lit while on */
  on?: boolean;
  /** one of a group of choices (the tabs) – drawn together */
  tab?: boolean;
  /** shown or hidden, each on its own (a calendar) – with its colour as a dot */
  shown?: boolean;
  dot?: string;
  /** …with others like it in a drop-down of checkboxes, named so (Calendars) – not a button of its own */
  check?: string;
  /** the lending card's own material for it (its tabs_glass / tabs_color) – else the header's buttons' */
  glass?: string;
  color?: string;
  act(): void;
}

export interface HeaderLoan {
  owner: HTMLElement;
  items(): HeaderItem[];
}

interface HeaderHost extends HTMLElement {
  requestUpdate(): void;
}

const headers = new Set<HeaderHost>();
const loans = new Set<HeaderLoan>();

/** The window an element is drawn in (its glass-sheet), across shadow roots. */
function sheetOf(el: Node | null): Element | undefined {
  let n: Node | null = el;
  while (n) {
    // a glass pop-up's window – or Glass Studio's drawing of it in the preview
    if (n instanceof Element && (n.tagName === "GLASS-SHEET" || n.classList.contains("glass-studio-pop"))) return n;
    n = n.parentNode ?? (n as ShadowRoot).host ?? null;
  }
  return undefined;
}

const same = (a: Node, b: Node) => {
  const s = sheetOf(a);
  return !!s && s === sheetOf(b);
};

/** A header (glass-popup-header) on the page: it draws what's lent to it. */
export function registerHeader(h: HeaderHost): () => void {
  headers.add(h);
  for (const l of loans) l.owner.dispatchEvent(new CustomEvent("glass-header-change"));
  return () => {
    headers.delete(h);
    for (const l of loans) l.owner.dispatchEvent(new CustomEvent("glass-header-change"));
  };
}

/** What's lent to this header (from cards in its own pop-up). */
export function loansFor(h: HTMLElement): HeaderLoan[] {
  return [...loans].filter((l) => l.owner.isConnected && same(l.owner, h));
}

/** Lends the card's controls; true while a header in its pop-up shows them. */
export function lendHeader(l: HeaderLoan): boolean {
  // one loan an owner: a card lending again replaces its own
  for (const x of [...loans]) if (x.owner === l.owner) loans.delete(x);
  loans.add(l);
  refreshHeaders(l.owner);
  return hasHeader(l.owner);
}

export function hasHeader(owner: HTMLElement): boolean {
  return [...headers].some((h) => h.isConnected && same(h, owner));
}

export function returnHeader(owner: HTMLElement) {
  for (const l of [...loans]) if (l.owner === owner) loans.delete(l);
  for (const h of headers) h.requestUpdate();
}

/** The lent controls changed (another tab lit): the headers draw them anew. */
export function refreshHeaders(owner: HTMLElement) {
  for (const h of headers) if (h.isConnected && same(h, owner)) h.requestUpdate();
}
