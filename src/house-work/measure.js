// The sky's matte and the distances of a house photo, with nothing drawn by hand. Image arithmetic, kept as it was
// tuned on real photos in the prototype.
import * as ort from "onnxruntime-web/wasm";
import { fetched } from "./files.js";
export async function pixels(url, w, h) { const b = await createImageBitmap(await (await fetch(url)).blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" }); w ??= b.width; h ??= b.height;
  const c = new OffscreenCanvas(w, h), x = c.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high"; x.drawImage(b, 0, 0, w, h); return { w, h, d: x.getImageData(0, 0, w, h).data }; }
let session;
export async function depth(url, say, short = 518) {
  if (!session) { ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = (await fetched("runtime", say)).buffer; session = await ort.InferenceSession.create(await fetched("model", say), { executionProviders: ["wasm"] }); say("Measuring distances"); }
  const full = await pixels(url), k = short / Math.min(full.w, full.h), w = Math.round(full.w * k / 14) * 14, h = Math.round(full.h * k / 14) * 14, p = await pixels(url, w, h);
  const a = new Float32Array(3 * w * h), M = [.485, .456, .406], S = [.229, .224, .225]; for (let i = 0; i < w * h; i++) for (let c = 0; c < 3; c++) a[c * w * h + i] = (p.d[i * 4 + c] / 255 - M[c]) / S[c];
  const out = await session.run({ [session.inputNames[0]]: new ort.Tensor("float32", a, [1, 3, h, w]) }), o = out[session.outputNames[0]]; const [dh, dw] = o.dims.slice(-2);
  let mx = 0; for (const v of o.data) if (v > mx) mx = v; return { w: dw, h: dh, d: Float32Array.from(o.data, v => v / mx) };
}
export function resize(a, w, h, W, H) { const o = new Float32Array(W * H); for (let y = 0; y < H; y++) { const v = Math.min(Math.max((y + .5) * h / H - .5, 0), h - 1), y0 = v | 0, y1 = Math.min(y0 + 1, h - 1), fy = v - y0; for (let x = 0; x < W; x++) { const u = Math.min(Math.max((x + .5) * w / W - .5, 0), w - 1), x0 = u | 0, x1 = Math.min(x0 + 1, w - 1), fx = u - x0;
  o[y * W + x] = (a[y0 * w + x0] * (1 - fx) + a[y0 * w + x1] * fx) * (1 - fy) + (a[y1 * w + x0] * (1 - fx) + a[y1 * w + x1] * fx) * fy; } } return o; }
function box(a, w, h, r) { const t = new Float32Array(w * h), o = new Float32Array(w * h); 
  for (let y = 0; y < h; y++) { let s = 0, n = 0; for (let x = 0; x < Math.min(r, w); x++) { s += a[y * w + x]; n++; } for (let x = 0; x < w; x++) { if (x + r < w) { s += a[y * w + x + r]; n++; } if (x - r - 1 >= 0) { s -= a[y * w + x - r - 1]; n--; } t[y * w + x] = s / n; } }
  for (let x = 0; x < w; x++) { let s = 0, n = 0; for (let y = 0; y < Math.min(r, h); y++) { s += t[y * w + x]; n++; } for (let y = 0; y < h; y++) { if (y + r < h) { s += t[(y + r) * w + x]; n++; } if (y - r - 1 >= 0) { s -= t[(y - r - 1) * w + x]; n--; } o[y * w + x] = s / n; } } return o; }
export const blur = (a, w, h, r) => box(box(a, w, h, r), w, h, r);
const grow = (m, w, h, r) => { const b = box(m, w, h, r); return b.map(v => v > 1e-5 ? 1 : 0); }, shrink = (m, w, h, r) => { const b = box(m, w, h, r); return b.map(v => v > 1 - 1e-5 ? 1 : 0); };
/** colour of the places in m, spread to where there are none: near ones first, then wider */
function spread(p, m, w, h, radii) { const out = [0, 1, 2].map(() => new Float32Array(w * h)), T = new Float32Array(w * h);
  for (const r of radii) { const b = blur(m, w, h, r), cs = [0, 1, 2].map(c => blur(m.map((v, i) => v * p[c][i]), w, h, r)); for (let i = 0; i < w * h; i++) { const t = Math.min(1, b[i] / .05) * (1 - T[i]); if (b[i] > 1e-6) { for (let c = 0; c < 3; c++) out[c][i] += cs[c][i] / b[i] * t; T[i] += t; } } }
  for (let i = 0; i < w * h; i++) if (T[i] > 0) for (let c = 0; c < 3; c++) out[c][i] /= T[i]; return out; }
/** the ground is a plane, so the model's nearness falls evenly along it: where it reaches nothing is the horizon */
export function ground(D) { const { w, h, d } = D, pts = []; for (let y = Math.round(h * .6); y < h; y += 4) for (let x = 0; x < w; x += 4) pts.push([x / w, y / h, d[y * w + x]]);
  let best = { n: 0 }, s = 7; const R = () => (s = s * 16807 % 2147483647) / 2147483647, fit = q => { let A = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]; for (const [x, y, z] of q) { const v = [x, y, 1, z]; for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) A[i][j] += v[i] * v[j]; }
    for (let i = 0; i < 3; i++) { let p = i; for (let k = i; k < 3; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k; [A[i], A[p]] = [A[p], A[i]]; if (Math.abs(A[i][i]) < 1e-9) return; for (let k = 0; k < 3; k++) if (k !== i) { const f = A[k][i] / A[i][i]; for (let j = i; j < 4; j++) A[k][j] -= f * A[i][j]; } } return [0, 1, 2].map(i => A[i][3] / A[i][i]); };
  for (let i = 0; i < 600; i++) { const f = fit([0, 0, 0].map(() => pts[R() * pts.length | 0])); if (!f || f[1] < .3) continue; const q = pts.filter(([x, y, z]) => Math.abs(f[0] * x + f[1] * y + f[2] - z) < .015); if (q.length > best.n) best = { n: q.length, q }; }
  const f = fit(best.q); return { f, share: best.n / pts.length, horizon: x => (-f[2] - f[0] * x) / f[1] }; }
export async function sky(url, D, far = .012, floor = 1) { const full = await pixels(url), { w: W, h: H } = full, w = W >> 1, h = H >> 1, half = await pixels(url, w, h), n = w * h;
  const p = [0, 1, 2].map(c => Float32Array.from({ length: n }, (_, i) => half.d[i * 4 + c] / 255)), d = resize(D.d, D.w, D.h, w, h);
  // sky: nothing near, joined to the top edge
  const s0 = Float32Array.from(d, v => v < far ? 1 : 0), sure = new Float32Array(n), st = []; for (let x = 0; x < w; x++) if (s0[x]) { sure[x] = 1; st.push(x); } while (st.length) { const i = st.pop(), x = i % w; for (const j of [x && i - 1, x < w - 1 && i + 1, i - w, i + w]) if (j > 0 && j < n && s0[j] && !sure[j]) { sure[j] = 1; st.push(j); } }
  // and sky shut in by branches: nothing near there either, above the horizon (floor, a share of the height)
  if (floor < 1) { let low = 0; for (let i = 0; i < n; i++) if (sure[i]) low = i / w | 0; const seen = Uint8Array.from(sure);
    for (let k = 0; k < Math.min(n, floor * h * w | 0); k++) if (s0[k] && !seen[k]) { const q = [k]; seen[k] = 1; for (let j = 0; j < q.length; j++) { const i = q[j], x = i % w; for (const t of [x && i - 1, x < w - 1 && i + 1, i - w, i + w]) if (t > 0 && t < n && s0[t] && !seen[t]) { seen[t] = 1; q.push(t); } }
      if ((k / w | 0) < low * .9 || q.length > n * .001) for (const i of q) sure[i] = 1; } }
  const top = Array.from(sure).reduce((a, v, i) => v ? Math.max(a, i / w | 0) : a, 0);
  let S1 = shrink(sure, w, h, 7); const calm = blur(p[2].map((v, i) => Math.abs(v - 0)), w, h, 3); for (let i = 0; i < n; i++) if (Math.abs(p[2][i] - calm[i]) > .02) S1[i] = 0; S1 = shrink(S1, w, h, 1);
  // the plain sky is what hangs together with the top edge; a hazy wood or a hill under it is calm too, but parted from it by its own edge
  if (floor < 1) { const all = S1, q = []; S1 = new Float32Array(n); for (let i = 0; i < w * 12; i++) if (all[i] && !S1[i]) { S1[i] = 1; q.push(i); } for (let j = 0; j < q.length; j++) { const i = q[j], x = i % w; for (const t of [x && i - 1, x < w - 1 && i + 1, i - w, i + w]) if (t > 0 && t < n && all[t] && !S1[t]) { S1[t] = 1; q.push(t); } }
    // then outwards, following the sky as it grows paler towards the horizon
    for (let k = 0; k < 14; k++) { const S0 = spread(p, S1, w, h, [8, 24, 80, 300, 900]); let more = 0; for (let i = 0; i < n; i++) if (all[i] && !S1[i] && Math.hypot(p[0][i] - S0[0][i], p[1][i] - S0[1][i], p[2][i] - S0[2][i]) < .045) { S1[i] = 1; more++; } if (more < n * 5e-4) break; } }
  let S = spread(p, S1, w, h, [12, 50, 200, 600]);
  const dist = Float32Array.from({ length: n }, (_, i) => Math.hypot(p[0][i] - S[0][i], p[1][i] - S[1][i], p[2][i] - S[2][i]));
  const near = grow(sure, w, h, 9), wide = grow(sure, w, h, floor < 1 ? 150 : 60), F1 = new Float32Array(n); for (let i = 0; i < n; i++) F1[i] = !sure[i] && dist[i] > .16 ? 1 : 0;
  const F = spread(p, F1, w, h, [4, 12, 40, 160]);
  // solid: inside a thing by its depth, and calm there (a wall); leaves are busy, so sky may show through them
  let mxd = d; for (const r of [6]) { const o = new Float32Array(n); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let j = -r; j <= r; j += 3) for (let k = -r; k <= r; k += 3) v = Math.max(v, d[Math.min(h - 1, Math.max(0, y + j)) * w + Math.min(w - 1, Math.max(0, x + k))]); o[y * w + x] = v; } mxd = o; }
  const L = p[0].map((v, i) => (v * .299 + p[1][i] * .587 + p[2][i] * .114)), fineL = L.map((v, i) => v), mL = box(L, w, h, 2), busy0 = blur(fineL.map((v, i) => Math.abs(v - mL[i])), w, h, 7), meanL = blur(L, w, h, 7);
  const inside = d.map((v, i) => { const t = Math.min(1, Math.max(0, (v / Math.max(mxd[i], .004) - .45) / .25)); return v > far ? t : 0; }), busy = busy0.map((v, i) => Math.min(1, Math.max(0, (v / Math.max(meanL[i], .05) - .035) / .03)));
  // holes between leaves: where the depth itself is ragged, or far off; never in a roof's or a wall's plane
  const md = blur(d, w, h, 4), dm = blur(d, w, h, 12), rough0 = blur(d.map((v, i) => Math.abs(v - md[i])), w, h, 10), rough = rough0.map((v, i) => Math.max(d[i] < .08 ? 1 : 0, Math.min(1, Math.max(0, (v / Math.max(dm[i], .01) - .05) / .05))));
  const ragged = Float32Array.from(rough);
  // a calm patch in the middle of a crown is a wide hole: leaves and ragged depth a little farther around it count too
  if (floor < 1) { const wideB = blur(busy, w, h, 26), wideR = blur(rough, w, h, 26); for (let i = 0; i < n; i++) { busy[i] = Math.max(busy[i], Math.min(1, wideB[i] * 2.2)); rough[i] = Math.max(rough[i], Math.min(1, Math.max(0, (wideR[i] - .45) / .25))); } }
  // nothing is sky below the lowest sky of its own columns
  const col = new Int32Array(w).fill(-1); for (let i = 0; i < n; i++) if (sure[i] && dist[i] < .2) col[i % w] = i / w | 0; const lowest = col.map((_, x) => { let v = -1; for (let k = Math.max(0, x - 8); k <= Math.min(w - 1, x + 8); k++) v = Math.max(v, col[k]); return v; });
  const up = q => resize(q, w, h, W, H), SU = S.map(up), FU = F.map(up), N = up(near), WD = up(wide), DU = resize(D.d, D.w, D.h, W, H), IN = up(inside), BU = up(floor < 1 ? busy.map((v, i) => v * rough[i]) : busy), SR = up(shrink(sure, w, h, 14)), a = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) { let z = 0, q = 0, e = 0; for (let c = 0; c < 3; c++) { const g = SU[c][i] - FU[c][i], v = full.d[i * 4 + c] / 255; z += (v - FU[c][i]) * g; q += g * g; e += (v - SU[c][i]) ** 2; } let v = Math.min(1, Math.max(0, (z / Math.max(q, 1e-4) - .08) / .84));
    // away from the sky's edge only what has the sky's very colour is a hole between leaves; near things (the house) have none
    const hole = Math.min(1, Math.max(0, floor < 1 ? (.32 - Math.sqrt(e)) / .18 : 1.6 - Math.sqrt(e) / .10)) * BU[i], reach = Math.max(N[i] * (1 - IN[i] * Math.min(1, Math.max(0, (DU[i] - .05) / .03))), Math.max(N[i], WD[i]) * hole); a[i] = v * reach; if (SR[i] > .99) a[i] = 1; if (floor < 1) a[i] *= Math.min(1, Math.max(0, (.34 - Math.sqrt(e)) / .1)); if (floor < 1 && (DU[i] > .08 || (i / W | 0) > top * 1.7)) a[i] *= Math.min(1, Math.max(0, (lowest[Math.min(w - 1, (i % W) >> 1)] * 2 + 12 - (i / W | 0)) / 8)); a[i] *= Math.min(1, Math.max(0, (top * 2 + 30 - (i / W | 0)) / 40)); }
  return { W, H, a, S, w, h, full, d, busy, rough, dist, ragged, lowest, top: top * 2 }; }

