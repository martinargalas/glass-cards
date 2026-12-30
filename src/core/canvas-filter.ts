/**
 * CSS filters on a 2D canvas (`ctx.filter`) everywhere.
 *
 * WebKit (Safari, and the HA companion app on macOS / iOS, which runs in a WKWebView)
 * ignores `ctx.filter` on canvases that are not in the document – silently: the
 * picture comes out sharp and unfiltered. Under liquid glass that is a sharp photo,
 * which the lens's dispersion turns into rainbow moiré, and colours (greyscale…)
 * that differ from the screen. Where the filter does not work, the blur is done by
 * scaling down and back up in halving steps, and the colour functions (grayscale,
 * saturate, brightness, contrast, sepia, invert, hue-rotate, opacity) are applied
 * to the pixels as the Filter Effects spec defines them.
 */

/** Whether `ctx.filter` really blurs on a detached canvas (false in WebKit). */
export const canvasFilterOK = (() => {
  try {
    const c = document.createElement("canvas");
    c.width = c.height = 9;
    const g = c.getContext("2d", { willReadFrequently: true });
    if (!g || !("filter" in g)) return false;
    g.filter = "blur(2px)";
    g.fillStyle = "#fff";
    g.fillRect(4, 4, 1, 1);
    // a pixel two away from the dot: covered only when the blur happened
    return g.getImageData(2, 4, 1, 1).data[3] > 0;
  } catch {
    return false;
  }
})();

type Op = { fn: string; v: number };

function parse(filter: string): { blur: number; ops: Op[] } {
  let blur = 0;
  const ops: Op[] = [];
  for (const m of filter.matchAll(/([a-z-]+)\(([^()]*)\)/g)) {
    const fn = m[1];
    const arg = m[2].trim();
    if (fn === "blur") {
      blur += parseFloat(arg) || 0;
      continue;
    }
    if (fn === "hue-rotate") {
      const n = parseFloat(arg) || 0;
      const deg = arg.endsWith("turn") ? n * 360 : arg.endsWith("grad") ? n * 0.9 : arg.endsWith("rad") ? (n * 180) / Math.PI : n;
      ops.push({ fn, v: deg });
      continue;
    }
    if (!["grayscale", "saturate", "brightness", "contrast", "sepia", "invert", "opacity"].includes(fn)) continue;
    const v = arg === "" ? 1 : arg.endsWith("%") ? parseFloat(arg) / 100 : parseFloat(arg);
    if (!Number.isNaN(v)) ops.push({ fn, v });
  }
  return { blur, ops };
}

/** The 3×3 colour matrix of a colour function (null: not a matrix one). */
function matrix({ fn, v }: Op): number[] | null {
  const a = Math.min(1, Math.max(0, v));
  const i = 1 - a;
  switch (fn) {
    case "grayscale":
      return [0.2126 + 0.7874 * i, 0.7152 - 0.7152 * i, 0.0722 - 0.0722 * i, 0.2126 - 0.2126 * i, 0.7152 + 0.2848 * i, 0.0722 - 0.0722 * i, 0.2126 - 0.2126 * i, 0.7152 - 0.7152 * i, 0.0722 + 0.9278 * i];
    case "sepia":
      return [0.393 + 0.607 * i, 0.769 - 0.769 * i, 0.189 - 0.189 * i, 0.349 - 0.349 * i, 0.686 + 0.314 * i, 0.168 - 0.168 * i, 0.272 - 0.272 * i, 0.534 - 0.534 * i, 0.131 + 0.869 * i];
    case "saturate": {
      const s = Math.max(0, v);
      return [0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s, 0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s, 0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s];
    }
    case "hue-rotate": {
      const r = (v * Math.PI) / 180;
      const c = Math.cos(r);
      const s = Math.sin(r);
      return [
        0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928,
        0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.14, 0.072 - c * 0.072 - s * 0.283,
        0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072,
      ];
    }
  }
  return null;
}

