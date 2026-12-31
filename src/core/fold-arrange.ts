/**
 * What the other cards do once the dashboard's panels are folded away (`fold_panels`, core/fold): each may go to a
 * place of its own (`when_folded: top-right`) or hide (`when_folded: hide`), so that nothing stands before the picture;
 * without the setting it stays. They come back as the panel does.
 *
 * Nothing is laid out anew: a card keeps its size and is only moved, by what is seen of it (a clock's digits, not
 * the empty column they stand in). The places are those of the room the panels and these cards had – never under a
 * dock. Cards sent to one place stand under each other, in their order.
 */
import { cardSource, configForMode, type Mode } from "./container";
import { scheduleMoved } from "./liquid-gl";
import { reducedMotion } from "./motion";

export const FOLD_PLACES = ["top-left", "top", "top-right", "middle-left", "middle", "middle-right", "bottom-left", "bottom", "bottom-right"] as const;
type Place = (typeof FOLD_PLACES)[number];
export type WhenFolded = Place | "hide";

/** between cards at one place (px) */
const GAP = 14;
/** the round button that brings the panel back stands in the middle of its side (px, with the gap) */
const BUTTON = 52 + 18;
const MOVE = { duration: 760, easing: "cubic-bezier(0.3, 1.18, 0.4, 1)" };

interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
const join = (a: Rect | undefined, b: Rect | undefined): Rect | undefined =>
  !a ? b : !b ? a : { x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) };
const rectOf = (r: DOMRect): Rect | undefined => (r.width > 0.5 && r.height > 0.5 ? { x0: r.left, y0: r.top, x1: r.right, y1: r.bottom } : undefined);

const PAINTED = new Set(["img", "canvas", "svg", "video", "ha-icon", "button", "input"]);
/** What is seen of an element: the first things in it that are drawn. */
function seen(n: Node, depth = 0): Rect | undefined {
  if (n.nodeType === Node.TEXT_NODE) {
    if (!n.textContent?.trim()) return undefined;
    const range = document.createRange();
    range.selectNodeContents(n);
    return rectOf(range.getBoundingClientRect());
  }
  // (a card's empty canvas for the glass on it covers all of the card: core/under-canvas)
  if (!(n instanceof Element) || n.localName === "style" || n.classList.contains("lg-under")) return undefined;
  const cs = getComputedStyle(n);
  if (cs.display === "none" || cs.visibility === "hidden") return undefined;
  const clear = (c: string) => c === "transparent" || /[,/]\s*0\)$/.test(c);
  const painted =
    PAINTED.has(n.localName) ||
    // a number: its glyphs' boxes reach past what is drawn of them
    n.classList.contains("digits") ||
    (n.classList.contains("surface") && !n.classList.contains("transparent")) ||
    !clear(cs.backgroundColor) ||
    cs.backgroundImage !== "none" ||
    (cs.backdropFilter || "none") !== "none";
  if (painted || depth > 14) return rectOf(n.getBoundingClientRect());
  let out: Rect | undefined;
  for (const c of (n.shadowRoot ?? n).childNodes) out = join(out, seen(c, depth + 1));
  return out;
}

interface Mover {
  /** the card, and what of it can be moved (a third-party card sits in a holder without a box) */
  card: HTMLElement;
  box: HTMLElement;
  to: WhenFolded;
}

export class FoldArrange {
  private _raf = 0;
  private _animate = false;
  /** cards moved or hidden now, with the inline `position` they had */
  private _moved = new Map<HTMLElement, { position: string; x: number; y: number; hidden?: HTMLElement }>();
  private _moving = new Map<HTMLElement, Animation>();
  private _ro?: ResizeObserver;

  constructor(
    private host: HTMLElement,
    /** the dashboard's mode – none while its cards must stay where they are (an editor's preview) */
    private mode: () => Mode | undefined,
  ) {}

