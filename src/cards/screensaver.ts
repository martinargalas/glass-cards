import { css, html, nothing, svg, type PropertyValues } from "lit";
import { keyed } from "lit/directives/keyed.js";
import { GlassElement } from "../core/glass-element";
import type { ActionConfig, BaseCardConfig, HomeAssistant } from "../core/types";
import { createCard, registerCard } from "../core/registry";
import { cardEditor } from "../editor/lazy";
import { cssColor } from "../core/colors";
import { hour12, language } from "../core/settings";
import { act, liqPart, materials, matTint, type Material } from "../core/materials";
import { LiquidController } from "../core/liquid";
import { assetUrl, webglAvailable } from "../core/liquid-gl";
import { UnderCanvas, resolveColor } from "../core/under-canvas";
import { digitCell, digitInk, digitLook, setGlassDigit, sizeGlassDigit } from "../core/glass-number";
import { FLIP_CAP, FLIP_FONT, loadFlipFont } from "../core/flip-font";
import { roomToDock } from "../core/dock-space";
import { hasAction, runAction } from "../core/actions";
import { canMove } from "../core/motion";
import { inEditor } from "../core/overlay";
import { SCREENSAVER_PARTS } from "../core/card-parts";
import { applyRules, conditionEntities, evalCondition, ruleEntities, type Condition, type Rule } from "../core/conditions";
import { displayText, isUnavailable, type ValueOptions } from "../core/format";
import { tr } from "../i18n";

/**
 * A clock (or what plays) across the whole screen – a wall tablet's screensaver, or a card as any other.
 *
 *   type: custom:glass-screensaver
 *   layout: flip                 # flip clock (default), glass – digits in liquid glass, player
 *   fullscreen: true             # over the whole screen, Home Assistant's bars too
 *   seconds: small               # none, small, panel – as big as the minutes
 *   date: panels                 # panels – small, on the flip clock's panels; above, below, none
 *   position: middle             # where the clock stands: top-left … bottom-right
 *   background: radial           # color, linear, radial, image, none
 *   appearance: sun              # when the night look (dark:) is used
 *   dark: { dim: 40 }            # at night: any of the settings again
 *   entity: media_player.kitchen # layout player – or, with `music`, shown over the clock while it plays
 *   transition: fade             # clock ↔ player: fade, black – through black, none
 *   sensors:                     # a few values beside the clock
 *     - entity: sensor.outside_temperature
 *       icon: mdi:thermometer
 *   sensors_position: bottom     # top-left … bottom-right; middle – right under the clock
 */
type Spot = "top-left" | "top" | "top-right" | "middle-left" | "middle" | "middle-right" | "bottom-left" | "bottom" | "bottom-right";

interface SensorItem extends ValueOptions {
  icon?: string;
  color?: string;
  hide_unavailable?: boolean;
  hidden?: boolean;
  visible?: Condition;
  rules?: Rule[];
}

interface ScreensaverConfig extends BaseCardConfig {
  /** flip (default) – a flip clock; glass – digits in liquid glass; player – what plays, with its cover */
  layout?: "flip" | "glass" | "player";
  /** When the night look (`dark:`) is used: auto (default) – as the glass dashboard, else Home Assistant's theme; sun – after sunset; light, dark – always one */
  appearance?: "auto" | "sun" | "light" | "dark";
  /** Darkens the whole card, % (default 0) – for a dark room set it for the night */
  dim?: number;
  /** Over the whole screen, Home Assistant's header and sidebar too. A touch shows a cross that closes it, so does Esc. Off while the dashboard is edited. */
  fullscreen?: boolean;
  /** As tall as the room down to the dock or the screen's bottom (default true) – off: `height` */
  fill_height?: boolean;
  /** The card's height in px without fill_height (default 260) */
  height?: number;
  /** The clock's size, % of the largest that fits (default 100, glass 80) */
  size?: number;
  /** The digits in their panels, % of the largest that fit (default 100) */
  number_size?: number;
  /** Where the clock stands with its date (default middle) */
  position?: Spot;
  /** Hours above minutes: auto (default) – on a screen taller than wide; row, column – always so */
  direction?: "auto" | "row" | "column";
  /** none (default); small – beside the minutes; panel – as big as the minutes */
  seconds?: "none" | "small" | "panel";
  /** panels (the flip clock's default) – small on its panels: the date on the hours, the weekday on the minutes; above or below the clock; none (the glass clock's default) */
  date?: "none" | "above" | "below" | "panels";
  /** long (default) – Tuesday 22 December; numeric – 22/12/2026, in the format of your Home Assistant profile */
  date_style?: "long" | "numeric";
  /** The date's size, % of the clock's height (default 14, on the panels 6) */
  date_size?: number;
  /** Room between the clock and the date, % of the clock's height (default 8, glass digits without panels 14) */
  date_gap?: number;
  /** The date across the clock's width: left, center (default), right */
  date_align?: "left" | "center" | "right";
  /** Moves the clock a little every minute, so nothing burns into the display (default: on in fullscreen) */
  shift?: boolean;
  /** color – one colour (the flip clock's default); linear, radial – a gradient of two (radial: the glass clock's default); image; none – the dashboard shows through */
  background?: "color" | "linear" | "radial" | "image" | "none";
  /** The background's colour, a gradient's first (radial: in the middle) */
  background_color?: string;
  /** The gradient's second colour */
  background_color_2?: string;
  /** The linear gradient's direction, degrees (default 160) */
  background_angle?: number;
  /** The background picture: an address (/local/…), one uploaded or picked in the media library (media-source://…), or one of the cards' wallpapers (glass:hills-night-blue-soft) */
  image?: string | { media_content_id?: string };
  /** Darkens the picture, % (default 20) */
  image_dim?: number;
  /** The digits' colour (glass digits: a tint) */
  number_color?: string;
  /** How strongly the colour tints glass digits, % (default 55) */
  number_tint?: number;
  /** Material of the glass clock's digits: liquid-gl (default) or dark-liquid-gl; any other – plain digits */
  number_glass?: Material;
  /** The glass digits' weight at rest, 100–900 (default 600) */
  number_weight?: number;
  /** Their weight half-way through a change, 100–900 (default: as at rest) */
  morph_weight?: number;
  /** How a glass digit changes: melt (default) – flows into the next; roll – as an odometer; none */
  animate_number?: "melt" | "roll" | "none";
  /** Panels behind the glass clock's digits, as the flip clock has (default false) */
  panel?: boolean;
  /** The panels' material; none picked: their plain colour */
  panel_glass?: Material;
  /** The panels' colour */
  panel_color?: string;
  /** The panels' opacity, % (default 100) */
  panel_opacity?: number;
  /** The panels' corners, % of their width (default 7) */
  panel_radius?: number;
  /** Material of the date's own pill (default none) */
  date_glass?: Material;
  /** The date's and the small seconds' colour */
  date_color?: string;
  /** Material of the round button that closes fullscreen */
  close_glass?: Material;
  close_color?: string;
  /** The player shown (layout player), or watched for `music` */
  entity?: string;
  /** More players: the one playing shows */
  entities?: string[];
  /** Move to the player that plays (default true) */
  follow_playing?: boolean;
  /** Clocks: the player shows over them while music plays */
  music?: boolean;
  /** Seconds after a pause before the clock comes back (default 30); with nothing left to play, a player switched off or lost, at most 3 */
  music_delay?: number;
  /** Between the clock and the player: fade (default) – one into the other; black – through black; none */
  transition?: "fade" | "black" | "none";
  /** How long the transition takes, seconds (default 1.2) */
  transition_time?: number;
  /** Values shown with the clock: `entity`, `name`, `icon` (none – no icon), `text`, `precision`, `unit`, `format`, `color`, `visible`, `rules` – as the status bar's chips */
  sensors?: (SensorItem | string)[];
  /** Where the sensors stand (default bottom); middle – right under the clock */
  sensors_position?: Spot;
  /** auto (default) – side by side, at the middle of a side under each other; row, column */
  sensors_direction?: "auto" | "row" | "column";
  /** The sensors' text, % of the screen's shorter side (default 3.5) */
  sensors_size?: number;
  /** Room between the sensors, % of their text's size (default 60, without a pill 140) */
  sensors_gap?: number;
  /** The sensors over the player too, while it covers the clock (default false) */
  sensors_on_player?: boolean;
  /** Material of the sensors' pills (default none – the text alone) */
  sensors_glass?: Material;
  /** The pills' colour, a tint of their material */
  sensors_color?: string;
  /** The sensors' text colour */
  sensors_text_color?: string;
  /** The time and date in the player's corner (default true) */
  clock?: boolean;
  /** A tap on the cover shows its colours moving to the music (default true) */
  visualizer?: boolean;
  /** Material of the player's buttons and bars */
  controls_glass?: Material;
  controls_color?: string;
  /** Colour of the player's bars */
  accent_color?: string;
  /** Colour of the player's play button */
  play_color?: string;
  /** What a tap on the clock does (default: only shows the button) */
  tap_action?: ActionConfig;
}

