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

/** A dock told when it is lent or given back. */
export function onDockLoan(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
