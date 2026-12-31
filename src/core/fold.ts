/**
 * A panel of cards folded away by its edge, to see more of the picture behind it (the dashboard's
 * `fold_panels`): the edge is dragged over the cards – grabbed at once or held first – and catches at
 * each column, like a magnet. A column is as wide as its widest card: columns part only where no card
 * reaches across. Dragged over the last one the panel is gone and a round button stands at its outer
 * edge (the one nearer the screen's), always the same place, whichever edge was dragged; it brings the
 * panel back. What is folded is remembered on the device.
 *
 * The panel keeps its place in the layout and its cards theirs: only its glass gets narrower and the
 * cards the edge passes fade out – nothing beside it moves, nothing in it is laid out anew.
 */
import { html, nothing } from "lit";
import { tr } from "../i18n";
import type { Material } from "./materials";
import { inStudio, reducedMotion } from "./motion";

type Side = "l" | "r";
/** Columns folded from the left / right edge; `all`: the panel is gone. */
interface Folded {
  l: number;
  r: number;
  all?: boolean;
}
interface Box {
  el: HTMLElement;
  x0: number;
  x1: number;
}
/** The dashboard's setting for its panels. */
export interface FoldSetting {
  on: boolean;
  glass?: Material;
}
export interface FoldHost extends HTMLElement {
  requestUpdate(): void;
  /** it may be folded: a panel with a grid of cards on a tablet's or computer's dashboard */
  foldable(): boolean;
  /** the cards that make its columns */
  foldCards(): HTMLElement[];
  /** no glass of its own: only its cards go */
  readonly bare: boolean;
  /** what it is remembered by */
  foldKey(): string;
}

/** the edge jumps to a column once the finger is this near – a part of the way from the column before it, px at least and at most */
const MAGNET = 0.36;
const MAGNET_MIN = 46;
const MAGNET_MAX = 180;
/** held by a column until the finger is this far past it (px) */
const HOLD = 44;
/** the jump: a spring, a hair over the column and back */
const SPRING = { k: 620, c: 34 };
/** as far as a flick carries the edge on (px) */
const FLICK = 90;
const STORE = "glass-fold";
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

function stored(): Record<string, Folded> {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(STORE) ?? "{}");
    return v && typeof v === "object" ? (v as Record<string, Folded>) : {};
  } catch {
    return {};
  }
}
function store(key: string, f: Folded) {
  try {
    const all = stored();
    delete all[key];
    if (f.all || f.l || f.r) all[key] = f;
    // (panels changed since leave theirs behind: only the latest are kept)
    localStorage.setItem(STORE, JSON.stringify(Object.fromEntries(Object.entries(all).slice(-30))));
  } catch {
    /* private mode: folded until the page is loaded again */
  }
}

export class PanelFold {
  private _is: Folded = { l: 0, r: 0 };
  private _key?: string;
  /** how far each edge is now, layout px */
  private _x: Record<Side, number> = { l: 0, r: 0 };
  private _drag?: { side: Side; from: number; at: number; want: number; t: number; v: number; scale: number; moved: boolean; id: number; turn: number; dir: number; held?: number; came: number; speed: number; now: number };
  private _raf = 0;
  private _boxes: Box[] = [];
  private _cols: { x0: number; x1: number }[] = [];
  private _w = 0;
  private _outer: Side = "r";
  private _ro?: ResizeObserver;
  private _late?: number;
  private _touched = new Set<HTMLElement>();
  /** the button is being dragged: it stays while it is */
  private _pulled = false;
  /** the click after a drag of the button is not a tap */
  private _dragged = false;

  constructor(
    private host: FoldHost,
    private setting: () => FoldSetting,
  ) {}

  get active(): boolean {
    return this.setting().on && this.host.foldable();
  }

  /* ── measuring ───────────────────────────────────────────────────────── */

