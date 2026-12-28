/**
 * The light card's ring (layout: ring): the colours that lie under its liquid glass, painted as the air
 * card paints its scale – in full where the light is, faint in the rest – on a small canvas of its own,
 * which the glass of the ring and of the lens on it bend. Small, so it can be painted again on every
 * frame while the ring is turned.
 *
 * Sizes are parts of the dial's side.
 */
import { canvasChanged } from "./liquid-gl";

type Rgb = [number, number, number];

/** the ring's outer edge and its inner one */
export const RING_OUT = 0.465;
export const RING_IN = 0.315;
/** the canvas under it, as many times the dial: the glass's edge bends in what lies well past the ring */
export const RING_UNDER = 1.4;
/** its middle line, on which the lens goes */
export const RING_MID = (RING_OUT + RING_IN) / 2;
/** the lens, across: within the band, as the thermostat dial's */
export const RING_LENS = (RING_OUT - RING_IN) * 0.86;

/** a mark across the ring: its length */
export const RING_MARK = (RING_OUT - RING_IN) * 0.36;

export interface RingLight {
  /** the colour at a place round the ring (turns, 0 = the right, clockwise) */
  color: (turn: number) => Rgb;
  /** how strongly it shows there (0–1) */
  strength: (turn: number) => number;
  /** says when either changes */
  key: string;
}

const hex = (h: string): Rgb => {
  const n = parseInt(h.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function along(list: Rgb[], f: number): Rgb {
  const t = Math.min(1, Math.max(0, f)) * (list.length - 1);
  const i = Math.min(list.length - 2, Math.floor(t));
  return mix(list[i], list[i + 1], t - i);
}

/** white light, warm to cool */
const WHITES = ["#ff9f43", "#ffbe75", "#ffe3b8", "#f3f1ee", "#cfe1ff", "#86b9ff"].map(hex);
export const whiteAt = (f: number) => along(WHITES, f);
/** the same on the ring: deeper, for its glass blurs them and lays its own white over them */
const RING_WHITES = ["#ff8412", "#ffa63d", "#ffd08a", "#fff3e2", "#a9ccff", "#4d94ff"].map(hex);
export const ringWhiteAt = (f: number) => along(RING_WHITES, f);
/** the hues, of one strength all round (0–1) */
const HUES = ["#ff453a", "#ff9f0a", "#ffd60a", "#8fd94a", "#30d158", "#40cfc4", "#3fb6ff", "#3f7dff", "#7a6bff", "#bf5af2", "#ff4fb4", "#ff375f", "#ff453a"].map(hex);
const HUE_AT = [0, 32, 52, 95, 135, 172, 202, 220, 247, 280, 325, 348, 360].map((d) => d / 360);
export function hueAt(f: number): Rgb {
  const x = ((f % 1) + 1) % 1;
  let i = 0;
  while (i < HUE_AT.length - 2 && x > HUE_AT[i + 1]) i++;
  return mix(HUES[i], HUES[i + 1], (x - HUE_AT[i]) / (HUE_AT[i + 1] - HUE_AT[i]));
}

/** The colour the ring shows at a place. `level`: how strongly it shines. */
export const ringAt = (light: RingLight, turn: number, ground: Rgb, level = 1): Rgb => mix(ground, light.color(((turn % 1) + 1) % 1), light.strength(((turn % 1) + 1) % 1) * level);

/** Paints what lies under the ring's glass. `ground`: the card's colour. */
export function paintRing(c: HTMLCanvasElement, side: number, light: RingLight, ground: Rgb, night: boolean) {
  const k = Math.min(window.devicePixelRatio || 1, 1.5);
  const n = Math.max(2, Math.round(side * RING_UNDER * k));
  const d = n / RING_UNDER;
  if (c.width !== n) c.width = n;
  if (c.height !== n) c.height = n;
  // on the CPU: the glass reads it back and uploads it (see UnderCanvas)
  const g = c.getContext("2d", { willReadFrequently: true });
  if (!g) return;
  const m = n / 2;
  const rgb = (x: Rgb) => `rgb(${x.map(Math.round).join(",")})`;
  // round the ring a little darker by day: the glass's edge bends it in, and the white card would glare there
  g.fillStyle = rgb(night ? ground : (ground.map((v) => v * 0.96) as Rgb));
  g.fillRect(0, 0, n, n);
  const at = (turn: number) => mix(ground, light.color(turn), light.strength(turn));
  g.save();
  g.beginPath();
  // a little past the glass: blurred, what lies beside them would draw a border along its edges
  const over = night ? 0.035 : 0.008;
  g.arc(m, m, (RING_OUT + over) * d, 0, Math.PI * 2);
  g.arc(m, m, (RING_IN - over) * d, 0, Math.PI * 2, true);
  g.clip();
  const steps = 72;
  if (typeof g.createConicGradient === "function") {
    const grad = g.createConicGradient(0, m, m);
    for (let i = 0; i <= steps; i++) grad.addColorStop(i / steps, rgb(at(i / steps)));
    g.fillStyle = grad;
    g.fillRect(0, 0, n, n);
  } else {
    // (Safari before 16.1: slices, a hair wider than their share)
    for (let i = 0; i < steps * 2; i++) {
      const a = (i / steps) * Math.PI;
      g.fillStyle = rgb(at(i / steps / 2));
      g.beginPath();
      g.moveTo(m, m);
      g.arc(m, m, n, a, a + Math.PI / steps + 0.01);
      g.fill();
    }
  }
  g.restore();
  canvasChanged(c);
}

/**
 * The same with the marks on it, for the lens: its glass covers those lying over the ring, so it bends its
 * own. Not under the ring's glass – blurred there, each would get a smudge. `marks`: their angles (turns);
 * `ink`: their colour, or each one's.
 */
export function paintMarks(c: HTMLCanvasElement, from: HTMLCanvasElement, side: number, marks: number[], ink: string | string[]) {
  // sharper than the colours: the lens shows it unblurred
  const n = Math.round(side * RING_UNDER * Math.min(window.devicePixelRatio || 1, 2));
  if (c.width !== n) c.width = n;
  if (c.height !== n) c.height = n;
  const g = c.getContext("2d", { willReadFrequently: true });
  if (!g) return;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(from, 0, 0, n, n);
  const px = n / (side * RING_UNDER);
  const long = RING_MARK * side * px;
  for (const [i, a] of marks.entries()) {
    g.fillStyle = typeof ink === "string" ? ink : ink[i];
    g.setTransform(1, 0, 0, 1, n / 2, n / 2);
    g.rotate(a * Math.PI * 2);
    g.fillRect(RING_MID * side * px - long / 2, -px, long, 2 * px);
  }
  canvasChanged(c);
}
