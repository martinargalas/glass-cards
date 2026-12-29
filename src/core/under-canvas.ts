/**
 * What lies under a card's liquid glass parts (its switch, its bar) when the card itself is
 * flat colour, not a photo: the WebGL glass refracts a picture, so the card paints one – its
 * colour (a gradient from top to bottom) and the pictures standing on it (a device's cut-out
 * photo) – into a hidden canvas laid over it. The glass then bends the device behind it.
 *
 *   const under = new UnderCanvas();
 *   frame.prepend(under.canvas);             // or render ${under.canvas} in the template
 *   under.paint(frame, ["#5cc77a", "#4fb36c"], [img]);
 *   liquid.refresh();
 */
import { canvasChanged } from "./liquid-gl";
import { drawFiltered } from "./canvas-filter";
import { backgroundMean, paintBackground } from "./card-background";

export class UnderCanvas {
  readonly canvas: HTMLCanvasElement;

  constructor() {
    const c = document.createElement("canvas");
    c.className = "lg-under";
    c.setAttribute("aria-hidden", "true");
    // laid over the card, never seen: only the glass reads it
    Object.assign(c.style, { position: "absolute", inset: "0", width: "100%", height: "100%", opacity: "0", pointerEvents: "none", zIndex: "-5", borderRadius: "inherit" });
    this.canvas = c;
  }

  /**
   * Paints the card: `colors` top to bottom (CSS colours, var() resolved against the card),
   * then each picture where it shows on the card. Half resolution by default – the glass blurs it anyway.
   */
  paint(
    frame: HTMLElement,
    colors: string[],
    images: (HTMLImageElement | null | undefined)[] = [],
    /** more to paint on top (a dial's arc): canvas px = (client px − box) × k */
    extra?: (g: CanvasRenderingContext2D, box: DOMRect, k: number) => void,
    k = 0.5,
  ): boolean {
    const box = frame.getBoundingClientRect();
    if (!box.width || !box.height) return false;
    const w = Math.max(2, Math.round(box.width * k));
    const h = Math.max(2, Math.round(box.height * k));
    const c = this.canvas;
    if (c.width !== w) c.width = w;
    if (c.height !== h) c.height = h;
    // on the CPU: the glass reads it back (its colours) and uploads it – from a GPU canvas each waits for the GPU
    const g = c.getContext("2d", { willReadFrequently: true });
    if (!g) return false;
    g.clearRect(0, 0, w, h);
    const cols = colors.map((x) => resolveColor(frame, x)).filter(Boolean) as string[];
    if (cols.length > 1) {
      const grad = g.createLinearGradient(0, 0, w * 0.3, h);
      cols.forEach((col, i) => grad.addColorStop(i / (cols.length - 1), col));
      g.fillStyle = grad;
    } else g.fillStyle = cols[0] ?? "rgb(244, 244, 246)";
    g.fillRect(0, 0, w, h);
    // the card's own background over its glass
    paintBackground(g, frame, w, h);
    for (const img of images) {
      if (!img || !img.complete || !img.naturalWidth) continue;
      const r = img.getBoundingClientRect();
      if (!r.width) continue;
      try {
        // as it shows (greyscale while its device is off…)
        const f = getComputedStyle(img).filter;
        drawFiltered(g, img, (r.left - box.left) * k, (r.top - box.top) * k, r.width * k, r.height * k, f);
      } catch {
        /* another origin: the colour alone */
      }
    }
    extra?.(g, box, k);
    // the glass uploads it again (its picture changed)
    canvasChanged(c);
    return true;
  }
}

