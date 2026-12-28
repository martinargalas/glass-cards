/**
 * Text as a shape for the WebGL glass (core/liquid-gl): a number drawn as rods of liquid glass.
 *
 * The text is drawn into a canvas in its own font and weight (a rounded one: its ends are round, its
 * corners as the font has them) and turned into a signed distance field (each pixel: how far to the
 * outline, − inside) – the shader takes its edge, its slope and its light from it. The glyphs are
 * drawn finer than the screen (GS per CSS px) so the outline is smooth at any size.
 *
 * The field is in the element's own CSS px (± RANGE px, 8 bits: 1/16 px – the rods' slope comes from it) in red; green
 * is how thick the rod is there, of its full width (a number turning into another has thinner parts on the way);
 * blue the field's next 8 bits, where it is drawn enlarged (TextLook.fine).
 */
import { digitAdvance, drawDigit, hasDigits } from "./glass-digits";

export const RANGE = 8;

export interface GlassShape {
  /** RGBA, w × h: r = the shape's distance, g = the rod's thickness there (255: full) */
  data: Uint8Array;
  w: number;
  h: number;
  /** canvas px per CSS px */
  scale: number;
  /** half a stroke's width (CSS px): the glass's rod is round over it */
  tube: number;
  /** changes whenever the data does: the GPU uploads it again then */
  key: string;
  /** the element is as many times bigger than the field as it happens to be (a clock across the screen): the glass scales with it */
  fit?: boolean;
}

export interface TextLook {
  /** the font's family (as CSS) */
  family: string;
  /** px */
  size: number;
  /** CSS px, as the element's */
  letterSpacing: number;
  /** px of the line box: the text sits in it as CSS places it */
  lineHeight: number;
  /** the font's weight */
  weight: number;
  /** drawn in the card's own glass digits (core/glass-digits) instead of the font */
  digits?: boolean;
  /** room around the text (CSS px) inside the element */
  padX: number;
  padY: number;
  /**
   * optical spacing: each character set by its ink, not its advance – the same gap between any two
   * (the gap of "00"), so a narrow one (1, the point) doesn't stand in a tabular figure's empty room
   */
  optical?: boolean;
  /**
   * for glass drawn many times larger than its field (GlassShape.fit): the outline taken between
   * the cells (the letters' antialiasing), not as cells in or out, and the field stored in 16 bits – enlarged, the
   * cells' steps would show as teeth along the edge
   */
  fine?: boolean;
}

const INF = 1e20;

/** Felzenszwalb & Huttenlocher's squared distance transform, one line. */
function edt1d(f: Float64Array, n: number, d: Float64Array, v: Int32Array, z: Float64Array, from?: Int32Array) {
  let k = 0;
  v[0] = 0;
  z[0] = -INF;
  z[1] = INF;
  for (let q = 1; q < n; q++) {
    let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s <= z[k]) {
      k--;
      s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    }
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = INF;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    d[q] = (q - v[k]) * (q - v[k]) + f[v[k]];
    if (from) from[q] = v[k];
  }
}

/**
 * Squared distance of each cell to the nearest one with `cells` = `to` (INF: there is none). Along a column that is a
 * count from the nearest one on either side; along the rows then the lowest of the parabolas – only the columns that
 * have a cell at all take part.
 */
function distances(cells: Uint8Array, to: number, w: number, h: number): Float64Array {
  const grid = new Float64Array(w * h);
  for (let x = 0; x < w; x++) {
    let k = INF;
    for (let y = 0, i = x; y < h; y++, i += w) {
      k = cells[i] === to ? 0 : k + 1;
      grid[i] = k;
    }
    k = INF;
    for (let y = h - 1, i = (h - 1) * w + x; y >= 0; y--, i -= w) {
      k = cells[i] === to ? 0 : k + 1;
      const d = k < grid[i] ? k : grid[i];
      grid[i] = d < h ? d * d : INF;
    }
  }
  const at = new Int32Array(w);
  const f = new Float64Array(w);
  const z = new Float64Array(w + 1);
  for (let y = 0; y < h; y++) {
    const row = y * w;
    let k = -1;
    for (let q = 0; q < w; q++) {
      const v = grid[row + q];
      if (v === INF) continue;
      let s = -INF;
      while (k >= 0) {
        s = (v + q * q - (f[k] + at[k] * at[k])) / (2 * q - 2 * at[k]);
        if (s > z[k]) break;
        k--;
      }
      if (k < 0) s = -INF;
      k++;
      at[k] = q;
      f[k] = v;
      z[k] = s;
    }
    if (k < 0) continue;
    z[k + 1] = INF;
    for (let q = 0, c = 0; q < w; q++) {
      while (z[c + 1] < q) c++;
      const dx = q - at[c];
      grid[row + q] = dx * dx + f[c];
    }
  }
  return grid;
}

