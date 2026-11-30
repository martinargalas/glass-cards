import { tr } from "../i18n";
import { css, html, nothing, type PropertyValues } from "lit";
import { GlassElement } from "../core/glass-element";
import type { ActionConfig, BaseCardConfig, HassEntity, HomeAssistant } from "../core/types";
import { registerCard } from "../core/registry";
import { makeEditor } from "../editor/editor";
import { tileSpec } from "../editor/specs";
import { LiquidController } from "../core/liquid";
import { haptic, pressHandlers, runAction, withDefaults, type ActionKind } from "../core/actions";
import { cssColor } from "../core/colors";
import { withAccent } from "../core/settings";
import { inIntro, onEnter } from "../core/motion";
import { TILE_PARTS } from "../core/card-parts";
import { UnderCanvas, surfaceColor, resolveColor } from "../core/under-canvas";
import { materials, liqPart as partMat, type Material } from "../core/materials";
import { openSheet, type SheetHandle } from "../core/sheet";
import "../core/light-panel";

/**
 * One device on a tile of its own: its name, a switch, and – the large tile – a photo of
 * the device that breathes while it runs, over a bar of liquid glass with its level (the
 * light's brightness, the speaker's volume, the fan's speed) that a drag sets. Switched on,
 * the glass takes the device's colour. The small tile: an icon in a glass circle, the name
 * under it – a tap switches it.
 *
 *   type: custom:glass-tile
 *   entity: media_player.living_room
 *   name: Orba Mini
 *   image: /local/devices/speaker.png    # the large tile (or size: large)
 *   color: green                          # its colour when on (default: by the device)
 *   value: sensor.purifier_airflow        # the bar shows this instead of the level
 *   button: { icon: mdi:timer-outline, tap_action: { action: more-info } }   # the bar's round button
 *
 * The picture: `image_mode: cutout` (default) – a transparent PNG of the device alone, standing
 * on the tile's colour with a shadow; `cover` – any photo over the whole tile, the switch and the
 * bar liquid glass over it (as a room card's), whole or split in two (`bar_style: split`).
 *
 * By the device, the bar shows what matters and its round button does what fits:
 *   media player   the volume (drag), power; sound waves above it while it plays
 *   fan            the speed (drag), power; air flowing while it runs
 *   vacuum         the battery and what it does, start / back to its dock
 *   climate, water heater (a fridge, an oven)   − / + the temperature
 *   progress: sensor.dishwasher_progress        a ring with the cycle's %, the time left
 *     remaining: sensor.dishwasher_remaining    (minutes or a time), pause_action for its button
 */
interface TileConfig extends BaseCardConfig {
  entity?: string;
  name?: string;
  /** under the name (a room, a model); default: none */
  label?: string;
  icon?: string;
  /** a picture of the device (a transparent PNG) – makes the tile large */
  image?: string;
  /** large: the picture and a level bar; small: an icon and the name; auto: by the picture */
  size?: "auto" | "large" | "small";
  /** the tile's colour when on (default: by the device – amber lights, green speakers…) */
  color?: string;
  /** an entity whose state the bar shows instead of the device's level */
  value?: string;
  /** false: no level bar on the large tile */
  show_bar?: boolean;
  /** false: no switch in the corner */
  show_toggle?: boolean;
  /** the bar's round button; default: the device's dialog */
  button?: { icon?: string; tap_action?: ActionConfig } | false;
  tap_action?: ActionConfig;
  hold_action?: ActionConfig;
  double_tap_action?: ActionConfig;
  /** active (default): the picture greyscale while the device is off, in colour while on; always: in colour */
  image_color?: "active" | "always";
  /** the picture: cutout – a transparent PNG of the device on the tile's colour (default); cover – a photo over the whole tile */
  image_mode?: "cutout" | "cover";
  /** the bar whole, or split: its text in one glass capsule, its round button in another (as a room card's) */
  bar_style?: "full" | "split";
  /** false: no sound waves / air flow over the picture while it runs */
  show_effects?: boolean;
  /** where on a whole photo (cover) the device stands, for its waves / air: "78% 55%" (default the middle) */
  effect_position?: string;
  /** a cycle's progress in % (a dishwasher, a washing machine): a ring instead of the picture */
  progress?: string;
  /** its time left: minutes, or the time it ends */
  remaining?: string;
  /** under the ring's % (e.g. Eco 50°); default: the state */
  program?: string;
  /** the round button while a cycle runs; default: the device's dialog */
  pause_action?: ActionConfig;
  /** a vacuum's battery when not an attribute of it */
  battery?: string;
  /** the bar's (and its round button's) material (core/materials); default: liquid glass (WebGL) */
  bar_glass?: Material;
  /** tints a CSS material of the bar */
  bar_color?: string;
  /** the switch's material; default: liquid glass (WebGL) */
  toggle_glass?: Material;
  toggle_color?: string;
  /** a light's scenes in its panel: entities, or { entity, name, icon / image } */
  scenes?: (string | { entity: string; name?: string; icon?: string; image?: string })[];
  /** a light: a tap switches it (default), or opens its panel from the right too – its round button (Settings) always opens the panel */
  tap_opens?: "toggle" | "panel";
}


/** States that count as off (the tile without its colour). */
const OFF = new Set(["off", "idle", "standby", "closed", "unavailable", "unknown", "docked", "not_home"]);

/** The device's colour when on, by its kind. */
const COLOR: Record<string, string> = {
  light: "amber",
  media_player: "green",
  fan: "teal",
  climate: "orange",
  cover: "indigo",
  switch: "blue",
  input_boolean: "blue",
  vacuum: "mint",
  humidifier: "cyan",
};

/** What the bar's level is, per kind: read it (0–1), the icon, set it. */
interface Level {
  icon: string;
  get(st: HassEntity): number | undefined;
  set(hass: HomeAssistant, id: string, f: number): void;
}
const LEVEL: Record<string, Level> = {
  light: {
    icon: "mdi:brightness-6",
    get: (st) => (st.state === "on" ? Number(st.attributes.brightness ?? 255) / 255 : 0),
    set: (h, id, f) => (f <= 0.005 ? h.callService("light", "turn_off", { entity_id: id }) : h.callService("light", "turn_on", { entity_id: id, brightness_pct: Math.max(1, Math.round(f * 100)) })),
  },
  media_player: {
    icon: "mdi:volume-high",
    get: (st) => (st.attributes.volume_level === undefined ? undefined : Number(st.attributes.volume_level)),
    set: (h, id, f) => h.callService("media_player", "volume_set", { entity_id: id, volume_level: Math.round(f * 100) / 100 }),
  },
  fan: {
    icon: "mdi:fan",
    get: (st) => (st.attributes.percentage === undefined || st.attributes.percentage === null ? undefined : Number(st.attributes.percentage) / 100),
    set: (h, id, f) => h.callService("fan", "set_percentage", { entity_id: id, percentage: Math.round(f * 100) }),
  },
  cover: {
    icon: "mdi:arrow-up-down",
    get: (st) => (st.attributes.current_position === undefined ? undefined : Number(st.attributes.current_position) / 100),
    set: (h, id, f) => h.callService("cover", "set_cover_position", { entity_id: id, position: Math.round(f * 100) }),
  },
};

