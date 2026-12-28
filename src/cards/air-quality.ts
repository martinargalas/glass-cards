import { backgroundAt } from "../core/card-background";
import { locale, tr } from "../i18n";
import { act } from "../core/materials";
import { LitElement, css, html, nothing, svg, type PropertyValues } from "lit";
import { canMove } from "../core/motion";
import { GlassElement } from "../core/glass-element";
import type { BaseCardConfig, HassEntity, HomeAssistant } from "../core/types";
import { registerCard } from "../core/registry";
import { cardEditor } from "../editor/lazy";
import { surface } from "../core/styles";
import { LiquidController } from "../core/liquid";
import { photoMask } from "./room-card";
import { UnderCanvas, surfaceColor, resolveColor } from "../core/under-canvas";
import { setGlassShape } from "../core/liquid-gl";
import { fieldShape, glassFont, glassTextField, glassTextWidth, type TextLook } from "../core/glass-text";
import { haptic } from "../core/actions";
import { airScene, airSceneStyles } from "./air-scene";
import { isDark, withAccent } from "../core/settings";
import { cssColor, themeKey } from "../core/colors";
import { liqPart, materials, matTint, type Material } from "../core/materials";
import { AIR_QUALITY_PARTS } from "../core/card-parts";
import { CO2_LIMITS, KNOWN, SCALE, VOC_LIMITS, airLevel, isCo2, isVoc, limitsOf, type Limits } from "../core/air-scale";

/**
 * Air quality: a large index tile with an animated landscape of the current level
 * (clear sky and birds → haze → smog and chimneys; or your own pictures), fading
 * into the tile like the room cards' photos, and a small tile per pollutant.
 *
 *   type: custom:glass-air-quality
 *   entity: sensor.air_quality_index_air_quality_index
 *   pollutants:            # optional – default: the other sensors of the same device
 *     - sensor.air_quality_index_pm2_5
 *     - entity: sensor.air_quality_index_ozone
 *       name: Ozón
 *   images: [good.jpg, moderate.jpg, …]  # pictures per level (6) instead of the animation, or image: one for all
 *   image_color: active    # grey while the air is fine, in colour once it gets worse (always | never)
 *   limits: [50, 100, 150, 200, 300]   # optional: own upper bounds of the first five levels (also per pollutant)
 *   image_fade: false      # the picture to the tile's bottom edge, no fade; name_backdrop: false – no band under the name
 *   edge_fade: false       # no soft edge on the top, left and right
 *   hero_glass: frosted    # own materials (core/materials), *_color tints them: the index tile, the pollutants' tiles
 *   tiles_glass: liquid
 *   level_style: tile      # the level: dot (default) | tile (the tile tinted in its colour) | none
 *   level_colors: [green, yellow, orange, red, purple, "#a2324a"]   # own colours of the six levels
 *   layout: radial         # a ring per pollutant round the index, each named at its start (see _radial)
 *
 * Values are read on the US EPA AQI scale (0–500), which is what WAQI and most
 * integrations report for the index and for each pollutant (sub-index).
 */
interface Pollutant {
  entity: string;
  name?: string;
  icon?: string;
  limits?: Limits;
}

interface AirQualityConfig extends BaseCardConfig {
  entity: string;
  pollutants?: (Pollutant | string)[];
  name?: string;
  /** Pictures of the index tile per level (good … hazardous); default: from a run in the woods to smoking chimneys. */
  images?: string[];
  /** One picture for every level instead. */
  image?: string;
  /** active (default): grey while the air is good / moderate, in colour from "unhealthy for sensitive groups" on; always; never. */
  image_color?: "active" | "always" | "never";
  title?: string;
  image_fade?: boolean;
  name_backdrop?: boolean;
  /** the picture's soft edge on the top, left and right (default true) */
  edge_fade?: boolean;
  hero_glass?: Material;
  hero_color?: string;
  tiles_glass?: Material;
  tiles_color?: string;
  level_style?: "dot" | "tile" | "none";
  level_colors?: string[];
  /** Own levels for the index (see Limits). */
  /** tiles (default): the index's picture and a tile per pollutant; bar: one low card – the
   *  value large and a liquid glass bar that fills (and colours) as the air gets worse – CO₂ in a room */
  layout?: "tiles" | "bar" | "radial";
  /** layout bar: the icon in its middle; default by the sensor (CO₂ a molecule) */
  icon?: string;
  /** layout bar: the icon (default on); off – a low card, the name, the level and the bar */
  show_icon?: boolean;
  /** layout bar: the bar's material and colour */
  bar_glass?: Material;
  /** layout radial, a big card: the index's number – liquid glass (default), or a material's text */
  number_glass?: Material;
  bar_color?: string;
  /** the landscape's clouds, birds and haze drift (default on) */
  animate_scene?: boolean;
  /** radial: the rings grow in and to a new value (default on) */
  animate_rings?: boolean;
  limits?: Limits;
}

interface Band {
  max: number;
  color: string;
  /** the level's name, translated (src/i18n) */
  en: string;
}

const BANDS: Band[] = [
  { max: 50, color: "#34c759", en: "Good" },
  {
    max: 100,
    color: "#ffcc00",
    en: "Moderate",
  },
  {
    max: 150,
    color: "#ff9500",
    en: "Unhealthy for sensitive groups",
  },
  { max: 200, color: "#ff3b30", en: "Unhealthy" },
  { max: 300, color: "#af52de", en: "Very unhealthy" },
  { max: Infinity, color: "#a2324a", en: "Hazardous" },
];
/**
 * Default pictures of the index tile, one per level (Unsplash, free licence):
 * a run in the woods → a sunny city → haze → smog → thick smog → smoking chimneys.
 */
const U = (id: string) => `https://images.unsplash.com/photo-${id}?w=640&q=70&auto=format&fit=crop`;
const PHOTOS = [
  U("1623390003553-4fa3f9fceb89"),
  U("1750089440008-fedc3d2760f3"),
  U("1760112570747-8684a0b3e609"),
  U("1754373218499-8d48334e1303"),
  U("1755577540905-f62e5b55022a"),
  U("1761509418231-15bf0145b2a6"),
];

const CO2_WORDS = ["co2.fresh", "co2.good", "co2.stale", "co2.poor", "co2.verypoor", "co2.hazard"];
const bandOf = (v: number, l?: Limits) => {
  const i = limitsOf(l).findIndex((m) => v <= m);
  return BANDS[i < 0 ? BANDS.length - 1 : i];
};

