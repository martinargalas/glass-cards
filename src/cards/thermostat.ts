import { css, html, nothing, svg, type PropertyValues } from "lit";
import { act } from "../core/materials";
import { keyed } from "lit/directives/keyed.js";
import { GlassElement } from "../core/glass-element";
import type { ActionConfig, BaseCardConfig, HassEntity, HomeAssistant } from "../core/types";
import { registerCard } from "../core/registry";
import { cardEditor } from "../editor/lazy";
import { conditionEntities, evalCondition, type Condition } from "../core/conditions";
import { cssColor, tint, themeKey } from "../core/colors";
import { control, liquidBar, surface } from "../core/styles";
import { pressHandlers, runAction, withDefaults, type ActionKind } from "../core/actions";
import { language, settings, withAccent } from "../core/settings";
import { LiquidController } from "../core/liquid";
import { setGlassShape, wallpaperElement, wallpaperUnder, webglAvailable } from "../core/liquid-gl";
import { fieldRight, fieldShape, glassFont, glassTextField, glassTextWidth, meltField, refitField, rollField, type TextField, type TextLook } from "../core/glass-text";
import { SHEEN, liqPart, materials, matTint, type Material } from "../core/materials";
import { curveAt, fetchAttrHistory, fetchHistory, onSpans, resample, smoothPath, stateValue, type Point } from "../core/history";
import { THERMOSTAT_PARTS } from "../core/card-parts";
import { tr } from "../i18n";
import { haptic } from "../core/actions";
import { canMove, inIntro, onEnter } from "../core/motion";
import { UnderCanvas, surfaceColor, surfaceFill, darkInk, luminance, resolveColor } from "../core/under-canvas";
import { backgroundMean, hasBackground } from "../core/card-background";
import { glassSwitch, glassSwitchStyles } from "../core/glass-switch";
import { watchWidth } from "../core/width";
import { deviceKindName, deviceSidebar } from "../core/device-sidebar";

/**
 * Room temperature tile: the last hours as a soft graph, fading out at the
 * sides, over a liquid glass bar with the room's icon (the thermostat's
 * switch), the temperature and the set point with − / + (or the bar on top). In a panel (no
 * tile) there is no bar: name, icon and value, the graph below.
 *
 *   type: custom:glass-thermostat
 *   entity: climate.living_room             # or a sensor: then no set point, only value + graph
 *   temperature_entity: sensor.living_temp  # optional: the value shown and drawn (default: the
 *                                           #   climate's current_temperature / the sensor)
 *   name: Obývák
 *   icon: mdi:sofa
 *   hours: 24
 *   graph_entities:                         # optional extras in the graph
 *     - sensor.water_target                 #   a number: a thin line on the same scale
 *     - binary_sensor.heating               #   on/off: shaded where it was on
 *   active: { entity: binary_sensor.heating, state: "on" }   # icon lit (default: climate heating)
 *   active_color: orange
 *   tap_action: { action: more-info }       # the tile does nothing by default; the icon
 *                                           #   switches the thermostat, − / + set it
 *   graph_color: orange                     # line and gradient (default: the look's accent)
 *   controls: bottom                        # the bar under the graph (default) or top
 *   show_name: true                         # the name above (default: on)
 *   min_max: 24                             # ↑ highest ↓ lowest in the bar: over 24 h (true = the graph's hours)
 *   smoothing: 1                            # 0 = every bump … 6 = a calm curve
 *
 *   pill_glass: frosted      # the bar with the icon and set point (core/materials), pill_color tints it
 *   icon_glass: liquid       # the icon's button while off; icon_on_glass while on (heating keeps its halo)
 *   icon_background: blue   # its backing in every state (none = material only)
 *   icons: { icon: { color: grey }, icon_on: { color: white } }   # the symbol off / on (core/card-parts)
 *   layout: ruler            # the number large, a straight scale under a glass slider (also dial, stepper, room)
 *   buttons_glass: dark      # the − value + field (default dark glass), buttons_color tints it
 */
interface ThermostatConfig extends BaseCardConfig {
  entity: string;
  temperature_entity?: string;
  name?: string;
  icon?: string;
  hours?: number;
  graph?: boolean;
  graph_entities?: (string | { entity: string })[];
  active?: Condition;
  active_color?: string;
  precision?: number;
  /** Smallest temperature span the graph shows, so a steady room isn't drawn as a mountain range. */
  min_range?: number;
  graph_color?: string;
  smoothing?: number;
  /** Where the bar with the icon and set point sits on a tile: bottom (default, like a room card with a photo) or top. */
  controls?: "bottom" | "top";
  /** A low tile for long lists (phones): the graph behind the name instead of above the bar. */
  compact?: boolean;
  /** A sensor (no set point): the value on the name's line, no icon – the graph right under them. */
  inline_value?: boolean;
  show_name?: boolean;
  /** dial / stepper: the on / off switch in the corner (default true); without it a stepper's bar stands the card's whole height */
  show_toggle?: boolean;
  /** Highest and lowest value in the bar (↑ 12,4° ↓ 3,1°): true = over the graph's hours, a number = over that many hours. */
  min_max?: boolean | number;
  tap_action?: ActionConfig;
  hold_action?: ActionConfig;
  double_tap_action?: ActionConfig;
  pill_glass?: Material;
  pill_color?: string;
  /** the dial's switch (core/materials); default: liquid glass (WebGL) */
  toggle_glass?: Material;
  toggle_color?: string;
  /** the dial's knob (core/materials); default: liquid glass (WebGL) bending the scale under it */
  handle_glass?: Material;
  handle_color?: string;
  /** the dial's set point (core/materials): liquid glass (WebGL) – rods of glass bent into the digits – or plain text */
  number_glass?: Material;
  /** the big number's colour: a glass one takes it as its tint, plain text as its ink (default: by what lies under it) */
  number_color?: string;
  /** how strongly number_color tints the glass number, % (default 55) */
  number_tint?: number;
  /** the glass set point's figures: the bundled SF Pro Rounded (default), or the card's own – one even rod all along */
  number_digits?: "font" | "even";
  /** the set point's font: rounded – SF Pro Rounded (bundled), default; classic – the system's (SF Pro, Segoe UI, Roboto) */
  number_font?: "rounded" | "classic";
  /** the big number's size in px (default: as big as the card allows; never wider than the card) */
  number_size?: number;
  /** dial, ruler and stepper: the big number moved from its place, in px: right, with a minus left */
  number_x?: number;
  /** the same up and down: down, with a minus up */
  number_y?: number;
  /** the big number's unit: unit – °C / °F as Home Assistant has it (default); degree – °; none */
  number_unit?: "unit" | "degree" | "none";
  /** the big number's decimals: auto – 21, 20.9 (default); fixed – always one (21.0: the number keeps its width) */
  number_decimals?: "auto" | "fixed";
  /** the glass number: optical spacing (default) or tabular (each digit as wide) */
  number_spacing?: "optical" | "tabular";
  /** where the card's colour comes from (dial, ruler and stepper): accent – the dashboard's, else the mode's (default); mode – the mode's own */
  color_source?: "accent" | "mode";
  /** dial and stepper: the soft glow of the card's colour; default on */
  glow?: boolean;
  /** the modes' own colours (dial, ruler and stepper; default: cool blue, heat orange, …) */
  cool_color?: string;
  heat_color?: string;
  heat_cool_color?: string;
  auto_color?: string;
  dry_color?: string;
  fan_only_color?: string;
  /** dial: the band, its ticks, the ticks still to go (default: the card's colour) and the room's tick */
  dial_band_color?: string;
  dial_tick_color?: string;
  dial_way_color?: string;
  dial_now_color?: string;
  /** dial: the band's edges catching the light; default on */
  dial_rims?: boolean;
  /** dial: the whole scale with its knob moved from its place, in px: right, with a minus left */
  dial_x?: number;
  /** the same up and down: down, with a minus up */
  dial_y?: number;
  /** dial: how much the knob's glass magnifies (1 – not at all … 2.5); default 1.55 */
  handle_zoom?: number;
  /** stepper: the bar's fill (default: the card's colour) and ▲ / ▼'s icons */
  pill_fill_color?: string;
  up_icon?: string;
  down_icon?: string;
  /** dial and stepper: the entrance (the number counting up, the scale turning in / the bar filling); default on */
  animate_entrance?: boolean;
  /** a number set by hand: rolls over as an odometer (default), or none – it just changes */
  animate_set?: "roll" | "none";
  /** the room's temperature changing: melt – the glass flows into the next (default; plain text rolls); roll; none */
  animate_now?: "melt" | "roll" | "none";
  /** seconds the set point stays after it is set (and saved), then the room's temperature comes back; default 2.5 (stepper 1.7) */
  hold_time?: number;
  /** three dots while it's on its way, then "Saved"; default on */
  show_saving?: boolean;
  /** a tick of the phone's haptics on each step; default on */
  haptics?: boolean;
  icon_glass?: Material;
  icon_on_glass?: Material;
  icon_background?: string;
  buttons_glass?: Material;
  buttons_color?: string;
  /** dial: a climate as a dial – a large ring whose scale turns under a fixed glass knob (drag, flick,
   *  wheel, keys), the set point large at the top left, its modes in a drop-down (default: the tile with the graph);
   *  stepper: a low card (one row) – one number large, the room's temperature; ▲ / ▼ beside it
   *  bring the set point in (the room's temperature slides out), step it (its digits roll), and
   *  a few seconds later the room's temperature comes back; room: a room's card – the room's temperature
   *  large with the humidity beside it, the day's graph, a divider, then the target with − / +;
   *  ruler: the dial laid straight – the number large, a ruler of degrees under a glass slider along the bottom */
  layout?: "tile" | "dial" | "stepper" | "room" | "ruler";
  /** room: what the thermostat is, before what it does ("Air conditioner · Cooling") */
  device_name?: string;
  /** room: the humidity at the top right – a sensor (default: the climate's current_humidity); show_humidity: false hides it */
  humidity_entity?: string;
  show_humidity?: boolean;
  /** room: the line between the graph and the target – line (default), fade, groove, glass or none */
  divider?: "line" | "fade" | "groove" | "glass" | "none";
  /** room: its thickness in px (default 1, glass 4) */
  divider_thickness?: number;
  /** room: the glass line's material (core/materials) and the line's colour */
  divider_glass?: Material;
  divider_color?: string;
  /** room: a link under the target ("Air conditioner settings →") and what it does (default with device_kind: its sidebar) */
  link_name?: string;
  link_action?: ActionConfig;
  /** the machine behind it – heat_pump or aircon: its own sidebar (the link, `sidebar_opens`), laid out from the kind's
   *  template and filled from the device's entities (core/sidebar-template); the same as its appliance tile's */
  device_kind?: "heat_pump" | "aircon";
  /** device_kind: the device's entity to find the rest by (default: the card's entity) */
  device_entity?: string;
  /** dial and ruler: under the name (a room) */
  label?: string;
  /** dial and ruler: false – no mode pill */
  show_modes?: boolean;
  /** dial and ruler: which modes the drop-down offers and in what order (hvac modes, e.g. [cool, heat, fan_only]);
   *  default the thermostat's own */
  modes?: string[];
  /** dial: the mode pill's material (core/materials); default: liquid glass (WebGL) */
  modes_glass?: Material;
  modes_color?: string;
}

/** stepper: the swap – the old number out (0.2 s), then the new one in (0.26 s): never both at once. */
const SWAP_MS = 480;
/** Container units (cqw, cqmin): missing in older Android WebView (Chrome < 105) and Safari < 16. */
const CQ_UNITS = typeof CSS === "undefined" || CSS.supports("width", "1cqw");

/**
 * The dial: a large ring whose centre lies in the card's lower right – its upper left part shows,
 * a recessed band with a scale of ticks. The knob stays where it is, on the left; the scale turns
 * under it, as a wheel without end: what is under the knob is the set point. All in the card's own
 * pixels (w × h).
 */
interface DialGeo {
  cx: number;
  cy: number;
  R: number;
  band: number;
  /** the band's showing part (degrees, 0 = right, clockwise – up is 270): where the card cuts it */
  a0: number;
  a1: number;
  /** the knob's angle */
  ak: number;
  /** degrees of the ring per degree of temperature */
  per: number;
  /** ruler: the band lies straight – its angles are px across the card (a0 … a1, the knob at ak), cy its middle */
  flat?: boolean;
}
/** The ruler: a straight band along the card's bottom, `pad` px in from its edges; numbers under it where there's room. */
const rulerLabels = (h: number) => h >= 210;
function rulerGeo(w: number, h: number, pad: number): DialGeo {
  const band = Math.round(Math.max(36, Math.min(54, h * 0.18)));
  return { cx: w / 2, cy: h - pad - (rulerLabels(h) ? 20 : 2) - band / 2, R: 0, band, a0: pad, a1: w - pad, ak: w / 2, per: 22, flat: true };
}
/** The dial's smallest ring (px): its knob (0.78 of the band, 0.24 of this) ~35 px – the scale under it still shows. */
const DIAL_MIN_R = 190;
/**
 * `keep`: a box the knob keeps clear of (the mode pill, x0 y0 x1 y1): on a narrow card the ring's
 * corner is where the pill lies – the knob moves up along the band, out from under it.
 * `dx`, `dy`: the ring and its knob moved by so much (dial_x, dial_y) – the size stays the one worked out here.
 */
function dialGeo(w: number, h: number, tx = 0, ty = 0, keep?: readonly number[], dx = 0, dy = 0): DialGeo {
  // a wide band: the knob lies within it
  const bandOf = (r: number) => Math.max(22, Math.min(58, r * 0.24));
  // the centre near the right edge: the ring rises at the right, little of it towards the highest shows
  const at = (r: number) => [w - r * 0.12, h - r * 0.28];
  // as big as the card allows – yet clear of the number at the top left (its block ends at tx, ty):
  // a small or narrow card has a smaller ring, not one over the number
  let R = Math.max(56, Math.min(w * 0.64, h * 0.5));
  const clearAt = (x: number, y: number, r: number) => !(tx || ty) || Math.hypot(x - Math.min(x, tx), y - Math.min(y, ty)) >= r + bandOf(r) / 2 + 6;
  const clear = (r: number) => clearAt(...(at(r) as [number, number]), r);
  for (let i = 0; i < 60 && R > 56 && !clear(R); i++) R = Math.max(56, R * 0.97);
  let [cx, cy] = at(R);
  // a narrow or low card: the ring no smaller than DIAL_MIN_R – its knob would be a bead of a few px,
  // too small to show the scale under it. As big as that, moved right and down instead: it reaches as
  // far left and up as the smaller one would, a flatter arc of it showing
  if (R < DIAL_MIN_R) {
    cx += DIAL_MIN_R - R;
    cy += DIAL_MIN_R - R;
    R = DIAL_MIN_R;
    // its band is wider: a little further still, clear of the number
    for (let i = 0; i < 40 && !clearAt(cx, cy, R); i++) (cx += 2), (cy += 2);
  }
  // a tall card: room left between the number and the ring – the ring comes up into it (at most
  // 0.3 of its radius), more of its left side showing; still clear of the number
  if (ty) {
    const free = cy - R - bandOf(R) / 2 - (ty + 28);
    let up = Math.max(0, Math.min(free, R * 0.3));
    while (up > 0 && !clearAt(cx, cy - up, R)) up -= 2;
    cy -= Math.max(0, up);
  }
  const band = bandOf(R);
  // where the band's middle leaves the card: the bottom edge (left), the right edge (top)
  const bottom = 180 - (Math.asin(Math.max(-1, Math.min(1, (h - cy) / R))) * 180) / Math.PI;
  const right = 360 - (Math.acos(Math.max(-1, Math.min(1, (w - cx) / R))) * 180) / Math.PI;
  // a tick about every 11 px along the band (a step of 0.5°)
  const per = 2 * ((11 / R) * 180) / Math.PI;
  let ak = bottom + (right - bottom) * 0.3;
  // the knob's reach: as wide as when held (0.9 of the band), and a little air
  const reach = band * 0.45 + 4;
  const point = (a: number) => [cx + R * Math.cos((a * Math.PI) / 180), cy + R * Math.sin((a * Math.PI) / 180)];
  const hits = (a: number) => {
    if (keep?.length !== 4) return false;
    const [x, y] = point(a);
    return Math.hypot(x - Math.max(keep[0], Math.min(x, keep[2])), y - Math.max(keep[1], Math.min(y, keep[3]))) < reach;
  };
  if (dx || dy) {
    cx += dx;
    cy += dy;
    // the knob goes along – unless that takes it off the card or under the mode pill: then the nearest place that doesn't
    const inside = (a: number) => {
      const [x, y] = point(a);
      return x >= reach && y >= reach && x <= w - reach && y <= h - reach;
    };
    for (let d = 0; d <= 180; d += 0.5) {
      const at = [ak + d, ak - d].find((a) => inside(a) && !hits(a));
      if (at !== undefined) {
        ak = at;
        break;
      }
    }
    // any part of the ring may show now: all of it is drawn, the card cuts it
    return { cx, cy, R, band, a0: ak - 180, a1: ak + 180, ak, per };
  }
  if (keep?.length === 4) {
    const last = bottom + (right - bottom) * 0.75;
    while (hits(ak) && ak < last) ak += 0.5;
  }
  return { cx, cy, R, band, a0: bottom, a1: right, ak, per };
}

/** A CSS colour (a hex, a name, a var, color-mix) as r g b, read off a pixel – the browser may give it as color(srgb …). */
function numberRgb(el: HTMLElement, css?: string): number[] | undefined {
  const col = css && resolveColor(el, css);
  if (!col) return undefined;
  const g = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d");
  if (!g) return undefined;
  g.fillStyle = col;
  g.fillRect(0, 0, 1, 1);
  return [...g.getImageData(0, 0, 1, 1).data.slice(0, 3)];
}

const rad = (deg: number) => (deg * Math.PI) / 180;
/** An offset from the config, in px (nothing set, or no number: 0). */
const px = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);
/** A point at `deg` on a circle of radius r around the dial's centre. */
const dialAt = (g: DialGeo, deg: number, r = g.R): [number, number] => g.flat ? [deg, g.cy - r] : [g.cx + r * Math.cos(rad(deg)), g.cy + r * Math.sin(rad(deg))];

/** The scale turned by `rot` (a ruler: moved along). */
const turned = (g: DialGeo, rot: number) => (g.flat ? `translate(${rot} 0)` : `rotate(${rot} ${g.cx} ${g.cy})`);

/** The modes' icons and colours on the dial (HA's hvac modes). */
const MODE: Record<string, { icon: string; label: string; color: string }> = {
  cool: { icon: "mdi:snowflake", label: "Cooling", color: "#2e9bd6" },
  heat: { icon: "mdi:thermometer", label: "Heating", color: "#ff8a3d" },
  heat_cool: { icon: "mdi:sun-snowflake-variant", label: "Heat / cool", color: "#7e6bd9" },
  auto: { icon: "mdi:thermostat-auto", label: "Auto", color: "#34b37a" },
  dry: { icon: "mdi:water-percent", label: "Dry", color: "#d9a42e" },
  fan_only: { icon: "mdi:weather-windy", label: "Airflow", color: "#3aa6a6" },
};

/** Steps across the graph; plenty for a smooth line on a tile. */
const STEPS = 72;

class GlassThermostat extends GlassElement<ThermostatConfig> {
  /** its own sidebar (core/card-sidebar): `sidebar_opens` – a gesture anywhere on it */
  static override sidebarCapable = true;
  static override parts = THERMOSTAT_PARTS;
  static getConfigElement() {
    return cardEditor("thermostatSpec");
  }

  static getStubConfig(hass: HomeAssistant) {
    const climate = Object.keys(hass.states).find((e) => e.startsWith("climate."));
    return { entity: climate ?? "" };
  }