/** metres, from the ground's plane: the camera at eye height, its focal length in pixels, the horizon's row */
export function metres(D, G, W, H, eye, foc, hz) { 
  // fences and beds may leave no ground to go by: then nearness itself is the measure, from the photo's lower edge at the feet of what stands there
  if (G.share < .3) { const low = []; for (let y = Math.round(D.h * .97); y < D.h; y++) for (let x = 0; x < D.w; x++) low.push(D.d[y * D.w + x]); low.sort((q, z) => q - z); const c = eye * foc / (H - hz) * low[low.length >> 1]; return tallest(resize(D.d.map(v => Math.min(400, c / Math.max(v, c / 400))), D.w, D.h, W, H), W, foc, hz); }
  const cx = .5, slope = G.f[1] / H, k = 1 / (eye * foc * slope), off = G.f[0] * cx + G.f[1] * hz / H + G.f[2]; // the model's nearness ends at nothing before the ground's plane does, so all that is far would stop at some thirty metres: below that gap it runs out to nothing instead
  const gap = Math.max(0, -off); const M = resize(D.d.map(v => Math.min(400, 1 / Math.max((off < 0 ? v + gap * Math.min(1, v / gap) : v - off) * k, 1 / 400))), D.w, D.h, W, H);
  return tallest(M, W, foc, hz); }
