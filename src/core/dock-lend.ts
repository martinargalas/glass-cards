/**
 * A floating dock lent to something open over the page: a glass pop-up's own choices (its periods) take
 * the dock's place while it is open – the capsule springs to its new size – and the dock's own buttons
 * come back when it closes (or another button of the dashboard takes the user away).
 *
 * The lender says what to show and how to pick; the dock (cards/dock) asks it what is lit now and
 * listens for a change. One lender at a time: the last to lend.
 */
export interface DockLoan {
  owner: object;
  /** lent by Dashboard Studio to its preview's dock (a pop-up shown there) – only docks in the studio take it */
  studio?: boolean;
  /** no dock at all while it is lent (a pop-up with bottom_menu: hidden) */
  hidden?: boolean;
  /** a pop-up's #hash (bottom_menu: dots): a dock with a button for it keeps its buttons – that one shows the choices as
   *  dots, tapped again it picks the next; a dock without one shows them as any other loan */
  dots?: string;
  /** the choices are the kinds of a period (day, week …): the group a glass-period-bar picks them for */
  period?: string;
  items: { id: string; name: string }[];
  current(): string | undefined;
  pick(id: string): void;
  /** called when what is lit changes; returns its unsubscribe */
  subscribe(cb: () => void): () => void;
}

/** The choice after the one lit – after the last, the first again. */
export function pickNext(l: DockLoan) {
  const i = l.items.findIndex((x) => x.id === l.current());
  const next = l.items[(i + 1) % l.items.length];
  if (next) l.pick(next.id);
}

let loan: DockLoan | undefined;
const listeners = new Set<() => void>();

export function lendDock(l: DockLoan) {
  loan = l;
  listeners.forEach((cb) => cb());
}

export function returnDock(owner: object) {
  if (loan?.owner !== owner) return;
  loan = undefined;
  listeners.forEach((cb) => cb());
}

export function dockLoan(): DockLoan | undefined {
  return loan;
}

/** The lender's own header holding the loan (a phone: the pop-up's header becomes its dock) – no dock takes it then. */
let taker: object | undefined;
export function claimDock(by: object, on: boolean) {
  const next = on ? by : taker === by ? undefined : taker;
  if (next === taker) return;
  taker = next;
  listeners.forEach((cb) => cb());
}
export function dockClaimed(): boolean {
  return !!taker && !!loan;
}

/** Docks that keep their own buttons while a pop-up is open (`keep: true`): the pop-up's header shows its menu then. */
const keepers = new Set<object>();
export function keepDock(by: object, on: boolean) {
  if (on) keepers.add(by);
  else keepers.delete(by);
}
export const dockKept = (): boolean => keepers.size > 0;

/** A phone's dock at the top with `keep: true`: it stays over the pop-ups, which open below it. */
const stayers = new Set<object>();
export function stayDock(by: object, on: boolean) {
  if (on === stayers.has(by)) return;
  if (on) stayers.add(by);
  else stayers.delete(by);
  listeners.forEach((cb) => cb());
}
export const dockStays = (): boolean => stayers.size > 0;

/** With such a dock – the main menu – the pop-ups any floating dock has a button for (its own, one's at the side) are
 *  pages of the dashboard: left by another button, so without a close button and not closing by themselves. */
const pages = new Map<object, { main: boolean; hashes: string[] }>();
export function dockPages(by: object, hashes: string[], main = false) {
  if (hashes.length || main) pages.set(by, { main, hashes });
  else pages.delete(by);
}
export const isDockPage = (hash: string | undefined): boolean =>
  !!hash && [...pages.values()].some((p) => p.main) && [...pages.values()].some((p) => p.hashes.includes(hash));

/** A tap beside a pop-up: the main menu goes to its first page (home). */
const homes = new Set<() => void>();
export function onDockHome(cb: () => void): () => void {
  homes.add(cb);
  return () => homes.delete(cb);
}
export function dockHome() {
  homes.forEach((cb) => cb());
}

/** A dock told when it is lent or given back. */
export function onDockLoan(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
