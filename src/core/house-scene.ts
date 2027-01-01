import type { HouseView, Weather } from "./house";
import * as Shaders from "./house-shaders";

/**
 * The house's live weather, drawn over its photo (core/house decides what it shows). Imports nothing but
 * its shaders: it is a file of its own (glass-house.js), downloaded with the first house.
 *
 * The clouds are a volume marched into a small picture, a strip a frame; the scene puts them behind the
 * house, greys, wets and fogs the photo by its distances; rain and snow are points with a depth, hidden
 * behind what stands nearer. On a slow device it draws less, on a clear sky nothing at all.
 */
export interface SceneHost {
  /** an address to load; rejects when it cannot be had */
  url(address: string): string | Promise<string>;
  /** the error of a picture that did not load */
  missing(why: string): Error;
  look(weather: string): Weather;
  /** `of`: a full one, of this view (undefined = a small one, on the way to another weather); no `url`: the photo as it is */
  still(url: string | undefined, blob?: Blob, of?: HouseView): void;
  failed(e: unknown): void;
  resting(): boolean;
  /** remember the drawing's quality on this device */
  keepLevel: boolean;
}

const W = 2560;
const H = 1780;
const LEVEL_KEY = "glass-house-level";
//               pixels a CSS px, clouds' scale, steps, strips, share of drops
const LEVELS = [
  [1, 0.2, 20, 8, 0.5],
  [1.25, 0.28, 30, 6, 0.8],
  [1.5, 0.34, 40, 5, 1],
];
/** stills while the weather changes, ms from its start */
const STEPS = [80, 300, 520, 760, 1040, 1400, 1900];
const STILL_W = 1280;

type GL = WebGL2RenderingContext;
type Program = { p: WebGLProgram; u: Record<string, [WebGLUniformLocation, number]> };
type Target = { t: WebGLTexture; fb: WebGLFramebuffer; w: number; h: number };
type Uniforms = Record<string, number | number[] | WebGLTexture>;
/** One garden by day or at night: its layers on the graphics card. */
interface Layers {
  key: string;
  garden: string;
  night: number;
  /** drawn from the photo itself; else from photos of the garden alone */
  own: number;
  photo: WebGLTexture;
  sun: WebGLTexture;
  grey: WebGLTexture;
  sky: WebGLTexture;
  maps: WebGLTexture;
  all: WebGLTexture[];
}

export class HouseScene {
  private _canvas = document.createElement("canvas");
  private _gl: GL;
  private _half: unknown;
  private _P!: Record<"clouds" | "scene" | "snow" | "rain" | "splash", Program>;
  private _noise!: WebGLTexture;
  private _wet!: WebGLTexture;
  private _layers?: Layers;
  private _wanted = "";
  private _cur: Weather;
  private _ping?: Target;
  private _pong?: Target;
  private _pass: Uniforms = {};
  private _fit = [0, 0, 1, 1];
  private _level = 2;
  private _time = 40;
  private _last = 0;
  private _raf = 0;
  private _windX = 0;
  private _cloudX = 0;
  private _fogX = 0;
  private _flash = 0;
  private _bolt = 0;
  private _at = [0.7, 0.2];
  private _strikes: { t: number; a: number; bolt: boolean }[] = [];
  private _next = 2;
  private _strip = 0;
  private _passes = 0;
  /** whole passes still to draw at once: a new sky settles before it is shown */
  private _fresh = 12;
  private _idle = false;
  private _dead = false;
  private _turn = 0;
  private _timer = 0;
  private _count = { n: 0, t: 0, slow: 0 };
  private _ro?: ResizeObserver;

  constructor(
    private _el: Element,
    private _view: HouseView,
    private _host: SceneHost,
  ) {
    const c = this._canvas;
    c.className = "glass-house";
    c.setAttribute("aria-hidden", "true");
    c.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;opacity:0;transition:opacity .8s;pointer-events:none";
    const gl = c.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
    if (!gl) throw new Error("no WebGL 2");
    this._gl = gl;
    c.addEventListener("webglcontextlost", () => this._dead || this._host.failed("context lost"));
    this._half = gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float");
    gl.bindVertexArray(gl.createVertexArray());
    try {
      const kept = localStorage.getItem(LEVEL_KEY);
      if (kept !== null) this._level = Math.min(2, Math.max(0, Number(kept) || 0));
    } catch {
      /* private mode */
    }
    this._cur = { ...this._host.look(this._view.weather) };
  }

