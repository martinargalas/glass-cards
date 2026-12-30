// glass-house-work.js, the worker of the house editor (editor/house-editor): the heavy part, off the page's own thread: brings pictures to one size and onto one another, measures sky and distances, cuts the layers of the scene.
import * as m from "./measure.js";
const W = 2560, H = 1780, w = W >> 1, h = H >> 1, N = W * H;
const say = (t, percent) => postMessage({ say: t, percent });
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const bitmap = async (blob) => { try { return await createImageBitmap(blob); } catch { throw new Error("The browser cannot open this file. Save the photo as JPG or PNG."); } };
const blank = (a = W, b = H) => { const c = new OffscreenCanvas(a, b), x = c.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high"; return [c, x]; };
const jpg = (c, q = .95) => c.convertToBlob({ type: "image/jpeg", quality: q });
async function layer(a, b, f, type) { const [c, x] = blank(a, b), im = x.createImageData(a, b), d = im.data; for (let i = 0; i < a * b; i++) { const q = f(i); d[i * 4] = q[0]; d[i * 4 + 1] = q[1]; d[i * 4 + 2] = q[2]; d[i * 4 + 3] = 255; } x.putImageData(im, 0, 0); return type ? c.convertToBlob({ type }) : jpg(c, .93); }
async function withUrl(blob, f) { const u = URL.createObjectURL(blob); try { return await f(u); } finally { URL.revokeObjectURL(u); } }

/** the photo in the scene's own proportions; at = which part of what is over stays, 0 to 1 */
async function photo({ blob, at }) { const b = await bitmap(blob), k = Math.max(W / b.width, H / b.height), sw = W / k, sh = H / k, [c, x] = blank();
  x.drawImage(b, (b.width - sw) * at, (b.height - sh) * at, sw, sh, 0, 0, W, H); return { blob: await jpg(c), width: b.width, height: b.height, used: Math.round(sw), over: sw < b.width * .985 ? "x" : sh < b.height * .985 ? "y" : "" }; }

// ---- one picture laid over another. Tried on real pairs: strangers agree in 8 places at most, the same house in summer and in snow in 50 and more
/** edges of a picture, evened out so that day and night compare */
async function edges(blob) { const p = await withUrl(blob, (u) => m.pixels(u, w, h)), L = new Float32Array(w * h); for (let i = 0; i < w * h; i++) L[i] = Math.log(8 + p.d[i * 4] * .3 + p.d[i * 4 + 1] * .59 + p.d[i * 4 + 2] * .11);
  const s = m.blur(L, w, h, 1), g = new Float32Array(w * h), gx = new Float32Array(w * h), gy = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, a = s[i + 1] - s[i - 1], b = s[i + w] - s[i - w]; gx[i] = a * a; gy[i] = b * b; g[i] = Math.hypot(a, b); }
  const mean = m.blur(g, w, h, 20); for (let i = 0; i < w * h; i++) g[i] /= mean[i] + .008; return { g, gx: m.blur(gx, w, h, 5), gy: m.blur(gy, w, h, 5) }; }
/** turn, scale and shift taking q's second points onto its first ones */
function similarity(q) { let ax = 0, ay = 0, bx = 0, by = 0; const n = q.length; for (const [a, b, c, d] of q) { ax += a / n; ay += b / n; bx += c / n; by += d / n; } let s = 0, t = 0, v = 0;
  for (const [a, b, c, d] of q) { const X = c - bx, Y = d - by; s += X * (a - ax) + Y * (b - ay); t += X * (b - ay) - Y * (a - ax); v += X * X + Y * Y; } if (v < 1e-6) return; s /= v; t /= v; return [s, t, ax - s * bx + t * by, ay - t * bx - s * by]; }
