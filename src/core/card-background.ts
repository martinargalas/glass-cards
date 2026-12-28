/**
 * A card's own background (`card_background`), the same on every glass card: one colour, a linear or
 * a radial gradient. A layer over the card's glass and under everything on it (GlassElement places it), so it
 * works with any material; a colour less than 100 % opaque lets the glass through.
 *
 *   card_background:
 *     type: linear            # color | linear | radial | none
 *     angle: 160              # linear: 0 = upwards, 90 = to the right, 180 = down
 *     stops:
 *       - { color: orange, at: 0 }
 *       - { color: "#3a1c71", at: 100, opacity: 60 }
 *   card_background:
 *     type: radial
 *     position: top-left      # the nine places, middle by default
 *     x: 10                   # moved from there, % of the card
 *     y: 0
 *     size: 80                # % of the way to the card's farthest corner
 *     stops: [...]
 */
import { cssColor } from "./colors";

export interface BackgroundStop {
  color?: string;
  /** where on the gradient, 0–100 */
  at?: number;
  /** 0–100, 100 by default */
  opacity?: number;
}
export interface CardBackground {
  type?: "none" | "color" | "linear" | "radial";
  color?: string;
  opacity?: number;
  angle?: number;
  stops?: BackgroundStop[];
  position?: string;
  x?: number;
  y?: number;
  size?: number;
}

type RGBA = [number, number, number, number];
const num = (v: unknown, d: number) => (v === undefined || v === null || v === "" || !Number.isFinite(Number(v)) ? d : Number(v));
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** The gradient's stops in order, each with a place (evenly spread where none is given). */
export function stopsOf(bg: CardBackground): Required<BackgroundStop>[] {
  const list = (Array.isArray(bg.stops) ? bg.stops : []).filter((s) => s && cssColor(s.color));
  return list
    .map((s, i) => ({
      color: s.color!,
      at: clamp(num(s.at, list.length > 1 ? (i / (list.length - 1)) * 100 : 0), 0, 100),
      opacity: clamp(num(s.opacity, 100), 0, 100),
    }))
    .sort((a, b) => a.at - b.at);
}

/** Whether there is something to draw. */
export function hasBackground(bg: CardBackground | undefined): bg is CardBackground {
  if (!bg || typeof bg !== "object") return false;
  if (bg.type === "color") return !!cssColor(bg.color);
  return (bg.type === "linear" || bg.type === "radial") && stopsOf(bg).length > 0;
}

/** The middle of a radial gradient, in % of the card. */
export function centreOf(bg: CardBackground): [number, number] {
  const p = String(bg.position ?? "middle");
  const x = p.includes("left") ? 0 : p.includes("right") ? 100 : 50;
  const y = p.includes("top") ? 0 : p.includes("bottom") ? 100 : 50;
  return [x + num(bg.x, 0), y + num(bg.y, 0)];
}
const sizeOf = (bg: CardBackground) => clamp(num(bg.size, 100), 5, 300) / 100;

const faded = (color: string, opacity: number) => {
  const c = cssColor(color)!;
  return opacity >= 100 ? c : `color-mix(in srgb, ${c} ${opacity}%, transparent)`;
};

/** The stops as CSS, `k` stretching them (a radial's size). */
export const stopsCss = (bg: CardBackground, k = 1) => {
  const s = stopsOf(bg);
  // a gradient needs two
  return (s.length === 1 ? [s[0], s[0]] : s).map((x) => `${faded(x.color, x.opacity)} ${+(x.at * k).toFixed(2)}%`).join(", ");
};

/** The background as CSS. */
export function backgroundCss(bg: CardBackground | undefined): string {
  if (!hasBackground(bg)) return "none";
  if (bg.type === "color") return faded(bg.color!, clamp(num(bg.opacity, 100), 0, 100));
  if (bg.type === "linear") return `linear-gradient(${num(bg.angle, 180)}deg, ${stopsCss(bg)})`;
  const [x, y] = centreOf(bg);
  return `radial-gradient(circle farthest-corner at ${x}% ${y}%, ${stopsCss(bg, sizeOf(bg))})`;
}

/** The same with its colours worked out, for what reads or paints it: the ink over it, the glass's canvas. */
interface Resolved {
  bg: CardBackground;
  stops: { at: number; c: RGBA }[];
}
const layers = new WeakMap<Element, Resolved>();

function rgbaOf(on: HTMLElement, css: string): RGBA {
  const probe = document.createElement("i");
  probe.style.cssText = `position:absolute;visibility:hidden;color:${css}`;
  on.append(probe);
  const v = getComputedStyle(probe).color;
  probe.remove();
  const n = v.match(/-?[\d.]+(?:e-?\d+)?/g)?.map(Number) ?? [];
  const k = v.startsWith("color(") ? 255 : 1;
  return [(n[0] ?? 0) * k, (n[1] ?? 0) * k, (n[2] ?? 0) * k, n[3] ?? 1];
}

const mix = (a: RGBA, b: RGBA, t: number): RGBA => {
  // as CSS does: colours weighted by their opacity
  const al = a[3] + (b[3] - a[3]) * t;
  if (al <= 0) return [a[0], a[1], a[2], 0];
  const ch = (i: number) => (a[i] * a[3] * (1 - t) + b[i] * b[3] * t) / al;
  return [ch(0), ch(1), ch(2), al];
};

