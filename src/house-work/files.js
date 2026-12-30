// What the measuring needs and the cards do not carry (42 MB): downloaded with the first photo from its public
// home, always the very same version – its SHA-256 is checked before it is used – and kept in the browser.
// Home Assistant is often on plain http, where a page has neither crypto.subtle nor the Cache API: hence the
// arithmetic below and IndexedDB.
const FILES = {
  runtime: { url: "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/ort-wasm-simd-threaded.wasm", sha: "4b884c203b0fa48d057be3332c65513ff85aa3c5bddd6946acc0fab7ecda001d", size: 14848852 },
  // Depth Anything V2 Small, Apache 2.0
  model: { url: "https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/4472b7362082ad9968fee890ca0f1e5aca36b93d/onnx/model_quantized.onnx", sha: "fcf51f1b230362b28690bb9d1809bf0431f29cad20534e3f589bd7285547f20d", size: 27258801 },
};
const TOTAL = Object.values(FILES).reduce((a, f) => a + f.size, 0);

function store(mode, f) {
  return new Promise((ok, no) => {
    const q = indexedDB.open("glass-house-model", 1);
    q.onupgradeneeded = () => q.result.createObjectStore("kv");
    q.onerror = () => no(q.error);
    q.onsuccess = () => {
      const t = q.result.transaction("kv", mode);
      const r = f(t.objectStore("kv"));
      t.oncomplete = () => (q.result.close(), ok(r.result));
      t.onerror = t.onabort = () => (q.result.close(), no(t.error));
    };
  });
}

export async function fetched(name, say) {
  const { url, sha, size } = FILES[name];
  const kept = await store("readonly", (o) => o.get(sha)).catch(() => undefined);
  if (kept?.length === size) return kept;
  const failed = () => new Error("The measuring model could not be downloaded. Check the internet connection and try again.");
  const before = name === "model" ? FILES.runtime.size : 0;
  const data = new Uint8Array(size);
  let n = 0;
  try {
    const r = await fetch(url, { credentials: "omit", referrerPolicy: "no-referrer" });
    if (!r.ok) throw failed();
    for (const from = r.body.getReader(); ; ) {
      const { done, value } = await from.read();
      if (done) break;
      if (n + value.length > size) throw failed();
      data.set(value, n);
      n += value.length;
      say("Downloading the measuring model", Math.round(((before + n) / TOTAL) * 100));
    }
  } catch {
    throw failed();
  }
  if (n !== size || sha256(data) !== sha) throw failed();
  await store("readwrite", (o) => o.put(data, sha)).catch(() => {});
  return data;
}

/** the first 32 bits of the fractional parts of the first 64 primes' cube roots, and of the first 8 primes' square roots */
const primes = [];
for (let i = 2; primes.length < 64; i++) if (primes.every((p) => i % p)) primes.push(i);
const frac = (x) => ((x - Math.floor(x)) * 2 ** 32) | 0;
const K = Int32Array.from(primes, (p) => frac(Math.cbrt(p)));
export function sha256(data) {
  const s = Int32Array.from(primes.slice(0, 8), (p) => frac(Math.sqrt(p)));
  const w = new Int32Array(64);
  const block = (d, at) => {
    for (let i = 0; i < 16; i++, at += 4) w[i] = (d[at] << 24) | (d[at + 1] << 16) | (d[at + 2] << 8) | d[at + 3];
    for (let i = 16; i < 64; i++) {
      const a = w[i - 15];
      const b = w[i - 2];
      w[i] = (w[i - 16] + w[i - 7] + (((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3)) + (((b >>> 17) | (b << 15)) ^ ((b >>> 19) | (b << 13)) ^ (b >>> 10))) | 0;
    }
    let [a, b, c, e4, e, f, g, h] = s;
    for (let i = 0; i < 64; i++) {
      const t1 = (h + (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
      const t2 = ((((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      h = g; g = f; f = e; e = (e4 + t1) | 0; e4 = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    [a, b, c, e4, e, f, g, h].forEach((v, i) => (s[i] = (s[i] + v) | 0));
  };
  const whole = data.length & ~63;
  for (let at = 0; at < whole; at += 64) block(data, at);
  const rest = data.length - whole;
  const end = new Uint8Array(rest < 56 ? 64 : 128);
  end.set(data.subarray(whole));
  end[rest] = 128;
  const v = new DataView(end.buffer);
  v.setUint32(end.length - 8, Math.floor(data.length / 2 ** 29));
  v.setUint32(end.length - 4, data.length << 3);
  for (let at = 0; at < end.length; at += 64) block(end, at);
  return [...s].map((x) => (x >>> 0).toString(16).padStart(8, "0")).join("");
}