  constructor() {
    super();
    new LiquidController(this, ".frame");
    // the dial's switch: liquid glass over the card's own colour (painted into a hidden canvas)
    this._glass = new LiquidController(this, ".dtoggle.liq, .svbar.liq, .sbtn.liq, .dmode.liq, .rset.liq", undefined, undefined, () => this._behind());
    // the dial's handle while held: a drop of liquid glass bending the arc under it
    // both only with WebGL: without it the knob magnifies in CSS (.mag) and the number is text
    this._lensGlass = new LiquidController(this, ".lens.liq", undefined, undefined, () => this._under.canvas, () => webglAvailable);
    // the dial's set point in glass: its digits a shape of their own (core/glass-text)
    this._numGlass = new LiquidController(this, ".dnum.liq", undefined, undefined, () => this._behind(), () => webglAvailable);
  }
  private _numGlass: LiquidController;
  private _supTimer = 0;
  private _unitAfterSweep = false;
  /** dial: the set point shows (instead of the room's temperature) till then */
  private _dialSetUntil = 0;
  private _dialSetTimer?: number;
  private _numKey = "";
  /**
   * The set point's digits as the glass's shape: drawn thin, grown round (rods, whatever the font),
   * where CSS lays the text out. Done again only when the text or its size changes.
   */
  private _numShape() {
    const el = this.shadowRoot?.querySelector<HTMLElement>(".dnum.liq");
    if (!el) return;
    const text = el.textContent?.trim() ?? "";
    const cs = getComputedStyle(el);
    const size0 = parseFloat(cs.fontSize) || 80;
    const key = `${text}|${size0}|${el.offsetHeight}|${this.hasAttribute("dark")}|${this._config.number_digits ?? ""}|${this._numWeight()}|${this._config.number_font ?? ""}|${this._config.number_spacing ?? ""}|${this._config.number_color ?? ""}|${this._config.number_tint ?? ""}|${themeKey(this)}`;
    // the unit (°C) comes only once the number has settled: not while the entrance counts it up
    // – and when the entrance ends, it comes in with the number's last step (not after it)
    const unitEl = el.nextElementSibling as HTMLElement | null;
    const afterSweep = this._unitAfterSweep && this._sweep === undefined;
    if (afterSweep) this._unitAfterSweep = false;
    if (unitEl) {
      if (this._sweep !== undefined) (unitEl.classList.add("wait"), clearTimeout(this._supTimer), (this._supTimer = 0), (this._unitAfterSweep = true));
      else if (unitEl.classList.contains("wait") && !this._supTimer)
        this._supTimer = window.setTimeout(() => ((this._supTimer = 0), unitEl.classList.remove("wait")), afterSweep || !canMove(this) ? 0 : GlassThermostat.MORPH_MS + 320);
    }
    if (key === this._numKey) return;
    this._numKey = key;
    // the stepper's number: as big as its CSS says, unless the glass's figures (bolder than the text's) and the unit don't fit beside the bar
    const sb = el.parentElement;
    const fit = !!sb?.classList.contains("sglass");
    if (fit) sb!.style.fontSize = "";
    const size = parseFloat(cs.fontSize) || 80;
    // the font fetched only when it is used: the card's own digits need none
    const even = this._config.number_digits === "even";
    const classic = this._config.number_font === "classic";
    const font = !even && !classic ? glassFont(() => ((this._numKey = ""), this._numShape())) : undefined;
    const look: TextLook = {
      // SF Pro Rounded once it has loaded (shipped beside the bundle); the card's own glass digits till
      // then; classic: the system's font, as the plain text has it
      family: font ?? (classic && !even ? GlassThermostat.CLASSIC_FONT : cs.fontFamily),
      // the bundled SF Pro Rounded (default), or the card's own digits (one even rod all along) when
      // asked – and till the font has loaded
      digits: even || (!classic && !font),
      size,
      letterSpacing: parseFloat(cs.letterSpacing) || 0,
      lineHeight: parseFloat(cs.lineHeight) || size * 0.95,
      weight: this._numWeight() || parseFloat(cs.getPropertyValue("--gt-glass-weight")) || 700,
      padX: parseFloat(cs.paddingLeft) || 0,
      padY: parseFloat(cs.paddingTop) || 0,
      optical: this._config.number_spacing !== "tabular",
    };
    if (fit) {
      const box = sb!.parentElement!;
      box.style.paddingTop = "";
      (box.parentElement as HTMLElement | null)?.style.removeProperty("min-height");
      const deg = el.nextElementSibling as HTMLElement | null;
      const avail = box.clientWidth - (parseFloat(getComputedStyle(box).paddingRight) || 0) - (deg?.offsetWidth ?? 0) - 4;
      // as wide as the widest number of as many digits, with a decimal (20.9 turning 21 stays the same size)
      const sample = text.replace(/\d/g, "0");
      const need = glassTextWidth(/[.,]/.test(sample) ? sample : `${sample}.0`, look) + 2 * look.padX;
      // …and no taller than its row leaves it (a low card: under the name)
      const availH = box.clientHeight - (parseFloat(getComputedStyle(box).paddingTop) || 0) - (parseFloat(getComputedStyle(box).paddingBottom) || 0);
      let r = Math.min(1, avail > 0 ? avail / need : 1, availH > 0 ? availH / look.lineHeight : 1);
      // a narrow card (a small phone): a number reaching left under the name and the line under it sits below them
      // instead, as big as the room left there
      const at = box.getBoundingClientRect();
      const words = [...(this.shadowRoot?.querySelectorAll<HTMLElement>(".stepper .dhead .dname, .stepper .dhead .ssub") ?? [])].map((w) => w.getBoundingClientRect()).filter((w) => w.width > 0);
      if (words.length) {
        // in the card's own px (the editor's preview draws the device scaled)
        const k = box.offsetWidth ? at.width / box.offsetWidth || 1 : 1;
        // (measured from the number's own place: number_x / number_y only move what comes out of this)
        const textR = (Math.max(...words.map((w) => w.right)) - at.left) / k + px(this._config.number_x);
        const headB = (Math.max(...words.map((w) => w.bottom)) - at.top) / k + px(this._config.number_y);
        const numL = box.clientWidth - (parseFloat(getComputedStyle(box).paddingRight) || 0) - need * r - (deg?.offsetWidth ?? 0);
        const moved = numL < textR + 6;
        box.parentElement?.classList.toggle("moved", moved);
        if (moved) {
          // the same size, only lower: its top under the line under the name (the card grows if it must)
          const h = look.lineHeight * r;
          const H = box.clientHeight;
          const frame = box.parentElement as HTMLElement | null;
          const need2 = headB + h + 6;
          if (frame && need2 > H) frame.style.minHeight = `${Math.ceil(frame.offsetHeight + need2 - H)}px`;
          const H2 = Math.max(H, need2);
          box.style.paddingTop = `${Math.max(0, Math.round(2 * headB + h - H2))}px`;
        }
      }
      if (r < 1) {
        sb!.style.fontSize = `${(size * r).toFixed(2)}px`;
        look.size *= r;
        look.lineHeight *= r;
        look.letterSpacing *= r;
        look.padX *= r;
        look.padY *= r;
      }
    }
    // the glass takes a hint of the accent (by day it has little else to show on a white card); on the
    // wallpaper itself a veil of the text's own kind – light or dark – so the number stands out of the picture
    const light = this._bare && darkInk(el, "var(--g-text)");
    // a card of its own colour or gradient (not a pale one): a white veil lifts the number from it
    const mean = !this._bare && hasBackground(this._config.card_background) ? backgroundMean(this.shadowRoot!.querySelector(".frame")!) : undefined;
    const veil = !!mean && mean[3] > 0.5 && (luminance(el, `rgb(${mean.slice(0, 3).map(Math.round).join(", ")})`) ?? 1) < 0.6;
    const acc = veil ? "255, 255, 255" : this._bare ? (light ? "255, 255, 255" : "20, 20, 24") : resolveColor(el, "var(--glass-accent, #5fb3a6)");
    // a theme's accent is deep: by night lifted, as the ticks are, and stronger – else every theme's number is the same grey
    const night = this.hasAttribute("dark");
    const lift = night && !veil && !this._bare && this._themed();
    // a colour picked for it (number_color) goes before all of that, as strong as number_tint says
    const own = numberRgb(el, cssColor(this._config.number_color));
    const rgb = own ?? (lift ? numberRgb(el, "var(--glass-accent, #5fb3a6)")?.map((x) => Math.round(x * 0.62 + 255 * 0.38)) : acc?.match(/[\d.]+/g)?.slice(0, 3));
    const strength = Number(this._config.number_tint ?? 55);
    if (rgb) {
      el.style.setProperty("--glass-panel-tint", rgb.join(", "));
      el.style.setProperty("--glass-panel-tint-a", own ? String(Math.min(100, Math.max(5, Number.isFinite(strength) ? strength : 55)) / 100) : this._bare ? "0.42" : veil ? "0.34" : lift ? "0.3" : night ? "0.1" : "0.22");
    }
    // laid out as wide as the glass draws it (its own digits, not the font's); while one number turns
    // into the next, as wide as the wider – the digits stay where they are, only ° slides
    const toW = glassTextWidth(text, look);
    const sig = `${look.family}|${look.size}|${look.weight}|${look.lineHeight}|${this.hasAttribute("dark")}|${look.digits}|${look.optical}`;
    const m = this._numM;
    // the room's temperature changing by itself (never quickly): the glass melts from one number into
    // the next; anything set by hand rolls over as an odometer
    const nowShown = el.dataset.now === "1";
    // how it changes (config): by hand – roll or not; by itself (the room's temperature) – melt, roll or not
    const nowAnim = this._config.animate_now ?? "melt";
    const still = !!m && (nowShown && m.now ? nowAnim === "none" : this._config.animate_set === "none");
    const morph = !!m && !still && m.sig === sig && this._sweep === undefined && !!canMove(this);
    // (not the entrance's last step: that rolls, the unit coming in with it)
    const melt = morph && nowAnim === "melt" && !afterSweep && nowShown && m!.now && this._spinV === undefined && this._dialDrag === undefined && this._pending === undefined;
    // where the shape and ° are now (mid-way, if a morph is under way)
    const e = m ? (m.melt ? (x: number) => x : GlassThermostat._ease)(Math.min(1, (performance.now() - m.t0) / m.ms)) : 1;
    // (melting: where ° really is – it doesn't go at the melt's own pace)
    const nowW = m ? (e < 1 && m.melt ? m.unit : undefined) ?? m.fromW + (m.toW - m.fromW) * e : toW;
    // the box as wide as the widest number of the same pattern (its digits all the widest one): a
    // number that keeps its count of digits never resizes it – the melt ends where it ends, no jolt
    // (the text starts at the box's left; ° sits right after the number, pulled in by toW − boxW)
    const digitW = Math.max(...[..."0123456789"].map((d) => glassTextWidth(d, look)));
    // (with a decimal always: 25.1 melting into 25 keeps the box – the stepper's number stands at its right)
    const pat = /[.,]/.test(text) ? text : `${text}.0`;
    const patW = Math.max(toW, glassTextWidth(pat.replace(/\d/g, ""), look) + (pat.match(/\d/g)?.length ?? 0) * digitW);
    const boxW = morph ? Math.max(nowW, patW, m!.boxW) : patW;
    el.style.width = `${Math.ceil(boxW)}px`;
    // a number standing at the right (the low ruler): the width kept for a decimal it hasn't got, made up for
    el.closest<HTMLElement>(".dval")?.style.setProperty("--num-slack", `${Math.max(0, Math.ceil(patW) - toW).toFixed(1)}px`);
    const to = glassTextField(text, look, el.offsetWidth, el.offsetHeight);
    if (!to) return;
    const was = m && morph ? refitField(e >= 1 ? m.to : (m.melt ? meltField(m.from, m.to, e, m.moving) : rollField(m.from, m.to, e, m.dir, m.moving)), to.w, to.h) : undefined;
    cancelAnimationFrame(this._numRaf);
    const sup = el.nextElementSibling as HTMLElement | null;
    // the unit (°C) waits out of sight while the number changes – counting in, turning, rolling – and
    // shows once it has settled, where it ends up (not sliding along as the number's width changes)
    // (melting – the room's temperature, slowly – it stays, sliding along if the number grows or shrinks)
    if (sup && m && m.text !== text && !melt) {
      sup.classList.add("wait");
      clearTimeout(this._supTimer);
      this._supTimer = this._sweep !== undefined ? 0 : window.setTimeout(() => ((this._supTimer = 0), sup.classList.remove("wait")), afterSweep || !canMove(this) ? 0 : (morph ? (melt ? GlassThermostat.MELT_MS : GlassThermostat.MORPH_MS) : 0) + 320);
    }
    if (!was) {
      this._numM = { from: to, to, t0: 0, fromW: toW, toW, boxW: patW, sig, dir: 1, text, moving: new Uint8Array(to.w), changed: new Set<number>(), melt: false, unit: undefined, ms: GlassThermostat.MORPH_MS, now: nowShown };
      if (sup) sup.style.transform = boxW - toW > 0.5 ? `translateX(${(toW - Math.ceil(boxW)).toFixed(2)}px)` : "";
      setGlassShape(el, fieldShape(to, `${text}|${to.w}x${to.h}|${sig}`));
      this._numGlass.refresh();
      return;
    }
    // each digit that changes rolls over on its own, as the stepper's (one that stays the same doesn't
    // move); quick taps pick up from wherever the last roll had got to – fast at first, settling slowly
    // up: the new number rises from below; down: it comes down from above
    const num = (x: string) => parseFloat(x.replace(",", ".").replace("−", "-"));
    const dir: 1 | -1 = num(text) < num(m!.text) ? -1 : 1;
    // the places whose digit changes (and those still on their way from the last change): only they move
    const changed = new Set<number>(e < 1 ? m!.changed : []);
    const old = [...m!.text];
    const neu = [...text];
    for (let i = 0; i < Math.max(old.length, neu.length); i++) if (old[i] !== neu[i]) changed.add(i);
    const moving = new Uint8Array(to.w);
    const edge = (i: number) => (look.padX + (i ? glassTextWidth(neu.slice(0, i).join(""), look) : 0)) * to.scale;
    for (const i of changed) {
      const xa = i >= neu.length ? edge(neu.length) : edge(i);
      const xb = i >= neu.length - 1 ? to.w : edge(i + 1);
      for (let x = Math.max(0, Math.floor(xa)); x < Math.min(to.w, Math.ceil(xb)); x++) moving[x] = 1;
    }
    const cur = { from: was, to, t0: performance.now(), fromW: nowW, toW, boxW: Math.ceil(boxW), patW, sig, dir, text, moving, changed, melt, unit: undefined as number | undefined, ms: melt ? GlassThermostat.MELT_MS : GlassThermostat.MORPH_MS, now: nowShown };
    this._numM = cur;
    let n = 0;
    let skip = false;
    const frame = () => {
      if (this._numM !== cur) return;
      // a slow device (a wall tablet): the melt, never quick, in every other frame – the rest of the page moves on
      if (skip && cur.melt) {
        skip = false;
        this._numRaf = requestAnimationFrame(frame);
        return;
      }
      const from = performance.now();
      const x = Math.min(1, (performance.now() - cur.t0) / cur.ms);
      // melting: an even pace (meltField eases it); rolling: quick at first, a slow settle
      const k = cur.melt ? x : GlassThermostat._ease(x);
      const now = cur.melt ? meltField(cur.from, cur.to, k, cur.moving) : rollField(cur.from, cur.to, k, cur.dir, cur.moving);
      setGlassShape(el, fieldShape(now, `m${++n}|${text}|${to.w}x${to.h}`));
      // the unit makes room before a new part of the number shows (that is about half-way through the
      // melt) and closes up only after an old one is gone – and never stands on what shows of the number
      if (sup && cur.melt) {
        const s = k * k * (3 - 2 * k);
        const u = Math.min(1, Math.max(0, cur.toW < cur.fromW ? (s - 0.5) / 0.5 : s / 0.42));
        let at = cur.fromW + (cur.toW - cur.fromW) * u * u * (3 - 2 * u);
        if (k < 1) at = Math.max(at, fieldRight(now) - look.size * 0.06);
        cur.unit = at;
        sup.style.transform = `translateX(${(at - cur.boxW).toFixed(2)}px)`;
      }
      if (sup && !cur.melt) sup.style.transform = cur.boxW - cur.toW > 0.5 ? `translateX(${(cur.toW - cur.boxW).toFixed(2)}px)` : "";
      this._numGlass.refresh();
      skip = performance.now() - from > 5;
      if (k < 1) this._numRaf = requestAnimationFrame(frame);
      else if (cur.boxW > Math.ceil(cur.patW) + 0.5) {
        // done: the box back to its pattern's width (only when the count of digits changed – the
        // unit then waits out of sight anyway)
        this._numKey = "";
        this._numM = { ...cur, from: cur.to, fromW: cur.toW, boxW: cur.patW, t0: 0 };
        el.style.width = `${Math.ceil(cur.patW)}px`;
        const fin = glassTextField(text, look, el.offsetWidth, el.offsetHeight);
        if (fin) ((this._numM.to = this._numM.from = fin), setGlassShape(el, fieldShape(fin, `${text}|${fin.w}x${fin.h}|${sig}`)));
        if (sup) sup.style.transform = cur.patW - cur.toW > 0.5 ? `translateX(${(cur.toW - Math.ceil(cur.patW)).toFixed(2)}px)` : "";
        this._numKey = key;
        this._numGlass.refresh();
      }
    };
    frame();
  }
  /** A mode's colour: its own (config), else the built-in one – the dashboard's accent first unless `color_source: mode`. */
  private _themed() {
    return !!settings.accent && this._config.color_source !== "mode";
  }
  private _modeColor(mode: string | undefined) {
    const own = mode ? cssColor((this._config as unknown as Record<string, string | undefined>)[`${mode}_color`]) : undefined;
    const base = own ?? (mode ? MODE[mode]?.color : undefined) ?? "#2e9bd6";
    return this._config.color_source === "mode" ? base : withAccent(undefined, base);
  }
  private _haptic(kind: Parameters<typeof haptic>[0]) {
    if (this._config.haptics !== false) haptic(kind);
  }
  /** how long the set point stays once set, ms */
  private _holdMs() {
    const s = Number(this._config.hold_time);
    return this._config.hold_time !== undefined && Number.isFinite(s) && s >= 0 ? s * 1000 : this._config.layout === "stepper" ? 1700 : 2500;
  }
  /** the big number's unit as the config has it: °C / °F, °, or none */
  private _unitText(unit: string) {
    // room: a plain ° by default (23,5°) – the unit is in the target's line
    const u = this._config.number_unit ?? (this._config.layout === "room" ? "degree" : undefined);
    return u === "none" ? "" : u === "degree" ? "°" : unit;
  }
  /** the glass number's weight: the big number's font weight (Appearance), 100–900 – none set: 0 */
  private _numWeight() {
    const w = Number((this._config as { fonts?: Record<string, { weight?: string | number }> }).fonts?.number?.weight);
    return w >= 100 && w <= 900 ? w : 0;
  }
  /** the number's classic font: the system's own (SF Pro, Segoe UI, Roboto) */
  static CLASSIC_FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  /** the set point's font and weight as the config sets them (plain text; the glass reads them in _numShape) */
  private _numStyle(glass = false) {
    const c = this._config;
    // (glass: read by _numShape; named here so the editor sees that the card uses it)
    const ink = cssColor(c.number_color);
    const n = Number(c.number_size);
    return (c.number_font === "classic" ? `font-family:${GlassThermostat.CLASSIC_FONT};` : "") + (n > 0 ? `--gt-number-size:${n}px;` : "") + (ink ? `${glass ? "--gt-number-tint" : "color"}:${ink};` : "");
  }
  /** number_x / number_y: the number's place, moved – on the card's frame (the glass is painted again as it changes) */
  private _numAt() {
    const c = this._config;
    return px(c.number_x) || px(c.number_y) ? `--num-x:${px(c.number_x)}px;--num-y:${px(c.number_y)}px;` : "";
  }
  /** the picture under the knob's glass, canvas px per CSS px: the glass magnifies it, so finer than the screen */
  static _underK(frame: HTMLElement) {
    // at most ~2 million canvas px: it is painted again every frame the scale turns
    const area = Math.max(1, frame.offsetWidth * frame.offsetHeight);
    return Math.max(1, Math.min(3, (window.devicePixelRatio || 1) * 1.5, Math.sqrt(2e6 / area)));
  }
  /** a digit rolling over (as the stepper's, an odometer): how long, and its pace (quick at first, a slow settle) */
  static readonly MORPH_MS = 420;
  /** the room's temperature melting into the next: slow, it changes by itself */
  static readonly MELT_MS = 1400;
  static _ease(t: number) {
    return 1 - Math.pow(1 - t, 4);
  }
  private _numRaf = 0;
  private _numM?: { from: TextField; to: TextField; t0: number; fromW: number; toW: number; boxW: number; patW?: number; sig: string; dir: 1 | -1; text: string; moving: Uint8Array; changed: Set<number>; melt: boolean; ms: number; now: boolean; /** where ° is now, melting (px, as toW) */ unit?: number };
  private _lensGlass: LiquidController;
  private _lensRaf = 0;
  /** The handle's glass drawn every frame for `ms` (it grows / shrinks, follows the finger). */
  private _lensFrames(ms: number) {
    cancelAnimationFrame(this._lensRaf);
    const end = performance.now() + ms;
    const tick = () => {
      this._lensGlass.refresh();
      if (performance.now() < end || this._dialDrag !== undefined || this._spinV !== undefined) this._lensRaf = requestAnimationFrame(tick);
    };
    tick();
  }
  private _under = new UnderCanvas();
  /** the card lies on the wallpaper itself and lets it through: its glass parts bend the wallpaper, not a plain colour */
  private _through = false;
  /** the card lies on the wallpaper itself (no dashboard or panel of ours round it) */
  private _bare = false;
  private _behind = () => (this._through && wallpaperElement()) || this._under.canvas;
  /** What shows under the card's glass parts: its own colour – on the wallpaper itself, that showing through it. */
  private _ground(frame: HTMLElement): string {
    // (a colour or a gradient of its own – card_background – is what its glass bends, as in a panel)
    const wall = this.hasAttribute("standalone") && !hasBackground(this._config.card_background) ? wallpaperUnder(frame) : undefined;
    const [r, g, b, a] = wall ? surfaceFill(frame) : [0, 0, 0, 1];
    const through = !!wall && a < 0.75;
    if (through !== this._through || !!wall !== this._bare) ((this._through = through), (this._bare = !!wall), (this._numKey = ""), (this._painted = ""));
    if (!wall) return surfaceColor(frame);
    return `rgb(${[r, g, b].map((x, i) => Math.round(x * a + wall[i] * (1 - a))).join(", ")})`;
  }
  private _glass: LiquidController;
  private _painted = "";
  private _tinted = "";

  /**
   * layout: stepper – a button the bar's fill reaches is drawn on the fill: in the other ink there
   * (white on a deep accent, dark on a light one), as the player's volume and the vertical blind.
   */
  private _stepInk() {
    const vb = this.shadowRoot?.querySelector<HTMLElement>(".svbar");
    const fill = vb?.querySelector<HTMLElement>(".svfill");
    if (!vb || !fill) return;
    const pct = parseFloat(vb.style.getPropertyValue("--pct")) || 0;
    const edge = vb.clientHeight * (1 - pct / 100);
    const col = getComputedStyle(fill).getPropertyValue("--glow").trim();
    vb.style.setProperty("--vink", col && darkInk(fill, col) ? "#1c1c1e" : "#fff");
    vb.querySelectorAll<HTMLElement>(".sbtn").forEach((el) => el.classList.toggle("on-fill", el.offsetTop + el.offsetHeight / 2 > edge));
  }

  private _groundCol = "";
  /** what the picture under the glass was painted for last, all but the scale's turn */
  private _paintedRest = "";
  /** The card's colour under the switch's glass – painted once per size / look. */
  private _paintUnder() {
    const frame = this.shadowRoot?.querySelector<HTMLElement>(".dialcard");
    if (!frame) return;
    // (the scale turning, the ground under it stays)
    const col = this._spinV !== undefined && this._groundCol ? this._groundCol : (this._groundCol = this._ground(frame));
    const off = frame.classList.contains("off");
    // the low layout's glow, as strong as it shows (working: 0.7, the target showing: 1)
    const sglow = frame.querySelector<HTMLElement>(".sglow");
    const glowA = !sglow || off || frame.classList.contains("noglow") ? 0 : frame.classList.contains("setting") ? 1 : frame.classList.contains("working") ? 0.7 : 0;
    // resolved: a preset colour is var(--glass-color-x, …), which a canvas can't read
    const glowCol = glowA ? (resolveColor(frame, frame.style.getPropertyValue("--glow")) ?? "") : "";
    const key = `${frame.offsetWidth}x${frame.offsetHeight}|${col}|${this._dialPaint?.key ?? ""}|${this._dialPaint?.rot ?? ""}|${off}|${glowA}|${glowCol}|${frame.getAttribute("style") ?? ""}`;
    // the switch's tint (the mode's colour, on / off) is read when the glass draws: drawn again
    // as soon as either changes – not left in the colour it had (another mode's, before the accent)
    const tint = `${frame.style.getPropertyValue("--mode")}|${frame.classList.contains("off")}`;
    if (key === this._painted) {
      if (tint !== this._tinted) ((this._tinted = tint), this._glass.refresh());
      return;
    }
    this._painted = key;
    this._tinted = tint;
    // the dial's band and scale too, as the svg shows them: the knob's glass bends them
    const dial = frame.querySelector<SVGSVGElement>("svg.dial");
    const arc = (g: CanvasRenderingContext2D, box: DOMRect, k: number) => {
      const d = this._dialPaint;
      if (!dial || !d) return;
      const geo = d.geo;
      // each colour resolved once per look (a probe in the page each): not every frame, nor every tick
      const look = `${col}|${off}|${this.hasAttribute("dark")}|${frame.getAttribute("style") ?? ""}`;
      if (look !== this._inksKey) ((this._inksKey = look), this._inks.clear());
      const inks = this._inks;
      const ink = (v: string) => inks.get(v) ?? (inks.set(v, resolveColor(frame, `var(${v})`) ?? "transparent"), inks.get(v)!);
      g.save();
      g.scale(k, k);
      g.globalAlpha = off ? 0.45 : 1;
      g.lineCap = "butt";
      // see-through over what the card really shows: the wallpaper, or its own colour or gradient
      g.strokeStyle = ink(this._bare || hasBackground(this._config.card_background) ? "--dband" : "--dband-solid");
      g.lineWidth = geo.band;
      g.beginPath();
      if (geo.flat) (g.moveTo(geo.a0, geo.cy), g.lineTo(geo.a1, geo.cy));
      else g.arc(geo.cx, geo.cy, geo.R, rad(geo.a0 - 40), rad(geo.a1 + 40));
      g.stroke();
      g.lineCap = "round";
      for (const t of d.ticks) {
        const at = t.a + d.rot;
        // only what the card shows
        if (at < geo.a0 - 6 || at > geo.a1 + 6) continue;
        const [x0, y0] = dialAt(geo, at, geo.R - t.len);
        const [x1, y1] = dialAt(geo, at, geo.R + t.len);
        g.strokeStyle = ink(t.ink);
        g.globalAlpha = (off ? 0.45 : 1) * t.o;
        g.lineWidth = t.wide;
        g.beginPath();
        g.moveTo(x0, y0);
        g.lineTo(x1, y1);
        g.stroke();
      }
      g.restore();
    };
    // the glow under the glass too, the ellipse as it shows: the bar's WebGL glass refracts it
    const glow = (g: CanvasRenderingContext2D, box: DOMRect, k: number) => {
      if (!glowA || !glowCol || !sglow) return;
      g.save();
      g.fillStyle = glowCol;
      const hex = String(g.fillStyle);
      g.restore();
      const m = /^#[0-9a-f]{6}$/i.test(hex) ? [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) : hex.match(/[\d.]+/g)?.map(Number);
      if (!m || m.length < 3) return;
      const rgba = (a: number) => `rgba(${m[0]}, ${m[1]}, ${m[2]}, ${a * glowA})`;
      const r = sglow.getBoundingClientRect();
      const rx = r.width / 2;
      const ry = r.height / 2;
      g.save();
      g.translate((r.left + rx - box.left) * k, (r.top + ry - box.top) * k);
      g.scale(1, ry / rx);
      const grad = g.createRadialGradient(0, 0, 0, 0, 0, rx * k);
      grad.addColorStop(0, rgba(0.55));
      grad.addColorStop(0.55, rgba(0.18));
      grad.addColorStop(1, rgba(0));
      g.fillStyle = grad;
      g.fillRect(-rx * k, -rx * k, 2 * rx * k, 2 * rx * k);
      g.restore();
    };
    const extra = (g: CanvasRenderingContext2D, box: DOMRect, k: number) => (arc(g, box, k), glow(g, box, k));
    // the scale turning – by hand, or on its way in: only the knob's glass lies over it (the switch and the mode pill don't)
    const rest = `${frame.offsetWidth}x${frame.offsetHeight}|${col}|${off}|${glowA}|${glowCol}|${tint}|${this.hasAttribute("dark")}`;
    const turning = this._spinV !== undefined || (this._sweep !== undefined && rest === this._paintedRest);
    if (this._under.paint(frame, [col], [], extra, GlassThermostat._underK(frame))) {
      this._paintedRest = rest;
      if (!turning) this._glass.refresh();
      this._lensGlass.refresh();
    }
  }