/** Signed distance (canvas px, − inside) to the outline of the cells `on` says are in. */
function sdf(on: (i: number) => boolean, w: number, h: number): Float32Array {
  const n = w * h;
  const cells = new Uint8Array(n);
  for (let i = 0; i < n; i++) cells[i] = on(i) ? 1 : 0;
  // distance to the nearest inside cell (for those out), to the nearest outside one (for those in)
  const outside = distances(cells, 1, w, h);
  const inside = distances(cells, 0, w, h);
  const f = new Float32Array(n);
  // cell centres: half a cell to the outline either way
  for (let i = 0; i < n; i++) f[i] = outside[i] > 0 ? Math.sqrt(outside[i]) - 0.5 : -(Math.sqrt(inside[i]) - 0.5);
  return f;
}

/**
 * The same, true to a few hundredths of a cell, from any smooth `v` that is 0 on the outline (− inside):
 * the outline's own points are found between the cells, then each cell's distance to the nearest of them.
 */
function sdfFine(v: Float32Array, w: number, h: number): Float32Array {
  const n = w * h;
  // the outline's point nearest to each cell beside it (NaN: the cell isn't beside it)
  const px = new Float32Array(n).fill(NaN);
  const py = new Float32Array(n);
  const grid = new Float64Array(n).fill(INF);
  let any = false;
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const neg = v[i] < 0;
      if (v[i - 1] < 0 === neg && v[i + 1] < 0 === neg && v[i - w] < 0 === neg && v[i + w] < 0 === neg) continue;
      const gx = (v[i + 1] - v[i - 1]) / 2;
      const gy = (v[i + w] - v[i - w]) / 2;
      const g2 = gx * gx + gy * gy;
      if (g2 < 1e-9) continue;
      // no further than the neighbour the outline runs before
      const k = Math.max(-1, Math.min(1, v[i] / Math.sqrt(g2))) / Math.sqrt(g2);
      px[i] = x - gx * k;
      py[i] = y - gy * k;
      grid[i] = 0;
      any = true;
    }
  const f = new Float32Array(n);
  if (!any) return f.fill(v[0] < 0 ? -INF : INF);
  // which cell beside the outline is the nearest: down the columns, then along the rows
  const m = Math.max(w, h);
  const line = new Float64Array(m);
  const d = new Float64Array(m);
  const hull = new Int32Array(m);
  const z = new Float64Array(m + 1);
  const from = new Int32Array(m);
  const srcY = new Int32Array(n);
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) line[y] = grid[y * w + x];
    edt1d(line, h, d, hull, z, from);
    for (let y = 0; y < h; y++) ((grid[y * w + x] = d[y]), (srcY[y * w + x] = from[y]));
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) line[x] = grid[y * w + x];
    edt1d(line, w, d, hull, z, from);
    for (let x = 0; x < w; x++) {
      const sx = from[x];
      const sy = srcY[y * w + sx];
      let best = INF;
      for (let b = Math.max(0, sy - 1); b <= Math.min(h - 1, sy + 1); b++)
        for (let a = Math.max(0, sx - 1); a <= Math.min(w - 1, sx + 1); a++) {
          const j = b * w + a;
          if (px[j] !== px[j]) continue;
          const q = (px[j] - x) * (px[j] - x) + (py[j] - y) * (py[j] - y);
          if (q < best) best = q;
        }
      const i = y * w + x;
      f[i] = v[i] < 0 ? -Math.sqrt(best) : Math.sqrt(best);
    }
  }
  return f;
}