async function align({ ref, blob }) { const b = await bitmap(blob), [c, x] = blank(), r = b.width / b.height / (W / H), sw = r > 1.03 ? b.height * W / H : b.width, sh = r < .97 ? b.width * H / W : b.height, put = () => x.drawImage(b, (b.width - sw) / 2, (b.height - sh) / 2, sw, sh, 0, 0, W, H);
  put(); const A = await edges(ref), B = await edges(await jpg(c)), R = 11, F = 16, q = [], cell = 30;
  for (let cy = R + F + 2; cy < h - R - F - cell; cy += cell) for (let cx = R + F + 2; cx < w - R - F - cell; cx += cell) { let best = 0, px, py; for (let y = cy; y < cy + cell; y += 2) for (let X = cx; X < cx + cell; X += 2) { const v = Math.min(A.gx[y * w + X], A.gy[y * w + X]); if (v > best) { best = v; px = X; py = y; } }
    if (best < 2e-5) continue; const n = (2 * R + 1) ** 2, T = new Float32Array(n); let mt = 0, k = 0; for (let y = -R; y <= R; y++) for (let X = -R; X <= R; X++) mt += T[k++] = A.g[(py + y) * w + px + X]; mt /= n; let vt = 0; for (k = 0; k < n; k++) { T[k] -= mt; vt += T[k] * T[k]; }
    const S = new Float32Array((2 * F + 1) ** 2); let top = -1, tx = 0, ty = 0;
    for (let dy = -F; dy <= F; dy++) for (let dx = -F; dx <= F; dx++) { let s = 0, ss = 0, st = 0; k = 0; for (let y = -R; y <= R; y++) { let j = (py + dy + y) * w + px + dx - R; for (let X = -R; X <= R; X++) { const v = B.g[j++]; s += v; ss += v * v; st += v * T[k++]; } } const v = st / Math.sqrt(Math.max(1e-9, vt * (ss - s * s / n))); S[(dy + F) * (2 * F + 1) + dx + F] = v; if (v > top) { top = v; tx = dx; ty = dy; } }
    if (top < .45 || Math.abs(tx) === F || Math.abs(ty) === F) continue; const at = (dx, dy) => S[(ty + dy + F) * (2 * F + 1) + tx + dx + F], sub = (l, o, g) => { const e = l - 2 * o + g; return e < -1e-6 ? clamp((l - g) / (2 * e), -.5, .5) : 0; };
    q.push([px, py, px + tx + sub(at(-1, 0), top, at(1, 0)), py + ty + sub(at(0, -1), top, at(0, 1))]); }
  let seed = 11, best = []; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, near = (M, t) => q.filter(([a, b, c, d]) => Math.hypot(M[0] * c - M[1] * d + M[2] - a, M[1] * c + M[0] * d + M[3] - b) < t);
  if (q.length > 12) for (let i = 0; i < 1500; i++) { const M = similarity([q[rnd() * q.length | 0], q[rnd() * q.length | 0]]); if (!M || Math.abs(M[0] - 1) > .04 || Math.abs(M[1]) > .03) continue; const o = near(M, 1.2); if (o.length > best.length) best = o; }
  const fits = best.length >= 22 && best.length > q.length * .1; if (!fits) return { blob: await jpg(c), fits, shift: 0, used: best.length, of: q.length };
  let M = similarity(best); for (let i = 0; i < 3; i++) M = similarity(near(M, 1)); const shift = 2 * Math.hypot(M[0] * w / 2 - M[1] * h / 2 + M[2] - w / 2, M[1] * w / 2 + M[0] * h / 2 + M[3] - h / 2);
  x.setTransform(M[0], M[1], -M[1], M[0], M[2] * 2, M[3] * 2); put(); return { blob: await jpg(c), fits, shift, used: best.length, of: q.length }; }

// ---- one season: the matte and the distances once, the layers whenever something was mended
const known = new Map();
async function look(id, blob, bare) { const hit = known.get(id); if (hit) { known.delete(id); known.set(id, hit); return hit; } let K;
  if (bare) { const B = await look(bare.id, bare.blob); say("Finding the snow on the roof and branches"); K = { D: B.D, G: B.G, A: await withUrl(blob, (u) => m.snowed(B.A, u)) }; }
  else K = await withUrl(blob, async (u) => { say("Measuring distances"); const D = await m.depth(u, say); say("Finding the sky"); const G = m.ground(D), S = await m.sky(u, D, .012, .62); say("Cutting out the branches"); return { D, G, S: m.twigs(S) }; });
  if (K.S) K.A = m.leaves(K.S); known.set(id, K); while (known.size > 2) known.delete(known.keys().next().value); return K; }