function applyOps(c: HTMLCanvasElement, ops: Op[]) {
  const g = c.getContext("2d", { willReadFrequently: true })!;
  const img = g.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  const cl = (x: number) => (x < 0 ? 0 : x > 255 ? 255 : x);
  for (const op of ops) {
    const m = matrix(op);
    if (m) {
      for (let p = 0; p < d.length; p += 4) {
        const r = d[p], gg = d[p + 1], b = d[p + 2];
        d[p] = cl(m[0] * r + m[1] * gg + m[2] * b);
        d[p + 1] = cl(m[3] * r + m[4] * gg + m[5] * b);
        d[p + 2] = cl(m[6] * r + m[7] * gg + m[8] * b);
      }
      continue;
    }
    const v = Math.max(0, op.v);
    if (op.fn === "brightness") for (let p = 0; p < d.length; p += 4) { d[p] = cl(d[p] * v); d[p + 1] = cl(d[p + 1] * v); d[p + 2] = cl(d[p + 2] * v); }
    else if (op.fn === "contrast") {
      const o = 127.5 * (1 - v);
      for (let p = 0; p < d.length; p += 4) { d[p] = cl(d[p] * v + o); d[p + 1] = cl(d[p + 1] * v + o); d[p + 2] = cl(d[p + 2] * v + o); }
    } else if (op.fn === "invert") {
      const a = Math.min(1, v);
      for (let p = 0; p < d.length; p += 4) { d[p] = cl(d[p] * (1 - 2 * a) + 255 * a); d[p + 1] = cl(d[p + 1] * (1 - 2 * a) + 255 * a); d[p + 2] = cl(d[p + 2] * (1 - 2 * a) + 255 * a); }
    } else if (op.fn === "opacity") {
      const a = Math.min(1, v);
      for (let p = 3; p < d.length; p += 4) d[p] = d[p] * a;
    }
  }
  g.putImageData(img, 0, 0);
}

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

/** `src` blurred by about `px` (Gaussian σ in its px): halved down to a few px per σ and doubled
 *  back up, each step smoothed – steps rather than one jump, so no blocks show. */
function blurred(src: HTMLCanvasElement, px: number): HTMLCanvasElement {
  const W = src.width;
  const H = src.height;
  const step = Math.max(1, px * 1.6);
  const tw = Math.max(2, Math.round(W / step));
  const th = Math.max(2, Math.round(H / step));
  let cur = src;
  const chain: HTMLCanvasElement[] = [];
  while (cur.width > tw || cur.height > th) {
    const nw = Math.max(tw, Math.ceil(cur.width / 2));
    const nh = Math.max(th, Math.ceil(cur.height / 2));
    const n = canvas(nw, nh);
    const g = n.getContext("2d")!;
    g.imageSmoothingQuality = "high";
    g.drawImage(cur, 0, 0, nw, nh);
    chain.push(cur);
    cur = n;
  }
  // back up through the same sizes
  for (let i = chain.length - 1; i >= 0; i--) {
    const n = i === 0 ? canvas(W, H) : canvas(chain[i].width, chain[i].height);
    const g = n.getContext("2d")!;
    g.imageSmoothingQuality = "high";
    g.drawImage(cur, 0, 0, n.width, n.height);
    cur = n;
  }
  return cur;
}

/**
 * `ctx.drawImage(src, dx, dy, dw, dh)` through the CSS `filter` – with `ctx.filter` where it works,
 * by hand where it doesn't. Blur lengths are canvas px, as with `ctx.filter`. Beside CSS's functions it knows
 * `multiply(r,g,b)`: a colour multiplied over the picture before the others.
 */
export function drawFiltered(ctx: CanvasRenderingContext2D, src: CanvasImageSource, dx: number, dy: number, dw: number, dh: number, filter?: string) {
  let f = filter && filter !== "none" ? filter.trim() : "";
  const lamp = f.match(/multiply\(([\d,\s]+)\)/);
  if (lamp) {
    f = f.replace(lamp[0], "").trim();
    const c = canvas(Math.max(1, Math.round(dw)), Math.max(1, Math.round(dh)));
    const g = c.getContext("2d", { willReadFrequently: true })!;
    g.imageSmoothingQuality = "high";
    g.drawImage(src, 0, 0, c.width, c.height);
    g.globalCompositeOperation = "multiply";
    g.fillStyle = `rgb(${lamp[1]})`;
    g.fillRect(0, 0, c.width, c.height);
    src = c;
  }
  if (!f) {
    ctx.drawImage(src, dx, dy, dw, dh);
    return;
  }
  if (canvasFilterOK) {
    const was = ctx.filter;
    ctx.filter = f;
    ctx.drawImage(src, dx, dy, dw, dh);
    ctx.filter = was;
    return;
  }
  const { blur, ops } = parse(f);
  const W = Math.max(1, Math.round(dw));
  const H = Math.max(1, Math.round(dh));
  let c = canvas(W, H);
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.imageSmoothingQuality = "high";
  g.drawImage(src, 0, 0, W, H);
  if (blur > 0.3) c = blurred(c, blur);
  if (ops.length) applyOps(c, ops);
  ctx.drawImage(c, dx, dy, dw, dh);
}