  private _series: Record<string, Point[]> = {};
  private _fetchedAt = 0;
  private _loading = false;
  /** Set point being dialled in; sent once the − / + presses stop. */
  private _pending?: number;
  private _sendTimer?: number;
  private _pendingTimer?: number;
  /** Pointer over the graph: 0–1 along it; the marker and the header follow it. */
  private _hover?: number;
  private _hoverInfo?: { v: number; t: number };

  /** The marker stays until a press anywhere outside this card. */
  private _outside = (e: Event) => {
    if (!e.composedPath().includes(this)) this._untrack();
  };

  /** The graph's marker: when it is – today its time, yesterday so, else the weekday. */
  private _when(t: number, lang: string) {
    const d = new Date(t);
    const time = new Intl.DateTimeFormat(lang, { hour: "numeric", minute: "2-digit" }).format(d);
    const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
    const ago = Math.round((day(new Date()) - day(d)) / 86400000);
    return ago <= 0 ? time : ago === 1 ? `${tr("Yesterday")} ${time}` : `${new Intl.DateTimeFormat(lang, { weekday: "short" }).format(d)} ${time}`;
  }
  /** let be a while, the marker goes (the card back to now) */
  private _idle = 0;
  private _track(e: PointerEvent) {
    clearTimeout(this._idle);
    this._idle = window.setTimeout(() => this._untrack(), 4000);
    document.addEventListener("pointerdown", this._outside, true);
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    if (!r.width) return;
    const f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    if (f === this._hover) return;
    this._hover = f;
    this.requestUpdate();
  }

  private _untrack() {
    clearTimeout(this._idle);
    document.removeEventListener("pointerdown", this._outside, true);
    if (this._hover === undefined) return;
    this._hover = undefined;
    this.requestUpdate();
  }

  protected override validateConfig(c: ThermostatConfig) {
    if (!c.entity) throw new Error("`entity` (a climate or temperature sensor) is required");
    const extras = (c.graph_entities ?? []).map((e) => (typeof e === "string" ? e : e?.entity)).filter(Boolean);
    this._series = {};
    this._fetchedAt = 0;
    return { ...c, graph_entities: extras };
  }

  protected watchedEntities(c: ThermostatConfig) {
    const out = new Set<string>([c.entity]);
    if (c.temperature_entity) out.add(c.temperature_entity);
    for (const e of c.graph_entities as string[]) out.add(e);
    conditionEntities(c.active, c.entity, out);
    return out;
  }

  private get _isClimate() {
    return this._config.entity.startsWith("climate.");
  }

  /** The entity whose history is the main line: the room sensor, else the entity itself (sensor). */
  private get _lineEntity(): string | undefined {
    const c = this._config;
    if (c.temperature_entity) return c.temperature_entity;
    // room: a climate's own room temperature over the day (its current_temperature attribute)
    if (this._isClimate) return c.layout === "room" ? `${c.entity}#current_temperature` : undefined;
    return c.entity;
  }

  /** A thermostat's sensor in the unit of its set point (Home Assistant's): a sensor in °C in a home in °F is converted. */
  private _home(id: string, v: number): number {
    if (!this._isClimate) return v;
    const from = this._hass?.states[id]?.attributes.unit_of_measurement;
    const to = this._hass?.config?.unit_system?.temperature;
    if (from === "°C" && to === "°F") return v * 1.8 + 32;
    if (from === "°F" && to === "°C") return (v - 32) / 1.8;
    return v;
  }

  private _ids(): string[] {
    const c = this._config;
    const line = this._lineEntity;
    return [...(line ? [line] : []), ...(c.graph_entities as string[])];
  }

  /** History once, then again every few minutes; live states are added in between. */
  private _ensureHistory() {
    const hass = this._hass;
    if (!hass || !this._config || this._config.graph === false || this._loading) return;
    if (Date.now() - this._fetchedAt < 10 * 60 * 1000) return;
    const ids = this._ids();
    if (!ids.length) return;
    this._loading = true;
    const hours = this._config.hours ?? 24;
    const attrs = ids.filter((id) => id.includes("#"));
    Promise.all([
      fetchHistory(
        hass,
        ids.filter((id) => !id.includes("#")),
        hours,
      ),
      ...attrs.map((k) => fetchAttrHistory(hass, k.split("#")[0], k.split("#")[1], hours)),
    ])
      .then(([res, ...more]) => {
        attrs.forEach((k, i) => (res[k] = more[i]));
        for (const id of Object.keys(res)) res[id] = res[id].map((p) => ({ ...p, v: this._home(id, p.v) }));
        this._series = res;
        this._fetchedAt = Date.now();
        this.requestUpdate();
      })
      .finally(() => (this._loading = false));
  }

  protected override hassChanged(hass: HomeAssistant) {
    // live: the newest state of each drawn entity joins its series
    for (const id of this._ids()) {
      const [eid, attr] = id.split("#");
      const st = hass.states[eid];
      const s = this._series[id];
      if (!st || !s) continue;
      const v = attr ? Number(st.attributes[attr]) : this._home(id, stateValue(st.state));
      const t = Date.parse(st.last_updated);
      if (!Number.isNaN(v) && (!s.length || s[s.length - 1].t < t)) s.push({ t, v });
    }
    // the set point arrived: stop showing the dialled value
    if (this._pending !== undefined && this._sendTimer === undefined) {
      const target = hass.states[this._config.entity]?.attributes.temperature;
      if (target === this._pending) {
        this._pending = undefined;
        // stepper: the thermostat took it – "Saved", then the room's temperature comes back
        if (this._spMode === "set") this._saved();
        // dial: "Saved" for a moment, then the room's temperature comes back
        if (this._turns) {
          this._savedAt = Date.now();
          this._dialSetUntil = this._savedAt + this._holdMs();
        }
      }
    }
    this._ensureHistory();
  }

  private _offEnter?: () => void;
  private _unwidth?: () => void;
  private _unheight?: ResizeObserver;

  override connectedCallback() {
    super.connectedCallback();
    this._ensureHistory();
    // its width (core/width): narrow – the mode buttons' names go, the big number shrinks to fit beside its bar
    this._unwidth = watchWidth(this, { narrow: 240 });
    // its height (room): a low cell of a grid – the bar alone at the bottom, the target's words left out. A card that a
    // column sizes by its content is as tall as that, so it never shrinks itself into it.
    this._unheight = new ResizeObserver(() => {
      const h = this.offsetHeight || this.getBoundingClientRect().height;
      if (h) (this.toggleAttribute("short", h <= 250), this.toggleAttribute("low", h <= 180));
    });
    this._unheight.observe(this);
    // coming in with a new page (core/motion): the dial sweeps up again
    this._offEnter = onEnter(this, (d) => this._sweepIn(d + 300));
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this._offEnter?.();
    this._unwidth?.();
    this._unheight?.disconnect();
    clearTimeout(this._sendTimer);
    clearTimeout(this._pendingTimer);
    clearTimeout(this._hitTimer);
    clearTimeout(this._swapTimer);
    clearTimeout(this._dialSetTimer);
    clearTimeout(this._backTimer);
    clearTimeout(this._stepTimer);
    this._untrack();
    this._stepRo?.disconnect();
    this._stepRo = undefined;
  }

  /** The room icon switches the thermostat: off ↔ heat (or its first mode that isn't off). */
  private _toggle() {
    const hass = this._hass!;
    const st = hass.states[this._config.entity];
    if (!st) return;
    const modes: string[] = st.attributes.hvac_modes ?? [];
    const on = modes.includes("heat") ? "heat" : (modes.find((m) => m !== "off") ?? "heat");
    hass.callService("climate", "set_hvac_mode", { entity_id: this._config.entity, hvac_mode: st.state === "off" ? on : "off" });
  }

  /** The − / + just pressed, lit for a moment (touch screens show no :active). */
  private _hit?: 1 | -1;
  private _hitTimer?: number;