/** with the sliders of the check; the last one is kept, for the layers come after the look at it */
let last = {};
function matte(id, K, tune) { const key = id + JSON.stringify(tune ?? null); if (last.key !== key) { if (tune) say("Adjusting the cut-out"); last = { key, A: m.tuned(tune?.gaps && K.S ? m.leaves(K.S, tune.gaps) : K.A, tune) }; } return last.A; }
const metres = (K, hz, foc) => m.metres(K.D, K.G, W, H, 1.6, foc, hz);
const small = (a, f) => { const o = f === 1 ? new Uint8Array(w * h) : new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * 2 * W + x * 2, v = (a[i] + a[i + 1] + a[i + W] + a[i + W + 1]) / 4; o[y * w + x] = f === 1 ? v * 255 : v; } return o; };
/** what the check shows: the sky found and the distances, half the size */
async function measure({ id, base, bare, hz, foc, tune }) { const K = await look(id, base, bare); return { sky: small(matte(id, K, tune).a, 1), far: small(metres(K, hz, foc)), ground: K.G.share }; }
/** the base picture without its sky, half the size: what the check lays over a stormy one */
async function cut({ id, base, bare, tune }) { const K = await look(id, base, bare); say("Adjusting the cut-out"); const o = await withUrl(base, (u) => m.without(u, matte(id, K, tune))), out = new Uint8ClampedArray(w * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * 2 * W + x * 2, q = [o.fg(i), o.fg(i + 1), o.fg(i + W), o.fg(i + W + 1)]; for (let c = 0; c < 3; c++) out[(y * w + x) * 3 + c] = (q[0][c] + q[1][c] + q[2][c] + q[3][c]) / 4; } return out; }
async function layers({ id, base, bare, hz, foc, edit, wet, tune, pics }) { const K = await look(id, base, bare); let A = matte(id, K, tune); const full = (e) => m.resize(e, w, h, W, H);
  if (edit) { const e = full(edit), a = Float32Array.from(A.a), Z = Float32Array.from(A.Z), thick = Float32Array.from(A.thick), soft = Float32Array.from(A.soft), fresh = A.fresh && Float32Array.from(A.fresh);
    for (let i = 0; i < N; i++) { const v = (e[i] - 128) / 127; if (v > .01) a[i] = Math.max(a[i], Math.min(1, v)); else if (v < -.01) { const s = Math.min(1, -v); a[i] *= 1 - s; Z[i] *= 1 - s; thick[i] = Math.max(thick[i], s); soft[i] = Math.max(soft[i], s); if (fresh) fresh[i] = 0; } } A = { ...A, a, Z, thick, soft, fresh }; }
  const M = metres(K, hz, foc), B = wet ? full(wet) : null, out = {}; out["maps.png"] = await layer(W, H, (i) => [A.a[i] * 255, M[i] / (M[i] + 30) * 255, B ? B[i] * (1 - A.a[i]) : 0], "image/png");
  for (const [n, blob] of Object.entries(pics)) { say("Putting the layers together"); const o = await withUrl(blob, (u) => m.without(u, A)); out[`fg-${n}.jpg`] = await layer(W, H, o.fg); out[`sky-${n}.png`] = await layer(320, 222, (i) => o.sky.map((c) => c[i] * 255), "image/png"); }
  return out; }

const jobs = { photo, align, measure, cut, layers }; let line = Promise.resolve();
onmessage = ({ data }) => { line = line.then(async () => { try { postMessage({ n: data.n, ok: await jobs[data.job](data.with) }); } catch (e) { console.error(e); postMessage({ n: data.n, bad: e.message }); } }); };