// wires and aerials are too thin for the model; yet nothing here stands taller than some 15 m, so what rises high over the horizon cannot be far
function tallest(M, W, foc, hz) { for (let y = 0; y < hz - 1; y++) { const most = 15 * foc / (hz - y); for (let i = y * W; i < (y + 1) * W; i++) if (M[i] > most) M[i] = most; } return M; }

const lumF = (d, i) => (d[i * 4] * .299 + d[i * 4 + 1] * .587 + d[i * 4 + 2] * .114) / 255;
const lumOf = (p, i) => p[0][i] * .299 + p[1][i] * .587 + p[2][i] * .114, step = (v, a, b) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** the darkest tone nearby, that of twigs: between a fifth and half of the sky's */
function darkest(L, SL, w, h) { let dk = L; for (const k of [1, 3, 5]) { const o = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 1; for (const j of [-k, 0, k]) for (const q of [-k, 0, k]) v = Math.min(v, dk[Math.min(h - 1, Math.max(0, y + j)) * w + Math.min(w - 1, Math.max(0, x + q))]); o[y * w + x] = v; } dk = o; }
  return blur(dk, w, h, 10).map((v, i) => Math.min(SL[i] * .55, Math.max(SL[i] * .2, v))); }
/** crowns again, twig by twig: thinner than a pixel is half see-through. How much, by where its tone lies between the plain sky's and the darkest twigs' nearby. */
export function twigs(A) { const { W, H, w, h, S, full, d, busy, rough, dist, ragged } = A, n = w * h, N = W * H;
  const half = [0, 1, 2].map(c => resize(Float32Array.from({ length: N }, (_, i) => full.d[i * 4 + c] / 255), W, H, w, h)), L = Float32Array.from({ length: n }, (_, i) => lumOf(half, i)), SL = Float32Array.from({ length: n }, (_, i) => lumOf(S, i));
  const dk = darkest(L, SL, w, h);
  // holes in a crown's heart: the sky's very colour, step by step from the open sky, over gaps no wider than a branch
  let got = Float32Array.from(resize(A.a, W, H, w, h), v => v > .6 ? 1 : 0); const like = dist.map((v, i) => (v < (d[i] < .05 ? .085 : .06) && ragged[i] > .5) || (v < .04 && busy[i] > .9) ? 1 : 0); for (let k = 0, c = -1; k < 60; k++) { const g = grow(got, w, h, 8); let m = 0; for (let i = 0; i < n; i++) { if (g[i] && like[i]) got[i] = 1; m += got[i]; } if (m === c) break; c = m; }
  const base = resize(got, w, h, W, H); for (let i = 0; i < N; i++) base[i] = Math.max(A.a[i], base[i]);
  // crowns: ragged or far, and busy, with sky in or around them
  const around = blur(grow(got, w, h, 7), w, h, 3).map((v, i) => ragged[i] > .5 || busy[i] > .9 && got[i] ? v : 0), open = blur(resize(base, W, H, w, h), w, h, 14), z = blur(Float32Array.from({ length: n }, (_, i) => busy[i] * rough[i] * Math.max(step(open[i], .06, .2), around[i])), w, h, 3);
  // and what lies in the midst of a crown belongs to it, however calm
  const mid = blur(z, w, h, 30); for (let i = 0; i < n; i++) if (d[i] < .08 || Math.abs(L[i] - SL[i]) < .07) z[i] = Math.max(z[i], step(mid[i], .3, .5));
  const Z = resize(z, w, h, W, H), DK = resize(dk, w, h, W, H), SU = resize(SL, w, h, W, H), soft = new Float32Array(N); for (let i = 0; i < N; i++) soft[i] = Math.min(1, Math.max(0, (SU[i] - .015 - (full.d[i * 4] * .299 + full.d[i * 4 + 1] * .587 + full.d[i * 4 + 2] * .114) / 255) / Math.max(.05, SU[i] - .015 - DK[i])));
  // what stays covered over a few pixels each way is a trunk, a roof's edge, a wire's holder: solid
  const fard = resize(d, w, h, W, H), core = shrink(soft.map((v, i) => v > .4 && (fard[i] > .08 || (i / W | 0) > A.top * .85) ? 1 : 0), W, H, 4), thick = box(grow(core, W, H, 4), W, H, 2), a = new Float32Array(N);
  // a near thing opens only close to where sky was seen already, or where it is the plain sky's own tone
  const near = box(grow(base.map(v => v > .3 ? 1 : 0), W, H, 3), W, H, 1);
  // colour apart from the sky's: where nothing nearby has the sky's own, no sky shows; brighter than the sky is snow or a lit wall
  const SF = S.map(c => resize(c, w, h, W, H)), E = new Float32Array(N), lit = new Float32Array(N); for (let i = 0; i < N; i++) { let e = 0; for (let c = 0; c < 3; c++) e += (full.d[i * 4 + c] / 255 - SF[c][i]) ** 2; E[i] = Math.sqrt(e); lit[i] = step(lumF(full.d, i) - SU[i], .035, .08); }
  const tone = box(E, W, H, 2), any = box(grow(E.map(v => v < .1 ? 1 : 0), W, H, 9), W, H, 3);
  // a thin bright line along an edge is the camera's sharpening, not snow
  const glow = box(grow(shrink(lit.map(v => v > .4 ? 1 : 0), W, H, 3), W, H, 4), W, H, 1);
  for (let i = 0; i < N; i++) { const t = thick[i] * step(soft[i], .12, .38), k = (1 - Math.max(soft[i], t)) * Math.max(near[i], 1 - step(fard[i], .06, .1), (1 - step(soft[i], .1, .25)) * (1 - step(tone[i], .035, .06))); a[i] = (A.a[i] * (1 - Z[i]) + k * Z[i]) * any[i] * (1 - lit[i] * glow[i]); }
  return { ...A, a, Z, thick, soft }; }