  /** A panel folded away or came back (or was drawn again): where the others belong now. */
  ask(animate: boolean) {
    this._animate ||= animate;
    this._raf ||= requestAnimationFrame(() => {
      this._raf = 0;
      const a = this._animate;
      this._animate = false;
      this._arrange(a);
    });
  }

  stop() {
    cancelAnimationFrame(this._raf);
    this._raf = 0;
    this._ro?.disconnect();
    this._ro = undefined;
    for (const box of [...this._moved.keys()]) this._home(box, false);
  }

  /** The panels that fold, and the cards with a place for when they are gone. */
  private _look(mode: Mode) {
    const panels: HTMLElement[] = [];
    const movers: Mover[] = [];
    const walk = (root: ParentNode) => {
      for (const el of root.querySelectorAll<HTMLElement>("*")) {
        const raw = cardSource.get(el);
        if (!raw) continue;
        if (el.hasAttribute("foldable")) {
          if (el.offsetWidth) panels.push(el);
          continue;
        }
        const to = configForMode(raw, mode)?.when_folded as WhenFolded | undefined;
        if (to && (to === "hide" || FOLD_PLACES.includes(to))) {
          const box = getComputedStyle(el).display === "contents" ? (el.firstElementChild as HTMLElement | null) : el;
          if (box?.offsetWidth) movers.push({ card: el, box, to });
        } else if (el.localName === "glass-panel" && el.shadowRoot) walk(el.shadowRoot);
      }
    };
    for (const area of this.host.shadowRoot?.querySelectorAll("section.area") ?? []) walk(area);
    return { panels, movers };
  }

  private _arrange(animate: boolean) {
    const mode = this.mode();
    const { panels, movers } = mode && this.host.isConnected ? this._look(mode) : { panels: [], movers: [] };
    // one panel still open: the cards beside it stay, their new places may be under it
    const away = panels.length > 0 && panels.every((p) => p.hasAttribute("fold-away"));
    const list = away ? movers : [];
    for (const box of [...this._moved.keys()]) if (!list.some((m) => m.box === box)) this._home(box, animate);
    this._ro?.disconnect();
    if (!list.length) return;
    this._ro ??= new ResizeObserver(() => this.ask(false));
    this._ro.observe(this.host);
    for (const m of list) this._ro.observe(m.box);

    const k = this.host.getBoundingClientRect().width / this.host.offsetWidth || 1;
    const spots = list.map((m) => {
      const at = this._now(m.box);
      const was = this._moved.get(m.box);
      const r = seen(m.box) ?? rectOf(m.box.getBoundingClientRect());
      // where it is without having been moved
      const dx = (was?.x ?? 0) * k + at.x * k;
      const dy = (was?.y ?? 0) * k + at.y * k;
      return { ...m, r: r && { x0: r.x0 - dx, y0: r.y0 - dy, x1: r.x1 - dx, y1: r.y1 - dy } };
    });
    let room: Rect | undefined;
    for (const p of panels) room = join(room, rectOf(p.getBoundingClientRect()));
    for (const s of spots) room = join(room, s.r);
    if (!room) return;
    const mid = (room.x0 + room.x1) / 2;
    const sides = new Set(panels.map((p) => (p.shadowRoot?.querySelector(".unfold")?.classList.contains("left") ? "left" : "right")));

    for (const place of FOLD_PLACES) {
      const here = spots.filter((s) => s.to === place && s.r);
      const tall = here.reduce((h, s) => h + s.r!.y1 - s.r!.y0, 0) + Math.max(0, here.length - 1) * GAP * k;
      let y = place.startsWith("top") ? room.y0 : place.startsWith("bottom") ? room.y1 - tall : (room.y0 + room.y1 - tall) / 2;
      for (const s of here) {
        const r = s.r!;
        const w = r.x1 - r.x0;
        const inset = (side: "left" | "right") => (place === `middle-${side}` && sides.has(side) ? BUTTON * k : 0);
        const x = place.endsWith("left") ? room.x0 + inset("left") : place.endsWith("right") ? room.x1 - w - inset("right") : mid - w / 2;
        this._go(s.box, (x - r.x0) / k, (y - r.y0) / k, animate);
        y += r.y1 - r.y0 + GAP * k;
      }
    }
    for (const s of spots) if (s.to === "hide") this._hide(s.card, s.box, animate);
  }

