/**
 * The glass number's own digits: each a centre line (arcs and straight runs) drawn as one tube –
 * the same width all along, round at its ends – the way a glass rod would be bent into it. A design of
 * this card's (a rounded, even-weight figure), so it looks the same in every browser, with no font
 * to fetch or license.
 *
 * Units: 1000 to the em, y down, the baseline at 0; the figures stand 700 high (their tubes' outer
 * edges, 0 to −700) and are all one width (tabular: a number changing doesn't shift).
 */

/** the tube's width, in the units */
export const DIGIT_STROKE = 132;

interface Def {
  /** advance */
  w: number;
  /** stroked centre lines (SVG path data) */
  d?: string[];
  /** stroked ellipses: cx, cy, rx, ry */
  e?: [number, number, number, number][];
  /** filled circles: cx, cy, r */
  dot?: [number, number, number][];
}

/** the figures' advance; drawn 620 wide, moved in by SHIFT */
const W = 580;
const SHIFT = -20;

const DEFS: Record<string, Def> = {
  "0": { w: W, e: [[310, -350, 200, 305]] },
  "1": { w: W, d: ["M 175 -530 L 365 -655 L 365 -45"] },
  "2": { w: W, d: ["M 122 -505 C 140 -610 220 -655 312 -655 C 422 -655 502 -585 502 -482 C 502 -405 465 -350 398 -287 L 115 -45 L 512 -45"] },
  "3": {
    w: W,
    d: [
      "M 122 -560 C 152 -625 224 -655 306 -655 C 414 -655 492 -597 492 -512 C 492 -424 418 -372 302 -372 C 432 -372 508 -305 508 -207 C 508 -103 420 -45 306 -45 C 214 -45 140 -82 110 -152",
    ],
  },
  "4": { w: W, d: ["M 528 -205 L 105 -205 L 392 -655 L 392 -45"] },
  "5": {
    w: W,
    d: ["M 492 -655 L 170 -655 L 145 -388 C 192 -421 246 -436 306 -436 C 428 -436 510 -356 510 -246 C 510 -126 420 -45 302 -45 C 214 -45 144 -82 110 -152"],
  },
  "6": { w: W, d: ["M 468 -615 C 428 -644 376 -655 322 -655 C 186 -655 110 -536 110 -330 L 110 -232"], e: [[310, -232, 200, 187]] },
  "7": { w: W, d: ["M 108 -655 L 512 -655 L 246 -45"] },
  "8": {
    w: W,
    e: [
      [310, -502, 178, 153],
      [310, -200, 200, 155],
    ],
  },
  "9": { w: W, d: ["M 510 -468 L 510 -370 C 510 -164 434 -45 298 -45 C 244 -45 194 -56 152 -86"], e: [[310, -468, 200, 187]] },
  ".": { w: 250, dot: [[125, -66, 66]] },
  ",": { w: 250, dot: [[125, -66, 66]] },
  "-": { w: 540, d: ["M 140 -300 L 400 -300"] },
  "−": { w: 540, d: ["M 140 -300 L 400 -300"] },
  " ": { w: 260 },
};

const paths = new Map<string, Path2D[]>();

/** Whether every character of `text` is one of the glass digits. */
export function hasDigits(text: string) {
  return [...text].every((c) => c in DEFS);
}

/** A character's advance, CSS px, at `size` px. */
export function digitAdvance(ch: string, size: number) {
  return ((DEFS[ch]?.w ?? W) * size) / 1000;
}

/** Draws `ch` (white) at x, baseline y, `size` px – into a context already scaled to CSS px. */
export function drawDigit(g: CanvasRenderingContext2D, ch: string, x: number, y: number, size: number) {
  const def = DEFS[ch];
  if (!def) return;
  g.save();
  g.translate(x, y);
  const k = size / 1000;
  g.scale(k, k);
  if (def.w === W) g.translate(SHIFT, 0);
  g.strokeStyle = g.fillStyle = "#fff";
  g.lineWidth = DIGIT_STROKE;
  g.lineCap = "round";
  g.lineJoin = "round";
  let ps = paths.get(ch);
  if (!ps) {
    ps = (def.d ?? []).map((d) => new Path2D(d));
    for (const [cx, cy, rx, ry] of def.e ?? []) {
      const p = new Path2D();
      p.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ps.push(p);
    }
    paths.set(ch, ps);
  }
  for (const p of ps) g.stroke(p);
  for (const [cx, cy, r] of def.dot ?? []) {
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}