const domainOf = (id?: string) => (id ?? "").split(".")[0];

/** A player that can't be switched off (a Sonos, most speakers): its switch plays and pauses. */
const playsOnly = (st?: HassEntity) =>
  !!st && domainOf(st.entity_id) === "media_player" && st.attributes.supported_features !== undefined && !(Number(st.attributes.supported_features) & 256);

/**
 * On (the tile coloured, the switch on): a speaker that only plays and pauses while it plays –
 * paused it is off, or a tap that paused it would leave the switch on; the rest by the state.
 */
const isOn = (st?: HassEntity) => !!st && (playsOnly(st) ? st.state === "playing" : !OFF.has(st.state));

/**
 * Dark text on this colour? The one of white and dark (#1c1c1e) that stands out more on it
 * (WCAG contrast): white on a deep teal or blue, dark on a light green, amber or yellow.
 */
const inks = new Map<string, boolean>();
function darkInk(el: HTMLElement, css: string): boolean {
  let v = inks.get(css);
  if (v !== undefined) return v;
  const rgb = resolveColor(el, css) ?? "";
  const hex = rgb.match(/^#([\da-f]{3}|[\da-f]{6})\b/i)?.[1];
  const n = hex
    ? (hex.length === 3 ? [...hex].map((h) => h + h) : [hex.slice(0, 2), hex.slice(2, 4), hex.slice(4, 6)]).map((h) => parseInt(h, 16))
    : rgb.match(/[\d.]+/g)?.map(Number);
  if (!n || n.length < 3) return false;
  const unit = rgb.startsWith("color(") ? 1 : 255;
  const lin = (x: number) => ((x /= unit) <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
  const L = 0.2126 * lin(n[0]) + 0.7152 * lin(n[1]) + 0.0722 * lin(n[2]);
  // contrast with white (1.05 / (L + .05)) against contrast with #1c1c1e (L ≈ .012)
  v = 1.05 / (L + 0.05) < (L + 0.05) / 0.062;
  inks.set(css, v);
  return v;
}

/** How light a photo is (0–1) at its top (under the name) and round a point (the device): the text and the waves over it go dark on a light one. */
interface PicTone {
  top: number;
  at: number;
}
const tones = new Map<string, Promise<PicTone | undefined>>();
function picTone(url: string, pos = "50% 50%"): Promise<PicTone | undefined> {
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
        resolve({ top: avg(0, 0, N, Math.round(N * 0.3)), at: avg(cx - 8, cy - 8, cx + 8, cy + 8) });
      } catch {
        resolve(undefined); // another origin without CORS: white text, as before
      }
    };
    img.onerror = () => resolve(undefined);
    img.src = url;
  });
  tones.set(key, p);
  return p;
}

class GlassTile extends GlassElement<TileConfig> {
  static override parts = TILE_PARTS;
  static override properties = { ...GlassElement.properties, _drag: { state: true }, _count: { state: true } };
  /** the level while the bar is dragged (0–1), shown at once; sent when let go */
  declare _drag?: number;
  /** the dashboard's entrance: the level counts up to its value (0–1 of the way) */
  declare _count?: number;
  private _under = new UnderCanvas();
  private _glass!: LiquidController;
  private _ro?: ResizeObserver;
  private _paintQueued = false;

  /** Paint what lies under the glass (the tile's colour, the device), then redraw the glass. */
  private _paintUnder = () => {
    if (this._paintQueued) return;
    this._paintQueued = true;
    requestAnimationFrame(() => {
      this._paintQueued = false;
      const frame = this.shadowRoot?.querySelector<HTMLElement>(".frame");
      if (!frame) return;
      // a whole photo: the glass reads it (and its filter – greyscale while off) itself
      if (this._cover) return this._glass.refresh();
      const on = frame.classList.contains("on");
      const cols = on ? [`color-mix(in srgb, ${this._color} 86%, #fff 14%)`, this._color] : [surfaceColor(frame)];
      if (this._under.paint(frame, cols, [frame.querySelector<HTMLImageElement>(".pic img")])) this._glass.refresh();
    });
  };
  private _color = "";
  private _ink = false;
  /** the state shown before Home Assistant confirms a tap on the switch */
  private _opt?: { on: boolean; from: string };
  private _optTimer?: number;

  override connectedCallback() {
    super.connectedCallback();
    // coming in with a new page (core/motion): the numbers count up again
    this._offEnter = onEnter(this, (d) => this._countUp(d + 250));
    this._ro = new ResizeObserver(() => this._paintUnder());
    this._ro.observe(this);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this._offEnter?.();
    this._ro?.disconnect();
  }

  protected override updated(changed: PropertyValues) {
    super.updated?.(changed);
    // only the counting-up number / level changed: nothing under the glass did (its fill lies
    // above the glass) – no repaint, no style reads, every frame of the count
    if (changed.size === 1 && changed.has("_count")) return;
    this._paintUnder();
    this._greyTo(this.shadowRoot?.querySelector(".frame.grey") ? 1 : 0);
  }

  /** How grey the picture is now (0 colour … 1 grey; -1 before the first showing). */
  private _gk = -1;
  private _gkTo = 0;
  private _gkRaf = 0;
  /** Fades the picture to grey (switched off) or back to colour in 0.6 s – at once the first time. */
  private _greyTo(to: number) {
    if (this._gk >= 0 && to === this._gkTo) return;
    const from = this._gk < 0 ? to : this._gk;
    this._gkTo = to;
    cancelAnimationFrame(this._gkRaf);
    const t0 = performance.now();
    const D = from === to ? 0 : 600;
    const step = () => {
      const t = D ? Math.min(1, (performance.now() - t0) / D) : 1;
      const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      this._gk = from + (to - from) * e;
      this._applyGrey();
      if (t < 1) this._gkRaf = requestAnimationFrame(step);
    };
    step();
  }
  private _applyGrey() {
    const k = this._gk;
    this.style.setProperty("--gk", k.toFixed(3));
    if (this._cover) {
      // the glass over the photo greys in the shader – the same amount, every frame
      const cs = getComputedStyle(this);
      const g = parseFloat(cs.getPropertyValue("--glass-tile-image-grey"));
      const b = parseFloat(cs.getPropertyValue("--glass-tile-image-off"));
      this.style.setProperty("--glass-liquid-grey", (k * (Number.isNaN(g) ? 1 : g)).toFixed(3));
      this.style.setProperty("--glass-liquid-bright", (1 - k * (1 - (Number.isNaN(b) ? 0.9 : b))).toFixed(3));
      this._glass.refresh();
    } else {
      this.style.removeProperty("--glass-liquid-grey");
      this.style.removeProperty("--glass-liquid-bright");
      // a cut-out device: painted again under the glass, as greyed now
      this._paintUnder();
    }
  }
  /** a whole photo's lightness: dark text / waves over a light one */
  private _tone?: PicTone;
  private _toneOf?: string;

