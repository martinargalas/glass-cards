var Ki = Object.defineProperty;
var es = (e, t, a) => t in e ? Ki(e, t, { enumerable: !0, configurable: !0, writable: !0, value: a }) : e[t] = a;
var Qa = (e, t, a) => es(e, typeof t != "symbol" ? t + "" : t, a);
/*!
 * ONNX Runtime Web v1.31.1
 * Copyright (c) Microsoft Corporation. All rights reserved.
 * Licensed under the MIT License.
 */
var Ir = Object.defineProperty, ts = Object.getOwnPropertyDescriptor, rs = Object.getOwnPropertyNames, as = Object.prototype.hasOwnProperty, ns = ((e) => typeof require < "u" ? require : typeof Proxy < "u" ? new Proxy(e, { get: (t, a) => (typeof require < "u" ? require : t)[a] }) : e)(function(e) {
  if (typeof require < "u") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + e + '" is not supported');
}), ee = (e, t, a) => () => {
  if (a) throw a[0];
  try {
    return e && (t = e(e = 0)), t;
  } catch (o) {
    throw a = [o], o;
  }
}, Vt = (e, t) => {
  for (var a in t) Ir(e, a, { get: t[a], enumerable: !0 });
}, os = (e, t, a, o) => {
  if (t && typeof t == "object" || typeof t == "function") for (let n of rs(t)) !as.call(e, n) && n !== a && Ir(e, n, { get: () => t[n], enumerable: !(o = ts(t, n)) || o.enumerable });
  return e;
}, kr = (e) => os(Ir({}, "__esModule", { value: !0 }), e), ut, Ve, lr, Gt, ur, En, Tn, Sr = ee(() => {
  "use strict";
  ut = /* @__PURE__ */ new Map(), Ve = [], lr = /* @__PURE__ */ new WeakMap(), Gt = (e, t, a) => {
    if (t && typeof t.init == "function" && typeof t.createInferenceSessionHandler == "function") {
      let o = ut.get(e);
      if (o === void 0) ut.set(e, { backend: t, priority: a });
      else {
        if (o.priority > a) return;
        if (o.priority === a && o.backend !== t) throw new Error(`cannot register backend "${e}" using priority ${a}`);
      }
      if (a >= 0) {
        let n = Ve.indexOf(e);
        n !== -1 && Ve.splice(n, 1);
        for (let u = 0; u < Ve.length; u++) if (ut.get(Ve[u]).priority <= a) {
          Ve.splice(u, 0, e);
          return;
        }
        Ve.push(e);
      }
      return;
    }
    throw new TypeError("not a valid backend");
  }, ur = async (e) => {
    let t = ut.get(e);
    if (!t) return "backend not found.";
    if (t.initialized) return t.backend;
    if (t.aborted) return t.error;
    {
      let a = !!t.initPromise;
      try {
        if (!a) {
          let o = t.backend, n = lr.get(o);
          t.initPromise = n ? n.then(async () => o.init(e), async () => o.init(e)) : o.init(e), lr.set(o, t.initPromise);
        }
        return await t.initPromise, t.initialized = !0, t.backend;
      } catch (o) {
        return a || (t.error = `${o}`, t.aborted = !0), t.error;
      } finally {
        delete t.initPromise;
      }
    }
  }, En = async (e) => {
    let t = e.executionProviders || [], a = t.map((l) => typeof l == "string" ? l : l.name), o = a.length === 0 ? Ve : a, n, u = [], c = /* @__PURE__ */ new Set();
    for (let l of o) {
      let w = await ur(l);
      typeof w == "string" ? u.push({ name: l, err: w }) : (n || (n = w), n === w && c.add(l));
    }
    if (!n) throw new Error(`no available backend found. ERR: ${u.map((l) => `[${l.name}] ${l.err}`).join(", ")}`);
    for (let { name: l, err: w } of u) a.includes(l) && console.warn(`removing requested execution provider "${l}" from session options because it is not available: ${w}`);
    let s = t.filter((l) => c.has(typeof l == "string" ? l : l.name));
    return [n, new Proxy(e, { get: (l, w) => w === "executionProviders" ? s : Reflect.get(l, w) })];
  }, Tn = async () => {
    let e = [];
    for (let a of Ve) {
      if (typeof ut.get(a).backend.createLoraAdapterHandler != "function") continue;
      let o = await ur(a);
      if (typeof o != "string") return o;
      e.push({ name: a, err: o });
    }
    let t = e.length === 0 ? "" : ` ERR: ${e.map((a) => `[${a.name}] ${a.err}`).join(", ")}`;
    throw new Error(`no available backend supports LoRA adapters.${t}`);
  };
}), is = ee(() => {
  "use strict";
  Sr();
}), xn, ss = ee(() => {
  "use strict";
  xn = "1.31.1";
}), fr, Ee, On = ee(() => {
  "use strict";
  ss(), fr = "warning", Ee = { wasm: {}, webgl: {}, webgpu: {}, versions: { common: xn }, set logLevel(e) {
    if (e !== void 0) {
      if (typeof e != "string" || ["verbose", "info", "warning", "error", "fatal"].indexOf(e) === -1) throw new Error(`Unsupported logging level: ${e}`);
      fr = e;
    }
  }, get logLevel() {
    return fr;
  } }, Object.defineProperty(Ee, "logLevel", { enumerable: !0 });
}), he, ls = ee(() => {
  "use strict";
  On(), he = Ee;
}), Cr, cr, Ye, Xe, dt, pt, $r = ee(() => {
  "use strict";
  On(), Cr = (e, t) => {
    (typeof Ee.trace > "u" ? !Ee.wasm.trace : !Ee.trace) || console.timeStamp(`${e}::ORT::${t}`);
  }, cr = (e, t) => {
    let a = new Error().stack?.split(/\r\n|\r|\n/g) || [], o = !1;
    for (let n = 0; n < a.length; n++) {
      if (o && !a[n].includes("TRACE_FUNC")) {
        let u = `FUNC_${e}::${a[n].trim().split(" ")[1]}`;
        t && (u += `::${t}`), Cr("CPU", u);
        return;
      }
      a[n].includes("TRACE_FUNC") && (o = !0);
    }
  }, Ye = (e) => {
    (typeof Ee.trace > "u" ? !Ee.wasm.trace : !Ee.trace) || cr("BEGIN", e);
  }, Xe = (e) => {
    (typeof Ee.trace > "u" ? !Ee.wasm.trace : !Ee.trace) || cr("END", e);
  }, dt = (e) => {
    (typeof Ee.trace > "u" ? !Ee.wasm.trace : !Ee.trace) || console.time(`ORT::${e}`);
  }, pt = (e) => {
    (typeof Ee.trace > "u" ? !Ee.wasm.trace : !Ee.trace) || console.timeEnd(`ORT::${e}`);
  };
}), Pr, Rn = ee(() => {
  "use strict";
  Sr(), $r(), Pr = class kn {
    constructor(t, a) {
      this.backend = t, this.handler = a;
    }
    static async create(t) {
      if (Ye(), typeof t != "string" && !(t instanceof Uint8Array)) throw new TypeError("Unexpected argument[0]: must be 'path' or 'buffer'.");
      let a = await Tn(), o = await a.createLoraAdapterHandler(t);
      return Xe(), new kn(a, o);
    }
    async release() {
      return this.handler.dispose();
    }
  };
}), Cn, Ln, us = ee(() => {
  "use strict";
  Cn = (e, t) => {
    let a = typeof document < "u" ? document.createElement("canvas") : new OffscreenCanvas(1, 1);
    a.width = e.dims[3], a.height = e.dims[2];
    let o = a.getContext("2d");
    if (o != null) {
      let n, u;
      t?.tensorLayout !== void 0 && t.tensorLayout === "NHWC" ? (n = e.dims[2], u = e.dims[3]) : (n = e.dims[3], u = e.dims[2]);
      let c = t?.format !== void 0 ? t.format : "RGB", s = t?.norm, l, w;
      s === void 0 || s.mean === void 0 ? l = [255, 255, 255, 255] : typeof s.mean == "number" ? l = [s.mean, s.mean, s.mean, s.mean] : (l = [s.mean[0], s.mean[1], s.mean[2], 0], s.mean[3] !== void 0 && (l[3] = s.mean[3])), s === void 0 || s.bias === void 0 ? w = [0, 0, 0, 0] : typeof s.bias == "number" ? w = [s.bias, s.bias, s.bias, s.bias] : (w = [s.bias[0], s.bias[1], s.bias[2], 0], s.bias[3] !== void 0 && (w[3] = s.bias[3]));
      let d = u * n, p = 0, m = d, g = d * 2, A = -1;
      c === "RGBA" ? (p = 0, m = d, g = d * 2, A = d * 3) : c === "RGB" ? (p = 0, m = d, g = d * 2) : c === "RBG" && (p = 0, g = d, m = d * 2);
      for (let C = 0; C < u; C++) for (let L = 0; L < n; L++) {
        let M = (e.data[p++] - w[0]) * l[0], O = (e.data[m++] - w[1]) * l[1], E = (e.data[g++] - w[2]) * l[2], k = A === -1 ? 255 : (e.data[A++] - w[3]) * l[3];
        o.fillStyle = "rgba(" + M + "," + O + "," + E + "," + k + ")", o.fillRect(L, C, 1, 1);
      }
      if ("toDataURL" in a) return a.toDataURL();
      throw new Error("toDataURL is not supported");
    } else throw new Error("Can not access image data");
  }, Ln = (e, t) => {
    let a = typeof document < "u" ? document.createElement("canvas").getContext("2d") : new OffscreenCanvas(1, 1).getContext("2d"), o;
    if (a != null) {
      let n, u, c;
      t?.tensorLayout !== void 0 && t.tensorLayout === "NHWC" ? (n = e.dims[2], u = e.dims[1], c = e.dims[3]) : (n = e.dims[3], u = e.dims[2], c = e.dims[1]);
      let s = t !== void 0 && t.format !== void 0 ? t.format : "RGB", l = t?.norm, w, d;
      l === void 0 || l.mean === void 0 ? w = [255, 255, 255, 255] : typeof l.mean == "number" ? w = [l.mean, l.mean, l.mean, l.mean] : (w = [l.mean[0], l.mean[1], l.mean[2], 255], l.mean[3] !== void 0 && (w[3] = l.mean[3])), l === void 0 || l.bias === void 0 ? d = [0, 0, 0, 0] : typeof l.bias == "number" ? d = [l.bias, l.bias, l.bias, l.bias] : (d = [l.bias[0], l.bias[1], l.bias[2], 0], l.bias[3] !== void 0 && (d[3] = l.bias[3]));
      let p = u * n;
      if (t !== void 0 && (t.format !== void 0 && c === 4 && t.format !== "RGBA" || c === 3 && t.format !== "RGB" && t.format !== "BGR")) throw new Error("Tensor format doesn't match input tensor dims");
      let m = 4, g = 0, A = 1, C = 2, L = 3, M = 0, O = p, E = p * 2, k = -1;
      s === "RGBA" ? (M = 0, O = p, E = p * 2, k = p * 3) : s === "RGB" ? (M = 0, O = p, E = p * 2) : s === "RBG" && (M = 0, E = p, O = p * 2), o = a.createImageData(n, u);
      for (let D = 0; D < u * n; g += m, A += m, C += m, L += m, D++) o.data[g] = (e.data[M++] - d[0]) * w[0], o.data[A] = (e.data[O++] - d[1]) * w[1], o.data[C] = (e.data[E++] - d[2]) * w[2], o.data[L] = k === -1 ? 255 : (e.data[k++] - d[3]) * w[3];
    } else throw new Error("Can not access image data");
    return o;
  };
}), St, Un, _n, Fn, In, Sn, fs = ee(() => {
  "use strict";
  Br(), St = (e, t) => {
    if (e === void 0) throw new Error("Image buffer must be defined");
    if (t.height === void 0 || t.width === void 0) throw new Error("Image height and width must be defined");
    if (t.tensorLayout === "NHWC") throw new Error("NHWC Tensor layout is not supported yet");
    let { height: a, width: o } = t, n = t.norm ?? { mean: 255, bias: 0 }, u, c;
    typeof n.mean == "number" ? u = [n.mean, n.mean, n.mean, n.mean] : u = [n.mean[0], n.mean[1], n.mean[2], n.mean[3] ?? 255], typeof n.bias == "number" ? c = [n.bias, n.bias, n.bias, n.bias] : c = [n.bias[0], n.bias[1], n.bias[2], n.bias[3] ?? 0];
    let s = t.format !== void 0 ? t.format : "RGBA", l = t.tensorFormat !== void 0 && t.tensorFormat !== void 0 ? t.tensorFormat : "RGB", w = a * o, d = l === "RGBA" ? new Float32Array(w * 4) : new Float32Array(w * 3), p = 4, m = 0, g = 1, A = 2, C = 3, L = 0, M = w, O = w * 2, E = -1;
    s === "RGB" && (p = 3, m = 0, g = 1, A = 2, C = -1), l === "RGBA" ? E = w * 3 : l === "RBG" ? (L = 0, O = w, M = w * 2) : l === "BGR" && (O = 0, M = w, L = w * 2);
    for (let k = 0; k < w; k++, m += p, A += p, g += p, C += p) d[L++] = (e[m] + c[0]) / u[0], d[M++] = (e[g] + c[1]) / u[1], d[O++] = (e[A] + c[2]) / u[2], E !== -1 && C !== -1 && (d[E++] = (e[C] + c[3]) / u[3]);
    return l === "RGBA" ? new _e("float32", d, [1, 4, a, o]) : new _e("float32", d, [1, 3, a, o]);
  }, Un = async (e, t) => {
    let a = typeof HTMLImageElement < "u" && e instanceof HTMLImageElement, o = typeof ImageData < "u" && e instanceof ImageData, n = typeof ImageBitmap < "u" && e instanceof ImageBitmap, u = typeof e == "string", c, s = t ?? {}, l = () => {
      if (typeof document < "u") return document.createElement("canvas");
      if (typeof OffscreenCanvas < "u") return new OffscreenCanvas(1, 1);
      throw new Error("Canvas is not supported");
    }, w = (d) => typeof HTMLCanvasElement < "u" && d instanceof HTMLCanvasElement || d instanceof OffscreenCanvas ? d.getContext("2d") : null;
    if (a) {
      let d = l();
      d.width = e.width, d.height = e.height;
      let p = w(d);
      if (p != null) {
        let m = e.height, g = e.width;
        if (t !== void 0 && t.resizedHeight !== void 0 && t.resizedWidth !== void 0 && (m = t.resizedHeight, g = t.resizedWidth), t !== void 0) {
          if (s = t, t.tensorFormat !== void 0) throw new Error("Image input config format must be RGBA for HTMLImageElement");
          s.tensorFormat = "RGBA", s.height = m, s.width = g;
        } else s.tensorFormat = "RGBA", s.height = m, s.width = g;
        p.drawImage(e, 0, 0), c = p.getImageData(0, 0, g, m).data;
      } else throw new Error("Can not access image data");
    } else if (o) {
      let d, p;
      if (t !== void 0 && t.resizedWidth !== void 0 && t.resizedHeight !== void 0 ? (d = t.resizedHeight, p = t.resizedWidth) : (d = e.height, p = e.width), t !== void 0 && (s = t), s.format = "RGBA", s.height = d, s.width = p, t !== void 0) {
        let m = l();
        m.width = p, m.height = d;
        let g = w(m);
        if (g != null) g.putImageData(e, 0, 0), c = g.getImageData(0, 0, p, d).data;
        else throw new Error("Can not access image data");
      } else c = e.data;
    } else if (n) {
      if (t === void 0) throw new Error("Please provide image config with format for Imagebitmap");
      let d = l();
      d.width = e.width, d.height = e.height;
      let p = w(d);
      if (p != null) {
        let m = e.height, g = e.width;
        return p.drawImage(e, 0, 0, g, m), c = p.getImageData(0, 0, g, m).data, s.height = m, s.width = g, St(c, s);
      } else throw new Error("Can not access image data");
    } else {
      if (u) return new Promise((d, p) => {
        let m = l(), g = w(m);
        if (!e || !g) return p();
        let A = new Image();
        A.crossOrigin = "Anonymous", A.src = e, A.onload = () => {
          m.width = A.width, m.height = A.height, g.drawImage(A, 0, 0, m.width, m.height);
          let C = g.getImageData(0, 0, m.width, m.height);
          s.height = m.height, s.width = m.width, d(St(C.data, s));
        };
      });
      throw new Error("Input data provided is not supported - aborted tensor creation");
    }
    if (c !== void 0) return St(c, s);
    throw new Error("Input data provided is not supported - aborted tensor creation");
  }, _n = (e, t) => {
    let { width: a, height: o, download: n, dispose: u } = t, c = [1, o, a, 4];
    return new _e({ location: "texture", type: "float32", texture: e, dims: c, download: n, dispose: u });
  }, Fn = (e, t) => {
    let { dataType: a, dims: o, download: n, dispose: u } = t;
    return new _e({ location: "gpu-buffer", type: a ?? "float32", gpuBuffer: e, dims: o, download: n, dispose: u });
  }, In = (e, t) => {
    let { dataType: a, dims: o, download: n, dispose: u } = t;
    return new _e({ location: "ml-tensor", type: a ?? "float32", mlTensor: e, dims: o, download: n, dispose: u });
  }, Sn = (e, t, a) => new _e({ location: "cpu-pinned", type: e, data: t, dims: a ?? [t.length] });
}), it, Tt, hr, $n, cs = ee(() => {
  "use strict";
  it = /* @__PURE__ */ new Map([["float32", Float32Array], ["uint8", Uint8Array], ["int8", Int8Array], ["uint16", Uint16Array], ["int16", Int16Array], ["int32", Int32Array], ["bool", Uint8Array], ["float64", Float64Array], ["uint32", Uint32Array], ["int4", Uint8Array], ["uint4", Uint8Array]]), Tt = /* @__PURE__ */ new Map([[Float32Array, "float32"], [Uint8Array, "uint8"], [Int8Array, "int8"], [Uint16Array, "uint16"], [Int16Array, "int16"], [Int32Array, "int32"], [Float64Array, "float64"], [Uint32Array, "uint32"]]), hr = !1, $n = () => {
    if (!hr) {
      hr = !0;
      let e = typeof BigInt64Array < "u" && BigInt64Array.from, t = typeof BigUint64Array < "u" && BigUint64Array.from, a = globalThis.Float16Array, o = typeof a < "u" && a.from;
      e && (it.set("int64", BigInt64Array), Tt.set(BigInt64Array, "int64")), t && (it.set("uint64", BigUint64Array), Tt.set(BigUint64Array, "uint64")), o ? (it.set("float16", a), Tt.set(a, "float16")) : it.set("float16", Uint16Array);
    }
  };
}), Pn, Bn, hs = ee(() => {
  "use strict";
  Br(), Pn = (e) => {
    let t = 1;
    for (let a = 0; a < e.length; a++) {
      let o = e[a];
      if (typeof o != "number" || !Number.isSafeInteger(o)) throw new TypeError(`dims[${a}] must be an integer, got: ${o}`);
      if (o < 0) throw new RangeError(`dims[${a}] must be a non-negative integer, got: ${o}`);
      t *= o;
    }
    return t;
  }, Bn = (e, t) => {
    switch (e.location) {
      case "cpu":
        return new _e(e.type, e.data, t);
      case "cpu-pinned":
        return new _e({ location: "cpu-pinned", data: e.data, type: e.type, dims: t });
      case "texture":
        return new _e({ location: "texture", texture: e.texture, type: e.type, dims: t });
      case "gpu-buffer":
        return new _e({ location: "gpu-buffer", gpuBuffer: e.gpuBuffer, type: e.type, dims: t });
      case "ml-tensor":
        return new _e({ location: "ml-tensor", mlTensor: e.mlTensor, type: e.type, dims: t });
      default:
        throw new Error(`tensorReshape: tensor location ${e.location} is not supported`);
    }
  };
}), _e, Br = ee(() => {
  "use strict";
  us(), fs(), cs(), hs(), _e = class {
    constructor(e, t, a) {
      $n();
      let o, n;
      if (typeof e == "object" && "location" in e) switch (this.dataLocation = e.location, o = e.type, n = e.dims, e.location) {
        case "cpu-pinned": {
          let c = it.get(o);
          if (!c) throw new TypeError(`unsupported type "${o}" to create tensor from pinned buffer`);
          if (!(e.data instanceof c)) throw new TypeError(`buffer should be of type ${c.name}`);
          this.cpuData = e.data;
          break;
        }
        case "texture": {
          if (o !== "float32") throw new TypeError(`unsupported type "${o}" to create tensor from texture`);
          this.gpuTextureData = e.texture, this.downloader = e.download, this.disposer = e.dispose;
          break;
        }
        case "gpu-buffer": {
          if (o !== "float32" && o !== "float16" && o !== "int32" && o !== "int64" && o !== "uint32" && o !== "uint8" && o !== "bool" && o !== "uint4" && o !== "int4") throw new TypeError(`unsupported type "${o}" to create tensor from gpu buffer`);
          this.gpuBufferData = e.gpuBuffer, this.downloader = e.download, this.disposer = e.dispose;
          break;
        }
        case "ml-tensor": {
          if (o !== "float32" && o !== "float16" && o !== "int32" && o !== "int64" && o !== "uint32" && o !== "uint64" && o !== "int8" && o !== "uint8" && o !== "bool" && o !== "uint4" && o !== "int4") throw new TypeError(`unsupported type "${o}" to create tensor from MLTensor`);
          this.mlTensorData = e.mlTensor, this.downloader = e.download, this.disposer = e.dispose;
          break;
        }
        default:
          throw new Error(`Tensor constructor: unsupported location '${this.dataLocation}'`);
      }
      else {
        let c, s;
        if (typeof e == "string") if (o = e, s = a, e === "string") {
          if (!Array.isArray(t)) throw new TypeError("A string tensor's data must be a string array.");
          c = t;
        } else {
          let l = it.get(e);
          if (l === void 0) throw new TypeError(`Unsupported tensor type: ${e}.`);
          if (Array.isArray(t)) {
            if (e === "float16" && l === Uint16Array || e === "uint4" || e === "int4") throw new TypeError(`Creating a ${e} tensor from number array is not supported. Please use ${l.name} as data.`);
            e === "uint64" || e === "int64" ? c = l.from(t, BigInt) : c = l.from(t);
          } else if (t instanceof l) c = t;
          else if (t instanceof Uint8ClampedArray) if (e === "uint8") c = Uint8Array.from(t);
          else throw new TypeError("A Uint8ClampedArray tensor's data must be type of uint8");
          else if (e === "float16" && t instanceof Uint16Array && l !== Uint16Array) c = new globalThis.Float16Array(t.buffer, t.byteOffset, t.length);
          else throw new TypeError(`A ${o} tensor's data must be type of ${l}`);
        }
        else if (s = t, Array.isArray(e)) {
          if (e.length === 0) throw new TypeError("Tensor type cannot be inferred from an empty array.");
          let l = typeof e[0];
          if (l === "string") o = "string", c = e;
          else if (l === "boolean") o = "bool", c = Uint8Array.from(e);
          else throw new TypeError(`Invalid element type of data array: ${l}.`);
        } else if (e instanceof Uint8ClampedArray) o = "uint8", c = Uint8Array.from(e);
        else {
          let l = Tt.get(e.constructor);
          if (l === void 0) throw new TypeError(`Unsupported type for tensor data: ${e.constructor}.`);
          o = l, c = e;
        }
        if (s === void 0) s = [c.length];
        else if (!Array.isArray(s)) throw new TypeError("A tensor's dims must be a number array");
        n = s, this.cpuData = c, this.dataLocation = "cpu";
      }
      let u = Pn(n);
      if (this.cpuData && u !== this.cpuData.length && !((o === "uint4" || o === "int4") && Math.ceil(u / 2) === this.cpuData.length)) throw new Error(`Tensor's size(${u}) does not match data length(${this.cpuData.length}).`);
      this.type = o, this.dims = n, this.size = u;
    }
    static async fromImage(e, t) {
      return Un(e, t);
    }
    static fromTexture(e, t) {
      return _n(e, t);
    }
    static fromGpuBuffer(e, t) {
      return Fn(e, t);
    }
    static fromMLTensor(e, t) {
      return In(e, t);
    }
    static fromPinnedBuffer(e, t, a) {
      return Sn(e, t, a);
    }
    toDataURL(e) {
      return Cn(this, e);
    }
    toImageData(e) {
      return Ln(this, e);
    }
    get data() {
      if (this.ensureValid(), !this.cpuData) throw new Error("The data is not on CPU. Use `getData()` to download GPU data to CPU, or use `texture` or `gpuBuffer` property to access the GPU data directly.");
      return this.cpuData;
    }
    get location() {
      return this.dataLocation;
    }
    get texture() {
      if (this.ensureValid(), !this.gpuTextureData) throw new Error("The data is not stored as a WebGL texture.");
      return this.gpuTextureData;
    }
    get gpuBuffer() {
      if (this.ensureValid(), !this.gpuBufferData) throw new Error("The data is not stored as a WebGPU buffer.");
      return this.gpuBufferData;
    }
    get mlTensor() {
      if (this.ensureValid(), !this.mlTensorData) throw new Error("The data is not stored as a WebNN MLTensor.");
      return this.mlTensorData;
    }
    async getData(e) {
      switch (this.ensureValid(), this.dataLocation) {
        case "cpu":
        case "cpu-pinned":
          return this.data;
        case "texture":
        case "gpu-buffer":
        case "ml-tensor": {
          if (!this.downloader) throw new Error("The current tensor is not created with a specified data downloader.");
          if (this.isDownloading) throw new Error("The current tensor is being downloaded.");
          try {
            this.isDownloading = !0;
            let t = await this.downloader();
            return this.downloader = void 0, this.dataLocation = "cpu", this.cpuData = t, e && this.disposer && (this.disposer(), this.disposer = void 0), t;
          } finally {
            this.isDownloading = !1;
          }
        }
        default:
          throw new Error(`cannot get data from location: ${this.dataLocation}`);
      }
    }
    dispose() {
      if (this.isDownloading) throw new Error("The current tensor is being downloaded.");
      this.disposer && (this.disposer(), this.disposer = void 0), this.cpuData = void 0, this.gpuTextureData = void 0, this.gpuBufferData = void 0, this.mlTensorData = void 0, this.downloader = void 0, this.isDownloading = void 0, this.dataLocation = "none";
    }
    ensureValid() {
      if (this.dataLocation === "none") throw new Error("The tensor is disposed.");
    }
    reshape(e) {
      if (this.ensureValid(), this.downloader || this.disposer) throw new Error("Cannot reshape a tensor that owns GPU resource.");
      return Bn(this, e);
    }
  };
}), Be, Nn = ee(() => {
  "use strict";
  Br(), Be = _e;
}), Dn, ds = ee(() => {
  "use strict";
  Sr(), Rn(), Nn(), $r(), Dn = class Gn {
    constructor(t, a) {
      this.handler = t, this.backend = a;
    }
    async run(t, a, o) {
      Ye(), dt("InferenceSession.run");
      let n = {}, u = {};
      if (typeof t != "object" || t === null || t instanceof Be || Array.isArray(t)) throw new TypeError("'feeds' must be an object that use input names as keys and OnnxValue as corresponding values.");
      let c = !0;
      if (typeof a == "object") {
        if (a === null) throw new TypeError("Unexpected argument[1]: cannot be null.");
        if (a instanceof Be) throw new TypeError("'fetches' cannot be a Tensor");
        if (Array.isArray(a)) {
          if (a.length === 0) throw new TypeError("'fetches' cannot be an empty array.");
          c = !1;
          for (let d of a) {
            if (typeof d != "string") throw new TypeError("'fetches' must be a string array or an object.");
            if (this.outputNames.indexOf(d) === -1) throw new RangeError(`'fetches' contains invalid output name: ${d}.`);
            n[d] = null;
          }
          if (typeof o == "object" && o !== null) u = o;
          else if (typeof o < "u") throw new TypeError("'options' must be an object.");
        } else {
          let d = !1, p = Object.getOwnPropertyNames(a);
          for (let m of this.outputNames) if (p.indexOf(m) !== -1) {
            let g = a[m];
            (g === null || g instanceof Be) && (d = !0, c = !1, n[m] = g);
          }
          if (d) {
            if (typeof o == "object" && o !== null) u = o;
            else if (typeof o < "u") throw new TypeError("'options' must be an object.");
          } else u = a;
        }
      } else if (typeof a < "u") throw new TypeError("Unexpected argument[1]: must be 'fetches' or 'options'.");
      for (let d of this.inputNames) if (typeof t[d] > "u") throw new Error(`input '${d}' is missing in 'feeds'.`);
      if (c) for (let d of this.outputNames) n[d] = null;
      let s;
      if (u.activeLoraAdapters !== void 0) {
        if (!Array.isArray(u.activeLoraAdapters)) throw new TypeError("'activeLoraAdapters' must be an array.");
        s = u.activeLoraAdapters.map((d) => {
          if (!(d instanceof Pr)) throw new TypeError("'activeLoraAdapters' must be an array of LoraAdapter objects.");
          if (d.backend !== this.backend) throw new Error("LoRA adapter was created by a different backend than the session.");
          return d.handler;
        });
      }
      let l = await this.handler.run(t, n, u, s), w = {};
      for (let d in l) if (Object.hasOwnProperty.call(l, d)) {
        let p = l[d];
        p instanceof Be ? w[d] = p : w[d] = new Be(p.type, p.data, p.dims);
      }
      return pt("InferenceSession.run"), Xe(), w;
    }
    async release() {
      return this.handler.dispose();
    }
    static async create(t, a, o, n) {
      Ye(), dt("InferenceSession.create");
      let u, c = {};
      if (typeof t == "string") {
        if (u = t, typeof a == "object" && a !== null) c = a;
        else if (typeof a < "u") throw new TypeError("'options' must be an object.");
      } else if (t instanceof Uint8Array) {
        if (u = t, typeof a == "object" && a !== null) c = a;
        else if (typeof a < "u") throw new TypeError("'options' must be an object.");
      } else if (t instanceof ArrayBuffer || typeof SharedArrayBuffer < "u" && t instanceof SharedArrayBuffer) {
        let d = t, p = 0, m = t.byteLength;
        if (typeof a == "object" && a !== null) c = a;
        else if (typeof a == "number") {
          if (p = a, !Number.isSafeInteger(p)) throw new RangeError("'byteOffset' must be an integer.");
          if (p < 0 || p >= d.byteLength) throw new RangeError(`'byteOffset' is out of range [0, ${d.byteLength}).`);
          if (m = t.byteLength - p, typeof o == "number") {
            if (m = o, !Number.isSafeInteger(m)) throw new RangeError("'byteLength' must be an integer.");
            if (m <= 0 || p + m > d.byteLength) throw new RangeError(`'byteLength' is out of range (0, ${d.byteLength - p}].`);
            if (typeof n == "object" && n !== null) c = n;
            else if (typeof n < "u") throw new TypeError("'options' must be an object.");
          } else if (typeof o < "u") throw new TypeError("'byteLength' must be a number.");
        } else if (typeof a < "u") throw new TypeError("'options' must be an object.");
        u = new Uint8Array(d, p, m);
      } else throw new TypeError("Unexpected argument[0]: must be 'path' or 'buffer'.");
      let [s, l] = await En(c), w = await s.createInferenceSessionHandler(u, l);
      return pt("InferenceSession.create"), Xe(), new Gn(w, s);
    }
    startProfiling() {
      this.handler.startProfiling();
    }
    endProfiling() {
      this.handler.endProfiling();
    }
    get inputNames() {
      return this.handler.inputNames;
    }
    get outputNames() {
      return this.handler.outputNames;
    }
    get inputMetadata() {
      return this.handler.inputMetadata;
    }
    get outputMetadata() {
      return this.handler.outputMetadata;
    }
  };
}), Nr, ps = ee(() => {
  "use strict";
  ds(), Nr = Dn;
}), jn, ms = ee(() => {
  "use strict";
  Rn(), jn = Pr;
}), ws = ee(() => {
  "use strict";
}), ys = ee(() => {
  "use strict";
}), gs = ee(() => {
  "use strict";
}), bs = ee(() => {
  "use strict";
}), vs = {};
Vt(vs, { InferenceSession: () => Nr, LoraAdapter: () => jn, TRACE: () => Cr, TRACE_EVENT_BEGIN: () => dt, TRACE_EVENT_END: () => pt, TRACE_FUNC_BEGIN: () => Ye, TRACE_FUNC_END: () => Xe, Tensor: () => Be, env: () => he, registerBackend: () => Gt });
var Qe = ee(() => {
  "use strict";
  is(), ls(), ps(), ms(), Nn(), ws(), ys(), $r(), gs(), bs();
}), Dr = ee(() => {
  "use strict";
}), Wn = {};
Vt(Wn, { default: () => Vn });
var dr, pr, Vn, As = ee(() => {
  "use strict";
  no(), mt(), Gr(), dr = "ort-wasm-proxy-worker", pr = globalThis.self?.name === dr, pr && (self.onmessage = (e) => {
    let { type: t, in: a } = e.data;
    try {
      switch (t) {
        case "init-wasm":
          jr(a.wasm).then(() => {
            qr(a).then(() => {
              postMessage({ type: t });
            }, (o) => {
              postMessage({ type: t, err: o });
            });
          }, (o) => {
            postMessage({ type: t, err: o });
          });
          break;
        case "init-ep": {
          let { epName: o, env: n } = a;
          Zr(n, o).then(() => {
            postMessage({ type: t });
          }, (u) => {
            postMessage({ type: t, err: u });
          });
          break;
        }
        case "copy-from": {
          let { buffer: o } = a, n = Wt(o);
          postMessage({ type: t, out: n });
          break;
        }
        case "create": {
          let { model: o, options: n } = a;
          Yr(o, n).then((u) => {
            postMessage({ type: t, out: u });
          }, (u) => {
            postMessage({ type: t, err: u });
          });
          break;
        }
        case "release":
          Xr(a), postMessage({ type: t });
          break;
        case "run": {
          let { sessionId: o, inputIndices: n, inputs: u, outputIndices: c, options: s } = a;
          Qr(o, n, u, c, new Array(c.length).fill(null), s).then((l) => {
            l.some((w) => w[3] !== "cpu") ? postMessage({ type: t, err: "Proxy does not support non-cpu tensor location." }) : postMessage({ type: t, out: l }, Kr([...u, ...l]));
          }, (l) => {
            postMessage({ type: t, err: l });
          });
          break;
        }
        case "end-profiling":
          Jr(a), postMessage({ type: t });
          break;
        default:
      }
    } catch (o) {
      postMessage({ type: t, err: o });
    }
  }), Vn = pr ? null : (e) => new Worker(e ?? Ue, { type: "module", name: dr });
}), zn = {};
Vt(zn, { default: () => Hn });
async function Ja(e = {}) {
  var t = e, a = !!globalThis.window, o = !!globalThis.WorkerGlobalScope, n = o && self.name?.startsWith("em-pthread");
  t.mountExternalData = (r, i) => {
    r.startsWith("./") && (r = r.substring(2)), (t.$b || (t.$b = /* @__PURE__ */ new Map())).set(r, i);
  }, t.unmountExternalData = () => {
    delete t.$b, delete t.uc, delete t.tc, delete t.vc;
  }, globalThis.SharedArrayBuffer ?? new WebAssembly.Memory({ initial: 0, maximum: 0, shared: !0 }).buffer.constructor;
  var u, c, s = (r, i) => {
    throw i;
  }, l = import.meta.url, w = "";
  if (a || o) {
    try {
      w = new URL(".", l).href;
    } catch {
    }
    o && (c = (r) => {
      var i = new XMLHttpRequest();
      return i.open("GET", r, !1), i.responseType = "arraybuffer", i.send(null), new Uint8Array(i.response);
    }), u = async (r) => {
      if (D(r)) return new Promise((h, f) => {
        var y = new XMLHttpRequest();
        y.open("GET", r, !0), y.responseType = "arraybuffer", y.onload = () => {
          y.status == 200 || y.status == 0 && y.response ? h(y.response) : f(y.status);
        }, y.onerror = f, y.send(null);
      });
      var i = await fetch(r, { credentials: "same-origin" });
      if (i.ok) return i.arrayBuffer();
      throw Error(i.status + " : " + i.url);
    };
  }
  var d, p, m, g, A, C, L = console.log.bind(console), M = console.error.bind(console), O = L, E = M, k = !1, D = (r) => r.startsWith("file://");
  function b() {
    Fe.buffer != F.buffer && de();
  }
  if (n) {
    let r = function(i) {
      try {
        var h = i.data, f = h.Yb;
        if (f === "load") {
          let y = [];
          self.onmessage = (v) => y.push(v), C = () => {
            postMessage({ Yb: "loaded" });
            for (let v of y) r(v);
            self.onmessage = r;
          };
          for (let v of h.ic) t[v] && !t[v].proxy || (t[v] = (...U) => {
            postMessage({ Yb: "callHandler", hc: v, args: U });
          }, v == "print" && (O = t[v]), v == "printErr" && (E = t[v]));
          Fe = h.nc, de(), p = h.oc, V(), It();
        } else if (f === "run") {
          (function(y) {
            var v = (b(), T)[y + 52 >>> 2 >>> 0];
            y = (b(), T)[y + 56 >>> 2 >>> 0], za(v, v - y), q(v);
          })(h.Xb), ar(h.Xb, 0, 0, 1, 0, 0), ae(), Qt(h.Xb), I ||= !0;
          try {
            Ro(h.lc, h.bc);
          } catch (y) {
            if (y != "unwind") throw y;
          }
        } else h.target !== "setimmediate" && (f === "checkMailbox" ? I && Lt() : f && (E(`worker: received unknown command ${f}`), E(h)));
      } catch (y) {
        throw Da(), y;
      }
    };
    var I = !1;
    self.onunhandledrejection = (i) => {
      throw i.reason || i;
    }, self.onmessage = r;
  }
  var F, j, le, S, T, $, _, W, te, G = !1;
  function de() {
    var r = Fe.buffer;
    t.HEAP8 = F = new Int8Array(r), le = new Int16Array(r), t.HEAPU8 = j = new Uint8Array(r), t.HEAP32 = S = new Int32Array(r), t.HEAPU32 = T = new Uint32Array(r), $ = new Float32Array(r), _ = new Float64Array(r), W = new BigInt64Array(r), new BigUint64Array(r);
  }
  function Re() {
    G = !0, n ? C() : He.Wa();
  }
  function ie(r) {
    throw E(r = "Aborted(" + r + ")"), k = !0, r = new WebAssembly.RuntimeError(r + ". Build with -sASSERTIONS for more info."), A?.(r), r;
  }
  function ke() {
    return { a: { V: fi, f: ko, v: Co, e: Lo, k: Uo, g: _o, L: Fo, b: Io, G: So, ua: sa, j: $o, N: fa, La: ca, qa: ha, sa: da, Ma: pa, Ja: ma, Ca: wa, Ia: ya, $: ga, ra: ba, oa: va, Ka: Aa, pa: Ma, Ra: Po, Fa: Bo, ma: Do, va: Go, ja: jo, X: Wo, Ea: Qt, Oa: Vo, za: zo, Aa: Ho, Ba: qo, xa: Oa, ya: Ra, ka, Ta: Yo, Qa: Qo, M: Jo, Y: Ko, Pa: Xo, F: ei, Na: ti, na: ri, u: Zo, H: ai, T: _t, la: oi, da: ni, Va: ii, Ga: Ua, Ha: _a, ta: be, I: Fa, wa: Ia, _: Sa, Da: $a, Z: Pa, aa: Zi, O: Wi, ba: qi, P: ji, w: Ui, d: pi, m: hi, n: ci, q: xi, ca: Ni, E: Bi, o: gi, Q: Di, C: Vi, J: Pi, ea: $i, W: wi, z: Oi, ga: Fi, R: Si, ha: _i, y: Ci, D: Gi, c: di, r: yi, i: mi, Ua: Yi, l: vi, p: Ai, s: bi, t: Mi, x: Ri, S: Li, A: zi, K: ki, B: Hi, ia: Ti, U: Ei, fa: Ii, h: li, a: Fe, Sa: ue } };
  }
  async function V() {
    function r(f, y) {
      return He = f.exports, He = (function() {
        var v = He, U = (H) => () => H() >>> 0, N = (H) => (re) => H(re) >>> 0;
        return (v = Object.assign({}, v)).Bb = U(v.Bb), v.Db = N(v.Db), v.Rb = N(v.Rb), v.Sb = U(v.Sb), v.Wb = N(v.Wb), v;
      })(), P.push(He.Eb), f = He, t._OrtInit = f.Xa, t._OrtGetLastError = f.Ya, t._OrtCreateSessionOptions = f.Za, t._OrtAppendExecutionProvider = f._a, t._OrtGetEpDevices = f.$a, t._OrtEpDevice_EpName = f.ab, t._OrtAppendExecutionProviderV2 = f.bb, t._OrtAddFreeDimensionOverride = f.cb, t._OrtAddSessionConfigEntry = f.db, t._OrtReleaseSessionOptions = f.eb, t._OrtCreateSession = f.fb, t._OrtReleaseSession = f.gb, t._OrtGetInputOutputCount = f.hb, t._OrtGetInputOutputMetadata = f.ib, t._OrtFree = f.jb, t._OrtCreateTensor = f.kb, t._OrtGetTensorData = f.lb, t._OrtReleaseTensor = f.mb, t._OrtCreateLoraAdapter = f.nb, t._OrtReleaseLoraAdapter = f.ob, t._OrtCreateRunOptions = f.pb, t._OrtAddRunConfigEntry = f.qb, t._OrtRunOptionsAddActiveLoraAdapter = f.rb, t._OrtReleaseRunOptions = f.sb, t._OrtCreateBinding = f.tb, t._OrtBindInput = f.ub, t._OrtBindOutput = f.vb, t._OrtClearBoundOutputs = f.wb, t._OrtReleaseBinding = f.xb, t._OrtRunWithBinding = f.yb, t._OrtRun = f.zb, t._OrtEndProfiling = f.Ab, Ft = f.Bb, Ba = t._free = f.Cb, Na = t._malloc = f.Db, ar = f.Gb, Da = f.Hb, Ga = f.Ib, ja = f.Jb, nr = f.Kb, Wa = f.Lb, Va = f.Mb, X = f.Nb, gt = f.Ob, za = f.Pb, q = f.Qb, or = f.Rb, Y = f.Sb, Ha = f.Tb, ir = f.Ub, qa = f.Vb, Za = f.Wb, Ya = f.Fb, p = y, He;
    }
    var i, h = ke();
    return t.instantiateWasm ? new Promise((f) => {
      t.instantiateWasm(h, (y, v) => {
        f(r(y, v));
      });
    }) : n ? r(new WebAssembly.Instance(p, ke()), p) : (te ??= t.locateFile ? t.locateFile ? t.locateFile("ort-wasm-simd-threaded.wasm", w) : w + "ort-wasm-simd-threaded.wasm" : new URL("ort-wasm-simd-threaded.wasm", self.location.href).href, i = await (async function(f) {
      var y = te;
      if (!d && !D(y)) try {
        var v = fetch(y, { credentials: "same-origin" });
        return await WebAssembly.instantiateStreaming(v, f);
      } catch (U) {
        E(`wasm streaming compile failed: ${U}`), E("falling back to ArrayBuffer instantiation");
      }
      return (async function(U, N) {
        try {
          var H = await (async function(re) {
            if (!d) try {
              var xe = await u(re);
              return new Uint8Array(xe);
            } catch {
            }
            if (re == te && d) re = new Uint8Array(d);
            else {
              if (!c) throw "both async and sync fetching of the wasm failed";
              re = c(re);
            }
            return re;
          })(U);
          return await WebAssembly.instantiate(H, N);
        } catch (re) {
          E(`failed to asynchronously prepare wasm: ${re}`), ie(re);
        }
      })(y, f);
    })(h), r(i.instance, i.module));
  }
  class Z {
    constructor(i) {
      Qa(this, "name", "ExitStatus");
      this.message = `Program terminated with exit(${i})`, this.status = i;
    }
  }
  var R = (r) => {
    r.terminate(), r.onmessage = () => {
    };
  }, z = [], pe = 0, Me = null, me = (r) => {
    x.length == 0 && (Te(), Se(x[0]));
    var i = x.pop();
    if (!i) return 6;
    B.push(i), K[r.Xb] = i, i.Xb = r.Xb;
    var h = { Yb: "run", lc: r.kc, bc: r.bc, Xb: r.Xb };
    return i.postMessage(h, r.fc), 0;
  }, ge = 0, J = (r, i, ...h) => {
    var f, y = 16 * h.length, v = Y(), U = or(y), N = U >>> 3;
    for (f of h) typeof f == "bigint" ? ((b(), W)[N++ >>> 0] = 1n, (b(), W)[N++ >>> 0] = f) : ((b(), W)[N++ >>> 0] = 0n, (b(), _)[N++ >>> 0] = f);
    return r = Ga(r, 0, y, U, i), q(v), r;
  };
  function ue(r) {
    if (n) return J(0, 1, r);
    if (m = r, !(0 < ge)) {
      for (var i of B) R(i);
      for (i of x) R(i);
      x = [], B = [], K = {}, k = !0;
    }
    s(0, new Z(r));
  }
  function ce(r) {
    if (n) return J(1, 0, r);
    be(r);
  }
  var be = (r) => {
    if (m = r, n) throw ce(r), "unwind";
    ue(r);
  }, x = [], B = [], P = [], K = {}, ve = (r) => {
    var i = r.Xb;
    delete K[i], x.push(r), B.splice(B.indexOf(r), 1), r.Xb = 0, ja(i);
  };
  function ae() {
    P.forEach((r) => r());
  }
  var Se = (r) => new Promise((i) => {
    r.onmessage = (y) => {
      var v = y.data;
      if (y = v.Yb, v.ac && v.ac != Ft()) {
        var U = K[v.ac];
        U ? U.postMessage(v, v.fc) : E(`Internal error! Worker sent a message "${y}" to target pthread ${v.ac}, but that thread no longer exists!`);
      } else y === "checkMailbox" ? Lt() : y === "spawnThread" ? me(v) : y === "cleanupThread" ? Xt(() => {
        ve(K[v.mc]);
      }) : y === "loaded" ? (r.loaded = !0, i(r)) : v.target === "setimmediate" ? r.postMessage(v) : y === "uncaughtException" ? r.onerror(v.error) : y === "callHandler" ? t[v.hc](...v.args) : y && E(`worker sent an unknown command ${y}`);
    }, r.onerror = (y) => {
      throw E(`worker sent an error! ${y.filename}:${y.lineno}: ${y.message}`), y;
    };
    var h, f = [];
    for (h of []) t.propertyIsEnumerable(h) && f.push(h);
    r.postMessage({ Yb: "load", ic: f, nc: Fe, oc: p });
  });
  function Te() {
    var r = new Worker((() => {
      let i = URL;
      return import.meta.url > "file:" && import.meta.url < "file;" ? new i("ort.wasm.bundle.min.mjs", import.meta.url) : new URL(import.meta.url);
    })(), { type: "module", workerData: "em-pthread", name: "em-pthread" });
    x.push(r);
  }
  var Fe, wt = [], Q = (r) => {
    var i = wt[r];
    return i || (wt[r] = i = Ya.get(r)), i;
  }, Ro = (r, i) => {
    ge = 0, r = Q(r)(i), 0 < ge ? m = r : nr(r);
  }, kt = [], Ct = 0;
  function ko(r) {
    var i = new qt(r >>>= 0);
    return (b(), F)[i.Zb + 12 >>> 0] == 0 && (na(i, !0), Ct--), oa(i, !1), kt.push(i), Za(r);
  }
  var lt = 0, Co = () => {
    X(0, 0);
    var r = kt.pop();
    Ha(r.cc), lt = 0;
  };
  function na(r, i) {
    i = i ? 1 : 0, (b(), F)[r.Zb + 12 >>> 0] = i;
  }
  function oa(r, i) {
    i = i ? 1 : 0, (b(), F)[r.Zb + 13 >>> 0] = i;
  }
  class qt {
    constructor(i) {
      this.cc = i, this.Zb = i - 24;
    }
  }
  var Zt = (r) => {
    var i = lt;
    if (!i) return gt(0), 0;
    var h = new qt(i);
    (b(), T)[h.Zb + 16 >>> 2 >>> 0] = i;
    var f = (b(), T)[h.Zb + 4 >>> 2 >>> 0];
    if (!f) return gt(0), i;
    for (var y of r) {
      if (y === 0 || y === f) break;
      if (qa(y, f, h.Zb + 16)) return gt(y), i;
    }
    return gt(f), i;
  };
  function Lo() {
    return Zt([]);
  }
  function Uo(r) {
    return Zt([r >>> 0]);
  }
  function _o(r, i, h, f) {
    return Zt([r >>> 0, i >>> 0, h >>> 0, f >>> 0]);
  }
  var Fo = () => {
    var r = kt.pop();
    r || ie("no exception to throw");
    var i = r.cc;
    throw (b(), F)[r.Zb + 13 >>> 0] == 0 && (kt.push(r), oa(r, !0), na(r, !1), Ct++), ir(i), lt = i;
  };
  function Io(r, i, h) {
    var f = new qt(r >>>= 0);
    throw i >>>= 0, h >>>= 0, (b(), T)[f.Zb + 16 >>> 2 >>> 0] = 0, (b(), T)[f.Zb + 4 >>> 2 >>> 0] = i, (b(), T)[f.Zb + 8 >>> 2 >>> 0] = h, ir(r), Ct++, lt = r;
  }
  var So = () => Ct;
  function ia(r, i, h, f) {
    return n ? J(2, 1, r, i, h, f) : sa(r, i, h, f);
  }
  function sa(r, i, h, f) {
    if (r >>>= 0, i >>>= 0, h >>>= 0, f >>>= 0, !globalThis.SharedArrayBuffer) return 6;
    var y = [];
    return n && y.length === 0 ? ia(r, i, h, f) : (r = { kc: h, Xb: r, bc: f, fc: y }, n ? (r.Yb = "spawnThread", postMessage(r, y), 0) : me(r));
  }
  function $o(r) {
    throw lt ||= r >>> 0, lt;
  }
  var la = globalThis.TextDecoder && new TextDecoder(), ua = (r, i = 0, h, f) => {
    var y = i >>>= 0;
    if (h = y + h, f) f = h;
    else {
      for (; r[y] && !(y >= h); ) ++y;
      f = y;
    }
    if (16 < f - i && r.buffer && la) return la.decode(r.buffer instanceof ArrayBuffer ? r.subarray(i, f) : r.slice(i, f));
    for (y = ""; i < f; ) if (128 & (h = r[i++])) {
      var v = 63 & r[i++];
      if ((224 & h) == 192) y += String.fromCharCode((31 & h) << 6 | v);
      else {
        var U = 63 & r[i++];
        65536 > (h = (240 & h) == 224 ? (15 & h) << 12 | v << 6 | U : (7 & h) << 18 | v << 12 | U << 6 | 63 & r[i++]) ? y += String.fromCharCode(h) : (h -= 65536, y += String.fromCharCode(55296 | h >> 10, 56320 | 1023 & h));
      }
    } else y += String.fromCharCode(h);
    return y;
  }, Yt = (r, i, h) => (r >>>= 0) ? ua((b(), j), r, i, h) : "";
  function fa(r, i, h) {
    return n ? J(3, 1, r, i, h) : 0;
  }
  function ca(r, i) {
    if (n) return J(4, 1, r, i);
  }
  function ha(r, i) {
    if (n) return J(5, 1, r, i);
  }
  function da(r, i, h) {
    if (n) return J(6, 1, r, i, h);
  }
  function pa(r, i, h) {
    return n ? J(7, 1, r, i, h) : 0;
  }
  function ma(r, i) {
    if (n) return J(8, 1, r, i);
  }
  function wa(r, i, h) {
    if (n) return J(9, 1, r, i, h);
  }
  function ya(r, i, h, f) {
    if (n) return J(10, 1, r, i, h, f);
  }
  function ga(r, i, h, f) {
    if (n) return J(11, 1, r, i, h, f);
  }
  function ba(r, i, h, f) {
    if (n) return J(12, 1, r, i, h, f);
  }
  function va(r) {
    if (n) return J(13, 1, r);
  }
  function Aa(r, i) {
    if (n) return J(14, 1, r, i);
  }
  function Ma(r, i, h) {
    if (n) return J(15, 1, r, i, h);
  }
  var Po = () => ie("");
  function Bo(r) {
    ar(r >>> 0, !o, 1, !a, 131072, !1), ae();
  }
  var Xt = (r) => {
    if (!k) try {
      if (r(), !(0 < ge)) try {
        n ? Ft() && nr(m) : be(m);
      } catch (i) {
        i instanceof Z || i == "unwind" || s(0, i);
      }
    } catch (i) {
      i instanceof Z || i == "unwind" || s(0, i);
    }
  }, No = !Atomics.waitAsync || globalThis.navigator?.userAgent && 91 > Number((navigator.userAgent.match(/Chrom(e|ium)\/([0-9]+)\./) || [])[2]);
  function Qt(r) {
    r >>>= 0, No || (Atomics.waitAsync((b(), S), r >>> 2, r).value.then(Lt), r += 128, Atomics.store((b(), S), r >>> 2, 1));
  }
  var Lt = () => Xt(() => {
    var r = Ft();
    r && (Qt(r), Va());
  });
  function Do(r, i) {
    (r >>>= 0) == i >>> 0 ? setTimeout(Lt) : n ? postMessage({ ac: r, Yb: "checkMailbox" }) : (r = K[r]) && r.postMessage({ Yb: "checkMailbox" });
  }
  var Jt = [];
  function Go(r, i, h, f, y) {
    for (i >>>= 0, y >>>= 0, Jt.length = 0, h = y >>> 3, f = y + f >>> 3; h < f; ) {
      var v;
      v = (b(), W)[h++ >>> 0] ? (b(), W)[h++ >>> 0] : (b(), _)[h++ >>> 0], Jt.push(v);
    }
    return (i ? Xa[i] : ui[r])(...Jt);
  }
  var jo = () => {
    ge = 0;
  };
  function Wo(r) {
    r >>>= 0, n ? postMessage({ Yb: "cleanupThread", mc: r }) : ve(K[r]);
  }
  function Vo(r) {
  }
  function zo(r, i) {
    r = -9007199254740992 > r || 9007199254740992 < r ? NaN : Number(r), i >>>= 0, r = new Date(1e3 * r), (b(), S)[i >>> 2 >>> 0] = r.getUTCSeconds(), (b(), S)[i + 4 >>> 2 >>> 0] = r.getUTCMinutes(), (b(), S)[i + 8 >>> 2 >>> 0] = r.getUTCHours(), (b(), S)[i + 12 >>> 2 >>> 0] = r.getUTCDate(), (b(), S)[i + 16 >>> 2 >>> 0] = r.getUTCMonth(), (b(), S)[i + 20 >>> 2 >>> 0] = r.getUTCFullYear() - 1900, (b(), S)[i + 24 >>> 2 >>> 0] = r.getUTCDay(), r = (r.getTime() - Date.UTC(r.getUTCFullYear(), 0, 1, 0, 0, 0, 0)) / 864e5 | 0, (b(), S)[i + 28 >>> 2 >>> 0] = r;
  }
  var Ea = (r) => r % 4 == 0 && (r % 100 != 0 || r % 400 == 0), Ta = [0, 31, 60, 91, 121, 152, 182, 213, 244, 274, 305, 335], xa = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  function Ho(r, i) {
    r = -9007199254740992 > r || 9007199254740992 < r ? NaN : Number(r), i >>>= 0, r = new Date(1e3 * r), (b(), S)[i >>> 2 >>> 0] = r.getSeconds(), (b(), S)[i + 4 >>> 2 >>> 0] = r.getMinutes(), (b(), S)[i + 8 >>> 2 >>> 0] = r.getHours(), (b(), S)[i + 12 >>> 2 >>> 0] = r.getDate(), (b(), S)[i + 16 >>> 2 >>> 0] = r.getMonth(), (b(), S)[i + 20 >>> 2 >>> 0] = r.getFullYear() - 1900, (b(), S)[i + 24 >>> 2 >>> 0] = r.getDay();
    var h = (Ea(r.getFullYear()) ? Ta : xa)[r.getMonth()] + r.getDate() - 1 | 0;
    (b(), S)[i + 28 >>> 2 >>> 0] = h, (b(), S)[i + 36 >>> 2 >>> 0] = -60 * r.getTimezoneOffset(), h = new Date(r.getFullYear(), 6, 1).getTimezoneOffset();
    var f = new Date(r.getFullYear(), 0, 1).getTimezoneOffset();
    r = 0 | (h != f && r.getTimezoneOffset() == Math.min(f, h)), (b(), S)[i + 32 >>> 2 >>> 0] = r;
  }
  function qo(r) {
    r >>>= 0;
    var i = new Date((b(), S)[r + 20 >>> 2 >>> 0] + 1900, (b(), S)[r + 16 >>> 2 >>> 0], (b(), S)[r + 12 >>> 2 >>> 0], (b(), S)[r + 8 >>> 2 >>> 0], (b(), S)[r + 4 >>> 2 >>> 0], (b(), S)[r >>> 2 >>> 0], 0), h = (b(), S)[r + 32 >>> 2 >>> 0], f = i.getTimezoneOffset(), y = new Date(i.getFullYear(), 6, 1).getTimezoneOffset(), v = new Date(i.getFullYear(), 0, 1).getTimezoneOffset(), U = Math.min(v, y);
    return 0 > h ? (b(), S)[r + 32 >>> 2 >>> 0] = +(y != v && U == f) : 0 < h != (U == f) && (y = Math.max(v, y), i.setTime(i.getTime() + 6e4 * ((0 < h ? U : y) - f))), (b(), S)[r + 24 >>> 2 >>> 0] = i.getDay(), h = (Ea(i.getFullYear()) ? Ta : xa)[i.getMonth()] + i.getDate() - 1 | 0, (b(), S)[r + 28 >>> 2 >>> 0] = h, (b(), S)[r >>> 2 >>> 0] = i.getSeconds(), (b(), S)[r + 4 >>> 2 >>> 0] = i.getMinutes(), (b(), S)[r + 8 >>> 2 >>> 0] = i.getHours(), (b(), S)[r + 12 >>> 2 >>> 0] = i.getDate(), (b(), S)[r + 16 >>> 2 >>> 0] = i.getMonth(), (b(), S)[r + 20 >>> 2 >>> 0] = i.getYear(), r = i.getTime(), BigInt(isNaN(r) ? -1 : r / 1e3);
  }
  function Oa(r, i, h, f, y, v, U) {
    return n ? J(16, 1, r, i, h, f, y, v, U) : -52;
  }
  function Ra(r, i, h, f, y, v) {
    if (n) return J(17, 1, r, i, h, f, y, v);
  }
  var yt = {}, Zo = () => performance.timeOrigin + performance.now();
  function ka(r, i) {
    if (n) return J(18, 1, r, i);
    if (yt[r] && (clearTimeout(yt[r].id), delete yt[r]), !i) return 0;
    var h = setTimeout(() => {
      delete yt[r], Xt(() => Wa(r, performance.timeOrigin + performance.now()));
    }, i);
    return yt[r] = { id: h, wc: i }, 0;
  }
  var Je = (r, i, h) => {
    var f = (b(), j);
    if (i >>>= 0, 0 < h) {
      var y = i;
      h = i + h - 1;
      for (var v = 0; v < r.length; ++v) {
        var U = r.codePointAt(v);
        if (127 >= U) {
          if (i >= h) break;
          f[i++ >>> 0] = U;
        } else if (2047 >= U) {
          if (i + 1 >= h) break;
          f[i++ >>> 0] = 192 | U >> 6, f[i++ >>> 0] = 128 | 63 & U;
        } else if (65535 >= U) {
          if (i + 2 >= h) break;
          f[i++ >>> 0] = 224 | U >> 12, f[i++ >>> 0] = 128 | U >> 6 & 63, f[i++ >>> 0] = 128 | 63 & U;
        } else {
          if (i + 3 >= h) break;
          f[i++ >>> 0] = 240 | U >> 18, f[i++ >>> 0] = 128 | U >> 12 & 63, f[i++ >>> 0] = 128 | U >> 6 & 63, f[i++ >>> 0] = 128 | 63 & U, v++;
        }
      }
      f[i >>> 0] = 0, r = i - y;
    } else r = 0;
    return r;
  };
  function Yo(r, i, h, f) {
    r >>>= 0, i >>>= 0, h >>>= 0, f >>>= 0;
    var y = (/* @__PURE__ */ new Date()).getFullYear(), v = new Date(y, 0, 1).getTimezoneOffset();
    y = new Date(y, 6, 1).getTimezoneOffset();
    var U = Math.max(v, y);
    (b(), T)[r >>> 2 >>> 0] = 60 * U, (b(), S)[i >>> 2 >>> 0] = +(v != y), r = (i = (N) => {
      var H = Math.abs(N);
      return `UTC${0 <= N ? "-" : "+"}${String(Math.floor(H / 60)).padStart(2, "0")}${String(H % 60).padStart(2, "0")}`;
    })(v), i = i(y), y < v ? (Je(r, h, 17), Je(i, f, 17)) : (Je(r, f, 17), Je(i, h, 17));
  }
  var Xo = () => Date.now();
  function Qo(r, i, h) {
    return h >>>= 0, 0 <= r && 3 >= r ? (r === 0 ? r = Date.now() : r = performance.timeOrigin + performance.now(), r = Math.round(1e6 * r), (b(), W)[h >>> 3 >>> 0] = BigInt(r), 0) : 28;
  }
  var Kt = [];
  function Jo(r, i, h) {
    r >>>= 0, i >>>= 0, h >>>= 0, Kt.length = 0;
    for (var f; f = (b(), j)[i++ >>> 0]; ) {
      var y = f != 105;
      h += (y &= f != 112) && h % 8 ? 4 : 0, Kt.push(f == 112 ? (b(), T)[h >>> 2 >>> 0] : f == 106 ? (b(), W)[h >>> 3 >>> 0] : f == 105 ? (b(), S)[h >>> 2 >>> 0] : (b(), _)[h >>> 3 >>> 0]), h += y ? 8 : 4;
    }
    return Xa[r](...Kt);
  }
  var Ko = () => {
  };
  function ei(r, i) {
    return E(Yt(r >>> 0, i >>> 0));
  }
  var ti = () => {
    throw ge += 1, "unwind";
  };
  function ri() {
    return 4294901760;
  }
  var ai = () => navigator.hardwareConcurrency, Ke = {}, er = (r) => {
    for (var i = 0, h = 0; h < r.length; ++h) {
      var f = r.charCodeAt(h);
      127 >= f ? i++ : 2047 >= f ? i += 2 : 55296 <= f && 57343 >= f ? (i += 4, ++h) : i += 3;
    }
    return i;
  }, Ut = (r) => {
    var i;
    return (i = /\bwasm-function\[\d+\]:(0x[0-9a-f]+)/.exec(r)) ? +i[1] : (i = /:(\d+):\d+(?:\)|$)/.exec(r)) ? 2147483648 | +i[1] : 0;
  }, Ca = (r) => {
    for (var i of r) (r = Ut(i)) && (Ke[r] = i);
  };
  function ni() {
    var r = Error().stack.toString().split(`
`);
    return r[0] == "Error" && r.shift(), Ca(r), Ke.dc = Ut(r[3]), Ke.jc = r, Ke.dc;
  }
  function _t(r) {
    if (!(r = Ke[r >>> 0])) return 0;
    var i;
    if (i = /^\s+at .*\.wasm\.(.*) \(.*\)$/.exec(r)) r = i[1];
    else if (i = /^\s+at (.*) \(.*\)$/.exec(r)) r = i[1];
    else {
      if (!(i = /^(.+?)@/.exec(r))) return 0;
      r = i[1];
    }
    Ba(_t.ec ?? 0), i = er(r) + 1;
    var h = Na(i);
    return h && Je(r, h, i), _t.ec = h, _t.ec;
  }
  function oi(r) {
    r >>>= 0;
    var i = (b(), j).length;
    if (r <= i || 4294901760 < r) return !1;
    for (var h = 1; 4 >= h; h *= 2) {
      var f = i * (1 + 0.2 / h);
      f = Math.min(f, r + 100663296);
      e: {
        f = (Math.min(4294901760, 65536 * Math.ceil(Math.max(r, f) / 65536)) - Fe.buffer.byteLength + 65535) / 65536 | 0;
        try {
          Fe.grow(f), de();
          var y = 1;
          break e;
        } catch {
        }
        y = void 0;
      }
      if (y) return !0;
    }
    return !1;
  }
  function ii(r, i, h) {
    if (r >>>= 0, i >>>= 0, Ke.dc == r) var f = Ke.jc;
    else (f = Error().stack.toString().split(`
`))[0] == "Error" && f.shift(), Ca(f);
    for (var y = 3; f[y] && Ut(f[y]) != r; ) ++y;
    for (r = 0; r < h && f[r + y]; ++r) (b(), S)[i + 4 * r >>> 2 >>> 0] = Ut(f[r + y]);
    return r;
  }
  var tr, rr = {}, La = () => {
    if (!tr) {
      var r, i = { USER: "web_user", LOGNAME: "web_user", PATH: "/", PWD: "/", HOME: "/home/web_user", LANG: (globalThis.navigator?.language ?? "C").replace("-", "_") + ".UTF-8", _: "./this.program" };
      for (r in rr) rr[r] === void 0 ? delete i[r] : i[r] = rr[r];
      var h = [];
      for (r in i) h.push(`${r}=${i[r]}`);
      tr = h;
    }
    return tr;
  };
  function Ua(r, i) {
    if (n) return J(19, 1, r, i);
    r >>>= 0, i >>>= 0;
    var h, f = 0, y = 0;
    for (h of La()) {
      var v = i + f;
      (b(), T)[r + y >>> 2 >>> 0] = v, f += Je(h, v, 1 / 0) + 1, y += 4;
    }
    return 0;
  }
  function _a(r, i) {
    if (n) return J(20, 1, r, i);
    r >>>= 0, i >>>= 0;
    var h = La();
    for (var f of ((b(), T)[r >>> 2 >>> 0] = h.length, r = 0, h)) r += er(f) + 1;
    return (b(), T)[i >>> 2 >>> 0] = r, 0;
  }
  function Fa(r) {
    return n ? J(21, 1, r) : 52;
  }
  function Ia(r, i, h, f, y) {
    return n ? J(22, 1, r, i, h, f, y) : 52;
  }
  function Sa(r, i, h, f) {
    return n ? J(23, 1, r, i, h, f) : 52;
  }
  function $a(r, i, h, f) {
    return n ? J(24, 1, r, i, h, f) : 70;
  }
  var si = [null, [], []];
  function Pa(r, i, h, f) {
    if (n) return J(25, 1, r, i, h, f);
    i >>>= 0, h >>>= 0, f >>>= 0;
    for (var y = 0, v = 0; v < h; v++) {
      var U = (b(), T)[i >>> 2 >>> 0], N = (b(), T)[i + 4 >>> 2 >>> 0];
      i += 8;
      for (var H = 0; H < N; H++) {
        var re = r, xe = (b(), j)[U + H >>> 0], $e = si[re];
        xe === 0 || xe === 10 ? ((re === 1 ? O : E)(ua($e)), $e.length = 0) : $e.push(xe);
      }
      y += N;
    }
    return (b(), T)[f >>> 2 >>> 0] = y, 0;
  }
  function li(r) {
    return r >>> 0;
  }
  n || (function() {
    for (var r = t.numThreads - 1; r--; ) Te();
    z.push(async () => {
      var i = (async function() {
        if (!n) return Promise.all(x.map(Se));
      })();
      pe++, await i, --pe == 0 && Me && (i = Me, Me = null, i());
    });
  })(), n || (Fe = new WebAssembly.Memory({ initial: 256, maximum: 65536, shared: !0 }), de()), t.wasmBinary && (d = t.wasmBinary), t.stackSave = () => Y(), t.stackRestore = (r) => q(r), t.stackAlloc = (r) => or(r), t.setValue = function(r, i, h = "i8") {
    switch (h.endsWith("*") && (h = "*"), h) {
      case "i1":
      case "i8":
        (b(), F)[r >>> 0] = i;
        break;
      case "i16":
        (b(), le)[r >>> 1 >>> 0] = i;
        break;
      case "i32":
        (b(), S)[r >>> 2 >>> 0] = i;
        break;
      case "i64":
        (b(), W)[r >>> 3 >>> 0] = BigInt(i);
        break;
      case "float":
        (b(), $)[r >>> 2 >>> 0] = i;
        break;
      case "double":
        (b(), _)[r >>> 3 >>> 0] = i;
        break;
      case "*":
        (b(), T)[r >>> 2 >>> 0] = i;
        break;
      default:
        ie(`invalid type for setValue: ${h}`);
    }
  }, t.getValue = function(r, i = "i8") {
    switch (i.endsWith("*") && (i = "*"), i) {
      case "i1":
      case "i8":
        return (b(), F)[r >>> 0];
      case "i16":
        return (b(), le)[r >>> 1 >>> 0];
      case "i32":
        return (b(), S)[r >>> 2 >>> 0];
      case "i64":
        return (b(), W)[r >>> 3 >>> 0];
      case "float":
        return (b(), $)[r >>> 2 >>> 0];
      case "double":
        return (b(), _)[r >>> 3 >>> 0];
      case "*":
        return (b(), T)[r >>> 2 >>> 0];
      default:
        ie(`invalid type for getValue: ${i}`);
    }
  }, t.UTF8ToString = Yt, t.stringToUTF8 = Je, t.lengthBytesUTF8 = er;
  var Ft, Ba, Na, ar, Da, Ga, ja, nr, Wa, Va, X, gt, za, q, or, Y, Ha, ir, qa, Za, Ya, He, ui = [ue, ce, ia, fa, ca, ha, da, pa, ma, wa, ya, ga, ba, va, Aa, Ma, Oa, Ra, ka, Ua, _a, Fa, Ia, Sa, $a, Pa], Xa = { 1078380: (r, i, h, f, y) => {
    if (t === void 0 || !t.$b) return 1;
    if ((r = Yt(Number(r >>> 0))).startsWith("./") && (r = r.substring(2)), !(r = t.$b.get(r))) return 2;
    if (i = Number(i >>> 0), h = Number(h >>> 0), f = Number(f >>> 0), i + h > r.byteLength) return 3;
    try {
      let v = r.subarray(i, i + h);
      switch (y) {
        case 0:
          (b(), j).set(v, f >>> 0);
          break;
        case 1:
          t.pc ? t.pc(f, v) : t.sc(f, v);
          break;
        default:
          return 4;
      }
      return 0;
    } catch {
      return 4;
    }
  }, 1079204: () => typeof navigator < "u" && navigator.qc ? 1 : 0, 1079276: () => typeof wasmOffsetConverter < "u" };
  function fi() {
    return typeof wasmOffsetConverter < "u";
  }
  function ci(r, i, h, f) {
    var y = Y();
    try {
      return Q(r)(i, h, f);
    } catch (v) {
      if (q(y), v !== v + 0) throw v;
      X(1, 0);
    }
  }
  function hi(r, i, h) {
    var f = Y();
    try {
      return Q(r)(i, h);
    } catch (y) {
      if (q(f), y !== y + 0) throw y;
      X(1, 0);
    }
  }
  function di(r) {
    var i = Y();
    try {
      Q(r)();
    } catch (h) {
      if (q(i), h !== h + 0) throw h;
      X(1, 0);
    }
  }
  function pi(r, i) {
    var h = Y();
    try {
      return Q(r)(i);
    } catch (f) {
      if (q(h), f !== f + 0) throw f;
      X(1, 0);
    }
  }
  function mi(r, i, h) {
    var f = Y();
    try {
      Q(r)(i, h);
    } catch (y) {
      if (q(f), y !== y + 0) throw y;
      X(1, 0);
    }
  }
  function wi(r, i, h, f) {
    var y = Y();
    try {
      return Q(r)(i, h, f);
    } catch (v) {
      if (q(y), v !== v + 0) throw v;
      X(1, 0);
    }
  }
  function yi(r, i) {
    var h = Y();
    try {
      Q(r)(i);
    } catch (f) {
      if (q(h), f !== f + 0) throw f;
      X(1, 0);
    }
  }
  function gi(r, i, h, f, y, v, U) {
    var N = Y();
    try {
      return Q(r)(i, h, f, y, v, U);
    } catch (H) {
      if (q(N), H !== H + 0) throw H;
      X(1, 0);
    }
  }
  function bi(r, i, h, f, y, v) {
    var U = Y();
    try {
      Q(r)(i, h, f, y, v);
    } catch (N) {
      if (q(U), N !== N + 0) throw N;
      X(1, 0);
    }
  }
  function vi(r, i, h, f) {
    var y = Y();
    try {
      Q(r)(i, h, f);
    } catch (v) {
      if (q(y), v !== v + 0) throw v;
      X(1, 0);
    }
  }
  function Ai(r, i, h, f, y) {
    var v = Y();
    try {
      Q(r)(i, h, f, y);
    } catch (U) {
      if (q(v), U !== U + 0) throw U;
      X(1, 0);
    }
  }
  function Mi(r, i, h, f, y, v, U) {
    var N = Y();
    try {
      Q(r)(i, h, f, y, v, U);
    } catch (H) {
      if (q(N), H !== H + 0) throw H;
      X(1, 0);
    }
  }
  function Ei(r, i, h, f, y, v, U) {
    var N = Y();
    try {
      Q(r)(i, h, f, y, v, U);
    } catch (H) {
      if (q(N), H !== H + 0) throw H;
      X(1, 0);
    }
  }
  function Ti(r, i, h, f, y, v, U, N) {
    var H = Y();
    try {
      Q(r)(i, h, f, y, v, U, N);
    } catch (re) {
      if (q(H), re !== re + 0) throw re;
      X(1, 0);
    }
  }
  function xi(r, i, h, f, y) {
    var v = Y();
    try {
      return Q(r)(i, h, f, y);
    } catch (U) {
      if (q(v), U !== U + 0) throw U;
      X(1, 0);
    }
  }
  function Oi(r, i, h) {
    var f = Y();
    try {
      return Q(r)(i, h);
    } catch (y) {
      if (q(f), y !== y + 0) throw y;
      X(1, 0);
    }
  }
  function Ri(r, i, h, f, y, v, U, N) {
    var H = Y();
    try {
      Q(r)(i, h, f, y, v, U, N);
    } catch (re) {
      if (q(H), re !== re + 0) throw re;
      X(1, 0);
    }
  }
  function ki(r, i, h, f, y, v, U, N, H, re, xe, $e) {
    var je = Y();
    try {
      Q(r)(i, h, f, y, v, U, N, H, re, xe, $e);
    } catch (We) {
      if (q(je), We !== We + 0) throw We;
      X(1, 0);
    }
  }
  function Ci(r, i, h) {
    var f = Y();
    try {
      return Q(r)(i, h);
    } catch (y) {
      if (q(f), y !== y + 0) throw y;
      return X(1, 0), 0n;
    }
  }
  function Li(r, i, h, f, y, v, U, N, H) {
    var re = Y();
    try {
      Q(r)(i, h, f, y, v, U, N, H);
    } catch (xe) {
      if (q(re), xe !== xe + 0) throw xe;
      X(1, 0);
    }
  }
  function Ui(r) {
    var i = Y();
    try {
      return Q(r)();
    } catch (h) {
      if (q(i), h !== h + 0) throw h;
      X(1, 0);
    }
  }
  function _i(r, i) {
    var h = Y();
    try {
      return Q(r)(i);
    } catch (f) {
      if (q(h), f !== f + 0) throw f;
      return X(1, 0), 0n;
    }
  }
  function Fi(r, i, h, f) {
    var y = Y();
    try {
      return Q(r)(i, h, f);
    } catch (v) {
      if (q(y), v !== v + 0) throw v;
      X(1, 0);
    }
  }
  function Ii(r, i, h, f, y, v, U) {
    var N = Y();
    try {
      Q(r)(i, h, f, y, v, U);
    } catch (H) {
      if (q(N), H !== H + 0) throw H;
      X(1, 0);
    }
  }
  function Si(r) {
    var i = Y();
    try {
      return Q(r)();
    } catch (h) {
      if (q(i), h !== h + 0) throw h;
      return X(1, 0), 0n;
    }
  }
  function $i(r, i, h, f, y) {
    var v = Y();
    try {
      return Q(r)(i, h, f, y);
    } catch (U) {
      if (q(v), U !== U + 0) throw U;
      X(1, 0);
    }
  }
  function Pi(r, i, h, f, y, v) {
    var U = Y();
    try {
      return Q(r)(i, h, f, y, v);
    } catch (N) {
      if (q(U), N !== N + 0) throw N;
      X(1, 0);
    }
  }
  function Bi(r, i, h, f, y, v) {
    var U = Y();
    try {
      return Q(r)(i, h, f, y, v);
    } catch (N) {
      if (q(U), N !== N + 0) throw N;
      X(1, 0);
    }
  }
  function Ni(r, i, h, f, y, v) {
    var U = Y();
    try {
      return Q(r)(i, h, f, y, v);
    } catch (N) {
      if (q(U), N !== N + 0) throw N;
      X(1, 0);
    }
  }
  function Di(r, i, h, f, y, v, U, N) {
    var H = Y();
    try {
      return Q(r)(i, h, f, y, v, U, N);
    } catch (re) {
      if (q(H), re !== re + 0) throw re;
      X(1, 0);
    }
  }
  function Gi(r, i, h, f, y) {
    var v = Y();
    try {
      return Q(r)(i, h, f, y);
    } catch (U) {
      if (q(v), U !== U + 0) throw U;
      return X(1, 0), 0n;
    }
  }
  function ji(r, i, h, f) {
    var y = Y();
    try {
      return Q(r)(i, h, f);
    } catch (v) {
      if (q(y), v !== v + 0) throw v;
      X(1, 0);
    }
  }
  function Wi(r, i, h, f) {
    var y = Y();
    try {
      return Q(r)(i, h, f);
    } catch (v) {
      if (q(y), v !== v + 0) throw v;
      X(1, 0);
    }
  }
  function Vi(r, i, h, f, y, v, U, N, H, re, xe, $e) {
    var je = Y();
    try {
      return Q(r)(i, h, f, y, v, U, N, H, re, xe, $e);
    } catch (We) {
      if (q(je), We !== We + 0) throw We;
      X(1, 0);
    }
  }
  function zi(r, i, h, f, y, v, U, N, H, re, xe) {
    var $e = Y();
    try {
      Q(r)(i, h, f, y, v, U, N, H, re, xe);
    } catch (je) {
      if (q($e), je !== je + 0) throw je;
      X(1, 0);
    }
  }
  function Hi(r, i, h, f, y, v, U, N, H, re, xe, $e, je, We, Xi, Qi) {
    var Ji = Y();
    try {
      Q(r)(i, h, f, y, v, U, N, H, re, xe, $e, je, We, Xi, Qi);
    } catch (sr) {
      if (q(Ji), sr !== sr + 0) throw sr;
      X(1, 0);
    }
  }
  function qi(r, i, h) {
    var f = Y();
    try {
      return Q(r)(i, h);
    } catch (y) {
      if (q(f), y !== y + 0) throw y;
      X(1, 0);
    }
  }
  function Zi(r, i, h) {
    var f = Y();
    try {
      return Q(r)(i, h);
    } catch (y) {
      if (q(f), y !== y + 0) throw y;
      X(1, 0);
    }
  }
  function Yi(r, i, h, f) {
    var y = Y();
    try {
      Q(r)(i, h, f);
    } catch (v) {
      if (q(y), v !== v + 0) throw v;
      X(1, 0);
    }
  }
  function It() {
    if (0 < pe) Me = It;
    else if (n) g?.(t), Re();
    else {
      for (var r = z; 0 < r.length; ) r.shift()(t);
      0 < pe ? Me = It : (t.calledRun = !0, k || (Re(), g?.(t)));
    }
  }
  return n || (He = await V(), It()), t.PTR_SIZE = 4, G ? t : new Promise((r, i) => {
    g = r, A = i;
  });
}
var Hn, Ka, Ms = ee(() => {
  "use strict";
  Hn = Ja, Ka = globalThis.self?.name?.startsWith("em-pthread"), Ka && Ja();
}), mr, Lr, en, Ue, qn, $t, tn, rn, wr, an, yr, Zn, gr, Yn, Gr = ee(() => {
  "use strict";
  Dr(), mr = typeof location > "u" ? void 0 : location.origin, Lr = import.meta.url > "file:" && import.meta.url < "file;", en = () => {
    if (Lr) {
      let e = URL;
      return new URL(new e("ort.wasm.bundle.min.mjs", import.meta.url).href, mr).href;
    }
    return import.meta.url;
  }, Ue = en(), qn = () => {
    if (Ue && !Ue.startsWith("blob:")) return Ue.substring(0, Ue.lastIndexOf("/") + 1);
  }, $t = (e, t) => {
    try {
      let a = t ?? Ue;
      return (a ? new URL(e, a) : new URL(e)).origin === mr;
    } catch {
      return !1;
    }
  }, tn = (e, t) => {
    let a = t ?? Ue;
    try {
      return (a ? new URL(e, a) : new URL(e)).href;
    } catch {
      return;
    }
  }, rn = (e, t) => `${t ?? "./"}${e}`, wr = async (e) => {
    let t = await (await fetch(e, { credentials: "same-origin" })).blob();
    return URL.createObjectURL(t);
  }, an = async (e) => (await import(
    /*webpackIgnore:true*/
    /*@vite-ignore*/
    e
  )).default, yr = (As(), kr(Wn)).default, Zn = async () => {
    if (!Ue) throw new Error("Failed to load proxy worker: cannot determine the script source URL.");
    if ($t(Ue)) return [void 0, yr()];
    let e = await wr(Ue);
    return [e, yr(e)];
  }, gr = (Ms(), kr(zn)).default, Yn = async (e, t, a, o) => {
    let n = gr && !(e || t);
    if (n) if (Ue) n = $t(Ue) || o && !a;
    else if (o && !a) n = !0;
    else throw new Error("cannot determine the script source URL.");
    if (n) return [void 0, gr];
    {
      let u = "ort-wasm-simd-threaded.mjs", c = e ?? tn(u, t), s = a && c && !$t(c, t), l = s ? await wr(c) : c ?? rn(u, t);
      return [s ? l : void 0, await an(l)];
    }
  };
}), br, Pt, bt, vr, nn, on, sn, jr, fe, mt = ee(() => {
  "use strict";
  Gr(), Pt = !1, bt = !1, vr = !1, nn = () => {
    if (typeof SharedArrayBuffer > "u") return !1;
    try {
      return typeof MessageChannel < "u" && new MessageChannel().port1.postMessage(new SharedArrayBuffer(1)), WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 4, 1, 96, 0, 0, 3, 2, 1, 0, 5, 4, 1, 3, 1, 1, 10, 11, 1, 9, 0, 65, 0, 254, 16, 2, 0, 26, 11]));
    } catch {
      return !1;
    }
  }, on = () => {
    try {
      return WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 4, 1, 96, 0, 0, 3, 2, 1, 0, 10, 30, 1, 28, 0, 65, 0, 253, 15, 253, 12, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 253, 186, 1, 26, 11]));
    } catch {
      return !1;
    }
  }, sn = () => {
    try {
      return WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 19, 1, 17, 0, 65, 1, 253, 15, 65, 2, 253, 15, 65, 3, 253, 15, 253, 147, 2, 11]));
    } catch {
      return !1;
    }
  }, jr = async (e) => {
    if (Pt) return Promise.resolve();
    if (bt) throw new Error("multiple calls to 'initializeWebAssembly()' detected.");
    if (vr) throw new Error("previous call to 'initializeWebAssembly()' failed.");
    bt = !0;
    let t = e.initTimeout, a = e.numThreads;
    if (e.simd !== !1) {
      if (e.simd === "relaxed") {
        if (!sn()) throw new Error("Relaxed WebAssembly SIMD is not supported in the current environment.");
      } else if (!on()) throw new Error("WebAssembly SIMD is not supported in the current environment.");
    }
    let o = nn();
    a > 1 && !o && (typeof self < "u" && !self.crossOriginIsolated && console.warn("env.wasm.numThreads is set to " + a + ", but this will not work unless you enable crossOriginIsolated mode. See https://web.dev/cross-origin-isolation-guide/ for more info."), console.warn("WebAssembly multi-threading is not supported in the current environment. Falling back to single-threading."), e.numThreads = a = 1);
    let n = e.wasmPaths, u = typeof n == "string" ? n : void 0, c = n?.mjs, s = c?.href ?? c, l = n?.wasm, w = l?.href ?? l, d = e.wasmBinary, [p, m] = await Yn(s, u, a > 1, !!d || !!w), g = !1, A = [];
    if (t > 0 && A.push(new Promise((C) => {
      setTimeout(() => {
        g = !0, C();
      }, t);
    })), A.push(new Promise((C, L) => {
      let M = { numThreads: a };
      if (d) M.wasmBinary = d, M.locateFile = (O) => O;
      else if (w || u) M.locateFile = (O) => w ?? u + O;
      else if (s && s.indexOf("blob:") !== 0) M.locateFile = (O) => new URL(O, s).href;
      else if (p) {
        let O = qn();
        O && (M.locateFile = (E) => O + E);
      }
      m(M).then((O) => {
        bt = !1, Pt = !0, br = O, C(), p && URL.revokeObjectURL(p);
      }, (O) => {
        bt = !1, vr = !0, L(O);
      });
    })), await Promise.race(A), g) throw new Error(`WebAssembly backend initializing failed due to timeout: ${t}ms`);
  }, fe = () => {
    if (Pt && br) return br;
    throw new Error("WebAssembly is not initialized yet.");
  };
}), Pe, jt, ne, Wr = ee(() => {
  "use strict";
  mt(), Pe = (e, t) => {
    let a = fe(), o = a.lengthBytesUTF8(e) + 1, n = a._malloc(o);
    return a.stringToUTF8(e, n, o), t.push(n), n;
  }, jt = (e, t, a, o) => {
    if (typeof e == "object" && e !== null) {
      if (a.has(e)) throw new Error("Circular reference in options");
      a.add(e);
    }
    Object.entries(e).forEach(([n, u]) => {
      let c = t ? t + n : n;
      if (typeof u == "object") jt(u, c + ".", a, o);
      else if (typeof u == "string" || typeof u == "number") o(c, u.toString());
      else if (typeof u == "boolean") o(c, u ? "1" : "0");
      else throw new Error(`Can't handle extra config type: ${typeof u}`);
    });
  }, ne = (e) => {
    let t = fe(), a = t.stackSave();
    try {
      let o = t.PTR_SIZE, n = t.stackAlloc(2 * o);
      t._OrtGetLastError(n, n + o);
      let u = Number(t.getValue(n, o === 4 ? "i32" : "i64")), c = t.getValue(n + o, "*"), s = c ? t.UTF8ToString(c) : "";
      throw new Error(`${e} ERROR_CODE: ${u}, ERROR_MESSAGE: ${s}`);
    } finally {
      t.stackRestore(a);
    }
  };
}), Xn, Es = ee(() => {
  "use strict";
  mt(), Wr(), Xn = (e, t) => {
    let a = fe(), o = 0, n = [], u = e || {};
    try {
      if (e?.logSeverityLevel === void 0) u.logSeverityLevel = 2;
      else if (typeof e.logSeverityLevel != "number" || !Number.isInteger(e.logSeverityLevel) || e.logSeverityLevel < 0 || e.logSeverityLevel > 4) throw new Error(`log severity level is not valid: ${e.logSeverityLevel}`);
      if (e?.logVerbosityLevel === void 0) u.logVerbosityLevel = 0;
      else if (typeof e.logVerbosityLevel != "number" || !Number.isInteger(e.logVerbosityLevel)) throw new Error(`log verbosity level is not valid: ${e.logVerbosityLevel}`);
      e?.terminate === void 0 && (u.terminate = !1);
      let c = 0;
      e?.tag !== void 0 && (c = Pe(e.tag, n)), o = a._OrtCreateRunOptions(u.logSeverityLevel, u.logVerbosityLevel, !!u.terminate, c), o === 0 && ne("Can't create run options."), e?.extra !== void 0 && jt(e.extra, "", /* @__PURE__ */ new WeakSet(), (s, l) => {
        let w = Pe(s, n), d = Pe(l, n);
        a._OrtAddRunConfigEntry(o, w, d) !== 0 && ne(`Can't set a run config entry: ${s} - ${l}.`);
      });
      for (let s of t) a._OrtRunOptionsAddActiveLoraAdapter(o, s) !== 0 && ne("Can't add an active LoRA adapter.");
      return [o, n];
    } catch (c) {
      throw o !== 0 && a._OrtReleaseRunOptions(o), n.forEach((s) => a._free(s)), c;
    }
  };
}), ln, un, fn, et, cn, Qn, Ts = ee(() => {
  "use strict";
  mt(), Wr(), ln = (e) => {
    switch (e) {
      case "disabled":
        return 0;
      case "basic":
        return 1;
      case "extended":
        return 2;
      case "layout":
        return 3;
      case "all":
        return 99;
      default:
        throw new Error(`unsupported graph optimization level: ${e}`);
    }
  }, un = (e) => {
    switch (e) {
      case "sequential":
        return 0;
      case "parallel":
        return 1;
      default:
        throw new Error(`unsupported execution mode: ${e}`);
    }
  }, fn = (e) => {
    e.extra || (e.extra = {}), e.extra.session || (e.extra.session = {});
    let t = e.extra.session;
    t.use_ort_model_bytes_directly || (t.use_ort_model_bytes_directly = "1"), e.executionProviders && e.executionProviders.some((a) => (typeof a == "string" ? a : a.name) === "webgpu") && (e.enableMemPattern = !1);
  }, et = (e, t, a, o) => {
    let n = Pe(t, o), u = Pe(a, o);
    fe()._OrtAddSessionConfigEntry(e, n, u) !== 0 && ne(`Can't set a session config entry: ${t} - ${a}.`);
  }, cn = async (e, t, a) => {
    let o = t.executionProviders;
    for (let n of o) {
      let u = typeof n == "string" ? n : n.name, c = [], s;
      switch (u) {
        case "webnn":
          if (u = "WEBNN", et(e, "session.disable_quant_qdq", "1", a), et(e, "session.disable_qdq_constant_folding", "1", a), typeof n != "string") {
            let m = n?.deviceType;
            m && et(e, "deviceType", m, a);
          }
          break;
        case "webgpu":
          if (u = "JS", typeof n != "string") {
            let m = n;
            if (m?.preferredLayout) {
              if (m.preferredLayout !== "NCHW" && m.preferredLayout !== "NHWC") throw new Error(`preferredLayout must be either 'NCHW' or 'NHWC': ${m.preferredLayout}`);
              et(e, "preferredLayout", m.preferredLayout, a);
            }
          }
          break;
        case "wasm":
        case "cpu":
          continue;
        default:
          throw new Error(`not supported execution provider: ${u}`);
      }
      let l = c.length, w = 0, d = 0;
      if (l > 0) {
        w = fe()._malloc(l * fe().PTR_SIZE), a.push(w), d = fe()._malloc(l * fe().PTR_SIZE), a.push(d);
        for (let m = 0; m < l; m++) fe().setValue(w + m * fe().PTR_SIZE, c[m][0], "*"), fe().setValue(d + m * fe().PTR_SIZE, c[m][1], "*");
      }
      let p;
      if (s === void 0) {
        let m = Pe(u, a);
        p = await fe()._OrtAppendExecutionProvider(e, m, w, d, l);
      }
      p !== 0 && ne(`Can't append execution provider: ${u}.`);
    }
  }, Qn = async (e) => {
    let t = fe(), a = 0, o = [], n = e || {};
    fn(n);
    try {
      let u = ln(n.graphOptimizationLevel ?? "all"), c = un(n.executionMode ?? "sequential"), s = typeof n.logId == "string" ? Pe(n.logId, o) : 0, l = n.logSeverityLevel ?? 2;
      if (!Number.isInteger(l) || l < 0 || l > 4) throw new Error(`log severity level is not valid: ${l}`);
      let w = n.logVerbosityLevel ?? 0;
      if (!Number.isInteger(w) || w < 0 || w > 4) throw new Error(`log verbosity level is not valid: ${w}`);
      let d = typeof n.optimizedModelFilePath == "string" ? Pe(n.optimizedModelFilePath, o) : 0;
      if (a = t._OrtCreateSessionOptions(u, !!n.enableCpuMemArena, !!n.enableMemPattern, c, !!n.enableProfiling, 0, s, l, w, d), a === 0 && ne("Can't create session options."), n.executionProviders && await cn(a, n, o), n.enableGraphCapture !== void 0) {
        if (typeof n.enableGraphCapture != "boolean") throw new Error(`enableGraphCapture must be a boolean value: ${n.enableGraphCapture}`);
        et(a, "enableGraphCapture", n.enableGraphCapture.toString(), o);
      }
      if (n.freeDimensionOverrides) for (let [p, m] of Object.entries(n.freeDimensionOverrides)) {
        if (typeof p != "string") throw new Error(`free dimension override name must be a string: ${p}`);
        if (typeof m != "number" || !Number.isInteger(m) || m < 0) throw new Error(`free dimension override value must be a non-negative integer: ${m}`);
        let g = Pe(p, o);
        t._OrtAddFreeDimensionOverride(a, g, m) !== 0 && ne(`Can't set a free dimension override: ${p} - ${m}.`);
      }
      return n.extra !== void 0 && jt(n.extra, "", /* @__PURE__ */ new WeakSet(), (p, m) => {
        et(a, p, m, o);
      }), [a, o];
    } catch (u) {
      throw a !== 0 && t._OrtReleaseSessionOptions(a) !== 0 && ne("Can't release session options."), o.forEach((c) => t._free(c)), u;
    }
  };
}), ct, Dt, ht, Jn, Kn, Vr, zr, eo, to = ee(() => {
  "use strict";
  ct = (e) => {
    switch (e) {
      case "int8":
        return 3;
      case "uint8":
        return 2;
      case "bool":
        return 9;
      case "int16":
        return 5;
      case "uint16":
        return 4;
      case "int32":
        return 6;
      case "uint32":
        return 12;
      case "float16":
        return 10;
      case "float32":
        return 1;
      case "float64":
        return 11;
      case "string":
        return 8;
      case "int64":
        return 7;
      case "uint64":
        return 13;
      case "int4":
        return 22;
      case "uint4":
        return 21;
      default:
        throw new Error(`unsupported data type: ${e}`);
    }
  }, Dt = (e) => {
    switch (e) {
      case 3:
        return "int8";
      case 2:
        return "uint8";
      case 9:
        return "bool";
      case 5:
        return "int16";
      case 4:
        return "uint16";
      case 6:
        return "int32";
      case 12:
        return "uint32";
      case 10:
        return "float16";
      case 1:
        return "float32";
      case 11:
        return "float64";
      case 8:
        return "string";
      case 7:
        return "int64";
      case 13:
        return "uint64";
      case 22:
        return "int4";
      case 21:
        return "uint4";
      default:
        throw new Error(`unsupported data type: ${e}`);
    }
  }, ht = (e, t) => {
    let a = [-1, 4, 1, 1, 2, 2, 4, 8, -1, 1, 2, 8, 4, 8, -1, -1, -1, -1, -1, -1, -1, 0.5, 0.5][e], o = typeof t == "number" ? t : t.reduce((n, u) => n * u, 1);
    return a > 0 ? Math.ceil(o * a) : void 0;
  }, Jn = (e) => {
    switch (e) {
      case "float16":
        return typeof Float16Array < "u" ? Float16Array : Uint16Array;
      case "float32":
        return Float32Array;
      case "uint8":
        return Uint8Array;
      case "int8":
        return Int8Array;
      case "uint16":
        return Uint16Array;
      case "int16":
        return Int16Array;
      case "int32":
        return Int32Array;
      case "bool":
        return Uint8Array;
      case "float64":
        return Float64Array;
      case "uint32":
        return Uint32Array;
      case "int64":
        return BigInt64Array;
      case "uint64":
        return BigUint64Array;
      default:
        throw new Error(`unsupported type: ${e}`);
    }
  }, Kn = (e) => {
    switch (e) {
      case "verbose":
        return 0;
      case "info":
        return 1;
      case "warning":
        return 2;
      case "error":
        return 3;
      case "fatal":
        return 4;
      default:
        throw new Error(`unsupported logging level: ${e}`);
    }
  }, Vr = (e) => e === "float32" || e === "float16" || e === "int32" || e === "int64" || e === "uint32" || e === "uint8" || e === "bool" || e === "uint4" || e === "int4", zr = (e) => e === "float32" || e === "float16" || e === "int32" || e === "int64" || e === "uint32" || e === "uint64" || e === "int8" || e === "uint8" || e === "bool" || e === "uint4" || e === "int4", eo = (e) => {
    switch (e) {
      case "none":
        return 0;
      case "cpu":
        return 1;
      case "cpu-pinned":
        return 2;
      case "texture":
        return 3;
      case "gpu-buffer":
        return 4;
      case "ml-tensor":
        return 5;
      default:
        throw new Error(`unsupported data location: ${e}`);
    }
  };
}), zt, Hr = ee(() => {
  "use strict";
  Dr(), zt = async (e) => {
    if (typeof e == "string") {
      let t = await fetch(e);
      if (!t.ok) throw new Error(`failed to load external data file: ${e}`);
      let a = t.headers.get("Content-Length"), o = a ? parseInt(a, 10) : 0;
      if (o < 1073741824) return new Uint8Array(await t.arrayBuffer());
      {
        if (!t.body) throw new Error(`failed to load external data file: ${e}, no response body.`);
        let n = t.body.getReader(), u;
        try {
          u = new ArrayBuffer(o);
        } catch (s) {
          if (s instanceof RangeError) {
            let l = Math.ceil(o / 65536);
            u = new WebAssembly.Memory({ initial: l, maximum: l }).buffer;
          } else throw s;
        }
        let c = 0;
        for (; ; ) {
          let { done: s, value: l } = await n.read();
          if (s) break;
          let w = l.byteLength;
          new Uint8Array(u, c, w).set(l), c += w;
        }
        return new Uint8Array(u, 0, o);
      }
    } else return e instanceof Blob ? new Uint8Array(await e.arrayBuffer()) : e instanceof Uint8Array ? e : new Uint8Array(e);
  };
}), hn, qr, Zr, tt, dn, Ar, Wt, Yr, Xr, vt, pn, rt, ro, ao, Mr, Qr, Jr, Kr, no = ee(() => {
  "use strict";
  Qe(), Es(), Ts(), to(), mt(), Wr(), Hr(), hn = (e, t) => {
    fe()._OrtInit(e, t) !== 0 && ne("Can't initialize onnxruntime.");
  }, qr = async (e) => {
    hn(e.wasm.numThreads, Kn(e.logLevel));
  }, Zr = async (e, t) => {
    fe().asyncInit?.();
    let a = e.webgpu.adapter;
    if (t === "webgpu") {
      if (typeof navigator > "u" || !navigator.gpu) throw new Error("WebGPU is not supported in current environment");
      if (a) {
        if (typeof a.limits != "object" || typeof a.features != "object" || typeof a.requestDevice != "function") throw new Error("Invalid GPU adapter set in `env.webgpu.adapter`. It must be a GPUAdapter object.");
      } else {
        let o = e.webgpu.powerPreference;
        if (o !== void 0 && o !== "low-power" && o !== "high-performance") throw new Error(`Invalid powerPreference setting: "${o}"`);
        let n = e.webgpu.forceFallbackAdapter;
        if (n !== void 0 && typeof n != "boolean") throw new Error(`Invalid forceFallbackAdapter setting: "${n}"`);
        if (a = await navigator.gpu.requestAdapter({ powerPreference: o, forceFallbackAdapter: n }), !a) throw new Error('Failed to get GPU adapter. You may need to enable flag "--enable-unsafe-webgpu" if you are using Chrome.');
      }
    }
    if (t === "webnn" && (typeof navigator > "u" || !navigator.ml)) throw new Error("WebNN is not supported in current environment");
  }, tt = /* @__PURE__ */ new Map(), dn = (e) => {
    let t = fe(), a = t.stackSave();
    try {
      let o = t.PTR_SIZE, n = t.stackAlloc(2 * o);
      t._OrtGetInputOutputCount(e, n, n + o) !== 0 && ne("Can't get session input/output count.");
      let u = o === 4 ? "i32" : "i64";
      return [Number(t.getValue(n, u)), Number(t.getValue(n + o, u))];
    } finally {
      t.stackRestore(a);
    }
  }, Ar = (e, t) => {
    let a = fe(), o = a.stackSave(), n = 0;
    try {
      let u = a.PTR_SIZE, c = a.stackAlloc(2 * u);
      a._OrtGetInputOutputMetadata(e, t, c, c + u) !== 0 && ne("Can't get session input/output metadata.");
      let s = Number(a.getValue(c, "*"));
      n = Number(a.getValue(c + u, "*"));
      let l = a.HEAP32[n / 4];
      if (l === 0) return [s, 0];
      let w = a.HEAPU32[n / 4 + 1], d = [];
      for (let p = 0; p < w; p++) {
        let m = Number(a.getValue(n + 8 + p * u, "*"));
        d.push(m !== 0 ? a.UTF8ToString(m) : Number(a.getValue(n + 8 + (p + w) * u, "*")));
      }
      return [s, l, d];
    } finally {
      a.stackRestore(o), n !== 0 && a._OrtFree(n);
    }
  }, Wt = (e) => {
    let t = fe(), a = t._malloc(e.byteLength);
    if (a === 0) throw new Error(`Can't create a session. failed to allocate a buffer of size ${e.byteLength}.`);
    return t.HEAPU8.set(e, a), [a, e.byteLength];
  }, Yr = async (e, t) => {
    let a, o, n = fe();
    Array.isArray(e) ? [a, o] = e : e.buffer === n.HEAPU8.buffer ? [a, o] = [e.byteOffset, e.byteLength] : [a, o] = Wt(e);
    let u = 0, c = 0, s = 0, l = [], w = [], d = [];
    try {
      if ([c, l] = await Qn(t), t?.externalData && n.mountExternalData) {
        let E = [];
        for (let k of t.externalData) {
          let D = typeof k == "string" ? k : k.path, b = typeof k == "string" ? k : k.data;
          E.push(zt(b).then((I) => {
            n.mountExternalData(D, I);
          }));
        }
        await Promise.all(E);
      }
      for (let E of t?.executionProviders ?? []) if ((typeof E == "string" ? E : E.name) === "webnn") {
        if (n.shouldTransferToMLTensor = !1, typeof E != "string") {
          let k = E, D = k?.context, b = k?.gpuDevice, I = k?.deviceType, F = k?.powerPreference;
          D ? n.currentContext = D : b ? n.currentContext = await n.webnnCreateMLContext(b) : n.currentContext = await n.webnnCreateMLContext({ deviceType: I, powerPreference: F });
        } else n.currentContext = await n.webnnCreateMLContext();
        break;
      }
      u = await n._OrtCreateSession(a, o, c), n.webgpuOnCreateSession?.(u), u === 0 && ne("Can't create a session."), n.jsepOnCreateSession?.(), n.currentContext && (n.webnnRegisterMLContext(u, n.currentContext), n.currentContext = void 0, n.shouldTransferToMLTensor = !0);
      let [p, m] = dn(u), g = !!t?.enableGraphCapture, A = [], C = [], L = [], M = [], O = [];
      for (let E = 0; E < p; E++) {
        let [k, D, b] = Ar(u, E);
        k === 0 && ne("Can't get an input name."), w.push(k);
        let I = n.UTF8ToString(k);
        A.push(I), L.push(D === 0 ? { name: I, isTensor: !1 } : { name: I, isTensor: !0, type: Dt(D), shape: b });
      }
      for (let E = 0; E < m; E++) {
        let [k, D, b] = Ar(u, E + p);
        k === 0 && ne("Can't get an output name."), d.push(k);
        let I = n.UTF8ToString(k);
        C.push(I), M.push(D === 0 ? { name: I, isTensor: !1 } : { name: I, isTensor: !0, type: Dt(D), shape: b });
      }
      return tt.set(u, [u, w, d, null, g, !1]), [u, A, C, L, M];
    } catch (p) {
      throw w.forEach((m) => n._OrtFree(m)), d.forEach((m) => n._OrtFree(m)), s !== 0 && n._OrtReleaseBinding(s) !== 0 && ne("Can't release IO binding."), u !== 0 && n._OrtReleaseSession(u) !== 0 && ne("Can't release session."), p;
    } finally {
      n._free(a), c !== 0 && n._OrtReleaseSessionOptions(c) !== 0 && ne("Can't release session options."), l.forEach((p) => n._free(p)), n.unmountExternalData?.();
    }
  }, Xr = (e) => {
    let t = fe(), a = tt.get(e);
    if (!a) throw new Error(`cannot release session. invalid session id: ${e}`);
    let [o, n, u, c, s] = a;
    c && (s && t._OrtClearBoundOutputs(c.handle) !== 0 && ne("Can't clear bound outputs."), t._OrtReleaseBinding(c.handle) !== 0 && ne("Can't release IO binding.")), t.jsepOnReleaseSession?.(e), t.webnnOnReleaseSession?.(e), t.webgpuOnReleaseSession?.(e), n.forEach((l) => t._OrtFree(l)), u.forEach((l) => t._OrtFree(l)), t._OrtReleaseSession(o) !== 0 && ne("Can't release session."), tt.delete(e);
  }, vt = /* @__PURE__ */ new Map(), pn = 1, rt = /* @__PURE__ */ new Map(), ro = (e) => {
    let t = fe(), a = t._malloc(e.byteLength);
    if (a === 0) throw new Error(`Can't create a LoRA adapter. failed to allocate a buffer of size ${e.byteLength}.`);
    try {
      t.HEAPU8.set(e, a);
      let o = t._OrtCreateLoraAdapter(a, e.byteLength);
      o === 0 && ne("Can't create a LoRA adapter.");
      let n = pn++;
      return vt.set(n, o), n;
    } finally {
      t._free(a);
    }
  }, ao = (e) => {
    let t = fe(), a = vt.get(e);
    if (a === void 0) throw new Error(`cannot release LoRA adapter. invalid adapter id: ${e}`);
    if (rt.has(e)) throw new Error(`cannot release LoRA adapter. the adapter is used by a run in progress. adapter id: ${e}`);
    t._OrtReleaseLoraAdapter(a) !== 0 && ne("Can't release LoRA adapter."), vt.delete(e);
  }, Mr = async (e, t, a, o, n, u, c = !1) => {
    if (!e) {
      t.push(0);
      return;
    }
    let s = fe(), l = s.PTR_SIZE, w = e[0], d = e[1], p = e[3], m = p, g, A;
    if (w === "string" && (p === "gpu-buffer" || p === "ml-tensor")) throw new Error("String tensor is not supported on GPU.");
    if (c && p !== "gpu-buffer") throw new Error(`External buffer must be provided for input/output index ${u} when enableGraphCapture is true.`);
    if (p === "gpu-buffer") {
      let M = e[2].gpuBuffer;
      A = ht(ct(w), d);
      {
        let O = s.jsepRegisterBuffer;
        if (!O) throw new Error('Tensor location "gpu-buffer" is not supported without using WebGPU.');
        g = O(o, u, M, A);
      }
    } else if (p === "ml-tensor") {
      let M = e[2].mlTensor;
      A = ht(ct(w), d);
      let O = s.webnnRegisterMLTensor;
      if (!O) throw new Error('Tensor location "ml-tensor" is not supported without using WebNN.');
      g = O(o, M, ct(w), d);
    } else {
      let M = e[2];
      if (Array.isArray(M)) {
        A = l * M.length, g = s._malloc(A), a.push(g);
        for (let O = 0; O < M.length; O++) {
          if (typeof M[O] != "string") throw new TypeError(`tensor data at index ${O} is not a string`);
          s.setValue(g + O * l, Pe(M[O], a), "*");
        }
      } else {
        let O = s.webnnIsGraphInput, E = s.webnnIsGraphOutput;
        if (w !== "string" && O && E) {
          let k = s.UTF8ToString(n);
          if (O(o, k) || E(o, k)) {
            let D = ct(w);
            A = ht(D, d), m = "ml-tensor";
            let b = s.webnnCreateTemporaryTensor, I = s.webnnUploadTensor;
            if (!b || !I) throw new Error('Tensor location "ml-tensor" is not supported without using WebNN.');
            let F = await b(o, D, d);
            I(F, new Uint8Array(M.buffer, M.byteOffset, M.byteLength)), g = F;
          } else A = M.byteLength, g = s._malloc(A), a.push(g), s.HEAPU8.set(new Uint8Array(M.buffer, M.byteOffset, A), g);
        } else A = M.byteLength, g = s._malloc(A), a.push(g), s.HEAPU8.set(new Uint8Array(M.buffer, M.byteOffset, A), g);
      }
    }
    let C = s.stackSave(), L = s.stackAlloc(4 * d.length);
    try {
      d.forEach((O, E) => s.setValue(L + E * l, O, l === 4 ? "i32" : "i64"));
      let M = s._OrtCreateTensor(ct(w), g, A, L, d.length, eo(m));
      M === 0 && ne(`Can't create tensor for input/output. session=${o}, index=${u}.`), t.push(M);
    } finally {
      s.stackRestore(C);
    }
  }, Qr = async (e, t, a, o, n, u, c = []) => {
    let s = fe(), l = s.PTR_SIZE, w = tt.get(e);
    if (!w) throw new Error(`cannot run inference. invalid session id: ${e}`);
    let d = w[0], p = w[1], m = w[2], g = w[3], A = w[4], C = w[5], L = [];
    if (c.length > 0) {
      if (g) throw new Error("LoRA adapters are not supported for a session that uses IO binding, e.g. when an output is preferred to be on GPU, or when the WebNN execution provider produces an output.");
      for (let _ of c) {
        let W = vt.get(_);
        if (W === void 0) throw new Error(`cannot run inference. invalid LoRA adapter id: ${_}`);
        L.push(W);
      }
    }
    let M = t.length, O = o.length, E = 0, k = [], D = [], b = [], I = [], F = [], j = s.stackSave(), le = s.stackAlloc(M * l), S = s.stackAlloc(M * l), T = s.stackAlloc(O * l), $ = s.stackAlloc(O * l);
    try {
      for (let G of c) rt.set(G, (rt.get(G) ?? 0) + 1);
      [E, k] = Xn(u, L), dt("wasm prepareInputOutputTensor");
      for (let G = 0; G < M; G++) await Mr(a[G], D, I, e, p[t[G]], t[G], A);
      for (let G = 0; G < O; G++) await Mr(n[G], b, I, e, m[o[G]], M + o[G], A);
      pt("wasm prepareInputOutputTensor");
      for (let G = 0; G < M; G++) s.setValue(le + G * l, D[G], "*"), s.setValue(S + G * l, p[t[G]], "*");
      for (let G = 0; G < O; G++) s.setValue(T + G * l, b[G], "*"), s.setValue($ + G * l, m[o[G]], "*");
      s.jsepOnRunStart?.(d), s.webnnOnRunStart?.(d);
      let _;
      _ = await s._OrtRun(d, S, le, M, $, O, T, E), _ !== 0 && ne("failed to call OrtRun().");
      let W = [], te = [];
      dt("wasm ProcessOutputTensor");
      for (let G = 0; G < O; G++) {
        let de = Number(s.getValue(T + G * l, "*"));
        if (de === b[G] || F.includes(b[G])) {
          W.push(n[G]), de !== b[G] && s._OrtReleaseTensor(de) !== 0 && ne("Can't release tensor.");
          continue;
        }
        let Re = s.stackSave(), ie = s.stackAlloc(4 * l), ke = !1, V, Z = 0;
        try {
          s._OrtGetTensorData(de, ie, ie + l, ie + 2 * l, ie + 3 * l) !== 0 && ne(`Can't access output tensor data on index ${G}.`);
          let R = l === 4 ? "i32" : "i64", z = Number(s.getValue(ie, R));
          Z = s.getValue(ie + l, "*");
          let pe = s.getValue(ie + l * 2, "*"), Me = Number(s.getValue(ie + l * 3, R)), me = [];
          for (let ue = 0; ue < Me; ue++) me.push(Number(s.getValue(pe + ue * l, R)));
          s._OrtFree(pe) !== 0 && ne("Can't free memory for tensor dims.");
          let ge = me.reduce((ue, ce) => ue * ce, 1);
          V = Dt(z);
          let J = g?.outputPreferredLocations[o[G]];
          if (V === "string") {
            if (J === "gpu-buffer" || J === "ml-tensor") throw new Error("String tensor is not supported on GPU.");
            let ue = [];
            for (let ce = 0; ce < ge; ce++) {
              let be = s.getValue(Z + ce * l, "*"), x = s.getValue(Z + (ce + 1) * l, "*"), B = ce === ge - 1 ? void 0 : x - be;
              ue.push(s.UTF8ToString(be, B));
            }
            W.push([V, me, ue, "cpu"]);
          } else if (J === "gpu-buffer" && ge > 0) {
            let ue = s.jsepGetBuffer;
            if (!ue) throw new Error('preferredLocation "gpu-buffer" is not supported without using WebGPU.');
            let ce = ue(Z), be = ht(z, ge);
            if (be === void 0 || !Vr(V)) throw new Error(`Unsupported data type: ${V}`);
            ke = !0, W.push([V, me, { gpuBuffer: ce, download: s.jsepCreateDownloader(ce, be, V), dispose: () => {
              s._OrtReleaseTensor(de) !== 0 && ne("Can't release tensor.");
            } }, "gpu-buffer"]);
          } else if (J === "ml-tensor" && ge > 0) {
            let ue = s.webnnEnsureTensor, ce = s.webnnIsGraphInputOutputTypeSupported;
            if (!ue || !ce) throw new Error('preferredLocation "ml-tensor" is not supported without using WebNN.');
            if (ht(z, ge) === void 0 || !zr(V)) throw new Error(`Unsupported data type: ${V}`);
            if (!ce(e, V, !1)) throw new Error(`preferredLocation "ml-tensor" for ${V} output is not supported by current WebNN Context.`);
            let be = await ue(e, Z, z, me, !1);
            ke = !0, W.push([V, me, { mlTensor: be, download: s.webnnCreateMLTensorDownloader(Z, V), dispose: () => {
              s.webnnReleaseTensorId(Z), s._OrtReleaseTensor(de);
            } }, "ml-tensor"]);
          } else if (J === "ml-tensor-cpu-output" && ge > 0) {
            let ue = s.webnnCreateMLTensorDownloader(Z, V)(), ce = W.length;
            ke = !0, te.push((async () => {
              let be = [ce, await ue];
              return s.webnnReleaseTensorId(Z), s._OrtReleaseTensor(de), be;
            })()), W.push([V, me, [], "cpu"]);
          } else {
            let ue = Jn(V), ce = new ue(ge);
            new Uint8Array(ce.buffer, ce.byteOffset, ce.byteLength).set(s.HEAPU8.subarray(Z, Z + ce.byteLength)), W.push([V, me, ce, "cpu"]);
          }
        } finally {
          s.stackRestore(Re), V === "string" && Z && s._free(Z), ke || s._OrtReleaseTensor(de);
        }
      }
      g && !A && (s._OrtClearBoundOutputs(g.handle) !== 0 && ne("Can't clear bound outputs."), tt.set(e, [d, p, m, g, A, !1]));
      for (let [G, de] of await Promise.all(te)) W[G][2] = de;
      return pt("wasm ProcessOutputTensor"), W;
    } finally {
      s.webnnOnRunEnd?.(d), s.stackRestore(j), D.forEach((_) => s._OrtReleaseTensor(_)), b.forEach((_) => s._OrtReleaseTensor(_)), I.forEach((_) => s._free(_)), E !== 0 && s._OrtReleaseRunOptions(E), k.forEach((_) => s._free(_));
      for (let _ of c) {
        let W = rt.get(_) - 1;
        W === 0 ? rt.delete(_) : rt.set(_, W);
      }
    }
  }, Jr = (e) => {
    let t = fe(), a = tt.get(e);
    if (!a) throw new Error("invalid session id");
    let o = a[0], n = t._OrtEndProfiling(o);
    n === 0 && ne("Can't get an profile file name."), t._OrtFree(n);
  }, Kr = (e) => {
    let t = [];
    for (let a of e) {
      let o = a[2];
      !Array.isArray(o) && "buffer" in o && t.push(o.buffer);
    }
    return t;
  };
}), Ne, Ie, ft, At, Mt, Bt, Er, Nt, at, nt, mn, oo, io, so, lo, uo, fo, co, ho, po, ea = ee(() => {
  "use strict";
  Qe(), no(), mt(), Gr(), Hr(), Ne = () => !!he.wasm.proxy && typeof document < "u", ft = !1, At = !1, Mt = !1, Nt = /* @__PURE__ */ new Map(), at = (e, t) => {
    let a = Nt.get(e);
    a ? a.push(t) : Nt.set(e, [t]);
  }, nt = () => {
    if (ft || !At || Mt || !Ie) throw new Error("worker not ready");
  }, mn = (e) => {
    switch (e.data.type) {
      case "init-wasm":
        ft = !1, e.data.err ? (Mt = !0, Er[1](e.data.err)) : (At = !0, Er[0]()), Bt && (URL.revokeObjectURL(Bt), Bt = void 0);
        break;
      case "init-ep":
      case "copy-from":
      case "create":
      case "release":
      case "run":
      case "end-profiling": {
        let t = Nt.get(e.data.type);
        e.data.err ? t.shift()[1](e.data.err) : t.shift()[0](e.data.out);
        break;
      }
      default:
    }
  }, oo = async () => {
    if (!At) {
      if (ft) throw new Error("multiple calls to 'initWasm()' detected.");
      if (Mt) throw new Error("previous call to 'initWasm()' failed.");
      if (ft = !0, Ne()) return new Promise((e, t) => {
        Ie?.terminate(), Zn().then(([a, o]) => {
          try {
            Ie = o, Ie.onerror = (u) => t(u), Ie.onmessage = mn, Er = [e, t];
            let n = { type: "init-wasm", in: he };
            !n.in.wasm.wasmPaths && (a || Lr) && (n.in.wasm.wasmPaths = { wasm: new URL("ort-wasm-simd-threaded.wasm", self.location.href).href }), Ie.postMessage(n), Bt = a;
          } catch (n) {
            t(n);
          }
        }, t);
      });
      try {
        await jr(he.wasm), await qr(he), At = !0;
      } catch (e) {
        throw Mt = !0, e;
      } finally {
        ft = !1;
      }
    }
  }, io = async (e) => {
    if (Ne()) return nt(), new Promise((t, a) => {
      at("init-ep", [t, a]);
      let o = { type: "init-ep", in: { epName: e, env: he } };
      Ie.postMessage(o);
    });
    await Zr(he, e);
  }, so = async (e) => Ne() ? (nt(), new Promise((t, a) => {
    at("copy-from", [t, a]);
    let o = { type: "copy-from", in: { buffer: e } };
    Ie.postMessage(o, [e.buffer]);
  })) : Wt(e), lo = async (e, t) => {
    if (Ne()) {
      if (t?.preferredOutputLocation) throw new Error('session option "preferredOutputLocation" is not supported for proxy.');
      return nt(), new Promise((a, o) => {
        at("create", [a, o]);
        let n = { type: "create", in: { model: e, options: { ...t } } }, u = [];
        e instanceof Uint8Array && u.push(e.buffer), Ie.postMessage(n, u);
      });
    } else return Yr(e, t);
  }, uo = async (e) => {
    if (Ne()) return nt(), new Promise((t, a) => {
      at("release", [t, a]);
      let o = { type: "release", in: e };
      Ie.postMessage(o);
    });
    Xr(e);
  }, fo = async (e) => {
    if (Ne()) throw new Error("LoRA adapter is not supported for proxy.");
    let t = typeof e == "string" ? await zt(e) : e;
    return ro(t);
  }, co = async (e) => {
    if (Ne()) throw new Error("LoRA adapter is not supported for proxy.");
    ao(e);
  }, ho = async (e, t, a, o, n, u, c) => {
    if (Ne()) {
      if (c.length > 0) throw new Error("LoRA adapter is not supported for proxy.");
      if (a.some((s) => s[3] !== "cpu")) throw new Error("input tensor on GPU is not supported for proxy.");
      if (n.some((s) => s)) throw new Error("pre-allocated output tensor is not supported for proxy.");
      return nt(), new Promise((s, l) => {
        at("run", [s, l]);
        let w = a, d = { type: "run", in: { sessionId: e, inputIndices: t, inputs: w, outputIndices: o, options: u } };
        Ie.postMessage(d, Kr(w));
      });
    } else return Qr(e, t, a, o, n, u, c);
  }, po = async (e) => {
    if (Ne()) return nt(), new Promise((t, a) => {
      at("end-profiling", [t, a]);
      let o = { type: "end-profiling", in: e };
      Ie.postMessage(o);
    });
    Jr(e);
  };
}), ta, mo = ee(() => {
  "use strict";
  Qe(), ea(), ta = class {
    async loadAdapter(e) {
      Ye(), this.adapterId = await fo(e), Xe();
    }
    async dispose() {
      return co(this.adapterId);
    }
  };
}), Tr, wn, wo, xs = ee(() => {
  "use strict";
  Qe(), mo(), ea(), to(), Dr(), Hr(), Tr = (e, t) => {
    switch (e.location) {
      case "cpu":
        return [e.type, e.dims, e.data, "cpu"];
      case "gpu-buffer":
        return [e.type, e.dims, { gpuBuffer: e.gpuBuffer }, "gpu-buffer"];
      case "ml-tensor":
        return [e.type, e.dims, { mlTensor: e.mlTensor }, "ml-tensor"];
      default:
        throw new Error(`invalid data location: ${e.location} for ${t()}`);
    }
  }, wn = (e) => {
    switch (e[3]) {
      case "cpu":
        return new Be(e[0], e[2], e[1]);
      case "gpu-buffer": {
        let t = e[0];
        if (!Vr(t)) throw new Error(`not supported data type: ${t} for deserializing GPU tensor`);
        let { gpuBuffer: a, download: o, dispose: n } = e[2];
        return Be.fromGpuBuffer(a, { dataType: t, dims: e[1], download: o, dispose: n });
      }
      case "ml-tensor": {
        let t = e[0];
        if (!zr(t)) throw new Error(`not supported data type: ${t} for deserializing MLTensor tensor`);
        let { mlTensor: a, download: o, dispose: n } = e[2];
        return Be.fromMLTensor(a, { dataType: t, dims: e[1], download: o, dispose: n });
      }
      default:
        throw new Error(`invalid data location: ${e[3]}`);
    }
  }, wo = class {
    async fetchModelAndCopyToWasmMemory(e) {
      return so(await zt(e));
    }
    async loadModel(e, t) {
      Ye();
      let a;
      typeof e == "string" ? a = await this.fetchModelAndCopyToWasmMemory(e) : a = e, [this.sessionId, this.inputNames, this.outputNames, this.inputMetadata, this.outputMetadata] = await lo(a, t), Xe();
    }
    async dispose() {
      return uo(this.sessionId);
    }
    async run(e, t, a, o = []) {
      Ye();
      let n = o.map((g) => {
        if (!(g instanceof ta)) throw new Error("LoRA adapter was not created by the WebAssembly backend.");
        return g.adapterId;
      }), u = [], c = [];
      Object.entries(e).forEach((g) => {
        let A = g[0], C = g[1], L = this.inputNames.indexOf(A);
        if (L === -1) throw new Error(`invalid input '${A}'`);
        u.push(C), c.push(L);
      });
      let s = [], l = [];
      Object.entries(t).forEach((g) => {
        let A = g[0], C = g[1], L = this.outputNames.indexOf(A);
        if (L === -1) throw new Error(`invalid output '${A}'`);
        s.push(C), l.push(L);
      });
      let w = u.map((g, A) => Tr(g, () => `input "${this.inputNames[c[A]]}"`)), d = s.map((g, A) => g ? Tr(g, () => `output "${this.outputNames[l[A]]}"`) : null), p = await ho(this.sessionId, c, w, l, d, a, n), m = {};
      for (let g = 0; g < p.length; g++) m[this.outputNames[l[g]]] = s[g] ?? wn(p[g]);
      return Xe(), m;
    }
    startProfiling() {
    }
    endProfiling() {
      po(this.sessionId);
    }
  };
}), yo, Os = ee(() => {
  "use strict";
  yo = (e) => {
    if (e?.epContextDataRead) throw new Error('session option "epContextDataRead" is not supported by ONNX Runtime Web');
  };
}), go = {};
Vt(go, { OnnxruntimeWebAssemblyBackend: () => _r, initializeFlags: () => Ur, wasmBackend: () => bo });
var Ur, _r, bo, Rs = ee(() => {
  "use strict";
  Qe(), mo(), ea(), xs(), Os(), Ur = () => {
    (typeof he.wasm.initTimeout != "number" || he.wasm.initTimeout < 0) && (he.wasm.initTimeout = 0);
    let e = he.wasm.simd;
    if (typeof e != "boolean" && e !== void 0 && e !== "fixed" && e !== "relaxed" && (console.warn(`Property "env.wasm.simd" is set to unknown value "${e}". Reset it to \`false\` and ignore SIMD feature checking.`), he.wasm.simd = !1), typeof he.wasm.proxy != "boolean" && (he.wasm.proxy = !1), typeof he.wasm.trace != "boolean" && (he.wasm.trace = !1), typeof he.wasm.numThreads != "number" || !Number.isInteger(he.wasm.numThreads) || he.wasm.numThreads <= 0) if (typeof self < "u" && !self.crossOriginIsolated) he.wasm.numThreads = 1;
    else {
      let t = typeof navigator > "u" ? ns("node:os").cpus().length : navigator.hardwareConcurrency;
      he.wasm.numThreads = Math.min(4, Math.ceil((t || 1) / 2));
    }
  }, _r = class {
    async init(e) {
      Ur(), await oo(), await io(e);
    }
    async createInferenceSessionHandler(e, t) {
      yo(t);
      let a = new wo();
      return await a.loadModel(e, t), a;
    }
    async createLoraAdapterHandler(e) {
      let t = new ta();
      return await t.loadAdapter(e), t;
    }
  }, bo = new _r();
});
Qe();
Qe();
Qe();
var ks = "1.31.1";
{
  let e = (Rs(), kr(go)).wasmBackend;
  Gt("cpu", e, 10), Gt("wasm", e, 10);
}
Object.defineProperty(he.versions, "web", { value: ks, enumerable: !0 });
const Fr = {
  runtime: { url: "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/ort-wasm-simd-threaded.wasm", sha: "4b884c203b0fa48d057be3332c65513ff85aa3c5bddd6946acc0fab7ecda001d", size: 14848852 },
  // Depth Anything V2 Small, Apache 2.0
  model: { url: "https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/4472b7362082ad9968fee890ca0f1e5aca36b93d/onnx/model_quantized.onnx", sha: "fcf51f1b230362b28690bb9d1809bf0431f29cad20534e3f589bd7285547f20d", size: 27258801 }
}, Cs = Object.values(Fr).reduce((e, t) => e + t.size, 0);
function yn(e, t) {
  return new Promise((a, o) => {
    const n = indexedDB.open("glass-house-model", 1);
    n.onupgradeneeded = () => n.result.createObjectStore("kv"), n.onerror = () => o(n.error), n.onsuccess = () => {
      const u = n.result.transaction("kv", e), c = t(u.objectStore("kv"));
      u.oncomplete = () => (n.result.close(), a(c.result)), u.onerror = u.onabort = () => (n.result.close(), o(u.error));
    };
  });
}
async function gn(e, t) {
  const { url: a, sha: o, size: n } = Fr[e], u = await yn("readonly", (d) => d.get(o)).catch(() => {
  });
  if (u?.length === n) return u;
  const c = () => new Error("The measuring model could not be downloaded. Check the internet connection and try again."), s = e === "model" ? Fr.runtime.size : 0, l = new Uint8Array(n);
  let w = 0;
  try {
    const d = await fetch(a, { credentials: "omit", referrerPolicy: "no-referrer" });
    if (!d.ok) throw c();
    for (const p = d.body.getReader(); ; ) {
      const { done: m, value: g } = await p.read();
      if (m) break;
      if (w + g.length > n) throw c();
      l.set(g, w), w += g.length, t("Downloading the measuring model", Math.round((s + w) / Cs * 100));
    }
  } catch {
    throw c();
  }
  if (w !== n || Us(l) !== o) throw c();
  return await yn("readwrite", (d) => d.put(l, o)).catch(() => {
  }), l;
}
const xt = [];
for (let e = 2; xt.length < 64; e++) xt.every((t) => e % t) && xt.push(e);
const vo = (e) => (e - Math.floor(e)) * 2 ** 32 | 0, Ls = Int32Array.from(xt, (e) => vo(Math.cbrt(e)));
function Us(e) {
  const t = Int32Array.from(xt.slice(0, 8), (l) => vo(Math.sqrt(l))), a = new Int32Array(64), o = (l, w) => {
    for (let O = 0; O < 16; O++, w += 4) a[O] = l[w] << 24 | l[w + 1] << 16 | l[w + 2] << 8 | l[w + 3];
    for (let O = 16; O < 64; O++) {
      const E = a[O - 15], k = a[O - 2];
      a[O] = a[O - 16] + a[O - 7] + ((E >>> 7 | E << 25) ^ (E >>> 18 | E << 14) ^ E >>> 3) + ((k >>> 17 | k << 15) ^ (k >>> 19 | k << 13) ^ k >>> 10) | 0;
    }
    let [d, p, m, g, A, C, L, M] = t;
    for (let O = 0; O < 64; O++) {
      const E = M + ((A >>> 6 | A << 26) ^ (A >>> 11 | A << 21) ^ (A >>> 25 | A << 7)) + (A & C ^ ~A & L) + Ls[O] + a[O] | 0, k = ((d >>> 2 | d << 30) ^ (d >>> 13 | d << 19) ^ (d >>> 22 | d << 10)) + (d & p ^ d & m ^ p & m) | 0;
      M = L, L = C, C = A, A = g + E | 0, g = m, m = p, p = d, d = E + k | 0;
    }
    [d, p, m, g, A, C, L, M].forEach((O, E) => t[E] = t[E] + O | 0);
  }, n = e.length & -64;
  for (let l = 0; l < n; l += 64) o(e, l);
  const u = e.length - n, c = new Uint8Array(u < 56 ? 64 : 128);
  c.set(e.subarray(n)), c[u] = 128;
  const s = new DataView(c.buffer);
  s.setUint32(c.length - 8, Math.floor(e.length / 2 ** 29)), s.setUint32(c.length - 4, e.length << 3);
  for (let l = 0; l < c.length; l += 64) o(c, l);
  return [...t].map((l) => (l >>> 0).toString(16).padStart(8, "0")).join("");
}
async function ze(e, t, a) {
  const o = await createImageBitmap(await (await fetch(e)).blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
  t ??= o.width, a ??= o.height;
  const n = new OffscreenCanvas(t, a), u = n.getContext("2d", { willReadFrequently: !0 });
  return u.imageSmoothingQuality = "high", u.drawImage(o, 0, 0, t, a), { w: t, h: a, d: u.getImageData(0, 0, t, a).data };
}
let Et;
async function _s(e, t, a = 518) {
  Et || (he.wasm.numThreads = 1, he.wasm.wasmBinary = (await gn("runtime", t)).buffer, Et = await Nr.create(await gn("model", t), { executionProviders: ["wasm"] }), t("Measuring distances"));
  const o = await ze(e), n = a / Math.min(o.w, o.h), u = Math.round(o.w * n / 14) * 14, c = Math.round(o.h * n / 14) * 14, s = await ze(e, u, c), l = new Float32Array(3 * u * c), w = [0.485, 0.456, 0.406], d = [0.229, 0.224, 0.225];
  for (let L = 0; L < u * c; L++) for (let M = 0; M < 3; M++) l[M * u * c + L] = (s.d[L * 4 + M] / 255 - w[M]) / d[M];
  const p = await Et.run({ [Et.inputNames[0]]: new Be("float32", l, [1, 3, c, u]) }), m = p[Et.outputNames[0]], [g, A] = m.dims.slice(-2);
  let C = 0;
  for (const L of m.data) L > C && (C = L);
  return { w: A, h: g, d: Float32Array.from(m.data, (L) => L / C) };
}
function se(e, t, a, o, n) {
  const u = new Float32Array(o * n);
  for (let c = 0; c < n; c++) {
    const s = Math.min(Math.max((c + 0.5) * a / n - 0.5, 0), a - 1), l = s | 0, w = Math.min(l + 1, a - 1), d = s - l;
    for (let p = 0; p < o; p++) {
      const m = Math.min(Math.max((p + 0.5) * t / o - 0.5, 0), t - 1), g = m | 0, A = Math.min(g + 1, t - 1), C = m - g;
      u[c * o + p] = (e[l * t + g] * (1 - C) + e[l * t + A] * C) * (1 - d) + (e[w * t + g] * (1 - C) + e[w * t + A] * C) * d;
    }
  }
  return u;
}
function Oe(e, t, a, o) {
  const n = new Float32Array(t * a), u = new Float32Array(t * a);
  for (let c = 0; c < a; c++) {
    let s = 0, l = 0;
    for (let w = 0; w < Math.min(o, t); w++)
      s += e[c * t + w], l++;
    for (let w = 0; w < t; w++)
      w + o < t && (s += e[c * t + w + o], l++), w - o - 1 >= 0 && (s -= e[c * t + w - o - 1], l--), n[c * t + w] = s / l;
  }
  for (let c = 0; c < t; c++) {
    let s = 0, l = 0;
    for (let w = 0; w < Math.min(o, a); w++)
      s += n[w * t + c], l++;
    for (let w = 0; w < a; w++)
      w + o < a && (s += n[(w + o) * t + c], l++), w - o - 1 >= 0 && (s -= n[(w - o - 1) * t + c], l--), u[w * t + c] = s / l;
  }
  return u;
}
const ye = (e, t, a, o) => Oe(Oe(e, t, a, o), t, a, o), Ce = (e, t, a, o) => Oe(e, t, a, o).map((u) => u > 1e-5 ? 1 : 0), Ge = (e, t, a, o) => Oe(e, t, a, o).map((u) => u > 1 - 1e-5 ? 1 : 0);
function Ze(e, t, a, o, n) {
  const u = [0, 1, 2].map(() => new Float32Array(a * o)), c = new Float32Array(a * o);
  for (const s of n) {
    const l = ye(t, a, o, s), w = [0, 1, 2].map((d) => ye(t.map((p, m) => p * e[d][m]), a, o, s));
    for (let d = 0; d < a * o; d++) {
      const p = Math.min(1, l[d] / 0.05) * (1 - c[d]);
      if (l[d] > 1e-6) {
        for (let m = 0; m < 3; m++) u[m][d] += w[m][d] / l[d] * p;
        c[d] += p;
      }
    }
  }
  for (let s = 0; s < a * o; s++) if (c[s] > 0) for (let l = 0; l < 3; l++) u[l][s] /= c[s];
  return u;
}
function Fs(e) {
  const { w: t, h: a, d: o } = e, n = [];
  for (let d = Math.round(a * 0.6); d < a; d += 4) for (let p = 0; p < t; p += 4) n.push([p / t, d / a, o[d * t + p]]);
  let u = { n: 0 }, c = 7;
  const s = () => (c = c * 16807 % 2147483647) / 2147483647, l = (d) => {
    let p = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
    for (const [m, g, A] of d) {
      const C = [m, g, 1, A];
      for (let L = 0; L < 3; L++) for (let M = 0; M < 4; M++) p[L][M] += C[L] * C[M];
    }
    for (let m = 0; m < 3; m++) {
      let g = m;
      for (let A = m; A < 3; A++) Math.abs(p[A][m]) > Math.abs(p[g][m]) && (g = A);
      if ([p[m], p[g]] = [p[g], p[m]], Math.abs(p[m][m]) < 1e-9) return;
      for (let A = 0; A < 3; A++) if (A !== m) {
        const C = p[A][m] / p[m][m];
        for (let L = m; L < 4; L++) p[A][L] -= C * p[m][L];
      }
    }
    return [0, 1, 2].map((m) => p[m][3] / p[m][m]);
  };
  for (let d = 0; d < 600; d++) {
    const p = l([0, 0, 0].map(() => n[s() * n.length | 0]));
    if (!p || p[1] < 0.3) continue;
    const m = n.filter(([g, A, C]) => Math.abs(p[0] * g + p[1] * A + p[2] - C) < 0.015);
    m.length > u.n && (u = { n: m.length, q: m });
  }
  const w = l(u.q);
  return { f: w, share: u.n / n.length, horizon: (d) => (-w[2] - w[0] * d) / w[1] };
}
async function Is(e, t, a = 0.012, o = 1) {
  const n = await ze(e), { w: u, h: c } = n, s = u >> 1, l = c >> 1, w = await ze(e, s, l), d = s * l, p = [0, 1, 2].map((x) => Float32Array.from({ length: d }, (B, P) => w.d[P * 4 + x] / 255)), m = se(t.d, t.w, t.h, s, l), g = Float32Array.from(m, (x) => x < a ? 1 : 0), A = new Float32Array(d), C = [];
  for (let x = 0; x < s; x++) g[x] && (A[x] = 1, C.push(x));
  for (; C.length; ) {
    const x = C.pop(), B = x % s;
    for (const P of [B && x - 1, B < s - 1 && x + 1, x - s, x + s]) P > 0 && P < d && g[P] && !A[P] && (A[P] = 1, C.push(P));
  }
  if (o < 1) {
    let x = 0;
    for (let P = 0; P < d; P++) A[P] && (x = P / s | 0);
    const B = Uint8Array.from(A);
    for (let P = 0; P < Math.min(d, o * l * s | 0); P++) if (g[P] && !B[P]) {
      const K = [P];
      B[P] = 1;
      for (let ve = 0; ve < K.length; ve++) {
        const ae = K[ve], Se = ae % s;
        for (const Te of [Se && ae - 1, Se < s - 1 && ae + 1, ae - s, ae + s]) Te > 0 && Te < d && g[Te] && !B[Te] && (B[Te] = 1, K.push(Te));
      }
      if ((P / s | 0) < x * 0.9 || K.length > d * 1e-3) for (const ve of K) A[ve] = 1;
    }
  }
  const L = Array.from(A).reduce((x, B, P) => B ? Math.max(x, P / s | 0) : x, 0);
  let M = Ge(A, s, l, 7);
  const O = ye(p[2].map((x, B) => Math.abs(x - 0)), s, l, 3);
  for (let x = 0; x < d; x++) Math.abs(p[2][x] - O[x]) > 0.02 && (M[x] = 0);
  if (M = Ge(M, s, l, 1), o < 1) {
    const x = M, B = [];
    M = new Float32Array(d);
    for (let P = 0; P < s * 12; P++) x[P] && !M[P] && (M[P] = 1, B.push(P));
    for (let P = 0; P < B.length; P++) {
      const K = B[P], ve = K % s;
      for (const ae of [ve && K - 1, ve < s - 1 && K + 1, K - s, K + s]) ae > 0 && ae < d && x[ae] && !M[ae] && (M[ae] = 1, B.push(ae));
    }
    for (let P = 0; P < 14; P++) {
      const K = Ze(p, M, s, l, [8, 24, 80, 300, 900]);
      let ve = 0;
      for (let ae = 0; ae < d; ae++) x[ae] && !M[ae] && Math.hypot(p[0][ae] - K[0][ae], p[1][ae] - K[1][ae], p[2][ae] - K[2][ae]) < 0.045 && (M[ae] = 1, ve++);
      if (ve < d * 5e-4) break;
    }
  }
  let E = Ze(p, M, s, l, [12, 50, 200, 600]);
  const k = Float32Array.from({ length: d }, (x, B) => Math.hypot(p[0][B] - E[0][B], p[1][B] - E[1][B], p[2][B] - E[2][B])), D = Ce(A, s, l, 9), b = Ce(A, s, l, o < 1 ? 150 : 60), I = new Float32Array(d);
  for (let x = 0; x < d; x++) I[x] = !A[x] && k[x] > 0.16 ? 1 : 0;
  const F = Ze(p, I, s, l, [4, 12, 40, 160]);
  let j = m;
  for (const x of [6]) {
    const B = new Float32Array(d);
    for (let P = 0; P < l; P++) for (let K = 0; K < s; K++) {
      let ve = 0;
      for (let ae = -x; ae <= x; ae += 3) for (let Se = -x; Se <= x; Se += 3) ve = Math.max(ve, m[Math.min(l - 1, Math.max(0, P + ae)) * s + Math.min(s - 1, Math.max(0, K + Se))]);
      B[P * s + K] = ve;
    }
    j = B;
  }
  const le = p[0].map((x, B) => x * 0.299 + p[1][B] * 0.587 + p[2][B] * 0.114), S = le.map((x, B) => x), T = Oe(le, s, l, 2), $ = ye(S.map((x, B) => Math.abs(x - T[B])), s, l, 7), _ = ye(le, s, l, 7), W = m.map((x, B) => {
    const P = Math.min(1, Math.max(0, (x / Math.max(j[B], 4e-3) - 0.45) / 0.25));
    return x > a ? P : 0;
  }), te = $.map((x, B) => Math.min(1, Math.max(0, (x / Math.max(_[B], 0.05) - 0.035) / 0.03))), G = ye(m, s, l, 4), de = ye(m, s, l, 12), Re = ye(m.map((x, B) => Math.abs(x - G[B])), s, l, 10), ie = Re.map((x, B) => Math.max(m[B] < 0.08 ? 1 : 0, Math.min(1, Math.max(0, (x / Math.max(de[B], 0.01) - 0.05) / 0.05)))), ke = Float32Array.from(ie);
  if (o < 1) {
    const x = ye(te, s, l, 26), B = ye(ie, s, l, 26);
    for (let P = 0; P < d; P++)
      te[P] = Math.max(te[P], Math.min(1, x[P] * 2.2)), ie[P] = Math.max(ie[P], Math.min(1, Math.max(0, (B[P] - 0.45) / 0.25)));
  }
  const V = new Int32Array(s).fill(-1);
  for (let x = 0; x < d; x++) A[x] && k[x] < 0.2 && (V[x % s] = x / s | 0);
  const Z = V.map((x, B) => {
    let P = -1;
    for (let K = Math.max(0, B - 8); K <= Math.min(s - 1, B + 8); K++) P = Math.max(P, V[K]);
    return P;
  }), R = (x) => se(x, s, l, u, c), z = E.map(R), pe = F.map(R), Me = R(D), me = R(b), ge = se(t.d, t.w, t.h, u, c), J = R(W), ue = R(o < 1 ? te.map((x, B) => x * ie[B]) : te), ce = R(Ge(A, s, l, 14)), be = new Float32Array(u * c);
  for (let x = 0; x < u * c; x++) {
    let B = 0, P = 0, K = 0;
    for (let Te = 0; Te < 3; Te++) {
      const Fe = z[Te][x] - pe[Te][x], wt = n.d[x * 4 + Te] / 255;
      B += (wt - pe[Te][x]) * Fe, P += Fe * Fe, K += (wt - z[Te][x]) ** 2;
    }
    let ve = Math.min(1, Math.max(0, (B / Math.max(P, 1e-4) - 0.08) / 0.84));
    const ae = Math.min(1, Math.max(0, o < 1 ? (0.32 - Math.sqrt(K)) / 0.18 : 1.6 - Math.sqrt(K) / 0.1)) * ue[x], Se = Math.max(Me[x] * (1 - J[x] * Math.min(1, Math.max(0, (ge[x] - 0.05) / 0.03))), Math.max(Me[x], me[x]) * ae);
    be[x] = ve * Se, ce[x] > 0.99 && (be[x] = 1), o < 1 && (be[x] *= Math.min(1, Math.max(0, (0.34 - Math.sqrt(K)) / 0.1))), o < 1 && (ge[x] > 0.08 || (x / u | 0) > L * 1.7) && (be[x] *= Math.min(1, Math.max(0, (Z[Math.min(s - 1, x % u >> 1)] * 2 + 12 - (x / u | 0)) / 8))), be[x] *= Math.min(1, Math.max(0, (L * 2 + 30 - (x / u | 0)) / 40));
  }
  return { W: u, H: c, a: be, S: E, w: s, h: l, full: n, d: m, busy: te, rough: ie, dist: k, ragged: ke, lowest: Z, top: L * 2 };
}
function Ss(e, t, a, o, n, u, c) {
  if (t.share < 0.3) {
    const g = [];
    for (let C = Math.round(e.h * 0.97); C < e.h; C++) for (let L = 0; L < e.w; L++) g.push(e.d[C * e.w + L]);
    g.sort((C, L) => C - L);
    const A = n * u / (o - c) * g[g.length >> 1];
    return bn(se(e.d.map((C) => Math.min(400, A / Math.max(C, A / 400))), e.w, e.h, a, o), a, u, c);
  }
  const s = 0.5, l = t.f[1] / o, w = 1 / (n * u * l), d = t.f[0] * s + t.f[1] * c / o + t.f[2], p = Math.max(0, -d), m = se(e.d.map((g) => Math.min(400, 1 / Math.max((d < 0 ? g + p * Math.min(1, g / p) : g - d) * w, 1 / 400))), e.w, e.h, a, o);
  return bn(m, a, u, c);
}
function bn(e, t, a, o) {
  for (let n = 0; n < o - 1; n++) {
    const u = 15 * a / (o - n);
    for (let c = n * t; c < (n + 1) * t; c++) e[c] > u && (e[c] = u);
  }
  return e;
}
const Ao = (e, t) => (e[t * 4] * 0.299 + e[t * 4 + 1] * 0.587 + e[t * 4 + 2] * 0.114) / 255, st = (e, t) => e[0][t] * 0.299 + e[1][t] * 0.587 + e[2][t] * 0.114, De = (e, t, a) => {
  const o = Math.min(1, Math.max(0, (e - t) / (a - t)));
  return o * o * (3 - 2 * o);
};
function Mo(e, t, a, o) {
  let n = e;
  for (const u of [1, 3, 5]) {
    const c = new Float32Array(a * o);
    for (let s = 0; s < o; s++) for (let l = 0; l < a; l++) {
      let w = 1;
      for (const d of [-u, 0, u]) for (const p of [-u, 0, u]) w = Math.min(w, n[Math.min(o - 1, Math.max(0, s + d)) * a + Math.min(a - 1, Math.max(0, l + p))]);
      c[s * a + l] = w;
    }
    n = c;
  }
  return ye(n, a, o, 10).map((u, c) => Math.min(t[c] * 0.55, Math.max(t[c] * 0.2, u)));
}
function $s(e) {
  const { W: t, H: a, w: o, h: n, S: u, full: c, d: s, busy: l, rough: w, dist: d, ragged: p } = e, m = o * n, g = t * a, A = [0, 1, 2].map((R) => se(Float32Array.from({ length: g }, (z, pe) => c.d[pe * 4 + R] / 255), t, a, o, n)), C = Float32Array.from({ length: m }, (R, z) => st(A, z)), L = Float32Array.from({ length: m }, (R, z) => st(u, z)), M = Mo(C, L, o, n);
  let O = Float32Array.from(se(e.a, t, a, o, n), (R) => R > 0.6 ? 1 : 0);
  const E = d.map((R, z) => R < (s[z] < 0.05 ? 0.085 : 0.06) && p[z] > 0.5 || R < 0.04 && l[z] > 0.9 ? 1 : 0);
  for (let R = 0, z = -1; R < 60; R++) {
    const pe = Ce(O, o, n, 8);
    let Me = 0;
    for (let me = 0; me < m; me++)
      pe[me] && E[me] && (O[me] = 1), Me += O[me];
    if (Me === z) break;
    z = Me;
  }
  const k = se(O, o, n, t, a);
  for (let R = 0; R < g; R++) k[R] = Math.max(e.a[R], k[R]);
  const D = ye(Ce(O, o, n, 7), o, n, 3).map((R, z) => p[z] > 0.5 || l[z] > 0.9 && O[z] ? R : 0), b = ye(se(k, t, a, o, n), o, n, 14), I = ye(Float32Array.from({ length: m }, (R, z) => l[z] * w[z] * Math.max(De(b[z], 0.06, 0.2), D[z])), o, n, 3), F = ye(I, o, n, 30);
  for (let R = 0; R < m; R++) (s[R] < 0.08 || Math.abs(C[R] - L[R]) < 0.07) && (I[R] = Math.max(I[R], De(F[R], 0.3, 0.5)));
  const j = se(I, o, n, t, a), le = se(M, o, n, t, a), S = se(L, o, n, t, a), T = new Float32Array(g);
  for (let R = 0; R < g; R++) T[R] = Math.min(1, Math.max(0, (S[R] - 0.015 - (c.d[R * 4] * 0.299 + c.d[R * 4 + 1] * 0.587 + c.d[R * 4 + 2] * 0.114) / 255) / Math.max(0.05, S[R] - 0.015 - le[R])));
  const $ = se(s, o, n, t, a), _ = Ge(T.map((R, z) => R > 0.4 && ($[z] > 0.08 || (z / t | 0) > e.top * 0.85) ? 1 : 0), t, a, 4), W = Oe(Ce(_, t, a, 4), t, a, 2), te = new Float32Array(g), G = Oe(Ce(k.map((R) => R > 0.3 ? 1 : 0), t, a, 3), t, a, 1), de = u.map((R) => se(R, o, n, t, a)), Re = new Float32Array(g), ie = new Float32Array(g);
  for (let R = 0; R < g; R++) {
    let z = 0;
    for (let pe = 0; pe < 3; pe++) z += (c.d[R * 4 + pe] / 255 - de[pe][R]) ** 2;
    Re[R] = Math.sqrt(z), ie[R] = De(Ao(c.d, R) - S[R], 0.035, 0.08);
  }
  const ke = Oe(Re, t, a, 2), V = Oe(Ce(Re.map((R) => R < 0.1 ? 1 : 0), t, a, 9), t, a, 3), Z = Oe(Ce(Ge(ie.map((R) => R > 0.4 ? 1 : 0), t, a, 3), t, a, 4), t, a, 1);
  for (let R = 0; R < g; R++) {
    const z = W[R] * De(T[R], 0.12, 0.38), pe = (1 - Math.max(T[R], z)) * Math.max(G[R], 1 - De($[R], 0.06, 0.1), (1 - De(T[R], 0.1, 0.25)) * (1 - De(ke[R], 0.035, 0.06)));
    te[R] = (e.a[R] * (1 - j[R]) + pe * j[R]) * V[R] * (1 - ie[R] * Z[R]);
  }
  return { ...e, a: te, Z: j, thick: W, soft: T };
}
function Eo(e, t = 0) {
  if (t <= -1) return e;
  const { W: a, H: o, w: n, h: u, S: c, full: s, lowest: l, d: w } = e, d = n * u, p = a * o, m = c.map((F) => se(F, n, u, a, o)), g = new Float32Array(p), A = new Float32Array(p), C = new Float32Array(p);
  for (let F = 0; F < p; F++) {
    const j = s.d[F * 4] / 255, le = s.d[F * 4 + 1] / 255, S = s.d[F * 4 + 2] / 255, T = j / Math.max(0.05, m[0][F]), $ = le / Math.max(0.05, m[1][F]), _ = S / Math.max(0.05, m[2][F]), W = Math.min(T, $, _);
    g[F] = W, A[F] = W > 0.62 - 0.2 * t && Math.max(T, $, _) - W < 0.3 ? 1 : 0, C[F] = S < le * 0.88 && le > j * (0.85 - 0.3 * Math.max(0, t)) && W < 0.9 ? 1 : 0;
  }
  const L = l.map((F, j) => Math.max(...l.subarray(Math.max(0, j - 60), j + 61))), M = ye(se(C, a, o, n, u), n, u, 14), O = se(ye(Float32Array.from({ length: d }, (F, j) => De(M[j], 0.1 - 0.07 * Math.max(0, t), 0.2 - 0.1 * Math.max(0, t)) * ((j / n | 0) < l[j % n] || w[j] < 0.08 && (j / n | 0) < e.top * 0.32 || t > 0 && (j / n | 0) < L[j % n] ? 1 : 0)), n, u, 2), n, u, a, o), E = Oe(Ce(A, a, o, 2), a, o, 1), k = Float32Array.from(e.a);
  let D = 0;
  for (let F = 0; F < p; F++) {
    if (O[F] < 0.02) continue;
    const j = Math.min(1, Math.max(0, (g[F] - 0.4 + 0.15 * t) / 0.5)) * E[F] * O[F];
    j > k[F] && (k[F] = j), k[F] > 0.96 && O[F] > 0.5 && (k[F] = 1), k[F] - e.a[F] > 0.01 && D++;
  }
  if (D < p * 2e-4) return e;
  const b = Oe(Ce(k.map((F) => F > 0.05 ? 1 : 0), a, o, 2), a, o, 1), I = se(Float32Array.from({ length: p }, (F, j) => g[j] < 0.5 && k[j] < 0.02 ? 1 - b[j] : 0), a, o, n, u).map((F) => F > 0.8 ? 1 : 0);
  return { ...e, a: k, fresh: O, edge: b, leaf: I };
}
function Ps(e, { twigs: t = 0, rim: a = 0 } = {}) {
  if (!t && !a) return e;
  const { W: o, H: n } = e, u = o * n, c = Float32Array.from(e.a);
  if (t) for (let s = 0; s < u; s++) {
    const l = Math.max(e.Z[s], e.fresh ? e.fresh[s] : 0);
    if (l < 0.01) continue;
    const w = 1 - c[s], d = t > 0 ? Math.min(1, w * (1 + 1.5 * t)) : w ** (1 - 2 * t);
    c[s] = 1 - (w + (d - w) * l);
  }
  if (a) {
    const s = Math.ceil(a * 3), l = Ce(Ge(c.map((d) => d < 0.5 ? 1 : 0), o, n, 6), o, n, 8), w = Oe(Ce(Ge(c.map((d) => d > 0.5 ? 1 : 0), o, n, 10), o, n, 10 + s), o, n, 1);
    for (let d = 0; d < u; d++) l[d] && (c[d] = Math.max(c[d], w[d] * Math.min(1, a * 3)));
  }
  return { ...e, a: c };
}
async function To(e, t) {
  const { W: a, H: o, w: n, h: u } = t, c = await ze(e, a, o), s = await ze(e, n, u), l = n * u, w = [0, 1, 2].map((M) => Float32Array.from({ length: l }, (O, E) => s.d[E * 4 + M] / 255)), d = Ge(Float32Array.from(se(t.a, a, o, n, u), (M) => M > 0.97 ? 1 : 0), n, u, 1), p = Ze(w, d, n, u, [3, 9, 30, 120, 500]), m = p.map((M) => se(M, n, u, a, o)), g = Ze(w, d, n, u, [90, 300, 900]);
  let A;
  if (t.Z) {
    const M = se(t.Z, a, o, n, u), O = se(t.a, a, o, n, u), E = se(t.thick, a, o, n, u), k = Float32Array.from({ length: l }, (b, I) => st(p, I));
    A = Ze(w, Float32Array.from({ length: l }, (b, I) => M[I] > 0.5 && O[I] < 0.45 && E[I] < 0.6 && st(w, I) < k[I] * 0.75 ? (1 - O[I]) ** 2 : 0), n, u, [5, 14, 50, 200, 700]);
    const D = Mo(Float32Array.from({ length: l }, (b, I) => st(w, I)), k, n, u);
    for (let b = 0; b < l; b++) {
      const I = D[b] / Math.max(0.02, st(A, b));
      for (let F = 0; F < 3; F++) A[F][b] = Math.min(1, A[F][b] * I);
    }
    A = A.map((b) => se(b, n, u, a, o));
  }
  const C = A && Oe(Ce(Ge(t.a.map((M) => M < 0.15 ? 1 : 0), a, o, 9), a, o, 9), a, o, 1), L = t.fresh && Ze(w, t.leaf, n, u, [4, 15, 50, 200]).map((M) => se(M, n, u, a, o));
  return { fg: (M) => [0, 1, 2].map((O) => {
    const E = 1 - t.a[M], k = Math.max(0, c.d[M * 4 + O] - t.a[M] * m[O][M] * 255) * Math.min(1, E / 0.03), D = L ? t.fresh[M] : 0, b = D && Math.min(k, L[O][M] * 344 * E) * t.edge[M] + k * (1 - t.edge[M]);
    if (!A) return k * (1 - D) + b * D;
    const I = t.thick[M] * De(t.soft[M], 0.3, 0.6), F = E * (A[O][M] * 255 * (1 - I) + Math.min(c.d[M * 4 + O], 255) * I), j = t.Z[M] * (1 - C[M]);
    return (k * (1 - j) + F * j) * (1 - D) + b * D;
  }), sky: g.map((M) => se(M, n, u, 320, 222)), full: c };
}
async function Bs(e, t) {
  const { W: a, H: o, w: n, h: u } = e, c = n * u, s = a * o, l = await ze(t, a, o), w = await ze(t, n, u), d = [0, 1, 2].map((T) => Float32Array.from({ length: c }, ($, _) => w.d[_ * 4 + T] / 255)), p = Ge(Float32Array.from(se(e.a, a, o, n, u), (T) => T > 0.97 ? 1 : 0), n, u, 12), m = Ze(d, p, n, u, [12, 40, 120, 500]), g = se(Float32Array.from({ length: c }, (T, $) => st(m, $)), n, u, a, o), A = new Float32Array(s);
  for (let T = 0; T < s; T++) A[T] = Ao(l.d, T) - g[T];
  const C = Oe(A, a, o, 1), L = se(e.d, n, u, a, o), M = Float32Array.from(e.a), O = new Float32Array(s), E = new Int32Array(a).fill(-1), k = new Float32Array(a);
  for (let T = 0; T < a; T++) for (let $ = 60; $ < o - 20; $++) {
    const _ = $ * a + T;
    if (e.a[_] > 0.25 || L[_ + 6 * a] < 0.06) continue;
    let W = 1;
    for (let te = 2; te < 18; te++) if (e.a[_ + te * a] > 0.2) {
      W = 0;
      break;
    }
    if (W) {
      E[T] = $;
      for (let te = 45; te > 1; te--) if (C[_ - te * a] > 0.045) {
        k[T] = te;
        break;
      }
      break;
    }
  }
  const D = (T, $, _) => {
    const W = [];
    for (let te = Math.max(0, T - $); te <= Math.min(a - 1, T + $); te++) E[te] >= 0 && Math.abs(E[te] - E[T]) < $ * 1.2 && W.push(_(te));
    return W.sort((te, G) => te - G), W.length ? W[W.length >> 1] : 0;
  };
  for (let T = 1; T < a; T++) if (E[T] < 0 && E[T - 1] >= 0) {
    let $ = T;
    for (; $ < a && E[$] < 0; ) $++;
    if ($ < a && $ - T < 50 && Math.abs(E[$] - E[T - 1]) < ($ - T + 6) * 0.8) for (let _ = T; _ < $; _++) E[_] = Math.round(E[T - 1] + (E[$] - E[T - 1]) * (_ - T + 1) / ($ - T + 1));
  }
  for (let T = 0; T < a; ) {
    if (E[T] < 0) {
      T++;
      continue;
    }
    let $ = T + 1;
    for (; $ < a && E[$] >= 0 && Math.abs(E[$] - E[$ - 1]) < 9; ) $++;
    if ($ - T < 110) for (let _ = T; _ < $; _++)
      E[_] = -1, k[_] = 0;
    T = $;
  }
  const b = k.map((T) => T);
  for (let T = 0; T < a; T++) if (E[T] >= 0 && !(k[T] > 3)) {
    const $ = [];
    for (let _ = Math.max(0, T - 45); _ <= Math.min(a - 1, T + 45); _++) k[_] > 3 && Math.abs(E[_] - E[T]) < 50 && $.push(k[_]);
    $.length > 25 && (b[T] = $.sort((_, W) => _ - W)[$.length >> 1]);
  }
  for (let T = 0; T < a; T++) if (E[T] >= 0) {
    const $ = D(T, 14, (_) => b[_]);
    if ($ < 4) continue;
    for (let _ = Math.max(0, E[T] - $ | 0); _ < E[T] + 3; _++) O[_ * a + T] = 1;
  }
  const I = Oe(O, a, o, 1), F = Float32Array.from(e.Z), j = Float32Array.from(e.thick), le = Float32Array.from(e.soft), S = Ce(e.a.map((T) => T < 0.7 ? 1 : 0), a, o, 6);
  for (let T = 0; T < s; T++) {
    const $ = Math.max(I[T], S[T] * De(C[T], 0.06, 0.12));
    M[T] *= 1 - $, $ > 0 && (F[T] *= 1 - $, j[T] = Math.max(j[T], $), le[T] = Math.max(le[T], $));
  }
  return { ...e, a: M, S: m, full: l, Z: F, thick: j, soft: le, cap: I, fresh: void 0 };
}
const Ae = 2560, Le = 1780, oe = Ae >> 1, we = Le >> 1, Ns = Ae * Le, qe = (e, t) => postMessage({ say: e, percent: t }), Ds = (e, t = 0, a = 1) => Math.min(a, Math.max(t, e)), xo = async (e) => {
  try {
    return await createImageBitmap(e);
  } catch {
    throw new Error("The browser cannot open this file. Save the photo as JPG or PNG.");
  }
}, ra = (e = Ae, t = Le) => {
  const a = new OffscreenCanvas(e, t), o = a.getContext("2d", { willReadFrequently: !0 });
  return o.imageSmoothingQuality = "high", [a, o];
}, Ot = (e, t = 0.95) => e.convertToBlob({ type: "image/jpeg", quality: t });
async function xr(e, t, a, o) {
  const [n, u] = ra(e, t), c = u.createImageData(e, t), s = c.data;
  for (let l = 0; l < e * t; l++) {
    const w = a(l);
    s[l * 4] = w[0], s[l * 4 + 1] = w[1], s[l * 4 + 2] = w[2], s[l * 4 + 3] = 255;
  }
  return u.putImageData(c, 0, 0), o ? n.convertToBlob({ type: o }) : Ot(n, 0.93);
}
async function Rt(e, t) {
  const a = URL.createObjectURL(e);
  try {
    return await t(a);
  } finally {
    URL.revokeObjectURL(a);
  }
}
async function Gs({ blob: e, at: t }) {
  const a = await xo(e), o = Math.max(Ae / a.width, Le / a.height), n = Ae / o, u = Le / o, [c, s] = ra();
  return s.drawImage(a, (a.width - n) * t, (a.height - u) * t, n, u, 0, 0, Ae, Le), { blob: await Ot(c), width: a.width, height: a.height, used: Math.round(n), over: n < a.width * 0.985 ? "x" : u < a.height * 0.985 ? "y" : "" };
}
async function vn(e) {
  const t = await Rt(e, (l) => ze(l, oe, we)), a = new Float32Array(oe * we);
  for (let l = 0; l < oe * we; l++) a[l] = Math.log(8 + t.d[l * 4] * 0.3 + t.d[l * 4 + 1] * 0.59 + t.d[l * 4 + 2] * 0.11);
  const o = ye(a, oe, we, 1), n = new Float32Array(oe * we), u = new Float32Array(oe * we), c = new Float32Array(oe * we);
  for (let l = 1; l < we - 1; l++) for (let w = 1; w < oe - 1; w++) {
    const d = l * oe + w, p = o[d + 1] - o[d - 1], m = o[d + oe] - o[d - oe];
    u[d] = p * p, c[d] = m * m, n[d] = Math.hypot(p, m);
  }
  const s = ye(n, oe, we, 20);
  for (let l = 0; l < oe * we; l++) n[l] /= s[l] + 8e-3;
  return { g: n, gx: ye(u, oe, we, 5), gy: ye(c, oe, we, 5) };
}
function Or(e) {
  let t = 0, a = 0, o = 0, n = 0;
  const u = e.length;
  for (const [w, d, p, m] of e)
    t += w / u, a += d / u, o += p / u, n += m / u;
  let c = 0, s = 0, l = 0;
  for (const [w, d, p, m] of e) {
    const g = p - o, A = m - n;
    c += g * (w - t) + A * (d - a), s += g * (d - a) - A * (w - t), l += g * g + A * A;
  }
  if (!(l < 1e-6))
    return c /= l, s /= l, [c, s, t - c * o + s * n, a - s * o - c * n];
}
async function js({ ref: e, blob: t }) {
  const a = await xo(t), [o, n] = ra(), u = a.width / a.height / (Ae / Le), c = u > 1.03 ? a.height * Ae / Le : a.width, s = u < 0.97 ? a.width * Le / Ae : a.height, l = () => n.drawImage(a, (a.width - c) / 2, (a.height - s) / 2, c, s, 0, 0, Ae, Le);
  l();
  const w = await vn(e), d = await vn(await Ot(o)), p = 11, m = 16, g = [], A = 30;
  for (let b = p + m + 2; b < we - p - m - A; b += A) for (let I = p + m + 2; I < oe - p - m - A; I += A) {
    let F = 0, j, le;
    for (let V = b; V < b + A; V += 2) for (let Z = I; Z < I + A; Z += 2) {
      const R = Math.min(w.gx[V * oe + Z], w.gy[V * oe + Z]);
      R > F && (F = R, j = Z, le = V);
    }
    if (F < 2e-5) continue;
    const S = (2 * p + 1) ** 2, T = new Float32Array(S);
    let $ = 0, _ = 0;
    for (let V = -p; V <= p; V++) for (let Z = -p; Z <= p; Z++) $ += T[_++] = w.g[(le + V) * oe + j + Z];
    $ /= S;
    let W = 0;
    for (_ = 0; _ < S; _++)
      T[_] -= $, W += T[_] * T[_];
    const te = new Float32Array((2 * m + 1) ** 2);
    let G = -1, de = 0, Re = 0;
    for (let V = -m; V <= m; V++) for (let Z = -m; Z <= m; Z++) {
      let R = 0, z = 0, pe = 0;
      _ = 0;
      for (let me = -p; me <= p; me++) {
        let ge = (le + V + me) * oe + j + Z - p;
        for (let J = -p; J <= p; J++) {
          const ue = d.g[ge++];
          R += ue, z += ue * ue, pe += ue * T[_++];
        }
      }
      const Me = pe / Math.sqrt(Math.max(1e-9, W * (z - R * R / S)));
      te[(V + m) * (2 * m + 1) + Z + m] = Me, Me > G && (G = Me, de = Z, Re = V);
    }
    if (G < 0.45 || Math.abs(de) === m || Math.abs(Re) === m) continue;
    const ie = (V, Z) => te[(Re + Z + m) * (2 * m + 1) + de + V + m], ke = (V, Z, R) => {
      const z = V - 2 * Z + R;
      return z < -1e-6 ? Ds((V - R) / (2 * z), -0.5, 0.5) : 0;
    };
    g.push([j, le, j + de + ke(ie(-1, 0), G, ie(1, 0)), le + Re + ke(ie(0, -1), G, ie(0, 1))]);
  }
  let C = 11, L = [];
  const M = () => (C = C * 16807 % 2147483647) / 2147483647, O = (b, I) => g.filter(([F, j, le, S]) => Math.hypot(b[0] * le - b[1] * S + b[2] - F, b[1] * le + b[0] * S + b[3] - j) < I);
  if (g.length > 12) for (let b = 0; b < 1500; b++) {
    const I = Or([g[M() * g.length | 0], g[M() * g.length | 0]]);
    if (!I || Math.abs(I[0] - 1) > 0.04 || Math.abs(I[1]) > 0.03) continue;
    const F = O(I, 1.2);
    F.length > L.length && (L = F);
  }
  const E = L.length >= 22 && L.length > g.length * 0.1;
  if (!E) return { blob: await Ot(o), fits: E, shift: 0, used: L.length, of: g.length };
  let k = Or(L);
  for (let b = 0; b < 3; b++) k = Or(O(k, 1));
  const D = 2 * Math.hypot(k[0] * oe / 2 - k[1] * we / 2 + k[2] - oe / 2, k[1] * oe / 2 + k[0] * we / 2 + k[3] - we / 2);
  return n.setTransform(k[0], k[1], -k[1], k[0], k[2] * 2, k[3] * 2), l(), { blob: await Ot(o), fits: E, shift: D, used: L.length, of: g.length };
}
const ot = /* @__PURE__ */ new Map();
async function Ht(e, t, a) {
  const o = ot.get(e);
  if (o)
    return ot.delete(e), ot.set(e, o), o;
  let n;
  if (a) {
    const u = await Ht(a.id, a.blob);
    qe("Finding the snow on the roof and branches"), n = { D: u.D, G: u.G, A: await Rt(t, (c) => Bs(u.A, c)) };
  } else n = await Rt(t, async (u) => {
    qe("Measuring distances");
    const c = await _s(u, qe);
    qe("Finding the sky");
    const s = Fs(c), l = await Is(u, c, 0.012, 0.62);
    return qe("Cutting out the branches"), { D: c, G: s, S: $s(l) };
  });
  for (n.S && (n.A = Eo(n.S)), ot.set(e, n); ot.size > 2; ) ot.delete(ot.keys().next().value);
  return n;
}
let Rr = {};
function aa(e, t, a) {
  const o = e + JSON.stringify(a ?? null);
  return Rr.key !== o && (a && qe("Adjusting the cut-out"), Rr = { key: o, A: Ps(a?.gaps && t.S ? Eo(t.S, a.gaps) : t.A, a) }), Rr.A;
}
const Oo = (e, t, a) => Ss(e.D, e.G, Ae, Le, 1.6, a, t), An = (e, t) => {
  const a = t === 1 ? new Uint8Array(oe * we) : new Float32Array(oe * we);
  for (let o = 0; o < we; o++) for (let n = 0; n < oe; n++) {
    const u = o * 2 * Ae + n * 2, c = (e[u] + e[u + 1] + e[u + Ae] + e[u + Ae + 1]) / 4;
    a[o * oe + n] = t === 1 ? c * 255 : c;
  }
  return a;
};
async function Ws({ id: e, base: t, bare: a, hz: o, foc: n, tune: u }) {
  const c = await Ht(e, t, a);
  return { sky: An(aa(e, c, u).a, 1), far: An(Oo(c, o, n)), ground: c.G.share };
}
async function Vs({ id: e, base: t, bare: a, tune: o }) {
  const n = await Ht(e, t, a);
  qe("Adjusting the cut-out");
  const u = await Rt(t, (s) => To(s, aa(e, n, o))), c = new Uint8ClampedArray(oe * we * 3);
  for (let s = 0; s < we; s++) for (let l = 0; l < oe; l++) {
    const w = s * 2 * Ae + l * 2, d = [u.fg(w), u.fg(w + 1), u.fg(w + Ae), u.fg(w + Ae + 1)];
    for (let p = 0; p < 3; p++) c[(s * oe + l) * 3 + p] = (d[0][p] + d[1][p] + d[2][p] + d[3][p]) / 4;
  }
  return c;
}
async function zs({ id: e, base: t, bare: a, hz: o, foc: n, edit: u, wet: c, tune: s, pics: l }) {
  const w = await Ht(e, t, a);
  let d = aa(e, w, s);
  const p = (C) => se(C, oe, we, Ae, Le);
  if (u) {
    const C = p(u), L = Float32Array.from(d.a), M = Float32Array.from(d.Z), O = Float32Array.from(d.thick), E = Float32Array.from(d.soft), k = d.fresh && Float32Array.from(d.fresh);
    for (let D = 0; D < Ns; D++) {
      const b = (C[D] - 128) / 127;
      if (b > 0.01) L[D] = Math.max(L[D], Math.min(1, b));
      else if (b < -0.01) {
        const I = Math.min(1, -b);
        L[D] *= 1 - I, M[D] *= 1 - I, O[D] = Math.max(O[D], I), E[D] = Math.max(E[D], I), k && (k[D] = 0);
      }
    }
    d = { ...d, a: L, Z: M, thick: O, soft: E, fresh: k };
  }
  const m = Oo(w, o, n), g = c ? p(c) : null, A = {};
  A["maps.png"] = await xr(Ae, Le, (C) => [d.a[C] * 255, m[C] / (m[C] + 30) * 255, g ? g[C] * (1 - d.a[C]) : 0], "image/png");
  for (const [C, L] of Object.entries(l)) {
    qe("Putting the layers together");
    const M = await Rt(L, (O) => To(O, d));
    A[`fg-${C}.jpg`] = await xr(Ae, Le, M.fg), A[`sky-${C}.png`] = await xr(320, 222, (O) => M.sky.map((E) => E[O] * 255), "image/png");
  }
  return A;
}
const Hs = { photo: Gs, align: js, measure: Ws, cut: Vs, layers: zs };
let Mn = Promise.resolve();
onmessage = ({ data: e }) => {
  Mn = Mn.then(async () => {
    try {
      postMessage({ n: e.n, ok: await Hs[e.job](e.with) });
    } catch (t) {
      console.error(t), postMessage({ n: e.n, bad: t.message });
    }
  });
};
