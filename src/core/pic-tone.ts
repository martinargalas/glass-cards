/**
 * How light a photo is (0–1) in the places where text lies over it – so the text and icons there
 * can go dark on a light photo and white on a dark one. Measured once per picture (32 × 32).
 */
export interface PicTone {
  /** the top 30 % (a name over the photo) */
  top: number;
  /** the bottom 30 % (a bar over the photo's foot) */
  bottom: number;
  /** the top-left and top-right corners (40 % × 40 %: values in a corner) */
  tl: number;
  tr: number;
  /** round a point (`pos`, e.g. a device's place on the photo) */
  at: number;
}

const tones = new Map<string, Promise<PicTone | undefined>>();

export function picTone(url: string, pos = "50% 50%"): Promise<PicTone | undefined> {
  const key = `${url}|${pos}`;
  let p = tones.get(key);
  if (p) return p;
  p = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const N = 32;
        const c = document.createElement("canvas");
        c.width = c.height = N;
        const g = c.getContext("2d", { willReadFrequently: true })!;
        g.drawImage(img, 0, 0, N, N);
        const d = g.getImageData(0, 0, N, N).data;
        const lum = (x: number, y: number) => {
          const i = (y * N + x) * 4;
          return (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255;
        };
        const avg = (x0: number, y0: number, x1: number, y1: number) => {
          let s = 0,
            n = 0;
          for (let y = Math.max(0, y0); y < Math.min(N, y1); y++) for (let x = Math.max(0, x0); x < Math.min(N, x1); x++) (s += lum(x, y)), n++;
          return n ? s / n : 0.5;
        };
        const [px, py] = pos.split(/\s+/).map((v) => (parseFloat(v) || 50) / 100);
        const cx = Math.round(px * N);
        const cy = Math.round((py ?? 0.5) * N);
        const k = Math.round(N * 0.3), q = Math.round(N * 0.4);
        resolve({
          top: avg(0, 0, N, k),
          bottom: avg(0, N - k, N, N),
          tl: avg(0, 0, q, q),
          tr: avg(N - q, 0, N, q),
          at: avg(cx - 8, cy - 8, cx + 8, cy + 8),
        });
      } catch {
        resolve(undefined); // another origin without CORS: the text keeps its usual colour
      }
    };
    img.onerror = () => resolve(undefined);
    img.src = url;
  });
  tones.set(key, p);
  return p;
}