/** A box blur of radius r over the field, across then down. */
function smooth(f: Float32Array, w: number, h: number, r: number) {
  const size = 2 * r + 1;
  const line = new Float32Array(w);
  for (let y = 0; y < h; y++) {
    const row = y * w;
    let acc = 0;
    for (let i = -r; i <= r; i++) acc += f[row + Math.min(w - 1, Math.max(0, i))];
    for (let i = 0; i < w; i++) {
      line[i] = acc / size;
      acc += f[row + (i + r + 1 < w ? i + r + 1 : w - 1)] - f[row + (i > r ? i - r : 0)];
    }
    f.set(line, row);
  }
  // down: all the columns together, row by row (as the memory lies)
  const src = f.slice();
  const acc = new Float64Array(w);
  for (let i = -r; i <= r; i++) {
    const row = Math.min(h - 1, Math.max(0, i)) * w;
    for (let x = 0; x < w; x++) acc[x] += src[row + x];
  }
  for (let y = 0; y < h; y++) {
    const row = y * w;
    const next = (y + r + 1 < h ? y + r + 1 : h - 1) * w;
    const last = (y > r ? y - r : 0) * w;
    for (let x = 0; x < w; x++) {
      f[row + x] = acc[x] / size;
      acc[x] += src[next + x] - src[last + x];
    }
  }
}

interface Glyph {
  /** CSS px, − inside, w × h canvas px */
  field: Float32Array;
  w: number;
  h: number;
  /** canvas px round the pen's origin (its box: from −pad, the line box's top at −pad) */
  pad: number;
  tube: number;
  /** each canvas row's ink: its left and right edge, CSS px from the pen's origin (NaN: none) */
  rowL: Float32Array;
  rowR: Float32Array;
}
const glyphs = new Map<string, Glyph | null>();
let measurer: CanvasRenderingContext2D | undefined;
const fontOf = (look: TextLook) => `${look.size}px ${look.family}`;
/** where CSS puts the baseline in the line box: half the leading over the font's own ascent + descent */
function baseline(g: CanvasRenderingContext2D, look: TextLook) {
  const m = g.measureText("0");
  const asc = m.fontBoundingBoxAscent ?? look.size * 0.8;
  const desc = m.fontBoundingBoxDescent ?? look.size * 0.2;
  return (look.lineHeight - (asc + desc)) / 2 + asc;
}

/** glyph cells per CSS px: finer than any screen, so the outline's steps are too small to light */
const GS = 3;

/** One character's field (cached: a number is put together from its digits), GS cells per CSS px. */
function glyph(ch: string, look: TextLook): Glyph | null {
  const key = `${ch}|${!!look.digits && hasDigits(ch)}|${look.weight}|${look.family}|${look.size}|${look.lineHeight}|${!!look.fine}`;
  const hit = glyphs.get(key);
  if (hit !== undefined) return hit;
  const font = `${look.weight} ${look.size}px ${look.family}`;
  const own = !!look.digits && hasDigits(ch);
  const c = document.createElement("canvas");
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.font = font;
  const adv = own ? digitAdvance(ch, look.size) : g.measureText(ch).width;
  const pad = Math.ceil(look.size * 0.12 * GS);
  const w = Math.ceil(adv * GS) + 2 * pad;
  const h = Math.ceil(look.lineHeight * GS) + 2 * pad;
  c.width = w;
  c.height = h;
  g.scale(GS, GS);
  g.font = font;
  g.textBaseline = "alphabetic";
  g.fillStyle = "#fff";
  if (own) drawDigit(g, ch, pad / GS, pad / GS + baseline(g, look), look.size);
  else g.fillText(ch, pad / GS, pad / GS + baseline(g, look));
  const px = g.getImageData(0, 0, w, h).data;
  let ink = false;
  for (let i = 3; i < px.length && !ink; i += 4) ink = px[i] > 127;
  if (!ink) {
    glyphs.set(key, null);
    return null;
  }
  const rowL = new Float32Array(h).fill(NaN);
  const rowR = new Float32Array(h).fill(NaN);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (px[(y * w + x) * 4 + 3] > 127) {
        if (Number.isNaN(rowL[y])) rowL[y] = (x - pad) / GS;
        rowR[y] = (x + 1 - pad) / GS;
      }
  const n = w * h;
  let f: Float32Array;
  if (look.fine) {
    // how much of each cell the letter covers, a little blurred: its half is the outline, smooth between the cells
    const v = new Float32Array(n);
    for (let i = 0; i < n; i++) v[i] = 0.5 - px[i * 4 + 3] / 255;
    smooth(v, w, h, 1);
    smooth(v, w, h, 1);
    f = sdfFine(v, w, h);
  } else f = sdf((i) => px[i * 4 + 3] > 127, w, h);
  // a stroke's typical half: twice the mean depth inside
  let sum = 0;
  let cnt = 0;
  for (const v of f) if (v < 0) ((sum -= v), cnt++);
  const half = cnt ? (2 * sum) / cnt : GS;
  // the cells' steps smoothed out of the outline
  smooth(f, w, h, 1);
  const field = new Float32Array(n);
  for (let i = 0; i < n; i++) field[i] = f[i] / GS;
  const out = { field, w, h, pad, tube: half / GS, rowL, rowR };
  glyphs.set(key, out);
  while (glyphs.size > 64) glyphs.delete(glyphs.keys().next().value!);
  return out;
}