/** A CSS colour (var() and color-mix() too) as the browser resolves it on `el`. */
export function resolveColor(el: HTMLElement, css: string): string | undefined {
  if (!css) return undefined;
  if (/^(#|rgb|hsl)/.test(css) && !css.includes("var(")) return css;
  const probe = document.createElement("i");
  probe.style.cssText = `position:absolute;visibility:hidden;color:${css}`;
  (el.shadowRoot ?? el).appendChild(probe);
  const v = getComputedStyle(probe).color;
  probe.remove();
  return v || undefined;
}

/** The flat colour a card's surface shows (its first background colour, laid on white). */
export function surfaceColor(el: HTMLElement): string {
  const s = getComputedStyle(el);
  const m = s.backgroundImage.match(/rgba?\([^)]*\)|color\([^)]*\)/g) ?? [];
  // a tint laid over the fill as a layer of its own (--g-tint-layer): the fill is the next one, the tint goes over it
  const layered = s.getPropertyValue("--g-tint-layer").trim() === "1";
  const raw = m[layered ? 2 : 0] ?? s.backgroundColor;
  const tint = layered ? (m[0]?.match(/[\d.]+/g)?.map(Number) ?? []) : [];
  const ta = tint.length === 4 ? tint[3] : 0;
  const v = resolveColor(el, raw) ?? "rgb(244, 244, 246)";
  const n = v.match(/[\d.]+/g)?.map(Number) ?? [];
  // color(srgb r g b / a) gives 0–1, rgb() 0–255
  const unit = v.startsWith("color(") ? 255 : 1;
  const [r, g, b] = [n[0] ?? 0.96, n[1] ?? 0.96, n[2] ?? 0.96].map((x) => x * unit);
  const a = n[3] ?? 1;
  const fill = (x: number) => Math.round(x * a + 255 * (1 - a));
  // its own background (card_background) over it
  const own = backgroundMean(el);
  const mixAt = (x: number, i: number) => (ta ? Math.round(tint[i] * ta + fill(x) * (1 - ta)) : fill(x));
  const over = (x: number, i: number) => (own ? Math.round(own[i] * own[3] + mixAt(x, i) * (1 - own[3])) : mixAt(x, i));
  return `rgb(${over(r, 0)}, ${over(g, 1)}, ${over(b, 2)})`;
}

/**
 * A card lying on the wallpaper itself: its fill's layers put together, r g b (0–255) and how much
 * of the wallpaper they hide (0 – none … 1 – all of it). Nothing drawn on it by WebGL counts.
 */
export function surfaceFill(el: HTMLElement): [number, number, number, number] {
  const s = getComputedStyle(el);
  const parse = (v: string): number[] => {
    const n = v.match(/[\d.]+/g)?.map(Number) ?? [];
    const unit = v.startsWith("color(") ? 255 : 1;
    return [(n[0] ?? 0) * unit, (n[1] ?? 0) * unit, (n[2] ?? 0) * unit, n[3] ?? 1];
  };
  // each layer (a gradient) by the mean of its colours, the last one lies lowest
  const layers = s.backgroundImage
    .split(/,\s*(?=(?:repeating-)?(?:linear|radial|conic)-gradient)/)
    .map((l) => (l.match(/rgba?\([^)]*\)|color\([^)]*\)/g) ?? []).map(parse))
    .filter((l) => l.length)
    .map((l) => [0, 1, 2, 3].map((i) => l.reduce((sum, x) => sum + x[i], 0) / l.length));
  let out = parse(s.backgroundColor);
  for (const l of layers.reverse()) {
    const a = l[3] + out[3] * (1 - l[3]);
    out = a ? [...[0, 1, 2].map((i) => (l[i] * l[3] + out[i] * out[3] * (1 - l[3])) / a), a] : out;
  }
  return out as [number, number, number, number];
}

/** A colour's relative luminance (WCAG: 0 black … 1 white); undefined when it can't be read. */
export function luminance(el: HTMLElement, css: string): number | undefined {
  const rgb = resolveColor(el, css) ?? "";
  const hex = rgb.match(/^#([\da-f]{3}|[\da-f]{6})\b/i)?.[1];
  const n = hex
    ? (hex.length === 3 ? [...hex].map((h) => h + h) : [hex.slice(0, 2), hex.slice(2, 4), hex.slice(4, 6)]).map((h) => parseInt(h, 16))
    : rgb.match(/[\d.]+/g)?.map(Number);
  if (!n || n.length < 3) return undefined;
  const unit = rgb.startsWith("color(") ? 1 : 255;
  const lin = (x: number) => ((x /= unit) <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(n[0]) + 0.7152 * lin(n[1]) + 0.0722 * lin(n[2]);
}

/**
 * Dark text on this colour? The one of white and dark (#1c1c1e) that stands out more on it
 * (WCAG contrast): white on a deep teal or blue, dark on a light green, amber or yellow.
 */
const inks = new Map<string, boolean>();
export function darkInk(el: HTMLElement, css: string): boolean {
  let v = inks.get(css);
  if (v !== undefined) return v;
  const L = luminance(el, css);
  if (L === undefined) return false;
  // contrast with white (1.05 / (L + .05)) against contrast with #1c1c1e (L ≈ .012)
  v = 1.05 / (L + 0.05) < (L + 0.05) / 0.062;
  inks.set(css, v);
  return v;
}