/** the sky between dense leaves. A leaf is less than half as light as the sky, so in a leafy crown lightness itself is the matte; only beside a real gap, for a sunlit leaf is not one, and never below its column's lowest sky, where walls stand behind the shrubs. */
/* gaps, -1 to 1: how readily something light counts as one, and how green a crown must be */
export function leaves(A, gaps = 0) { if (gaps <= -1) return A;  const { W, H, w, h, S, full, lowest, d } = A, n = w * h, N = W * H, SU = S.map(c => resize(c, w, h, W, H)), v = new Float32Array(N), light = new Float32Array(N), green = new Float32Array(N);
  for (let i = 0; i < N; i++) { const r = full.d[i * 4] / 255, g = full.d[i * 4 + 1] / 255, b = full.d[i * 4 + 2] / 255, R = r / Math.max(.05, SU[0][i]), G = g / Math.max(.05, SU[1][i]), B = b / Math.max(.05, SU[2][i]), lo = Math.min(R, G, B);
    v[i] = lo; light[i] = lo > .62 - .2 * gaps && Math.max(R, G, B) - lo < .3 ? 1 : 0; green[i] = b < g * .88 && g > r * (.85 - .3 * Math.max(0, gaps)) && lo < .9 ? 1 : 0; }
  // a crown: leaves all about, sky seen in the same column farther down, or a far tree over a roof (A.top counts the full picture's rows). Asked for more gaps: in the columns beside too, for a bough before a neighbour's roof – by itself that would bite into a white wall
  const beside = lowest.map((_, x) => Math.max(...lowest.subarray(Math.max(0, x - 60), x + 61)));
  const thick = blur(resize(green, W, H, w, h), w, h, 14), zone = resize(blur(Float32Array.from({ length: n }, (_, i) => step(thick[i], .1 - .07 * Math.max(0, gaps), .2 - .1 * Math.max(0, gaps)) * ((i / w | 0) < lowest[i % w] || d[i] < .08 && (i / w | 0) < A.top * .32 || gaps > 0 && (i / w | 0) < beside[i % w] ? 1 : 0)), w, h, 2), w, h, W, H);
  const gap = box(grow(light, W, H, 2), W, H, 1), a = Float32Array.from(A.a); let some = 0;
  for (let i = 0; i < N; i++) { if (zone[i] < .02) continue; const k = Math.min(1, Math.max(0, (v[i] - .4 + .15 * gaps) / .5)) * gap[i] * zone[i]; if (k > a[i]) a[i] = k; if (a[i] > .96 && zone[i] > .5) a[i] = 1; if (a[i] - A.a[i] > .01) some++; }
  if (some < N * 2e-4) return A;
  // the whole crown is cut one way, so no patch of it differs from the next; `edge`: beside a gap, where the old sky's light may cling to a leaf
  const edge = box(grow(a.map(q => q > .05 ? 1 : 0), W, H, 2), W, H, 1), leaf = resize(Float32Array.from({ length: N }, (_, i) => v[i] < .5 && a[i] < .02 ? 1 - edge[i] : 0), W, H, w, h).map(q => q > .8 ? 1 : 0);
  return { ...A, a, fresh: zone, edge, leaf }; }