function along(stops: Resolved["stops"], t: number): RGBA {
  if (t <= stops[0].at) return stops[0].c;
  for (let i = 1; i < stops.length; i++)
    if (t <= stops[i].at) {
      const span = stops[i].at - stops[i - 1].at;
      return span > 0 ? mix(stops[i - 1].c, stops[i].c, (t - stops[i - 1].at) / span) : stops[i].c;
    }
  return stops[stops.length - 1].c;
}

/** The colour at (x, y) of a w × h card. */
function colorAt({ bg, stops }: Resolved, x: number, y: number, w: number, h: number): RGBA {
  if (bg.type === "color") return stops[0].c;
  if (bg.type === "linear") {
    const a = (num(bg.angle, 180) * Math.PI) / 180;
    const len = Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a)) || 1;
    return along(stops, (((x - w / 2) * Math.sin(a) - (y - h / 2) * Math.cos(a)) / len + 0.5) * 100);
  }
  const [cx, cy] = centreOf(bg).map((p, i) => (p / 100) * (i ? h : w));
  const far = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)) || 1;
  return along(stops, (Math.hypot(x - cx, y - cy) / (far * sizeOf(bg))) * 100);
}

const layerOf = (surface: Element) => {
  for (const c of surface.children) if (layers.has(c)) return c as HTMLElement;
  return undefined;
};

/** The background's colour under a point of the page, on this card – undefined where it has none. */
export function backgroundAt(surface: Element, x: number, y: number): RGBA | undefined {
  const l = layerOf(surface);
  if (!l) return undefined;
  const b = l.getBoundingClientRect();
  return colorAt(layers.get(l)!, clamp(x - b.left, 0, b.width), clamp(y - b.top, 0, b.height), b.width, b.height);
}

/** Its average colour over the whole card. */
export function backgroundMean(surface: Element): RGBA | undefined {
  const l = layerOf(surface);
  if (!l) return undefined;
  const r = layers.get(l)!;
  const w = l.offsetWidth || 200;
  const h = l.offsetHeight || 100;
  const sum: RGBA = [0, 0, 0, 0];
  const N = 6;
  for (let i = 0; i < N * N; i++) {
    const c = colorAt(r, (((i % N) + 0.5) / N) * w, ((Math.floor(i / N) + 0.5) / N) * h, w, h);
    sum[3] += c[3];
    for (let k = 0; k < 3; k++) sum[k] += c[k] * c[3];
  }
  return sum[3] > 0 ? [sum[0] / sum[3], sum[1] / sum[3], sum[2] / sum[3], sum[3] / (N * N)] : [0, 0, 0, 0];
}

/** Paints it on a canvas w × h that stands for the card (what WebGL glass on it bends). */
export function paintBackground(g: CanvasRenderingContext2D, surface: Element, w: number, h: number) {
  const l = layerOf(surface);
  if (!l) return;
  const { bg, stops } = layers.get(l)!;
  const css = (c: RGBA) => `rgba(${c.slice(0, 3).map(Math.round).join(",")},${c[3]})`;
  let fill: string | CanvasGradient = css(stops[0].c);
  if (bg.type === "linear") {
    const a = (num(bg.angle, 180) * Math.PI) / 180;
    const len = (Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a))) / 2;
    fill = g.createLinearGradient(w / 2 - Math.sin(a) * len, h / 2 + Math.cos(a) * len, w / 2 + Math.sin(a) * len, h / 2 - Math.cos(a) * len);
  } else if (bg.type === "radial") {
    const [cx, cy] = centreOf(bg).map((p, i) => (p / 100) * (i ? h : w));
    const far = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)) || 1;
    fill = g.createRadialGradient(cx, cy, 0, cx, cy, far * sizeOf(bg));
  }
  if (typeof fill !== "string") for (const s of stops) fill.addColorStop(s.at / 100, css(s.c));
  g.fillStyle = fill;
  g.fillRect(0, 0, w, h);
}

/**
 * Puts the background on the card's surface, or takes it off. Returns whether it changed.
 * The layer stays the card's first child, right after the canvas of its WebGL glass.
 */
export function placeBackground(surface: HTMLElement | null, bg: CardBackground | undefined): boolean {
  if (!surface) return false;
  let l = layerOf(surface);
  if (!hasBackground(bg)) {
    l?.remove();
    return !!l;
  }
  const fresh = !l;
  if (!l) {
    l = document.createElement("i");
    l.className = "card-bg";
    l.setAttribute("aria-hidden", "true");
    const glass = surface.querySelector(":scope > canvas.lg");
    if (glass) glass.after(l);
    else surface.prepend(l);
  }
  const css = backgroundCss(bg);
  const stops = (bg.type === "color" ? [{ at: 0, color: bg.color!, opacity: num(bg.opacity, 100) }] : stopsOf(bg)).map((s) => ({ at: s.at, c: rgbaOf(l!, faded(s.color, s.opacity)) }));
  // the colours too: a theme's accent changes under the same name
  const key = `${css}|${stops.map((s) => s.c.join()).join()}`;
  if (!fresh && l.dataset.bg === key) return false;
  l.dataset.bg = key;
  l.style.background = css;
  layers.set(l, { bg, stops });
  return true;
}
