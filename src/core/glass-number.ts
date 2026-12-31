/**
 * One digit of a big number in liquid glass (core/glass-text, core/liquid-gl), at any size: its shape is
 * worked out small – as big as a thermostat's number – and the glass draws it as large as the element
 * is (GlassShape.fit). A clock across a whole tablet costs then no more than a number on a card.
 *
 *   sizeGlassDigit(el, look, fontPx)            // the element's box: one cell, as wide as the widest digit
 *   setGlassDigit(el, "4", look, how, draw)     // its shape; from another digit it melts or rolls over
 */
import { setGlassShape } from "./liquid-gl";
import { fieldShape, glassFont, glassTextField, glassTextWidth, meltField, rollField, type TextField, type TextLook } from "./glass-text";

/** the size the shapes are worked out at (px): a stroke of the heaviest weight still fits the field's range */
const V = 80;
/** field cells per px of that size */
const S = 3;
const PAD = 7;
const LINE = 0.92;
/** The font and weight the digits are drawn in; `ready` is called once the font has come (till then the cards' own digits). */
export function digitLook(weight: number, ready: () => void): TextLook {
  const font = glassFont(ready);
  return { family: font ?? 'ui-rounded, "SF Pro Rounded", system-ui, sans-serif', digits: !font, size: V, letterSpacing: 0, lineHeight: V * LINE, weight, padX: PAD, padY: PAD, fine: true };
}

const cells = new Map<string, number>();
const lookKey = (l: TextLook) => `${l.family}|${l.weight}|${l.digits}`;
/** A cell's width in ems: the widest digit's, or the character's own (a colon). */
export function digitCell(look: TextLook, ch = "0"): number {
  const digit = /\d/.test(ch);
  const key = `${digit ? "0" : ch}|${lookKey(look)}`;
  let w = cells.get(key);
  if (w === undefined) cells.set(key, (w = Math.max(...(digit ? [..."0123456789"] : [ch]).map((c) => glassTextWidth(c, look))) / V));
  return w;
}

const inks = new Map<string, { w: number; dx: number; dy: number }>();
let pen: CanvasRenderingContext2D | undefined;
/**
 * Where a character's ink is, in ems: its width, and how far to move it for the ink – not the room the
 * font leaves round it, wide before a 1 – to stand in the middle of its box (across, down).
 */
export function digitInk(ch: string, look: TextLook): { w: number; dx: number; dy: number } {
  const key = `${ch}|${lookKey(look)}`;
  let i = inks.get(key);
  if (!i) {
    pen ??= document.createElement("canvas").getContext("2d")!;
    pen.font = `${look.weight} 100px ${look.family}`;
    const m = pen.measureText(ch);
    // a digit's height is the zero's: round ones reach a little past the flat ones and stay so
    const v = /\d/.test(ch) ? pen.measureText("0") : m;
    // the glass digits of our own (till the font comes) have even room round them
    i = look.digits
      ? { w: digitCell(look, ch), dx: 0, dy: 0 }
      : {
          w: (m.actualBoundingBoxRight + m.actualBoundingBoxLeft) / 100,
          dx: (m.width - (m.actualBoundingBoxRight - m.actualBoundingBoxLeft)) / 200,
          dy: (v.actualBoundingBoxAscent - v.actualBoundingBoxDescent - (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent)) / 200,
        };
    inks.set(key, i);
  }
  return i;
}

interface State {
  key: string;
  ch: string;
  to: TextField;
  /** what shows now, on the way to `to` */
  now: TextField;
  raf: number;
}
const states = new WeakMap<HTMLElement, State>();

/**
 * Lays the element out: one cell at `px` font size, the glass's room round it taken back by margins.
 * `even`: so is what a digit narrower than a zero leaves empty – the same gap beside a 1 as beside an 8.
 */
export function sizeGlassDigit(el: HTMLElement, ch: string, look: TextLook, px: number, even = false) {
  const k = px / V;
  const w = digitCell(look, ch) * V;
  el.style.width = `${((w + 2 * PAD) * k).toFixed(2)}px`;
  el.style.height = `${((V * LINE + 2 * PAD) * k).toFixed(2)}px`;
  const spare = even && /\d/.test(ch) ? ((digitInk("0", look).w - digitInk(ch, look).w) / 2) * px : 0;
  el.style.margin = `${(-PAD * k).toFixed(2)}px ${(-PAD * k - spare).toFixed(2)}px`;
  // the light along its edge grows with it (px on the screen), slower than the digit does
  el.style.setProperty("--glass-liquid-rim-width", Math.max(1, Math.sqrt(k)).toFixed(2));
}

let count = 0;
export interface DigitMove {
  kind: "melt" | "roll" | "none";
  ms: number;
  /** its weight half-way (100–900); none: as at rest */
  weight?: number;
}

/** Gives the element the digit's shape – at once, or on its way from the one it shows. `draw` paints its glass. */
export function setGlassDigit(el: HTMLElement, ch: string, look: TextLook, move: DigitMove, draw: () => void) {
  const key = `${ch}|${lookKey(look)}`;
  const was = states.get(el);
  if (was?.key === key) return;
  const w = digitCell(look, ch) * V + 2 * PAD;
  const h = V * LINE + 2 * PAD;
  // its ink in the middle of its cell
  const ink = digitInk(ch, look);
  const own: TextLook = { ...look, padX: (w - glassTextWidth(ch, look)) / 2 + ink.dx * V, padY: PAD + ink.dy * V };
  const to = glassTextField(ch, own, w, h, S);
  if (!to) return;
  cancelAnimationFrame(was?.raf ?? 0);
  const st: State = { key, ch, to, now: to, raf: 0 };
  states.set(el, st);
  const show = (f: TextField, k: string) => ((st.now = f), setGlassShape(el, { ...fieldShape(f, k), fit: true }), draw());
  const from = was?.now;
  if (!from || was.ch === ch || move.kind === "none" || from.w !== to.w || from.h !== to.h) {
    show(to, key);
    return;
  }
  const moving = new Uint8Array(to.w).fill(1);
  // thicker or thinner on the way: by as much as a stroke of that weight differs from one at rest
  const other = move.weight && move.weight !== look.weight ? glassTextField("0", { ...look, weight: move.weight }, w, h, S) : undefined;
  const zero = other ? glassTextField("0", look, w, h, S) : undefined;
  const swell = other && zero ? other.tube - zero.tube : 0;
  const t0 = performance.now();
  const step = () => {
    if (states.get(el) !== st || !el.isConnected) return;
    const x = Math.min(1, (performance.now() - t0) / move.ms);
    const f = x >= 1 ? to : move.kind === "melt" ? meltField(from, to, x, moving, swell) : rollField(from, to, 1 - Math.pow(1 - x, 4), 1, moving);
    show(f, x >= 1 ? key : `m${++count}`);
    if (x < 1) st.raf = requestAnimationFrame(step);
  };
  step();
}