/** How far `text` runs (CSS px): the glass digits' own advances, or the font's; with the letter spacing. */
function advance(text: string, look: TextLook, m: CanvasRenderingContext2D) {
  if (!look.digits || !hasDigits(text)) return m.measureText(text).width;
  return [...text].reduce((a, ch) => a + digitAdvance(ch, look.size) + look.letterSpacing, 0);
}

/**
 * The closest two glyphs come, side by side with b's pen `dx` after a's (CSS px): over the rows
 * where both have ink, each row's edge widened over its neighbours (so a shape isn't slid into a
 * notch it only has at one row). Infinity: no row in common.
 */
function nearest(a: Glyph, b: Glyph, dx: number, look: TextLook) {
  const k = Math.max(1, Math.round(look.size * 0.15 * GS));
  let best = Infinity;
  const h = Math.min(a.h, b.h);
  for (let y = 0; y < h; y++) {
    let r = -Infinity;
    let l = Infinity;
    for (let j = Math.max(0, y - k); j <= Math.min(h - 1, y + k); j++) {
      if (!Number.isNaN(a.rowR[j])) r = Math.max(r, a.rowR[j]);
      if (!Number.isNaN(b.rowL[j])) l = Math.min(l, b.rowL[j]);
    }
    if (r > -Infinity && l < Infinity) best = Math.min(best, dx + l - r);
  }
  return best;
}

/**
 * Optical spacing (look.optical): where each character's pen starts (CSS px from the text's left) and
 * how far the text runs. A pair whose shapes leave more room between them than two zeros do (". 1",
 * "7 1") is drawn closer – half the extra room taken out, never further apart than the font sets it, and
 * at most an eighth of the size closer.
 */
function opticalLayout(text: string, look: TextLook, m: CanvasRenderingContext2D) {
  const adv = (ch: string) => (look.digits && hasDigits(ch) ? digitAdvance(ch, look.size) : m.measureText(ch).width) + look.letterSpacing;
  const zero = glyph("0", look);
  const target = zero ? nearest(zero, zero, adv("0"), look) : Infinity;
  const xs: number[] = [];
  let x = 0;
  let prev: Glyph | null = null;
  let prevAdv = 0;
  for (const ch of text) {
    const gl = glyph(ch, look);
    if (xs.length) {
      let at = prevAdv;
      if (prev && gl && Number.isFinite(target)) {
        const d = nearest(prev, gl, prevAdv, look);
        if (Number.isFinite(d) && d > target) at -= Math.min((d - target) * 0.5, look.size * 0.12);
      }
      x += at;
    }
    xs.push(x);
    prev = gl;
    prevAdv = adv(ch);
  }
  return { xs, width: xs.length ? x + prevAdv - look.letterSpacing : 0 };
}

/** The width the text takes as glass (CSS px, without its padding): for the element to be laid out as wide. */
export function glassTextWidth(text: string, look: TextLook) {
  measurer ??= document.createElement("canvas").getContext("2d")!;
  measurer.font = `${look.weight} ${look.size}px ${look.family}`;
  (measurer as unknown as { letterSpacing: string }).letterSpacing = `${look.letterSpacing}px`;
  if (look.optical) {
    const w = opticalLayout(text, look, measurer).width;
    measurer.font = `${look.weight} ${look.size}px ${look.family}`;
    return w;
  }
  return advance(text, look, measurer) - (look.digits && hasDigits(text) ? look.letterSpacing : 0);
}

/** The glass number's font, shipped beside the bundle: SF Pro Rounded (a variable font: any weight), only the
 *  characters a number needs (scripts/subset-font.py). */
const FONT = "Glass Rounded";
let fontState: "idle" | "loading" | "ready" | "failed" = "idle";
const fontWaiting = new Set<() => void>();