  async start() {
    const gl = this._gl;
    const { horizon, focal } = this._view.house;
    const S = Object.fromEntries(Object.entries(Shaders).map(([k, v]) => [k, v.replace("@HZ@", horizon.toFixed(1)).replace("@FOC@", focal.toFixed(1))])) as Record<keyof typeof Shaders, string>;
    this._P = {
      clouds: this._program(S.QUAD, S.CLOUDS),
      scene: this._program(S.QUAD, S.SCENE),
      snow: this._program(S.SNOW_V, S.SNOW_F),
      rain: this._program(S.RAIN_V, S.RAIN_F),
      splash: this._program(S.SPLASH_V, S.SPLASH_F),
    };
    // the noise the clouds and the fog are made of: a small volume, drawn once
    const N = 96;
    const make = this._program(S.QUAD, S.NOISE);
    const fb = gl.createFramebuffer();
    this._noise = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_3D, this._noise);
    gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RGBA8, N, N, N);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.viewport(0, 0, N, N);
    for (let z = 0; z < N; z++) {
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, this._noise, 0, z);
      this._use(make, { uZ: (z + 0.5) / N });
      this._quad();
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(fb);
    // where the paving meets the walls, column by column: rain mirrors the house along it
    const wet = this._view.house.wet ?? [0];
    this._wet = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this._wet);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, wet.length, 1, 0, gl.RED, gl.FLOAT, Float32Array.from(wet));
    this._params(false);
    await this._garden();
    if (this._dead) return;
    (this._el.shadowRoot ?? this._el).append(this._canvas);
    this._resize();
    this._ro = new ResizeObserver(() => this._resize());
    this._ro.observe(this._el);
    this._last = this._count.t = performance.now();
    this._raf = requestAnimationFrame(this._draw);
    void this._canvas.offsetWidth;
    this._canvas.style.opacity = "1";
    this._stillIn(700);
  }

  /** What to show now: the weather runs over into the new one, another garden or day / night fades in. */
  set(view: HouseView) {
    const old = this._view;
    this._view = view;
    if (view.calm !== old.calm) this._idle = false;
    const other = view.garden !== old.garden || view.dark !== old.dark;
    if (other) this._garden().catch((e) => this._dead || this._host.failed(e));
    // the glass follows once the other layers are in (see _garden)
    if (view.weather !== old.weather && !other) void this._follow();
  }

  stop() {
    this._dead = true;
    cancelAnimationFrame(this._raf);
    clearTimeout(this._timer);
    this._ro?.disconnect();
    this._canvas.remove();
    this._gl.getExtension("WEBGL_lose_context")?.loseContext();
  }

  // ---- the graphics card

  private _program(v: string, f: string): Program {
    const gl = this._gl;
    const p = gl.createProgram()!;
    for (const [type, code] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as [number, string][]) {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, code);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? "shader");
      gl.attachShader(p, sh);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "program");
    const u: Program["u"] = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const a = gl.getActiveUniform(p, i)!;
      u[a.name] = [gl.getUniformLocation(p, a.name)!, a.type];
    }
    return { p, u };
  }

  private _use(pr: Program, vals: Uniforms) {
    const gl = this._gl;
    gl.useProgram(pr.p);
    let unit = 0;
    for (const [name, v] of Object.entries(vals)) {
      const at = pr.u[name];
      if (!at) continue;
      const [l, type] = at;
      if (type === gl.SAMPLER_2D || type === gl.SAMPLER_3D) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(type === gl.SAMPLER_3D ? gl.TEXTURE_3D : gl.TEXTURE_2D, v as WebGLTexture);
        gl.uniform1i(l, unit++);
      } else if (type === gl.INT) gl.uniform1i(l, v as number);
      else if (type === gl.FLOAT) gl.uniform1f(l, v as number);
      else if (type === gl.FLOAT_VEC2) gl.uniform2fv(l, v as number[]);
      else gl.uniform4fv(l, v as number[]);
    }
  }

  private _quad() {
    this._gl.drawArrays(this._gl.TRIANGLES, 0, 3);
  }

  private _params(mips: boolean) {
    const gl = this._gl;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  private async _image(name: string, mips = true): Promise<WebGLTexture> {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = await this._host.url(name);
    await img.decode().catch((e) => {
      throw this._host.missing(`${name}: ${e}`);
    });
    const gl = this._gl;
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img);
    if (mips) gl.generateMipmap(gl.TEXTURE_2D);
    this._params(mips);
    return t;
  }

  private _target(w: number, h: number, type: number): Target {
    const gl = this._gl;
    const t = gl.createTexture()!;
    const fb = gl.createFramebuffer()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, type, w, h);
    this._params(false);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    return { t, fb, w, h };
  }
  private _drop(x?: Target) {
    if (!x) return;
    this._gl.deleteTexture(x.t);
    this._gl.deleteFramebuffer(x.fb);
  }

  // ---- the photo's layers

  /** The layers of the garden and the time of day wanted; the ones before are let go. */
  private async _garden() {
    const { house, garden, dark } = this._view;
    const key = `${garden}-${dark ? "night" : "day"}`;
    this._wanted = key;
    if (this._layers?.key === key) return;
    const f = house.files(garden, dark);
    const [photo, sun, grey, sky, maps] = await Promise.all([
      f.photo ? this._image(f.photo) : undefined,
      this._image(f.sun),
      f.grey ? this._image(f.grey) : undefined,
      this._image(f.sky, false),
      this._image(f.maps),
    ]);
    const all = [photo, sun, grey, sky, maps].filter((x): x is WebGLTexture => !!x);
    // meanwhile another one is wanted
    if (this._dead || this._wanted !== key) return all.forEach((t) => this._gl.deleteTexture(t));
    const old = this._layers;
    if (old) this._fadeOver();
    this._layers = { key, garden, night: f.night ? 1 : 0, own: photo ? 1 : 0, photo: photo ?? sun, sun, grey: grey ?? sun, sky, maps, all };
    old?.all.forEach((t) => this._gl.deleteTexture(t));
    this._fresh = 12;
    this._strip = 0;
    this._idle = false;
    if (old) void this._follow();
  }

  /** A copy of what is shown fades out over the next picture. */
  private _fadeOver() {
    if (!this._ping || !this._layers) return;
    // drawn now: the canvas keeps its picture only until the frame is shown
    this._show();
    const c = document.createElement("canvas");
    c.width = this._canvas.width;
    c.height = this._canvas.height;
    c.getContext("2d")!.drawImage(this._canvas, 0, 0);
    c.style.cssText = this._canvas.style.cssText;
    c.style.opacity = "1";
    this._canvas.after(c);
    void c.offsetWidth;
    c.style.opacity = "0";
    setTimeout(() => c.remove(), 900);
  }

  private _resize() {
    this._idle = false;
    const q = LEVELS[this._level];
    const c = this._canvas;
    const el = this._el as HTMLElement;
    const d = Math.min(devicePixelRatio || 1, q[0]);
    const cw = Math.max(1, Math.round(el.clientWidth * d));
    const ch = Math.max(1, Math.round(el.clientHeight * d));
    if (c.width !== cw || c.height !== ch) {
      c.width = cw;
      c.height = ch;
    }
    // as the wallpaper lies: cover, center
    const s = Math.max(cw / W, ch / H);
    const fw = cw / (W * s);
    const fh = ch / (H * s);
    this._fit = [(1 - fw) / 2, (1 - fh) / 2, fw, fh];
    const w = Math.round(W * q[1]);
    if (this._ping?.w === w) return;
    this._drop(this._ping);
    this._drop(this._pong);
    const type = this._half ? this._gl.RGBA16F : this._gl.RGBA8;
    this._ping = this._target(w, Math.round(H * q[1]), type);
    this._pong = this._target(w, Math.round(H * q[1]), type);
    this._fresh = 12;
    this._strip = 0;
  }

  // ---- the still for the cards' glass: the whole scene without what falls, laid as the wallpaper

  private _stillIn(ms: number) {
    this._turn++;
    clearTimeout(this._timer);
    this._timer = window.setTimeout(() => this._still(STILL_W).catch((e) => console.warn("glass-cards: the house's still", e)), ms);
  }

  /** While the weather changes the glass changes with it: small stills one after another, a full one at the end. */
  private async _follow() {
    this._idle = false;
    clearTimeout(this._timer);
    const turn = ++this._turn;
    const t0 = performance.now();
    for (const at of STEPS) {
      await new Promise((r) => setTimeout(r, Math.max(0, at - (performance.now() - t0))));
      if (this._dead || turn !== this._turn) return;
      await this._still(384, turn).catch(() => {});
      if (this._dead || turn !== this._turn) return;
    }
    this._stillIn(900);
  }

  private async _still(w: number, turn?: number) {
    const l = this._layers;
    if (this._dead || !this._ping || !l) return;
    const last = w === STILL_W;
    const view = this._view;
    // a clear sky over the photo's own garden: the photo itself
    if (last && l.own && this._view.weather === "clear") return this._host.still(undefined, undefined, view);
    if (document.hidden || this._fresh) return last ? this._stillIn(500) : undefined;
    const gl = this._gl;
    const h = Math.round((w * H) / W);
    const t = this._target(w, h, gl.RGBA8);
    const px = new Uint8Array(w * h * 4);
    gl.disable(gl.BLEND);
    gl.viewport(0, 0, w, h);
    this._scene([0, 0, 1, 1], 0, 0);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this._drop(t);
    // WebGL's rows go from the bottom
    const up = new ImageData(w, h);
    for (let y = 0; y < h; y++) up.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    c.getContext("2d")!.putImageData(up, 0, 0);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.92));
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.src = url;
    await img.decode();
    if (this._dead || (turn && turn !== this._turn)) URL.revokeObjectURL(url);
    else this._host.still(url, blob, last ? view : undefined);
  }

  // ---- drawing

  private _scene(fit: number[], flash: number, bolt: number) {
    const c = this._cur;
    const l = this._layers!;
    const own = l.own;
    this._use(this._P.scene, {
      uNoise: this._noise, uMaps: l.maps, uTime: this._time, uNight: l.night, uOver: c.over, uDark: c.dark, uFlash: flash,
      uPhoto: l.photo, uFg: l.sun, uGrey: l.grey, uSky: l.sky,
      uWinterFg: l.grey, uWinterSun: l.sun, uWinterSky: l.sky, uWinterMaps: l.maps, uWinter: own ? 0 : 1, uBase: this._wet, uOwn: this._view.house.wet ? 1 : 0,
      uClouds: this._ping!.t, uFit: fit, uLive: own ? c.live : 1, uFog: c.fog, uWet: l.garden === "snow" ? 0 : c.wet, uRain: c.rain,
      uBolt: bolt, uFlashAt: this._at, uFogMove: [-this._fogX, this._fogX * 0.2],
    });
    this._quad();
  }

  private _show() {
    const gl = this._gl;
    const cv = this._canvas;
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, cv.width, cv.height);
    this._scene(this._fit, this._flash, this._bolt);
  }

  private _lightning(dt: number) {
    if (this._cur.bolts > 0.5 && (this._next -= dt) < 0) {
      this._next = 5 + Math.random() * 9;
      this._at = [0.56 + Math.random() * 0.4, 0.08 + Math.random() * 0.2];
      const big = Math.random() < 0.55;
      let t = 0;
      for (let i = 0, n = 2 + Math.floor(Math.random() * 3); i < n; i++) {
        this._strikes.push({ t, a: i ? 0.4 + Math.random() * 0.5 : 0.75, bolt: big && i < 2 });
        t += 0.05 + Math.random() * 0.13;
      }
    }
    this._flash *= Math.exp(-dt * 9);
    this._bolt *= Math.exp(-dt * 13);
    this._strikes = this._strikes.filter((s) => {
      if ((s.t -= dt) > 0) return true;
      this._flash = Math.max(this._flash, s.a);
      if (s.bolt) this._bolt = 1;
      return false;
    });
  }

  /** Four seconds under 40 frames: one level lower, and so from then on on this device. */
  private _measure(now: number) {
    const k = this._count;
    k.n++;
    if (now - k.t < 1000) return;
    const fps = (k.n * 1000) / (now - k.t);
    const paused = now - k.t > 1500;
    k.n = 0;
    k.t = now;
    k.slow = !paused && fps < 40 ? k.slow + 1 : 0;
    if (k.slow < 4 || !this._level) return;
    this._level--;
    k.slow = 0;
    if (this._host.keepLevel)
      try {
        localStorage.setItem(LEVEL_KEY, String(this._level));
      } catch {
        /* private mode */
      }
    this._resize();
  }

  private _draw = (now: number) => {
    if (this._dead) return;
    this._raf = requestAnimationFrame(this._draw);
    const l = this._layers;
    const dt = Math.min((now - this._last) / 1000, 0.1);
    this._last = now;
    if (!l || this._host.resting()) {
      this._count = { n: 0, t: now, slow: 0 };
      return;
    }
    this._measure(now);
    const gl = this._gl;
    const c = this._cur;
    const q = LEVELS[this._level];
    const calm = this._view.calm;
    if (!calm) this._time += dt;
    const to = this._host.look(this._view.weather);
    const k = 1 - Math.exp(-dt * 2.2);
    let moving = 0;
    for (const x of Object.keys(to) as (keyof Weather)[]) {
      moving = Math.max(moving, Math.abs(to[x] - c[x]));
      c[x] += (to[x] - c[x]) * k;
    }
    // a clear sky, or nothing is to move: drawn once and left
    if ((calm || this._view.weather === "clear") && moving < 0.004 && !this._fresh) {
      if (this._idle) return;
      this._idle = true;
      Object.assign(c, to);
    } else this._idle = false;
    const t = this._time;
    const gust = c.wind * (0.55 + 0.3 * Math.sin(t * 0.31) + 0.22 * Math.sin(t * 0.83 + 1) + 0.12 * Math.sin(t * 1.9));
    if (!calm) {
      this._windX += gust * dt;
      this._cloudX += (5 + c.wind * 7) * dt;
      this._fogX += (0.004 + c.wind * 0.004) * dt;
      this._lightning(dt);
    } else this._flash = this._bolt = 0;
    gl.disable(gl.BLEND);
    // the clouds in strips, one a frame: an even load, a whole new sky every few frames
    if (c.live > 0.01) {
      const n = this._fresh > 0 ? 1 : q[3];
      if (this._strip >= n) this._strip = 0;
      if (!this._strip)
        this._pass = {
          uNoise: this._noise, uMaps: l.maps, uTime: t, uNight: l.night, uOver: c.over, uDark: c.dark, uPrev: this._ping!.t,
          uWind: [-this._cloudX, this._cloudX * 0.25], uCover: c.cover, uDens: c.dens,
          uBlend: this._fresh === 12 ? 1 : this._fresh > 0 || moving > 0.03 ? 0.35 : 0.22, uFrame: ++this._passes % 1024, uSteps: q[2],
        };
      const o = this._pong!;
      const x0 = Math.floor((o.w * this._strip) / n);
      const x1 = Math.floor((o.w * (this._strip + 1)) / n);
      gl.bindFramebuffer(gl.FRAMEBUFFER, o.fb);
      gl.viewport(0, 0, o.w, o.h);
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(x0, 0, x1 - x0, o.h);
      this._use(this._P.clouds, this._pass);
      this._quad();
      gl.disable(gl.SCISSOR_TEST);
      if (++this._strip >= n) {
        [this._ping, this._pong] = [this._pong, this._ping];
        this._strip = 0;
      }
      if (this._fresh) this._fresh--;
    } else this._fresh = 0;
    this._show();
    const cv = this._canvas;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const fall: Uniforms = { uMaps: l.maps, uFg: l.sun, uTime: t, uNight: l.night, uDark: c.dark, uFlash: this._flash, uFit: this._fit, uRes: [cv.width, cv.height], uGust: [this._windX, gust] };
    const many = (n: number) => gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.round(n * q[4]));
    if (c.rain > 0.01) {
      this._use(this._P.splash, fall);
      many(c.rain * 2600);
      this._use(this._P.rain, fall);
      many(c.rain * 18000);
    }
    if (c.snow > 0.01) {
      this._use(this._P.snow, { ...fall, uGust: [this._windX * 0.8, gust * 0.8] });
      many(c.snow * 17000);
    }
  };
}