  /** How far from its place an unfinished move has it now. */
  private _now(box: HTMLElement): { x: number; y: number } {
    if (!this._moving.has(box)) return { x: 0, y: 0 };
    const [x, y] = getComputedStyle(box).translate.split(" ").map((v) => parseFloat(v) || 0);
    return { x: x ?? 0, y: y ?? 0 };
  }

  private _go(box: HTMLElement, x: number, y: number, animate: boolean) {
    const was = this._moved.get(box);
    if (was && !was.hidden && Math.abs(was.x - x) < 0.5 && Math.abs(was.y - y) < 0.5) return;
    if (was?.hidden) this._home(box, false);
    const at = this._now(box);
    const from = { x: (was?.x ?? 0) + at.x - x, y: (was?.y ?? 0) + at.y - y };
    const position = was?.position ?? box.style.position;
    // moved by its place, not by a transform: what a card opens over the screen would sit in the transform's box
    if (getComputedStyle(box).position === "static") box.style.position = "relative";
    box.style.left = `${x.toFixed(1)}px`;
    box.style.top = `${y.toFixed(1)}px`;
    this._moved.set(box, { position, x, y });
    this._slide(box, from, animate);
  }

  private _hide(card: HTMLElement, box: HTMLElement, animate: boolean) {
    if (this._moved.get(box)?.hidden) return;
    if (this._moved.has(box)) this._home(box, false);
    this._moved.set(box, { position: box.style.position, x: 0, y: 0, hidden: card });
    const off = () => {
      if (!this._moved.get(box)?.hidden) return;
      box.style.visibility = "hidden";
      // it sleeps (no camera stream, no glass drawn – core/pages asleep)
      card.toggleAttribute("glass-folded", true);
      (card as { requestUpdate?: () => void }).requestUpdate?.();
    };
    if (!animate || reducedMotion()) return off();
    box.animate([{ opacity: 0 }], { duration: 260, easing: "ease-out" }).finished.then(off, () => undefined);
  }

  /** Back where the layout has it. */
  private _home(box: HTMLElement, animate: boolean) {
    const was = this._moved.get(box);
    if (!was) return;
    const at = this._now(box);
    this._moved.delete(box);
    if (was.hidden) {
      box.style.removeProperty("visibility");
      was.hidden.removeAttribute("glass-folded");
      (was.hidden as { requestUpdate?: () => void }).requestUpdate?.();
      if (animate && !reducedMotion()) box.animate([{ opacity: 0 }, {}], { duration: 420, easing: "ease-out" });
      return;
    }
    box.style.position = was.position;
    box.style.removeProperty("left");
    box.style.removeProperty("top");
    this._slide(box, { x: was.x + at.x, y: was.y + at.y }, animate);
  }

  private _slide(box: HTMLElement, from: { x: number; y: number }, animate: boolean) {
    this._moving.get(box)?.cancel();
    this._moving.delete(box);
    if (!animate || reducedMotion() || !box.isConnected) return scheduleMoved();
    const a = box.animate([{ translate: `${from.x}px ${from.y}px` }, { translate: "0px 0px" }], MOVE);
    this._moving.set(box, a);
    const end = () => {
      if (this._moving.get(box) !== a) return;
      this._moving.delete(box);
      scheduleMoved();
    };
    a.finished.then(end, () => undefined);
    // glass bends what is behind it where it is now
    const follow = () => {
      if (this._moving.get(box) !== a) return;
      scheduleMoved();
      requestAnimationFrame(follow);
    };
    requestAnimationFrame(follow);
  }
}