/**
 * The family to draw the glass number in, once its font has loaded – till then (or if it can't be
 * had) undefined, and `ready` is called when it comes.
 */
export function glassFont(ready: () => void): string | undefined {
  if (fontState === "ready") return `"${FONT}"`;
  if (fontState === "failed") return undefined;
  fontWaiting.add(ready);
  if (fontState === "idle") {
    fontState = "loading";
    // the bundle's own address in a variable: Vite would turn `new URL(…, import.meta.url)` into a lookup of files beside the source
    const bundle = import.meta.url;
    const url = new URL("./font-sf-pro-rounded.woff2", bundle);
    url.search = new URL(bundle).search;
    new FontFace(FONT, `url("${url.href}")`, { weight: "1 1000" })
      .load()
      .then((f) => {
        document.fonts.add(f);
        fontState = "ready";
        fontWaiting.forEach((cb) => cb());
        fontWaiting.clear();
      })
      .catch(() => {
        fontState = "failed";
        fontWaiting.clear();
      });
  }
  return undefined;
}

const cache = new Map<string, { field: Float32Array; tube: number }>();

/** The text's field (CSS px, − inside), w × h canvas px: its characters' put side by side as CSS lays them. */
function field(text: string, look: TextLook, w: number, h: number, scale: number) {
  const key = `${text}|${!!look.fine}|${!!look.digits}|${!!look.optical}|${look.weight} ${fontOf(look)}|${look.letterSpacing}|${look.lineHeight}|${look.padX}|${look.padY}|${w}x${h}@${scale}`;
  const hit = cache.get(key);
  if (hit) return hit;
  measurer ??= document.createElement("canvas").getContext("2d")!;
  const m = measurer;
  m.font = `${look.weight} ${look.size}px ${look.family}`;
  (m as unknown as { letterSpacing: string }).letterSpacing = `${look.letterSpacing}px`;
  // far outside: well past RANGE, so a morph's blend of two fields (core: glassMorphShape) stays outside there
  const f = new Float32Array(w * h).fill(RANGE * 8);
  let tube = 1;
  const chars = [...text];
  const opt = look.optical ? opticalLayout(text, look, m) : undefined;
  for (let i = 0; i < chars.length; i++) {
    const gl = glyph(chars[i], look);
    if (!gl) continue;
    tube = Math.max(tube, gl.tube);
    // the glyph's box in CSS px
    const x0 = look.padX + (opt ? opt.xs[i] : advance(chars.slice(0, i).join(""), look, m)) - gl.pad / GS;
    const y0 = look.padY - gl.pad / GS;
    const tx0 = Math.max(0, Math.floor(x0 * scale));
    const tx1 = Math.min(w - 1, Math.ceil((x0 + gl.w / GS) * scale));
    const ty0 = Math.max(0, Math.floor(y0 * scale));
    const ty1 = Math.min(h - 1, Math.ceil((y0 + gl.h / GS) * scale));
    for (let ty = ty0; ty <= ty1; ty++) {
      const gy = ((ty + 0.5) / scale - y0) * GS - 0.5;
      if (gy < 0 || gy > gl.h - 1) continue;
      const y = Math.floor(gy);
      const fy = gy - y;
      const y2 = Math.min(gl.h - 1, y + 1);
      for (let tx = tx0; tx <= tx1; tx++) {
        const gx = ((tx + 0.5) / scale - x0) * GS - 0.5;
        if (gx < 0 || gx > gl.w - 1) continue;
        const x = Math.floor(gx);
        const fx = gx - x;
        const x2 = Math.min(gl.w - 1, x + 1);
        const a = gl.field[y * gl.w + x] * (1 - fx) + gl.field[y * gl.w + x2] * fx;
        const b = gl.field[y2 * gl.w + x] * (1 - fx) + gl.field[y2 * gl.w + x2] * fx;
        const v = a * (1 - fy) + b * fy;
        const o = ty * w + tx;
        if (v < f[o]) f[o] = v;
      }
    }
  }
  const out = { field: f, tube };
  cache.set(key, out);
  while (cache.size > 48) cache.delete(cache.keys().next().value!);
  return out;
}