class GlassAirQuality extends GlassElement<AirQualityConfig> {
  /** its own sidebar (core/card-sidebar): `sidebar_opens` – a gesture anywhere on it */
  static override sidebarCapable = true;
  static override parts = AIR_QUALITY_PARTS;
  static getConfigElement() {
    return cardEditor("airQualitySpec");
  }

  static getStubConfig(hass: HomeAssistant) {
    const aqi = Object.values(hass.states).find((s) => s.entity_id.startsWith("sensor.") && s.attributes.device_class === "aqi");
    return { entity: aqi?.entity_id ?? "" };
  }

  private _list: Pollutant[] = [];
  private _photoRo?: ResizeObserver;

  /** The room cards' soft edge: the picture fades out towards the tile's outline on every side. */
  private _applyPhotoMask() {
    const wrap = this.shadowRoot?.querySelector<HTMLElement>(".photo-wrap");
    if (!wrap) return;
    // edge_fade: false – the picture keeps sharp edges (only the tile's rounding clips it)
    if (this._config?.edge_fade === false) {
      wrap.style.removeProperty("-webkit-mask");
      wrap.style.removeProperty("mask");
      return;
    }
    const r = parseFloat(getComputedStyle(wrap).borderTopLeftRadius) || 26;
    // a narrower edge than on the room cards: this tile is small, the picture should still read
    const url = photoMask(Math.round(wrap.offsetWidth), Math.round(wrap.offsetHeight), r, Math.max(2, r * 1.2));
    if (!url) return;
    const m = `url(${url}) 0 0 / 100% 100% no-repeat`;
    wrap.style.setProperty("-webkit-mask", m);
    wrap.style.setProperty("mask", m);
  }

  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    this.toggleAttribute("no-ring-anim", this._config?.animate_rings === false);
    this.toggleAttribute("no-scene-anim", this._config?.animate_scene === false);
    if (this._config?.layout === "bar") requestAnimationFrame(() => this._paintScale());
    if (this._config?.layout === "radial") requestAnimationFrame(() => this._numShape());
    // radial: drawn empty once, then the rings grow to their values
    if (this._config?.layout === "radial" && !this._grown) requestAnimationFrame(() => requestAnimationFrame(() => ((this._grown = true), this.requestUpdate())));
    const wrap = this.shadowRoot?.querySelector<HTMLElement>(".photo-wrap");
    if (!wrap) return;
    this._photoRo ??= new ResizeObserver(() => this._applyPhotoMask());
    this._photoRo.disconnect();
    this._photoRo.observe(wrap);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this._photoRo?.disconnect();
    this._barRo?.disconnect();
    this._barRo = undefined;
    this._painted = "";
  }

  constructor() {
    super();
    new LiquidController(this, ".frame");
    this._barGlass = new LiquidController(this, ".aqbar.liq", undefined, undefined, () => this._under.canvas);
  }

  private _barGlass: LiquidController;
  /** layout radial: the big index in liquid glass – its digits the glass's shape (core/glass-text), as the thermostat's */
  private _numGlass = new LiquidController(this, ".rbn.liq", undefined, undefined, () => this._under.canvas);
  private _numKey = "";
  private _numRo?: ResizeObserver;
  private _numShape() {
    const frame = this.shadowRoot?.querySelector<HTMLElement>(".frame.radial");
    const el = frame?.querySelector<HTMLElement>(".rbn.liq");
    if (!frame || !el) return;
    if (!this._numRo) ((this._numRo = new ResizeObserver(() => this._numShape())), this._numRo.observe(frame));
    // a small card shows no big number (CSS): nothing to shape
    if (!el.offsetParent) return;
    const night = this.groundDark;
    // what the glass bends: the card's own colour
    const col = surfaceColor(frame);
    this._under.paint(frame, [col], [], undefined, 1);
    const cs = getComputedStyle(el);
    const text = el.textContent?.trim() ?? "";
    const size = parseFloat(cs.fontSize) || 80;
    const key = `${text}|${size}|${el.offsetHeight}|${night}|${col}|${themeKey(this)}`;
    if (key === this._numKey) return;
    this._numKey = key;
    // SF Pro Rounded once loaded (shipped beside the bundle); the card's own glass digits till then
    const font = glassFont(() => ((this._numKey = ""), this._numShape()));
    const look: TextLook = {
      family: font ?? cs.fontFamily,
      digits: !font,
      size,
      letterSpacing: parseFloat(cs.letterSpacing) || 0,
      lineHeight: parseFloat(cs.lineHeight) || size * 0.9,
      weight: parseFloat(cs.getPropertyValue("--gt-glass-weight")) || 700,
      padX: parseFloat(cs.paddingLeft) || 0,
      padY: parseFloat(cs.paddingTop) || 0,
      optical: true,
    };
    // the glass takes a hint of the accent (by day it has little else to show on a white card)
    const rgb = resolveColor(el, "var(--glass-accent, #5fb3a6)")?.match(/[\d.]+/g)?.slice(0, 3);
    if (rgb) (el.style.setProperty("--glass-panel-tint", rgb.join(", ")), el.style.setProperty("--glass-panel-tint-a", night ? "0.1" : "0.22"));
    el.style.width = `${Math.ceil(glassTextWidth(text, look))}px`;
    const to = glassTextField(text, look, el.offsetWidth, el.offsetHeight);
    if (!to) return;
    setGlassShape(el, fieldShape(to, `${text}|${to.w}x${to.h}|${look.family}|${look.size}|${night}`));
    this._numGlass.refresh();
  }
  /** layout bar: what the bar's liquid glass bends – the card's colour and the whole scale under it */
  private _under = new UnderCanvas();
  private _painted = "";
  private _barRo?: ResizeObserver;

  /** The scale under the bar: clean green → the worst red, bright as far as the air is, faint after. */
  private _paintScale() {
    const frame = this.shadowRoot?.querySelector<HTMLElement>(".barcard");
    const bar = frame?.querySelector<HTMLElement>(".aqbar");
    if (!frame || !bar) return;
    if (!this._barRo) {
      this._barRo = new ResizeObserver(() => this._paintScale());
      this._barRo.observe(frame);
    }
    const pct = parseFloat(bar.style.getPropertyValue("--pct")) || 0;
    const col = surfaceColor(frame);
    const key = `${frame.offsetWidth}x${frame.offsetHeight}|${bar.offsetLeft},${bar.offsetTop},${bar.offsetWidth}|${pct}|${col}|${this.groundDark}`;
    if (key === this._painted) return;
    this._painted = key;
    // the scale in its own colours up to the value; past it faint over the card's colour
    const night = this.groundDark;
    const rgbs = SCALE.map((x) => {
      const n = parseInt(x.slice(1), 16);
      return [n >> 16, (n >> 8) & 255, n & 255];
    });
    // the card's own colour past the value (as a tile's bar over its colour), the scale faint in it
    const m = col.match(/[\d.]+/g)?.map(Number) ?? [];
    // by night the card's own dark colour (surfaceColor lays its half-clear night glass over white – a white ground
    // under the bar's glass, read as milk)
    const nb = getComputedStyle(frame).backgroundColor.match(/[\d.]+/g)?.map(Number) ?? [];
    // a background of the card's own: its colour where the bar lies
    const bb = bar.getBoundingClientRect();
    const own = backgroundAt(frame, bb.left + bb.width / 2, bb.top + bb.height / 2);
    const ground = own && own[3] > 0.5 ? own.slice(0, 3) : night ? (nb.length >= 3 && nb[0] + nb[1] + nb[2] < 300 ? nb.slice(0, 3) : [24, 26, 32]) : m.length >= 3 ? m.slice(0, 3) : [255, 255, 255];
    // by night clear glass (no smoke, no milk) over the scale drawn softly on the dark ground: what is drawn is
    // what shows – the reached part a soft glow, past it dimmer
    const FAINT = night ? 0.3 : 0.4;
    const FULL = night ? 0.78 : 1;
    const DIM = 0.86;
    const stops = rgbs.map((c) => `rgb(${c.join(",")})`);
    /** The colour the bar shows at f (0–1): the scale there, faint past the value. */
    const at = (f: number) => {
      const t = Math.min(1, Math.max(0, f)) * (rgbs.length - 1);
      const i = Math.min(rgbs.length - 2, Math.floor(t));
      const c = rgbs[i].map((v, j) => v + (rgbs[i + 1][j] - v) * (t - i));
      const a = f * 100 <= pct ? FULL : FAINT;
      return c.map((v, j) => v * a + ground[j] * (1 - a));
    };
    // the words and the button in the ink of what is under them (dark on the light scale, white on the dark)
    const br = bar.getBoundingClientRect();
    const lum = (c: number[]) => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;
    const inkOf = (el: Element | null) => {
      if (!el || !br.width) return;
      const r = el.getBoundingClientRect();
      const c = at((r.left + r.width / 2 - br.left) / br.width);
      (el as HTMLElement).style.color = lum(c) > 0.55 ? "#1c1c1e" : "#fff";
    };
    inkOf(bar.querySelector(".aqval"));
    inkOf(bar.querySelector(".abtn"));
    // the marker by night always light: on the dark glass the scale under it is never bright enough for dark ink
    const mark = bar.querySelector<HTMLElement>(".aqmark");
    if (night && mark) mark.style.color = "rgba(255, 255, 255, 0.92)";
    else inkOf(mark);
    const draw = (g: CanvasRenderingContext2D, box: DOMRect, k: number) => {
      const r = bar.getBoundingClientRect();
      const x = (r.left - box.left) * k;
      const y = (r.top - box.top) * k;
      const w = r.width * k;
      const h = r.height * k;
      // by night all round the bar its ground opaque: the glass's edge bends in what lies just past it, and the
      // card's half-clear colour would read there as a white glint at the top and bottom
      if (night) {
        g.fillStyle = `rgb(${ground.join(",")})`;
        g.fillRect(0, 0, g.canvas.width, g.canvas.height);
      }
      const grad = g.createLinearGradient(x, 0, x + w, 0);
      stops.forEach((c, i) => grad.addColorStop(i / (stops.length - 1), c));
      // by day a soft grey all round the bar: the glass's edge bends in what lies just past it, and the white card
      // there glared as a glowing band above and below the colours – the band stays, only dimmer
      if (!night) {
        g.fillStyle = `rgb(${ground.map((v) => v * DIM).join(",")})`;
        g.fillRect(0, 0, g.canvas.width, g.canvas.height);
      }
      g.save();
      g.beginPath();
      g.roundRect(x, y, w, h, h / 2);
      g.clip();
      // the whole scale shows, what the air has reached at full strength
      g.fillStyle = `rgb(${ground.join(",")})`;
      g.fillRect(x, y, w, h);
      g.fillStyle = grad;
      g.globalAlpha = FAINT;
      g.fillRect(x, y, w, h);
      g.globalAlpha = FULL;
      g.fillRect(x, y, (w * pct) / 100, h);
      g.globalAlpha = 1;
      g.restore();
    };
    if (this._under.paint(frame, [night ? `rgb(${ground.join(",")})` : col], [], draw, 1)) this._barGlass.refresh();
  }

  protected override validateConfig(c: AirQualityConfig) {
    if (!c.entity) throw new Error("`entity` (the air quality index sensor) is required");
    this._list = (c.pollutants ?? []).map((p) => (typeof p === "string" ? { entity: p } : p)).filter((p) => p?.entity);
    return c;
  }

  protected watchedEntities(c: AirQualityConfig) {
    return [c.entity, ...this._pollutants().map((p) => p.entity)];
  }

  /** Configured pollutants, else the other numeric sensors on the index's device (or with its prefix). */
  private _pollutants(): Pollutant[] {
    if (this._list.length) return this._list;
    const hass = this._hass;
    const c = this._config;
    if (!hass || !c) return [];
    const reg = (hass as unknown as { entities?: Record<string, { device_id?: string }> }).entities;
    const dev = reg?.[c.entity]?.device_id;
    const prefix = c.entity.replace(/_[^_]+$/, "");
    const ids = Object.keys(hass.states).filter(
      (id) =>
        id !== c.entity &&
        id.startsWith("sensor.") &&
        (dev ? reg?.[id]?.device_id === dev : id.startsWith(prefix)) &&
        !Number.isNaN(parseFloat(hass.states[id].state)) &&
        KNOWN.some(([re]) => re.test(id)),
    );
    // stable, familiar order: particles first, then gases
    const rank = (id: string) => KNOWN.findIndex(([re]) => re.test(id));
    return ids.sort((a, b) => rank(a) - rank(b)).map((entity) => ({ entity }));
  }

  /** Re-evaluate auto-discovered pollutants once the registry is there. */
  protected override hassChanged(hass: HomeAssistant) {
    if (!this._list.length && this._config) {
      const ids = this._pollutants().map((p) => p.entity);
      const watched = [this._config.entity, ...ids];
      // GlassElement keeps its own list; refresh it when discovery finds more
      if (watched.join() !== this._lastWatched) {
        this._lastWatched = watched.join();
        this.setConfig(this._rawConfig!);
      }
    }
    void hass;
  }
  private _lastWatched = "";

  private _meta(p: Pollutant, st: HassEntity | undefined) {
    const k = KNOWN.find(([re]) => re.test(p.entity) || re.test(st?.attributes.friendly_name ?? ""));
    // a room's humidity or temperature beside them: by its kind, not the room's long name
    const dc = st?.attributes.device_class;
    const kind = dc === "humidity" ? tr("Humidity") : dc === "temperature" ? tr("Temperature") : undefined;
    return { name: p.name ?? k?.[1] ?? kind ?? st?.attributes.friendly_name ?? p.entity };
  }

  protected override render() {
    const c = this._config;
    const hass = this._hass;
    if (!c || !hass) return nothing;
    const st = hass.states[c.entity];
    if (!st) return html`<div class="frame surface"><div class="missing">${c.entity}?</div></div>`;
    const num = (id: string) => parseFloat(hass.states[id]?.state ?? "");
    const fmt = (v: number) => (Math.round(v * 10) / 10).toLocaleString(locale());
    const v = num(c.entity);
    const ok = !Number.isNaN(v);
    const band = bandOf(ok ? v : 0, c.limits);
    const level = ok ? BANDS.indexOf(band) : 0;
    const photo = c.image ?? c.images?.[level] ?? PHOTOS[level];
    // a level's colour: the card's own (level_colors) or the band's
    const tone = (b: Band) => cssColor(c.level_colors?.[BANDS.indexOf(b)]) ?? b.color;
    const mat = (m: Material | undefined, color: string | undefined, def: Material) => {
      const use = m ?? (color && color !== "none" ? def : undefined);
      return use ? { cls: `mat mat-${use}`, style: matTint(color && color !== "none" ? color : undefined) } : { cls: "", style: "" };
    };
    const hero = mat(c.hero_glass, c.hero_color, "frosted");
    const tile = mat(c.tiles_glass, c.tiles_color, "liquid");
    const lvl = `lv-${c.level_style ?? "dot"}`;
    if (c.layout === "bar") return this._bar(st, v, ok, tone);
    if (c.layout === "radial") return this._radial(v, ok, band, tone);
    return html`<div class="frame surface">
      ${c.title ? html`<div class="title">${c.title}</div>` : nothing}
      <div class="aq"><div class="aq-in">
        <div class="hero ${hero.cls} ${lvl}" style="--c:${tone(band)};${hero.style}">
          <div class="photo-wrap ${c.image_fade === false ? "nofade" : ""} ${c.name_backdrop === false ? "noband" : ""}">
            ${c.image || c.images?.length
              ? html`<div
                  class="photo ${(c.image_color ?? "active") === "always" || ((c.image_color ?? "active") === "active" && level >= 2) ? "" : "grey"}"
                  style="background-image:url('${photo}')"
                ></div>`
              : html`<div class="photo scene">${airScene(level, isDark(hass, this))}</div>`}
          </div>
          <span class="name">${c.name ?? (tr("Air quality"))}</span>
          <div class="hero-text">
            <span class="big">${ok ? Math.round(v) : "–"}</span>
            <span class="lvl"><i class="dot"></i>${ok ? tr(band.en) : tr("Unavailable")}</span>
          </div>
        </div>
        <div class="small">
          ${this._pollutants().map((p) => {
            const x = num(p.entity);
            const has = !Number.isNaN(x);
            const b = bandOf(has ? x : 0, p.limits);
            return html`<div class="tile ${tile.cls} ${has ? lvl : ""}" style="--c:${has ? tone(b) : "#8e8e93"};${tile.style}">
              <span class="label">${this._meta(p, hass.states[p.entity]).name}</span>
              <span class="val">${has ? fmt(x) : "–"}</span>
              <span class="lvl"><i class="dot"></i>${has ? tr(b.en) : ""}</span>
            </div>`;
          })}
        </div>
      </div></div>
    </div>`;
  }

  /** radial: the rings grow in once (false until the card has been drawn) */
  private _grown = false;

  /**
   * layout radial: the name and the level's word, and a ring per pollutant round the index (the
   * first outermost): each a 270° gauge from twelve o'clock round to nine, up to the top of
   * "moderate" (full past it) – a faint track, the arc as far as the pollutant is, in its level's
   * colour. The quarter left open holds each ring's name and value, right at its start.
   */
  private _radial(v: number, ok: boolean, band: Band, tone: (b: Band) => string) {
    const c = this._config;
    const hass = this._hass!;
    const fmt = (x: number) => (Math.round(x * 10) / 10).toLocaleString(locale());
    const rings = this._pollutants()
      .slice(0, 6)
      .map((p) => {
        const pst = hass.states[p.entity];
        const x = parseFloat(pst?.state ?? "");
        const has = !Number.isNaN(x);
        const lim = limitsOf(p.limits, isCo2(pst) ? CO2_LIMITS : isVoc(pst) ? VOC_LIMITS : undefined);
        const b = bandOf(has ? x : 0, lim);
        // the gauge's end: the top of "moderate" – past it the ring is full, its colour says how bad
        const top = lim[1];
        return { name: this._meta(p, pst).name, x, has, frac: has ? Math.min(1, Math.max(0.02, x / top)) : 0, color: has ? tone(b) : "#8e8e93", word: has ? tr(b.en) : "" };
      });
    const n = Math.max(1, rings.length);
    // the rings in a 200 × 200 box, round a middle left for the index
    const span = 66;
    const gap = n > 4 ? 3 : 4;
    const w = Math.min(14, (span - gap * (n - 1)) / n);
    const r0 = 98 - w / 2;
    const grown = this._grown || !canMove(this) || c.animate_rings === false;
    const SWEEP = 75; // % of the circle (270°)
    const radius = (i: number) => r0 - i * (w + gap);
    const numGlass = !c.number_glass || c.number_glass === "liquid-gl" || c.number_glass === "dark-liquid-gl";
    return html`<div class="frame surface radial" style="--c:${ok ? tone(band) : "#8e8e93"};--mode:${withAccent(undefined, "#2e9bd6")}" @click=${this._openDetails}>
      <i class="dtint" aria-hidden="true"></i>
      ${numGlass ? this._under.canvas : nothing}
      <div class="rhead">
        <span class="name">${c.name ?? tr("Air quality")}</span>
        <span class="lvl">${ok ? tr(band.en) : tr("Unavailable")}</span>
      </div>
      <div class="rval" aria-hidden="true"><span class="rbn ${numGlass ? "liq" : ""}">${ok ? Math.round(v) : "–"}</span><span class="rbu">AQI</span></div>
      <div class="rings" style="--lw:${(w + gap) * 0.5}%">
        <svg viewBox="0 0 200 200" aria-hidden="true">
          ${rings.map((rg, i) => {
            const r = radius(i);
            return svg`<g transform="rotate(-90 100 100)">
              <circle class="trk" cx="100" cy="100" r=${r} pathLength="100" stroke-width=${w} stroke-dasharray="${SWEEP} 100"></circle>
              <circle class="arc" cx="100" cy="100" r=${r} pathLength="100" stroke-width=${w} style="--a:${rg.color}"
                stroke-dasharray="${((grown ? rg.frac : 0) * SWEEP).toFixed(2)} 100" opacity=${rg.has ? 1 : 0}></circle>
            </g>`;
          })}
        </svg>
        ${rings.map(
          (rg, i) =>
            html`<span class="rlab" style="top:${(((100 - radius(i)) / 200) * 100).toFixed(2)}%" title=${rg.word}
              ><b>${rg.name}</b>${rg.has ? fmt(rg.x) : "–"}</span
            >`,
        )}
        <div class="rmid">
          <span class="rnum">${ok ? Math.round(v) : "–"}</span>
          <span class="runit">AQI</span>
        </div>
      </div>
    </div>`;
  }

  /** A sensor's level on its own scale: a room's CO₂, your limits, a known pollutant on the index's
   *  steps – undefined for what has none (humidity, temperature). */
  static levelOf(st: HassEntity | undefined, limits?: Limits): { i: number; frac: number } | undefined {
    return airLevel(st, limits);
  }


  /** layout bar: a tile – the name and the level's word under it, an icon in the level's colour, and
   *  a liquid glass bar that fills (green → the level's colour) as the air gets worse, the value on
   *  it; its round button opens the rest in the side panel. Nothing more on the card. */
  private _bar(st: HassEntity, v: number, ok: boolean, tone: (b: Band) => string) {
    const c = this._config;
    const co2 = isCo2(st);
    const lv = GlassAirQuality.levelOf(st, c.limits) ?? { i: 0, frac: 0.03 };
    const band = BANDS[lv.i];
    const word = ok ? tr(co2 ? CO2_WORDS[lv.i] : band.en) : tr("Unavailable");
    const unit = st.attributes.unit_of_measurement ?? "";
    const m = act(liqPart(c.bar_glass ?? "liquid-gl", c.bar_color), c, "bar");
    const pct = ok ? Math.round(lv.frac * 1000) / 10 : 0;
    const icon = c.icon ?? (co2 ? "mdi:molecule-co2" : "mdi:air-filter");
    const bare = c.show_icon === false;
    return html`<div class="frame surface barcard ${bare ? "bare" : ""}" style="--c:${ok ? tone(band) : "#8e8e93"}" @click=${this._openDetails}>
      ${this._under.canvas}
      <div class="bhead">
        <span class="name">${c.name ?? tr("Air quality")}</span>
        <span class="lvl">${word}</span>
      </div>
      ${bare ? nothing : html`<div class="bpic"><span class="bdisc"><ha-icon .icon=${icon}></ha-icon></span></div>`}
      <div class="aqbar ${m.cls}" style="--pct:${pct};${m.style}" role="meter" aria-valuenow=${ok ? v : 0} aria-label=${word}>
        <i class="aqmark"></i>
        <span class="aqval">${ok ? Math.round(v).toLocaleString(locale()) : "–"}${unit ? html`<small> ${unit}</small>` : nothing}</span>
        <button class="abtn" aria-label=${tr("Details")} @click=${this._openDetails}><ha-icon icon="mdi:information-outline"></ha-icon></button>
      </div>
    </div>`;
  }

  static override hasOwnSidebar() {
    return true;
  }

  /** Its sidebar: every sensor of the air – the index and the pollutants, each with its level (the rows of `sidebar` under it). */
  override ownSidebar() {
    const c = this._config;
    if (!c || !this._hass) return undefined;
    const el = document.createElement("glass-air-details") as GlassAirDetails;
    el.hass = this._hass;
    el.items = [{ entity: c.entity, limits: c.limits }, ...(this._list.length ? this._list : this._pollutants())];
    return { title: c.name ?? tr("Air quality"), el };
  }

  private _openDetails = (e: Event) => {
    e.stopPropagation();
    haptic("light");
    this.openSidebar();
  };

  static override styles = [
    GlassElement.styles,
    surface,
    airSceneStyles,
    css`
      :host {
        display: block;
      }
      .frame {
        border-radius: var(--g-radius-lg);
        padding: 16px;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      /* inside a panel the card adds no surface: its tiles sit on the panel / the background
         (unless it has its own glass on a panel without any – own-tile) */
      :host([nested]:not([own-tile])) .frame.surface {
        background: none !important;
        border: none !important;
        box-shadow: none !important;
        -webkit-backdrop-filter: none !important;
        backdrop-filter: none !important;
        padding: 0;
      }
      :host([nested]:not([own-tile])) .frame::before,
      :host([nested]:not([own-tile])) .frame::after {
        display: none;
      }
      /* ── layout radial: the name top left, the rings at the right (in the middle of a tall card) ── */
      .frame.radial {
        position: relative;
        height: 100%;
        min-height: 180px;
        box-sizing: border-box;
        padding: 18px;
        gap: 12px;
        cursor: pointer;
        container: aqr / size;
        isolation: isolate;
      }
      /* a soft breath of the accent from the bottom right corner, where the rings are (as the thermostat's dial) */
      .radial .dtint {
        position: absolute;
        inset: 0;
        z-index: -1;
        border-radius: inherit;
        pointer-events: none;
        background: radial-gradient(130% 100% at 100% 100%, color-mix(in srgb, var(--mode) 30%, transparent), color-mix(in srgb, var(--mode) 8%, transparent) 55%, transparent 80%);
      }
      /* the index large under the name – on a big card only (see below) */
      .rval {
        display: none;
        align-items: flex-start;
        gap: 4px;
        margin-top: 10px;
      }
      .rbn {
        font-family: var(--gt-number-font, ui-rounded, "SF Pro Rounded", system-ui, sans-serif);
        font-size: clamp(56px, 24cqmin, 120px);
        font-weight: 300;
        line-height: 0.9;
        letter-spacing: -0.04em;
        font-variant-numeric: tabular-nums;
      }
      /* the big index in liquid glass: the glass draws its own digits, the text under it only holds the place */
      .rbn.liq {
        display: inline-block;
        padding: 0.08em 0.07em;
        margin: -0.08em -0.07em;
        letter-spacing: 0;
        font-weight: 600;
        white-space: nowrap;
        overflow: hidden;
        box-sizing: content-box;
        --glass-liquid-blur: 0;
        --glass-liquid-tint: 0.5;
        --glass-liquid-dispersion: 0.5;
        --glass-liquid-specular: 0.9;
        --glass-liquid-rim-light: 1;
        --glass-liquid-rim-width: 1;
        --glass-liquid-bend: 7;
      }
      .rbn.lg-on {
        color: transparent;
        text-shadow: none;
      }
      :host([dark]:not([card-ink="dark"])) .rbn {
        --glass-liquid-dark: 1;
      }
      .rbn canvas.lg {
        border-radius: 0;
        filter: drop-shadow(0 2px 3px rgba(0, 0, 0, 0.13));
      }
      .rbu {
        margin-top: 0.5em;
        font-size: clamp(13px, 4cqmin, 20px);
        font-weight: 600;
        letter-spacing: 0.06em;
        color: var(--g-text-2);
      }
      /* big (the thermostat's big card's size): the index large top left, the rings big in the bottom right corner */
      @container aqr (min-width: 360px) and (min-height: 360px) {
        .rval {
          display: flex;
        }
        .frame.radial .rings {
          position: absolute;
          inset: auto 18px 18px auto;
          flex: none;
          width: min(72cqmin, 100cqw - 36px);
          height: auto;
          max-width: none;
        }
        .rings .rmid {
          display: none;
        }
      }
      :host([nested]:not([own-tile])) .frame.radial.surface {
        padding: 18px;
      }
      .rhead {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
        max-width: 45%;
      }
      .radial .name {
        position: static;
        font-size: 17px;
        font-weight: 600;
        line-height: 1.2;
      }
      .radial .rhead .lvl {
        font-size: 13px;
        color: var(--g-text-2);
      }
      .rings {
        position: absolute;
        top: 14px;
        bottom: 14px;
        right: 18px;
        aspect-ratio: 1;
        /* the labels and the index as large as the rings are (a big card's readable) */
        container-type: size;
      }
      /* taller than wide: the rings under the name, in the middle */
      @container aqr (max-aspect-ratio: 1 / 1) {
        .rings {
          position: relative;
          inset: auto;
          flex: 1;
          min-height: 0;
          max-width: 100%;
          align-self: center;
        }
      }
      .rings svg {
        display: block;
        width: 100%;
        height: 100%;
        overflow: visible;
      }
      .rings circle {
        fill: none;
        stroke-linecap: round;
      }
      .rings .trk {
        stroke: var(--g-text);
        stroke-opacity: 0.1;
      }
      :host([no-ring-anim]) .rings .arc {
        transition: none;
      }
      :host([no-scene-anim]) .scene * {
        animation: none !important;
      }
      .rings .arc {
        stroke: var(--a);
        transition: stroke-dasharray 1.1s cubic-bezier(0.22, 1, 0.36, 1);
        filter: drop-shadow(0 0 3px color-mix(in srgb, var(--a) 45%, transparent));
      }
      /* each ring's name and value at its start, in the quarter the rings leave open */
      .rlab {
        position: absolute;
        right: calc(50% + 12px);
        transform: translateY(-50%);
        display: flex;
        align-items: baseline;
        gap: 5px;
        font-size: clamp(9px, 5cqmin, 17px);
        line-height: 1;
        font-variant-numeric: tabular-nums;
        color: var(--g-text-2);
        white-space: nowrap;
        pointer-events: none;
      }
      .rlab b {
        font-weight: 600;
        color: var(--g-text);
      }
      .rmid {
        position: absolute;
        inset: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        pointer-events: none;
      }
      .rnum {
        font-family: var(--gt-number-font, ui-rounded, "SF Pro Rounded", system-ui, sans-serif);
        font-size: clamp(24px, 16cqmin, 72px);
        font-weight: 500;
        line-height: 1;
        letter-spacing: -0.03em;
        font-variant-numeric: tabular-nums;
      }
      .runit {
        margin-top: 2px;
        font-size: clamp(10px, 3.4cqmin, 14px);
        font-weight: 600;
        letter-spacing: 0.06em;
        color: var(--g-text-2);
      }
      /* ── layout bar: a tile – name and level on top, an icon, the liquid glass bar at its foot ── */
      .barcard {
        position: relative;
        isolation: isolate;
        gap: 0;
        padding: 18px;
        min-height: 150px;
        height: 100%;
        box-sizing: border-box;
        cursor: pointer;
        container: aqcard / size;
      }
      /* no icon: only as tall as the words and the bar */
      .barcard.bare {
        min-height: 0;
        height: auto;
        gap: 14px;
        container: none;
      }
      /* a low card: no room for the icon – the bar and the words only */
      @container aqcard (max-height: 120px) {
        .bpic {
          visibility: hidden;
        }
      }
      .bhead {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      .barcard .name {
        position: static;
        font-size: 15px;
        font-weight: 600;
        line-height: 1.2;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .barcard .lvl {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
        font-size: 12px;
        color: var(--g-text-2);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .barcard .dot {
        flex: none;
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: var(--c);
        box-shadow: 0 0 6px color-mix(in srgb, var(--c) 70%, transparent);
      }
      /* the icon as big as the room the card leaves it (a low card: smaller, none under 24px) */
      .bpic {
        flex: 1;
        min-height: 10px;
        padding: 6px 0;
        box-sizing: border-box;
        overflow: hidden;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .bdisc {
        display: grid;
        place-items: center;
        height: 100%;
        max-height: 56px;
        aspect-ratio: 1;
        border-radius: 50%;
        color: var(--c);
        background: color-mix(in srgb, var(--c) 16%, transparent);
        --mdc-icon-size: min(28px, 60cqh);
        container-type: size;
        transition: color 0.6s ease, background 0.6s ease;
      }
      .aqbar {
        position: relative;
        isolation: isolate;
        overflow: hidden;
        flex: none;
        display: flex;
        align-items: center;
        gap: 8px;
        height: var(--glass-room-bar-height, 48px);
        padding: 0 6px 0 16px;
        /* the glass as any bar's (its milk and rim), only not deepened over the bright scale */
        --glass-liquid-contrast: 0;
        box-sizing: border-box;
        border-radius: 999px;
        color: var(--g-text);
      }
      /* by night clear liquid glass over the scale: no smoke, no milk, no deepening – the edge bends it, the rim
         takes its colours (as glass over a lit picture) */
      :host([dark]:not([card-ink="dark"])) .aqbar.liq,
      :host([card-ink="light"]) .aqbar.liq {
        --glass-liquid-dark: 0;
        --glass-liquid-tint: 0;
        --glass-liquid-contrast: 0;
        --glass-panel-tint-a: 0;
        --glass-liquid-rim-light: 0.3;
      }
      .aqbar:not(.liq):not(.own) {
        background: color-mix(in srgb, var(--g-text) var(--g-track, 12%), transparent);
      }
      /* until the WebGL glass draws (or without it): the scale itself, faint past the value */
      .aqbar.liq:not(.lg-on) {
        background:
          linear-gradient(90deg, transparent calc(var(--pct, 0) * 1%), color-mix(in srgb, #fff 36%, transparent) calc(var(--pct, 0) * 1%)),
          linear-gradient(90deg, #34c759, #a8d84e, #ffcc00, #ff9500, #ff3b30);
      }
      /* where the air is now on the scale: a hairline across the bar fading to both ends (as a desk's
         saved place), in the ink of the scale under it */
      .aqmark {
        position: absolute;
        top: 0;
        bottom: 0;
        left: clamp(18px, calc(var(--pct, 0) * 1%), calc(100% - 18px));
        width: 1.5px;
        margin-left: -0.75px;
        border-radius: 50%;
        background: radial-gradient(50% 50% at 50% 50%, currentColor 0%, color-mix(in srgb, currentColor 60%, transparent) 45%, transparent 100%);
        pointer-events: none;
      }
      .aqbar canvas.lg {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        border-radius: inherit;
        z-index: -2;
        pointer-events: none;
      }
      .aqval {
        flex: 1;
        min-width: 0;
        font-size: 14px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .aqval small {
        font-size: 12px;
        font-weight: 500;
        opacity: 0.75;
      }
      .abtn {
        flex: none;
        width: var(--g-round);
        height: var(--g-round);
        padding: 0;
        border: 0;
        border-radius: 50%;
        display: grid;
        place-items: center;
        color: inherit;
        cursor: pointer;
        background: color-mix(in srgb, #fff 24%, transparent);
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.35);
        --mdc-icon-size: calc(var(--g-round) * 0.5);
        -webkit-tap-highlight-color: transparent;
      }
      .abtn:active {
        transform: scale(0.92);
      }
      .title {
        font-size: 15px;
        font-weight: 500;
        text-shadow: var(--g-text-shadow);
      }
      .aq-in {
        display: flex;
        gap: 10px;
      }
      /* tiles coloured like the room cards: light by day, metal at night */
      .hero,
      .tile {
        position: relative;
        box-sizing: border-box;
        min-width: 0;
        border-radius: var(--g-radius);
        background: var(--glass-room-bg, color-mix(in srgb, var(--g-text) 8%, transparent));
        color: var(--glass-room-fg, var(--g-text));
        box-shadow: var(--glass-room-shadow, none);
        border: 0.5px solid rgba(255, 255, 255, 0.14);
        text-shadow: none;
        overflow: hidden;
      }
      /* by day a sheen over the tile's own light colour, a bright top edge */
      :host(:not([dark])) .tile:not(.mat) {
        background:
          linear-gradient(180deg, rgba(255, 255, 255, 0.4), rgba(255, 255, 255, 0) 60%),
          var(--glass-room-bg, color-mix(in srgb, var(--g-text) 8%, transparent));
        box-shadow:
          inset 0 1px 0 rgba(255, 255, 255, 0.7),
          0 1px 2px rgba(0, 0, 0, 0.04),
          0 4px 12px rgba(0, 0, 0, 0.06);
      }
      /* by night the value tiles are the appliance bars' pill: a faint top-down sheen, a fine top edge */
      :host([dark]) .tile:not(.mat) {
        background: linear-gradient(180deg, rgba(255, 255, 255, 0.13), rgba(255, 255, 255, 0.04) 55%, rgba(255, 255, 255, 0.07));
        box-shadow:
          inset 0 1px 0 rgba(255, 255, 255, 0.16),
          0 1px 2px rgba(0, 0, 0, 0.1),
          0 4px 12px rgba(0, 0, 0, 0.12);
        border: 0;
      }
      .hero {
        flex: 0 0 34%;
        min-height: 140px;
        isolation: isolate;
      }
      /* the picture as on the room cards (image-background): top part of the tile,
         fading into it, the tile's colour under the name */
      .photo-wrap {
        position: absolute;
        inset: 0;
        z-index: -1;
        border-radius: inherit;
        pointer-events: none;
      }
      .photo {
        position: absolute;
        inset: 0 0 auto 0;
        height: 86%;
        background-size: cover;
        background-position: center 35%;
        opacity: calc(0.9 * var(--glass-image-k, 1));
        filter: saturate(0.85);
        transition:
          filter 0.6s ease,
          opacity 0.6s ease;
        -webkit-mask-image: linear-gradient(180deg, #000 62%, transparent);
        mask-image: linear-gradient(180deg, #000 62%, transparent);
      }
      /* the animated landscape (default): full strength, fading into the tile like a photo */
      .photo.scene {
        opacity: var(--glass-image-k, 1);
        filter: none;
      }
      /* calm: grey like a room card with nothing on */
      .photo.grey {
        filter: grayscale(var(--glass-image-grey, 1)) contrast(1.08);
        opacity: calc(0.95 * var(--glass-image-k, 1) * var(--glass-image-off, 1));
      }
      .photo-wrap::after {
        content: "";
        position: absolute;
        inset: 0 0 auto 0;
        height: 26%;
        background: linear-gradient(180deg, var(--glass-room-solid, rgba(246, 246, 248, 0.9)), transparent);
      }
      /* the name as on the room cards */
      .name {
        position: absolute;
        top: 10px;
        left: 12px;
        right: 12px;
        font-size: var(--glass-room-title-size, 15px);
        font-weight: 600;
        letter-spacing: -0.01em;
        color: var(--glass-room-fg, var(--g-text));
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .hero-text {
        position: absolute;
        left: 14px;
        right: 14px;
        bottom: 12px;
        display: flex;
        flex-direction: column;
      }
      .big {
        font-size: 40px;
        font-weight: 300;
        line-height: 1.05;
        font-variant-numeric: tabular-nums;
      }
      .small {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
      }
      .tile {
        flex: 1 1 calc(33.3% - 10px);
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 1px;
        padding: 10px 14px;
      }
      .label {
        font-size: 13px;
        color: var(--glass-room-fg-2, var(--g-text-2));
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
      }
      .val {
        font-size: 20px;
        font-weight: 400;
        font-variant-numeric: tabular-nums;
      }
      .lvl {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 12px;
        color: var(--glass-room-fg-2, var(--g-text-2));
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .hero .lvl {
        font-size: 14px;
        color: inherit;
      }
      .dot {
        flex: none;
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: var(--c);
      }
      .missing {
        color: var(--g-text-2);
      }
      /* image_fade: false – the picture to the bottom, no fade; name_backdrop: false – no band under the name */
      .photo-wrap.nofade .photo {
        height: 100%;
        -webkit-mask-image: none;
        mask-image: none;
      }
      .photo-wrap.noband::after {
        display: none;
      }
      /* own materials: they replace the tile's colours (the shape stays) */
      .hero.mat,
      .tile.mat {
        border: 0;
        color: inherit;
      }
      /* level_style: tile – the tile tinted in the level's colour; none – no dot */
      .lv-none .dot {
        display: none;
      }
      .tile.lv-tile,
      .hero.lv-tile {
        background-image:
          linear-gradient(180deg, rgba(255, 255, 255, 0.28), rgba(255, 255, 255, 0) 60%),
          linear-gradient(color-mix(in srgb, var(--c) 32%, transparent), color-mix(in srgb, var(--c) 32%, transparent)) !important;
      }
      .lv-tile .dot {
        display: none;
      }
      /* narrow (a phone): the index square beside the pollutants (three above, two below) –
         each its value and coloured dot, the level's word only on the big tile */
      .aq {
        container: aq / inline-size;
      }
      @container aq (max-width: 480px) {
        .frame .aq-in {
          gap: 8px;
        }
        .frame .hero {
          flex: 0 0 40%;
          aspect-ratio: 1;
          min-height: 0;
        }
        .frame .small {
          gap: 8px;
          align-content: stretch;
        }
        /* two lines: the name, beneath it the value with its level's dot */
        .frame .tile {
          flex: 1 1 calc(33.3% - 8px);
          display: grid;
          grid-template-columns: auto minmax(0, 1fr);
          grid-template-areas: "label label" "val lvl";
          align-content: center;
          align-items: center;
          column-gap: 6px;
          padding: 8px 8px 8px 10px;
        }
        .frame .tile .label {
          grid-area: label;
          font-size: 12px;
          text-overflow: clip;
        }
        .frame .tile .val {
          grid-area: val;
          font-size: 20px;
        }
        .frame .tile .lvl {
          grid-area: lvl;
          justify-self: start;
          font-size: 0;
          gap: 0;
        }
      }
      }
    `,
    // after the card's own rules: a picked material replaces the default glass
    materials,
  ];
}