  private _measure(): boolean {
    const h = this.host;
    const r = h.getBoundingClientRect();
    if (!r.width || !h.offsetWidth) return false;
    const k = r.width / h.offsetWidth;
    this._w = h.offsetWidth;
    this._boxes = h
      .foldCards()
      .map((el) => ({ el, b: el.getBoundingClientRect() }))
      .filter(({ b }) => b.width && b.height)
      .map(({ el, b }) => ({ el, x0: (b.left - r.left) / k, x1: (b.right - r.left) / k }));
    const cols: { x0: number; x1: number }[] = [];
    for (const b of [...this._boxes].sort((a, z) => a.x0 - z.x0)) {
      const last = cols[cols.length - 1];
      if (last && b.x0 < last.x1 - 2) last.x1 = Math.max(last.x1, b.x1);
      else cols.push({ x0: b.x0, x1: b.x1 });
    }
    this._cols = cols;
    // its cards keep the width they have while the glass round them narrows
    const panel = h.shadowRoot?.querySelector<HTMLElement>(".panel");
    if (panel && !h.bare) {
      const cs = getComputedStyle(panel);
      const n = (v: string) => parseFloat(v) || 0;
      h.style.setProperty("--fold-w", `${this._w - n(cs.paddingLeft) - n(cs.paddingRight) - n(cs.borderLeftWidth) - n(cs.borderRightWidth)}px`);
    }
    this._outer = r.left + r.width / 2 < document.documentElement.clientWidth / 2 - 8 ? "l" : "r";
    return cols.length > 0;
  }

  /** Where an edge may rest: at each column the other edge leaves, and at that other edge (all gone). */
  private _stops(side: Side): number[] {
    const c = this._cols;
    const n = c.length;
    const other = side === "l" ? this._is.r : this._is.l;
    const far = this._w - this._x[side === "l" ? "r" : "l"];
    const out = Array.from({ length: Math.max(1, n - other) }, (_, i) => (side === "l" ? c[i].x0 - c[0].x0 : c[n - 1].x1 - c[n - 1 - i].x1));
    return [...out, far];
  }

  private _nearest(stops: number[], v: number): number {
    let best = 0;
    stops.forEach((s, i) => Math.abs(s - v) < Math.abs(stops[best] - v) && (best = i));
    return best;
  }

  /* ── drawing ─────────────────────────────────────────────────────────── */

  private _paint() {
    const h = this.host;
    const { l, r } = this._x;
    const on = l > 0.5 || r > 0.5;
    h.toggleAttribute("folding", on);
    h.style.setProperty("--fold-l", `${l.toFixed(1)}px`);
    h.style.setProperty("--fold-r", `${r.toFixed(1)}px`);
    // the glass goes with the last of its cards
    h.style.setProperty("--fold-a", String(clamp((this._w - l - r) / 130, 0, 1)));
    h.toggleAttribute("folded", on && this._w - l - r < 1);
    const c = this._cols;
    const pad = { l: c[0]?.x0 ?? 0, r: this._w - (c[c.length - 1]?.x1 ?? this._w) };
    const seen = new Set<HTMLElement>();
    for (const { el, x0, x1 } of this._boxes) {
      seen.add(el);
      const w = Math.max(1, x1 - x0);
      const gone = Math.max(l > 0.5 ? (l + pad.l - x0) / w : 0, r > 0.5 ? (x1 - (this._w - r - pad.r)) / w : 0);
      this._show(el, 1 - clamp(gone * 1.5, 0, 1));
    }
    for (const el of this._touched) if (!seen.has(el)) this._show(el, 1);
  }

  private _show(el: HTMLElement, a: number) {
    if (a > 0.995) {
      if (!this._touched.delete(el)) return;
      el.style.removeProperty("opacity");
    } else {
      this._touched.add(el);
      el.style.opacity = a.toFixed(3);
    }
    const off = a < 0.005;
    if (off === el.hasAttribute("glass-folded")) return;
    // folded away it sleeps (no camera stream, no glass drawn – core/pages asleep), back it draws itself anew
    el.toggleAttribute("glass-folded", off);
    (el as { requestUpdate?: () => void }).requestUpdate?.();
  }