/** by hand after the measuring. twigs, -1 to 1: crowns thinner or fuller; rim, 0 to 1: how much of the light edge of solid things goes to the sky, up to three pixels */
export function tuned(A, { twigs = 0, rim = 0 } = {}) { if (!twigs && !rim) return A; const { W, H } = A, N = W * H, a = Float32Array.from(A.a);
  if (twigs) for (let i = 0; i < N; i++) { const z = Math.max(A.Z[i], A.fresh ? A.fresh[i] : 0); if (z < .01) continue; const k = 1 - a[i], q = twigs > 0 ? Math.min(1, k * (1 + 1.5 * twigs)) : k ** (1 - 2 * twigs); a[i] = 1 - (k + (q - k) * z); }
  // only between what is solid and the open sky: a twig is all edge, and gaps among leaves would eat the crown
  if (rim) { const r = Math.ceil(rim * 3), solid = grow(shrink(a.map(v => v < .5 ? 1 : 0), W, H, 6), W, H, 8), sky = box(grow(shrink(a.map(v => v > .5 ? 1 : 0), W, H, 10), W, H, 10 + r), W, H, 1); for (let i = 0; i < N; i++) if (solid[i]) a[i] = Math.max(a[i], sky[i] * Math.min(1, rim * 3)); }
  return { ...A, a }; }