/** The air's side panel: each sensor in a row – its name, value, level word and a thin bar. */
class GlassAirDetails extends LitElement {
  static override properties = { hass: { attribute: false }, items: { attribute: false } };
  declare hass?: HomeAssistant;
  declare items: Pollutant[];

  constructor() {
    super();
    this.items = [];
  }

  protected override render() {
    const hass = this.hass;
    if (!hass) return nothing;
    return html`${this.items.map((p) => {
      const st = hass.states[p.entity];
      if (!st) return nothing;
      const v = parseFloat(st.state);
      const unit = st.attributes.unit_of_measurement ?? "";
      const lv = GlassAirQuality.levelOf(st, p.limits);
      const band = lv ? BANDS[lv.i] : undefined;
      const k = KNOWN.find(([re]) => re.test(p.entity));
      const dc = st.attributes.device_class;
      const name = p.name ?? (isCo2(st) ? "CO₂" : k?.[1]) ?? (dc === "humidity" ? tr("Humidity") : dc === "temperature" ? tr("Temperature") : st.attributes.friendly_name ?? p.entity);
      const word = lv ? tr(isCo2(st) ? CO2_WORDS[lv.i] : band!.en) : "";
      return html`<div class="row" style="--c:${band?.color ?? "currentColor"}">
        <div class="top">
          <span class="n">${name}</span>
          <span class="v">${Number.isNaN(v) ? (hass.formatEntityState?.(st) ?? st.state) : (Math.round(v * 10) / 10).toLocaleString(locale())}${unit && !Number.isNaN(v) ? html`<small> ${unit}</small>` : nothing}</span>
        </div>
        ${lv
          ? html`<div class="w"><i></i>${word}</div>
              <div class="track"><i style="width:${Math.round(lv.frac * 1000) / 10}%"></i></div>`
          : nothing}
      </div>`;
    })}`;
  }

  static override styles = css`
    :host {
      display: flex;
      flex-direction: column;
      gap: 18px;
      padding: 4px 2px;
    }
    .top {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 12px;
    }
    .n {
      font-size: 15px;
      font-weight: 600;
    }
    .v {
      font-size: 20px;
      font-weight: 500;
      font-variant-numeric: tabular-nums;
    }
    .v small {
      font-size: 12px;
      opacity: 0.7;
    }
    .w {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-top: 2px;
      font-size: 12px;
      opacity: 0.75;
    }
    .w i {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--c);
    }
    .track {
      margin-top: 8px;
      height: 6px;
      border-radius: 999px;
      overflow: hidden;
      background: color-mix(in srgb, currentColor 14%, transparent);
    }
    .track i {
      display: block;
      height: 100%;
      border-radius: inherit;
      background: linear-gradient(90deg, #34c759, var(--c));
    }
  `;
}
if (!customElements.get("glass-air-details")) customElements.define("glass-air-details", GlassAirDetails);

registerCard("glass-air-quality", GlassAirQuality, {
  name: "Glass – air quality",
  description: "Air quality index with a gauge, its meaning and every pollutant on the same scale.",
});