  /** The edges where the folded columns put them. */
  private _rest() {
    const n = this._cols.length;
    if (this._is.all) {
      this._x = { l: 0, r: 0 };
      this._x[this._outer === "r" ? "l" : "r"] = this._w;
      return;
    }
    // (fewer columns than when it was folded: one always stays)
    const l = clamp(this._is.l, 0, n - 1);
    const r = clamp(this._is.r, 0, n - 1 - l);
    const c = this._cols;
    this._x = { l: c[l].x0 - c[0].x0, r: c[n - 1].x1 - c[n - 1 - r].x1 };
  }

  private _clear() {
    cancelAnimationFrame(this._raf);
    this._raf = 0;
    this._drag = undefined;
    for (const el of [...this._touched]) this._show(el, 1);
    for (const a of ["folding", "folded", "foldable", "fold-away"]) this.host.removeAttribute(a);
    for (const p of ["--fold-l", "--fold-r", "--fold-w", "--fold-a"]) this.host.style.removeProperty(p);
    this._x = { l: 0, r: 0 };
  }

  /** After each update of the panel: on or off, and drawn as remembered. */
  updated() {
    const h = this.host;
    if (!this.active) {
      if (h.hasAttribute("foldable")) {
        this._clear();
        this._say(false);
      }
      this._ro?.disconnect();
      this._ro = undefined;
      return;
    }
    h.toggleAttribute("foldable", true);
    if (inStudio(h)) return;
    if (!this._ro) {
      this._ro = new ResizeObserver(() => this._again());
      this._ro.observe(h);
      // folded from the start: once more when its cards have risen into their places
      clearTimeout(this._late);
      this._late = window.setTimeout(() => this._again(), 1800);
    }
    this._again();
    this._tell(false);
  }

  /** Gone or back: the dashboard's other cards go to their places for it (core/fold-arrange). */
  private _tell(animate: boolean) {
    const away = this._is.all === true;
    const same = away === this.host.hasAttribute("fold-away");
    // (gone and drawn again: another card may have come or changed)
    if (same && !away) return;
    this.host.toggleAttribute("fold-away", away);
    this._say(animate && !same);
  }
  private _say(animate: boolean) {
    this.host.dispatchEvent(new CustomEvent("glass-fold-away", { detail: { animate }, bubbles: true, composed: true }));
  }

  /** What was folded here the last time (another config of the panel: its own). */
  private _load() {
    const key = this.host.foldKey();
    if (key === this._key) return;
    this._key = key;
    const f = stored()[key];
    this._is = { l: Number(f?.l) || 0, r: Number(f?.r) || 0, all: f?.all === true };
  }

  private _again() {
    if (this._drag || this._raf || !this.host.isConnected || !this.active) return;
    if (!this._is.all && !this._is.l && !this._is.r && !this.host.hasAttribute("folding")) return;
    const outer = this._outer;
    if (!this._measure()) return;
    this._rest();
    this._paint();
    // the button's place, known only now
    if (this._is.all && outer !== this._outer) this.host.requestUpdate();
  }

  disconnected() {
    this._ro?.disconnect();
    this._ro = undefined;
    clearTimeout(this._late);
    cancelAnimationFrame(this._raf);
    this._raf = 0;
    this._drag = undefined;
    this._pulled = false;
  }

  /* ── moving ──────────────────────────────────────────────────────────── */

  /** Lets go of an edge at one of its stops: it glides there and stays. */
  private _settle(side: Side, i: number, ms = 420, ease = (t: number) => 1 - Math.pow(1 - t, 4)) {
    const stops = this._stops(side);
    const all = i >= stops.length - 1;
    const to = stops[clamp(i, 0, stops.length - 1)];
    const from = this._x[side];
    const done = () => {
      this._raf = 0;
      this._x[side] = to;
      this._is = all ? { l: 0, r: 0, all: true } : { ...this._is, [side]: i, all: false };
      if (this._key) store(this._key, this._is);
      if (all) this._rest();
      this._paint();
      this._tell(true);
      this.host.requestUpdate();
    };
    cancelAnimationFrame(this._raf);
    if (reducedMotion() || Math.abs(to - from) < 1) return done();
    const t0 = performance.now();
    const step = (now: number) => {
      const t = clamp((now - t0) / ms, 0, 1);
      if (t >= 1) return done();
      this._x[side] = from + (to - from) * ease(t);
      this._paint();
      this._raf = requestAnimationFrame(step);
    };
    this._raf = requestAnimationFrame(step);
  }