/** a photo without its sky, with the matte of another: its own sky's colour is read next to every branch, clouds and all */
export async function without(url, A) { const { W, H, w, h } = A, full = await pixels(url, W, H), half = await pixels(url, w, h), n = w * h, p = [0, 1, 2].map(c => Float32Array.from({ length: n }, (_, i) => half.d[i * 4 + c] / 255));
  const m = shrink(Float32Array.from(resize(A.a, W, H, w, h), v => v > .97 ? 1 : 0), w, h, 1), S = spread(p, m, w, h, [3, 9, 30, 120, 500]), U = S.map(c => resize(c, w, h, W, H)), wide = spread(p, m, w, h, [90, 300, 900]);
  // twigs take their own tone, that of the well covered places nearby, so nothing of the old sky is left on them
  let T; if (A.Z) { const zh = resize(A.Z, W, H, w, h), ah = resize(A.a, W, H, w, h), th = resize(A.thick, W, H, w, h), sl = Float32Array.from({ length: n }, (_, i) => lumOf(S, i)); T = spread(p, Float32Array.from({ length: n }, (_, i) => zh[i] > .5 && ah[i] < .45 && th[i] < .6 && lumOf(p, i) < sl[i] * .75 ? (1 - ah[i]) ** 2 : 0), w, h, [5, 14, 50, 200, 700]);
    // that hue, as dark as this photo's darkest twigs: what the cover was measured against
    const dk = darkest(Float32Array.from({ length: n }, (_, i) => lumOf(p, i)), sl, w, h); for (let i = 0; i < n; i++) { const q = dk[i] / Math.max(.02, lumOf(T, i)); for (let c = 0; c < 3; c++) T[c][i] = Math.min(1, T[c][i] * q); } T = T.map(c => resize(c, w, h, W, H)); }
  // walls and roofs, covered over a wide patch, keep the photo itself
  const dense = T && box(grow(shrink(A.a.map(v => v < .15 ? 1 : 0), W, H, 9), W, H, 9), W, H, 1);
  // beside the gaps between leaves: the colour of the leaves around, never the light of the old sky
  const leaf = A.fresh && spread(p, A.leaf, w, h, [4, 15, 50, 200]).map(c => resize(c, w, h, W, H));
  return { fg: i => [0, 1, 2].map(c => { const k = 1 - A.a[i], v = Math.max(0, full.d[i * 4 + c] - A.a[i] * U[c][i] * 255) * Math.min(1, k / .03), f = leaf ? A.fresh[i] : 0, crown = f && Math.min(v, leaf[c][i] * 344 * k) * A.edge[i] + v * (1 - A.edge[i]); if (!T) return v * (1 - f) + crown * f; const own = A.thick[i] * step(A.soft[i], .3, .6), tw = k * (T[c][i] * 255 * (1 - own) + Math.min(full.d[i * 4 + c], 255) * own); const z = A.Z[i] * (1 - dense[i]); return (v * (1 - z) + tw * z) * (1 - f) + crown * f; }), sky: wide.map(c => resize(c, w, h, 320, 222)), full }; }