/** A text's field for an element `cssW` × `cssH` CSS px (− inside, CSS px), for a morph to blend. */
export interface TextField {
  field: Float32Array;
  w: number;
  h: number;
  scale: number;
  tube: number;
  /** the rod's thickness of its full width, 0–1, where it is thinner (a morph on its way); none: full */
  thick?: Float32Array;
  /** how far out the field is true (CSS px): past a glyph's box it isn't, so a blend caps both there */
  cap: number;
  /** see TextLook.fine */
  fine?: boolean;
}

export function glassTextField(text: string, look: TextLook, cssW: number, cssH: number, scale = Math.min(window.devicePixelRatio || 1, 2)): TextField | undefined {
  if (!cssW || !cssH) return undefined;
  const w = Math.max(2, Math.round(cssW * scale));
  const h = Math.max(2, Math.round(cssH * scale));
  const f = field(text, look, w, h, scale);
  return { field: f.field, w, h, scale, tube: f.tube, cap: look.size * 0.1, fine: look.fine };
}

/** `a` laid into `w` × `h` (the same height and scale; the text starts at the left, so wider is more outside). */
export function refitField(a: TextField, w: number, h: number): TextField | undefined {
  if (a.h !== h) return undefined;
  if (a.w === w) return a;
  const f = new Float32Array(w * h).fill(RANGE * 8);
  const n = Math.min(w, a.w);
  for (let y = 0; y < h; y++) f.set(a.field.subarray(y * a.w, y * a.w + n), y * w);
  return { ...a, field: f, w };
}

/** The field `t` of the way from `a` to `b` (both the same size): a shape turning into another – each part of it sliding. */
export function blendField(a: TextField, b: TextField, t: number, dir: 1 | -1, moving: Uint8Array): TextField {
  if (t >= 1) return b;
  const { w: W, h } = b;
  const fa = a.field;
  const fb = b.field;
  // only the digits that change (`moving`: their columns), and round them as far as a rod reaches
  let lo = W;
  let hi = -1;
  for (let x = 0; x < W; x++)
    if (moving[x]) {
      if (x < lo) lo = x;
      if (x > hi) hi = x;
    }
  if (hi < 0) return b;
  const cap = Math.min(a.cap, b.cap);
  const tube = Math.max(a.tube, b.tube);
  const r = Math.max(1, Math.round(tube * 0.6 * b.scale));
  const m = Math.ceil(cap * b.scale) + r + 2;
  const x0 = Math.max(0, lo - m);
  const w = Math.min(W - 1, hi + m) - x0 + 1;
  const n = w * h;
  const at = (i: number) => Math.floor(i / w) * W + x0 + (i % w);
  // as a counter turns over, quietly: the old digit lifts a little and thins away, the new one comes up
  // after it from a little below, filling out as it settles (going down: the other way round) – the two
  // overlap only briefly, each its own rod
  const D = h * 0.22 * dir;
  const sa = Math.round(D * t);
  const sb = Math.round(-D * (1 - t));
  const st = (e0: number, e1: number, x: number) => {
    const q = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
    return q * q * (3 - 2 * q);
  };
  const ea = tube * 1.3 * st(0, 0.55, t);
  const eb = tube * 1.3 * (1 - st(0.25, 1, t));
  const k = tube * 0.15;
  const mix = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const y = Math.floor(i / w);
    const x = x0 + (i % w);
    // a digit that stays: just itself
    if (!moving[x]) {
      mix[i] = fb[y * W + x];
      continue;
    }
    const ya = y + sa;
    const yb = y + sb;
    const va = (ya >= 0 && ya < h ? Math.min(fa[ya * W + x], cap) : cap) + ea;
    const vb = (yb >= 0 && yb < h ? Math.min(fb[yb * W + x], cap) : cap) + eb;
    // a smooth union: two drops of glass near each other draw together
    const q = Math.min(1, Math.max(0, 0.5 + (0.5 * (vb - va)) / k));
    mix[i] = vb + (va - vb) * q - k * q * (1 - q);
  }
  // the blend's depth measured again – a true distance, so the rods stay round at every step of the way –
  // but its outline the blend's own (smooth, between pixels); where the two are the same just that
  const g = b.fine ? sdfFine(mix, w, h) : sdf((i) => mix[i] < 0, w, h);
  smooth(g, w, h, 1);
  const px = 1 / b.scale;
  for (let i = 0; i < n; i++) {
    const o = at(i);
    if (!moving[x0 + (i % w)]) {
      g[i] = fb[o];
      continue;
    }
    const d = g[i] * px;
    const kk = b.fine ? 1 : Math.min(1, Math.max(0, (Math.abs(d) - px) / (2 * px)));
    g[i] = mix[i] + (d - mix[i]) * kk * kk * (3 - 2 * kk);
  }
  // how thick the rod is round each place (the deepest inside within a rod's width): thin parts on the
  // way are thin rods, round as the rest – not flat strips of a thick one
  const depth = new Float32Array(n);
  for (let i = 0; i < n; i++) depth[i] = g[i] < 0 ? -g[i] : 0;
  const deep = maxFilter(depth, w, h, r);
  const pace = Math.sin(Math.PI * t);
  const field = Float32Array.from(fb);
  const thick = new Float32Array(W * h).fill(1);
  for (let i = 0; i < n; i++) {
    const o = at(i);
    field[o] = g[i];
    thick[o] = 1 + (Math.min(1, Math.max(0.2, deep[i] / tube)) - 1) * pace;
  }
  return { ...b, field, tube, thick };
}