  /** The panel back, from its outer edge. */
  unfold() {
    if (!this._measure()) return;
    // starts gently, so it is seen to come out of the button
    const ease = (t: number) => (t < 0.35 ? 0.3 * Math.pow(t / 0.35, 2) : 1 - 0.7 * Math.pow((1 - t) / 0.65, 3));
    const side: Side = this._outer === "r" ? "l" : "r";
    if (this._is.all) {
      this._rest();
      this._is = { l: 0, r: 0 };
      this._tell(true);
      this.host.requestUpdate();
      return this._settle(side, 0, 800, ease);
    }
  }

  private _down = (side: Side, e: PointerEvent) => {
    if (e.button !== 0 || this._drag) return;
    // no swipe of pages, no drag of what lies under it
    e.stopPropagation();
    cancelAnimationFrame(this._raf);
    this._raf = 0;
    this._dragged = false;
    if (!this._measure()) return;
    if (!this._is.all) this._rest();
    const h = this.host;
    const grip = e.currentTarget as HTMLElement;
    const at = this._x[side];
    this._drag = { side, from: e.clientX, at, want: at, t: e.timeStamp, v: 0, scale: h.getBoundingClientRect().width / h.offsetWidth || 1, moved: false, id: e.pointerId, turn: at, dir: 0, came: 1, speed: 0, now: 0 };
    grip.setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent) => {
      const d = this._drag;
      if (!d || ev.pointerId !== d.id) return;
      const dx = ((ev.clientX - d.from) / d.scale) * (side === "l" ? 1 : -1);
      if (!d.moved && Math.abs(dx) < 6) return;
      if (!d.moved) {
        d.moved = this._dragged = true;
        if (this._is.all) {
          this._is = { l: 0, r: 0 };
          this._pulled = true;
          this._tell(true);
        }
        this._raf = requestAnimationFrame(this._follow);
      }
      const stops = this._stops(side);
      const want = clamp(d.at + dx, 0, stops[stops.length - 1]);
      const dt = ev.timeStamp - d.t;
      if (dt > 0) d.v = d.v * 0.6 + ((want - d.want) / dt) * 0.4;
      d.want = want;
      d.t = ev.timeStamp;
      this._catch(d, stops);
    };
    const up = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return;
      grip.removeEventListener("pointermove", move);
      grip.removeEventListener("pointerup", up);
      grip.removeEventListener("pointercancel", up);
      const d = this._drag;
      this._drag = undefined;
      this._pulled = false;
      // (its click comes right after)
      setTimeout(() => (this._dragged = false));
      if (!d) return;
      cancelAnimationFrame(this._raf);
      this._raf = 0;
      if (!d.moved) return;
      // a flick carries on a little; a finger that stopped first does not
      // (only a little: a quick drag to a column stops there, not at the next one)
      const more = ev.timeStamp - d.t > 90 ? 0 : clamp(d.v * 140, -FLICK, FLICK);
      const at = this._stops(side);
      this._settle(side, more || d.held === undefined ? this._nearest(at, (d.held === undefined ? d.want : at[d.held]) + more) : d.held);
    };
    grip.addEventListener("pointermove", move);
    grip.addEventListener("pointerup", up);
    grip.addEventListener("pointercancel", up);
  };

  /** The finger near a column it goes to: caught at once. Past it, it is let go after a little – and is not caught by
   *  the same one again until it turns back. */
  private _catch(d: NonNullable<PanelFold["_drag"]>, stops: number[]) {
    if ((d.want - d.turn) * d.dir > 0) d.turn = d.want;
    else if (Math.abs(d.want - d.turn) > 5) {
      d.dir = Math.sign(d.want - d.turn);
      d.turn = d.want;
    }
    if (d.held !== undefined) {
      // on its way there or not far past it; turned back: only well out of its reach (a hand is never quite still)
      const past = (d.want - stops[d.held]) * d.came;
      if (past < HOLD && past > -this._reach(stops, d.held, d.came) - 24) return;
      d.held = undefined;
    }
    if (!d.dir) return;
    const next = stops.map((_, i) => i).filter((i) => (stops[i] - d.want) * d.dir >= 0);
    const i = d.dir > 0 ? next[0] : next[next.length - 1];
    if (i !== undefined && Math.abs(stops[i] - d.want) <= this._reach(stops, i, d.dir)) {
      d.held = i;
      d.came = d.dir;
    }
  }

  /** How near a column pulls the edge that comes to it in this direction. */
  private _reach(stops: number[], i: number, dir: number): number {
    const before = stops[i - dir];
    return before === undefined ? MAGNET_MIN : clamp(Math.abs(stops[i] - before) * MAGNET, MAGNET_MIN, MAGNET_MAX);
  }

  /** While dragged: the edge under the finger – or springing to the column that caught it. */
  private _follow = (now: number) => {
    const d = this._drag;
    if (!d) return;
    const stops = this._stops(d.side);
    const x = this._x[d.side];
    const dt = d.now ? Math.min(0.032, (now - d.now) / 1000) : 1 / 60;
    d.now = now;
    if (d.held === undefined || reducedMotion()) {
      const to = d.held === undefined ? d.want : stops[d.held];
      d.speed = 0;
      this._x[d.side] = Math.abs(to - x) < 0.4 || reducedMotion() ? to : x + (to - x) * (1 - Math.pow(0.55, dt * 60));
    } else {
      const to = stops[d.held];
      let at = x;
      // (small steps: a slow tablet's long frames must not throw it about)
      for (let left = dt; left > 0.0001; left -= 0.008) {
        const h = Math.min(0.008, left);
        d.speed += (SPRING.k * (to - at) - SPRING.c * d.speed) * h;
        at += d.speed * h;
      }
      if (Math.abs(to - at) < 0.4 && Math.abs(d.speed) < 12) {
        at = to;
        d.speed = 0;
      }
      this._x[d.side] = clamp(at, 0, stops[stops.length - 1]);
    }
    this._paint();
    this._raf = requestAnimationFrame(this._follow);
  };

  private _onKey = (side: Side, e: KeyboardEvent) => {
    const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!dir || !this._measure()) return;
    e.preventDefault();
    e.stopPropagation();
    this._rest();
    this._settle(side, clamp(this._is[side] + (side === "l" ? dir : -dir), 0, this._stops(side).length - 1));
  };

  /* ── its handles ─────────────────────────────────────────────────────── */

  render() {
    if (!this.active) return nothing;
    // nothing to drag in the Studio's preview
    if (inStudio(this.host)) return nothing;
    this._load();
    if (this._is.all || this._pulled) {
      const m = this.setting().glass ?? (this.host.bare ? "frosted" : undefined);
      const left = this._outer === "l";
      return html`<button
        class="unfold ${m ? `mat-${m}` : "surface"} ${left ? "left" : ""}"
        aria-label=${tr("Unfold the panel")}
        title=${tr("Unfold the panel")}
        @pointerdown=${(e: PointerEvent) => this._down(left ? "r" : "l", e)}
        @click=${() => !this._dragged && this.unfold()}
      >
        <ha-icon .icon=${left ? "mdi:chevron-double-right" : "mdi:chevron-double-left"}></ha-icon>
      </button>`;
    }
    return (["l", "r"] as Side[]).map(
      (s) => html`<div
        class="fold-edge ${s}"
        role="separator"
        aria-orientation="vertical"
        aria-label=${tr("Drag to fold the panel")}
        tabindex="0"
        @pointerdown=${(e: PointerEvent) => this._down(s, e)}
        @keydown=${(e: KeyboardEvent) => this._onKey(s, e)}
      ></div>`,
    );
  }
}