/** a panel's width in its heights */
const RATIO = 1.28;
/** between the panels, in panel heights */
const GAP = 0.026;
const ALONG: Record<string, string> = { top: "flex-start", middle: "center", bottom: "flex-end", left: "flex-start", center: "center", right: "flex-end" };
const pause = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
/** the media player as it is shown over a clock (see keepFace there) */
type FacePlayer = HTMLElement & { keepFace?: boolean; resting?: boolean; onFace?: () => void; updateComplete?: Promise<boolean> };
/** the glass clock's digits without panels: their font size in clock heights (a digit is 0.7 em tall) */
const BARE = 1.4;
/** room for the small seconds and AM / PM beside the glass clock, in clock heights */
const SIDE = 0.42;
const PLAYING = new Set(["playing", "buffering"]);
const clamp = (v: unknown, lo: number, hi: number, def: number) => {
  const n = v === undefined || v === null || v === "" ? NaN : Number(v);
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : def;
};

interface Group {
  id: "h" | "m" | "s";
  text: string;
}
interface Flip {
  text: string;
  old: string;
  n: number;
  on: boolean;
}

class GlassScreensaver extends GlassElement<ScreensaverConfig> {
  static override properties = { ...GlassElement.properties, preview: { type: Boolean } };
  static override popupCapable = false;
  static override backgroundCapable = false;
  static override parts = SCREENSAVER_PARTS;
  static getConfigElement() {
    return cardEditor("screensaverSpec");
  }
  static getStubConfig() {
    return { layout: "flip", seconds: "small" };
  }

  /** HA's edit mode and its card dialog set it: no fullscreen over them */
  declare preview: boolean;

  private _under = new UnderCanvas();
  private _digits: LiquidController;
  constructor() {
    super();
    this._digits = new LiquidController(this, ".gd.liq", undefined, undefined, (el) => this._behind(el), () => webglAvailable);
  }
  /** what the glass bends: the card's own background, painted – with none of its own the wallpaper */
  private _behind(_el: HTMLElement): Element | undefined {
    return (this._bgKind() === "none" && this._wall()) || this._under.canvas;
  }
  private _wall(): Element | undefined {
    for (let n: Node | null = this; n; n = n.parentNode ?? (n as ShadowRoot).host ?? null) {
      const bg = (n as Element).querySelector?.("hui-view-background");
      // outside Home Assistant (the web demo) only one with a picture
      if (bg) return document.querySelector("home-assistant") || getComputedStyle(bg).backgroundImage !== "none" ? bg : undefined;
    }
    return undefined;
  }
  protected override glassUnder(el: HTMLElement) {
    return this._behind(el);
  }

  protected watchedEntities(c: ScreensaverConfig) {
    const own = this._sensors(c).flatMap((s) => [s.entity, ...(s.entities ?? []), ...conditionEntities(s.visible, s.entity), ...ruleEntities(s.rules, s.entity)]);
    return [...(this._usesPlayer(c) ? this._players(c) : []), ...own.filter((x): x is string => !!x), "sun.sun"];
  }
  private _players(c = this._config) {
    return [...new Set([c.entity, ...(c.entities ?? [])].filter((x): x is string => !!x))];
  }
  private _usesPlayer(c = this._config) {
    return c.layout === "player" || (!!c.music && this._players(c).length > 0);
  }

  override setConfig(config: ScreensaverConfig) {
    super.setConfig(config);
    this._dropPlayer();
    this._player = undefined;
    this._flips.clear();
    this._bgKey = "";
  }

  /** Day or night by its own `appearance` (or ?appearance= in the address); in an editor as its day / night switch says. */
  protected override nightNow(): boolean {
    if ((this._editing || this.preview) && this._previewDark !== undefined) return this._previewDark;
    const q = new URLSearchParams(location.search).get("appearance");
    const a = q && ["sun", "light", "dark"].includes(q) ? q : this._rawConfig?.appearance;
    if (a === "light" || a === "dark") return a === "dark";
    if (a === "sun") return this._hass?.states["sun.sun"]?.state === "below_horizon";
    return super.nightNow();
  }
  private _previewDark?: boolean;
  private _onPreviewDark = (e: Event) => {
    if (!this._editing && !this.preview) return;
    this._previewDark = !!(e as CustomEvent<boolean>).detail;
    this.requestUpdate();
  };

  /* ── on and off the page ─────────────────────────────────────────────── */

  private _ro = new ResizeObserver(() => this._measure());
  override connectedCallback() {
    super.connectedCallback();
    // shown again (another view, the tablet's screensaver starting): fullscreen again
    this._closed = false;
    this._editing = inEditor(this);
    this._ro.observe(this);
    window.addEventListener("resize", this._onResize);
    window.addEventListener("glass-preview-dark", this._onPreviewDark);
    window.addEventListener("keydown", this._onKey, true);
    document.addEventListener("visibilitychange", this._onSeen);
    this._tick();
  }
  override disconnectedCallback() {
    super.disconnectedCallback();
    this._ro.disconnect();
    window.removeEventListener("resize", this._onResize);
    window.removeEventListener("glass-preview-dark", this._onPreviewDark);
    window.removeEventListener("keydown", this._onKey, true);
    document.removeEventListener("visibilitychange", this._onSeen);
    clearTimeout(this._timer);
    clearTimeout(this._calmT);
    // off the page nothing is kept: shown again it starts with the clock and looks at the player anew
    this._dropPlayer();
  }
  private _onResize = () => this._measure();
  private _onSeen = () => {
    if (!document.hidden) this._tick();
  };

  /** Drawn again as the second or the minute turns. */
  private _timer = 0;
  private _tick() {
    clearTimeout(this._timer);
    const c = this._config;
    const now = Date.now();
    const every = c?.seconds === "small" || c?.seconds === "panel" ? 1000 : 60000;
    this._timer = window.setTimeout(() => this._tick(), every - (now % every) + 5);
    if (this.hasUpdated) this.requestUpdate();
  }

  /* ── fullscreen ──────────────────────────────────────────────────────── */