/**
 * The field `t` of the way from `a` to `b` (the same size), melting in place: in the `moving` columns
 * the one digit's glass flows into the other's where it stands – no sliding, nothing gone on the way
 * (a little fuller mid-way, so the strokes never thin out). For a change that is never quick.
 * `swell`: how much thicker its strokes are half-way (CSS px each side; − thinner).
 */
export function meltField(a: TextField, b: TextField, t: number, moving: Uint8Array, swell = 0): TextField {
  if (t >= 1) return b;
  const { w: W, h } = b;
  const fa = a.field;
  const fb = b.field;
  let lo = W;
  let hi = -1;
  for (let x = 0; x < W; x++)
    if (moving[x]) {
      if (x < lo) lo = x;
      if (x > hi) hi = x;
    }
  if (hi < 0) return b;
  const cap = Math.min(a.cap, b.cap);
  const tube0 = Math.max(a.tube, b.tube);
  // the rod's full width: wider while it swells (what stays keeps its own, as a part of it)
  const tube = tube0 + Math.max(0, swell) * Math.sin(Math.PI * t);
  const r = Math.max(1, Math.round(tube * 0.6 * b.scale));
  const m = Math.ceil(cap * b.scale) + r + 2;
  const x0 = Math.max(0, lo - m);
  const w = Math.min(W - 1, hi + m) - x0 + 1;
  const n = w * h;
  // each cell of the part measured: `i` in it, `o` in the whole field, `on`: in a column that moves
  const each = (cell: (i: number, o: number, on: number) => void) => {
    for (let y = 0, i = 0; y < h; y++) for (let x = x0, o = y * W + x0; x < x0 + w; x++, i++, o++) cell(i, o, moving[x]);
  };
  const s = t * t * (3 - 2 * t);
  // (thinner only as far as its strokes hold together)
  const bulge = Math.min(cap * 0.85, Math.max(tube0 * 0.35 + swell, tube0 * 0.2)) * Math.sin(Math.PI * t);
  const mix = new Float32Array(n);
  each((i, o, on) => {
    mix[i] = on ? Math.min(fa[o], cap) * (1 - s) + Math.min(fb[o], cap) * s - bulge : fb[o];
  });
  // measured again: a true distance, so the glass stays round all the way
  const g = b.fine ? sdfFine(mix, w, h) : sdf((i) => mix[i] < 0, w, h);
  smooth(g, w, h, 1);
  const px = 1 / b.scale;
  const depth = new Float32Array(n);
  each((i, o, on) => {
    if (!on) {
      g[i] = fb[o];
    } else {
      const d = g[i] * px;
      const kk = b.fine ? 1 : Math.min(1, Math.max(0, (Math.abs(d) - px) / (2 * px)));
      g[i] = mix[i] + (d - mix[i]) * kk * kk * (3 - 2 * kk);
    }
    depth[i] = g[i] < 0 ? -g[i] : 0;
  });
  const deep = maxFilter(depth, w, h, r);
  const pace = Math.sin(Math.PI * t);
  const field = fb.slice();
  const thick = new Float32Array(W * h).fill(tube0 / tube);
  each((i, o, on) => {
    field[o] = g[i];
    if (swell && !on) return;
    thick[o] = 1 + (Math.min(1, Math.max(0.3, deep[i] / tube)) - 1) * pace;
  });
  return { ...b, field, tube, thick };
}