  constructor() {
    super();
    new LiquidController(this, ".frame");
    // the level bar: liquid glass over the tile (its colour when on)
    // the switch, the bar and its button: liquid glass over the photo – or over the tile's own
    // colour and the device standing on it, painted into a hidden canvas (core/under-canvas)
    const under = (el: HTMLElement) => el.closest(".frame")?.querySelector(".cover") ?? this._under.canvas;
    this._glass = new LiquidController(this, ".bar.liq, .bbtn.solo.liq, .toggle.liq", undefined, undefined, under);
  }

  static getConfigElement() {
    return makeEditor(tileSpec);
  }

  static getStubConfig(hass?: HomeAssistant) {
    const id = Object.keys(hass?.states ?? {}).find((e) => /^(light|fan|media_player|switch)\./.test(e));
    return { entity: id ?? "" };
  }

  protected watchedEntities(c: TileConfig) {
    return [c.entity ?? "", c.value ?? "", c.progress ?? "", c.remaining ?? "", c.battery ?? ""];
  }

  private get _cover(): boolean {
    return this._config.image_mode === "cover" && !!this._config.image;
  }

  /** Measure the whole photo once per picture (and device position). */
  private _syncTone() {
    const c = this._config;
    const key = this._cover ? `${c.image}|${c.effect_position ?? ""}` : undefined;
    if (key === this._toneOf) return;
    this._toneOf = key;
    this._tone = undefined;
    if (!key) return;
    picTone(c.image!, c.effect_position).then((t) => {
      if (this._toneOf !== key) return;
      this._tone = t;
      this.requestUpdate();
    });
  }

  private get _st(): HassEntity | undefined {
    return this._config?.entity ? this._hass?.states[this._config.entity] : undefined;
  }

  private _large(): boolean {
    const c = this._config;
    return c.size === "large" || (c.size !== "small" && !!c.image);
  }

  protected override firstUpdated(changed: PropertyValues) {
    super.firstUpdated?.(changed);
    // the entrance: the level and the number count up from nothing, as the tile rises in
    if (inIntro()) this._countUp(250);
  }

  private _countRun = 0;
  /** The level and the number count up from nothing (after `delay` ms) – a large tile's. */
  private _countUp(delay: number) {
    if (!this._large()) return;
    const run = ++this._countRun;
    const t0 = performance.now();
    const T = 1100;
    const tick = () => {
      if (run !== this._countRun) return;
      const x = Math.min(1, (performance.now() - t0 - delay) / T);
      this._count = x <= 0 ? 0 : 1 - (1 - x) ** 3;
      if (x < 1) requestAnimationFrame(tick);
      else this._count = undefined;
    };
    tick();
  }
  private _offEnter?: () => void;

  private _toggle(e?: Event) {
    e?.stopPropagation();
    const id = this._config.entity;
    if (!id) return;
    haptic("light");
    const st = this._st;
    const on = this._opt ? this._opt.on : isOn(st);
    const d = domainOf(id);
    // shown switched at once (the switch, the colour, the glass over it) – Home Assistant's
    // answer comes a moment later and takes over; none within 4 s: back to what it says
    if (st && d !== "cover" && d !== "script" && d !== "scene" && d !== "button") {
      clearTimeout(this._optTimer);
      this._opt = { on: !on, from: st.state };
      this._optTimer = window.setTimeout(() => ((this._opt = undefined), this.requestUpdate()), 4000);
      this.requestUpdate();
    }
    if (d === "cover") this._hass?.callService("cover", on ? "close_cover" : "open_cover", { entity_id: id });
    else if (d === "script" || d === "scene" || d === "button") runAction(this, this._hass, { entity: id, tap_action: { action: "toggle" } }, "tap");
    else if (playsOnly(st)) this._hass?.callService("media_player", on ? "media_pause" : "media_play", { entity_id: id });
    else this._hass?.callService("homeassistant", on ? "turn_off" : "turn_on", { entity_id: id });
  }

  private _press = pressHandlers(
    () => this._target(),
    (kind: ActionKind, el: HTMLElement) => {
      // a tap opens a light's panel, or switches the device (both sizes) – unless the tile was given its own tap_action
      if (kind === "tap" && !this._config.tap_action) return this._hasPanel() && this._config.tap_opens === "panel" ? this._openPanel() : this._toggle();
      runAction(this, this._hass, this._target(), kind, el);
    },
  );

  /** A panel to open: a light's own controls (brightness, temperature, colour, its scenes). */
  private _hasPanel() {
    const c = this._config;
    return domainOf(c.entity) === "light";
  }

  private _panel?: { sheet: SheetHandle; card: HTMLElement & { hass?: HomeAssistant } };

  /** Opens the panel from the right: the light's whole settings (core/light-panel), kept in step with the states. */
  private _openPanel() {
    const c = this._config;
    const hass = this._hass;
    if (!c.entity || !hass) return;
    haptic("light");
    const st = this._st;
    const name = c.name ?? st?.attributes.friendly_name ?? c.entity;
    const card = Object.assign(document.createElement("glass-light-panel"), { hass, entity: c.entity, scenes: c.scenes ?? [] }) as HTMLElement & { hass?: HomeAssistant };
    const sheet = openSheet({
      title: name,
      side: true,
      host: this,
      dark: this.nightNow(),
      accent: this._color || undefined,
      render: () => html`${card}`,
      onClose: () => (this._panel = undefined),
    });
    this._panel = { sheet, card };
  }

  protected override forwardHass(hass: HomeAssistant) {
    if (this._panel) this._panel.card.hass = hass;
  }

  private _target() {
    const c = this._config;
    // a tap switches (handled above); holding opens the device's dialog
    return withDefaults({ entity: c.entity, tap_action: c.tap_action ?? { action: "toggle" }, hold_action: c.hold_action, double_tap_action: c.double_tap_action });
  }

  /** Dragging the bar: the level follows the finger; sent once, when let go. */
  private _slide = (e: PointerEvent) => {
    const bar = e.currentTarget as HTMLElement;
    const lv = LEVEL[domainOf(this._config.entity)];
    if (!lv || !this._hass) return;
    const r = bar.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    e.stopPropagation();
    if (e.type === "pointerdown") {
      bar.setPointerCapture(e.pointerId);
      haptic("selection");
      this._drag = f;
    } else if (e.type === "pointermove") {
      if (this._drag !== undefined) this._drag = f;
    } else {
      if (this._drag === undefined) return;
      if (e.type === "pointerup") lv.set(this._hass, this._config.entity!, f);
      // the new level stays shown until HA reports it
      const keep = f;
      window.setTimeout(() => {
        if (this._drag === keep) this._drag = undefined;
      }, 1500);
    }
  };