  private _editing = false;
  private _closed = false;
  private _full = false;
  private get _canFull() {
    return !!this._config?.fullscreen && !this.preview && !this._editing;
  }
  private _onKey = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || !this._full || !this.getClientRects().length) return;
    e.stopPropagation();
    e.preventDefault();
    this._setClosed(true);
  };
  private _setClosed(v: boolean) {
    this._closed = v;
    this._awake = !v;
    this.requestUpdate();
  }
  /** touched: the button shows for a while */
  private _awake = false;
  private _calmT = 0;
  private _wake = () => {
    if (!this._canFull) return;
    if (!this._awake) ((this._awake = true), this.requestUpdate());
    clearTimeout(this._calmT);
    this._calmT = window.setTimeout(() => ((this._awake = false), this.requestUpdate()), 4000);
  };
  private _tap = (e: Event) => {
    if (this._editing || this.preview) return;
    for (const n of e.composedPath()) {
      if (n === e.currentTarget) break;
      if (n instanceof HTMLElement && n.matches("button, .player")) return;
    }
    if (hasAction(this._config.tap_action)) runAction(this, this._hass, { tap_action: this._config.tap_action }, "tap");
  };

  /** The stage goes to the browser's top layer: over the page whatever it sits in (a scaled or clipped parent too). */
  private _place(stage: HTMLElement) {
    // (not a copy drawn aside – the editor's probe)
    const want = this._canFull && !this._closed && getComputedStyle(this).visibility !== "hidden";
    const open = stage.matches(":popover-open, .over");
    if (want !== open) {
      if (want) {
        try {
          stage.setAttribute("popover", "manual");
          stage.showPopover();
        } catch {
          // an older browser: laid over the page as far as its place in it allows
          stage.removeAttribute("popover");
          stage.classList.add("over");
        }
      } else {
        stage.classList.remove("over");
        if (stage.hasAttribute("popover")) {
          stage.hidePopover?.();
          stage.removeAttribute("popover");
        }
      }
    }
    if (this._full !== want) {
      this._full = want;
      this.toggleAttribute("full", want);
      this._measure();
    }
  }

  /* ── size ────────────────────────────────────────────────────────────── */

  private _w = 0;
  private _h = 0;
  /** the sensors' */
  private _sw = 0;
  private _sh = 0;
  private _fillH?: number;
  private _measure() {
    const stage = this.renderRoot?.querySelector<HTMLElement>(".stage");
    if (!stage || !this.isConnected) return;
    if (this._config.fill_height !== false && !this._full) {
      const h = this.getClientRects().length ? roomToDock(this, 180, 0) : this._fillH;
      if (h !== this._fillH) ((this._fillH = h), this.requestUpdate());
    }
    const [w, h] = [stage.clientWidth, stage.clientHeight];
    const s = stage.querySelector<HTMLElement>(".sensors");
    const [sw, sh] = [s?.offsetWidth ?? 0, s?.offsetHeight ?? 0];
    if (w === this._w && h === this._h && sw === this._sw && sh === this._sh) return;
    if (sw !== this._sw || sh !== this._sh) this.partsGl.refresh();
    this._sw = sw;
    this._sh = sh;
    this._w = w;
    this._h = h;
    this.requestUpdate();
  }

  /** The clock's lay-out: which way it runs and how tall one panel is (px). */
  private _fit(groups: Group[], ap: string) {
    const c = this._config;
    const flip = c.layout !== "glass";
    const panels = flip || !!c.panel;
    const column = c.direction === "column" || (c.direction !== "row" && this._h > this._w * 1.05);
    // the sensors' place is left free: on both sides of a clock in the middle, so it stays there
    const [cv] = this._spot(c.position ?? "middle");
    const [sv, sh] = this._sensorsAt();
    const has = this._sh > 0;
    const edge = this._w * 0.025;
    const rh = this._sh * 1.4 + edge;
    const rw = this._sw + 2 * edge;
    const under = has && sv === "clock" ? this._sh * 1.9 : 0;
    const W = this._w - (has && sv === "middle" && cv === "middle" ? (/left|right/.test(c.position ?? "") ? rw : 2 * rw) : 0);
    const H = this._h - under - (has && (sv === "top" || sv === "bottom") ? (cv === "middle" ? 2 * rh : rh) : 0);
    const n = groups.length;
    let gw = RATIO;
    let gap = GAP;
    if (!panels) {
      const look = digitLook(this._weight(), () => this.requestUpdate());
      gw = 2 * digitCell(look) * BARE;
      gap = column ? 0.12 : digitCell(look, ":") * BARE;
    }
    // the small seconds and AM / PM stand beside the clock: in the middle of the screen are the digits alone
    const side = !panels && (c.seconds === "small" || ap) ? SIDE : 0;
    const w = (column ? gw : n * gw + (n - 1) * gap) + (/left|right/.test(c.position ?? "") ? side : 2 * side);
    const h = column ? n + (n - 1) * gap : 1;
    const outside = this._dateAt() === "above" || this._dateAt() === "below";
    const date = outside ? (this._dateSize() * 1.25 + clamp(c.date_gap, 0, 100, c.layout === "glass" && !c.panel ? 14 : 8)) / 100 : 0;
    const size = clamp(c.size, 10, 100, flip ? 100 : 80) / 100;
    const u = Math.max(8, Math.min((W * 0.95) / w, (H * 0.92) / (h + date)) * size);
    // at the same edge, with no room beside each other: the clock stands further in
    const ch = this._spot(c.position ?? "middle")[1];
    const pad = { top: 0, bottom: 0, left: 0, right: 0 };
    if (has && sv === cv && sv !== "middle" && (sh === ch || w * u + this._sw + 4 * edge > this._w)) pad[sv as "top" | "bottom"] = rh;
    if (has && sv === "middle" && cv === "middle" && sh === ch && ch !== "center") pad[sh as "left" | "right"] = rw;
    return { column, panels, flip, u, pad, gap: gap * u, side: /right/.test(c.position ?? "") ? side * u : 0 };
  }
  /** "top-left" → top, left; "top" → top, center */
  private _spot(at: string): [string, string] {
    const [v, h] = at.split("-");
    return [v, h ?? "center"];
  }
  private _dateAt() {
    const c = this._config;
    const at = c.date ?? (c.layout === "glass" ? "none" : "panels");
    return at === "panels" && c.layout === "glass" ? "none" : at;
  }
  private _dateSize() {
    return clamp(this._config.date_size, 2, 60, this._dateAt() === "panels" ? 6 : 14);
  }
  private _weight() {
    return clamp(this._config.number_weight, 100, 900, 600);
  }

  /* ── the time ────────────────────────────────────────────────────────── */

  /** the time zone the HA user picked: the server's, or this device's */
  private _zone() {
    const l = this._hass?.locale as { time_zone?: string } | undefined;
    return l?.time_zone === "server" ? this._hass?.config?.time_zone : undefined;
  }
  private _time() {
    const h12 = hour12(this._hass) ?? !!new Intl.DateTimeFormat(language(this._hass), { hour: "numeric" }).resolvedOptions().hour12;
    const parts = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23", timeZone: this._zone() }).formatToParts(new Date());
    const num = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
    const two = (n: number) => String(n).padStart(2, "0");
    const h = num("hour");
    const groups: Group[] = [
      { id: "h", text: h12 ? String(h % 12 || 12) : two(h) },
      { id: "m", text: two(num("minute")) },
    ];
    const sec = two(num("second"));
    if (this._config.seconds === "panel") groups.push({ id: "s", text: sec });
    return { groups, sec: this._config.seconds === "small" ? sec : "", ap: h12 ? (h < 12 ? "AM" : "PM") : "" };
  }
  private _fmt(o: Intl.DateTimeFormatOptions, lang = language(this._hass)) {
    const s = new Intl.DateTimeFormat(lang, { ...o, timeZone: this._zone() }).format(new Date());
    return s.charAt(0).toLocaleUpperCase(lang) + s.slice(1);
  }
  /** 22. 12. 2026 – in the order the HA user's profile asks for */
  private _numeric() {
    const order = (this._hass?.locale as { date_format?: string } | undefined)?.date_format;
    const o: Intl.DateTimeFormatOptions = { year: "numeric", month: "numeric", day: "numeric" };
    if (!order || order === "language" || order === "system") return this._fmt(o, order === "system" ? navigator.language : undefined);
    const parts = new Intl.DateTimeFormat(language(this._hass), { ...o, timeZone: this._zone() }).formatToParts(new Date());
    const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
    const sep = parts.find((p) => p.type === "literal")?.value ?? "/";
    return (({ DMY: ["day", "month", "year"], MDY: ["month", "day", "year"], YMD: ["year", "month", "day"] } as Record<string, string[]>)[order] ?? ["day", "month", "year"]).map(get).join(sep);
  }
  private _date() {
    return this._config.date_style === "numeric" ? this._numeric() : this._fmt({ weekday: "long", day: "numeric", month: "long" });
  }

  /* ── the background ──────────────────────────────────────────────────── */

  private _bgKind() {
    const k = this._config.background ?? (this._config.layout === "glass" ? "radial" : "color");
    // nothing behind it on a whole screen
    return k === "none" && this._full ? "color" : k;
  }
  private _bgColors(): [string, string] {
    const c = this._config;
    const glass = c.layout === "glass";
    const one = this._bgKind() === "color";
    return [cssColor(c.background_color) ?? (one && !glass ? "#000" : "#4a6a69"), cssColor(c.background_color_2) ?? "#0b1113"];
  }
  private _bgImg?: HTMLImageElement;
  private _media?: { id: string; url?: string };
  private _bgUrl() {
    const i = this._config.image;
    const id = typeof i === "string" ? i : i?.media_content_id;
    if (this._bgKind() !== "image" || !id) return undefined;
    if (!id.startsWith("media-source://")) return assetUrl(id);
    // one uploaded through Home Assistant has an address of its own; the library's are asked for (signed, for a day)
    const up = /^media-source:\/\/image_upload\/([^/]+)/.exec(id);
    if (up) return `/api/image/serve/${up[1]}/original`;
    if (this._media?.id !== id && this._hass) {
      const m: { id: string; url?: string } = { id };
      this._media = m;
      this._hass.callWS<{ url: string }>({ type: "media_source/resolve_media", media_content_id: id }).then(
        (r) => ((m.url = r.url), this.requestUpdate()),
        () => undefined,
      );
    }
    return this._media?.url;
  }
  private _bgStyle() {
    const kind = this._bgKind();
    const [a, b] = this._bgColors();
    if (kind === "none") return "";
    if (kind === "color") return `background:${a}`;
    if (kind === "linear") return `background:linear-gradient(${clamp(this._config.background_angle, 0, 360, 160)}deg, ${a}, ${b})`;
    if (kind === "radial") return `background:radial-gradient(circle farthest-corner at 50% 50%, ${a}, ${b})`;
    const url = this._bgUrl();
    const dim = clamp(this._config.image_dim, 0, 90, 20) / 100;
    return `background-color:#000${url ? `;background-image:linear-gradient(rgba(0,0,0,${dim}), rgba(0,0,0,${dim})), url("${url.replace(/["\\\n]/g, encodeURIComponent)}")` : ""}`;
  }

  /** The same background (and the panels on it) painted for the glass to bend, only when it changed. */
  private _bgKey = "";
  private _paint(stage: HTMLElement) {
    const kind = this._bgKind();
    const url = this._bgUrl();
    if (url && this._bgImg?.dataset.src !== url) {
      const img = new Image();
      if (new URL(url, location.href).origin !== location.origin) img.crossOrigin = "anonymous";
      img.dataset.src = url;
      img.onload = () => ((this._bgKey = ""), this.requestUpdate());
      img.src = url;
      this._bgImg = img;
    }
    const img = url ? this._bgImg : undefined;
    const ready = !!img?.complete && !!img.naturalWidth;
    const [a, b] = this._bgColors().map((x) => resolveColor(stage, x) ?? "#000");
    const plain = !this._config.panel_glass;
    const boxes = plain ? [...stage.querySelectorAll<HTMLElement>(".gpanel")] : [];
    const place = boxes.map((x) => `${x.offsetLeft},${x.offsetTop},${x.offsetWidth}`).join();
    const clock = stage.querySelector<HTMLElement>(".clock");
    const key = [kind, a, b, this._config.background_angle, this._config.image_dim, url, ready, this._w, this._h, place, clock?.style.transform, this._config.panel_color, this._config.panel_opacity, this._config.panel_radius].join("|");
    if (key === this._bgKey || !this._w) return false;
    this._bgKey = key;
    const k = Math.min(1, 1400 / Math.max(this._w, this._h));
    this._under.paint(
      stage,
      ["#000"],
      [],
      (g, box, kk) => {
        const w = g.canvas.width;
        const h = g.canvas.height;
        let fill: string | CanvasGradient = a;
        if (kind === "linear") {
          const r = (clamp(this._config.background_angle, 0, 360, 160) * Math.PI) / 180;
          const l = (Math.abs(w * Math.sin(r)) + Math.abs(h * Math.cos(r))) / 2;
          fill = g.createLinearGradient(w / 2 - Math.sin(r) * l, h / 2 + Math.cos(r) * l, w / 2 + Math.sin(r) * l, h / 2 - Math.cos(r) * l);
        } else if (kind === "radial") fill = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.hypot(w, h) / 2);
        if (typeof fill !== "string") (fill.addColorStop(0, a), fill.addColorStop(1, b));
        g.fillStyle = kind === "image" ? "#000" : fill;
        g.fillRect(0, 0, w, h);
        if (img && ready) {
          const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
          g.drawImage(img, (w - img.naturalWidth * s) / 2, (h - img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s);
          g.fillStyle = `rgba(0,0,0,${clamp(this._config.image_dim, 0, 90, 20) / 100})`;
          g.fillRect(0, 0, w, h);
        }
        for (const p of boxes) {
          const r = p.getBoundingClientRect();
          g.globalAlpha = this._panelAlpha();
          g.fillStyle = resolveColor(stage, this._panelColor()) ?? "#232427";
          g.beginPath();
          const rad = this._radius() * r.width * kk;
          if (g.roundRect) g.roundRect((r.left - box.left) * kk, (r.top - box.top) * kk, r.width * kk, r.height * kk, rad);
          else g.rect((r.left - box.left) * kk, (r.top - box.top) * kk, r.width * kk, r.height * kk);
          g.fill();
        }
        g.globalAlpha = 1;
        // light or dark behind the clock: its text and the glass's edges follow
        try {
          const d = g.getImageData(Math.floor(w * 0.2), Math.floor(h * 0.3), Math.max(1, Math.floor(w * 0.6)), Math.max(1, Math.floor(h * 0.4))).data;
          let sum = 0;
          let n = 0;
          for (let i = 0; i < d.length; i += 4 * 97) ((sum += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]), n++);
          this._setLight(kind !== "none" ? sum / n > 150 : !this.hasAttribute("dark"));
        } catch {
          // a picture from another server that doesn't allow reading it: the glass gets the colours alone
          this._bgImg = undefined;
          this._setLight(false);
        }
      },
      k,
    );
    return true;
  }
  private _setLight(v: boolean) {
    this.toggleAttribute("light-bg", v);
  }

  private _panelColor() {
    return cssColor(this._config.panel_color) ?? "#232427";
  }
  private _panelAlpha() {
    return clamp(this._config.panel_opacity, 0, 100, 100) / 100;
  }
  private _radius() {
    return clamp(this._config.panel_radius, 0, 40, 7) / 100;
  }

  /* ── the player ──────────────────────────────────────────────────────── */

  private _player?: HTMLElement & { hass?: HomeAssistant; refill?: () => void };
  protected override forwardHass(hass: HomeAssistant) {
    if (this._player) this._player.hass = hass;
  }
  private _playerEl() {
    if (!this._player) {
      const c = this._config;
      const pass = ["entity", "entities", "follow_playing", "clock", "visualizer", "controls_glass", "controls_color", "accent_color", "play_color", "fonts", "icons", "animations"];
      const cfg: BaseCardConfig = { type: "custom:glass-media", layout: "screen" };
      for (const k of pass) if (c[k] !== undefined) cfg[k] = c[k];
      if (!cfg.entity && this._players().length) cfg.entity = this._players()[0];
      this._player = createCard(cfg, this._hass);
      if (c.layout !== "player") {
        const p = this._player as FacePlayer;
        p.keepFace = true;
        p.onFace = () => this.requestUpdate();
      }
      // edge to edge: its corners are the stage's
      this._player.style.setProperty("--g-radius", "0px");
    }
    return this._player;
  }
  /** clocks with `music`: the player is on the page (`_on`) – on its way in or out too – and covers the clock (`_music`) */
  private _on = false;
  private _music = false;
  private _leaving = false;
  private _musicT = 0;
  /** since when nothing plays */
  private _quiet = 0;
  /** what the players said when there turned out to be nothing to show: not tried again until it changes */
  private _dud = "";
  /** a transition begun later makes the ones before it void */
  private _swapN = 0;

  /** It plays, by what Home Assistant says – unless the song is long over and nothing was heard of it since (a player lost in the middle). */
  private _plays(id: string) {
    const st = this._hass?.states[id];
    if (!st || !PLAYING.has(st.state)) return false;
    const a = st.attributes;
    const from = Date.parse(a.media_position_updated_at ?? "");
    const left = Number(a.media_duration) - Number(a.media_position);
    if (!(Number(a.media_duration) > 0) || !Number.isFinite(left) || !Number.isFinite(from)) return true;
    return Date.now() < Math.max(from + left * 1000, Date.parse(st.last_updated)) + 120000;
  }
  private _told() {
    return this._players().map((id) => {
      const st = this._hass?.states[id];
      return [st?.state, st?.last_changed, st?.attributes.media_title, st?.attributes.media_artist, st?.attributes.media_channel].join();
    }).join("|");
  }
  private _followMusic() {
    const c = this._config;
    if (c.layout === "player" || !c.music) {
      if (this._on) this._dropPlayer();
      return;
    }
    clearTimeout(this._musicT);
    const player = this._player as FacePlayer | undefined;
    const rest = this._on && player?.resting === true;
    const plays = !rest && this._players().some((id) => this._plays(id));
    if (plays) {
      this._quiet = 0;
      if ((!this._on || this._leaving) && this._dud !== this._told()) this._enter();
      return;
    }
    if (!this._on || this._leaving) return;
    this._quiet ||= Date.now();
    // a pause may go on; with nothing to play there is nothing to wait for (a moment: some say so between two songs)
    const paused = !rest && this._players().some((id) => this._hass?.states[id]?.state === "paused");
    const wait = clamp(c.music_delay, 0, 3600, 30);
    const left = this._quiet + (paused ? wait : Math.min(wait, 3)) * 1000 - Date.now();
    if (left <= 0) this._leave();
    else this._musicT = window.setTimeout(() => this.requestUpdate(), left + 20);
  }
  private _dropPlayer() {
    clearTimeout(this._musicT);
    this._swapN++;
    this._on = this._music = this._leaving = false;
    this._quiet = 0;
    this._dud = "";
  }

  /** The player comes over the clock: drawn unseen first, its cover loaded – never an empty one. */
  private async _enter() {
    const n = ++this._swapN;
    this._on = true;
    this._leaving = false;
    this.requestUpdate();
    await new Promise((r) => setTimeout(r));
    await this.updateComplete;
    const p = this._player as FacePlayer | undefined;
    await Promise.race([p?.updateComplete, pause(1500)]);
    if (n !== this._swapN) return;
    if (p?.resting !== false) {
      this._dud = this._told();
      this._on = this._music = false;
      this.requestUpdate();
      return;
    }
    const covers = [...(p.shadowRoot?.querySelectorAll("img") ?? [])].map((i) => i.decode().catch(() => undefined));
    await Promise.race([Promise.all(covers), pause(1500)]);
    if (n !== this._swapN || !(await this._swap(true, n))) return;
    this._music = true;
    this.requestUpdate();
  }
  private async _leave() {
    const n = ++this._swapN;
    this._leaving = true;
    this._music = false;
    this._dud = this._told();
    this.requestUpdate();
    await new Promise((r) => setTimeout(r));
    await this.updateComplete;
    if (n !== this._swapN || !(await this._swap(false, n))) return;
    this._on = this._leaving = false;
    this._quiet = 0;
    this.requestUpdate();
  }
  /** One into the other as `transition` says; false when another one began meanwhile. */
  private async _swap(show: boolean, n: number) {
    const el = this.renderRoot.querySelector<HTMLElement>(".player.over-clock");
    const veil = this.renderRoot.querySelector<HTMLElement>(".veil");
    if (!el || !veil) return n === this._swapN;
    const kind = document.hidden || this._config.animations === false ? "none" : (this._config.transition ?? "fade");
    const ms = clamp(this._config.transition_time, 0.1, 10, 1.2) * 1000;
    const to = async (x: HTMLElement, v: number, t: number) => {
      const from = getComputedStyle(x).opacity;
      x.getAnimations().forEach((a) => a.cancel());
      x.style.opacity = String(v);
      if (Number(from) === v) return;
      await Promise.race([x.animate({ opacity: [from, String(v)] }, { duration: t, easing: "ease-in-out" }).finished.catch(() => undefined), pause(t + 200)]);
    };
    if (kind === "black") {
      await to(veil, 1, ms / 2);
      if (n !== this._swapN) return false;
      el.style.opacity = show ? "1" : "0";
      await to(veil, 0, ms / 2);
    } else {
      veil.style.opacity = "0";
      if (kind === "none") el.style.opacity = show ? "1" : "0";
      else await to(el, show ? 1 : 0, ms);
    }
    return n === this._swapN;
  }

  /* ── the sensors ─────────────────────────────────────────────────────── */

  private _sensors(c = this._config): SensorItem[] {
    return (c.sensors ?? []).map((s) => (typeof s === "string" ? { entity: s } : s)).filter((s) => s && (s.entity || s.entities?.length || s.text));
  }
  /** their place: clock – right under it (a player alone has none: at the bottom) */
  private _sensorsAt(): [string, string] {
    const at = this._config.sensors_position ?? "bottom";
    if (at === "middle") return this._config.layout === "player" ? ["bottom", "center"] : ["clock", "center"];
    return this._spot(at);
  }
  private _sensorsEl() {
    const c = this._config;
    const hass = this._hass!;
    const mat = c.sensors_glass && c.sensors_glass !== "none" ? act({ cls: `mat mat-${c.sensors_glass}`, style: matTint(c.sensors_color) }, c, "sensors") : undefined;
    const items = this._sensors().map((s) => {
      if (!evalCondition(s.visible, hass, s.entity)) return nothing;
      const x = applyRules(s, s.rules, hass, s.entity);
      const st = x.entity ? hass.states[x.entity] : undefined;
      if (x.hidden || ((x.hide_unavailable ?? true) && x.entity && !x.entities && isUnavailable(st))) return nothing;
      const { text } = displayText(hass, x);
      const col = cssColor(x.color);
      const own = x.icon ?? (st?.attributes.icon as string | undefined);
      const icon =
        own === "none"
          ? nothing
          : own
            ? html`<ha-icon .icon=${own} style=${col ? `color:${col}` : ""}></ha-icon>`
            : st
              ? html`<ha-state-icon .hass=${hass} .stateObj=${st} style=${col ? `color:${col}` : ""}></ha-state-icon>`
              : nothing;
      return html`<span class="sensor ${mat?.cls ?? ""}" style=${mat?.style ?? ""}>${icon}${x.name ? html`<span class="sname">${x.name}</span>` : nothing}${text ? html`<span class="sval">${text}</span>` : nothing}</span>`;
    });
    if (items.every((i) => i === nothing)) return nothing;
    const [v, h] = this._sensorsAt();
    const column = c.sensors_direction === "column" || (c.sensors_direction !== "row" && v === "middle");
    const fs = Math.max(9, (clamp(c.sensors_size, 1, 20, 3.5) / 100) * Math.min(this._w, this._h));
    const tc = cssColor(c.sensors_text_color);
    const style = `font-size:${fs.toFixed(1)}px;gap:${(clamp(c.sensors_gap, 0, 400, mat ? 60 : 140) / 100).toFixed(2)}em${column ? "" : `;max-width:${(this._w * 0.95).toFixed(0)}px`}${tc ? `;--sens:${tc}` : ""}`;
    const el = html`<div class="sensors ${column ? "column" : ""} ${h}" style=${style}>${items}</div>`;
    if (v === "clock") return el;
    const move = this._shift();
    return html`<div class="sholder" style="align-items:${ALONG[v]};justify-content:${ALONG[h]}${move ? `;transform:${move}` : ""}">${el}</div>`;
  }
  /** against burn-in: a few px every minute, a round of 35 minutes */
  private _shift() {
    const d = new Date();
    return (this._config.shift ?? this._full) ? `translate(${(((d.getMinutes() % 7) - 3) * 0.005 * this._w).toFixed(1)}px, ${(((d.getMinutes() % 5) - 2) * 0.007 * this._h).toFixed(1)}px)` : "";
  }

  /* ── drawing ─────────────────────────────────────────────────────────── */

  private _flips = new Map<string, Flip>();
  /** A panel's number: turning over when it changed since the last drawing. */
  private _flipOf(g: Group): Flip {
    const was = this._flips.get(g.id);
    if (was?.text === g.text) return was;
    const move = !!was && !document.hidden && canMove(this) && !this._music;
    const f: Flip = { text: g.text, old: was?.text ?? g.text, n: (was?.n ?? 0) + 1, on: move };
    this._flips.set(g.id, f);
    return f;
  }

  private _num(text: string) {
    const fs = this._flipFs * (clamp(this._config.number_size, 30, 120, 100) / 100);
    return html`<svg viewBox="0 0 ${RATIO * 100} 100" aria-hidden="true">${svg`<text x=${(RATIO * 50 + (this._flipInk(text) * fs) / 100).toFixed(2)} y=${(50 + (FLIP_CAP * fs) / 2).toFixed(2)} font-size=${fs.toFixed(2)} text-anchor="middle">${text}</text>`}</svg>`;
  }
  /** the digits' size in a panel 100 high: 90 % of its width or 78 % of its height, whichever is reached first */
  private get _flipFs() {
    const g = (GlassScreensaver._pen ??= document.createElement("canvas").getContext("2d")!);
    g.font = `700 100px "${FLIP_FONT}", "Roboto Condensed", "Arial Narrow", sans-serif`;
    return Math.min((RATIO * 90) / (g.measureText("00").width / 100), 78 / FLIP_CAP);
  }
  /** how far to move a number for its ink to stand in the middle of its panel (px at a 100px font) */
  private _flipInk(text: string) {
    void this._flipFs;
    const m = GlassScreensaver._pen!.measureText(text);
    return (m.width - (m.actualBoundingBoxRight - m.actualBoundingBoxLeft)) / 2;
  }
  private static _pen?: CanvasRenderingContext2D;

  private _flipPanel(g: Group, labels: unknown) {
    const f = this._flipOf(g);
    const mat = this._config.panel_glass;
    return html`<div class="fcard ${mat ? "on-mat" : ""}">
      ${mat ? this._matPanel(mat) : nothing}
      ${keyed(
        f.n,
        html`<div class="turn" data-g=${g.id} ?data-go=${f.on}>
          <div class="half top a">${this._num(f.text)}</div>
          <div class="half bot b">${this._num(f.on ? f.old : f.text)}</div>
          ${f.on
            ? html`<div class="half top flap fa">${this._num(f.old)}</div>
                <div class="half bot flap fb">${this._num(f.text)}</div>`
            : nothing}
        </div>`,
      )}
      ${labels}
    </div>`;
  }
  private _matPanel(mat: Material) {
    const m = act({ cls: `mat mat-${mat}`, style: matTint(this._config.panel_color) }, this._config, "panel");
    return html`<div class="mpanel ${m.cls}" style="${m.style};opacity:${this._panelAlpha()}"></div>`;
  }

  /** A leaf falls: the old upper half folds down to the seam, the new lower one opens under it. */
  private _turn(el: HTMLElement) {
    if (!el.hasAttribute("data-go") || el.dataset.run) return;
    el.dataset.run = "1";
    const f = this._flips.get(el.dataset.g!);
    const q = (s: string) => el.querySelector<HTMLElement>(s)!;
    const N = 12;
    const ms = 520;
    // the depth on the falling leaf alone: browsers draw what stands in a 3D scene without smooth edges
    const deep = Math.round(el.clientHeight * 1.6);
    // what a leaf at this angle covers of its half, seen from 1.6 panels away
    const cover = (deg: number) => {
      const r = (deg * Math.PI) / 180;
      return Math.min(1, Math.max(0, (Math.cos(r) * 1.6) / (1.6 - 0.5 * Math.sin(r))));
    };
    const fa: Keyframe[] = [], fb: Keyframe[] = [], a: Keyframe[] = [], b: Keyframe[] = [];
    for (let i = 0; i <= N; i++) {
      const x = i / N;
      const down = 90 * x * x;
      const up = 90 * (1 - x) * (1 - x);
      // the halves under a leaf are cut where it lies over them: a see-through panel never shows two numbers in one place
      fa.push({ transform: `perspective(${deep}px) rotateX(${-down}deg)`, filter: `brightness(${1 - 0.45 * x})` });
      a.push({ clipPath: `inset(0 0 ${(cover(down) * 100).toFixed(1)}% 0)` });
      fb.push({ transform: `perspective(${deep}px) rotateX(${up}deg)`, filter: `brightness(${1 + 0.25 * (1 - x)})` });
      b.push({ clipPath: `inset(${(cover(up) * 100).toFixed(1)}% 0 0 0)` });
    }
    const half = ms / 2;
    q(".fa").animate(fa, { duration: half, fill: "forwards" });
    q(".a").animate(a, { duration: half, fill: "both" });
    q(".b").animate(b, { duration: half, delay: half, fill: "forwards" });
    const last = q(".fb").animate(fb, { duration: half, delay: half, fill: "both" });
    const done = () => {
      if (!f || !f.on || this._flips.get(el.dataset.g!) !== f) return;
      f.on = false;
      f.n++;
      this.requestUpdate();
    };
    last.onfinish = done;
    last.oncancel = done;
  }

  private _glassDigits(text: string, extra: unknown = nothing) {
    const c = this._config;
    const gl = this._numGl;
    const m = gl ? { ...liqPart(c.number_glass ?? "liquid-gl"), style: matTint(c.number_color, clamp(c.number_tint, 5, 100, 55)) } : { cls: "plain", style: "" };
    const col = cssColor(c.number_color);
    return html`<span class="digits" style=${!gl && col ? `color:${col}` : ""}
      >${[...text].map((ch) => html`<span class="gd ${m.cls}" style=${m.style} data-ch=${ch}>${gl ? nothing : ch}</span>`)}${extra}</span
    >`;
  }
  private get _numGl() {
    const m = this._config.number_glass;
    return webglAvailable && (!m || m === "liquid-gl" || m === "dark-liquid-gl");
  }

  private _clock() {
    const c = this._config;
    const { groups, sec, ap } = this._time();
    const f = this._fit(groups, ap);
    const inPanels = this._dateAt() === "panels";
    const small = (cls: string, text: string) => (text ? html`<span class="lab ${cls}">${text}</span>` : nothing);
    let body: unknown;
    if (f.flip) {
      body = groups.map((g) =>
        this._flipPanel(
          g,
          html`${g.id === "h" ? html`${inPanels ? small("up date", this._numeric()) : nothing}${small("left ap", ap)}` : nothing}
          ${g.id === "m" ? html`${inPanels ? small("up date", this._fmt({ weekday: "long" })) : nothing}${small("right sec", sec)}` : nothing}`,
        ),
      );
    } else {
      const mat = c.panel_glass;
      const last = groups.length - 1;
      body = groups.map((g, i) => {
        // AM / PM up beside the clock, the seconds down there – with the hours above the minutes each by its own
        const up = i === (f.column ? 0 : last) ? ap : "";
        const down = i === last ? sec : "";
        const side = !f.panels && (up || down) ? html`<span class="side"><span class="ap">${up}</span><span class="sec">${down}</span></span>` : nothing;
        const digits = this._glassDigits(g.text);
        return html`${i && !f.panels && !f.column ? html`<span class="colon">${this._glassDigits(":")}</span>` : nothing}${f.panels
          ? html`<div class="fcard glassy g-${g.id}">
              ${mat ? this._matPanel(mat) : html`<div class="gpanel"></div>`}${digits}${g.id === "h" ? small("left ap", ap) : nothing}${g.id === "m" ? small("right sec", sec) : nothing}
            </div>`
          : html`<div class="bare g-${g.id}">${digits}${side}</div>`}`;
      });
    }
    const dm = c.date_glass && c.date_glass !== "none" ? act({ cls: `mat mat-${c.date_glass}`, style: "" }, c, "date") : undefined;
    const date =
      this._dateAt() === "above" || this._dateAt() === "below"
        ? html`<div class="dline ${c.date_align ?? "center"}"><span class="date ${dm ? `pill ${dm.cls}` : ""}" style=${dm?.style ?? ""}>${this._date()}</span></div>`
        : nothing;
    const [v, hz] = this._spot(c.position ?? "middle");
    const shift = this._shift();
    const pads = Object.entries(f.pad).filter(([, x]) => x).map(([k, x]) => `;padding-${k}:${x.toFixed(1)}px`).join("");
    const col = cssColor(c.number_color);
    const dc = cssColor(c.date_color);
    const vars = [
      `--u:${f.u.toFixed(2)}px`,
      `--gap:${f.gap.toFixed(2)}px`,
      `--ds:${((this._dateSize() / 100) * f.u).toFixed(2)}px`,
      `--dg:${((clamp(c.date_gap, 0, 100, c.layout === "glass" && !c.panel ? 14 : 8) / 100) * f.u).toFixed(2)}px`,
      `--rad:${(this._radius() * RATIO * f.u).toFixed(1)}px`,
      `--panel:color-mix(in srgb, ${this._panelColor()} ${this._panelAlpha() * 100}%, transparent)`,
      f.side ? `margin-right:${f.side.toFixed(1)}px` : "",
      f.flip && col ? `--num:${col}` : "",
      dc ? `--date:${dc}` : "",
      shift ? `transform:${shift}` : "",
    ];
    return html`<div class="holder" style="align-items:${ALONG[v] ?? "center"};justify-content:${ALONG[hz] ?? "center"}${pads}">
      <div class="clock ${f.flip ? "flip" : "glass"} ${f.column ? "column" : ""}" style=${vars.filter(Boolean).join(";")} @transitionend=${this._settled} role="img" aria-label="${groups.map((g) => g.text).join(":")} ${ap}">
        ${this._dateAt() === "above" ? date : nothing}
        ${keyed(`${f.panels}${f.column}`, html`<div class="row">${body}</div>`)}
        ${this._dateAt() === "below" ? date : nothing} ${this._sensorsAt()[0] === "clock" ? this._sensorsEl() : nothing}
      </div>
    </div>`;
  }

  protected override willUpdate(changed: PropertyValues) {
    super.willUpdate(changed);
    this.toggleAttribute("dark", this.nightNow());
    if (this._config && this._hass) this._followMusic();
  }

  protected override render() {
    const c = this._config;
    if (!c || !this._hass) return nothing;
    const only = c.layout === "player";
    const player = only || this._on;
    const sens = this._w && this._sensors().length && (only || this._sensorsAt()[0] !== "clock") ? this._sensorsEl() : nothing;
    const fill = c.fill_height !== false;
    const height = this._full ? "" : fill ? `height:${this._fillH ?? 320}px;min-height:0` : `min-height:${clamp(c.height, 80, 4000, 260)}px`;
    const cm = act({ cls: `mat mat-${c.close_glass ?? "dark"}`, style: matTint(c.close_color) }, c, "close");
    const dim = clamp(c.dim, 0, 95, 0) / 100;
    const none = only && !this._players().length;
    return html`<div class="stage ${this._awake ? "awake" : ""}" style="${height};${this._bgStyle()}" @pointermove=${this._wake} @pointerdown=${this._wake} @click=${this._tap}>
      ${this._under.canvas} ${only || !this._w ? nothing : this._clock()}
      ${none ? html`<div class="pick">${tr("Pick a media player")}</div>` : player ? html`<div class="player ${only ? "" : `over-clock ${this._music ? "shown" : ""}`}" data-fill>${this._playerEl()}</div>${only ? nothing : html`<div class="veil"></div>`}` : nothing}
      ${sens === nothing ? nothing : html`<div class="sensors-at ${only || c.sensors_on_player ? "over" : ""}">${sens}</div>`}
      ${dim ? html`<div class="dim" style="opacity:${dim}"></div>` : nothing}
      ${this._canFull
        ? html`<button class="full-btn ${cm.cls}" style=${cm.style} aria-label=${this._full ? tr("Close") : tr("Fullscreen")} @click=${() => this._setClosed(!this._closed)}>
            <ha-icon icon=${this._closed ? "mdi:fullscreen" : "mdi:close"}></ha-icon>
          </button>`
        : nothing}
    </div>`;
  }

  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    const stage = this.renderRoot.querySelector<HTMLElement>(".stage");
    if (!stage) return;
    this._place(stage);
    if (!this._w) this._measure();
    this._ro.observe(stage);
    const sens = stage.querySelector<HTMLElement>(".sensors");
    if (sens !== this._sensEl) {
      if (this._sensEl) this._ro.unobserve(this._sensEl);
      if ((this._sensEl = sens)) this._ro.observe(sens);
      this._measure();
    }
    this._player?.refill?.();
    const c = this._config;
    if (c.layout === "player") return;
    if (c.layout !== "glass" && !GlassScreensaver._font) {
      GlassScreensaver._font = true;
      loadFlipFont();
      document.fonts.load(`700 100px "${FLIP_FONT}"`, "0").then(() => this.requestUpdate(), () => undefined);
    }
    // a date longer than the screen is wide: smaller
    const date = stage.querySelector<HTMLElement>(".dline .date");
    if (date) {
      date.style.fontSize = "";
      const r = (this._w * 0.94) / Math.max(1, date.offsetWidth);
      if (r < 1) date.style.fontSize = `calc(var(--ds) * ${r.toFixed(3)})`;
    }
    stage.querySelectorAll<HTMLElement>(".turn").forEach((x) => this._turn(x));
    this._glass(stage);
  }
  private _sensEl: HTMLElement | null = null;
  private static _font = false;

  /** The glass digits: laid out, their shapes set (or sent on their way to the next), the glass painted. */
  private _glass(stage: HTMLElement) {
    const digits = [...stage.querySelectorAll<HTMLElement>(".gd")];
    if (digits.length) {
      const c = this._config;
      const look = digitLook(this._weight(), () => this.requestUpdate());
      const u = parseFloat(stage.querySelector<HTMLElement>(".clock")!.style.getPropertyValue("--u"));
      // in a panel: 84 % of its width or 74 % of its height
      const px = c.panel ? Math.min((RATIO * 0.84) / (2 * digitCell(look)), 0.74 / 0.7) * u * (clamp(c.number_size, 30, 120, 100) / 100) : u * BARE;
      const ticking = c.seconds === "panel";
      const kind = !canMove(this) || document.hidden || this._music ? "none" : (c.animate_number ?? "melt");
      for (const el of digits) {
        const ch = el.dataset.ch!;
        sizeGlassDigit(el, ch, look, px);
        el.style.setProperty("--fs", `${px}`);
        if (!el.classList.contains("liq")) {
          const ink = digitInk(ch, look);
          el.style.font = `${this._weight()} ${px}px/1 ${look.family}`;
          el.style.transform = `translate(${ink.dx}em, ${ink.dy}em)`;
          continue;
        }
        setGlassDigit(el, ch, look, { kind, ms: kind === "roll" ? 420 : ticking && el.closest(".g-s") ? 700 : 1400, weight: clamp(c.morph_weight, 100, 900, 0) }, () => this._digits.renderOnly([el]));
      }
    }
    if (digits.length) this._center(stage);
    // the background or the panels moved: every part's glass again
    if (this._paint(stage) && (digits.length || glassParts(this._config))) {
      this._digits.refresh();
      this.partsGl.refresh();
    }
  }

  /**
   * What is seen stands in the middle, not the digits' cells: a 1 at one end is narrower than an 8 at
   * the other. Moves as slowly as a digit changes; the seconds stay put (they would sway every second).
   */
  private _center(stage: HTMLElement) {
    const c = this._config;
    const look = digitLook(this._weight(), () => this.requestUpdate());
    const move = (box: HTMLElement | null, first?: HTMLElement, last?: HTMLElement) => {
      if (!box || !first || !last) return;
      const w = (el: HTMLElement) => digitInk(el.closest(".g-s") ? "0" : el.dataset.ch!, look).w;
      const x = ((w(first) - w(last)) / 4) * parseFloat(first.style.getPropertyValue("--fs"));
      box.style.transform = Math.abs(x) > 0.2 ? `translateX(${x.toFixed(1)}px)` : "";
    };
    const ends = (box: Element): [HTMLElement?, HTMLElement?] => {
      const d = [...box.querySelectorAll<HTMLElement>(".gd")];
      return [d[0], d[d.length - 1]];
    };
    const row = stage.querySelector<HTMLElement>(".row")!;
    if (c.panel || row.parentElement!.classList.contains("column")) row.querySelectorAll<HTMLElement>(".digits").forEach((d) => d.closest(".g-s") || move(d, ...ends(d)));
    else move(row, ...ends(row));
  }
  /** it came to its place: the glass bends what is behind it there */
  private _settled = (e: TransitionEvent) => {
    if (e.propertyName === "transform") (this._digits.refresh(), this.partsGl.refresh());
  };

  override getCardSize() {
    return 6;
  }
  getGridOptions() {
    return this._config?.fill_height === false ? { columns: 12, rows: 4, min_rows: 2, min_columns: 4 } : { columns: "full" };
  }

  static override styles = [
    GlassElement.styles,
    materials,
    css`
      :host {
        display: block;
        height: 100%;
      }
      .stage {
        position: relative;
        isolation: isolate;
        box-sizing: border-box;
        width: 100%;
        height: 100%;
        overflow: hidden;
        border: 0;
        margin: 0;
        padding: 0;
        border-radius: var(--g-radius);
        background-size: cover;
        background-position: center;
        color: #fff;
        --g-text: #fff;
        --g-text-2: rgba(255, 255, 255, 0.72);
        -webkit-user-select: none;
        user-select: none;
        -webkit-tap-highlight-color: transparent;
      }
      :host([light-bg]) .stage {
        color: #1c1c1e;
        --g-text: #1c1c1e;
        --g-text-2: rgba(28, 28, 30, 0.7);
      }
      :host([full]) .stage {
        position: fixed;
        inset: 0;
        width: 100vw;
        height: 100vh;
        height: 100dvh;
        max-width: none;
        max-height: none;
        border-radius: 0;
        z-index: 9999;
        cursor: none;
        overscroll-behavior: contain;
        touch-action: manipulation;
      }
      :host([full]) .stage.awake {
        cursor: auto;
      }
      .holder {
        position: absolute;
        inset: 0;
        display: flex;
        padding: 2.5%;
      }
      .clock {
        flex: none;
        display: flex;
        flex-direction: column;
        transition: transform 3s ease-in-out;
      }
      .row {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: var(--gap);
      }
      .glass .row,
      .digits {
        transition: transform 1.4s ease-in-out;
      }
      .column .row {
        flex-direction: column;
      }
      .clock.glass:not(.column) .row:has(.bare) {
        gap: 0;
      }

      /* ---- the date ---- */
      .dline {
        display: flex;
        width: 0;
        min-width: 100%;
        justify-content: center;
        white-space: nowrap;
      }
      .dline.left {
        justify-content: flex-start;
      }
      .dline.right {
        justify-content: flex-end;
      }
      .dline:first-child {
        margin-bottom: var(--dg);
      }
      .dline:last-child {
        margin-top: var(--dg);
      }
      .date {
        flex: none;
        font-family: var(--gt-date-font, inherit);
        font-size: var(--ds);
        font-weight: var(--gt-date-weight, 500);
        font-style: var(--gt-date-style, normal);
        letter-spacing: var(--gt-date-spacing, 0);
        line-height: 1.25;
        color: var(--date, var(--g-text-2));
      }
      .date.pill {
        position: relative;
        padding: 0.18em 0.7em;
        border-radius: 99em;
        color: var(--date, var(--g-text));
      }
      .flip .date {
        font-family: var(--gt-date-font, "Glass Flip", "Roboto Condensed", "Arial Narrow", sans-serif);
        font-weight: var(--gt-date-weight, 700);
        letter-spacing: var(--gt-date-spacing, 0.02em);
      }

      /* ---- flip clock ---- */
      .fcard {
        position: relative;
        flex: none;
        width: calc(var(--u) * 1.28);
        height: var(--u);
        font-family: "Glass Flip", "Roboto Condensed", "Arial Narrow", sans-serif;
      }
      .turn {
        position: absolute;
        inset: 0;
      }
      .half {
        position: absolute;
        left: 0;
        width: 100%;
        height: calc(50% - var(--u) * 0.0055);
        overflow: hidden;
        background: var(--panel);
      }
      .half.top {
        top: 0;
        border-radius: var(--rad) var(--rad) 0 0;
        transform-origin: 50% calc(100% + var(--u) * 0.0055);
      }
      .half.bot {
        bottom: 0;
        border-radius: 0 0 var(--rad) var(--rad);
        transform-origin: 50% calc(var(--u) * -0.0055);
      }
      .half svg {
        position: absolute;
        left: 0;
        width: 100%;
        height: var(--u);
        fill: var(--num, #b3b4b7);
        font-weight: 700;
      }
      .half.top svg {
        top: 0;
      }
      .half.bot svg {
        bottom: 0;
      }
      .fcard.on-mat .half {
        background: none;
      }
      .fcard.on-mat .flap {
        background: color-mix(in srgb, var(--g-text) 12%, transparent);
      }
      .fcard.on-mat .turn::after {
        content: "";
        position: absolute;
        left: 0;
        right: 0;
        top: calc(50% - var(--u) * 0.0055);
        height: calc(var(--u) * 0.011);
        background: rgba(0, 0, 0, 0.35);
      }
      .mpanel,
      .gpanel {
        position: absolute;
        inset: 0;
        border-radius: var(--rad);
        z-index: -1;
      }
      .gpanel {
        background: var(--panel);
      }
      .fcard:is(.on-mat, .glassy) {
        isolation: isolate;
      }
      .lab {
        position: absolute;
        z-index: 4;
        font-size: calc(var(--u) * 0.06);
        font-weight: 700;
        letter-spacing: 0.03em;
        line-height: 1;
        color: var(--date, #d2d3d6);
        pointer-events: none;
      }
      .lab.up {
        left: 0;
        right: 0;
        top: calc((var(--u) * 0.11 - var(--ds)) / 2);
        text-align: center;
        font-size: var(--ds);
        color: var(--date, #d2d3d6);
      }
      .lab.left,
      .lab.right {
        bottom: calc(var(--u) * 0.032);
      }
      .lab.left {
        left: calc(var(--u) * 0.05);
      }
      .lab.right {
        right: calc(var(--u) * 0.05);
      }

      /* ---- glass clock ---- */
      .fcard.glassy {
        display: grid;
        place-items: center;
      }
      .digits {
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .bare {
        position: relative;
        height: var(--u);
        display: flex;
        align-items: center;
      }
      .colon {
        display: flex;
        align-items: center;
        height: var(--u);
      }
      .gd {
        position: relative;
        flex: none;
        display: flex;
        align-items: center;
        justify-content: center;
        --glass-liquid-blur: 0;
        --glass-liquid-tint: 0.5;
        --glass-liquid-dispersion: 0.5;
        --glass-liquid-specular: 0.9;
        --glass-liquid-rim-light: 1;
        --glass-liquid-bend: 7;
        --glass-liquid-dark: 1;
        --glass-panel-tint: 255, 255, 255;
        --glass-panel-tint-a: 0.1;
      }
      :host([light-bg]) .gd {
        --glass-liquid-dark: 0;
      }
      .gd canvas.lg {
        border-radius: 0;
        filter: drop-shadow(0 calc(var(--u) * 0.012) calc(var(--u) * 0.02) rgba(0, 0, 0, 0.22));
      }
      .side {
        position: absolute;
        left: 100%;
        bottom: 0;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        height: 82%;
        margin: 0 0 9% calc(var(--u) * 0.08);
        font-size: calc(var(--u) * 0.24);
        font-weight: var(--gt-date-weight, 500);
        line-height: 0.8;
        font-variant-numeric: tabular-nums;
        color: var(--date, var(--g-text-2));
      }
      .side .ap {
        font-size: 0.6em;
      }

      /* ---- player, button ---- */
      .player {
        position: absolute;
        inset: 0;
        z-index: 5;
      }
      .player.over-clock {
        opacity: 0;
      }
      .player.over-clock:not(.shown) {
        pointer-events: none;
      }
      .veil {
        position: absolute;
        inset: 0;
        z-index: 7;
        background: #000;
        opacity: 0;
        pointer-events: none;
      }

      /* ---- sensors ---- */
      .sensors-at {
        position: absolute;
        inset: 0;
        pointer-events: none;
      }
      .sensors-at.over {
        z-index: 6;
      }
      .sholder {
        position: absolute;
        inset: 0;
        display: flex;
        padding: 2.5%;
        transition: transform 3s ease-in-out;
      }
      .sensors {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        row-gap: 0.5em;
        width: max-content;
        color: var(--sens, var(--g-text));
      }
      .sensors.left {
        justify-content: flex-start;
      }
      .sensors.right {
        justify-content: flex-end;
      }
      .sensors.column {
        flex-direction: column;
        flex-wrap: nowrap;
        align-items: center;
      }
      .sensors.column.left {
        align-items: flex-start;
      }
      .sensors.column.right {
        align-items: flex-end;
      }
      .clock .sensors {
        align-self: center;
        margin: 0.9em -100vw 0;
      }
      .sensor {
        position: relative;
        display: flex;
        align-items: center;
        gap: 0.4em;
        line-height: 1.25;
        white-space: nowrap;
        font-weight: var(--gt-sensor-weight, 500);
        font-variant-numeric: tabular-nums;
      }
      .sensor.mat {
        padding: 0.42em 0.85em;
        border-radius: 99em;
        color: var(--sens, var(--g-text));
      }
      .sensor :is(ha-icon, ha-state-icon) {
        --mdc-icon-size: 1.25em;
        display: flex;
      }
      .sname {
        opacity: 0.7;
      }
      .dim {
        position: absolute;
        inset: 0;
        z-index: 8;
        background: #000;
        pointer-events: none;
      }
      .pick {
        position: absolute;
        inset: 0;
        display: grid;
        place-items: center;
        color: var(--g-text-2);
      }
      .full-btn {
        position: absolute;
        z-index: 10;
        top: max(16px, env(safe-area-inset-top));
        right: max(16px, env(safe-area-inset-right));
        width: 48px;
        height: 48px;
        display: grid;
        place-items: center;
        border-radius: 50%;
        cursor: pointer;
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.4s ease;
      }
      .awake .full-btn,
      .full-btn:focus-visible {
        opacity: 1;
        pointer-events: auto;
      }
      .full-btn ha-icon {
        --mdc-icon-size: 24px;
        display: flex;
      }
    `,
  ];
}

/** panels or the date in a WebGL material: their glass follows the background too */
const glassParts = (c: ScreensaverConfig) => [c.panel_glass, c.date_glass, c.close_glass, c.sensors_glass].some((m) => /liquid-gl$/.test(m ?? ""));

registerCard("glass-screensaver", GlassScreensaver, {
  name: "Glass – screensaver",
  description: "A flip clock, a clock in liquid glass or what plays – across a whole wall tablet, or as a card.",
});