/** Where what shows of a field ends on the right, CSS px (0: nothing shows). */
export function fieldRight(a: TextField): number {
  for (let x = a.w - 1; x >= 0; x--) for (let y = 0, i = x; y < a.h; y++, i += a.w) if (a.field[i] < 0) return (x + 1) / a.scale;
  return 0;
}

/** A field as the glass's shape (still: red and green the same). */
export function fieldShape(a: TextField, key: string): GlassShape {
  const n = a.w * a.h;
  const data = new Uint8Array(n * 4);
  // a texel at once: alpha, blue, green, red from the top byte down (every browser's machine is little-endian)
  const px = new Uint32Array(data.buffer);
  const { field: f, thick } = a;
  const k = 127 / RANGE;
  for (let i = 0; i < n; i++) {
    const g = thick ? (thick[i] * 255 + 0.5) & 255 : 255;
    if (a.fine) {
      // 16 bits: the whole steps in red, the rest of one in blue (both blend evenly between texels)
      const v = Math.max(0, Math.min(65535, Math.round((128 + (f[i] * 127) / RANGE) * 256)));
      px[i] = (0xff000000 | ((v & 255) << 16) | (g << 8) | (v >> 8)) >>> 0;
    } else {
      const v = 128.5 + f[i] * k;
      px[i] = (0xff000000 | (g << 8) | (v <= 0 ? 0 : v >= 255 ? 255 : v | 0)) >>> 0;
    }
  }
  return { data, w: a.w, h: a.h, scale: a.scale, tube: a.tube, key };
}

/** The largest value within `r` cells each way (a square; outside counts as 0), w × h – two passes, each O(n). */
function maxFilter(src: Float32Array, w: number, h: number, r: number): Float32Array {
  const size = 2 * r + 1;
  const pass = (inp: Float32Array, len: number, lines: number, step: number, stride: number) => {
    const out = new Float32Array(inp.length);
    const m = len + size;
    const v = new Float32Array(m);
    const g = new Float32Array(m);
    const hh = new Float32Array(m);
    for (let l = 0; l < lines; l++) {
      const base = l * stride;
      let any = false;
      for (let i = 0, o = base; i < len; i++, o += step) if ((v[i + r] = inp[o])) any = true;
      if (!any) continue;
      // van Herk / Gil-Werman: running maxima forward and back within blocks of `size`
      for (let i = 0, c = 0; i < m; i++) {
        g[i] = c === 0 || v[i] > g[i - 1] ? v[i] : g[i - 1];
        if (++c === size) c = 0;
      }
      for (let i = m - 1, c = m % size; i >= 0; i--) {
        hh[i] = i === m - 1 || c === 0 || v[i] > hh[i + 1] ? v[i] : hh[i + 1];
        c = c === 0 ? size - 1 : c - 1;
      }
      for (let i = 0, o = base; i < len; i++, o += step) out[o] = hh[i] > g[i + size - 1] ? hh[i] : g[i + size - 1];
    }
    return out;
  };
  return pass(pass(src, w, h, 1, w), h, w, w, 1);
}

/**
 * The field `t` of the way through an odometer's turn from `a` to `b` (the same size): in the `moving`
 * columns the old digit slides out over the top as the new one slides in from below, one under the
 * other, a whole window apart (`dir` −1: down – the new one from above). The rest as it is.
 */
export function rollField(a: TextField, b: TextField, t: number, dir: 1 | -1, moving: Uint8Array): TextField {
  if (t >= 1) return b;
  const { w: W, h } = b;
  const fa = a.field;
  const fb = b.field;
  const cap = Math.min(a.cap, b.cap);
  const D = h * dir;
  const sa = Math.round(D * t);
  const sb = Math.round(-D * (1 - t));
  const field = Float32Array.from(fb);
  for (let y = 0; y < h; y++) {
    const ya = y + sa;
    const yb = y + sb;
    for (let x = 0; x < W; x++) {
      if (!moving[x]) continue;
      const va = ya >= 0 && ya < h ? Math.min(fa[ya * W + x], cap) : cap;
      const vb = yb >= 0 && yb < h ? Math.min(fb[yb * W + x], cap) : cap;
      field[y * W + x] = Math.min(va, vb);
    }
  }
  return { ...b, field, tube: Math.max(a.tube, b.tube) };
}