/** the same garden under snow: snow has the sky's own tone, so the cut-out comes from the photo without it, and what the snow added is laid on: bright snow on twigs, and the cap on a roof up to its bright upper edge */
export async function snowed(A, url) { const { W, H, w, h } = A, n = w * h, N = W * H, full = await pixels(url, W, H), half = await pixels(url, w, h), p = [0, 1, 2].map(c => Float32Array.from({ length: n }, (_, i) => half.d[i * 4 + c] / 255));
  const plain = shrink(Float32Array.from(resize(A.a, W, H, w, h), v => v > .97 ? 1 : 0), w, h, 12), S = spread(p, plain, w, h, [12, 40, 120, 500]), SU = resize(Float32Array.from({ length: n }, (_, i) => lumOf(S, i)), w, h, W, H);
  const up = new Float32Array(N); for (let i = 0; i < N; i++) up[i] = lumF(full.d, i) - SU[i]; const calm = box(up, W, H, 1), fard = resize(A.d, w, h, W, H), a = Float32Array.from(A.a), cap = new Float32Array(N);
  // the cap: over the first thick near edge of every column, as high as something brighter than the sky is found; its height goes evenly along the edge
  const edge = new Int32Array(W).fill(-1), tall = new Float32Array(W); for (let x = 0; x < W; x++) for (let y = 60; y < H - 20; y++) { const i = y * W + x; if (A.a[i] > .25 || fard[i + 6 * W] < .06) continue; let solid = 1; for (let k = 2; k < 18; k++) if (A.a[i + k * W] > .2) { solid = 0; break; } if (!solid) continue; edge[x] = y; for (let k = 45; k > 1; k--) if (calm[i - k * W] > .045) { tall[x] = k; break; } break; }
  const mid = (x, r, f) => { const v = []; for (let k = Math.max(0, x - r); k <= Math.min(W - 1, x + r); k++) if (edge[k] >= 0 && Math.abs(edge[k] - edge[x]) < r * 1.2) v.push(f(k)); v.sort((q, z) => q - z); return v.length ? v[v.length >> 1] : 0; };
  // a column with no height of its own (a twig before it, the ridge's corner) takes its neighbours'; a short gap in the edge is bridged
  for (let x = 1; x < W; x++) if (edge[x] < 0 && edge[x - 1] >= 0) { let q = x; while (q < W && edge[q] < 0) q++; if (q < W && q - x < 50 && Math.abs(edge[q] - edge[x - 1]) < (q - x + 6) * .8) for (let k = x; k < q; k++) edge[k] = Math.round(edge[x - 1] + (edge[q] - edge[x - 1]) * (k - x + 1) / (q - x + 1)); }
  // only a long unbroken edge is a roof's; a trunk's or a bough's is short
  for (let x = 0; x < W;) { if (edge[x] < 0) { x++; continue; } let q = x + 1; while (q < W && edge[q] >= 0 && Math.abs(edge[q] - edge[q - 1]) < 9) q++; if (q - x < 110) for (let k = x; k < q; k++) { edge[k] = -1; tall[k] = 0; } x = q; }
  const some = tall.map(v => v); for (let x = 0; x < W; x++) if (edge[x] >= 0 && !(tall[x] > 3)) { const v = []; for (let k = Math.max(0, x - 45); k <= Math.min(W - 1, x + 45); k++) if (tall[k] > 3 && Math.abs(edge[k] - edge[x]) < 50) v.push(tall[k]); if (v.length > 25) some[x] = v.sort((q, z) => q - z)[v.length >> 1]; }
  for (let x = 0; x < W; x++) if (edge[x] >= 0) { const t = mid(x, 14, k => some[k]); if (t < 4) continue; for (let y = Math.max(0, edge[x] - t | 0); y < edge[x] + 3; y++) cap[y * W + x] = 1; }
  const C = box(cap, W, H, 1), Z = Float32Array.from(A.Z), thick = Float32Array.from(A.thick), soft = Float32Array.from(A.soft), by = grow(A.a.map(v => v < .7 ? 1 : 0), W, H, 6);
  for (let i = 0; i < N; i++) { const s = Math.max(C[i], by[i] * step(calm[i], .06, .12)); a[i] *= 1 - s; if (s > 0) { Z[i] *= 1 - s; thick[i] = Math.max(thick[i], s); soft[i] = Math.max(soft[i], s); } }
  return { ...A, a, S, full, Z, thick, soft, cap: C, fresh: undefined }; }