  private _step(dir: 1 | -1) {
    this._hit = dir;
    clearTimeout(this._hitTimer);
    this._hitTimer = window.setTimeout(() => ((this._hit = undefined), this.requestUpdate()), 220);
    const hass = this._hass!;
    const st = hass.states[this._config.entity];
    if (!st) return;
    const a = st.attributes;
    const step = a.target_temp_step ?? (hass.config?.unit_system?.temperature === "°F" ? 1 : 0.5);
    const cur = this._pending ?? a.temperature ?? a.current_temperature ?? 20;
    const next = Math.min(a.max_temp ?? 35, Math.max(a.min_temp ?? 5, Math.round((cur + dir * step) / step) * step));
    this._pending = next;
    this.requestUpdate();
    clearTimeout(this._sendTimer);
    clearTimeout(this._pendingTimer);
    this._sendTimer = window.setTimeout(() => {
      this._sendTimer = undefined;
      hass.callService("climate", "set_temperature", { entity_id: this._config.entity, temperature: next });
      // give up on showing the dialled value if the thermostat never confirms it
      this._pendingTimer = window.setTimeout(() => ((this._pending = undefined), this.requestUpdate()), 8000);
    }, 900);
  }

  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    // the dial sweeping up (or the handle following the finger): only the set point moved
    if (!changed.size && (this._sweep !== undefined || this._dialDrag !== undefined || this._spinV !== undefined)) {
      // the scale turning: the picture under the knob's glass turns with it
      if (this._spinV !== undefined || (this._sweep !== undefined && this._turns)) (this._paintUnder(), this._numShape());
      // the stepper's bar filling up: the buttons it reaches take the other ink as it does
      if (this._sweep !== undefined && this._config.layout === "stepper") (this._stepInk(), this._numShape());
      return;
    }
    this._watchDial();
    this._watchStepper();
    // the number's own size changed (the editor): the ring keeps clear of it as it is now
    if (this._numSize !== this._config.number_size) ((this._numSize = this._config.number_size), this._dialRo && this._dialMeasure?.());
    requestAnimationFrame(() => (this._paintUnder(), this._stepInk(), this._numShape()));
    this._ensureHistory();
  }

  private _graph() {
    const c = this._config;
    if (c.graph === false) return nothing;
    const end = Date.now();
    const start = end - (c.hours ?? 24) * 3600 * 1000;
    const line = this._lineEntity;
    const sm = Math.max(0, Math.min(12, Math.round(c.smoothing ?? 1)));
    const main = line ? resample(this._series[line] ?? [], start, end, STEPS, sm) : [];
    const extras = (c.graph_entities as string[]).map((id) => {
      const pts = this._series[id] ?? [];
      const st = this._hass!.states[id];
      // on/off entities (binary sensors, on/off sensors) are shaded spans, numbers are lines
      const binary = id.startsWith("binary_sensor.") || (st ? Number.isNaN(parseFloat(st.state)) && !Number.isNaN(stateValue(st.state)) : false);
      return binary ? { spans: onSpans(pts, start, end) } : { values: resample(pts, start, end, STEPS, sm) };
    });
    const nums = [...main, ...extras.flatMap((e) => e.values ?? [])].filter((v): v is number => v !== undefined);
    if (!nums.length) return html`<div class="graph"></div>`;
    let min = Math.min(...nums);
    let max = Math.max(...nums);
    const span = Math.max(c.min_range ?? 2, max - min);
    const mid = (min + max) / 2;
    min = mid - span / 2;
    max = mid + span / 2;
    // headroom: the line never touches the tile's top content or its bottom edge
    const lo = min - span * 0.18;
    const hi = max + span * 0.12;
    const d = smoothPath(main, lo, hi);
    const color = cssColor(c.graph_color);
    // the marker steps from hour to hour
    const HOUR = 3600 * 1000;
    const at =
      this._hover !== undefined
        ? Math.min(Math.floor(end / HOUR) * HOUR, Math.max(Math.ceil(start / HOUR) * HOUR, Math.round((start + this._hover * (end - start)) / HOUR) * HOUR))
        : undefined;
    const f = at !== undefined ? (at - start) / (end - start) : undefined;
    const hv = f !== undefined && d ? curveAt(main, f) : undefined;
    this._hoverInfo = hv !== undefined ? { v: hv, t: at! } : undefined;
    return html`<div
      class="graph ${color ? "colored" : ""}"
      style=${color ? `--glass-graph-color:${color}` : ""}
      @pointermove=${(e: PointerEvent) => this._track(e)}
      @pointerdown=${(e: PointerEvent) => this._track(e)}
    >
      <div class="plot">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color="currentColor" style="stop-opacity:var(--glass-graph-fill, 0.3)"></stop>
              <stop offset="0.7" stop-color="currentColor" style="stop-opacity:calc(var(--glass-graph-fill, 0.3) * 0.25)"></stop>
              <stop offset="1" stop-color="currentColor" stop-opacity="0"></stop>
            </linearGradient>
          </defs>
          ${extras.map((e) =>
            e.spans
              ? e.spans.map(([a, b]) => svg`<rect class="span" x=${a} y="0" width=${b - a} height="100"></rect>`)
              : svg`<path class="extra" d=${smoothPath(e.values!, lo, hi)}></path>`,
          )}
          ${d ? svg`<path class="area" d=${`${d}L100,100L0,100Z`}></path>` : nothing}
        </svg>
        ${d ? html`<svg class="lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="line" d=${d}></path></svg>` : nothing}
      </div>
      ${hv !== undefined ? html`<i class="marker" style="left:${f! * 100}%;top:${100 - ((hv - lo) / (hi - lo)) * 100}%"></i>` : nothing}
    </div>`;
  }

  /** dial: the set point while dragged (shown at once; sent when let go) */
  private _dialDrag?: number;
  /** dial: the entrance – the set point sweeps up from the lowest (0–1 of the way) */
  private _sweep?: number;

  protected override firstUpdated(changed: PropertyValues) {
    super.firstUpdated?.(changed);
    if (inIntro()) this._sweepIn(300);
  }

  /** Sweeping up: only the set point moves – the glass is not drawn anew (core/liquid). */
  get glassQuiet() {
    return this._sweep !== undefined;
  }
  private _sweepRun = 0;
  /** dial: the set point sweeps up from the lowest (after `delay` ms) – the entrance, a new page;
   *  stepper: its number counts up and its bar fills the same way */
  private _sweepIn(delay: number) {
    if (!this._turns && this._config?.layout !== "stepper") return;
    // (no entrance with reduced motion – nor in Glass Studio with its animations off)
    if (this._config.animate_entrance === false || !canMove(this)) return;
    const run = ++this._sweepRun;
    const t0 = performance.now();
    const tick = () => {
      if (run !== this._sweepRun) return;
      const x = Math.min(1, (performance.now() - t0 - delay) / 1200);
      const k = x <= 0 ? 0 : 1 - (1 - x) ** 3;
      if (k !== this._sweep) ((this._sweep = k), this.requestUpdate());
      if (x < 1) requestAnimationFrame(tick);
      else ((this._sweep = undefined), this.requestUpdate());
    };
    tick();
  }

  /**
   * The entrance's count, `k` (0…1) of the way from `from` to `to`, every `unit` degrees, with
   * `d` decimals (the same width all the way: the number doesn't shift about as it counts) –
   * the last frame `end`, the number as it is shown.
   */
  private static _count(from: number, to: number, k: number, end: string, lang: string, unit: number, d: number): string {
    if (k >= 1) return end;
    // down to a step (counting up: 21.5 is passed as 21, never 22 before it)
    const v = Math.floor((from + (to - from) * k) / unit + 1e-9) * unit;
    return new Intl.NumberFormat(lang, { minimumFractionDigits: d, maximumFractionDigits: d }).format(v);
  }

  /** What the thermostat does now, in a word: Off, Heating, Cooling, Idle – else its mode. */
  private static _doing(st: HassEntity, off: boolean): string {
    const action = st.attributes.hvac_action as string | undefined;
    if (off) return tr("Off");
    if (action === "heating") return tr("Heating");
    if (action === "cooling") return tr("Cooling");
    if (action === "idle") return tr("Idle");
    return MODE[st.state] ? tr(MODE[st.state].label) : "";
  }

  /** a scale turning under a knob: the dial, or the dial laid straight (ruler) */
  private get _turns() {
    return this._config?.layout === "dial" || this._config?.layout === "ruler";
  }
  /** the scale as it lies in the card now */
  private _geo(): DialGeo {
    const c = this._config;
    if (c.layout === "ruler") return rulerGeo(this._dw, this._dh, this._dpad);
    return dialGeo(this._dw, this._dh, this._dtx, this._dty, this._dkeep, px(c.dial_x), px(c.dial_y));
  }
  /** ruler: the card's padding (px) */
  private _dpad = 18;
  /** dial: the card's size (px) – the ring is laid out in it */
  private _dw = 0;
  private _dh = 0;
  /** dial: where the number's block ends (the ring keeps clear of it) – measured with the card's size */
  private _dtx = 0;
  private _dty = 0;
  /** dial: the mode pill's box in the card (x0 y0 x1 y1) – the knob keeps clear of it */
  private _dkeep?: number[];
  private _dfootSeen?: HTMLElement;
  /** dial: the number's size (px) where the browser has no container units (0 – it has them) */
  private _dnumFb = 0;
  private _dialRo?: ResizeObserver;
  private _dialMeasure?: () => void;
  private _numSize?: number;
  /** dial: what the svg shows, for the picture under the knob's glass (the same band and ticks) */
  private _dialPaint?: { geo: DialGeo; ticks: { a: number; len: number; wide: number; ink: string; o: number }[]; ref: number; rot: number; key: string };
  /** the dial's colours for the picture under the glass, resolved once per look */
  private _inks = new Map<string, string>();
  private _inksKey = "";
  /** dial: the modes' drop-down open */
  private _modesOpen = false;
  private _closeModes = (e: Event) => {
    if (e.composedPath().some((n) => (n as Element).classList?.contains?.("dfoot"))) return;
    this._modesOpen = false;
    document.removeEventListener("pointerdown", this._closeModes, true);
    this.requestUpdate();
  };
  private _toggleModes() {
    this._modesOpen = !this._modesOpen;
    if (this._modesOpen) document.addEventListener("pointerdown", this._closeModes, true);
    else document.removeEventListener("pointerdown", this._closeModes, true);
    this.requestUpdate();
  }

  /** dial: the card's size, watched – the ring follows it. */
  /** stepper: its size as attributes – low (the bar the card's whole height, beside the switch), tight (a narrower bar) */
  private _stepRo?: ResizeObserver;
  /** the switch left out: the card too low (stepper) or too small (dial) for it */
  private _noSwitch = false;
  private _watchStepper() {
    const frame = this.shadowRoot?.querySelector<HTMLElement>(".dialcard.stepper");
    if (!frame) {
      this._stepRo?.disconnect();
      this._stepRo = undefined;
      this.removeAttribute("low");
      this.removeAttribute("tight");
      return;
    }
    if (this._stepRo) return;
    this._stepRo = new ResizeObserver(() => {
      const h = frame.clientHeight;
      const w = frame.clientWidth;
      if (!h || !w) return;
      this.toggleAttribute("tight", w < 230);
      // the bar is never shorter than its two buttons with the same gap all round them (left, right,
      // top, bottom and between): where it would be under the switch, the switch goes and the bar
      // stands the card's whole height
      const bar = frame.querySelector<HTMLElement>(".svbar");
      const btn = frame.querySelector<HTMLElement>(".sbtn");
      const cs = getComputedStyle(frame);
      const bw = parseFloat(cs.getPropertyValue("--sbar")) || bar?.offsetWidth || 48;
      const bb = parseFloat(cs.getPropertyValue("--sbtn")) || btn?.offsetWidth || 36;
      const need = 2 * bb + 1.5 * (bw - bb);
      const pad = parseFloat(cs.getPropertyValue("--sp")) || 18;
      const top = parseFloat(cs.getPropertyValue("--stop")) || 62;
      // low: the number under the name (no room beside it), the padding a little less
      this.toggleAttribute("low", h < 140);
      const noSw = h < top + pad + need;
      if (noSw !== this._noSwitch) ((this._noSwitch = noSw), this.requestUpdate());
      // the number fits itself again into what's left of it
      this._numKey = "";
      requestAnimationFrame(() => this._numShape());
    });
    this._stepRo.observe(frame);
  }

  private _watchDial() {
    const frame = this.shadowRoot?.querySelector<HTMLElement>(".dialcard.ring");
    if (!frame) {
      this._dialRo?.disconnect();
      this._dialRo = undefined;
      return;
    }
    if (this._dialRo) return;
    const measure = () => {
      const w = Math.round(frame.clientWidth);
      const h = Math.round(frame.clientHeight);
      // a browser without container units (older Android WebView, Safari < 16) drops the number's
      // size rule and leaves it at the text's 14 px: the same size, worked out here
      if (!CQ_UNITS) {
        const cs = getComputedStyle(frame);
        const cw = w - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
        const ch = h - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0);
        const fb = Math.round(Math.max(28, Math.min(0.3 * Math.min(cw, ch), (cw - 36) / 2.6, 104)));
        if (fb !== this._dnumFb) {
          this._dnumFb = fb;
          this.requestUpdate();
          // the ring keeps clear of the number: measured again at its new size
          this.updateComplete.then(measure);
          return;
        }
      }
      // the number's block: as tall as it is, as wide as the widest number ("00.0°C") – not the one
      // showing, so the ring doesn't move as the number changes
      this._dpad = parseFloat(getComputedStyle(frame).paddingLeft) || 0;
      const val = frame.querySelector<HTMLElement>(".dval");
      const big = frame.querySelector<HTMLElement>(".dbig");
      const fs = big ? parseFloat(getComputedStyle(big).fontSize) || 0 : 0;
      const tx = Math.round((parseFloat(getComputedStyle(frame).paddingLeft) || 0) + fs * 2.35);
      const ty = val ? Math.round(val.offsetTop + val.offsetHeight) : 0;
      const foot = frame.querySelector<HTMLElement>(".dfoot");
      const fb0 = frame.getBoundingClientRect();
      const fr = foot?.getBoundingClientRect();
      const keep = fr?.width ? [fr.left - fb0.left, fr.top - fb0.top, fr.right - fb0.left, fr.bottom - fb0.top].map(Math.round) : undefined;
      if (keep?.join() !== this._dkeep?.join()) ((this._dkeep = keep), this.requestUpdate());
      if (foot && foot !== this._dfootSeen) ((this._dfootSeen = foot), this._dialRo?.observe(foot));
      // a small card: the switch goes (it would leave the name a few letters) – the scale still sets it
      const noSw = w < 200;
      if (noSw !== this._noSwitch) ((this._noSwitch = noSw), this.requestUpdate());
      if (w === this._dw && h === this._dh && tx === this._dtx && ty === this._dty) return;
      this._dw = w;
      this._dh = h;
      this._dtx = tx;
      this._dty = ty;
      this.requestUpdate();
    };
    this._dialMeasure = measure;
    this._dialRo = new ResizeObserver(measure);
    this._dialRo.observe(frame);
  }

  /** dial: the value under the knob while the scale turns (dragged, coasting, settling) */
  private _spinV?: number;
  private _spinFrom?: { a: number; v: number; total: number; last: number; start?: number; t0: number; moved: number };
  private _spinSamples: { t: number; a: number }[] = [];
  private _spinRaf = 0;

  /** The angle (degrees) of a pointer to the ring's centre. */
  private _angle(e: PointerEvent, svgEl: SVGSVGElement, geo: DialGeo) {
    const r = svgEl.getBoundingClientRect();
    // the card's own pixels (it may be drawn scaled: a pop-up growing in, a preview)
    const k = r.width / this._dw || 1;
    if (geo.flat) return (e.clientX - r.left) / k;
    return (Math.atan2((e.clientY - r.top) / k - geo.cy, (e.clientX - r.left) / k - geo.cx) * 180) / Math.PI;
  }

  private _bounds() {
    const a = this._hass?.states[this._config.entity]?.attributes ?? {};
    return { min: Number(a.min_temp ?? 7), max: Number(a.max_temp ?? 35), step: Number(a.target_temp_step ?? 0.5) };
  }

  /** The scale turned to `v` (the value under the knob): drawn, a tick passing the knob felt. */
  private _spinTo(v: number) {
    const { min, max, step } = this._bounds();
    const was = this._spinV;
    // past the ends the wheel holds back (a little give, then no further)
    const soft = (x: number) => (x < min ? min - Math.min(1, (min - x) * 0.25) : x > max ? max + Math.min(1, (x - max) * 0.25) : x);
    this._spinV = soft(v);
    const sameStep = was !== undefined && Math.round(was / step) === Math.round(this._spinV / step);
    if (was !== undefined && !sameStep) this._haptic("selection");
    // within a step only the scale turns: its rotation set here, the picture under the knob painted
    // again – the card is rendered anew only when another step comes under the knob
    const p = this._dialPaint;
    const g = this.shadowRoot?.querySelector<SVGGElement>("svg.dial .ticks");
    if (sameStep && p && g) {
      p.rot = -(this._spinV - p.ref) * p.geo.per;
      // the dial's and the knob's (its CSS magnifier, without WebGL)
      for (const t of this.shadowRoot!.querySelectorAll<SVGGElement>(".ticks")) t.setAttribute("transform", turned(p.geo, p.rot));
      this._paintUnder();
      return;
    }
    this.requestUpdate();
  }

  /** Let go: the scale coasts on (as fast as it was turned), slows down, settles on a step – then the set point is sent. */
  private _coast(vel: number) {
    cancelAnimationFrame(this._spinRaf);
    this._nudgeTo = undefined;
    const { min, max, step } = this._bounds();
    let v = this._spinV ?? min;
    let t0 = performance.now();
    const settle = () => {
      const to = Math.min(max, Math.max(min, Math.round(v / step) * step));
      const from = v;
      const s0 = performance.now();
      const ease = () => {
        const x = !canMove(this) ? 1 : Math.min(1, (performance.now() - s0) / 260);
        const k = 1 - (1 - x) ** 3;
        this._spinTo(from + (to - from) * k);
        if (x < 1) this._spinRaf = requestAnimationFrame(ease);
        else this._commit(to);
      };
      ease();
    };
    const run = () => {
      const now = performance.now();
      const dt = Math.min(48, now - t0);
      t0 = now;
      v += vel * dt;
      vel *= Math.pow(0.93, dt / 16);
      if (v < min || v > max) vel *= 0.6;
      this._spinTo(v);
      if (Math.abs(vel) > 0.0008) this._spinRaf = requestAnimationFrame(run);
      else settle();
    };
    if (Math.abs(vel) > 0.002 && !!canMove(this)) run();
    else settle();
  }

  /** A tap on the scale: it turns (eased, a touch of overshoot) until the tapped step is under the knob, then sends it. */
  private _glide(target: number) {
    cancelAnimationFrame(this._spinRaf);
    this._nudgeTo = undefined;
    const { min, max, step } = this._bounds();
    const to = Math.min(max, Math.max(min, Math.round(target / step) * step));
    const from = this._spinV ?? to;
    const T = Math.min(700, 320 + Math.abs(to - from) * 60);
    const s0 = performance.now();
    // ease out with a small overshoot (back), as a wheel given a push that settles in its notch
    const back = (x: number) => 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2;
    const run = () => {
      const x = !canMove(this) ? 1 : Math.min(1, (performance.now() - s0) / T);
      this._spinTo(from + (to - from) * back(x));
      if (x < 1) this._spinRaf = requestAnimationFrame(run);
      else this._commit(to);
    };
    run();
  }

  /** The scale has settled on `v`: the set point it sends. */
  private _commit(v: number) {
    const was = this._spinFrom?.start;
    this._spinV = undefined;
    this._spinFrom = undefined;
    this._lensFrames(500);
    if (v !== was) {
      this._pending = v;
      this._hass!.callService("climate", "set_temperature", { entity_id: this._config.entity, temperature: v });
      clearTimeout(this._pendingTimer);
      this._pendingTimer = window.setTimeout(() => ((this._pending = undefined), this.requestUpdate()), 8000);
    }
    this.requestUpdate();
  }

  /** Turning the scale: dragged round its centre, the value under the knob follows (a wheel without end). */
  private _dialMove = (e: PointerEvent) => {
    const st = this._hass?.states[this._config.entity];
    if (!st || !this._dw) return;
    const el = e.currentTarget as SVGElement;
    const svgEl = el.ownerSVGElement ?? (el as SVGSVGElement);
    const geo = this._geo();
    const ang = this._angle(e, svgEl, geo);
    if (e.type === "pointerdown") {
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        /* a pointer already gone */
      }
      cancelAnimationFrame(this._spinRaf);
      const a = st.attributes;
      const cur = this._spinV ?? this._pending ?? (a.temperature !== undefined && a.temperature !== null ? Number(a.temperature) : (this._bounds().min + this._bounds().max) / 2);
      this._spinFrom = { a: ang, v: cur, total: 0, last: ang, t0: performance.now(), moved: 0, start: this._spinFrom?.start ?? (a.temperature !== undefined && a.temperature !== null ? Number(a.temperature) : undefined) };
      this._spinSamples = [{ t: performance.now(), a: 0 }];
      this._haptic("selection");
      this._spinTo(cur);
      this._lensFrames(500);
      return;
    }
    const f = this._spinFrom;
    if (!f) return;
    if (e.type === "pointercancel") {
      cancelAnimationFrame(this._spinRaf);
      this._spinV = undefined;
      this._spinFrom = undefined;
      // the page scrolled instead (ruler: up and down is the page's): nothing was set
      if (geo.flat) this._dialSetUntil = 0;
      this._lensFrames(400);
      this.requestUpdate();
      return;
    }
    if (e.type === "pointermove") {
      let d = ang - f.last;
      if (!geo.flat && d > 180) d -= 360;
      if (!geo.flat && d < -180) d += 360;
      f.last = ang;
      f.total += d;
      f.moved = Math.max(f.moved, Math.abs(f.total));
      const t = performance.now();
      this._spinSamples.push({ t, a: f.total });
      while (this._spinSamples.length > 2 && t - this._spinSamples[0].t > 120) this._spinSamples.shift();
      // the scale follows the finger: turned clockwise, lower values come under the knob
      this._spinTo(f.v - f.total / geo.per);
      return;
    }
    // a tap (barely moved, short): the tick tapped turns round to the knob
    if (f.moved < (geo.flat ? 5 : 1.5) && performance.now() - f.t0 < 400) {
      // the tap's angle from the knob's, the short way round (atan2 gives −180…180, the knob may sit past 180)
      const d = geo.flat ? ang - geo.ak : ((((ang - geo.ak) % 360) + 540) % 360) - 180;
      const tapped = f.v + d / geo.per;
      this._glide(tapped);
      return;
    }
    // let go: as fast as it was turning (degrees of temperature a millisecond), on it coasts
    const sm = this._spinSamples;
    const first = sm[0];
    const last = sm[sm.length - 1];
    const dt = last && first ? last.t - first.t : 0;
    const vel = dt > 8 && performance.now() - last.t < 80 ? -(last.a - first.a) / dt / geo.per : 0;
    this._coast(vel);
  };

  /** dial: the wheel and the arrow keys step the set point (sent once they stop, as − / +). */
  // the wheel over the whole card turns the scale – the dashboard under it stays put. A trackpad's
  // many small deltas are summed: a step for each notch's worth, not one for every event
  private _wheelAcc = 0;
  private _wheelAt = 0;
  private _dialWheel = (e: WheelEvent) => {
    const d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : -e.deltaX;
    e.preventDefault();
    e.stopPropagation();
    if (!d) return;
    const t = performance.now();
    if (t - this._wheelAt > 250) this._wheelAcc = 0;
    this._wheelAt = t;
    // a mouse wheel's notch (lines, pages, or a big jump of pixels at once): one step each
    if (e.deltaMode !== 0 || Math.abs(d) >= 50) {
      this._wheelAcc = 0;
      this._wheelAt = t;
      this._nudge(d < 0 ? 1 : -1);
      return;
    }
    this._wheelAcc += d;
    // a step for every 24 px – a mouse wheel's notch is one at least (the first is taken at once), what
    // is left over carried on to the next
    const N = 24;
    const first = Math.abs(this._wheelAcc) >= 4 && !this._wheelStepped;
    if (Math.abs(this._wheelAcc) < N && !first) return;
    const steps = Math.max(1, Math.floor(Math.abs(this._wheelAcc) / N));
    const dir = this._wheelAcc < 0 ? 1 : -1;
    this._wheelAcc = first && Math.abs(this._wheelAcc) < N ? 0 : this._wheelAcc % N;
    this._wheelStepped = true;
    clearTimeout(this._wheelIdle);
    this._wheelIdle = window.setTimeout(() => (this._wheelStepped = false), 250);
    this._nudge(dir, Math.min(steps, 3));
  };
  private _wheelStepped = false;
  private _wheelIdle = 0;
  /** where the steps under way are heading (a quick run of them each adds on to it, none lost) */
  private _nudgeTo?: number;
  /** A finger turning the scale: the page doesn't scroll along with it. */
  private _dialTouch = (e: TouchEvent) => {
    if (this._spinFrom && e.cancelable && this._config.layout !== "ruler") e.preventDefault();
  };
  private _dialKey = (e: KeyboardEvent) => {
    const up = e.key === "ArrowUp" || e.key === "ArrowRight";
    const down = e.key === "ArrowDown" || e.key === "ArrowLeft";
    if (!up && !down) return;
    e.preventDefault();
    this._nudge(up ? 1 : -1);
  };
  /** A step up or down (the wheel, the keys): the scale turns by it; sent once they stop. */
  private _nudge(dir: 1 | -1, n = 1) {
    const st = this._hass?.states[this._config.entity];
    if (!st || this._spinFrom) return;
    const { min, max, step } = this._bounds();
    const t = st.attributes.temperature;
    const shown = this._spinV ?? this._pending ?? (t !== undefined && t !== null ? Number(t) : (min + max) / 2);
    const base = this._nudgeTo ?? Math.round(shown / step) * step;
    const to = Math.min(max, Math.max(min, base + dir * n * step));
    this._nudgeTo = to;
    cancelAnimationFrame(this._spinRaf);
    const from = shown;
    const s0 = performance.now();
    this._lensFrames(400);
    const ease = () => {
      const x = !canMove(this) ? 1 : Math.min(1, (performance.now() - s0) / 200);
      this._spinTo(from + (to - from) * (1 - (1 - x) ** 3));
      if (x < 1) {
        this._spinRaf = requestAnimationFrame(ease);
        return;
      }
      this._nudgeTo = undefined;
      this._spinV = undefined;
      this._pending = to;
      this.requestUpdate();
      clearTimeout(this._sendTimer);
      clearTimeout(this._pendingTimer);
      this._sendTimer = window.setTimeout(() => {
        this._sendTimer = undefined;
        this._hass?.callService("climate", "set_temperature", { entity_id: this._config.entity, temperature: to });
        this._pendingTimer = window.setTimeout(() => ((this._pending = undefined), this.requestUpdate()), 8000);
      }, 700);
    };
    ease();
  }

  /** stepper: the set point last shown, the one it rolled from, which way, and each roll's key */
  private _shownSp?: string;
  private _fromSp?: string;
  private _rollUp = true;
  private _rollKey = 0;

  /** The characters of a number, each that changed rolling – the old one out, the new one in, stacked one over the other in a window one digit tall (an odometer): up from below, down from above. */
  private _roll(text: string, value: number | undefined) {
    if (!canMove(this)) return ((this._shownSp = text), (this._fromSp = undefined), text);
    if (text !== this._shownSp) {
      if (this._shownSp !== undefined) {
        const was = parseFloat(this._shownSp.replace(",", "."));
        this._rollUp = value === undefined || !Number.isFinite(was) || value >= was;
        this._fromSp = this._shownSp;
        this._rollKey++;
      }
      this._shownSp = text;
    }
    const from = this._fromSp;
    const chars = [...text];
    const prev = from ? [...from] : [];
    const off = prev.length - chars.length;
    return chars.map((ch, i) => {
      const p = prev[i + off] ?? "";
      if (from === undefined || p === ch) return html`<span class="dg">${ch}</span>`;
      const up = this._rollUp;
      // the stack: going up the old on top, the new under it (it slides up); going down the other way
      return keyed(
        `${this._rollKey}-${i}`,
        html`<span class="dg roll ${up ? "up" : "down"}"
          ><span class="stk">${up ? html`<i>${p || "\u00a0"}</i><i>${ch}</i>` : html`<i>${ch}</i><i>${p || "\u00a0"}</i>`}</span><i class="sz">${ch}</i></span
        >`,
      );
    });
  }

  /** stepper: what the number shows – the room's temperature, or (an arrow tapped) the set point for a few seconds */
  private _spMode: "now" | "set" = "now";
  /** stepper: the number that just left (sliding out) and which way; the swap's key */
  private _swapOld?: string;
  private _swapToSet = true;
  private _swapKey = 0;
  private _swapTimer?: number;
  private _backTimer?: number;
  private _stepTimer?: number;

  /** The number changes what it shows: the old one slides out, the new one in – no digits rolling. */
  private _swap(oldText: string, newText: string, toSet: boolean) {
    if (!canMove(this)) return ((this._shownSp = newText), (this._fromSp = undefined));
    this._swapOld = oldText;
    this._swapToSet = toSet;
    this._swapKey++;
    // the new one starts still: its digits roll only from the next change on
    this._shownSp = newText;
    this._fromSp = undefined;
    clearTimeout(this._swapTimer);
    this._swapTimer = window.setTimeout(() => ((this._swapOld = undefined), this.requestUpdate()), SWAP_MS);
  }

  /** ▲ / ▼: the set point comes in first (the room's temperature leaves), then it steps – and a few seconds later the room's temperature comes back. */
  private _arrow(dir: 1 | -1, nowText: string, spText: string) {
    this._haptic("selection");
    clearTimeout(this._backTimer);
    if (this._spMode === "now") {
      this._spMode = "set";
      this._swap(nowText, spText, true);
      this.requestUpdate();
      clearTimeout(this._stepTimer);
      this._stepTimer = window.setTimeout(() => ((this._stepTimer = undefined), this._step(dir)), SWAP_MS + 120);
    } else this._step(dir);
    // back once it is saved (see _saved) – or after a while if the thermostat never says so
    this._savedAt = 0;
    this._backTimer = window.setTimeout(() => this._goBack(), 7000);
  }

  /** stepper: when the thermostat confirmed the set point (a tick and "Saved" for a moment). */
  private _savedAt = 0;
  private _saved() {
    this._savedAt = Date.now();
    clearTimeout(this._backTimer);
    this._backTimer = window.setTimeout(() => this._goBack(), this._holdMs());
    window.setTimeout(() => this.requestUpdate(), this._holdMs());
  }

  /** The set point slides out, the room's temperature comes back. */
  private _goBack() {
    if (this._spMode !== "set") return;
    this._spMode = "now";
    this._swap(this._shownSp ?? "", this._nowText(), false);
    this.requestUpdate();
  }

  private _nowText() {
    const c = this._config;
    const hass = this._hass!;
    const a = hass.states[c.entity]?.attributes ?? {};
    const tempSt = c.temperature_entity ? hass.states[c.temperature_entity] : undefined;
    const now = c.temperature_entity ? this._home(c.temperature_entity, parseFloat(tempSt?.state ?? "")) : Number(a.current_temperature);
    return Number.isFinite(now) ? new Intl.NumberFormat(language(hass), { minimumFractionDigits: c.number_decimals === "fixed" ? 1 : 0, maximumFractionDigits: 1 }).format(now) : "–";
  }

  /** stepper: one row – the name and the switch, one number large (the room's temperature; the set point while ▲ / ▼ set it), ▲ / ▼ beside it. */
  private _stepper() {
    const c = this._config;
    const hass = this._hass!;
    const st = hass.states[c.entity];
    if (!st) return html`<div class="frame surface dialcard stepper"><span class="dname">${c.entity}?</span></div>`;
    const a = st.attributes;
    const lang = language(hass);
    const min = Number(a.min_temp ?? 7);
    const max = Number(a.max_temp ?? 35);
    const step = Number(a.target_temp_step ?? 0.5);
    const dec = step < 1 ? 1 : 0;
    const off = st.state === "off" || st.state === "unavailable";
    const target = this._pending ?? (a.temperature !== undefined && a.temperature !== null ? Number(a.temperature) : undefined);
    // the set point (▲ / ▼, in half degrees) always with its decimal (26,0 – not 26): each digit keeps
    // its place and rolls only when it changes; the room's temperature without ",0" (_nowText)
    const spText = target === undefined ? "–" : new Intl.NumberFormat(lang, { minimumFractionDigits: dec, maximumFractionDigits: dec }).format(target);
    const nowText = this._nowText();
    const setting = this._spMode === "set";
    const text = setting ? spText : nowText;
    const value = setting ? target : parseFloat(nowText.replace(",", "."));
    const action = a.hvac_action as string | undefined;
    const doing = GlassThermostat._doing(st, off);
    const showSaving = c.show_saving !== false;
    const saved = showSaving && setting && this._savedAt > 0 && Date.now() - this._savedAt < this._holdMs();
    const saving = showSaving && setting && !saved && (this._pending !== undefined || this._stepTimer !== undefined);
    const sub = saved ? tr("Saved") : setting ? tr("Target temperature") : (c.label ?? doing);
    const working = !off && (action === "heating" || action === "cooling");
    // the glow behind the number: the accent (the dashboard's, else the mode's colour)
    const glow = this._modeColor(st.state);
    const name = c.name ?? a.friendly_name ?? c.entity;
    const togM = act(liqPart(c.toggle_glass, c.toggle_color), c, "toggle");
    // the bar with ▲ / ▼: as the player's volume (a vertical blind's bars) – a faint track, the set
    // point's place in the range filled from the bottom in the accent; a material picked: that

    // every part its material: the bar (pill_glass, default flat as the volume) and ▲ / ▼
    // (buttons_glass, default frosted; a colour alone tints the frosted glass)
    const barM = c.pill_glass ? act(liqPart(c.pill_glass, c.pill_color), c, "pill") : undefined;
    const btnM = c.buttons_glass || (c.buttons_color && c.buttons_color !== "none") ? act(liqPart(c.buttons_glass ?? "frosted", c.buttons_color), c, "buttons") : undefined;
    // the entrance (_sweep 0…1): the bar fills from empty; the number counts up its last 5°, in whole
    // degrees as the dial's (from the lowest, 5° say, 20 would flicker past) – a decimal only at the end
    const sw = this._sweep;
    const full = off || target === undefined ? 0 : Math.min(1, Math.max(0, (target - min) / (max - min))) * 100;
    const pct = sw !== undefined ? Math.round(full * sw * 10) / 10 : Math.round(full);
    const atMax = target !== undefined && target >= max;
    const atMin = target !== undefined && target <= min;
    const arrow = (dir: 1 | -1) =>
      html`<button
        class="sbtn ${btnM?.cls ?? ""} ${this._hit === dir ? "hit" : ""}"
        style=${btnM?.style ?? ""}
        aria-label=${dir > 0 ? tr("Warmer") : tr("Colder")}
        title=${dir > 0 ? tr("Warmer") : tr("Colder")}
        ?disabled=${off || (dir > 0 ? atMax : atMin)}
        @click=${() => this._arrow(dir, nowText, spText)}
      >
        <ha-icon .icon=${dir > 0 ? (c.up_icon ?? "mdi:chevron-up") : (c.down_icon ?? "mdi:chevron-down")}></ha-icon>
      </button>`;
    const swapCls = this._swapToSet ? "to-set" : "to-now";
    // the unit as Home Assistant has it set (°C or °F), as the dial's
    const unit = this._unitText(String(hass.config?.unit_system?.temperature ?? "°C"));
    const deg = (cls: string) => (unit ? html`<span class=${cls}>${unit}</span>` : nothing);
    // the number in glass (WebGL; opt-in here): its digits roll in the glass, not as text
    const numGlass = webglAvailable && (c.number_glass === "liquid-gl" || c.number_glass === "dark-liquid-gl");
    // counting in: the number it ends on stands at once after the count – no digit rolling from what showed before
    if (sw !== undefined) ((this._shownSp = text), (this._fromSp = undefined));
    return html`<div
      class="frame surface dialcard stepper ${c.glow === false ? "noglow" : ""} ${c.show_toggle === false || this._noSwitch ? "no-toggle" : ""} ${off ? "off" : ""} ${setting ? "setting" : ""} ${working ? "working" : ""} ${this._numAt() ? "num-at" : ""}"
      style="--mode:${glow};--glow:${glow};${this._numAt()}"
    >
      ${this._under.canvas}
      <div class="dhead">
        <div class="dtxt">
          ${c.show_name === false ? nothing : html`<span class="dname">${name}</span>`}
          ${keyed(sub, html`<span class="dlabel ssub">${sub}${saving ? html`<i class="dots" aria-hidden="true"><b></b><b></b><b></b></i>` : nothing}</span>`)}
        </div>
        ${c.show_toggle === false || this._noSwitch ? nothing : glassSwitch({ on: !off, mat: togM, label: name, extra: "dtoggle", onClick: () => (this._haptic("light"), this._toggle()), onSettled: () => this._glass.refresh() })}
      </div>
      <i class="sglow" aria-hidden="true"></i>
      <div class="snum" aria-live="polite">
        ${numGlass
          ? html`<span class="sbig sglass" style=${this._numStyle(true)}
              ><span class="dnum liq" data-now=${setting ? "0" : "1"}
                >${sw !== undefined && value !== undefined && Number.isFinite(value) && !off ? GlassThermostat._count(Math.max(min, value - 5), value, sw, text, lang, 1, 0) : text}</span
              >${deg("deg wait")}</span
            >`
          : nothing}
        ${numGlass
          ? nothing
          : this._swapOld !== undefined
            ? keyed(`o${this._swapKey}`, html`<span class="sbig sout ${swapCls}" style=${this._numStyle()} aria-hidden="true">${this._swapOld}${deg("deg")}</span>`)
            : nothing}
        ${numGlass ? nothing : keyed(
          `n${this._swapKey}`,
          html`<span class="sbig ${this._swapOld !== undefined ? `sin ${swapCls}` : ""}" style=${this._numStyle()}
            >${
              sw !== undefined && value !== undefined && Number.isFinite(value) && !off
                ? html`<span class="scount">${GlassThermostat._count(Math.max(min, value - 5), value, sw, text, lang, 1, 0)}</span>`
                : (setting ? c.animate_set === "none" : c.animate_now === "none")
                  ? text
                  : this._roll(text, value)
            }${deg("deg")}</span
          >`,
        )}
      </div>
      <div class="svbar ${barM?.cls ?? ""} ${sw !== undefined ? "sweep" : ""}" style="${barM ? `${barM.style};` : ""}--pct:${pct};${cssColor(c.pill_fill_color) ? `--glow:${cssColor(c.pill_fill_color)};` : ""}">
        <i class="svfill" aria-hidden="true"></i>
        ${arrow(1)}${arrow(-1)}
      </div>
    </div>`;
  }

  /** room: a room's climate at a glance – the name and what its thermostat does, the switch; the room's
   *  temperature large with the humidity beside it; the day's graph; a line; the target with − / + and
   *  how far the room is from it; a link to the device's settings. */
  /** device_kind: the machine's sidebar – its kind's rows, each filled from the device (the appliance tile's same) */
  override ownSidebar() {
    const c = this._config;
    const hass = this._hass;
    if (!c?.device_kind || !hass) return undefined;
    const cfg = deviceSidebar(hass, c.device_kind, c.device_entity ?? c.entity) as unknown as Record<string, unknown>;
    const el = document.createElement("glass-device-panel") as HTMLElement & { hass?: HomeAssistant; setConfig(c: BaseCardConfig): void };
    el.setAttribute("glass-inherited", "");
    el.setAttribute("glass", "none");
    el.style.setProperty("--g-text", "inherit");
    el.style.setProperty("--g-text-2", "inherit");
    el.setConfig(cfg as BaseCardConfig);
    el.hass = hass;
    return { title: c.device_name ?? deviceKindName(c.device_kind), el };
  }

  private _room() {
    const c = this._config;
    const hass = this._hass!;
    const st = hass.states[c.entity];
    if (!st) return html`<div class="frame surface dialcard room"><span class="dname">${c.entity}?</span></div>`;
    const a = st.attributes;
    const lang = language(hass);
    const off = st.state === "off" || st.state === "unavailable";
    const step = Number(a.target_temp_step ?? 0.5);
    const dec = step < 1 ? 1 : 0;
    // the target as it is: 21°, 21,5° (no ",0")
    const fmt = (v: number, d = dec, min = 0) => new Intl.NumberFormat(lang, { minimumFractionDigits: min, maximumFractionDigits: d }).format(v);
    const target = this._pending ?? (a.temperature !== undefined && a.temperature !== null ? Number(a.temperature) : undefined);
    const graph = this._graph();
    // a finger on the graph: the room's temperature then, in place of now's (back to now once let be)
    const past = this._hoverInfo;
    const realText = this._nowText();
    const nowText = past ? fmt(past.v, 1, 1) : realText;
    // (how far from the target: always now's)
    const now = parseFloat(realText.replace(",", "."));
    const name = c.name ?? a.friendly_name ?? c.entity;
    const doing = GlassThermostat._doing(st, off);
    const sub = [c.device_name, doing].filter(Boolean).join(" · ");
    const glow = this._modeColor(st.state);
    const togM = act(liqPart(c.toggle_glass, c.toggle_color), c, "toggle");
    const unit = this._unitText(String(hass.config?.unit_system?.temperature ?? "°C"));
    // the humidity: its sensor, else the climate's own
    const humSt = c.humidity_entity ? hass.states[c.humidity_entity] : undefined;
    const hum = c.show_humidity === false ? NaN : c.humidity_entity ? parseFloat(humSt?.state ?? "") : Number(a.current_humidity);
    // how far the room is from the target: within half a step it's there
    const diff = Number.isFinite(now) && target !== undefined && !off ? now - target : undefined;
    const gap =
      diff === undefined
        ? off
          ? tr("Off")
          : ""
        : Math.abs(diff) < step / 2
          ? tr("At the target")
          : tr(diff > 0 ? "{n} above target" : "{n} below target", { n: `${fmt(Math.abs(diff), 1)}°` });
    const btnM = c.buttons_glass || (c.buttons_color && c.buttons_color !== "none") ? act(liqPart(c.buttons_glass ?? "frosted", c.buttons_color), c, "buttons") : undefined;
    const div = c.divider ?? "line";
    const divM = div === "glass" ? act(liqPart(c.divider_glass ?? "frosted", c.divider_color), c, "divider") : undefined;
    const thick = c.divider_thickness ?? (div === "glass" ? 4 : 1);
    const divColor = div !== "glass" ? cssColor(c.divider_color) : undefined;
    const link = c.link_action ?? (c.device_kind ? ("sidebar" as const) : undefined);
    const linkName = c.link_name ?? (c.device_kind && !c.link_action ? tr(c.device_kind === "heat_pump" ? "Heat pump" : "Air conditioner") : undefined);
    const working = !off && (a.hvac_action === "heating" || a.hvac_action === "cooling");
    return html`<div class="frame surface dialcard room ${off ? "off" : ""} ${working ? "working" : ""}" style="--mode:${glow};--glow:${glow}">
      ${this._under.canvas}
      <div class="dhead">
        <div class="dtxt">
          ${c.show_name === false ? nothing : html`<span class="dname">${name}</span>`}
          ${past ? html`<span class="dlabel rwhen">${this._when(past.t, lang)}</span>` : sub ? html`<span class="dlabel">${sub}</span>` : nothing}
        </div>
        ${c.show_toggle === false ? nothing : glassSwitch({ on: !off, mat: togM, label: name, extra: "dtoggle", onClick: () => (this._haptic("light"), this._toggle()), onSettled: () => this._glass.refresh() })}
      </div>
      <div class="rnow">
        <span class="rbig" style=${this._numStyle()} aria-live="polite"
          >${c.animate_now === "none" ? nowText : this._roll(nowText, past ? past.v : Number.isFinite(now) ? now : undefined)}${unit ? html`<span class="deg">${unit}</span>` : nothing}</span
        >
        ${Number.isFinite(hum)
          ? html`<span class="rhum"><span class="rk">${tr("Humidity")}</span><span class="rv">${fmt(hum, 0)} %</span></span>`
          : nothing}
      </div>
      ${graph}
      ${div === "none"
        ? nothing
        : html`<i
            class="rdiv rdiv-${div} ${divM?.cls ?? ""}"
            style="--rdiv:${thick}px;${divM?.style ?? ""}${divColor ? `--rdiv-color:${divColor};` : ""}"
            aria-hidden="true"
          ></i>`}
      <div class="rfoot">
        <div class="rtxt">${gap ? html`<span class="rgap">${gap}</span>` : nothing}</div>
        <div class="set rset ${off ? "off" : ""} ${btnM?.cls ?? ""}" style=${btnM?.style ?? ""}>
          <button class=${this._hit === -1 ? "hit" : ""} aria-label=${tr("Colder")} ?disabled=${off} @click=${() => this._step(-1)}><ha-icon icon="mdi:minus"></ha-icon></button>
          ${keyed(this._pending, html`<span class="sp ${this._pending !== undefined ? "pending" : ""}">${target === undefined ? "–" : `${fmt(target)}°`}</span>`)}
          <button class="plus ${this._hit === 1 ? "hit" : ""}" aria-label=${tr("Warmer")} ?disabled=${off} @click=${() => this._step(1)}><ha-icon icon="mdi:plus"></ha-icon></button>
        </div>
      </div>
      ${link && linkName
        ? html`<button
            class="rlink"
            @click=${(e: Event) => {
              e.stopPropagation();
              this._haptic("selection");
              if (link === "sidebar") this.openSidebar();
              else runAction(this, hass, { entity: c.entity, tap_action: link }, "tap");
            }}
          >
            ${linkName}<ha-icon icon="mdi:arrow-right"></ha-icon>
          </button>`
        : nothing}
    </div>`;
  }

  /** How a reading stands, by its kind (CO₂, humidity, VOC, PM2.5) – the words under the name. */
  static _level(dc: string | undefined, unit: string | undefined, v: number): string | undefined {
    const by = (lim: number[], words: string[]) => words[lim.findIndex((l) => v < l)] ?? words[words.length - 1];
    if (dc === "carbon_dioxide") return tr(by([800, 1200, 2000], ["Good", "Elevated", "High", "Very high"]));
    if (dc === "humidity") return tr(by([30, 61, 71], ["Too dry", "Comfortable", "Humid", "Too humid"]));
    if (dc === "volatile_organic_compounds_parts" || (dc === "volatile_organic_compounds" && unit === "ppb")) return tr(by([220, 660, 2200], ["Good", "Elevated", "High", "Very high"]));
    if (dc === "pm25") return tr(by([12.1, 35.5, 55.5], ["Good", "Elevated", "High", "Very high"]));
    return undefined;
  }

  /**
   * room, a sensor (CO₂, humidity, the outside temperature): the room card without its set point –
   * the name, how the reading stands, the reading large, its day as a graph in the accent colour,
   * the day's highest / lowest under it.
   */
  private _roomSensor() {
    const c = this._config;
    const hass = this._hass!;
    const st = hass.states[c.entity];
    if (!st) return html`<div class="frame surface dialcard room"><span class="dname">${c.entity}?</span></div>`;
    const a = st.attributes;
    const lang = language(hass);
    const v = parseFloat(st.state);
    const ok = Number.isFinite(v);
    const unitRaw = String(a.unit_of_measurement ?? "");
    const prec = c.precision ?? (ok && Math.abs(v) >= 100 ? 0 : 1);
    const fmt = (x: number) => new Intl.NumberFormat(lang, { minimumFractionDigits: 0, maximumFractionDigits: prec }).format(x);
    const graph = this._graph();
    const past = this._hoverInfo;
    const nowText = past ? fmt(past.v) : ok ? fmt(v) : "–";
    const name = c.name ?? a.friendly_name ?? c.entity;
    const sub = [c.device_name, ok ? GlassThermostat._level(a.device_class as string | undefined, unitRaw, v) : tr("Unavailable")].filter(Boolean).join(" · ");
    const deg = /^°/.test(unitRaw);
    const unit = deg ? this._unitText(unitRaw) : unitRaw;
    const glow = withAccent(undefined, "#2e9bd6");
    // highest / lowest over the graph's hours, from the recorded values
    const pts = this._series[c.entity] ?? [];
    const from = Date.now() - (c.hours ?? 24) * 3600 * 1000;
    const vals = pts.filter((p, i) => p.t >= from || pts[i + 1]?.t > from).map((p) => p.v);
    const hilo = c.min_max !== false && vals.length ? { hi: Math.max(...vals), lo: Math.min(...vals) } : undefined;
    return html`<div class="frame surface dialcard room sensor" style="--mode:${glow};--glow:${glow}">
      <div class="dhead">
        <div class="dtxt">
          ${c.show_name === false ? nothing : html`<span class="dname">${name}</span>`}
          ${past ? html`<span class="dlabel rwhen">${this._when(past.t, lang)}</span>` : sub ? html`<span class="dlabel">${sub}</span>` : nothing}
        </div>
      </div>
      <div class="rnow">
        <span class="rbig" style=${this._numStyle()} aria-live="polite"
          >${c.animate_now === "none" ? nowText : this._roll(nowText, past ? past.v : ok ? v : undefined)}${unit
            ? deg
              ? html`<span class="deg">${unit}</span>`
              : html`<span class="runit">${unit}</span>`
            : nothing}</span
        >
      </div>
      ${graph}
      ${hilo
        ? html`<div class="rfoot rmm">
            <span><ha-icon icon="mdi:arrow-up"></ha-icon>${fmt(hilo.hi)}</span><span><ha-icon icon="mdi:arrow-down"></ha-icon>${fmt(hilo.lo)}</span>
          </div>`
        : nothing}
    </div>`;
  }

  private _dial() {
    const c = this._config;
    const hass = this._hass!;
    const st = hass.states[c.entity];
    if (!st) return html`<div class="frame surface dialcard ring"><span class="dname">${c.entity}?</span></div>`;
    const a = st.attributes;
    const lang = language(hass);
    const min = Number(a.min_temp ?? 7);
    const max = Number(a.max_temp ?? 35);
    const off = st.state === "off" || st.state === "unavailable";
    const step = Number(a.target_temp_step ?? 0.5);
    // turning: the step under the knob
    const spun = this._spinV !== undefined ? Math.min(max, Math.max(min, Math.round(this._spinV / step) * step)) : undefined;
    const target = spun ?? this._dialDrag ?? this._pending ?? (a.temperature !== undefined && a.temperature !== null ? Number(a.temperature) : undefined);
    const shown = target === undefined ? undefined : this._sweep !== undefined ? min + (target - min) * this._sweep : target;
    const tempSt = c.temperature_entity ? hass.states[c.temperature_entity] : undefined;
    const now = c.temperature_entity ? this._home(c.temperature_entity, parseFloat(tempSt?.state ?? "")) : Number(a.current_temperature);
    const dec = step < 1 ? 1 : 0;
    const fmt = (v: number, d = dec) => new Intl.NumberFormat(lang, { minimumFractionDigits: d, maximumFractionDigits: d }).format(v);
    // the set point large: whole degrees without ".0" (21), a half as 21.5
    const fixed = c.number_decimals === "fixed" ? Math.max(dec, 1) : undefined;
    const big = (v: number) => new Intl.NumberFormat(lang, { minimumFractionDigits: fixed ?? 0, maximumFractionDigits: fixed ?? dec }).format(v);
    const unit = String(hass.config?.unit_system?.temperature ?? "°C");
    const has = (a.hvac_modes ?? []) as string[];
    const modes = (c.modes?.length ? c.modes.filter((m) => has.includes(m)) : has).filter((m) => m !== "off" && MODE[m]);
    const name = c.name ?? a.friendly_name ?? c.entity;
    const togM = act(liqPart(c.toggle_glass, c.toggle_color), c, "toggle");
    const lensM = act(liqPart(c.handle_glass, c.handle_color), c, "handle");
    // the number: glass (WebGL) or plain text – a CSS material has nothing to show on letters
    // only with WebGL: it draws the digits – without it (older tablets) the number is plain text
    const numGlass = webglAvailable && (!c.number_glass || c.number_glass === "liquid-gl" || c.number_glass === "dark-liquid-gl");
    const modeM = act(liqPart(c.modes_glass, c.modes_color), c, "modes");
    // the big number: the room's temperature – the set point while it is being set (turned, dragged,
    // scrolled, sent) and a moment after, as the stepper's
    const active = this._spinV !== undefined || this._dialDrag !== undefined || this._pending !== undefined;
    if (active) this._dialSetUntil = Date.now() + this._holdMs();
    const setting = active || Date.now() < this._dialSetUntil || !Number.isFinite(now);
    if (!active && setting && Number.isFinite(now)) {
      clearTimeout(this._dialSetTimer);
      this._dialSetTimer = window.setTimeout(() => this.requestUpdate(), this._dialSetUntil - Date.now() + 20);
    }
    const doing = GlassThermostat._doing(st, off);
    // as the stepper's: Target temperature (three dots while it's on its way), Saved once the thermostat took it, then back
    const showSaving = c.show_saving !== false;
    const saved = showSaving && setting && !active && this._savedAt > 0 && Date.now() - this._savedAt < this._holdMs();
    const saving = showSaving && active && (this._pending !== undefined || this._sendTimer !== undefined);
    const label = c.label ?? (saved ? tr("Saved") : setting ? tr("Target temperature") : doing);

    // the ring, laid out in the card's pixels (measured: the first frame draws without it)
    const w = this._dw;
    const h = this._dh;
    const geo = w && h ? this._geo() : undefined;
    const flat = c.layout === "ruler";
    // ruler: no room for the pill beside the number (a small card) – it keeps its icon only
    const short = flat && (w < 220 || (h < 320 && w < 380));
    // never the same word twice: what it does is left out under the name where the pill already says it
    const pill = c.show_modes !== false && modes.length > 1;
    const twice = pill && !short && label === (MODE[st.state] ? tr(MODE[st.state].label) : tr("Off"));
    let ring: unknown = nothing;
    let knob: unknown = nothing;
    if (geo) {
      // the value under the knob, as the scale stands now (between steps while it turns)
      const under = this._spinV ?? shown ?? (flat && Number.isFinite(now) ? Math.min(max, Math.max(min, now)) : (min + max) / 2);
      // each tick at its own angle (from the lowest); the scale turns as a whole (one rotation)
      const ref = min;
      const rot = -(under - ref) * geo.per;
      const set = shown === undefined ? undefined : Math.round(shown / step) * step;
      const lo = Number.isFinite(now) && set !== undefined ? Math.min(now, set) : Infinity;
      const hi = Number.isFinite(now) && set !== undefined ? Math.max(now, set) : -Infinity;
      const nowTick = Number.isFinite(now) ? Math.round(now / 0.5) * 0.5 : undefined;
      // a wheel without end: past the lowest and the highest the ticks go on, faint
      const each = 0.5;
      const extra = Math.ceil((geo.a1 - geo.a0) / geo.per);
      const ticks: { a: number; len: number; wide: number; ink: string; o: number }[] = [];
      for (let v = Math.floor((min - extra) / each) * each; v <= max + extra + 1e-9; v += each) {
        const tv = Math.round(v * 10) / 10;
        // the whole ring drawn (moved by dial_x / dial_y): once round it, no tick over another
        if (!flat && geo.a1 - geo.a0 >= 360 && Math.abs(tv - under) * geo.per > 180) continue;
        const inside = tv >= min - 1e-6 && tv <= max + 1e-6;
        // whole degrees a little longer than the halves between them – nothing else to learn
        const whole = Math.abs(tv - Math.round(tv)) < 1e-9;
        const isNow = inside && nowTick !== undefined && Math.abs(tv - nowTick) < 1e-6;
        const lit = inside && !off && tv >= lo - 1e-6 && tv <= hi + 1e-6;
        // the set point: the longest – under the knob, its glass makes it big. Its ink is the range's
        // (accent), unless it is where the room is now: then the room's own (dark) line, made big
        // (a ruler's slider always holds a line of the card's colour)
        const isSet = inside && set !== undefined && Math.abs(tv - set) < 1e-6;
        const len = geo.band * (isSet ? 0.36 : isNow ? 0.3 : whole ? 0.2 : 0.12);
        const wide = isSet || isNow ? 3.5 : 2;
        ticks.push({ a: geo.ak + (tv - ref) * geo.per, len, wide, ink: isNow && !(flat && isSet) ? "--dnow" : isSet ? "--dset" : lit ? "--dlit" : "--dtick", o: inside ? 1 : 0.35 });
      }
      this._dialPaint = { geo, ticks, ref, rot, key: `${w}x${h}|${geo.cx},${geo.cy}|${set}|${now}|${off}` };
      const arcPath = (r: number, from: number, to: number) => {
        const [x0, y0] = dialAt(geo, from, r);
        if (flat) return `M ${x0} ${y0} H ${to}`;
        // all the way round: two halves (an arc can't end where it starts)
        if (to - from >= 360) {
          const [xm, ym] = dialAt(geo, from + 180, r);
          return `M ${x0} ${y0} A ${r} ${r} 0 0 1 ${xm} ${ym} A ${r} ${r} 0 0 1 ${x0} ${y0} Z`;
        }
        const [x1, y1] = dialAt(geo, to, r);
        return `M ${x0} ${y0} A ${r} ${r} 0 0 1 ${x1} ${y1}`;
      };
      const far0 = geo.a0 - 20;
      const far1 = geo.a1 + 20;
      // ruler: every other degree's number under the band, moving along with it
      const numbers: number[] = [];
      if (flat && rulerLabels(h)) for (let v = Math.ceil(min / 2) * 2; v <= max; v += 2) numbers.push(v);
      const tickGroup = svg`<g class="ticks" transform=${turned(geo, rot)}>
          ${ticks.map((t) => {
            const [x0, y0] = dialAt(geo, t.a, geo.R - t.len);
            const [x1, y1] = dialAt(geo, t.a, geo.R + t.len);
            return svg`<line class="tk" x1=${x0} y1=${y0} x2=${x1} y2=${y1} style="stroke:var(${t.ink});stroke-width:${t.wide}px;opacity:${t.o}" />`;
          })}
        </g>`;
      const box = { x: geo.a0, y: geo.cy - geo.band / 2, w: Math.max(0, geo.a1 - geo.a0) };
      const hit = svg`<path
          class="hit"
          d=${arcPath(geo.R, flat ? geo.a0 : geo.a0 - 6, flat ? geo.a1 : geo.a1 + 6)}
          style="stroke-width:${flat ? geo.band + 24 : geo.band * 2.6}px"
          @pointerdown=${this._dialMove}
          @pointermove=${this._dialMove}
          @pointerup=${this._dialMove}
          @pointercancel=${this._dialMove}
          @touchmove=${this._dialTouch}
        />`;
      ring = flat
        ? svg`
        <defs>
          <!-- the ruler runs out softly at both ends -->
          <linearGradient id="rulerFade" gradientUnits="userSpaceOnUse" x1=${box.x} y1="0" x2=${box.x + box.w} y2="0">
            <stop offset="0" stop-color="#fff" stop-opacity="0" />
            <stop offset="0.22" stop-color="#fff" />
            <stop offset="0.78" stop-color="#fff" />
            <stop offset="1" stop-color="#fff" stop-opacity="0" />
          </linearGradient>
          <mask id="rulerMask" maskUnits="userSpaceOnUse" x=${box.x} y="0" width=${box.w} height=${h}>
            <rect x=${box.x} y="0" width=${box.w} height=${h} fill="url(#rulerFade)" />
          </mask>
          <linearGradient id="rimRuler" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="var(--drim)" />
            <stop offset="0.6" stop-color="var(--drim-lo)" />
            <stop offset="1" stop-color="var(--drim-hi)" />
          </linearGradient>
        </defs>
        <rect class="rband" x=${box.x} y=${box.y} width=${box.w} height=${geo.band} rx=${geo.band / 2} />
        <rect class="rim" x=${box.x} y=${box.y} width=${box.w} height=${geo.band} rx=${geo.band / 2} style="stroke:url(#rimRuler)" />
        <g mask="url(#rulerMask)">
          ${tickGroup}
          <g class="ticks" transform=${turned(geo, rot)}>
            ${numbers.map((v) => svg`<text class="rnum" x=${geo.ak + (v - ref) * geo.per} y=${box.y + geo.band + 17}>${v}</text>`)}
          </g>
        </g>
        ${hit}`
        : svg`
        <path class="band" d=${arcPath(geo.R, far0, far1)} style="stroke-width:${geo.band}px" />
        <defs>
          <!-- the band's edges catch the light: bright where they face it, fading as they turn away -->
          <linearGradient id="rimOut" gradientUnits="userSpaceOnUse" x1=${geo.cx - geo.R * 0.6} y1=${geo.cy - geo.R * 0.9} x2=${geo.cx + geo.R * 0.2} y2=${geo.cy + geo.R * 0.1}>
            <stop offset="0" stop-color="var(--drim-hi)" />
            <stop offset="0.55" stop-color="var(--drim)" />
            <stop offset="1" stop-color="var(--drim-lo)" />
          </linearGradient>
          <linearGradient id="rimIn" gradientUnits="userSpaceOnUse" x1=${geo.cx + geo.R * 0.5} y1=${geo.cy - geo.R * 0.9} x2=${geo.cx - geo.R * 0.6} y2=${geo.cy + geo.R * 0.3}>
            <stop offset="0" stop-color="var(--drim-hi)" />
            <stop offset="0.6" stop-color="var(--drim)" />
            <stop offset="1" stop-color="var(--drim-lo)" />
          </linearGradient>
        </defs>
        <path class="rim" d=${arcPath(geo.R - geo.band / 2, far0, far1)} style="stroke:url(#rimIn)" />
        <path class="rim" d=${arcPath(geo.R + geo.band / 2, far0, far1)} style="stroke:url(#rimOut)" />
        ${tickGroup}
        ${hit}`;
      if (shown !== undefined) {
        const [kx, ky] = dialAt(geo, geo.ak);
        const held = this._spinV !== undefined;
        // ruler: an upright slider, a little taller than the band
        const size = Math.round(geo.band * (flat ? (held ? 1 : 0.86) : held ? 0.9 : 0.78));
        const tall = flat ? Math.round(geo.band + (held ? 14 : 8)) : size;
        // no WebGL (older tablets): the knob still magnifies – the band and its ticks drawn again in it,
        // larger round its middle (as the glass would), turning with the scale
        const zoom = Number(c.handle_zoom) > 0 ? Math.min(2.5, Math.max(1, Number(c.handle_zoom))) : 1.55;
        const mag =
          !webglAvailable && /\bliq\b/.test(lensM.cls ?? "")
            ? html`<svg class="mag" width=${w} height=${h} style="left:${size / 2 - kx}px;top:${tall / 2 - ky}px">
                <g transform="translate(${kx} ${ky}) scale(${zoom}) translate(${-kx} ${-ky})">
                  <path class="band" d=${arcPath(geo.R, far0, far1)} style="stroke-width:${geo.band}px" />
                  ${tickGroup}
                </g>
              </svg>`
            : nothing;
        knob = html`<i
          class="lens ${lensM.cls} ${this._spinV !== undefined ? "grab" : ""} ${off ? "dim" : ""}"
          style="left:${kx}px;top:${ky}px;width:${size}px;height:${tall}px;margin:${-tall / 2}px 0 0 ${-size / 2}px;--deg:${flat ? 0 : geo.ak - 270}deg;${lensM.style ?? ""};${Number(c.handle_zoom) > 0 ? `--glass-liquid-lens:${Math.min(2.5, Math.max(1, Number(c.handle_zoom)))};` : ""}"
          aria-hidden="true"
          >${mag}<b></b
        ></i>`;
      }
    } else this._dialPaint = undefined;

    const cur = MODE[st.state];
    // the card's colour (the mode's, or the dashboard's accent) and the dial's own colours, if set
    const dialInks = (
      [
        ["--dband", c.dial_band_color],
        ["--dband-solid", c.dial_band_color],
        ["--dtick", c.dial_tick_color],
        ["--dlit", c.dial_way_color],
        ["--dnow", c.dial_now_color],
      ] as [string, string | undefined][]
    )
      .map(([k, v]) => (cssColor(v) ? `${k}:${cssColor(v)};` : ""))
      .join("");
    return html`<div
      class="frame surface dialcard ring ${this._themed() ? "themed" : ""} ${flat ? "ruler" : ""} ${short ? "short" : ""} ${off ? "off" : ""} ${setting && Number.isFinite(now) ? "setting" : ""} ${c.glow === false ? "noglow" : ""} ${c.dial_rims === false ? "norim" : ""} ${this._numAt() ? "num-at" : ""}"
      style="--mode:${this._modeColor(st.state)};${this._numAt()}${dialInks}${flat && geo ? `--ruler-top:${Math.round(h - geo.cy + geo.band / 2)}px;--ruler-pad:${this._dpad}px;` : ""}${this._dnumFb ? `--gt-dnum-fb:${this._dnumFb}px;` : ""}"
      @wheel=${this._dialWheel}
    >
      <i class="dtint" aria-hidden="true"></i>
      ${this._under.canvas}
      <svg
        class="dial ${this._spinV !== undefined ? "dragging" : ""}"
        viewBox="0 0 ${w || 1} ${h || 1}"
        tabindex="0"
        role="slider"
        aria-label=${name}
        aria-valuemin=${min}
        aria-valuemax=${max}
        aria-valuenow=${target ?? ""}
        @keydown=${this._dialKey}
      >
        ${ring}
      </svg>
      ${knob}
      <div class="dhead">
        <div class="dtxt">${c.show_name === false ? nothing : html`<span class="dname">${name}</span>`} ${label
            ? keyed(label, html`<span class="dlabel ssub ${twice ? "twice" : ""}">${label}${saving ? html`<i class="dots" aria-hidden="true"><b></b><b></b><b></b></i>` : nothing}</span>`)
            : nothing}</div>
        ${c.show_toggle === false || this._noSwitch ? nothing : glassSwitch({ on: !off, mat: togM, label: name, extra: "dtoggle", onClick: () => (this._haptic("light"), this._toggle()), onSettled: () => this._glass.refresh() })}
      </div>
      <div class="dval">
        <span class="dbig" style=${this._numStyle(numGlass)}
          ><span class="dnum ${numGlass ? "liq" : ""}" data-now=${setting ? "0" : "1"}
            >${
              !setting
                ? this._sweep !== undefined
                  ? GlassThermostat._count(Math.max(min, now - 5), now, this._sweep, big(now), lang, 1, 0)
                  : big(now)
                : shown === undefined
                  ? "–"
                  : this._sweep !== undefined
                    ? GlassThermostat._count(min, target!, this._sweep, big(target!), lang, 1, 0)
                    : big(shown)
            }</span
          >${this._unitText(unit) ? html`<sup class=${numGlass ? "wait" : ""}>${this._unitText(unit)}</sup>` : nothing}</span
        >
        ${setting
          ? Number.isFinite(now)
            ? html`<span class="dnow">${tr("Now")} ${fmt(now, 1)}°</span>`
            : nothing
          : target !== undefined
            ? html`<span class="dnow">${tr("Set to")} ${big(target)}°</span>`
            : nothing}
      </div>
      ${pill
        ? html`<div class="dfoot">
            ${this._modesOpen
              ? html`<div class="dmenu" role="listbox">
                  ${modes.map(
                    (m) =>
                      html`<button
                        role="option"
                        aria-selected=${st.state === m ? "true" : "false"}
                        class="dopt ${st.state === m ? "cur" : ""}"
                        @click=${() => (this._haptic("selection"), (this._modesOpen = false), document.removeEventListener("pointerdown", this._closeModes, true), hass.callService("climate", "set_hvac_mode", { entity_id: c.entity, hvac_mode: m }), this.requestUpdate())}
                      >
                        <ha-icon .icon=${MODE[m].icon}></ha-icon><span>${tr(MODE[m].label)}</span>${st.state === m ? html`<ha-icon class="chk" icon="mdi:check"></ha-icon>` : nothing}
                      </button>`,
                  )}
                </div>`
              : nothing}
            <button class="dmode ${modeM.cls}" style=${modeM.style ?? ""} aria-label=${cur ? tr(cur.label) : tr("Off")} aria-haspopup="listbox" aria-expanded=${this._modesOpen ? "true" : "false"} @click=${() => (this._haptic("selection"), this._toggleModes())}>
              <ha-icon .icon=${cur?.icon ?? "mdi:power"}></ha-icon><span>${cur ? tr(cur.label) : tr("Off")}</span><ha-icon class="chev" icon=${this._modesOpen ? "mdi:chevron-down" : "mdi:chevron-up"}></ha-icon>
            </button>
          </div>`
        : nothing}
    </div>`;
  }

  protected override render() {
    const c = this._config;
    const hass = this._hass;
    if (!c || !hass) return nothing;
    if (this._turns && this._isClimate) return this._dial();
    if (c.layout === "stepper" && this._isClimate) return this._stepper();
    if (c.layout === "room") return this._isClimate ? this._room() : this._roomSensor();
    const st = hass.states[c.entity];
    const lang = language(hass);
    const fmt = new Intl.NumberFormat(lang, { minimumFractionDigits: c.precision ?? 1, maximumFractionDigits: c.precision ?? 1 });
    const climate = this._isClimate;
    const tempSt = c.temperature_entity ? hass.states[c.temperature_entity] : undefined;
    // a configured room sensor is the only source: missing / unavailable → no value at all
    const value = c.temperature_entity ? this._home(c.temperature_entity, parseFloat(tempSt?.state ?? "")) : climate ? Number(st?.attributes.current_temperature) : parseFloat(st?.state ?? "");
    const homeUnit = hass.config?.unit_system?.temperature ?? "°C";
    const ownUnit = (tempSt ?? (!climate ? st : undefined))?.attributes.unit_of_measurement;
    // a thermostat's room sensor is shown in Home Assistant's unit (_home), as its set point
    const unit = climate && (ownUnit === "°C" || ownUnit === "°F") ? homeUnit : (ownUnit ?? homeUnit);
    // climate: lit while on, glowing while it heats; others: lit and glowing by `active`
    const heating = c.active !== undefined ? evalCondition(c.active, hass, c.entity) : climate && st?.attributes.hvac_action === "heating";
    const active = climate && c.active === undefined ? !!st && !["off", "unavailable", "unknown"].includes(st.state) : heating;
    const color = c.active_color ?? "orange";
    const fill = active ? tint(color) : undefined;
    const accent = active ? cssColor(color) : undefined;
    // the tile itself does nothing unless actions are configured; the icon and − / + are the controls
    const target = withDefaults(
      { entity: c.entity, tap_action: c.tap_action, hold_action: c.hold_action, double_tap_action: c.double_tap_action },
      { tap_action: { action: "none" }, hold_action: { action: "none" } },
    );
    const clickable = [target.tap_action, target.hold_action, target.double_tap_action].some((a) => a && a.action !== "none");
    const h = pressHandlers(
      () => target,
      (kind: ActionKind) => runAction(this, hass, target, kind),
    );
    // the controls' presses are their own
    const own = (fn: (ev: any) => void) => (ev: Event) => {
      if (!ev.composedPath().some((n) => ["set", "toggle"].some((k) => (n as Element).classList?.contains(k)))) fn(ev);
    };
    const target_t = st?.attributes.temperature;
    const setPoint = this._pending ?? target_t;
    const graph = this._graph();
    // highest / lowest over the graph's hours, from the recorded values (not the smoothed line)
    let hilo: { hi: number; lo: number } | undefined;
    const line = this._lineEntity;
    if (c.min_max && line && this._series[line]?.length) {
      const span = typeof c.min_max === "number" ? Math.min(c.min_max, c.hours ?? 24) : (c.hours ?? 24);
      const from = Date.now() - span * 3600 * 1000;
      const pts = this._series[line];
      const vals = pts.filter((p, i) => p.t >= from || pts[i + 1]?.t > from).map((p) => p.v);
      if (vals.length) hilo = { hi: Math.max(...vals), lo: Math.min(...vals) };
    }
    const hover = this._hoverInfo;
    const time = hover ? new Intl.DateTimeFormat(lang, { hour: "numeric", minute: "2-digit" }).format(new Date(hover.t)) : "";
    const off = st?.state === "off";
    const stop = (e: Event) => e.stopPropagation();
    // own materials: the bar (pill), the icon's button, the − / + field (a colour alone keeps the default glass)
    const has = (v?: string) => !!v && v !== "none";
    const pillMat = c.pill_glass ?? (has(c.pill_color) ? "frosted" : undefined);
    const btnMat = c.buttons_glass ?? (has(c.buttons_color) ? "dark" : undefined);
    const ownBg = !!c.icon_background;
    const lit = !!fill && !ownBg;
    // the symbol's colours: icons.icon / icon_on (core/card-parts)
    const onColor = c.icons?.icon_on?.color;
    const offColor = c.icons?.icon?.color;
    const sym = fill ? (has(onColor) ? cssColor(onColor) : ownBg ? accent : undefined) : has(offColor) ? cssColor(offColor) : undefined;
    const bg = c.icon_background === "none" ? "transparent" : ownBg ? tint(c.icon_background) : undefined;
    // off and on each with its own material (icon_glass / icon_on_glass); unset → the control glass
    const iconMat = active ? c.icon_on_glass : c.icon_glass;
    const iconCls = iconMat ? `mat mat-${iconMat} ${lit ? "on" : ""}` : `control ${lit ? "active" : ""} ${ownBg ? "own-bg" : ""} ${sym ? "own-fg" : ""}`;
    const iconStyle = iconMat
      ? `${ownBg ? (bg === "transparent" ? "" : `${matTint(c.icon_background)};`) : lit ? `${matTint(color, 70)};` : ""}${sym ? `color:${sym};` : ""}`
      : `${ownBg ? `--bg:${bg};${bg === "transparent" ? "" : `--sheen:${SHEEN};`}` : lit ? `--bg:${fill};--accent:${accent};` : ""}${sym ? `--fg:${sym};` : ""}`;
    const name = c.show_name === false ? undefined : (c.name ?? (st ? undefined : `${c.entity}?`));
    return html`<div
      class="frame surface ${active ? "on" : ""} ${clickable ? "clickable" : ""} ${c.controls === "top" ? "top" : "bottom"} ${c.compact ? "compact" : ""}"
      @pointerdown=${own(h.down)}
      @pointermove=${own(h.move)}
      @pointerup=${own(h.up)}
      @pointercancel=${h.cancel}
      @contextmenu=${h.context}
    >
      ${
        name || (c.inline_value && !climate)
          ? html`<div class="title">
              <span class="name">${name ?? ""}</span>
              ${
                c.inline_value && !climate
                  ? hover
                    ? html`<span class="ival">${fmt.format(hover.v)}<small>${unit} · ${time}</small></span>`
                    : Number.isFinite(value)
                      ? html`<span class="ival">${fmt.format(value)}<small>${unit}</small></span>`
                      : nothing
                  : nothing
              }
            </div>`
          : nothing
      }
      ${
        c.inline_value && !climate
          ? nothing
          : html`<div class=${pillMat ? `head mat mat-${pillMat}` : "head lbar control"} style=${pillMat ? matTint(c.pill_color) : ""}>
              <div
                class="btn ${iconCls} ${heating && (lit || iconMat) ? "glow" : ""} ${climate && st ? "toggle" : ""}"
                role=${climate && st ? "button" : nothing}
                aria-pressed=${climate && st ? (active ? "true" : "false") : nothing}
                style="${iconStyle}--glow:${cssColor(color)}"
                @pointerdown=${climate ? stop : nothing}
                @pointerup=${climate ? stop : nothing}
                @click=${climate ? (e: Event) => (e.stopPropagation(), this._toggle()) : nothing}
              >
                ${c.icon ? html`<ha-icon .icon=${c.icon}></ha-icon>` : st ? html`<ha-state-icon .hass=${hass} .stateObj=${st}></ha-state-icon>` : nothing}
              </div>
              <div class="txt">
                ${
                  hover
                    ? html`<span class="val">${fmt.format(hover.v)}<small>${unit} · ${time}</small></span>`
                    : Number.isFinite(value)
                      ? html`<span class="val">${fmt.format(value)}<small>${unit}</small></span>`
                      : nothing
                }
              </div>
              ${hilo ? html`<span class="hilo">↑ ${fmt.format(hilo.hi)}° ↓ ${fmt.format(hilo.lo)}°</span>` : nothing}
              ${
                climate && st
                  ? html`<div
                      class="set ${off ? "off" : ""} ${btnMat ? `mat mat-${btnMat}` : ""}"
                      style=${btnMat ? matTint(c.buttons_color) : ""}
                      @pointerdown=${stop}
                      @pointerup=${stop}
                      @click=${stop}
                    >
                      <button class=${this._hit === -1 ? "hit" : ""} aria-label="−" @click=${() => this._step(-1)}><ha-icon icon="mdi:minus"></ha-icon></button>
                      ${keyed(
                        this._pending,
                        html`<span class="sp ${this._pending !== undefined ? "pending" : ""}">${typeof setPoint === "number" ? fmt.format(setPoint) : "–"}</span>`,
                      )}
                      <button class=${this._hit === 1 ? "hit" : ""} aria-label="+" @click=${() => this._step(1)}><ha-icon icon="mdi:plus"></ha-icon></button>
                    </div>`
                  : nothing
              }
            </div>`
      }
      ${graph}
    </div>`;
  }

  override getCardSize() {
    return 3;
  }

  getGridOptions() {
    return { columns: 6, rows: 3, min_rows: 2 };
  }

  static override styles = [
    GlassElement.styles,
    surface,
    control,
    liquidBar,
    glassSwitchStyles,
    css`
      :host {
        display: block;
        height: 100%;
        /* the tile adapts to its own width (two columns on a wide phone) */
        container: tstat / inline-size;
      }
      /* the switch on: the mode's colour (heating, cooling…) */
      .frame {
        --gsw-on: var(--mode);
      }
      /* ---- room ---- */
      .frame.room {
        gap: 0;
        padding: 18px 18px 14px;
      }
      .room .dhead {
        position: relative;
        z-index: 2;
      }
      .rnow {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        margin-top: 6px;
      }
      .rbig {
        display: inline-flex;
        align-items: flex-start;
        font-family: var(--gt-number-font, ui-rounded, "SF Pro Rounded", system-ui, sans-serif);
        font-size: min(var(--gt-number-size, max(34px, min(52px, calc(var(--card-w, 400px) / 6.2)))), calc(var(--card-w, 400px) / 2.6));
        font-weight: var(--gt-number-weight, 500);
        line-height: 1.05;
        letter-spacing: -0.03em;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
        transition: opacity 0.2s ease;
      }
      .room.off .rbig {
        opacity: 0.45;
      }
      /* off: its graph grey too (the room's day still readable, not in the mode's colour) */
      .room .graph {
        transition: color 0.3s ease, opacity 0.3s ease;
      }
      .room.off .graph {
        color: var(--g-text-2);
        opacity: 0.55;
      }
      .rbig .deg {
        font-size: 0.5em;
        margin-top: 0.08em;
        margin-left: 0.04em;
        font-weight: 400;
        opacity: 0.6;
      }
      .rbig .runit {
        align-self: flex-end;
        font-size: 0.32em;
        margin: 0 0 0.3em 0.3em;
        font-weight: 500;
        letter-spacing: 0;
        opacity: 0.6;
      }
      /* room, a sensor: the day's highest / lowest under the graph (no set point) */
      .room .rfoot.rmm {
        display: flex;
        flex-direction: row;
        align-items: center;
        /* as tall as a room's bar: the graphs end where theirs do */
        min-height: var(--glass-room-bar-height, 48px);
        padding: 0 6px;
        gap: 12px;
        font-size: 12px;
        font-weight: 500;
        color: var(--g-text-2);
        --mdc-icon-size: 13px;
      }
      .room .rmm span {
        display: inline-flex;
        align-items: center;
        gap: 2px;
      }
      .room.sensor .graph {
        margin-bottom: 4px;
      }
      .rhum {
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 2px;
        padding-top: 4px;
      }
      .rk {
        font-size: 12px;
        color: var(--g-text-2);
      }
      .rv {
        font-size: 17px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }
      /* the graph: the room's day in the card's colour, edge to edge */
      .room .graph {
        margin: 4px -18px 0;
        color: var(--glass-graph-color, var(--mode));
        min-height: var(--glass-graph-min-height, 48px);
      }
      /* the line under the graph */
      .rdiv {
        display: block;
        flex: none;
        height: var(--rdiv);
        margin: 10px 0 12px;
        border-radius: 999px;
      }
      .rdiv-line {
        background: var(--rdiv-color, color-mix(in srgb, var(--g-text) 16%, transparent));
      }
      .rdiv-fade {
        background: linear-gradient(90deg, transparent, var(--rdiv-color, color-mix(in srgb, var(--g-text) 18%, transparent)) 18%, var(--rdiv-color, color-mix(in srgb, var(--g-text) 18%, transparent)) 82%, transparent);
      }
      /* a groove pressed into the card: dark above, light below */
      .rdiv-groove {
        height: calc(var(--rdiv) + 1px);
        background: none;
        box-shadow:
          inset 0 1px 0 var(--rdiv-color, color-mix(in srgb, var(--g-text) 16%, transparent)),
          inset 0 -1px 0 rgba(255, 255, 255, 0.55);
      }
      .rdiv-glass {
        position: relative;
      }
      .rfoot {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }
      .rtxt {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      .rgap {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        font-size: 12px;
        color: var(--g-text-2);
      }
      /* − value +: a quiet pill, + in the card's colour */
      /* − value +: the same space between the buttons as round them, top, bottom and at the ends */
      .room .rset {
        --rp: calc((var(--glass-room-bar-height, 48px) - var(--g-round, 40px)) / 2);
        height: var(--glass-room-bar-height, 48px);
        box-sizing: border-box;
        padding: var(--rp);
        gap: var(--rp);
      }
      .room .rset:not(.own):not(.liq) {
        color: var(--g-text);
        background: color-mix(in srgb, var(--g-text) 7%, transparent);
        box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--g-text) 6%, transparent);
        -webkit-backdrop-filter: none;
        backdrop-filter: none;
      }
      /* one bar height with the room and appliance cards: the buttons fill it but for the inset */
      .room .rset button {
        width: var(--g-round, 40px);
        height: var(--g-round, 40px);
        /* always round: never squeezed into an oval by a narrow bar */
        flex: none;
        aspect-ratio: 1;
        border-radius: 50%;
        corner-shape: round;
      }
      .room .rset button.plus:not(:disabled) {
        color: #fff;
        background: var(--mode);
      }
      .room .rset button:disabled {
        opacity: 0.4;
        cursor: default;
      }
      .rlink {
        align-self: flex-start;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        margin-top: 12px;
        padding: 0;
        border: 0;
        background: none;
        font: inherit;
        font-size: 13px;
        font-weight: 600;
        color: color-mix(in srgb, var(--mode) 75%, var(--g-text));
        cursor: pointer;
      }
      .rlink ha-icon {
        --mdc-icon-size: 16px;
        display: flex;
      }
      /* narrow (two or three columns on a phone): the target over − / +, which spans the card */
      @container tstat (max-width: 300px) {
        .frame.room {
          padding: 14px 14px 12px;
        }
        .room .graph {
          margin: 4px -14px 0;
          min-height: var(--glass-graph-min-height, 16px);
        }
        .rfoot {
          flex-direction: column;
          align-items: stretch;
          gap: 8px;
        }
        .room .rset {
          justify-content: space-between;
        }
        .room .rset .sp {
          flex: 1;
          min-width: 0;
          text-align: center;
        }
        .rlink {
          font-size: 12px;
        }
      }
      /* very narrow: the humidity under the temperature, the − / + a little smaller */
      @container tstat (max-width: 200px) {
        .frame.room {
          padding: 12px 10px 10px;
        }
        .room .graph {
          margin: 4px -10px 0;
        }
        /* no room for the switch beside the name: the switch goes, the name stays */
        .room .dtoggle {
          display: none;
        }
        .rnow {
          flex-direction: column;
          gap: 2px;
        }
        .rhum {
          flex-direction: row;
          align-items: baseline;
          gap: 4px;
          padding-top: 0;
        }
        .rv {
          font-size: 13px;
        }
        .rk,
        .rgap {
          font-size: 11px;
        }
        .rset .sp {
          font-size: 13px;
        }
      }
      /* a low cell (core: the host's height): the bar holds the target, its words go; the divider closer */
      :host([short]) .rtxt {
        display: none;
      }
      :host([short]) .room .rset .sp {
        display: block;
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-align: center;
      }
      :host([short]) .rdiv {
        margin: 6px 0 8px;
      }
      /* low and wide (a landscape cell, as an appliance tile beside it): the graph across the
         whole card under the room's temperature (the number over its top), no divider – the
         name, the number on the graph, the bar */
      @container tstat (min-width: 200px) {
        :host([short]) .frame.room {
          display: grid;
          grid-template-columns: minmax(0, 1fr);
          grid-template-rows: auto minmax(0, 1fr) auto auto;
        }
        :host([short]) .room .rnow {
          grid-column: 1;
          grid-row: 2;
          align-self: start;
          position: relative;
          z-index: 1;
        }
        :host([short]) .room .graph {
          grid-column: 1;
          grid-row: 2;
          align-self: end;
          height: 62%;
          min-height: 0;
          margin: 0 -14px 8px;
        }
        :host([short]) .room .rdiv {
          display: none;
        }
      }
      :host([short]) .rlink {
        margin-top: 8px;
      }
      /* lower still (a third row's strip, ~150 px): a sensor's graph goes – the name, the number, its day's highest / lowest */
      :host([low]) .room.sensor .graph {
        display: none;
      }
      :host([low]) .room.sensor .rfoot.rmm {
        min-height: 0;
        margin-top: auto;
      }
      /* ---- dial ---- */
      .dialcard {
        height: 100%;
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding: 18px;
        color: var(--g-text);
      }
      .dhead {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 10px;
      }
      .dtxt {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      .dname {
        font-size: 16px;
        font-weight: 600;
      }
      /* a narrow card: the name on one line, cut short before the switch */
      :host([narrow]) .dname,
      :host([narrow]) .dlabel {
        display: block;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .dlabel {
        font-size: 12px;
        color: var(--g-text-2);
      }
      /* the mode pill says the same: its line is kept (the number doesn't jump as Target temperature comes in) */
      .dlabel.twice {
        visibility: hidden;
      }
      :host([narrow]) .ring:not(.ruler) .dlabel.twice {
        visibility: visible;
      }
      /* the time the graph's marker is at, in a small pill of the card's colour (the number above is then's) */
      .dlabel.rwhen {
        align-self: flex-start;
        margin-top: 2px;
        padding: 1px 8px;
        border-radius: 999px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        color: var(--g-text);
        background: color-mix(in srgb, var(--mode) 22%, transparent);
      }
      /* the ring: the card's own colours for it, by day and by night (the same layout) */
      .dialcard.ring {
        --mode: var(--glass-accent, #2e9bd6);
        --dband: color-mix(in srgb, var(--g-text) 11%, transparent);
        --dband-solid: color-mix(in srgb, var(--g-text) 11%, #f2f2f4);
        --drim: color-mix(in srgb, var(--g-text) 13%, transparent);
        --drim-hi: rgba(255, 255, 255, 0.95);
        --drim-lo: color-mix(in srgb, var(--g-text) 6%, transparent);
        --dtick: color-mix(in srgb, var(--g-text) 30%, transparent);
        --dlit: var(--mode);
        --dset: var(--mode);
        --dnow: color-mix(in srgb, var(--g-text) 82%, transparent);
        position: relative;
        overflow: hidden;
        isolation: isolate;
      }
      :host([dark]) .dialcard.ring {
        --dband: rgba(0, 0, 0, 0.26);
        --dband-solid: #1d222b;
        --drim: rgba(255, 255, 255, 0.16);
        --drim-hi: rgba(255, 255, 255, 0.55);
        --drim-lo: rgba(255, 255, 255, 0.05);
        --dtick: rgba(255, 255, 255, 0.28);
        /* the accent is deep by night: lifted, so the ticks still show it on the dark band */
        --dlit: color-mix(in srgb, var(--mode) 62%, #fff);
        --dset: color-mix(in srgb, var(--mode) 62%, #fff);
        --dnow: #fff;
      }
      /* a card with a dark or strong colour of its own behind it: the set point's mark white, as its text */
      :host([card-ink="light"]) .dialcard.ring {
        --dset: #fff;
      }
      /* no color-mix() (older Android WebView, Safari < 16.2): a colour it can't read leaves the
         stroke out – the ticks between the room and the set point, and the one under the knob, gone.
         The same colours, near enough, without it */
      @supports not (color: color-mix(in srgb, red, blue)) {
        .dialcard.ring {
          --dband: rgba(44, 44, 46, 0.11);
          --dband-solid: #dcdcde;
          --drim: rgba(44, 44, 46, 0.13);
          --drim-lo: rgba(44, 44, 46, 0.06);
          --dtick: rgba(44, 44, 46, 0.3);
          --dnow: rgba(44, 44, 46, 0.82);
        }
        :host([dark]) .dialcard.ring {
          --dlit: var(--mode);
          --dset: var(--mode);
        }
      }
      /* a soft breath of the accent from where the ring comes from */
      .dtint {
        position: absolute;
        inset: 0;
        z-index: -1;
        border-radius: inherit;
        pointer-events: none;
        background: radial-gradient(130% 100% at 100% 100%, color-mix(in srgb, var(--mode) 30%, transparent), color-mix(in srgb, var(--mode) 8%, transparent) 55%, transparent 80%);
        transition: opacity 0.4s ease;
      }
      /* no glow (config) */
      .noglow .dtint,
      .noglow .sglow {
        display: none;
      }
      .norim .dial .rim {
        display: none;
      }
      .dialcard.off .dtint {
        opacity: 0.35;
      }
      .dhead,
      .dval,
      .dfoot {
        position: relative;
        z-index: 2;
      }
      /* the ring over the whole card, under the words */
      .dial {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        z-index: 1;
        overflow: visible;
        pointer-events: none;
        outline: none;
      }
      .dial path {
        fill: none;
      }
      .dial .band {
        stroke: var(--dband);
        transition: opacity 0.3s ease;
      }
      .dial .rim {
        stroke: var(--drim);
        stroke-width: 1.25px;
      }
      .dial .tk {
        stroke-linecap: round;
        transition: stroke 0.25s ease;
      }
      .dialcard.off .dial .band,
      .dialcard.off .dial .tk {
        opacity: 0.45;
      }
      .dial .hit {
        stroke: transparent;
        pointer-events: stroke;
        touch-action: none;
        cursor: grab;
      }
      .dial.dragging .hit {
        cursor: grabbing;
      }
      .dial:focus-visible .band {
        stroke: color-mix(in srgb, var(--mode) 22%, var(--dband));
      }
      /* ---- ruler: the dial laid straight along the card's bottom ---- */
      .dial .rband {
        fill: var(--dband);
        transition: opacity 0.3s ease;
      }
      .dial rect.rim {
        fill: none;
      }
      .dial .rnum {
        fill: var(--g-text-2);
        font-size: 11px;
        font-weight: 500;
        font-variant-numeric: tabular-nums;
        text-anchor: middle;
      }
      .dialcard.off .dial .rband,
      .dialcard.off .dial .rnum {
        opacity: 0.45;
      }
      .dial:focus-visible .rband {
        fill: color-mix(in srgb, var(--mode) 22%, var(--dband));
      }
      /* along the ruler sets it, up and down scrolls the page */
      .ruler .dial .hit {
        touch-action: pan-y;
      }
      .ruler .lens {
        border-radius: 999px;
      }
      /* a material that blurs hides the ruler's line under it: the slider has its own */
      .ruler .lens:is(.mat-liquid, .mat-dark-liquid, .mat-dark, .mat-frosted) b {
        display: block;
        width: 3.5px;
        height: 60%;
        border-radius: 999px;
        background: var(--dset);
        z-index: 1;
      }
      .ruler .dtint {
        background: radial-gradient(90% 90% at 50% 108%, color-mix(in srgb, var(--mode) 30%, transparent), color-mix(in srgb, var(--mode) 8%, transparent) 55%, transparent 80%);
      }
      /* the mode pill beside the number, its choices over the ruler */
      .ruler .dfoot {
        position: absolute;
        right: var(--ruler-pad, 18px);
        bottom: calc(var(--ruler-top, 90px) + 14px);
        margin: 0;
      }
      .ruler .dmenu {
        bottom: calc(var(--ruler-pad, 18px) - var(--ruler-top, 90px) - 14px);
        /* a low card: as tall as the card, the rest scrolls */
        max-height: 100cqh;
        box-sizing: border-box;
        overflow-y: auto;
        /* it lies over the pill, not only above it */
        z-index: 2;
      }
      .ruler .dopt {
        flex: none;
      }
      .ruler:not(.short) .dmode span {
        display: inline;
      }
      .ruler.short .dmode {
        padding: 0 10px 0 13px;
        gap: 4px;
      }
      .ruler.short .dmode span {
        display: none;
      }
      .frame.ruler {
        min-height: var(--glass-thermostat-min-height, 112px);
      }
      /* the set point large, top left; the room's temperature under it */
      .dval {
        display: flex;
        flex-direction: column;
        gap: 2px;
        margin-top: 4px;
        pointer-events: none;
      }
      /* number_x / number_y: moved from its place */
      .num-at .dval,
      .num-at .snum {
        transform: translate(var(--num-x, 0), var(--num-y, 0));
      }
      .dbig {
        font-family: var(--gt-number-font, ui-rounded, "SF Pro Rounded", system-ui, sans-serif);
        /* as big as the card allows: by its smaller side, and never wider than it ("22.8°C" ≈ 2.6em) */
        font-size: min(var(--gt-number-size, clamp(28px, min(30cqmin, (100cqw - 36px) / 2.6), 104px)), 100cqw / 2.4);
        font-weight: var(--gt-number-weight, 300);
        line-height: 0.95;
        letter-spacing: -0.04em;
        font-variant-numeric: tabular-nums;
        /* the unit stays beside the number, never under it */
        white-space: nowrap;
        transition: opacity 0.3s ease;
      }
      /* no container units: the size the card works out (--gt-dnum-fb), not the inherited 14 px */
      @supports not (width: 1cqw) {
        .dbig {
          font-size: var(--gt-number-size, var(--gt-dnum-fb, 48px));
        }
      }
      /* a low card: the line under the number goes (the ring needs the room) */
      @container (max-height: 230px) {
        .dnow {
          display: none;
        }
      }
      /* a small card (a tile of its own): the mode pill would lie over the knob – it goes; the wheel, the
         keys and a drag on the scale still set it */
      @container (max-height: 215px) and (max-width: 260px) {
        .ring:not(.ruler) .dfoot {
          display: none;
        }
        .ring:not(.ruler) .dlabel.twice {
          visibility: visible;
        }
      }
      /* a low ruler (two rows): the number at the top right, on the name's line; no mode pill – and on a
         narrow one no switch */
      @container (max-height: 135px) {
        .ruler .dval {
          position: absolute;
          top: calc(var(--ruler-pad, 14px) + 2px);
          right: calc(var(--ruler-pad, 14px) + 64px);
          margin: 0;
          transform: translate(calc(var(--num-x, 0px) + var(--num-slack, 0px)), var(--num-y, 0px));
          transition: transform 0.3s ease;
        }
        .ruler .dbig {
          font-size: min(var(--gt-number-size, 36px), 46px);
        }
        .ruler .dtxt {
          padding-right: 96px;
        }
        .ruler .dlabel.twice {
          visibility: visible;
        }
        .ruler .dfoot {
          display: none;
        }
      }
      @container (max-height: 135px) and (max-width: 300px) {
        .ruler .dval {
          right: var(--ruler-pad, 14px);
        }
        .ruler .dtoggle {
          display: none;
        }
      }
      /* the digits in glass: room round them for the rods' round ends (the glass draws over it), the
         text itself hidden once the glass shows */
      .dnum {
        display: inline-block;
        padding: 0.08em 0.07em;
        margin: -0.08em -0.07em;
        /* the glass digits keep their own spacing */
        letter-spacing: 0;
        white-space: nowrap;
        box-sizing: content-box;
        --gt-glass-font: ui-rounded, "SF Pro Rounded", "Nunito", "Varela Round", system-ui, sans-serif;
        --glass-liquid-blur: 0;
        --glass-liquid-tint: 0.5;
        --glass-liquid-dispersion: 0.5;
        --glass-liquid-specular: 0.9;
        --glass-liquid-rim-light: 1;
        --glass-liquid-rim-width: 1;
        --glass-liquid-bend: 7;
      }
      .dnum.lg-on {
        color: transparent;
        text-shadow: none;
      }
      /* the stepper's number in glass: the glass casts its own shadow */
      .sbig.sglass .dnum {
        text-shadow: none;
      }
      /* the glass draws its own digits: the text under it only holds the place */
      .dnum.liq {
        font-weight: 600;
        overflow: hidden;
      }
      /* by night the edge mirrors light on the dark (by day dark and light by turns, on the white) */
      :host([dark]) .dnum {
        --glass-liquid-dark: 1;
      }
      .dnum canvas.lg {
        border-radius: 0;
        filter: drop-shadow(0 2px 3px rgba(0, 0, 0, 0.13));
      }
      /* the unit waiting while the glass number changes: gone at once, back softly once it has settled */
      .dbig sup,
      .sbig .deg {
        transition: opacity 0.35s ease;
      }
      .dbig sup.wait,
      .sbig .deg.wait {
        opacity: 0 !important;
        transition: none;
      }
      .dbig sup {
        /* inline-block: it can slide (a transform) as the glass number grows or shrinks */
        display: inline-block;
        font-size: 0.3em;
        font-weight: 500;
        letter-spacing: 0;
        vertical-align: top;
        position: relative;
        top: 0.35em;
        margin-left: 0.08em;
        color: var(--g-text-2);
      }
      .dialcard.off .dbig {
        opacity: 0.4;
      }
      .dnow {
        font-size: 13px;
        color: var(--g-text-2);
        font-variant-numeric: tabular-nums;
      }
      .dialcard.ring {
        container-type: size;
      }
      /* the knob: a bead of liquid glass on the band, bending the scale under it; a line in it points along the ring */
      .lens {
        position: absolute;
        z-index: 1;
        isolation: isolate;
        overflow: hidden;
        display: grid;
        place-items: center;
        border-radius: 50%;
        pointer-events: none;
        transition:
          width 0.35s cubic-bezier(0.34, 1.56, 0.64, 1),
          height 0.35s cubic-bezier(0.34, 1.56, 0.64, 1),
          margin 0.35s cubic-bezier(0.34, 1.56, 0.64, 1),
          opacity 0.3s ease;
        /* a bead of clear glass, by night too: the scale under it pulled in towards its middle (a lens,
           magnifying) – no milk, no gloss of its own: what is under it, and a fine rim catching the light */
        --glass-liquid-dark: 0;
        --glass-liquid-blur: 0;
        --glass-liquid-tint: 0;
        --glass-liquid-lens: 1.55;
        --glass-liquid-edge-intensity: 0.06;
        --glass-liquid-edge-distance: 0.25;
        --glass-liquid-rim-intensity: 0.03;
        /* a touch only: the thin accent tick under it keeps its colour together */
        --glass-liquid-dispersion: 0.12;
        --glass-liquid-specular: 0.35;
        --glass-liquid-rim-light: 0;
        box-shadow: 0 3px 8px rgba(0, 0, 0, 0.14);
      }
      /* its rim: a fine line, lighter than what is under it (white, see-through: it takes its colour),
         brightest where it faces the light and at the bottom where light comes back through; a little
         shade just inside the top, where the bead's wall turns away */
      .lens::after {
        content: "";
        position: absolute;
        inset: 0;
        z-index: 1;
        border-radius: inherit;
        pointer-events: none;
        padding: 1.25px;
        background: conic-gradient(
          from 200deg,
          rgba(255, 255, 255, 0.75),
          rgba(255, 255, 255, 0.25) 25%,
          rgba(255, 255, 255, 0.55) 45%,
          rgba(255, 255, 255, 0.85) 62%,
          rgba(255, 255, 255, 0.3) 85%,
          rgba(255, 255, 255, 0.75)
        );
        -webkit-mask:
          linear-gradient(#000 0 0) content-box,
          linear-gradient(#000 0 0);
        -webkit-mask-composite: xor;
        mask-composite: exclude;
        box-shadow: inset 0 2px 3px rgba(0, 0, 0, 0.12);
      }
      /* a dashboard with a theme, by day: the pill's and the knob's glass in the theme's colour – the shade the
         glass takes by itself is a cool grey, wrong beside a warm accent */
      :host(:not([dark])) .themed .dmode.liq,
      :host(:not([dark])) .themed .lens.liq {
        --glass-liquid-contrast: 0;
        --mat-tint: color-mix(in srgb, color-mix(in srgb, var(--mode) 55%, #8a8a8a) 26%, transparent);
        --mat-tinted: 1;
      }
      :host(:not([dark])) .themed .lens.liq {
        --mat-tint: color-mix(in srgb, var(--mode) 12%, transparent);
      }
      .lens.dim {
        opacity: 0.5;
      }
      .lens:not(.lg-on):not(.own) {
        background: rgba(255, 255, 255, 0.34);
        -webkit-backdrop-filter: blur(2px) saturate(170%);
        backdrop-filter: blur(2px) saturate(170%);
        box-shadow:
          inset 0 0 0 1px rgba(255, 255, 255, 0.6),
          0 4px 10px rgba(0, 0, 0, 0.18);
      }
      /* no WebGL: the knob's magnifier – the band and its ticks, larger round the knob's middle; the
         scale under it blurred away (the band's own colour over what it shows) */
      .lens .mag {
        position: absolute;
        z-index: 0;
        overflow: visible;
        pointer-events: none;
      }
      .lens .mag path {
        fill: none;
        stroke: var(--dband);
      }
      .lens:not(.lg-on):not(.own):has(.mag) {
        background: none;
        -webkit-backdrop-filter: blur(6px);
        backdrop-filter: blur(6px);
      }
      .lens .mag .tk {
        stroke-linecap: round;
      }
      .lens canvas.lg {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        border-radius: inherit;
        z-index: -1;
        pointer-events: none;
      }
      .lens b {
        display: none;
      }
      /* ── stepper: one row – one number large in the card's middle (the room's / the set point),
            a glow of what it does behind it, ▲ / ▼ at the ends of a vertical liquid glass bar ── */
      /* (.frame's own padding comes later in the sheet: this one names both to win) – the
         switch's right edge and the bar's on one line, 18px in, as a tile's */
      .frame.stepper {
        position: relative;
        /* the bar, its buttons, the gap round them (the same on every side and between them) */
        --sbar: var(--glass-room-bar-height, 48px);
        /* the shared round button size, as far as the bar leaves room (4px round it) */
        --sbtn: min(var(--g-round), calc(var(--sbar) - 8px));
        --sgap: calc((var(--sbar) - var(--sbtn)) / 2);
        --sp: 18px;
        --stop: 62px;
        padding: var(--sp);
        /* no lower than the bar's two buttons with their gaps (the switch goes before that) */
        min-height: var(--glass-thermostat-min-height, calc(2 * var(--sp) + 2 * var(--sbtn) + 3 * var(--sgap)));
      }
      .stepper .dhead {
        position: relative;
        z-index: 2;
        /* the switch stays clear of the bar under it */
        padding-right: 0;
      }
      .ssub {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        animation: sub-in 0.3s ease both;
      }
      .stepper.setting .ssub {
        color: var(--glow);
        font-weight: 600;
      }
      /* the dial while it is being set (and Saved): the line over the number in the accent */
      .ring.setting .ssub {
        color: var(--dset, var(--mode));
        font-weight: 600;
      }
      @keyframes sub-in {
        from {
          opacity: 0;
          transform: translateY(4px);
        }
      }
      /* on its way: three dots after the label */
      .dots {
        display: inline-flex;
        gap: 2px;
        margin-left: 2px;
      }
      .dots b {
        width: 3px;
        height: 3px;
        border-radius: 50%;
        background: currentColor;
        animation: dot 1s ease-in-out infinite;
      }
      .dots b:nth-child(2) {
        animation-delay: 0.15s;
      }
      .dots b:nth-child(3) {
        animation-delay: 0.3s;
      }
      @keyframes dot {
        0%,
        100% {
          opacity: 0.25;
        }
        40% {
          opacity: 1;
        }
      }
      /* the number: in the middle of the whole card (up and down), left of the bar */
      .snum {
        position: absolute;
        z-index: 1;
        top: 0;
        bottom: 0;
        left: 0;
        right: 74px;
        display: grid;
        /* near the bar (not in the middle of the room left of it): one piece with its glow */
        place-items: center end;
        padding-right: 22px;
        pointer-events: none;
      }
      /* the glow: a soft round gradient behind the number – breathing while it heats (cools), fuller while the target shows */
      /* an ellipse from round the number to under the bar: the bar's glass catches it */
      .sglow {
        position: absolute;
        z-index: 0;
        left: 16%;
        right: 4px;
        top: 14%;
        bottom: 4%;
        border-radius: 50%;
        pointer-events: none;
        background: radial-gradient(closest-side, color-mix(in srgb, var(--glow) 55%, transparent), color-mix(in srgb, var(--glow) 18%, transparent) 55%, transparent);
        opacity: 0;
        transform: scale(0.85);
        transition:
          opacity 0.6s ease,
          transform 0.6s ease;
      }
      .stepper.working .sglow {
        opacity: 0.7;
        transform: scale(1);
        animation: glow-breathe 5s ease-in-out infinite;
      }
      .stepper.setting .sglow {
        opacity: 1;
        transform: scale(1.05);
        animation: none;
      }
      @keyframes glow-breathe {
        50% {
          transform: scale(1.1);
          opacity: 0.5;
        }
      }
      .sbig {
        grid-area: 1 / 1;
        display: inline-flex;
        align-items: flex-start;
        /* light, rounded numerals (SF Rounded on Apple devices); the card's Appearance can set another */
        font-family: var(--gt-number-font, ui-rounded, "SF Pro Rounded", system-ui, sans-serif);
        /* as big as the screen allows – and never more than the card leaves it beside its bar */
        font-size: var(--gt-number-size, max(28px, min(clamp(52px, 7.4vw, 80px), calc((var(--card-w, 1000px) - 118px) / 1.6))));
        font-weight: var(--gt-number-weight, 300);
        line-height: 1.2;
        letter-spacing: -0.04em;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
        /* a soft shadow: the number lifted off the card */
        text-shadow:
          0 2px 10px rgba(0, 0, 0, 0.14),
          0 1px 2px rgba(0, 0, 0, 0.08);
        transition: opacity 0.2s ease;
      }
      .stepper.off .sbig {
        opacity: 0.4;
      }
      .sbig .deg {
        font-weight: 400;
        font-size: 0.42em;
        margin-top: 0.2em;
        margin-left: 0.06em;
        letter-spacing: 0;
        opacity: 0.55;
      }
      /* the swap: the old number leaves (0.2 s) and only then the new one comes (0.26 s) –
         to the target it leaves left and the target comes from the right; back the other way */
      .sout.to-set {
        animation: swap-out-left 0.2s cubic-bezier(0.4, 0, 1, 1) both;
      }
      .sin.to-set {
        animation: swap-in-right 0.26s 0.2s cubic-bezier(0, 0, 0.2, 1) both;
      }
      .sout.to-now {
        animation: swap-out-right 0.2s cubic-bezier(0.4, 0, 1, 1) both;
      }
      .sin.to-now {
        animation: swap-in-left 0.26s 0.2s cubic-bezier(0, 0, 0.2, 1) both;
      }
      @keyframes swap-out-left {
        to {
          transform: translateX(-28px);
          opacity: 0;
        }
      }
      @keyframes swap-in-right {
        from {
          transform: translateX(28px);
          opacity: 0;
        }
      }
      @keyframes swap-out-right {
        to {
          transform: translateX(28px);
          opacity: 0;
        }
      }
      @keyframes swap-in-left {
        from {
          transform: translateX(-28px);
          opacity: 0;
        }
      }
      /* ▲ / ▼ at the two ends of a bar as the player's volume (a vertical blind's bars): the track
         the text's colour faint, the set point's place in the range filled from the bottom in the
         accent, a touch lighter at the top; what the fill covers turns to the other ink (--vink) */
      .svbar {
        position: absolute;
        z-index: 2;
        right: var(--sp);
        top: var(--stop);
        bottom: var(--sp);
        width: var(--sbar);
        isolation: isolate;
        overflow: hidden;
        border-radius: 999px;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        align-items: center;
        padding: var(--sgap) 0;
        box-sizing: border-box;
        color: var(--g-text);
      }
      /* no switch above it: the bar stands the card's whole height, the name keeps clear of it */
      .stepper.no-toggle .svbar {
        top: var(--sp);
      }
      .stepper.no-toggle .dhead {
        padding-right: calc(var(--sbar) + 10px);
      }
      /* a low card (two rows): the padding a little less, the number under the name */
      :host([low]) .frame.stepper:not(.moved) {
        --sp: 15px;
      }
      /* (moved: the fit below put the number under the name's lines itself – the card's height follows from
         that, so it doesn't flip the card into low and back) */
      :host([low]) .stepper:not(.moved) .snum {
        top: 36px;
        bottom: 4px;
      }
      /* a narrow card: a narrower bar, the number closer to it – it keeps its size */
      :host([tight]) .frame.stepper {
        --sbar: var(--glass-room-bar-height, 40px);
        /* the shared round button size, as far as the bar leaves room (4px round it) */
        --sbtn: min(var(--g-round), calc(var(--sbar) - 8px));
      }
      :host([tight]) .stepper .snum {
        right: 58px;
        padding-right: 8px;
      }
      .svbar:not(.liq):not(.own) {
        background: color-mix(in srgb, var(--g-text) var(--g-track, 12%), transparent);
      }
      /* a part on liquid glass (pill_glass / buttons_glass: liquid-gl): the card's colour bent in it */
      .svbar.liq:not(.lg-on),
      .sbtn.liq:not(.lg-on),
      .dmode.liq:not(.lg-on) {
        background: color-mix(in srgb, #fff 26%, transparent);
        -webkit-backdrop-filter: blur(14px) saturate(160%);
        backdrop-filter: blur(14px) saturate(160%);
      }
      .svbar.lg-on,
      .sbtn.lg-on,
      .dmode.lg-on {
        background: color-mix(in srgb, #fff 12%, transparent);
      }
      .svbar canvas.lg,
      .sbtn canvas.lg,
      .dmode canvas.lg {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        border-radius: inherit;
        z-index: -2;
        pointer-events: none;
      }
      .svfill {
        position: absolute;
        inset: auto 0 0 0;
        z-index: -1;
        height: calc(var(--pct, 0) * 1%);
        background:
          radial-gradient(140% 60% at 20% 0%, color-mix(in srgb, #fff 16%, transparent), transparent 70%),
          linear-gradient(170deg, color-mix(in srgb, var(--glow) 84%, #fff 16%), var(--glow));
        transition: height 0.35s cubic-bezier(0.2, 0.8, 0.2, 1);
        pointer-events: none;
      }
      /* the entrance: the fill follows the count frame by frame, no easing behind it */
      .svbar.sweep .svfill {
        transition: none;
      }
      .scount {
        font-variant-numeric: tabular-nums;
      }
      .svbar .on-fill {
        color: var(--vink, #fff);
      }
      .sbtn {
        position: relative;
        isolation: isolate;
        overflow: hidden;
        flex: none;
        width: var(--sbtn, var(--g-round));
        height: var(--sbtn, var(--g-round));
        padding: 0;
        border: 0;
        border-radius: 50%;
        display: grid;
        place-items: center;
        color: inherit;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        transition:
          color 0.2s ease,
          background 0.2s ease,
          transform 0.15s ease,
          opacity 0.2s ease;
        --mdc-icon-size: calc(var(--sbtn, var(--g-round)) * 0.5);
      }
      /* liquid glass (the track and the fill painted under it: it bends them); frosted until it draws */
      /* default (no buttons_glass): frosted glass – the fill's colour, and its edge where it passes, blurred in it */
      .sbtn:not(.liq):not(.own) {
        background: color-mix(in srgb, #fff 28%, transparent);
        -webkit-backdrop-filter: blur(7px) saturate(150%);
        backdrop-filter: blur(7px) saturate(150%);
        box-shadow:
          inset 0 1px 0 rgba(255, 255, 255, 0.4),
          inset 0 0 0 1px rgba(255, 255, 255, 0.22);
      }
      .sbtn ha-icon {
        display: flex;
      }
      .sbtn:active,
      .sbtn.hit {
        transform: scale(0.92);
      }
      .sbtn:disabled {
        opacity: 0.35;
        cursor: default;
      }
      @media (prefers-reduced-motion: reduce) {
        .sout {
          display: none;
        }
        .sin,
        .ssub,
        .sglow {
          animation: none !important;
        }
      }
      /* a digit: a window one digit tall; what changed slides through it as a stack (old and new
         one over the other, never on top of each other) – up from below, down from above */
      .dg {
        position: relative;
        display: inline-block;
        overflow: hidden;
        height: 1.2em;
        line-height: 1.2em;
        vertical-align: top;
      }
      .dg .sz {
        visibility: hidden;
        font-style: normal;
      }
      .dg .stk {
        position: absolute;
        left: 0;
        top: 0;
        display: flex;
        flex-direction: column;
      }
      .dg .stk i {
        font-style: normal;
        height: 1.2em;
        text-align: center;
      }
      .dg.roll.up .stk {
        animation: roll-up 0.34s cubic-bezier(0.3, 0.8, 0.3, 1) both;
      }
      .dg.roll.down .stk {
        animation: roll-down 0.34s cubic-bezier(0.3, 0.8, 0.3, 1) both;
      }
      @keyframes roll-up {
        from {
          transform: translateY(0);
        }
        to {
          transform: translateY(-1.2em);
        }
      }
      @keyframes roll-down {
        from {
          transform: translateY(-1.2em);
        }
        to {
          transform: translateY(0);
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .dg.roll.up .stk {
          animation: none;
          transform: translateY(-1.2em);
        }
        .dg.roll.down .stk {
          animation: none;
        }
      }
      /* the mode: one pill at the bottom right, its choices in a drop-down above it */
      .dfoot {
        margin-top: auto;
        align-self: flex-end;
        position: relative;
      }
      .dmode {
        display: flex;
        align-items: center;
        gap: 8px;
        height: 44px;
        padding: 0 14px 0 16px;
        border: 0;
        border-radius: 999px;
        cursor: pointer;
        color: inherit;
        font: 600 14px/1 inherit;
        position: relative;
        isolation: isolate;
        overflow: hidden;
        transition: transform 0.15s ease;
        -webkit-tap-highlight-color: transparent;
      }
      .dmode ha-icon {
        --mdc-icon-size: 18px;
        display: flex;
      }
      .dmode .chev {
        --mdc-icon-size: 18px;
        opacity: 0.6;
      }
      .dmode:active {
        transform: scale(0.96);
      }
      :host([narrow]) .dmode span {
        display: none;
      }
      .dmenu {
        position: absolute;
        /* its own ground, its own ink: the card's may be white, on a picture */
        color: #2c2c2e;
        right: 0;
        bottom: calc(100% + 8px);
        min-width: 180px;
        padding: 6px;
        display: flex;
        flex-direction: column;
        gap: 2px;
        border-radius: 20px;
        background: color-mix(in srgb, var(--glass-home-day, #fbfaf8) 92%, transparent);
        -webkit-backdrop-filter: blur(24px) saturate(160%);
        backdrop-filter: blur(24px) saturate(160%);
        box-shadow:
          0 12px 30px rgba(0, 0, 0, 0.18),
          inset 0 0.5px 0 rgba(255, 255, 255, 0.7);
        animation: dmenu-in 0.22s cubic-bezier(0.34, 1.4, 0.64, 1);
        transform-origin: bottom right;
      }
      :host([dark]) .dmenu {
        color: #fff;
        background: rgba(30, 34, 42, 0.92);
        box-shadow:
          0 12px 30px rgba(0, 0, 0, 0.4),
          inset 0 0.5px 0 rgba(255, 255, 255, 0.12);
      }
      @keyframes dmenu-in {
        from {
          opacity: 0;
          transform: scale(0.9) translateY(6px);
        }
      }
      .dopt {
        display: flex;
        align-items: center;
        gap: 10px;
        height: 40px;
        padding: 0 12px;
        border: 0;
        border-radius: 14px;
        background: none;
        color: inherit;
        font: 500 14px/1 inherit;
        text-align: left;
        cursor: pointer;
      }
      .dopt ha-icon {
        --mdc-icon-size: 18px;
        display: flex;
      }
      .dopt .chk {
        margin-left: auto;
        color: var(--mode);
      }
      .dopt.cur {
        background: color-mix(in srgb, var(--mode) 14%, transparent);
      }
      .dopt:hover:not(.cur) {
        background: color-mix(in srgb, var(--g-text) 6%, transparent);
      }
      /* inside a panel (no tile of its own) the panel's layout decides the height */
      :host([nested]:not([on-bare])) {
        height: auto;
        min-height: 0;
      }
      .frame {
        /* a little smaller than the room cards' buttons: three tiles side by side on a tablet */
        --btn: var(--glass-thermostat-button-size, 42px);
        position: relative;
        box-sizing: border-box;
        height: 100%;
        min-height: var(--glass-thermostat-min-height, 150px);
        display: flex;
        flex-direction: column;
        padding: 12px 10px 14px;
        border-radius: var(--g-radius);
        overflow: hidden;
        isolation: isolate;
        transition: transform 0.25s ease;
      }
      .frame.clickable {
        cursor: pointer;
      }
      /* only a tile with an action of its own gives way – not when a control in it is pressed */
      .frame.clickable:active:not(:has(.set:active, .toggle:active)) {
        transform: scale(0.985);
      }
      /* inside a panel the panel is the glass; the card is only its content */
      /* (a card with its own glass on a panel without any – own-tile – is its own tile) */
      :host([nested][glass]:not([own-tile])) .frame.surface {
        background: none !important;
        border: none !important;
        box-shadow: none !important;
        -webkit-backdrop-filter: none !important;
        backdrop-filter: none !important;
      }
      :host([nested]:not([own-tile])) .frame::before,
      :host([nested]:not([own-tile])) .frame::after {
        display: none;
      }
      /* home tiles on a panel without glass: the card is its own tile, like a room card */
      :host([nested][on-bare][glass="home"]) .frame.surface {
        /* the glass's tint over the fill (core/under-canvas surfaceColor reads both) */
        --g-tint-layer: 1;
        background: linear-gradient(rgba(var(--glass-tile-tint, 255, 255, 255), var(--glass-tile-tint-a, 0)), rgba(var(--glass-tile-tint, 255, 255, 255), var(--glass-tile-tint-a, 0))), var(--glass-home-fill, linear-gradient(var(--glass-home-surface, rgba(246, 246, 248, 0.8)), var(--glass-home-surface, rgba(246, 246, 248, 0.8)))) !important;
        border: 0.5px solid var(--glass-home-border, rgba(255, 255, 255, 0.35)) !important;
        box-shadow: var(--glass-home-shadow, 0 4px 16px rgba(0, 0, 0, 0.1)) !important;
        -webkit-backdrop-filter: blur(calc(var(--glass-home-blur, 24px) * var(--glass-blur-scale, 1))) saturate(var(--glass-home-saturate, 100%)) !important;
        backdrop-filter: blur(calc(var(--glass-home-blur, 24px) * var(--glass-blur-scale, 1))) saturate(var(--glass-home-saturate, 100%)) !important;
      }
      /* no tile of its own → the text keeps the panel's colours */
      :host([nested]:not([on-bare]):not([own-tile])) .frame.surface {
        --g-text: inherit;
        --g-text-2: inherit;
        --g-text-shadow: inherit;
        --g-icon-shadow: inherit;
        color: inherit;
      }

      /* ── tile: the name top left (room card title), what the thermostat does in the
            corner, a liquid glass bar with icon, temperature and set point, the graph below ── */
      .title {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 10px;
        padding: 0 4px 8px;
      }
      /* the name as on the room cards */
      .name {
        font-size: var(--glass-room-title-size, 15px);
        font-weight: 600;
        letter-spacing: -0.01em;
        color: var(--glass-room-title-color, var(--g-text));
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .head {
        position: relative;
        z-index: 1;
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 4px;
        cursor: inherit;
        overflow: visible;
      }
      .head.control:active {
        transform: translateZ(0);
      }
      .txt {
        flex: 1;
        min-width: 0;
      }
      .val {
        font-size: 22px;
        font-weight: 400;
        line-height: 1.15;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }
      /* as the weather card's high / low */
      .hilo {
        flex: none;
        padding-right: 10px;
        font-size: 13px;
        color: var(--g-text-2);
        white-space: nowrap;
        font-variant-numeric: tabular-nums;
      }
      .val small {
        margin-left: 2px;
        font-size: 13px;
        color: var(--g-text-2);
      }

      /* the room's icon: a room card button, the thermostat's switch */
      .btn {
        flex: none;
        width: var(--btn);
        height: var(--btn);
        display: grid;
        place-items: center;
        pointer-events: none;
      }
      .btn ha-icon,
      .btn ha-state-icon {
        --mdc-icon-size: calc(var(--btn) * 0.52);
        display: flex;
        filter: var(--g-icon-shadow);
      }
      /* own materials (pill_glass, icon_glass): the shape the control glass would give */
      .head.mat,
      .btn.mat {
        border-radius: 999px;
      }
      /* a lit icon in its own material keeps the bulb's halo */
      .btn.mat.glow {
        overflow: visible;
        box-shadow:
          0 0 10px 1px color-mix(in srgb, var(--glow) 55%, transparent),
          0 0 22px 5px color-mix(in srgb, var(--glow) 25%, transparent),
          inset 0 1px 0 rgba(255, 255, 255, 0.5);
      }
      .btn.mat.on {
        color: #fff;
      }
      /* icon_background / icon colours on the control glass: they beat every look's (Apple Home's grey too) */
      :host([control-glass]) .btn.control.own-bg {
        background: var(--sheen, linear-gradient(transparent, transparent)), linear-gradient(var(--bg), var(--bg)) !important;
      }
      :host([control-glass]) .btn.control.own-bg::before {
        display: none;
      }
      :host([control-glass]) .btn.control.own-fg {
        color: var(--fg) !important;
      }
      .btn:not(.active) {
        --fg: var(--glass-icon-inactive, var(--g-text));
      }
      .btn.toggle {
        pointer-events: auto;
        cursor: pointer;
      }
      /* heating: a close halo, a lit bulb (specific enough to beat the look's button shadow) */
      :host([control-glass]) .btn.control.active.glow,
      .btn.control.active.glow {
        overflow: visible;
        box-shadow:
          0 0 10px 1px color-mix(in srgb, var(--glow) 55%, transparent),
          0 0 22px 5px color-mix(in srgb, var(--glow) 25%, transparent),
          inset 0 1px 0 rgba(255, 255, 255, 0.5) !important;
      }

      /* set point: − value + in dark liquid glass, as tall as the icon */
      .set {
        flex: none;
        display: flex;
        align-items: center;
        height: var(--btn);
        padding: 0 4px;
        border-radius: 999px;
        cursor: default;
      }
      .set:not(.mat) {
        color: var(--glass-home-side-text, #fff);
        background: var(--glass-control-bg);
        box-shadow: var(--glass-control-shadow);
        -webkit-backdrop-filter: blur(calc(14px * var(--glass-blur-scale, 1))) saturate(150%);
        backdrop-filter: blur(calc(14px * var(--glass-blur-scale, 1))) saturate(150%);
      }
      .set button {
        width: 34px;
        height: 34px;
        padding: 0;
        border: 0;
        border-radius: 50%;
        background: none;
        color: inherit;
        display: grid;
        place-items: center;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        transition:
          transform 0.15s ease,
          background 0.2s ease;
      }
      .set button:active,
      .set button.hit {
        transform: scale(0.88);
        background: rgba(255, 255, 255, 0.24);
      }
      .set ha-icon {
        --mdc-icon-size: 18px;
        display: flex;
      }
      .sp {
        min-width: 36px;
        text-align: center;
        font-size: 14px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      .set.off .sp {
        opacity: 0.45;
      }
      /* a new set point: orange until the thermostat takes it, with a little bump on each press */
      .sp.pending {
        color: var(--glass-thermostat-accent, var(--glass-home-side-icon, #ff9f0a));
        animation: bump 0.25s ease;
      }
      @keyframes bump {
        from {
          transform: scale(1.22);
        }
        to {
          transform: scale(1);
        }
      }

      /* the graph: edge to edge, fading out at the sides; above the bar (default,
         like a room card's photo over its buttons) or below it */
      .graph {
        position: relative;
        flex: 1;
        min-height: var(--glass-graph-min-height, 56px);
        margin: 6px -10px -14px;
        color: var(--glass-graph-color, var(--glass-home-side-icon, #ff9f0a));
        --glass-graph-fill: 0.32;
        touch-action: pan-y;
      }
      .frame.bottom .graph {
        order: -1;
        margin: -12px -10px 6px;
      }
      .frame.bottom .title {
        order: -2;
      }
      .plot {
        position: absolute;
        inset: 0;
        -webkit-mask-image: linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent);
        mask-image: linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent);
      }

      /* inline value: on the name's line, right aligned */
      .ival {
        font-size: 17px;
        font-weight: 500;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }
      .ival small {
        margin-left: 2px;
        font-size: 12px;
        color: var(--g-text-2);
      }
      /* compact: no room of its own for the graph – it runs behind the name, the bar
         right under it; about two thirds of the usual height */
      .frame.compact {
        min-height: 0;
      }
      .frame.compact .graph {
        position: absolute;
        inset: 0 0 auto;
        /* the band behind the name only, never behind the bar */
        height: var(--glass-thermostat-compact-graph, 46px);
        min-height: 0;
        margin: 0;
        opacity: 0.7;
        z-index: 0;
        pointer-events: none;
      }
      .frame.compact .title {
        position: relative;
        z-index: 1;
        padding-bottom: 14px;
      }
      /* narrow tile (two columns on a phone): the set point gets its own row under the
         temperature, as wide as the tile */
      @container tstat (max-width: 250px) {
        /* no bar around two rows: icon and temperature straight on the tile,
           the dark set point under them */
        /* specific enough to beat the bar material (liquidBar, !important) */
        .head,
        :host([control-glass]) .frame .head.lbar.control,
        :host([control-glass][on-bare]) .frame .head.lbar.control {
          flex-wrap: wrap;
          row-gap: 8px;
          padding: 0;
          background: none !important;
          border: 0 !important;
          box-shadow: none !important;
          -webkit-backdrop-filter: none !important;
          backdrop-filter: none !important;
        }
        .head::before,
        .head::after,
        :host([control-glass]) .frame .head.lbar.control::before,
        :host([control-glass]) .frame .head.lbar.control::after {
          display: none;
        }
        .hilo {
          display: none;
        }
        .set {
          flex: 1 1 100%;
          justify-content: space-between;
        }
      }

      /* ── in a panel (heat pump): no tile, no bar – name, icon and value, the graph below ── */
      :host([nested]:not([on-bare]):not([own-tile])) .frame {
        min-height: 0;
        padding: 0;
        overflow: visible;
      }
      :host([nested]:not([on-bare]):not([own-tile])) .head {
        padding: 0;
        gap: 12px;
        background: none !important;
        border: 0 !important;
        box-shadow: none !important;
      }
      :host([nested]:not([on-bare]):not([own-tile])) .head::before {
        display: none;
      }
      :host([nested]:not([on-bare]):not([own-tile])) .graph,
      :host([nested]:not([on-bare]):not([own-tile])) .title {
        order: 0;
      }
      :host([nested]:not([on-bare]):not([own-tile])) .graph {
        margin: 10px 0 0;
      }

      svg {
        position: absolute;
        inset: 0;
        display: block;
        width: 100%;
        height: 100%;
        overflow: visible;
      }
      /* the line glows a little (filter on the svg: blur in screen pixels) */
      svg.lines {
        filter: drop-shadow(0 0 3px color-mix(in srgb, currentColor 55%, transparent));
      }
      .line {
        fill: none;
        stroke: currentColor;
        stroke-opacity: var(--glass-graph-opacity, 0.95);
        stroke-width: var(--glass-graph-width, 2.5px);
        stroke-linecap: round;
        stroke-linejoin: round;
        vector-effect: non-scaling-stroke;
      }
      .area {
        fill: url(#fill);
        stroke: none;
      }
      .graph.colored {
        --glass-graph-fill: 0.4;
      }
      .extra {
        fill: none;
        stroke: var(--glass-graph-accent, var(--glass-accent-icon, #ff9f0a));
        stroke-opacity: 0.8;
        stroke-width: 1.5px;
        stroke-dasharray: 4 4;
        vector-effect: non-scaling-stroke;
      }
      .span {
        fill: var(--glass-graph-accent, var(--glass-accent-icon, #ff9f0a));
        fill-opacity: var(--glass-graph-span, 0.14);
      }
      /* the point under the pointer, on the line */
      .marker {
        position: absolute;
        width: 10px;
        height: 10px;
        margin: -7px 0 0 -7px;
        border-radius: 50%;
        background: currentColor;
        border: 2px solid var(--glass-graph-marker-ring, #fff);
        box-shadow:
          0 0 8px color-mix(in srgb, currentColor 70%, transparent),
          0 1px 3px rgba(0, 0, 0, 0.2);
        pointer-events: none;
      }
    `,
    // after the card's own rules: a picked material replaces the default glass
    materials,
  ];
}

registerCard("glass-thermostat", GlassThermostat, {
  name: "Glass – thermostat",
  description: "Room temperature with set point controls and a soft history graph, styled like the room cards.",
});