  /** − / + a thermostat's (a fridge's, an oven's) target temperature. */
  private _nudge(st: HassEntity, dir: number, e: Event) {
    e.stopPropagation();
    haptic("selection");
    const d = domainOf(st.entity_id);
    const step = Number(st.attributes.target_temp_step ?? (st.attributes.temperature_unit === "°F" ? 1 : 0.5));
    const cur = Number(st.attributes.temperature ?? st.attributes.target_temperature ?? 0);
    const min = Number(st.attributes.min_temp ?? -50);
    const max = Number(st.attributes.max_temp ?? 300);
    const t = Math.min(max, Math.max(min, Math.round((cur + dir * step) / step) * step));
    this._hass?.callService(d, "set_temperature", { entity_id: st.entity_id, temperature: t });
  }

  /** A cycle's time left from a minutes or a timestamp sensor; "" without one. */
  private _left(): string {
    const r = this._config.remaining ? this._hass?.states[this._config.remaining] : undefined;
    if (!r || r.state === "unknown" || r.state === "unavailable") return "";
    let min = Number(r.state);
    if (!Number.isFinite(min)) {
      const at = Date.parse(r.state);
      if (!Number.isFinite(at)) return r.state;
      min = Math.max(0, Math.round((at - Date.now()) / 60000));
    } else if (/^h/.test(r.attributes.unit_of_measurement ?? "")) min *= 60;
    else if (/^s/.test(r.attributes.unit_of_measurement ?? "")) min /= 60;
    min = Math.round(min);
    return min >= 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${min} min`;
  }

  /** The round button at the bar's end (or on its own, split). */
  private _roundBtn(icon: string, label: string, act: (e: Event) => void, solo: boolean, live = false) {
    const m = partMat(this._config.bar_glass, this._config.bar_color);
    // live: it works in Dashboard Studio's preview too (where a click picks the card) – a light's panel to try
    return html`<button
      class="bbtn ${solo ? `solo ${m.cls}` : ""}"
      ?data-studio-live=${live}
      style=${solo ? m.style : ""}
      aria-label=${label}
      title=${label}
      @pointerdown=${(e: Event) => e.stopPropagation()}
      @pointerup=${(e: Event) => e.stopPropagation()}
      @click=${(e: Event) => (e.stopPropagation(), haptic("light"), act(e))}
    >
      <ha-icon .icon=${icon}></ha-icon>
    </button>`;
  }

  /** The bar by the device: a thermostat's − / +, a vacuum's battery, a cycle's time left, else the level. */
  private _foot(st: HassEntity | undefined, on: boolean) {
    const c = this._config;
    const hass = this._hass!;
    const d = domainOf(c.entity);
    const split = c.bar_style === "split";
    const m = partMat(c.bar_glass, c.bar_color);
    const wrap = (inner: unknown, btn: unknown) =>
      split
        ? html`<div class="foot">
            <div class="bar ${m.cls}" style=${m.style} @pointerdown=${(e: Event) => e.stopPropagation()} @pointerup=${(e: Event) => e.stopPropagation()} @click=${(e: Event) => e.stopPropagation()}>${inner}</div>
            ${btn}
          </div>`
        : html`<div class="bar ${m.cls}" style=${m.style} @pointerdown=${(e: Event) => e.stopPropagation()} @pointerup=${(e: Event) => e.stopPropagation()} @click=${(e: Event) => e.stopPropagation()}>
            ${inner}${btn}
          </div>`;
    const more = (e: Event) => runAction(this, hass, { entity: c.entity, tap_action: c.button && c.button.tap_action ? c.button.tap_action : { action: "more-info" } }, "tap", e.currentTarget as HTMLElement);
    if (st && (d === "climate" || d === "water_heater") && !c.value) {
      const t = st.attributes.temperature ?? st.attributes.target_temperature;
      const unit = hass.config?.unit_system?.temperature ?? "°C";
      return html`<div class="bar ${m.cls} temp" style=${m.style} @pointerdown=${(e: Event) => e.stopPropagation()} @pointerup=${(e: Event) => e.stopPropagation()} @click=${(e: Event) => e.stopPropagation()}>
        ${this._roundBtn("mdi:minus", tr("Colder"), (e) => this._nudge(st, -1, e), false)}
        <span class="val mid"><ha-icon class="bicon" .icon=${d === "water_heater" ? "mdi:thermometer-water" : "mdi:thermometer"}></ha-icon>${t === undefined || t === null ? "–" : `${Number(t)} ${unit}`}</span>
        ${this._roundBtn("mdi:plus", tr("Warmer"), (e) => this._nudge(st, 1, e), false)}
      </div>`;
    }
    if (c.progress) {
      const left = this._left();
      const running = on;
      const btn = c.button === false ? nothing : this._roundBtn(running ? "mdi:pause" : "mdi:play", running ? tr("Pause") : tr("Resume"), (e) => (c.pause_action ? runAction(this, hass, { entity: c.entity, tap_action: c.pause_action }, "tap", e.currentTarget as HTMLElement) : more(e)), split);
      return wrap(html`<ha-icon class="bicon" icon="mdi:timer-outline"></ha-icon><span class="val">${running && left ? tr("{0} left").replace("{0}", left) : running ? (st ? hass.formatEntityState?.(st) : "") : tr("Ready")}</span>`, btn);
    }
    if (st && d === "vacuum" && !c.value) {
      const bs = c.battery ? hass.states[c.battery] : undefined;
      const lvl = bs ? Number(bs.state) : Number(st.attributes.battery_level);
      const cleaning = st.state === "cleaning";
      const btn = c.button === false ? nothing : this._roundBtn(cleaning ? "mdi:home-import-outline" : "mdi:play", cleaning ? tr("Back to its dock") : tr("Start cleaning"), () => hass.callService("vacuum", cleaning ? "return_to_base" : "start", { entity_id: c.entity }), split);
      return wrap(
        html`<ha-icon class="bicon" .icon=${Number.isFinite(lvl) ? `mdi:battery${lvl >= 95 ? "" : `-${Math.max(10, Math.round(lvl / 10) * 10)}`}` : "mdi:battery-unknown"}></ha-icon>
          <span class="val">${Number.isFinite(lvl) ? `${Math.round(lvl)} %` : ""}</span><span class="vstate">${hass.formatEntityState?.(st) ?? st.state}</span>`,
        btn,
      );
    }
    return this._bar(st, on);
  }

  private _bar(st: HassEntity | undefined, on: boolean) {
    const c = this._config;
    const hass = this._hass!;
    const split = c.bar_style === "split";
    const lv = LEVEL[domainOf(c.entity)];
    const valSt = c.value ? hass.states[c.value] : undefined;
    const level = st && lv && !valSt ? lv.get(st) : undefined;
    const f = this._drag ?? (level === undefined ? undefined : level * (this._count ?? 1));
    // what it says: the value entity, the level in %, or the state
    let text: string;
    if (valSt) {
      const n = Number(valSt.state);
      const unit = valSt.attributes.unit_of_measurement ?? "";
      text = Number.isFinite(n) ? `${Math.round(n * (this._count ?? 1) * 10) / 10}${unit ? ` ${unit}` : ""}` : (hass.formatEntityState?.(valSt) ?? valSt.state);
    } else if (f !== undefined) text = `${Math.round(f * 100)} %`;
    else text = st ? (hass.formatEntityState?.(st) ?? st.state) : "";
    const icon = valSt ? (valSt.attributes.icon ?? "mdi:information-outline") : (lv?.icon ?? "mdi:information-outline");
    const btn = c.button === false ? undefined : c.button;
    // a speaker's or a fan's button switches it (as Hovira's power button); the rest open its dialog
    const power = !btn?.tap_action && (domainOf(c.entity) === "media_player" || domainOf(c.entity) === "fan");
    const btnTarget = { entity: c.entity, tap_action: btn?.tap_action ?? { action: "more-info" } };
    const sliding = f !== undefined && !valSt && !!lv;
    const round =
      c.button === false
        ? nothing
        : this._roundBtn(
            btn?.icon ?? (power && playsOnly(st) ? (on ? "mdi:pause" : "mdi:play") : power ? "mdi:power" : on || this._hasPanel() ? "mdi:tune-variant" : "mdi:power"),
            power && playsOnly(st) ? (on ? tr("Pause") : tr("Play")) : power ? tr("Power") : this._hasPanel() && !btn?.tap_action ? tr("Settings") : tr("More"), (e) => (power ? this._toggle() : !btn?.tap_action && this._hasPanel() ? this._openPanel() : runAction(this, hass, btnTarget, "tap", e.currentTarget as HTMLElement)), split, !btn?.tap_action && this._hasPanel());
    const m = partMat(c.bar_glass, c.bar_color);
    const bar = html`<div
      class="bar ${m.cls} ${sliding ? "slide" : ""} ${this._drag !== undefined ? "dragging" : ""}"
      style=${(f !== undefined && !valSt ? `--f:${f};` : "") + m.style}
      @pointerdown=${sliding ? this._slide : (e: Event) => e.stopPropagation()}
      @pointermove=${sliding ? this._slide : nothing}
      @pointerup=${sliding ? this._slide : (e: Event) => e.stopPropagation()}
      @pointercancel=${sliding ? this._slide : nothing}
      @click=${(e: Event) => e.stopPropagation()}
    >
      ${sliding ? html`<i class="fill"></i>` : nothing}
      <ha-icon class="bicon" .icon=${icon}></ha-icon>
      <span class="val">${text}</span>
      ${split ? nothing : round}
    </div>`;
    return split ? html`<div class="foot">${bar}${round}</div>` : bar;
  }

  /** The picture's place: a cycle's ring, the device's cut-out picture or its icon – with its waves. */
  private _pic(st: HassEntity | undefined, on: boolean, icon: unknown) {
    const c = this._config;
    const d = domainOf(c.entity);
    const fx = c.show_effects !== false && on;
    const waves = fx && d === "media_player" && st?.state === "playing";
    const air = fx && d === "fan";
    if (c.progress) {
      const ps = this._hass?.states[c.progress];
      const pct = on ? Math.max(0, Math.min(100, Number(ps?.state) || 0)) : 0;
      const R = 38;
      const L = 2 * Math.PI * R;
      return html`<div class="pic ring">
        <svg viewBox="0 0 92 92" aria-hidden="true">
          <circle cx="46" cy="46" r=${R} class="rtrack"></circle>
          <circle cx="46" cy="46" r=${R} class="rarc" style="stroke-dasharray:${L};stroke-dashoffset:${L * (1 - (pct * (this._count ?? 1)) / 100)}" transform="rotate(-90 46 46)"></circle>
        </svg>
        <span class="rin"><b>${Math.round(pct * (this._count ?? 1))}%</b><small>${on ? (c.program ?? (st ? this._hass?.formatEntityState?.(st) : "")) : tr("Paused")}</small></span>
      </div>`;
    }
    // round the device: the middle of the cut-out picture, or where it stands on a whole photo
    const at = this._cover && c.effect_position ? c.effect_position.trim().split(/\s+/) : undefined;
    const pos = at ? `--fx-x:${at[0]};--fx-y:${at[1] ?? "50%"}` : "";
    const fxDark = this._cover ? (this._tone?.at ?? 0) > 0.62 : !on || this._ink;
    const cut = !!c.image && !this._cover;
    return html`<div class="pic ${fxDark ? "fx-dark" : ""} ${cut ? "cut" : ""}" style=${pos}>
      ${waves ? html`<span class="waves" aria-hidden="true"><i></i><i></i><i></i></span>` : nothing}
      ${air ? html`<span class="air" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>` : nothing}
      ${cut ? html`<img src=${c.image} alt="" draggable="false" @load=${this._paintUnder} />` : this._cover ? nothing : html`<span class="bigicon">${icon}</span>`}
    </div>`;
  }

  protected override render() {
    const c = this._config;
    const hass = this._hass;
    if (!c || !hass) return nothing;
    const st = this._st;
    // a switch just tapped: as tapped until Home Assistant's state changes
    if (this._opt && st?.state !== this._opt.from) this._opt = undefined;
    const on = this._opt ? this._opt.on : isOn(st);
    const off = !st || st.state === "unavailable";
    const large = this._large();
    this._syncTone();
    // its own colour, else the dashboard's accent, else the device's (accent_first: the accent always)
    const color = cssColor(withAccent(c.color, COLOR[domainOf(c.entity)] ?? "blue")!);
    this._color = color ?? "";
    // dark text on a light colour (amber, light green), white on a deep one
    this._ink = on && !(large && this._cover) && !!color && darkInk(this, color);
    const name = c.name ?? st?.attributes.friendly_name ?? c.entity ?? "";
    const togM = partMat(c.toggle_glass, c.toggle_color);
    const toggle =
      c.show_toggle === false
        ? nothing
        : html`<button
            class="toggle ${togM.cls} ${on ? "on" : ""}"
            style=${togM.style}
            role="switch"
            aria-checked=${on ? "true" : "false"}
            aria-label=${name}
            ?disabled=${off}
            @pointerdown=${(e: Event) => e.stopPropagation()}
            @pointerup=${(e: Event) => e.stopPropagation()}
            @click=${(e: Event) => this._toggle(e)}
          >
            <span class="io" aria-hidden="true">${on ? "I" : "O"}</span><i></i>
          </button>`;
    const icon = c.icon
      ? html`<ha-icon .icon=${c.icon}></ha-icon>`
      : st
        ? html`<ha-state-icon .hass=${hass} .stateObj=${st}></ha-state-icon>`
        : html`<ha-icon icon="mdi:help-circle-outline"></ha-icon>`;
    return html`<div
      class="frame surface ${large ? "large" : "small"} ${on ? "on" : ""} ${off ? "unavailable" : ""} ${large && this._cover ? "covered" : ""} ${large && this._cover && (this._tone?.top ?? 0) > 0.62 ? "pic-light" : ""} ${this._ink ? "ink-dark" : ""} ${large && c.image && !on && c.image_color !== "always" ? "grey" : ""}"
      style="--on:${color}"
      role="button"
      tabindex="0"
      aria-label=${name}
      @pointerdown=${this._press.down}
      @pointermove=${this._press.move}
      @pointerup=${this._press.up}
      @pointercancel=${this._press.cancel}
      @keydown=${this._press.key}
      @contextmenu=${this._press.context}
      @transitionend=${this._paintUnder}
    >
      ${this._under.canvas}
      <i class="tint"></i>
      ${large && this._cover ? html`<div class="cover" data-lg-own-filter style="background-image:url('${c.image}')"></div><i class="shade"></i>` : nothing}
      ${large
        ? html`<div class="head">
              <div class="txt">
                <span class="name">${name}</span>
                ${c.label ? html`<span class="label">${c.label}</span>` : nothing}
              </div>
              ${toggle}
            </div>
            ${this._pic(st, on, icon)}
            ${c.show_bar === false ? nothing : this._foot(st, on)}`
        : html`<div class="head">
              <span class="state">${off ? tr("Unavailable") : on ? tr("On") : tr("Off")}</span>
              ${toggle}
            </div>
            <span class="disc">${icon}</span>
            <span class="name">${name}</span>`}
    </div>`;
  }

  static override styles = [
    GlassElement.styles,
    materials,
    css`
      :host {
        display: block;
        height: 100%;
      }
      .frame {
        height: 100%;
        min-height: 120px;
        display: flex;
        flex-direction: column;
        box-sizing: border-box;
        padding: 16px;
        gap: 10px;
        color: var(--g-text);
        overflow: hidden;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        transition: color 0.35s ease;
      }
      .frame.large {
        min-height: 190px;
      }
      /* on: the glass takes the device's colour – strong at the top, deeper below */
      .tint {
        position: absolute;
        inset: 0;
        z-index: -1;
        border-radius: inherit;
        pointer-events: none;
        background:
          radial-gradient(120% 90% at 20% 0%, color-mix(in srgb, #fff 18%, transparent), transparent 60%),
          /* the colour itself, a touch lighter at the top – not darkened below */
          linear-gradient(165deg, color-mix(in srgb, var(--on) 86%, #fff 14%), var(--on));
        opacity: 0;
        transition: opacity 0.45s ease;
      }
      .frame.on .tint {
        opacity: 1;
      }
      /* on its colour (and over a photo) the tile's own text: white, dark on a light colour –
         :host … .surface outranks a look's text colour (glass: home sets its own on .surface) */
      :host .frame.surface.on,
      :host .frame.surface.covered {
        --g-text: #fff;
        --g-text-2: rgba(255, 255, 255, 0.82);
        color: #fff;
      }
      :host .frame.surface.on.ink-dark,
      :host .frame.surface.covered.pic-light {
        --g-text: #1c1c1e;
        --g-text-2: rgba(28, 28, 30, 0.66);
        color: #1c1c1e;
      }
      .frame.unavailable {
        opacity: 0.6;
      }
      .head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 10px;
      }
      .txt {
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .name {
        font-size: 16px;
        font-weight: 600;
        line-height: 1.2;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .label,
      .state {
        font-size: 12px;
        color: var(--g-text-2);
      }
      .frame.small .state {
        font-size: 15px;
        font-weight: 600;
        color: inherit;
      }
      /* the switch: a dark track as Hovira's, a white knob; lit by the device's colour off the tile */
      .toggle {
        position: relative;
        flex: none;
        width: 50px;
        height: 30px;
        padding: 0;
        border: 0;
        border-radius: 999px;
        cursor: pointer;
        transition: background 0.3s ease;
        -webkit-tap-highlight-color: transparent;
      }
      .toggle:not(.own) {
        background: color-mix(in srgb, var(--g-text) 18%, transparent);
        box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.15);
      }
      .toggle.on:not(.own) {
        background: rgba(20, 22, 28, 0.82);
      }
      /* a material of its own (toggle_glass): on, the device's colour through it (dark on the coloured tile) */
      .toggle.own.on {
        --mat-tint: color-mix(in srgb, var(--on) 70%, transparent);
      }
      .frame.on:not(.covered) .toggle.own.on {
        --mat-tint: rgba(20, 22, 28, 0.55);
      }
      .toggle:disabled {
        cursor: default;
      }
      .toggle i {
        position: absolute;
        top: 3px;
        left: 3px;
        width: 24px;
        height: 24px;
        border-radius: 50%;
        background: #fff;
        box-shadow: 0 1px 4px rgba(0, 0, 0, 0.3);
        transition: transform 0.3s cubic-bezier(0.34, 1.4, 0.64, 1);
      }
      .toggle.on i {
        transform: translateX(20px);
      }
      /* by night the glass of the bar and its button goes smoky (darker than the tile's colour):
         its text and icons white, whatever the tile's own text (dark on a light colour by day) */
      :host([dark]) .bar,
      :host([dark]) .bbtn.solo {
        --g-text: #fff;
        --g-text-2: rgba(255, 255, 255, 0.78);
        color: #fff;
      }
      /* by night a softer knob: light grey, not glaring white */
      :host([dark]) .toggle i {
        background: var(--glass-toggle-knob-night, #d4d4d8);
      }
      /* the large tile: the device's photo, breathing while it runs */
      .pic {
        flex: 1;
        min-height: 0;
        /* flex, not grid: the picture's height then follows the room the tile leaves it */
        display: flex;
        align-items: center;
        justify-content: center;
        pointer-events: none;
      }
      .pic img {
        max-width: 78%;
        max-height: 100%;
        min-height: 0;
        object-fit: contain;
        /* a soft ambient shadow close round the device, no hard edge */
        filter: drop-shadow(0 4px 10px rgba(0, 0, 0, 0.12)) drop-shadow(0 1px 3px rgba(0, 0, 0, 0.06));
        position: relative;
        z-index: 1;
        transition: transform 0.6s cubic-bezier(0.34, 1.4, 0.64, 1);
      }
      .frame.on .pic img {
        animation: breathe 6s ease-in-out infinite;
      }
      /* wholly grey as a room card's photo (not the night theme's half grey for rooms), by night darker */
      :host {
        --glass-tile-image-grey: 1;
        --glass-tile-image-off: 0.9;
      }
      :host([dark]) {
        --glass-tile-image-off: 0.6;
      }
      /* off: the picture fades to shades of grey, a touch dimmer (image_color: active), as a room
         card's photo – --gk (0 colour … 1 grey) is animated by the card, the glass over it with it */
      .cover,
      .pic img {
        --gf: grayscale(calc(var(--gk, 0) * var(--glass-tile-image-grey, 1))) brightness(calc(1 - var(--gk, 0) * (1 - var(--glass-tile-image-off, 0.9))));
      }
      .cover {
        filter: var(--gf);
      }
      .frame.large .pic img {
        filter: var(--gf) drop-shadow(0 4px 10px rgba(0, 0, 0, 0.12)) drop-shadow(0 1px 3px rgba(0, 0, 0, 0.06));
      }
      .bigicon {
        display: grid;
        place-items: center;
        width: min(84px, 100%);
        aspect-ratio: 1;
        max-height: 100%;
        border-radius: 50%;
        background: color-mix(in srgb, var(--g-text) 10%, transparent);
        --mdc-icon-size: 40px;
      }
      @keyframes breathe {
        50% {
          transform: scale(1.008);
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .frame.on .pic img {
          animation: none;
        }
      }
      /* the level: a capsule of liquid glass, filled as high as the level; a drag sets it */
      .bar {
        position: relative;
        isolation: isolate;
        flex: none;
        display: flex;
        align-items: center;
        gap: 8px;
        height: var(--glass-room-bar-height, 48px);
        padding: 0 6px 0 14px;
        border-radius: 999px;
        overflow: hidden;
        touch-action: none;
        cursor: default;
      }
      .bar:not(.own) {
        background: color-mix(in srgb, #fff 26%, transparent);
        -webkit-backdrop-filter: blur(14px) saturate(160%);
        backdrop-filter: blur(14px) saturate(160%);
        box-shadow:
          inset 0 0 0 1px rgba(255, 255, 255, 0.28),
          inset 0 1px 0 rgba(255, 255, 255, 0.4);
      }
      .bar.lg-on {
        background: color-mix(in srgb, #fff 12%, transparent);
        -webkit-backdrop-filter: none !important;
        backdrop-filter: none !important;
      }
      .bar.slide {
        cursor: ew-resize;
      }
      .bar canvas.lg {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        border-radius: inherit;
        z-index: -2;
        pointer-events: none;
      }
      .fill {
        position: absolute;
        inset: 0 auto 0 0;
        z-index: -1;
        width: calc(var(--f, 0) * 100%);
        background: color-mix(in srgb, #fff 30%, transparent);
        transition: width 0.35s cubic-bezier(0.2, 0.8, 0.2, 1);
      }
      .bar.dragging .fill {
        transition: none;
      }
      .bicon {
        --mdc-icon-size: 18px;
        display: flex;
      }
      .val {
        flex: 1;
        min-width: 0;
        font-size: 14px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .bbtn {
        flex: none;
        width: 36px;
        height: 36px;
        padding: 0;
        border: 0;
        border-radius: 50%;
        display: grid;
        place-items: center;
        color: inherit;
        background: color-mix(in srgb, #fff 24%, transparent);
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.35);
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
      }
      .bbtn ha-icon {
        --mdc-icon-size: 18px;
        display: flex;
      }
      .bbtn:active {
        transform: scale(0.92);
      }
      /* a cut-out device: as big as the tile allows, reaching behind its bar and switch (they stay over it) */
      .frame.large .pic.cut {
        position: absolute;
        left: 0;
        right: 0;
        top: 38px;
        /* the device reaches a little behind the bar (its lower part), not all through it –
           a whole device under the lens bends too much */
        bottom: 28px;
        z-index: 0;
      }
      .frame.large .pic.cut img {
        max-width: 74%;
        max-height: 100%;
      }
      .frame.large .head,
      .frame.large .bar,
      .frame.large .foot {
        position: relative;
        z-index: 1;
      }
      .frame.large .pic.cut ~ .bar,
      .frame.large .pic.cut ~ .foot {
        margin-top: auto;
      }
      /* cover: a photo over the whole tile, white text; switch, bar and button liquid glass over it */
      .cover {
        position: absolute;
        inset: 0;
        z-index: -2;
        border-radius: inherit;
        background-size: cover;
        background-position: center;
        pointer-events: none;
      }
      .shade {
        position: absolute;
        inset: 0;
        z-index: -1;
        border-radius: inherit;
        pointer-events: none;
        background: linear-gradient(180deg, rgba(0, 0, 0, 0.34), rgba(0, 0, 0, 0) 34%, rgba(0, 0, 0, 0) 62%, rgba(0, 0, 0, 0.28));
      }
      .frame.covered .tint {
        display: none;
      }
      .frame.covered .name,
      .frame.covered .label {
        text-shadow: 0 1px 3px rgba(0, 0, 0, 0.35);
      }
      /* split: the text in one capsule, the round button in its own */
      .foot {
        flex: none;
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .foot .bar {
        flex: 1;
        min-width: 0;
      }
      .bbtn.solo {
        position: relative;
        isolation: isolate;
        overflow: hidden;
        width: var(--glass-room-bar-height, 48px);
        height: var(--glass-room-bar-height, 48px);
      }
      .bbtn.solo:not(.own) {
        background: color-mix(in srgb, #fff 26%, transparent);
        -webkit-backdrop-filter: blur(14px) saturate(160%);
        backdrop-filter: blur(14px) saturate(160%);
        box-shadow:
          inset 0 0 0 1px rgba(255, 255, 255, 0.28),
          inset 0 1px 0 rgba(255, 255, 255, 0.4);
      }
      .bbtn.solo.lg-on {
        background: color-mix(in srgb, #fff 12%, transparent);
        -webkit-backdrop-filter: none !important;
        backdrop-filter: none !important;
      }
      .toggle canvas.lg,
      .bbtn canvas.lg {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        border-radius: inherit;
        z-index: -2;
        pointer-events: none;
      }
      /* the switch of liquid glass (over a photo): clear glass off, the colour through it on */
      .toggle.liq {
        isolation: isolate;
        overflow: hidden;
        background: color-mix(in srgb, #fff 22%, transparent);
        -webkit-backdrop-filter: blur(12px) saturate(160%);
        backdrop-filter: blur(12px) saturate(160%);
        box-shadow:
          inset 0 0 0 1px rgba(255, 255, 255, 0.3),
          inset 0 1px 0 rgba(255, 255, 255, 0.45);
      }
      .toggle.liq.lg-on {
        background: color-mix(in srgb, #fff 8%, transparent);
        -webkit-backdrop-filter: none !important;
        backdrop-filter: none !important;
      }
      .toggle.liq.on {
        background: color-mix(in srgb, var(--on) 62%, transparent);
      }
      /* on the tile's own colour: a dark track through the glass, as Hovira's */
      .frame.on:not(.covered) .toggle.liq.on {
        background: rgba(20, 22, 28, 0.62);
      }
      /* drawn by WebGL: clear glass, on or off (the knob and I / O say which) – no colour under it,
         which would only show at its anti-aliased rim as a dotted outline */
      .toggle.liq.lg-on,
      .toggle.liq.on.lg-on,
      .frame.on:not(.covered) .toggle.liq.on.lg-on {
        background: transparent;
      }

      /* − / + the temperature: the number between the two round buttons */
      .bar.temp {
        padding: 0 4px;
      }
      .val.mid {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        text-align: center;
      }
      .vstate {
        flex: none;
        padding-right: 10px;
        font-size: 13px;
        opacity: 0.85;
        white-space: nowrap;
      }
      /* a cycle: a ring with its % in the picture's place */
      .pic.ring {
        position: relative;
      }
      .pic.ring svg {
        width: min(124px, 100%);
        max-height: 100%;
        aspect-ratio: 1;
      }
      .rtrack,
      .rarc {
        fill: none;
        stroke-width: 7;
      }
      .rtrack {
        stroke: color-mix(in srgb, currentColor 16%, transparent);
      }
      .rarc {
        stroke: var(--on);
        stroke-linecap: round;
        transition: stroke-dashoffset 1.2s cubic-bezier(0.16, 1, 0.3, 1);
      }
      .frame.on .rarc {
        stroke: currentColor;
      }
      .rin {
        position: absolute;
        inset: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 2px;
      }
      .rin b {
        font-size: 22px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      .rin small {
        font-size: 11px;
        color: var(--g-text-2);
      }
      /* sound waves behind a playing speaker (whole rings), air rising round a running fan –
         round the device: the picture's middle, or effect_position on a whole photo */
      .pic {
        position: relative;
        --fx: rgba(255, 255, 255, 0.7);
      }
      .pic.fx-dark {
        --fx: rgba(28, 28, 30, 0.38);
      }
      /* the waves come from the speaker's upper part (its drivers), not its middle */
      .pic.cut .waves {
        top: var(--fx-y, 36%);
      }
      .waves,
      .air {
        position: absolute;
        left: var(--fx-x, 50%);
        top: var(--fx-y, 50%);
        width: min(100%, 220px);
        aspect-ratio: 1;
        transform: translate(-50%, -50%);
        pointer-events: none;
        z-index: 0;
      }
      .waves i {
        position: absolute;
        left: 50%;
        top: 50%;
        width: 52%;
        aspect-ratio: 1;
        margin: -26% 0 0 -26%;
        border-radius: 50%;
        border: 2px solid var(--fx);
        opacity: 0;
        animation: wave 6.6s ease-out infinite;
      }
      .waves i:nth-child(2) {
        animation-delay: 2.2s;
      }
      .waves i:nth-child(3) {
        animation-delay: 4.4s;
      }
      @keyframes wave {
        0% {
          transform: scale(0.75);
          opacity: 0.8;
        }
        100% {
          transform: scale(1.8);
          opacity: 0;
        }
      }
      /* air: thin streaks on both sides of the device, rising */
      .air i {
        position: absolute;
        top: 30%;
        width: 2px;
        height: 34%;
        border-radius: 2px;
        background: linear-gradient(to top, transparent, var(--fx), transparent);
        opacity: 0;
        animation: air 3.6s ease-in-out infinite;
      }
      .air i:nth-child(1) {
        left: 14%;
      }
      .air i:nth-child(2) {
        left: 22%;
        animation-delay: 0.8s;
      }
      .air i:nth-child(3) {
        left: 30%;
        animation-delay: 1.6s;
      }
      .air i:nth-child(4) {
        left: 70%;
        animation-delay: 0.4s;
      }
      .air i:nth-child(5) {
        left: 78%;
        animation-delay: 1.2s;
      }
      .air i:nth-child(6) {
        left: 86%;
        animation-delay: 2s;
      }
      @keyframes air {
        0% {
          transform: translateY(30%);
          opacity: 0;
        }
        40% {
          opacity: 0.9;
        }
        100% {
          transform: translateY(-60%);
          opacity: 0;
        }
      }
      /* a light photo: dark text over it */
      .frame.covered.pic-light .name,
      .frame.covered.pic-light .label {
        text-shadow: none;
      }
      .frame.covered.pic-light .shade {
        background: linear-gradient(180deg, rgba(255, 255, 255, 0.3), rgba(255, 255, 255, 0) 34%);
      }
      /* the switch says I / O: I on the left while on, O on the right while off */
      .toggle .io {
        position: absolute;
        top: 50%;
        transform: translateY(-50%);
        font-size: 11px;
        font-weight: 700;
        line-height: 1;
        pointer-events: none;
      }
      .toggle.on .io {
        left: 10px;
        color: rgba(255, 255, 255, 0.95);
      }
      .toggle:not(.on) .io {
        right: 9px;
        color: color-mix(in srgb, var(--g-text) 55%, transparent);
      }
      @media (prefers-reduced-motion: reduce) {
        .waves i,
        .air i {
          animation: none;
        }
      }
      /* the small tile: the icon in a glass circle, the name under it */
      .frame.small {
        align-items: stretch;
        min-height: 0;
        padding: 14px;
        gap: 6px;
      }
      .disc {
        align-self: center;
        display: grid;
        place-items: center;
        width: 46px;
        height: 46px;
        margin-top: auto;
        border-radius: 50%;
        background: color-mix(in srgb, var(--g-text) 10%, transparent);
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.3);
        --mdc-icon-size: 24px;
        transition:
          background 0.35s ease,
          transform 0.5s cubic-bezier(0.34, 1.6, 0.64, 1);
      }
      .frame.on .disc {
        background: color-mix(in srgb, #fff 26%, transparent);
      }
      .frame.on.ink-dark .disc {
        background: color-mix(in srgb, #fff 34%, transparent);
      }
      .frame.on .disc {
        transform: scale(1.06);
      }
      .frame.small .name {
        align-self: center;
        font-size: 13px;
        text-align: center;
      }
      .frame:focus-visible {
        outline: 2px solid var(--on);
        outline-offset: 2px;
      }
    `,
  ];
}

registerCard("glass-tile", GlassTile, {
  name: "Glass – tile",
  description: "One device on a tile: a switch, its photo and a level bar – the tile takes its colour when on.",
});
