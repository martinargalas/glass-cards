/**
 * Optical centring: how far a glyph's or an icon's drawing sits from the middle of its box. A "1" and many
 * mdi icons are drawn off the middle of their box, so centring the box leaves them to one side.
 * The point used is halfway between the middle of the drawing's bounds and its centre of mass.
 */
const S = 16; // drawn this many times larger than on the page: a coarser one is a quarter of a pixel off
const cache = new Map<string, [number, number]>();

function drawingCenter(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): [number, number] | undefined {
  const cv = document.createElement("canvas");
  cv.width = Math.ceil(w * S);
  cv.height = Math.ceil(h * S);
  const g = cv.getContext("2d", { willReadFrequently: true });
  if (!g || !cv.width || !cv.height) return undefined;
  draw(g);
  const d = g.getImageData(0, 0, cv.width, cv.height).data;
  let [sum, sx, sy, x0, y0, x1, y1] = [0, 0, 0, cv.width, cv.height, 0, 0];
  for (let y = 0; y < cv.height; y++)
    for (let x = 0; x < cv.width; x++) {
      const a = d[(y * cv.width + x) * 4 + 3];
      if (!a) continue;
      sum += a;
      sx += a * (x + 0.5);
      sy += a * (y + 0.5);
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x + 1);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y + 1);
    }
  if (!sum) return undefined;
  return [((x0 + x1) / 2 + sx / sum) / 2 / S, ((y0 + y1) / 2 + sy / sum) / 2 / S];
}

/** What to move a one-line text by to have it look centred. The height is that of a digit, so all sit on one line. */
export function textShift(el: HTMLElement): [number, number] {
  const text = el.textContent?.trim() ?? "";
  const c = getComputedStyle(el);
  const font = `${c.fontWeight} ${c.fontSize} ${c.fontFamily}`;
  const key = `${font}|${text}`;
  const was = cache.get(key);
  if (was) return was;
  const m = document.createElement("canvas").getContext("2d");
  if (!m || !text) return [0, 0];
  m.font = font;
  const q = m.measureText(text);
  const zero = m.measureText("0");
  const [pad, base] = [4, q.fontBoundingBoxAscent + 4];
  const at = drawingCenter(q.width + pad * 2, base + q.fontBoundingBoxDescent + pad, (g) => {
    // the size itself larger, not a scaled canvas: glyphs then sit where they are drawn
    g.font = `${c.fontWeight} ${parseFloat(c.fontSize) * S}px ${c.fontFamily}`;
    g.fillText(text, pad * S, base * S);
  });
  if (!at) return [0, 0];
  const dy = (zero.actualBoundingBoxAscent - zero.actualBoundingBoxDescent) / 2 - (q.fontBoundingBoxAscent - q.fontBoundingBoxDescent) / 2;
  const out: [number, number] = [pad + q.width / 2 - at[0], dy];
  cache.set(key, out);
  return out;
}

/** The same for an ha-icon – undefined until its picture has loaded (or when it is not a path). */
export function iconShift(el: HTMLElement): [number, number] | undefined {
  const inner = el.shadowRoot?.querySelector("ha-svg-icon");
  const d = inner?.shadowRoot?.querySelector("path")?.getAttribute("d");
  const vb = inner?.shadowRoot?.querySelector("svg")?.viewBox.baseVal;
  const size = el.offsetWidth;
  if (!d || !vb?.width || !size) return undefined;
  const key = `${size}|${vb.x},${vb.y},${vb.width}|${d}`;
  const was = cache.get(key);
  if (was) return was;
  const k = size / vb.width;
  const at = drawingCenter(size, size, (g) => {
    g.scale(k * S, k * S);
    g.translate(-vb.x, -vb.y);
    g.fill(new Path2D(d));
  });
  const out: [number, number] = at ? [size / 2 - at[0], size / 2 - at[1]] : [0, 0];
  cache.set(key, out);
  return out;
}
