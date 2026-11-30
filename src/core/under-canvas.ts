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
    const g = c.getContext("2d");
    if (!g) return false;
    g.clearRect(0, 0, w, h);
    const cols = colors.map((x) => resolveColor(frame, x)).filter(Boolean) as string[];
    if (cols.length > 1) {
      const grad = g.createLinearGradient(0, 0, w * 0.3, h);
      cols.forEach((col, i) => grad.addColorStop(i / (cols.length - 1), col));
      g.fillStyle = grad;
    } else g.fillStyle = cols[0] ?? "rgb(244, 244, 246)";
    g.fillRect(0, 0, w, h);
    for (const img of images) {
      if (!img || !img.complete || !img.naturalWidth) continue;
      const r = img.getBoundingClientRect();
      if (!r.width) continue;
      try {
        // as it shows (greyscale while its device is off…)
        const f = getComputedStyle(img).filter;
        g.filter = f && f !== "none" ? f : "none";
        g.drawImage(img, (r.left - box.left) * k, (r.top - box.top) * k, r.width * k, r.height * k);
        g.filter = "none";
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
  const m = s.backgroundImage.match(/(rgba?\([^)]*\)|color\([^)]*\))/);
  const raw = m?.[1] ?? s.backgroundColor;
  const v = resolveColor(el, raw) ?? "rgb(244, 244, 246)";
  const n = v.match(/[\d.]+/g)?.map(Number) ?? [];
  // color(srgb r g b / a) gives 0–1, rgb() 0–255
  const unit = v.startsWith("color(") ? 255 : 1;
  const [r, g, b] = [n[0] ?? 0.96, n[1] ?? 0.96, n[2] ?? 0.96].map((x) => x * unit);
  const a = n[3] ?? 1;
  const mix = (x: number) => Math.round(x * a + 255 * (1 - a));
  return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`;
}
