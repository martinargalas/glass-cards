import { locale, tr } from "../i18n";
import { css, html, nothing, svg, type PropertyValues } from "lit";
import { GlassElement } from "../core/glass-element";
import { LiquidController } from "../core/liquid";
import type { BaseCardConfig, HomeAssistant } from "../core/types";
import { registerCard } from "../core/registry";
import { cardEditor } from "../editor/lazy";
import { defaultTilts } from "../core/tilts";
import { haptic } from "../core/actions";
import { withAccent } from "../core/settings";
import { canMove, inIntro, onEnter } from "../core/motion";
import { backdropOf, contrastOf, parseRgba, type RGB } from "../core/parts";
import { watchWidth } from "../core/width";
import { control, liquidBar, surface } from "../core/styles";
import { cssColor, tint } from "../core/colors";
import { UnderCanvas, darkInk, resolveColor, surfaceColor } from "../core/under-canvas";
import { SHEEN, liqPart, materials, matTint, type Material } from "../core/materials";
import { BLIND_PARTS } from "../core/card-parts";
import { blindPath, slatsPath, tiltDeg } from "../core/glass-icons";

/**
 * A room's blind – or anything else that opens and closes: position and tilt as bars – tap
 * anywhere on a bar or drag it – with quick choices under each (your own scripts or plain
 * values), a stop button while it moves and the pause of the room's automation with the time
 * left as a ring.
 *
 *   type: custom:glass-blind
 *   entity: cover.office
 *   kind: blind                               # blind (tilting slats) | roller | gate; default: by the entity
 *   name: Pracovna
 *   pause: switch.office_blinds_user_switch   # the automation's pause for this room
 *   pause_duration: 3600                      # s – how long a pause lasts (for the ring)
 *   positions:                                # quick positions (default: up / down)
 *     - { name: Nahoru, icon: mdi:arrow-up, script: script.open_blinds_office }
 *     - { name: Dolů, icon: mdi:arrow-down, script: script.close_blinds_office }
 *   tilts:                                    # quick tilts (default: closed / half / open)
 *     - { name: Min, script: script.tilt_blinds_office_min }
 *     - { name: Střed, script: script.tilt_blinds_office_mid }
 *     - { name: Max, script: script.tilt_blinds_office_max }
 *   slats: full                               # full (bar + quick tilts) | bar | none | sidebar – a button on the
 *                                             #   bar opens the blind standing up, with its quick choices, from the right
 *   ticks: true                               # marks on the bars where the quick choices with a value are,
 *   snap: true                                #   and their pull on the finger as it drags near
 *   show_state: false                         # no state / % at all; show_name: false – no name (vertical)
 *   fill_tone: accent                         # the fill in the dashboard's accent | down (active_color) | glass (lighter, no colour)
 *   switch_light: none, switch_glow: false    # the button not lit while the blind is down / lit without the glow
 *   fill_height: true                         # layout: bars – the bar grows with the card (or bar_height: 60)
 *   show_choices: true                        # layout: vertical – the quick choices as round buttons under the bars
 *   hide_pause: true                          # no pause button (the automation still pauses)
 *   show_title: false                         # no icon, name and state above the bars (no pause button
 *                                             #   either: no row at all, the card is just its bars)
 *   show_icon: false                          # no button on the position bar, the bar keeps its height
 *   show_bar_text: false                      # no state / % on the position bar – under the name instead
 *   show_positions: false                     # no quick positions on the bar (its button still goes up / down)
 *   percent_only: true                        # the bars say "45 %", no words (Closed, Partially open…)
 *   bar_glass: frosted                        # own materials (core/materials), *_color tints them:
 *   slats_glass: flat                         #   the position bar, the slats bar, the drawer,
 *   tray_glass: flat                          #   the icon's button up / down (icon_glass / icon_on_glass)
 *   fill_style: solid                         # the bar's fill: fade | solid | glow | none, fill_strength %
 *
 * A choice is { name, icon?, script? | value? } – a script is run, a value (0–100) set.
 *
 * The kind: a blind's bar fills as far as it is down and has the slats' drawer; a roller the
 * same without the drawer; a gate (garage door, door, window…) fills as far as it is open, with
 * the entity's own icon and Open / Close. A cover that can't be set to a position (only open and
 * close) gets a bar that shows its state and the buttons, not a slider.
 */
interface Choice {
  name?: string;
  icon?: string;
  script?: string;
  value?: number;
}

type Kind = "blind" | "roller" | "gate" | "desk";

interface BlindConfig extends BaseCardConfig {
  entity: string;
  /** bars (default): the position and slats bars side by side under the title; vertical: a tall
   *  narrow tile – the position bar and the slats bar standing up, the blind coming down the first */
  layout?: "bars" | "vertical";
  /** what it is: a blind with tilting slats, a roller (no tilt), a gate / garage door / window; auto = by the entity */
  kind?: "auto" | "blind" | "roller" | "gate" | "desk";
  name?: string;
  icon?: string;
  /** the switch that pauses the room's automation */
  pause?: string;
  /** how long the pause lasts, seconds */
  pause_duration?: number;
  /** the quick positions: name, icon, value (0–100) or script */
  positions?: Choice[];
  /** the quick tilts: name, icon, value (0–100) or script */
  tilts?: Choice[];
  /** the slats in the drawer (a blind): their bar and quick tilts, the bar only, or no drawer; sidebar – from the right */
  slats?: "full" | "bar" | "none" | "sidebar";
  /** marks where the quick choices with a value are (default off; on in the bars layout with a quick position part of the way) */
  ticks?: boolean;
  /** the marks pull the bar in as you drag near (default: on with marks; a desk always) */
  snap?: boolean;
  tick_color?: string;
  /** the state in words / % anywhere on the card (default shown); layout: vertical – the name */
  show_state?: boolean;
  show_name?: boolean;
  /** where the fill has its colour from (without a `fill_color`): the dashboard's accent, `active_color`, or none – lighter glass; unset: orange in the bars, the accent in vertical */
  fill_tone?: "accent" | "down" | "glass";
  /** the button on the bar in the colour while the blind is down (default), and its glow (default on) */
  switch_light?: "active" | "none";
  switch_glow?: boolean;
  /** layout: bars – the bar grows with the card, or is this tall (px) */
  fill_height?: boolean;
  bar_height?: number;
  /** layout: vertical – how wide the standing bar is, px (default: as an appliance's bar is tall, 48; the position's
   *  beside the slats' a little wider); a low or narrow card makes it narrower */
  bar_width?: number;
  /** layout: vertical – the quick positions and tilts as round buttons under the bars (default off) */
  show_choices?: boolean;
  /** slats: sidebar – the button that opens it */
  settings_glass?: Material;
  settings_color?: string;
  /** the blind down / the gate open (bar fill, icon); the pause ring – default orange */
  active_color?: string;
  pause_color?: string;
  /** the pause button: its material (default Apple Home's dark glass) and a tint over it */
  pause_glass?: Material;
  pause_button_color?: string;
  /** the quick choices: the positions on the bar (default none) and the tilts in the drawer (default dark) */
  positions_glass?: Material;
  tilts_glass?: Material;
  choices_color?: string;
  hide_pause?: boolean;
  /** the quick positions on the bar (default shown); the button on the bar still goes all the way up / down */
  show_positions?: boolean;
  /** the bars' states as numbers only – "45 %", not "Closed" / "Partially open · 45 %" / "Closing" */
  percent_only?: boolean;
  /** the title above the bars: the icon, name and state (default shown) – off, and with no pause button either, the card is just its bars */
  show_title?: boolean;
  /** the blind's button on the position bar (default shown) */
  show_icon?: boolean;
  /** the state and percentage on the position bar (default shown) – off, they go under the name; a very narrow tile drops them from the bar itself */
  show_bar_text?: boolean;
  bar_glass?: Material;
  bar_color?: string;
  slats_glass?: Material;
  slats_color?: string;
  tray_glass?: Material;
  tray_color?: string;
  icon_glass?: Material;
  icon_on_glass?: Material;
  /** a colour behind the icon instead of its material */
  icon_background?: string;
  fill_color?: string;
  /** where a position sent is taking it, until it gets there (default: a faint shade; on the way back a veil over the fill) */
  target_color?: string;
  /** full colour (default), fade, solid, glow (bright edge at the value), none */
  fill_style?: "fade" | "solid" | "glow" | "none";
  fill_strength?: number;
  /** layout: vertical – the card's own colour, a gradient lighter at the top (default none: the card's glass) */
  color?: string;
  /** the text and icons over the bars' fill: auto (dark or white, whichever reads better on it), light or dark */
  fill_ink?: "auto" | "light" | "dark";
  /** layout: vertical – the round buttons at the bars' foot: their material and a tint over it */
  buttons_glass?: Material;
  buttons_color?: string;
}

type Bar = "pos" | "tilt";

/** Home Assistant's cover features (supported_features bits). */
const SET_POSITION = 4;
const STOP = 8;
const TILT = 16 | 32 | 128;
/** Device classes that open and close like a gate: their bar is how far open. */
const GATES = ["gate", "garage", "door", "window", "damper"];
/** A gate's icon by its device class: closed, open. */
const GATE_ICONS: Record<string, [string, string]> = {
  gate: ["mdi:gate", "mdi:gate-open"],
  garage: ["mdi:garage", "mdi:garage-open"],
  door: ["mdi:door-closed", "mdi:door-open"],
  window: ["mdi:window-closed", "mdi:window-open"],
};

const has = (v?: string) => !!v && v !== "none";
/** An element's own material (a colour alone tints the default one). */
function part(m: Material | undefined, color: string | undefined, def: Material) {
  const use = m ?? (has(color) ? def : undefined);
  return use ? { cls: `mat mat-${use}`, style: matTint(has(color) ? color : undefined) } : undefined;
}

/** The blind as it hangs at a position (the glass:blind icons' shapes, at any position). */
const blindGlyph = (pos: number) => svg`<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true"><path d=${blindPath(pos)}></path></svg>`;

/** Three slats from the side at an angle (the glass:slats icons' shapes): the tilt buttons' icon. */
const slats = (deg: number) => svg`<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true"><path d=${slatsPath(deg)}></path></svg>`;

const sizeWatch = new ResizeObserver((entries) => {
  // a desk's range starts above its round button: measured again at the new size
  for (const e of entries) (e.target as unknown as { _measureDeskOff?: () => void })._measureDeskOff?.();
  for (const e of entries) (e.target as unknown as { _fit?: () => void })._fit?.();
});

class GlassBlind extends GlassElement<BlindConfig> {
  /** its own sidebar (core/card-sidebar): `sidebar_opens` – a gesture anywhere on it */
  static override sidebarCapable = true;
  constructor() {
    super();
    // the card's own glass (glass: liquid / light): the WebGL glass over it, as every card's
    new LiquidController(this, ".frame");
    // layout: vertical – bars and round buttons of liquid glass (as the minimal thermostat's): the WebGL
    // glass over the card's colour, painted into a hidden canvas
    this._glass = new LiquidController(this, ".vbar.liq, .vbtn.liq, .bar.liq", undefined, undefined, () => this._under.canvas);
  }
  private _glass: LiquidController;
  private _under = new UnderCanvas();
  private _painted = "";

  /** layout: vertical – the card's colour under the bars' and buttons' liquid glass, painted once per size / look. */
  private _paintUnder() {
    const frame = this.renderRoot.querySelector<HTMLElement>(".frame");
    if (!frame || !frame.querySelector(".liq")) return;
    // (in a sidebar the card has no surface of its own: what it lies on)
    const col = this.hasAttribute("bare") ? `rgb(${backdropOf(frame).map(Math.round).join(", ")})` : surfaceColor(frame);
    const key = `${frame.offsetWidth}x${frame.offsetHeight}|${col}`;
    if (key === this._painted) return void this._glass.refresh();
    this._painted = key;
    if (this._under.paint(frame, [col], [], undefined, 1)) this._glass.refresh();
  }

  static override parts = BLIND_PARTS;
  static getConfigElement() {
    return cardEditor("blindSpec");
  }

  static getStubConfig(hass: HomeAssistant) {
    return { entity: Object.keys(hass.states).find((id) => id.startsWith("cover.")) ?? "" };
  }

  static override properties = { ...GlassElement.properties, _drag: { state: true } };
  /** The bar being dragged and where (0–1). */
  declare _drag?: { bar: Bar; v: number };
  /** Values sent, shown until the blind reports them (it takes a while to get there). */
  private _sent = new Map<Bar, { v: number; until: number; moved?: boolean }>();
  private _tick?: number;

  /** A desk on its way: a number has no opening / closing – its height changing tells it (1 up, −1 down). */
  private _deskDir = 0;
  private _deskLast?: number;
  private _deskTo?: number;

  protected override willUpdate(changed: PropertyValues) {
    super.willUpdate(changed);
    this._settle();
    if (this._kind() !== "desk" || !this._config?.entity) return;
    const v = parseFloat(this._hass?.states[this._config.entity]?.state ?? "");
    if (!Number.isFinite(v)) return;
    if (this._deskLast !== undefined && v !== this._deskLast) {
      this._deskDir = v > this._deskLast ? 1 : -1;
      clearTimeout(this._deskTo);
      // still a while after the last change: it has stopped
      this._deskTo = window.setTimeout(() => ((this._deskDir = 0), this.requestUpdate()), 1500);
    }
    this._deskLast = v;
  }

  /** A sent value is over once the cover has stopped, wherever that is: many stop near it, not on it (whole steps,
   *  a hand on the wall switch). It says so (no longer opening / closing) – or its value has not changed for a while. */
  private _was = new Map<Bar, number | undefined>();
  private _stillTo = new Map<Bar, number>();
  private _settle() {
    const state = this._hass?.states[this._config?.entity]?.state;
    if (!state) return;
    const moving = state === "opening" || state === "closing";
    for (const bar of ["pos", "tilt"] as const) {
      const sent = this._sent.get(bar);
      const real = this._value(bar);
      const was = this._was.get(bar);
      this._was.set(bar, real);
      if (!sent) continue;
      if (moving) {
        sent.moved = true;
        clearTimeout(this._stillTo.get(bar));
      } else if (sent.moved) this._sent.delete(bar);
      else if (was !== undefined && real !== was) {
        clearTimeout(this._stillTo.get(bar));
        this._stillTo.set(bar, window.setTimeout(() => this._sent.get(bar) === sent && (this._sent.delete(bar), this.requestUpdate()), 8000));
      }
    }
  }

  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    if (this._config?.layout === "vertical") (this._stand(), this._ink(), this._readable(), this._paintUnder(), this._measureDeskOff());
    else (this._fit(), this._paintUnder());
  }

  /** coming in with a new page or room: the bars wait empty, then fill up (as the light card's) */
  private _comes?: "wait" | "in";
  private _comesTimer = 0;
  private _offEnter?: () => void;
  private _enterBars(delay: number) {
    if (!canMove(this)) return;
    clearTimeout(this._comesTimer);
    const next = (to: "wait" | "in" | undefined) => ((this._comes = to), this.requestUpdate());
    next("wait");
    this._comesTimer = window.setTimeout(() => {
      next("in");
      this._comesTimer = window.setTimeout(() => next(undefined), 1300);
    }, delay);
  }
  protected override firstUpdated(changed: PropertyValues) {
    super.firstUpdated?.(changed);
    if (inIntro()) this._enterBars(300);
  }

  /** layout: bars – no room even for the slats' bar: they open from the right, as with slats: sidebar */
  private _folded = false;
  /** layout: bars – the bar as tall as asked for (bar_height), or as the card has room for (fill_height); in a card
   *  too low for the slats' drawer that gets closer, then without its quick tilts, then opens from the right. */
  _fit() {
    const c = this._config;
    if (c?.layout === "vertical") return void (this._stand(), this._ink(), this._readable());
    if (!c) return;
    this.toggleAttribute("fills", !!c.fill_height);
    const frame = this.renderRoot.querySelector<HTMLElement>(".frame");
    const bar = frame?.querySelector<HTMLElement>(".bar.lbar");
    if (!frame || !bar || !frame.clientHeight) return;
    const low = ["low-close", "low-bar", "low-none"];
    frame.style.removeProperty("--btn");
    frame.classList.remove("sized", ...low);
    const size = (h: number) => (frame.classList.add("sized"), frame.style.setProperty("--btn", `${h - 8}px`));
    if (c.bar_height && !c.fill_height) size(Math.min(120, Math.max(36, Number(c.bar_height) || 48)));
    const free = () => {
      const st = getComputedStyle(frame);
      const title = frame.querySelector<HTMLElement>(".title");
      const last = [...frame.querySelectorAll<HTMLElement>(".ctl > *")].filter((x) => x.offsetHeight).pop() ?? bar;
      const head = title ? title.offsetHeight + (parseFloat(st.rowGap) || 0) : 0;
      return frame.clientHeight - parseFloat(st.paddingTop) - parseFloat(st.paddingBottom) - head - (last.offsetTop + last.offsetHeight - bar.offsetTop);
    };
    let left = free();
    if (frame.querySelector(".tray"))
      for (const l of low) {
        if (left > -1) break;
        frame.classList.remove(...low);
        frame.classList.add(l);
        left = free();
      }
    const folded = frame.classList.contains("low-none");
    if (folded !== this._folded) {
      this._folded = folded;
      this.requestUpdate();
    }
    if (c.fill_height) this._grow(bar, left, size);
    const label = bar.querySelector<HTMLElement>(".blabel");
    bar.classList.remove("short");
    if (label && label.scrollWidth > label.clientWidth) bar.classList.add("short");
    const thin = frame.querySelector<HTMLElement>(".bar.thin");
    thin?.classList.remove("short");
    if (thin && [thin, ...thin.querySelectorAll<HTMLElement>(".blabel")].some((x) => x.scrollWidth > x.clientWidth + 1 && x.clientWidth)) thin.classList.add("short");
    // a card hardly wider than its round button keeps that alone
    bar.classList.remove("tight");
    if (bar.querySelector(".btn") && bar.clientWidth < 2 * bar.clientHeight) bar.classList.add("tight");
    this._markGaps();
    this._readable();
  }

  /** layout: vertical – a standing bar stays clearly taller than wide, whatever the card's shape: a low, wide card
   *  puts its title at the left and the bars at the right, over its whole height. */
  private _stand() {
    const frame = this.renderRoot.querySelector<HTMLElement>(".frame.vert");
    const bars = frame?.querySelector<HTMLElement>(".vbars");
    if (!frame || !bars) return;
    const own = Number(this._config.bar_width) || 0;
    const w = Math.min(120, Math.max(32, own));
    for (const [k, v] of [["--vbar-w", w], ["--vbtn-w", w - 8]] as const) own ? bars.style.setProperty(k, `${v}px`) : bars.style.removeProperty(k);
    if (this.hasAttribute("in-sidebar") || !frame.clientHeight) return;
    const side = frame.clientWidth >= 140 && frame.clientHeight < 300 && frame.clientWidth > frame.clientHeight * 1.05 && !!frame.querySelector(".title, .vchoices");
    frame.classList.toggle("side", side);
    bars.style.setProperty("--vcap", `${Math.max(30, Math.floor(bars.clientHeight / 2))}px`);
  }

  /** A colour as numbers, however it is written. */
  private _rgbOf(el: HTMLElement, css: string): RGB | undefined {
    const v = resolveColor(el, css) ?? "";
    const hex = v.match(/^#([\da-f]{3}|[\da-f]{6})\b/i)?.[1];
    if (hex) return (hex.length === 3 ? [...hex].map((h) => h + h) : hex.match(/../g)!).map((h) => parseInt(h, 16)) as RGB;
    const c = parseRgba(v);
    return c && [c[0], c[1], c[2]];
  }
  /** The texts and icons on the bars: in the card's own ink while that reads on what is under them – the bar's
   *  colour, the fill – else in dark or white, whichever does. (`fill_ink`: which one on the fill.) */
  private _readable() {
    const c = this._config;
    const frame = this.renderRoot.querySelector<HTMLElement>(".frame");
    if (!frame) return;
    const mix = (a: RGB, b: RGB, k: number) => a.map((v, i) => v + (b[i] - v) * Math.min(1, k)) as RGB;
    const own = this._rgbOf(frame, getComputedStyle(frame).color);
    if (!own) return;
    // (dark or white, unless the card's own ink still stands out as much)
    const better = (on: RGB, ink: RGB) => {
      const [white, dark] = [contrastOf([255, 255, 255], on), contrastOf([28, 28, 30], on)];
      return Math.max(white, dark) <= contrastOf(ink, on) * 1.05 ? "" : white > dark * 0.8 ? "#fff" : "#1c1c1e";
    };
    // a material's own colour, as strong as it is laid on
    const tintOf = (el: HTMLElement) => {
      const cs = getComputedStyle(el);
      return cs.getPropertyValue("--mat-tinted").trim() === "1" ? parseRgba(resolveColor(el, cs.getPropertyValue("--mat-tint").trim()) ?? "") : undefined;
    };
    const style = c.fill_style ?? "fade";
    const vert = frame.classList.contains("vert");
    for (const bar of frame.querySelectorAll<HTMLElement>(vert ? ".vbar" : ".bar")) {
      // (WebGL glass bends the card's colour, tinted)
      const clear = bar.classList.contains("liq");
      const tinted = tintOf(bar);
      // (in the drawer: its material, its colour over it)
      const tray = bar.closest<HTMLElement>(".tray");
      const trayTint = tray ? tintOf(tray) : undefined;
      const trayDark = !!tray?.matches(".mat-dark, .mat-dark-liquid, .mat-dark-liquid-gl");
      const under: RGB = trayDark ? [34, 36, 44] : backdropOf(frame);
      // (the bar's own material hides the drawer's)
      const inTray = /\bmat-(?!flat|none)|\bliq\b/.test(bar.className) ? undefined : trayTint ? mix(under, [trayTint[0], trayTint[1], trayTint[2]], trayTint[3]) : trayDark ? under : undefined;
      const base = inTray ?? (clear || tinted ? backdropOf(frame) : backdropOf(bar));
      const ground = tinted ? mix(base, [tinted[0], tinted[1], tinted[2]], tinted[3]) : base;
      const fillEl = bar.querySelector<HTMLElement>(".fill, .vfill");
      const shown = style !== "none" && !!fillEl && !bar.classList.contains("idle") && !(bar.classList.contains("lbar") && !bar.classList.contains("on"));
      const color = shown ? this._rgbOf(fillEl!, getComputedStyle(fillEl!).getPropertyValue("--fill").trim()) : undefined;
      const pct = (parseFloat(bar.style.getPropertyValue("--pct")) || 0) / 100;
      const start = bar.classList.contains("lbar") && !bar.classList.contains("no-icon") ? (bar.querySelector<HTMLElement>(".btn")?.offsetWidth ?? 0) + 8 : 0;
      const end = start + (bar.clientWidth - start) * pct;
      const k = (c.fill_strength ?? 34) / 100;
      const box = bar.getBoundingClientRect();
      const zoom = box.width / (bar.offsetWidth || 1) || 1;
      for (const el of bar.querySelectorAll<HTMLElement>(vert ? ".vnum" : ".blabel, .bval, .mode, .mark")) {
        el.style.removeProperty("color");
        // (standing up: what the full level covers has its ink from _ink)
        if (vert && el.classList.contains("on-fill")) continue;
        let on = ground;
        let covered = false;
        if (vert) {
          const down = bar.classList.contains("pos") && !bar.classList.contains("gate");
          const y = (el.offsetTop + el.offsetHeight / 2) / (bar.clientHeight || 1);
          covered = !!color && bar.classList.contains("pale") && (down ? y < pct : y > 1 - pct);
          if (covered) on = mix(on, color!, k);
        } else {
          const text = el.matches(".blabel, .bval") && el.firstChild ? document.createRange() : undefined;
          text?.selectNodeContents(el);
          const r = (text ?? el).getBoundingClientRect();
          const x = (r.left + r.width / 2 - box.left) / zoom;
          covered = !!color && x < end;
          const at = end ? Math.min(1, x / end) : 0;
          if (covered) on = mix(on, color!, style === "solid" ? k : style === "glow" ? k * (0.4 + 1.2 * at) : k * (1 - 0.35 * at));
          // a button of dark glass, or with a colour of its own
          if (el.matches(".mode") && el.matches(".mat-dark, .mat-dark-liquid, .mat-dark-liquid-gl, .ldark")) on = mix(on, [28, 28, 30], 0.7);
          const t = el.matches(".mode") && !el.matches(".disc") && has(el.matches(".tune") ? c.settings_color : c.choices_color) ? tintOf(el) : undefined;
          if (t) on = mix(on, [t[0], t[1], t[2]], t[3]);
        }
        // (its own shade of it: a quieter text; the number's colour glides, so the card's stands for it)
        const now = vert ? undefined : parseRgba(getComputedStyle(el).color);
        const ink = now ? mix(on, [now[0], now[1], now[2]], now[3]) : own;
        const want = covered && c.fill_ink && c.fill_ink !== "auto" ? (c.fill_ink === "dark" ? "#1c1c1e" : "#fff") : contrastOf(ink, on) < 4.5 ? better(on, ink) : "";
        if (want) el.style.color = want;
      }
    }
    // the round buttons with a colour picked, or of dark glass: their icon by that
    for (const el of frame.querySelectorAll<HTMLElement>(".round.side, .vbtn")) {
      el.style.removeProperty("color");
      if (el.classList.contains("cur")) continue;
      const t = has(el.matches(".vbtn") ? c.buttons_color : c.choices_color) ? tintOf(el) : undefined;
      const dark = el.matches(".mat-dark:not(.auto), .mat-dark-liquid, .mat-dark-liquid-gl, .ldark");
      if (!t && !dark) continue;
      const bar = el.matches(".vbtn.on-fill") ? el.closest<HTMLElement>(".vbar")?.querySelector<HTMLElement>(".vfill") : undefined;
      let on = (bar && this._rgbOf(bar, getComputedStyle(bar).getPropertyValue("--fill").trim())) || backdropOf(frame);
      if (dark) on = mix(on, [28, 28, 30], 0.7);
      if (t) on = mix(on, [t[0], t[1], t[2]], t[3]);
      const now = parseRgba(getComputedStyle(el).color);
      if (now && contrastOf(mix(on, [now[0], now[1], now[2]], now[3]), on) < 3) el.style.color = better(on, own) || (contrastOf(own, on) < 3 ? "#1c1c1e" : `rgb(${own.join(", ")})`);
    }
  }
  private _grow(bar: HTMLElement, left: number, size: (h: number) => void) {
    // no taller than a bar still reads as one, nor so tall that its buttons push the text out
    const full = bar.offsetHeight;
    const h = Math.min(full + Math.floor(left), 72, Math.floor(bar.offsetWidth / 5));
    if (h > full) size(h);
  }

  /** The quick choices with a value, as places on a bar (0–1 from its start, as the fill). */
  private _marks(bar: Bar): number[] {
    const c = this._config;
    // (a desk's saved places have handles of their own, standing up)
    const desk = this._kind() === "desk";
    if (bar === "pos" && desk) return c.layout === "vertical" ? [] : this._detents().map((d) => d.pct / 100);
    const list = bar === "pos" ? (c.positions ?? []) : (c.tilts ?? defaultTilts());
    const at = list.flatMap((p) => (typeof p.value === "number" ? [this._fromBar(bar, p.value / 100)] : []));
    // only the two ends to choose from: quarters on the way
    return bar === "pos" && !at.some((p) => p > 0.02 && p < 0.98) ? [0, 0.25, 0.5, 0.75, 1] : at;
  }
  /** A blind's quick position on the way (half down): on a lying bar its place there is a mark, not a button
   *  between up and down. */
  private _midway = (ch: Choice) => !ch.script && typeof ch.value === "number" && ch.value > 0 && ch.value < 100 && ["blind", "roller"].includes(this._kind());
  private _ticked(bar: Bar) {
    const c = this._config;
    return c.ticks ?? (bar === "pos" && c.layout !== "vertical" && !!c.positions?.some(this._midway));
  }
  /** The marks are magnets (`snap`; a desk's saved places always were). */
  private _magnetic(bar: Bar) {
    return this._config.snap ?? (this._ticked(bar) || (bar === "pos" && this._kind() === "desk"));
  }
  /** A mark's line on a lying bar leaves the text and the buttons it meets whole. */
  private _markGaps() {
    this.renderRoot.querySelectorAll<HTMLElement>(".frame:not(.vert) .bar").forEach((bar) => {
      const marks = bar.querySelectorAll<HTMLElement>(".mark");
      if (!marks.length) return;
      const over = [...bar.querySelectorAll<HTMLElement>(".blabel, .bval, .mode")].filter((x) => x.offsetWidth && (x.matches(".mode") || x.textContent?.trim()));
      const boxes = over.map((x) => {
        if (x.matches(".mode")) return { r: x.getBoundingClientRect(), pad: 0, gap: x.offsetHeight };
        const range = document.createRange();
        range.selectNodeContents(x);
        return { r: range.getBoundingClientRect(), pad: 3, gap: 20 };
      });
      const gaps = [...marks].map((m) => {
        const b = m.getBoundingClientRect();
        const x = b.left + b.width / 2;
        return Math.max(0, ...boxes.filter(({ r, pad }) => x > r.left - pad && x < r.right + pad).map((o) => o.gap));
      });
      marks.forEach((m, i) => {
        m.classList.toggle("split", gaps[i] > 0);
        m.style.setProperty("--gap", `${gaps[i]}px`);
      });
    });
  }
  private _ticks(bar: Bar) {
    const c = this._config;
    if (!this._ticked(bar)) return nothing;
    const ink = has(c.tick_color) ? `background:${cssColor(c.tick_color)};opacity:1;` : "";
    // (standing up `--p` is its height: a blind's bar starts at the top)
    const flip = c.layout === "vertical" && bar === "pos" && this._kind() !== "gate";
    return this._marks(bar)
      .filter((p) => p > 0.02 && p < 0.98)
      .map((p) => html`<i class="mark" style="${ink}--p:${(flip ? 1 - p : p).toFixed(4)}"></i>`);
  }

  /** The fill's colour as `fill_color` / `fill_tone` say; undefined: as the layout does it. */
  private _tone(): string | undefined {
    const c = this._config;
    if (has(c.fill_color)) return cssColor(c.fill_color);
    if (c.fill_tone === "accent") return cssColor(withAccent(undefined, "#2e9bd6"));
    if (c.fill_tone === "down") return cssColor(c.active_color ?? "orange");
    return c.fill_tone === "glass" ? "#fff" : undefined;
  }

  /** slats: sidebar – for a blind with slats, lying */
  private _aside() {
    return this._config.slats === "sidebar" && this._config.layout !== "vertical" && this._kind() === "blind";
  }
  static override hasOwnSidebar(c: Record<string, unknown>) {
    return c.slats === "sidebar" && c.layout !== "vertical" && c.kind !== "roller" && c.kind !== "gate" && c.kind !== "desk";
  }

  /** slats: sidebar – the blind standing up, with its quick choices, in this card's materials. */
  override ownSidebar() {
    const c = this._config as unknown as Record<string, unknown>;
    const hass = this._hass;
    if (!hass || !c || !(this._aside() || this._folded)) return undefined;
    const keep = ["entity", "kind", "positions", "tilts", "show_positions", "percent_only", "active_color", "fill_color", "fill_tone", "target_color", "bar_glass", "bar_color", "slats_glass", "slats_color", "positions_glass", "tilts_glass", "choices_color", "ticks", "snap", "tick_color", "show_state", "fill_ink", "fonts", "icons"];
    const own = Object.fromEntries(keep.filter((k) => c[k] !== undefined).map((k) => [k, c[k]]));
    const el = document.createElement("glass-blind") as GlassBlind & HTMLElement;
    for (const a of ["nested", "bare", "in-sidebar"]) el.setAttribute(a, "");
    // (its level in the accent, unless the fill has a colour of its own)
    el.setConfig({ bar_glass: "liquid-gl", slats_glass: "liquid-gl", buttons_glass: "liquid-gl", ticks: true, snap: true, fill_tone: "accent", ...own, type: "custom:glass-blind", layout: "vertical", glass: "home", show_name: false, show_choices: true, hide_pause: true } as unknown as BlindConfig);
    el.hass = hass;
    return { title: (c.name as string) ?? hass.states[c.entity as string]?.attributes.friendly_name ?? String(c.entity), el: el as HTMLElement & { hass?: HomeAssistant }, sheet: { opacity: 94, blur: 60 } };
  }

  /**
   * layout: vertical – the number and the button a bar's level reaches are drawn on its fill: in
   * the other ink there, as the player's volume – dark on a white fill, white on a dark one.
   */
  private _ink() {
    for (const vb of this.renderRoot.querySelectorAll<HTMLElement>(".vbar")) {
      const pct = parseFloat(vb.style.getPropertyValue("--pct")) || 0;
      // the position bar fills from the top (the blind coming down), the slats' from the bottom
      const down = vb.classList.contains("pos") && !vb.classList.contains("gate");
      const edge = vb.clientHeight * (down ? pct / 100 : 1 - pct / 100);
      const covered = (el: HTMLElement) => (down ? el.offsetTop + el.offsetHeight / 2 < edge : el.offsetTop + el.offsetHeight / 2 > edge);
      const fill = vb.querySelector<HTMLElement>(".vfill");
      // a pale level: the card's own ink reads on it
      if (vb.classList.contains("pale") && !this._config.fill_ink && (this._config.fill_strength ?? 34) < 60) {
        vb.querySelectorAll<HTMLElement>(".on-fill").forEach((el) => el.classList.remove("on-fill"));
        continue;
      }
      // the ink on the fill: fill_ink, else the one that stands out more on the fill's colour (WCAG)
      const want = this._config.fill_ink;
      // its colour: the white level on a coloured card, else --fill (under the gradient's sheen)
      const col = vb.closest(".toned") ? "#fff" : fill ? getComputedStyle(fill).getPropertyValue("--fill").trim() : "";
      const dark = want === "dark" ? true : want === "light" ? false : !!fill && !!col && darkInk(fill, col);
      vb.style.setProperty("--vink", dark ? "#1c1c1e" : "#fff");
      // a saved place high up: its icon would run into the number at the top – it hangs under its line instead
      const num = vb.querySelector<HTMLElement>(".vnum");
      const foot = num ? num.offsetTop + num.offsetHeight : 0;
      vb.querySelectorAll<HTMLElement>(".vdet").forEach((el) => {
        const line = vb.clientHeight * (1 - (parseFloat(el.style.getPropertyValue("--at")) || 0) / 100);
        el.classList.toggle("low", line - ((el.querySelector("ha-icon") as HTMLElement | null)?.offsetHeight ?? 0) - 4 < foot);
      });
      vb.querySelectorAll<HTMLElement>(".vnum, .vbtn, .vdet, .mark").forEach((el) => el.classList.toggle("on-fill", covered(el)));
    }
  }

  protected override validateConfig(c: BlindConfig) {
    if (!c.entity) throw new Error("Set `entity` (a cover)");
    return c;
  }

  protected watchedEntities(c: BlindConfig) {
    return [c.entity, c.pause ?? ""];
  }

  private _unwidth?: () => void;

  override connectedCallback() {
    super.connectedCallback();
    // its width (core/width): tiny – a standing-up card too narrow for two bars keeps the position's alone
    this._unwidth = watchWidth(this, { tiny: 100 });
    // standing up: a one-bar card (a desk) as wide a bar as the blinds' slats beside it – kept so as they resize
    this._offEnter = onEnter(this, (d) => this._enterBars(d + 300));
    sizeWatch.observe(this);
    // the pause ring counts down by the minute
    this._tick = window.setInterval(() => this._config?.pause && this.requestUpdate(), 30000);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this._unwidth?.();
    this._offEnter?.();
    clearTimeout(this._comesTimer);
    clearTimeout(this._meetTo);
    this._aimed = this._meeting = undefined;
    this._comes = undefined;
    this._stillTo.forEach((t) => clearTimeout(t));
    clearInterval(this._tick);
    sizeWatch.unobserve(this);
  }

  /** What it is: as set, else by the entity – gates by their class, blinds by their tilt. */
  private _kind(): Kind {
    const c = this._config;
    if (c.kind && c.kind !== "auto") return c.kind;
    // a number (a desk's height, number / input_number): up and down in its own units
    if (/^(input_)?number\./.test(c.entity ?? "")) return "desk";
    const a = this._hass?.states[c.entity]?.attributes ?? {};
    if (GATES.includes(a.device_class)) return "gate";
    const f = a.supported_features;
    // tilts of its own or slats asked for: a blind, even if the entity doesn't tilt (scripts do)
    const tilt = !!c.tilts?.length || c.slats === "full" || c.slats === "bar" || a.current_tilt_position !== undefined || (typeof f === "number" && (f & TILT) !== 0);
    return tilt ? "blind" : "roller";
  }

  /** A cover feature; an entity without supported_features is taken to have it. */
  private _can(feature: number, attr?: string): boolean {
    if (this._kind() === "desk") return feature === SET_POSITION;
    const a = this._hass?.states[this._config.entity]?.attributes ?? {};
    if (typeof a.supported_features === "number") return (a.supported_features & feature) !== 0;
    return attr ? a[attr] !== undefined : true;
  }

  private _value(bar: Bar): number | undefined {
    const st = this._hass?.states[this._config.entity];
    if (this._kind() === "desk") {
      if (bar !== "pos") return undefined;
      const v = Number(st?.state);
      return Number.isFinite(v) ? Math.round(this._deskPct(v) * 10) / 10 : undefined;
    }
    const raw = bar === "pos" ? st?.attributes.current_position : st?.attributes.current_tilt_position;
    // only open / closed: up or down all the way
    if (bar === "pos" && raw === undefined) return st?.state === "open" ? 100 : st?.state === "closed" ? 0 : undefined;
    const v = Number(raw);
    return Number.isFinite(v) ? v : undefined;
  }

  /** A desk's range: the number's min, max and step. */
  private _range() {
    const a = this._hass?.states[this._config.entity]?.attributes ?? {};
    const min = Number(a.min ?? 0);
    const max = Number(a.max ?? 100);
    return { min, max: max > min ? max : min + 1, step: Number(a.step ?? 1) || 1 };
  }
  /** A desk: its value at a place of its range (0–100) and back. */
  /** Standing up, the round button covers the bar's foot: the range starts above it (as a % of the
   *  bar) – the lowest height reaches the button's top, a saved place low down (sitting) shows over it. */
  private _deskOff = 0;
  private _deskAt(pct: number) {
    const r = this._range();
    const o = this._deskOff;
    const f = Math.min(1, Math.max(0, (pct - o) / (100 - o)));
    const v = Math.round((r.min + f * (r.max - r.min)) / r.step) * r.step;
    return Math.round(Math.min(r.max, Math.max(r.min, v)) * 1000) / 1000;
  }
  private _deskPct(v: number) {
    const r = this._range();
    const o = this._deskOff;
    return o + (100 - o) * Math.min(1, Math.max(0, (v - r.min) / (r.max - r.min)));
  }
  /** The button's share of the standing-up desk bar (its top above the bar's foot), kept as the card resizes. */
  private _measureDeskOff() {
    let off = 0;
    if (this._kind() === "desk" && this._config.layout === "vertical") {
      const bar = this.renderRoot.querySelector<HTMLElement>(".vbar.pos");
      const btn = bar?.querySelector<HTMLElement>(".vbtn");
      if (bar && btn && bar.offsetHeight) off = Math.round(((bar.offsetHeight - btn.offsetTop) / bar.offsetHeight) * 1000) / 10;
    }
    if (Math.abs(off - this._deskOff) > 0.3) {
      this._deskOff = off;
      this.requestUpdate();
    }
  }
  /** A desk's saved places (positions, in its units) on its range, 0–100. */
  private _detents(): { c: Choice; pct: number }[] {
    if (this._kind() !== "desk") return [];
    return (this._config.positions ?? []).filter((p) => typeof p.value === "number").map((p) => ({ c: p, pct: this._deskPct(p.value!) }));
  }

  /** On its way: as the cover says, or towards a position sent and not reached yet. */
  private _motion(): "opening" | "closing" | undefined {
    const st = this._hass?.states[this._config.entity];
    if (st?.state === "opening" || st?.state === "closing") return st.state;
    const sent = this._sent.get("pos");
    const real = this._value("pos");
    if (!sent || real === undefined || Date.now() > sent.until || Math.abs(real - sent.v) <= 2) return undefined;
    return sent.v > real ? "opening" : "closing";
  }

  /** A position: set, or – a cover that only opens and closes – opened or closed. */
  private _move(position: number) {
    const id = this._config.entity;
    this._sent.set("pos", { v: position, until: Date.now() + 90000 });
    if (this._kind() === "desk") {
      const d = (id ?? "").split(".")[0];
      this._hass?.callService(d, "set_value", { entity_id: id, value: this._deskAt(position) });
      this.requestUpdate();
      return;
    }
    if (this._can(SET_POSITION, "current_position")) this._hass?.callService("cover", "set_cover_position", { entity_id: id, position });
    else this._hass?.callService("cover", position >= 50 ? "open_cover" : "close_cover", { entity_id: id });
    this.requestUpdate();
  }

  /** Up or down (a gate: open or closed), the end the cover is not at; is it at the open end now? */
  private _atOpenEnd() {
    const pos = this._value("pos") ?? 0;
    const k = this._kind();
    return k === "gate" ? pos > 1 : k === "desk" ? pos > this._deskOff + 1 : pos >= 99;
  }

  /** The button on the bar: stop while it moves, else all the way to the other end. */
  private _iconTap() {
    if (this._motion() && this._can(STOP)) return this._stop();
    const dets = this._detents();
    if (dets.length) {
      // a desk: on to its next saved place (sitting → standing → sitting)
      const pos = this._value("pos") ?? 0;
      const at = dets.findIndex((d) => Math.abs(d.pct - pos) <= 1.5);
      haptic("light");
      return this._move(dets[(at + 1) % dets.length].pct);
    }
    haptic("light");
    this._move(this._atOpenEnd() ? 0 : 100);
  }

  private _stop() {
    haptic("light");
    this._sent.delete("pos");
    this._hass?.callService("cover", "stop_cover", { entity_id: this._config.entity });
    this.requestUpdate();
  }

  private _choose(bar: Bar, c: Choice) {
    haptic("light");
    const id = this._config.entity;
    if (c.script) {
      this._hass?.callService("script", "turn_on", { entity_id: c.script });
      return;
    }
    if (c.value === undefined) return;
    if (bar === "pos") return this._move(this._kind() === "desk" ? this._deskPct(c.value) : c.value);
    this._sent.set(bar, { v: c.value, until: Date.now() + 90000 });
    this._hass?.callService("cover", "set_cover_tilt_position", { entity_id: id, tilt_position: c.value });
    this.requestUpdate();
  }

  /** The time left of the automation's pause (0–1), or undefined when it isn't paused. */
  private _pauseLeft(): number | undefined {
    const st = this._config.pause ? this._hass?.states[this._config.pause] : undefined;
    if (st?.state !== "on") return undefined;
    const dur = (this._config.pause_duration ?? 3600) * 1000;
    const since = Date.parse(st.last_changed);
    return Math.max(0, Math.min(1, 1 - (Date.now() - since) / dur));
  }

  /** layout: bars – a drag begun on one of the bar's buttons moves it from where it is (on a narrow bar there is
   *  hardly anything else to take hold of); a mere press stays the button's. */
  private _pulled?: { x: number; y: number; from: number; on: boolean };
  private _tow(e: PointerEvent, now: number) {
    const el = e.currentTarget as HTMLElement;
    if (e.type === "pointerdown") {
      this._pulled = undefined;
      if (!(e.target as Element).closest?.(".btn, .btns, .tune")) return this._slide("pos", e);
      if (e.button === 0) this._pulled = { x: e.clientX, y: e.clientY, from: now, on: false };
      return;
    }
    const p = this._pulled;
    if (!p) return this._slide("pos", e);
    const [dx, dy] = [Math.abs(e.clientX - p.x), Math.abs(e.clientY - p.y)];
    const over = e.type === "pointerup" || e.type === "pointercancel";
    if (!p.on) {
      if (over) this._pulled = undefined;
      if (over || !(e.buttons & 1) || dx <= 10 || dx <= dy) return;
      p.on = true;
      el.setPointerCapture(e.pointerId);
      this._drag = { bar: "pos", v: p.from };
    }
    this._slide("pos", e);
    // (the click that follows is no press of the button)
    if (over) setTimeout(() => (this._pulled = undefined));
  }
  /** A button on the bar: pressed, not dragged. */
  private _press = (run: () => void) => () => {
    if (!this._pulled?.on) run();
  };

  /** A bar: the value follows the finger; a tap or the release sends it. */
  private _slide(bar: Bar, e: PointerEvent) {
    const el = e.currentTarget as HTMLElement;
    const r = el.getBoundingClientRect();
    // standing up (layout: vertical): the position bar from the top, as the blind comes down; the slats from the bottom
    const y = (e.clientY - r.top) / r.height;
    const up = this._kind() === "gate" || this._kind() === "desk";
    const raw = this._config.layout === "vertical" ? (bar === "pos" && !up ? y : 1 - y) : (e.clientX - r.left) / r.width;
    const lying = this._config.layout !== "vertical";
    // with marks the finger, the marks and the fill's end agree: a bar with a button fills from past it
    const btn = lying && bar === "pos" && this._config.show_icon !== false ? (el.querySelector<HTMLElement>(".btn")?.offsetWidth ?? 0) + 8 : 0;
    const magnetic = this._magnetic(bar);
    const at0 = btn && (this._ticked(bar) || magnetic) ? (e.clientX - r.left - btn) / (r.width - btn || 1) : raw;
    const tow = bar === "pos" && this._pulled?.on ? this._pulled : undefined;
    let v = Math.min(1, Math.max(0, tow ? tow.from + (e.clientX - tow.x) / (r.width - btn || 1) : at0));
    if (magnetic) {
      // the quick choices are magnets, each one's pull short of the next one's
      const len = lying ? r.width - btn : r.height;
      const marks = this._marks(bar);
      const at = marks.find((p) => Math.abs(p - v) * len < Math.min(9, Math.min(1, ...marks.filter((q) => q !== p).map((q) => Math.abs(q - p))) * len * 0.3));
      if (at !== undefined) {
        if (e.type === "pointermove" && this._drag && this._drag.v !== at) haptic("selection");
        v = at;
      }
    }
    // a desk's saved place: the bar holds there as it passes, with a tick
    const near = bar === "pos" && magnetic ? this._detents().find((d) => Math.abs(d.pct / 100 - v) < 0.04) : undefined;
    if (near) {
      if (e.type === "pointermove" && this._drag?.v !== near.pct / 100) haptic("selection");
      v = near.pct / 100;
    }
    if (e.type === "pointerdown") {
      el.setPointerCapture(e.pointerId);
      this._drag = { bar, v };
      return;
    }
    if (this._drag?.bar !== bar) return;
    if (e.type === "pointermove") {
      this._drag = { bar, v };
      return;
    }
    this._drag = undefined;
    if (e.type === "pointercancel") return;
    // (a cover takes whole per cents)
    const pct = this._kind() === "desk" ? Math.round(this._fromBar(bar, v) * 1000) / 10 : Math.round(this._fromBar(bar, v) * 100);
    haptic("light");
    if (bar === "pos") return this._move(pct);
    this._sent.set(bar, { v: pct, until: Date.now() + 90000 });
    this._hass?.callService("cover", "set_cover_tilt_position", { entity_id: this._config.entity, tilt_position: pct });
  }

  /** The value at a point of a bar (0–1): a blind's position bar fills as far as it is down (100 − position), a gate's as far as it is open. */
  private _fromBar(bar: Bar, v: number) {
    return bar === "pos" && this._kind() !== "gate" && this._kind() !== "desk" ? 1 - v : v;
  }

  /** What a value shows now: dragged, sent (until the blind reports it) or reported. */
  private _shown(bar: Bar): number | undefined {
    const real = this._value(bar);
    const sent = this._sent.get(bar);
    if (sent && (Date.now() > sent.until || (real !== undefined && Math.abs(real - sent.v) <= 2))) this._sent.delete(bar);
    if (this._drag?.bar === bar) return this._kind() === "desk" ? Math.round(this._fromBar(bar, this._drag.v) * 1000) / 10 : Math.round(this._fromBar(bar, this._drag.v) * 100);
    // the position: always where the blind is – where it is going shows as the target (_target)
    if (bar === "pos" && real !== undefined) return real;
    return this._sent.get(bar)?.v ?? real;
  }

  private _aimed?: { back: boolean };
  private _meeting?: { back: boolean };
  private _meetTo = 0;
  /** The target just reached (which way it was), for as long as the fill glides to it. */
  private _meets(aim: number | undefined, amount: number) {
    if (aim !== undefined) {
      clearTimeout(this._meetTo);
      this._meeting = undefined;
      this._aimed = this._drag ? undefined : { back: aim <= amount };
    } else if (this._aimed) {
      this._meeting = this._aimed;
      this._aimed = undefined;
      this._meetTo = window.setTimeout(() => ((this._meeting = undefined), this.requestUpdate()), 650);
    }
    return this._meeting;
  }

  /** Where a position sent is taking the blind, while it is not there yet (the bar's target). */
  private _target(): number | undefined {
    // dragged: where the finger is shows as the target too – the fill stays where the blind (the desk) is
    if (this._drag?.bar === "pos") return this._shown("pos");
    if (!this._motion()) return undefined;
    return this._sent.get("pos")?.v;
  }

  protected override render() {
    const c = this._config;
    const hass = this._hass;
    if (!c || !hass) return nothing;
    const st = hass.states[c.entity];
    if (!st) return html`<div class="frame surface"><span class="name">${c.entity}?</span></div>`;
    const kind = this._kind();
    const desk = kind === "desk";
    // a desk fills from the bottom as a gate does: as high as it stands
    const gate = kind === "gate" || desk;
    const motion = this._motion();
    // (a fill in the accent takes the button with it, unless that has a colour of its own)
    const onColor = c.active_color ?? (c.fill_tone === "accent" ? withAccent(undefined, "#2e9bd6")! : "orange");
    const tone = this._tone();
    const left = this._pauseLeft();
    const pos = this._shown("pos");
    const tilt = this._shown("tilt");
    // a garage door goes up and down, the others open sideways
    const garage = st.attributes.device_class === "garage";
    const positions =
      c.positions ??
      (gate
        ? [
            { name: tr("Close"), icon: garage ? "mdi:chevron-down" : "mdi:arrow-collapse-horizontal", value: 0 },
            { name: tr("cover.open"), icon: garage ? "mdi:chevron-up" : "mdi:arrow-expand-horizontal", value: 100 },
          ]
        : [
            { name: tr("Up"), icon: "mdi:chevron-up", value: 100 },
            { name: tr("Down"), icon: "mdi:chevron-down", value: 0 },
          ]);
    // only open / close: the bar shows the state, the buttons move it
    const slider = this._can(SET_POSITION, "current_position");
    const canStop = this._can(STOP);
    // the slats drawn as the tilt sets them; a script's (no value) by its place: first shut, last open
    const tilts = (c.tilts ?? defaultTilts()).map((t, i, all) => ({
      ...t,
      deg: tiltDeg(typeof t.value === "number" ? t.value : (i / Math.max(1, all.length - 1)) * 100),
    }));
    // percent_only: numbers, not words (a cover that only opens and closes keeps its words: it has no number)
    const pctOnly = c.percent_only === true;
    const posText =
      pos === undefined
        ? "–"
        : desk
          ? `${this._deskAt(pos).toLocaleString(locale())}${st.attributes.unit_of_measurement ? ` ${st.attributes.unit_of_measurement}` : ""}`
        : pctOnly && slider
          ? `${pos} %`
          : pos >= 99
            ? tr("cover.is_open")
            : pos <= 1
              ? tr("cover.is_closed")
              : `${tr("Partially open")} · ${pos} %`;
    const motionText = motion && this._drag?.bar !== "pos" && !desk && !(pctOnly && slider) ? (gate ? tr(motion === "closing" ? "cover.closing" : "cover.opening") : tr(motion === "closing" ? "Closing" : "Opening")) : "";
    const R = 15;
    const C = 2 * Math.PI * R;
    const down = (pos ?? 100) < 99;
    // how much of the bar is filled: a blind as far as it is down, a gate as far as it is open
    // (dragged on the bar: the finger is the target, the fill stays where the blind is – it only goes there)
    const at = this._drag?.bar === "pos" ? (this._value("pos") ?? pos) : pos;
    const amount = gate ? (at ?? 0) : 100 - (at ?? 100);
    const lit = amount > 1;
    // on its way to a position set on the bar: that position, from the bar's start, uncoloured
    const target = this._target();
    const aim = target === undefined ? undefined : gate ? target : 100 - target;
    // got there: the target stays until the fill, still gliding, has covered it (both end where the cover stopped)
    const meets = this._meets(aim, amount);
    const targetAmount = aim ?? (meets ? amount : undefined);
    const drawer = kind === "blind" && c.slats !== "none" && !this._aside();
    const aside = this._aside() || (drawer && this._folded);
    // the tilt in words (Home Assistant: 100 = slats open, flat; 0 = shut); pulled up they're packed
    const tiltText =
      tilt === undefined
        ? "–"
        : !down && this._drag?.bar !== "tilt"
          ? "–"
          : pctOnly
            ? `${tilt} %`
            : tilt >= 90
            ? tr("cover.is_open")
            : tilt <= 10
              ? tr("cover.is_closed")
              : `${tr("Partially open")} · ${tilt} %`;
    // up / down on the bar: the lights' quiet round mode buttons
    // where it is going: ahead of the fill, or – going back – the part of the fill it will leave
    const heading = (cls: string) =>
      slider && targetAmount !== undefined
        ? html`<i class="${cls} ${(meets ? meets.back : targetAmount <= amount) ? "back" : ""} ${has(c.target_color) ? "own" : ""}" style=${has(c.target_color) ? `--going:${cssColor(c.target_color)}` : ""}></i>`
        : nothing;
    // (their round as the appliance card's bar buttons; a material picked draws its own)
    const modeMat = part(c.positions_glass, c.choices_color, "flat");
    // a quick position without an icon: the blind as it hangs there
    const hangs = (ch: Choice) => !ch.icon && typeof ch.value === "number" && (kind === "blind" || kind === "roller");
    // up and down stay side by side: a place on the way is a mark on the bar, anything else goes before them
    const arrows = kind === "blind" || kind === "roller";
    const end = (ch: Choice) => !ch.script && (ch.value === 0 || ch.value === 100);
    const shownPositions = arrows ? [...positions.filter((p) => !end(p) && !(slider && this._ticked("pos") && this._midway(p))), ...positions.filter(end)] : positions;
    const modeBtn = (bar: Bar, ch: Choice) => html`<button class="mode ${modeMat?.cls ?? "disc"}" style=${modeMat?.style ?? ""} title=${ch.name ?? ""} aria-label=${ch.name ?? ""} @click=${this._press(() => this._choose(bar, ch))}>
      ${hangs(ch) ? blindGlyph(ch.value!) : html`<ha-icon .icon=${ch.icon ?? "mdi:circle-small"}></ha-icon>`}
    </button>`;
    const btn = (bar: Bar, ch: Choice & { deg?: number }) => {
      const real = this._value(bar);
      const cur = ch.value !== undefined && real !== undefined && Math.abs(real - ch.value) <= 2;
      return html`<button class="round side mat-${c.tilts_glass ?? "dark"} ${c.tilts_glass ? "" : "auto"} ${has(c.choices_color) ? "tinted" : ""} ${cur ? "cur" : ""}" style=${matTint(c.choices_color)} title=${ch.name ?? ""} aria-label=${ch.name ?? ""} @click=${() => this._choose(bar, ch)}>
        ${ch.deg !== undefined && !ch.icon ? slats(ch.deg) : html`<ha-icon .icon=${ch.icon ?? "mdi:circle-small"}></ha-icon>`}
      </button>`;
    };
    // layout: vertical – both under the bars, one look
    const quick = (bar: Bar, ch: Choice & { deg?: number }, m?: Material) => {
      const real = this._value(bar);
      const want = ch.value !== undefined && bar === "pos" && desk ? this._deskPct(ch.value) : ch.value;
      const cur = want !== undefined && real !== undefined && Math.abs(real - want) <= 2;
      return html`<button class="round side ${m ? `mat-${m}` : "auto"} ${has(c.choices_color) ? "tinted" : ""} ${cur ? "cur" : ""}" style=${matTint(c.choices_color)} title=${ch.name ?? ""} aria-label=${ch.name ?? ""} aria-pressed=${cur ? "true" : "false"} @click=${() => this._choose(bar, ch)}>
        ${ch.deg !== undefined && !ch.icon ? slats(ch.deg) : bar === "pos" && hangs(ch) ? blindGlyph(ch.value!) : html`<ha-icon .icon=${ch.icon ?? "mdi:circle-small"}></ha-icon>`}
      </button>`;
    };
    // (liquid glass drawn by WebGL bends the card's colour, as the light card's bars)
    const gl = (m: Material | undefined, color: string | undefined, def: Material) => (m === "liquid-gl" || m === "dark-liquid-gl" ? liqPart(m, color) : part(m, color, def));
    const bar = gl(c.bar_glass, c.bar_color, "frosted");
    const slatsMat = gl(c.slats_glass, c.slats_color, "flat");
    const tray = part(c.tray_glass, c.tray_color, "flat");
    const icon = this._icon(lit, onColor);
    const blinks = motion || (desk && this._deskDir) ? "moving" : "";
    const gateIcon = GATE_ICONS[st.attributes.device_class] ?? ["glass:blind", "glass:blind-open"];
    const slide = (bar: Bar) => (e: PointerEvent) => this._slide(bar, e);
    const frameStyle = `--c-on:${cssColor(onColor) ?? "transparent"};--fill:${tone ?? "var(--c-on)"};--c-pause:${cssColor(c.pause_color ?? onColor) ?? "transparent"}`;
    const pauseBtn =
      c.pause && !c.hide_pause
        ? html`<button
            class="round pause mat-${c.pause_glass ?? "dark"} ${left !== undefined ? "on" : ""}"
            style=${matTint(c.pause_button_color)}
            title=${left !== undefined
              ? tr("Automation paused for {n} more min – tap to resume", { n: Math.ceil((left * (c.pause_duration ?? 3600)) / 60) })
              : tr("Pause the automation")}
            @click=${() => (haptic("light"), hass.callService("switch", "toggle", { entity_id: c.pause }))}
          >
            ${left !== undefined
              ? svg`<svg class="ring" viewBox="0 0 36 36" aria-hidden="true">
                  <circle cx="18" cy="18" r=${R} class="track"></circle>
                  <circle cx="18" cy="18" r=${R} class="left" stroke-dasharray="${C * left} ${C}"></circle>
                </svg>`
              : nothing}
            <ha-icon icon=${left !== undefined ? "mdi:play" : "mdi:pause"}></ha-icon>
          </button>`
        : nothing;
    // layout: vertical – the bars standing up as the player's volume: filled from the bottom (the
    // blind as far as it is open, the slats as open as they are), the number at the top, a round
    // button at the foot; the card in its own colour
    if (c.layout === "vertical") {
      const showTilt = drawer && c.slats !== "none";
      const tiltIdle = !down && this._drag?.bar !== "tilt";
      const words = pos === undefined ? "–" : pos >= 99 ? tr("cover.is_open") : pos <= 1 ? tr("cover.is_closed") : tr("Partially open");
      // a desk: its saved place by name (Sitting), else its height
      const dets = this._detents();
      const unit = st.attributes.unit_of_measurement ?? "";
      const deskVal = pos === undefined ? "–" : this._deskAt(pos).toLocaleString(locale());
      const atDet = pos === undefined ? undefined : dets.find((d) => Math.abs(d.pct - pos) <= 1.5);
      const sub = desk ? (this._deskDir ? tr(this._deskDir > 0 ? "Raising" : "Lowering") : (atDet?.c.name ?? `${deskVal}${unit ? ` ${unit}` : ""}`)) : motion && motionText ? motionText : pctOnly && slider && pos !== undefined ? `${pos}` : words;
      const card = has(c.color) ? c.color : undefined;
      const ink = !!card && darkInk(this, cssColor(card) ?? card);
      // a pale level (fill_style / fill_strength) in place of the full one
      const pale = c.fill_style || c.fill_strength !== undefined ? `pale fill-${c.fill_style ?? "solid"}` : "";
      const paleA = pale ? `--fill-a:${c.fill_strength ?? 34};` : "";
      const vpart = gl;
      const btns = vpart(c.buttons_glass, c.buttons_color, "frosted");
      const vbarM = vpart(c.bar_glass, c.bar_color, "frosted");
      const vslatsM = vpart(c.slats_glass, c.slats_color, "flat");
      const noTitle = c.show_title === false || (c.show_name === false && c.show_state === false);
      const stopPress = (e: Event) => e.stopPropagation();
      const tiltTap = () => this._choose("tilt", { value: (tilt ?? 0) >= 50 ? 0 : 100 });
      // the level in the dashboard's accent (the dock's active colour) unless a colour is set
      const vfill = tone ? tone : c.active_color ? cssColor(c.active_color) : `var(--glass-accent, ${cssColor(onColor)})`;
      return html`<div
        class="frame surface vert ${card ? "toned" : ""} ${ink ? "ink-dark" : ""} ${this._comes ? `comes-${this._comes}` : ""}"
        style="${frameStyle};--fill:${vfill};${card ? `--tone:${cssColor(card)}` : ""}"
      >
        ${card ? html`<i class="tone"></i>` : nothing}${this._under.canvas}
        ${noTitle && !pauseBtn
          ? nothing
          : html`<div class="title ${noTitle ? "bare" : ""}">
              ${noTitle
                ? nothing
                : html`<span class="tt">
                    ${c.show_name === false ? nothing : html`<span class="name">${c.name ?? st.attributes.friendly_name ?? c.entity}</span>`}
                    ${c.show_state === false ? nothing : html`<span class="sub">${sub}</span>`}
                  </span>`}
              ${pauseBtn}
            </div>`}
        <div class="vbars ${showTilt ? "" : "solo"}">
          <div
            class="vbar pos ${pale} ${gate ? "gate" : ""} ${showTilt ? "" : "solo"} ${vbarM ? vbarM.cls : ""} ${slider ? "" : "fixed"} ${this._drag?.bar === "pos" ? "drag" : ""}"
            style="${vbarM ? `${vbarM.style};` : ""}${paleA}--pct:${this._comes === "wait" ? 0 : amount};--tgt:${targetAmount ?? 0}"
            role=${slider ? "slider" : "group"}
            aria-orientation="vertical"
            aria-label=${tr("Position")}
            aria-valuenow=${slider ? amount : nothing}
            @pointerdown=${slider ? slide("pos") : nothing}
            @pointermove=${slider ? slide("pos") : nothing}
            @pointerup=${slider ? slide("pos") : nothing}
            @pointercancel=${slider ? slide("pos") : nothing}
          >
            <i class="vfill"></i>${heading("vtarget")}${slider ? this._ticks("pos") : nothing}
            ${dets.map(
              (d) => html`<button
                class="vdet ${atDet === d ? "at" : ""}"
                style="--at:${d.pct}"
                title=${d.c.name ?? ""}
                aria-label=${d.c.name ?? ""}
                @pointerdown=${stopPress}
                @click=${(e: Event) => (e.stopPropagation(), this._choose("pos", d.c))}
              >
                ${d.c.icon ? html`<ha-icon .icon=${d.c.icon}></ha-icon>` : nothing}<i class="vhandle" style=${has(c.tick_color) ? `background:${cssColor(c.tick_color)}` : ""}></i>
              </button>`,
            )}
            <span class="vnum">${pos === undefined ? "–" : desk ? deskVal : !slider ? "" : this.hasAttribute("bare") ? `${Math.round(pos)} %` : Math.round(amount)}</span>
            ${c.show_icon === false
              ? nothing
              : html`<button
                  class="vbtn ${btns ? btns.cls : ""} ${blinks}"
                  style=${btns ? btns.style : ""}
                  title=${motion && canStop ? tr("Stop") : this._atOpenEnd() ? (gate ? tr("Close") : tr("Down")) : gate ? tr("cover.open") : tr("Up")}
                  aria-label=${motion && canStop ? tr("Stop") : this._atOpenEnd() ? (gate ? tr("Close") : tr("Down")) : gate ? tr("cover.open") : tr("Up")}
                  @pointerdown=${stopPress}
                  @click=${(e: Event) => (e.stopPropagation(), this._iconTap())}
                >
                  ${motion && canStop
                    ? html`<ha-icon .icon=${"mdi:stop"}></ha-icon>`
                    : desk
                      ? html`<ha-icon .icon=${c.icon ?? "mdi:desk"}></ha-icon>`
                    : gate
                      ? html`<ha-icon .icon=${gateIcon[(pos ?? 0) > 1 || motion ? 1 : 0]}></ha-icon>`
                      : html`<ha-icon .icon=${amount >= 99 ? "mdi:blinds-horizontal-closed" : "mdi:blinds-horizontal"}></ha-icon>`}
                </button>`}
          </div>
          ${showTilt
            ? html`<div
                class="vbar tilt ${pale} ${vslatsM ? vslatsM.cls : ""} ${this._drag?.bar === "tilt" ? "drag" : ""} ${tiltIdle ? "idle" : ""}"
                style="${vslatsM ? `${vslatsM.style};` : ""}${paleA}--pct:${tiltIdle || this._comes === "wait" ? 0 : (tilt ?? 0)}"
                role="slider"
                aria-orientation="vertical"
                aria-label=${tr("Slats")}
                aria-valuenow=${tilt ?? 0}
                title=${`${tr("Slats")} · ${tiltText}`}
                @pointerdown=${slide("tilt")}
                @pointermove=${slide("tilt")}
                @pointerup=${slide("tilt")}
                @pointercancel=${slide("tilt")}
              >
                <i class="vfill"></i>${tiltIdle ? nothing : this._ticks("tilt")}
                <span class="vnum">${tilt === undefined || tiltIdle ? "–" : this.hasAttribute("bare") ? `${tilt} %` : tilt}</span>
                <button
                  class="vbtn ${btns ? btns.cls : ""}"
                  style=${btns ? btns.style : ""}
                  title=${tr("Slats")}
                  aria-label=${tr("Slats")}
                  ?disabled=${tiltIdle}
                  @pointerdown=${stopPress}
                  @click=${(e: Event) => (e.stopPropagation(), tiltTap())}
                >
                  ${slats(tiltDeg(tiltIdle || (tilt ?? 0) > 10 ? 100 : 0))}
                </button>
              </div>`
            : nothing}
        </div>
        ${c.show_choices
          ? html`<div class="vchoices">
              ${c.show_positions === false || (desk && !c.positions?.length) ? nothing : html`<span>${shownPositions.map((p) => quick("pos", p, c.positions_glass))}</span>`}
              ${showTilt && c.slats !== "bar" ? html`<span>${tilts.map((t) => quick("tilt", t, c.tilts_glass))}</span>` : nothing}
            </div>`
          : nothing}
      </div>`;
    }
    const tow = (e: PointerEvent) => this._tow(e, (targetAmount ?? amount) / 100);
    const tune = part(c.settings_glass, c.settings_color, "flat");
    return html`<div class="frame surface ${this._comes ? `comes-${this._comes}` : ""}" style="--c-on:${cssColor(onColor) ?? "transparent"};--fill:${tone ?? "var(--c-on)"};--c-pause:${cssColor(c.pause_color ?? onColor) ?? "transparent"}">
      ${this._under.canvas}
      ${c.show_title === false && !(c.pause && !c.hide_pause)
        ? nothing
        : html`<div class="title ${c.show_title === false ? "bare" : ""}">
        ${c.show_title === false
          ? nothing
          : html`${c.icon && !desk ? html`<ha-icon class="ricon" .icon=${c.icon}></ha-icon>` : nothing}
              <span class="tt">
                <span class="name">${c.name ?? st.attributes.friendly_name ?? c.entity}</span>
                ${c.show_state === false ? nothing : html`<span class="sub ${c.show_bar_text === false ? "always" : "narrow-only"}"
                  >${motion && motionText
                    ? html`<span class="word">${motionText}${slider && pos !== undefined ? " · " : ""}</span>${slider && pos !== undefined ? `${pos} %` : ""}`
                    : slider && !desk && !pctOnly && pos !== undefined && pos > 1 && pos < 99
                      ? html`<span class="word">${tr("Partially open")} · </span>${pos} %`
                      : posText}</span
                >`}
              </span>`}
        ${c.pause && !c.hide_pause
          ? html`<button
              class="round pause mat-${c.pause_glass ?? "dark"} ${left !== undefined ? "on" : ""}"
              style=${matTint(c.pause_button_color)}
              title=${left !== undefined
                ? tr("Automation paused for {n} more min – tap to resume", { n: Math.ceil((left * (c.pause_duration ?? 3600)) / 60) })
                : tr("Pause the automation")}
              @click=${() => (haptic("light"), hass.callService("switch", "toggle", { entity_id: c.pause }))}
            >
              ${left !== undefined
                ? svg`<svg class="ring" viewBox="0 0 36 36" aria-hidden="true">
                    <circle cx="18" cy="18" r=${R} class="track"></circle>
                    <circle cx="18" cy="18" r=${R} class="left" stroke-dasharray="${C * left} ${C}"></circle>
                  </svg>`
                : nothing}
              <ha-icon icon=${left !== undefined ? "mdi:play" : "mdi:pause"}></ha-icon>
            </button>`
          : nothing}
      </div>`}
      <div class="ctl">
        <div
          class="bar lbar ${bar ? bar.cls : "control"} ${c.show_icon === false ? "no-icon" : ""} ${c.show_bar_text === false || c.show_state === false ? "no-text" : ""} ${aside ? "aside" : ""} ${slider ? "" : "fixed"} ${motion ? "moving" : ""} ${this._drag?.bar === "pos" ? "drag" : ""} ${lit ? "on" : ""} fill-${c.fill_style ?? "fade"}"
          style="${bar ? `${bar.style};` : ""}--pct:${this._comes === "wait" ? 0 : amount};--tgt:${targetAmount ?? 0};--fill-a:${c.fill_strength ?? 34}"
          role=${slider ? "slider" : "group"}
          aria-label=${tr("Position")}
          aria-valuenow=${slider ? (pos ?? 0) : nothing}
          @pointerdown=${slider ? tow : nothing}
          @pointermove=${slider ? tow : nothing}
          @pointerup=${slider ? tow : nothing}
          @pointercancel=${slider ? tow : nothing}
        >
          <i class="fill"></i>${heading("target")}${slider ? this._ticks("pos") : nothing}
          ${c.show_icon === false
            ? nothing
            : html`<div
                class="btn tap ${icon.cls} ${blinks}"
                style=${icon.style}
                role="button"
                tabindex="0"
                title=${motion && canStop ? tr("Stop") : this._atOpenEnd() ? (gate ? tr("Close") : tr("Down")) : gate ? tr("cover.open") : tr("Up")}
                @click=${this._press(() => this._iconTap())}
                @keydown=${(e: KeyboardEvent) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), this._iconTap())}
              >
                ${gate ? html`<ha-icon class="gicon" .icon=${desk ? (c.icon ?? "mdi:desk") : gateIcon[(pos ?? 0) > 1 || motion ? 1 : 0]}></ha-icon>` : blindGlyph(pos ?? 100)}
              </div>`}
          <span class="blabel"
            ><span class="wide-only">${motion && motionText ? `${motionText}${slider && pos !== undefined ? ` · ${pos} %` : ""}` : posText}</span
            ><span class="narrow-only">${pos === undefined ? "–" : slider && !desk ? `${pos} %` : posText}</span></span
          >
          <span class="btns"
            >${motion && canStop
              ? html`<button class="mode stop ${modeMat?.cls ?? "disc"}" style=${modeMat?.style ?? ""} title=${tr("Stop")} aria-label=${tr("Stop")} @click=${this._press(() => this._stop())}>
                  <ha-icon .icon=${"mdi:stop"}></ha-icon>
                </button>`
              : c.show_positions === false
                ? nothing
                : shownPositions.map((p) => modeBtn("pos", p))}</span
          >${aside
            ? html`<button class="mode tune ${tune?.cls ?? "disc"}" style=${tune?.style ?? ""} title=${tr("Slats")} aria-label=${tr("Slats")} @click=${this._press(() => (haptic("light"), this.openSidebar()))}>
                <ha-icon icon="mdi:tune-variant"></ha-icon>
              </button>`
            : nothing}
        </div>
        ${!drawer
          ? nothing
          : html`<div class="tray ${tray ? tray.cls : ""}" style=${tray ? tray.style : ""}>
          <div
            class="bar thin ${slatsMat ? slatsMat.cls : ""} ${this._drag?.bar === "tilt" ? "drag" : ""} ${!down && this._drag?.bar !== "tilt" ? "idle" : ""} fill-${c.fill_style ?? "fade"}"
            style="${slatsMat ? `${slatsMat.style};` : ""}--pct:${this._comes === "wait" ? 0 : (tilt ?? 0)};--fill-a:${c.fill_strength ?? 34}"
            role="slider"
            aria-label=${tr("Slats")}
            aria-valuenow=${tilt ?? 0}
            @pointerdown=${slide("tilt")}
            @pointermove=${slide("tilt")}
            @pointerup=${slide("tilt")}
            @pointercancel=${slide("tilt")}
          >
            <i class="fill"></i>${down ? this._ticks("tilt") : nothing}
            <span class="blabel">${tr("Slats")}</span>
            ${c.show_state === false ? nothing : html`<span class="bval">${tilt !== undefined && !pctOnly && tiltText.endsWith(`· ${tilt} %`) ? html`<span class="word">${tiltText.slice(0, -`${tilt} %`.length)}</span>${tilt} %` : tiltText}</span>`}
          </div>
          ${c.slats === "bar" ? nothing : html`<div class="tilts">${tilts.map((t) => btn("tilt", t))}</div>`}
        </div>`}
      </div>
    </div>`;
  }

  /** A symbol on a background picked for it: in its colour while that stands out there, else dark or white. */
  private _inkOn(bg: string | undefined, color: string): string {
    const [b, f] = [has(bg) ? cssColor(bg) : undefined, color].map((v) => (v ? parseRgba(resolveColor(this, `color-mix(in srgb, ${v} 100%, transparent)`) || "") : undefined));
    if (!b || !f) return color;
    const on: RGB = [b[0], b[1], b[2]];
    if (contrastOf([f[0], f[1], f[2]], on) >= 3) return color;
    return contrastOf([255, 255, 255], on) > contrastOf([28, 28, 30], on) * 0.8 ? "#fff" : "#1c1c1e";
  }

  /** The button on the bar: own material / backing / symbol colours (icon_*), else the control glass lit while down (a gate: open). */
  private _icon(down: boolean, color: string) {
    const c = this._config;
    const fill = down ? tint(color) : undefined;
    const accent = cssColor(color);
    const ownBg = !!c.icon_background;
    const lit = !!fill && !ownBg && c.switch_light !== "none";
    const glow = down && c.switch_light !== "none" && c.switch_glow !== false ? "glow" : "";
    // the symbol's colours: icons.icon / icon_on (core/card-parts)
    const onColor = c.icons?.icon_on?.color;
    const offColor = c.icons?.icon?.color;
    const sym = down ? (has(onColor) ? cssColor(onColor) : ownBg && accent ? this._inkOn(c.icon_background, accent) : undefined) : has(offColor) ? cssColor(offColor) : undefined;
    const bg = c.icon_background === "none" ? "transparent" : ownBg ? tint(c.icon_background) : undefined;
    const m = down ? c.icon_on_glass : c.icon_glass;
    if (m)
      return {
        cls: `mat mat-${m} ${lit ? "on" : ""} ${glow}`,
        style: `${ownBg ? (bg === "transparent" ? "" : `${matTint(c.icon_background)};`) : lit ? `${matTint(color, 70)};` : ""}${sym ? `color:${sym};` : ""}--glow:${accent}`,
      };
    return {
      cls: `control ${lit ? `active ${glow}` : ""} ${ownBg ? "own-bg" : ""} ${sym ? "own-fg" : ""}`,
      style: `${ownBg ? `--bg:${bg};${bg === "transparent" ? "" : `--sheen:${SHEEN};`}` : lit ? `--bg:${fill};--accent:${accent};` : ""}${sym ? `--fg:${sym};` : ""}--glow:${accent}`,
    };
  }

  static override styles = [
    GlassElement.styles,
    surface,
    control,
    liquidBar,
    css`
      /* as tall as its content; a grid with equal rows still stretches it (align: stretch) */
      :host {
        display: block;
        min-width: 0;
        container: blind / inline-size;
      }
      /* a narrow tile (two side by side on a phone): a tighter bar */
      .narrow-only {
        display: none;
      }
      /* the bar's text off (show_bar_text: false): the state under the name, the arrows to the right */
      .tt .sub.always {
        display: block;
      }
      .bar.lbar.no-text .blabel {
        display: none;
      }
      .bar.lbar .btns {
        margin-left: auto;
      }
      /* no button and no text: the arrows at the bar's two ends, their round matching its */
      .bar.lbar.no-icon.no-text {
        padding: 4px;
      }
      .bar.lbar.no-icon.no-text .btns {
        flex: 1;
        justify-content: space-between;
        padding: 0;
      }
      /* a very narrow tile (three in a row on a phone): no text on the bar – the state is under
         the name; with the button only the button (a tap goes up / down, the bar drags), without
         it the arrows at the two ends */
      @container blind (max-width: 190px) {
        :host .frame .bar.lbar .blabel {
          display: none;
        }
        :host .frame .bar.lbar:not(.no-icon) .btns {
          display: none;
        }
        :host .frame .bar.lbar.no-icon {
          padding: 4px;
          /* as tall as a bar with the button: a row of tiles stays even */
          min-height: calc(var(--btn) + 8px);
          box-sizing: border-box;
        }
        :host .frame .bar.lbar.no-icon .btns {
          flex: 1;
          min-width: 0;
          justify-content: space-between;
          padding: 0;
        }
        /* the two arrows at full size, each in its half of the bar against its end – where the
           bar is too short they overlap a little in the middle, never the bar's ends */
        :host .frame .bar.lbar.no-icon .btns {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
        }
        :host .frame .bar.lbar.no-icon .btns .mode {
          flex: none;
        }
        :host .frame .bar.lbar.no-icon .btns .mode:last-child:not(:first-child) {
          justify-self: end;
        }
        /* under the name: "29 %", not "Partially open · 29 %" – it wouldn't fit */
        :host .tt .sub .word {
          display: none;
        }
        /* the drawer: the slats' state alone on its bar, the tilts smaller */
        :host .frame .bar.thin .blabel {
          display: none;
        }
        :host .frame .bar.thin {
          justify-content: center;
          padding: 0 6px;
        }
        :host .frame .tray {
          padding-left: 4px;
          padding-right: 4px;
        }
        :host .frame .tilts {
          justify-content: space-between;
        }
      }
      /* a narrow tile (phones, two columns): the state under the name, the bar just the glyph and the arrows */
      @container blind (max-width: 230px) {
        .narrow-only {
          display: inline;
        }
        .tt .sub.narrow-only {
          display: block;
        }
        .wide-only {
          display: none;
        }
        .frame {
          padding: 10px;
        }
        .frame .bar.lbar {
          gap: 6px;
        }
        .frame .bar.lbar {
          gap: 4px;
        }
        .frame .mode {
          width: var(--btn);
          height: var(--btn);
        }

        /* the percentage after the glyph: small, never cut */
        .frame .blabel {
          font-size: 11px;
          overflow: visible;
          text-overflow: clip;
        }
        /* the room's name: a touch smaller */
        .frame .name {
          flex: none;
          font-size: 14px;
        }
        .frame .title {
          gap: 6px;
        }
        /* the state under the name: one line */
        .frame .tt .sub {
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .frame .bar.thin .blabel {
          display: inline;
          font-size: 13px;
        }
        .frame .bar.thin {
          padding: 0 10px;
        }
      }
      .frame {
        /* the bar and its round buttons as the appliance card's */
        --btn: var(--glass-light-button-size, calc(var(--glass-room-bar-height, 48px) - 8px));
        box-sizing: border-box;
        height: 100%;
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding: 12px 12px 14px;
        border-radius: var(--g-radius);
      }
      .title {
        display: flex;
        align-items: center;
        gap: 8px;
        min-height: 34px;
        padding: 0 2px 0 4px;
      }
      /* no title (show_title: false), only the pause button: on the right */
      .title.bare {
        justify-content: flex-end;
      }
      .name {
        flex: 1;
        min-width: 0;
        font-size: var(--glass-room-title-size, 15px);
        font-weight: 600;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .ricon {
        --mdc-icon-size: 18px;
        display: flex;
        color: var(--glass-accent-icon, var(--c-on));
      }
      /* round buttons in the title: stop while moving, the automation's pause */
      .round {
        position: relative;
        flex: none;
        width: 34px;
        height: 34px;
        padding: 0;
        border: 0;
        border-radius: 50%;
        display: grid;
        place-items: center;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        transition: transform 0.15s ease;
      }
      .round:active {
        transform: scale(0.9);
      }
      /* the pause button's ring track: visible on any material */
      .round.pause .ring .track {
        stroke: color-mix(in srgb, currentColor 22%, transparent);
      }
      .round ha-icon {
        --mdc-icon-size: 18px;
        display: flex;
      }
      .ring {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        transform: rotate(-90deg);
      }
      .ring circle {
        fill: none;
        stroke-width: 3;
      }
      .ring .track {
        stroke: rgba(255, 255, 255, 0.18);
      }
      .ring .left {
        stroke: var(--c-pause);
        stroke-linecap: round;
        transition: stroke-dasharray 0.6s ease;
      }
      .tt {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        line-height: 1.25;
      }
      .sub {
        font-size: 12px;
        font-weight: 500;
        color: var(--g-text-2);
        font-variant-numeric: tabular-nums;
      }
      .sub.pending {
        color: var(--c-on);
      }
      /* the position: a liquid glass bar as the lights', filled as far as the blind is down;
         up / down on it. The slats: a thinner bar and three tilts in the drawer under it */
      .ctl {
        display: flex;
        flex-direction: column;
      }
      .bar {
        position: relative;
        z-index: 1;
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 4px;
        border-radius: 999px;
        isolation: isolate;
        touch-action: none;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        user-select: none;
        -webkit-user-select: none;
      }
      /* (its end is a straight cut, as a standing bar's; only the bar itself rounds it) */
      .fill {
        position: absolute;
        inset: 0;
        z-index: -1;
        border-radius: inherit;
        background: linear-gradient(
          90deg,
          color-mix(in srgb, var(--fill, #ff9500) calc(var(--fill-a, 34) * 1%), transparent),
          color-mix(in srgb, var(--fill, #ff9500) calc(var(--fill-a, 34) * 0.65%), transparent)
        );
        clip-path: inset(0 calc(100% - (var(--btn) + 8px) - (100% - var(--btn) - 8px) * var(--pct) / 100) 0 0);
        transition:
          clip-path 0.6s cubic-bezier(0.3, 0.8, 0.3, 1),
          opacity 0.3s ease;
      }
      /* where it is going (a position set on the bar, not reached yet): from the bar's start to
         there, in the text's colour, faint – under the fill, which follows the blind */
      .target {
        position: absolute;
        inset: 0;
        z-index: -1;
        border-radius: inherit;
        background: color-mix(in srgb, var(--g-text, currentColor) 12%, transparent);
        clip-path: inset(0 calc(100% - (var(--btn) + 8px) - (100% - var(--btn) - 8px) * var(--tgt) / 100) 0 0);
        animation: target-in 0.25s ease;
      }
      .bar.no-icon .target {
        clip-path: inset(0 calc(100% - var(--tgt) * 1%) 0 0);
      }
      :is(.target, .vtarget).own {
        background: color-mix(in srgb, var(--going) 45%, transparent);
      }
      /* (ahead of the fill, from its end, which is straight there) */
      .target:not(.back) {
        clip-path: inset(0 calc(100% - (var(--btn) + 8px) - (100% - var(--btn) - 8px) * var(--tgt) / 100) 0 calc((var(--btn) + 8px) + (100% - var(--btn) - 8px) * var(--pct) / 100));
      }
      .bar.no-icon .target:not(.back) {
        clip-path: inset(0 calc(100% - var(--tgt) * 1%) 0 calc(var(--pct) * 1%));
      }
      /* going back: a veil over the part of the fill it will leave */
      :is(.target, .vtarget).back:not(.own) {
        --going-back: rgba(255, 255, 255, 0.45);
      }
      :host([dark]) :is(.target, .vtarget).back:not(.own) {
        --going-back: rgba(0, 0, 0, 0.35);
      }
      :is(.target, .vtarget).back.own {
        --going-back: color-mix(in srgb, var(--going) 45%, transparent);
      }
      .vtarget.back.back {
        background: var(--going-back);
      }
      /* (the fill's very shape, coloured only past the target: however short, its end is the fill's) */
      .target.back.back {
        --x0: calc((var(--btn) + 8px) + (100% - var(--btn) - 8px) * var(--tgt) / 100);
        background: linear-gradient(90deg, transparent var(--x0), var(--going-back) var(--x0));
        clip-path: inset(0 calc(100% - (var(--btn) + 8px) - (100% - var(--btn) - 8px) * var(--pct) / 100) 0 0);
      }
      .bar.no-icon .target.back.back {
        --x0: calc(var(--tgt) * 1%);
        clip-path: inset(0 calc(100% - var(--pct) * 1%) 0 0);
      }
      /* it gives way as the fill glides (dragged: at once) */
      .target {
        transition: clip-path 0.6s cubic-bezier(0.3, 0.8, 0.3, 1);
      }
      .vtarget {
        transition: height 0.6s cubic-bezier(0.3, 0.8, 0.3, 1), top 0.6s cubic-bezier(0.3, 0.8, 0.3, 1), bottom 0.6s cubic-bezier(0.3, 0.8, 0.3, 1);
      }
      .drag > :is(.target, .vtarget) {
        transition: none;
      }
      @media (prefers-reduced-motion: reduce) {
        :is(.target, .vtarget) {
          transition: none;
          animation: none;
        }
      }
      @keyframes target-in {
        from {
          opacity: 0;
        }
      }
      /* up: nothing to fill (as a light that's off) */
      .bar.lbar:not(.on) .fill {
        opacity: 0;
      }
      .bar.drag .fill {
        transition: none;
      }
      /* no button: the bar keeps its height, the fill runs from the very edge */
      .bar.no-icon {
        /* as tall as a bar with the button (the button + 4 px around it) */
        box-sizing: border-box;
        min-height: calc(var(--btn) + 8px);
        padding-left: 16px;
      }
      .bar.no-icon .fill {
        clip-path: inset(0 calc(100% - var(--pct) * 1%) 0 0);
      }
      /* fill_style: one even colour, a glow towards the value, or none */
      .bar.fill-solid .fill {
        background: color-mix(in srgb, var(--fill, #ff9500) calc(var(--fill-a, 34) * 1%), transparent);
      }
      .bar.fill-glow .fill {
        background: linear-gradient(
          90deg,
          color-mix(in srgb, var(--fill, #ff9500) calc(var(--fill-a, 34) * 0.4%), transparent),
          color-mix(in srgb, var(--fill, #ff9500) calc(var(--fill-a, 34) * 1.6%), transparent)
        );
      }
      .bar.fill-none .fill {
        display: none;
      }
      /* own materials: the shape the control glass would give */
      .bar.mat,
      .btn.mat {
        border-radius: 999px;
      }
      /* (the slats' bar has a ground of its own unless a material is picked) */
      .bar.thin.liq {
        background: none;
      }
      .tray.mat {
        border-radius: 0 0 22px 22px;
      }
      .btn.mat.glow {
        overflow: visible;
        box-shadow:
          0 0 10px 1px color-mix(in srgb, var(--glow) 55%, transparent),
          0 0 22px 5px color-mix(in srgb, var(--glow) 25%, transparent);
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
      .bicon {
        --mdc-icon-size: 20px;
        display: flex;
        color: var(--g-text-2);
      }
      .blabel {
        flex: 1;
        min-width: 0;
        font-size: 14px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .btns {
        display: flex;
        gap: 4px;
      }
      /* as the appliance card's round buttons on its bar */
      .mode {
        flex: none;
        width: min(var(--btn), var(--g-round));
        height: min(var(--btn), var(--g-round));
        padding: 0;
        border: 0;
        border-radius: 50%;
        background: none;
        color: var(--g-text-2);
        display: grid;
        place-items: center;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        transition: background 0.2s ease;
      }
      .mode.disc {
        color: var(--g-text);
        background: color-mix(in srgb, var(--g-text) 7%, transparent);
      }
      .bar.liq .mode.disc {
        background: color-mix(in srgb, #fff 24%, transparent);
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.35);
      }
      :host([dark]) .bar.liq .mode.disc {
        background: color-mix(in srgb, #fff 12%, transparent);
        box-shadow: inset 0 0 0 0.5px rgba(255, 255, 255, 0.14);
      }
      .mode:active {
        background: color-mix(in srgb, var(--g-text) 12%, transparent);
      }
      .mode .glyph {
        width: 20px;
        height: 20px;
      }
      .mode ha-icon {
        --mdc-icon-size: 20px;
        display: flex;
      }
      /* the lit bulb of the lights: here the slats as they stand, orange while the blind is down */
      .btn {
        flex: none;
        width: var(--btn);
        height: var(--btn);
        display: grid;
        place-items: center;
      }
      /* the button on the bar: a tap goes all the way to the other end, or stops it */
      .btn.tap {
        cursor: pointer;
        border-radius: 50%;
        -webkit-tap-highlight-color: transparent;
        transition: transform 0.15s ease;
      }
      .btn.tap:active {
        transform: scale(0.9);
      }
      .btn .glyph {
        width: calc(var(--btn) * 0.5);
        height: calc(var(--btn) * 0.5);
      }
      .tray {
        display: flex;
        flex-direction: column;
        gap: 10px;
        position: relative;
        z-index: 0;
        /* tucked under the bar from its middle; the slats bar then sits as far below the
           bar (10px) as the tilt buttons below the slats bar */
        margin-top: calc(-1 * var(--btn) / 2 - 4px);
        padding: calc(var(--btn) / 2 + 4px + 10px) 8px 10px;
        border-radius: 0 0 22px 22px;
      }
      .tray:not(.mat) {
        background: var(--glass-seg-bg, color-mix(in srgb, var(--g-text) 7%, transparent));
        box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.07);
        /* as the lights' drawer: the bar is see-through glass – cut its lower half out of the
           drawer, leaving only the corners beside its round ends */
        --r: calc(var(--btn) / 2 + 4px);
        -webkit-mask:
          linear-gradient(transparent var(--r), #000 var(--r)),
          radial-gradient(circle var(--r) at 100% 0, transparent 98%, #000) 0 0 / var(--r) var(--r) no-repeat,
          radial-gradient(circle var(--r) at 0 0, transparent 98%, #000) 100% 0 / var(--r) var(--r) no-repeat;
        mask:
          linear-gradient(transparent var(--r), #000 var(--r)),
          radial-gradient(circle var(--r) at 100% 0, transparent 98%, #000) 0 0 / var(--r) var(--r) no-repeat,
          radial-gradient(circle var(--r) at 0 0, transparent 98%, #000) 100% 0 / var(--r) var(--r) no-repeat;
      }
      .bar.thin {
        height: 34px;
        padding: 0 12px;
      }
      .bar.thin:not(.mat) {
        background: color-mix(in srgb, var(--g-text) 8%, transparent);
      }
      /* pulled up: the slats don't matter now – a quiet bar, no fill */
      .bar.thin.idle {
        opacity: 0.45;
      }
      .bar.thin.idle .fill {
        opacity: 0;
      }
      .bar.thin .fill {
        clip-path: inset(0 calc(100% - var(--pct) * 1%) 0 0);
      }
      .bar.thin .blabel {
        font-size: 13px;
      }
      .bval {
        font-size: 13px;
        font-weight: 600;
        color: var(--g-text-2);
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }
      /* (its words do not fit beside "Slats", _fit: the number alone) */
      .bar.thin.short .word {
        display: none;
      }
      .tilts {
        display: flex;
        justify-content: space-around;
      }
      .round.side {
        width: 36px;
        height: 36px;
      }
      /* (a bar's or the drawer's colour is its own: what lies on it does not take it over) */
      :is(.bar, .vbar, .tray) > *,
      .btns > *,
      .tilts > * {
        --mat-tint: initial;
        --mat-tinted: initial;
        --mat-sheen: initial;
      }
      .tilts .round.side {
        width: min(var(--g-round), calc((100cqw - 44px) / 3));
        height: auto;
        aspect-ratio: 1;
      }
      /* no material picked: a faint round; a picked one (tilts_glass) draws its own */
      .tilts .round.side.auto {
        color: var(--g-text-2);
        background: color-mix(in srgb, var(--g-text) 8%, transparent);
      }
      /* the slats fill the button more; a pixel lower looks centred in the round button */
      .tilts .round.side .glyph {
        width: 24px;
        height: 24px;
        transform: translateY(1px);
      }
      .glyph {
        width: 20px;
        height: 20px;
      }
      .glyph path {
        fill: currentColor;
      }
      /* on its way: the symbol on the button blinks, the stop button takes the quick choices' place */
      .btn.moving > *,
      .vbtn.moving > :is(ha-icon, svg) {
        animation: cover-blink 1.1s ease-in-out infinite;
      }
      @keyframes cover-blink {
        50% {
          opacity: 0.25;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .btn.moving > *,
        .vbtn.moving > :is(ha-icon, svg) {
          animation: none;
        }
      }
      .btn .gicon {
        --mdc-icon-size: calc(var(--btn) * 0.5);
        display: flex;
      }
      /* only open / close: the bar shows the state, the buttons move it */
      .bar.fixed {
        cursor: default;
      }
      .mode.stop {
        color: var(--c-on);
      }
      /* (a colour picked shows on the default round too) */
      .round.side.auto.tinted.tinted:not(.cur) {
        background: var(--mat-tint);
      }
      .round.side.cur {
        color: #1c1c1e;
        background: linear-gradient(180deg, rgba(255, 255, 255, 0.95), rgba(255, 255, 255, 0.7));
      }
      /* layout: vertical – a tall narrow tile, the bars standing up as the player's volume */
      .frame.vert {
        gap: 12px;
        padding: 14px 12px 12px;
      }
      /* in a tile's sidebar nothing gives it a height: as tall as a phone's thumb reaches, the bars not too wide */
      :host([in-sidebar]) .frame.vert {
        height: min(480px, 62vh);
        max-width: 340px;
        margin: 0 auto;
      }
      .frame.vert .title {
        min-height: 0;
        align-items: flex-start;
      }
      .frame.vert .sub {
        font-size: 13px;
      }
      /* its colour: the tile's gradient, a touch lighter at the top */
      .tone {
        position: absolute;
        inset: 0;
        z-index: -1;
        border-radius: inherit;
        pointer-events: none;
        background:
          radial-gradient(120% 90% at 20% 0%, color-mix(in srgb, #fff 18%, transparent), transparent 60%),
          linear-gradient(165deg, color-mix(in srgb, var(--tone) 86%, #fff 14%), var(--tone));
      }
      :host .frame.surface.vert.toned {
        --g-text: #fff;
        --g-text-2: rgba(255, 255, 255, 0.82);
        color: #fff;
      }
      :host .frame.surface.vert.toned.ink-dark {
        --g-text: #1c1c1e;
        --g-text-2: rgba(28, 28, 30, 0.66);
        color: #1c1c1e;
      }
      .vbars {
        flex: 1;
        min-height: 0;
        display: flex;
        gap: 8px;
        /* the round buttons as big as the slats' bar leaves them, 6 px round them (as the minimal
           thermostat's ▲ / ▼ in its bar); the position bar's the same size, as high – both as far from
           the bottom as the slats' one from its sides */
        container-type: inline-size;
        /* a standing bar is as wide as a lying one is tall (bar_width: its own), whatever the card's width; the
           position's beside the slats' a little wider, its ends as round */
        --vw: var(--vbar-w, var(--glass-room-bar-height, 48px));
        --vt: min(var(--vw), var(--vcap, 100cqw), calc((100cqw - 8px) / 2.35));
        justify-content: center;
        /* the round button as on a lying bar, 4 px round it */
        --vb: clamp(24px, min(var(--glass-blind-button-size, var(--vbtn-w, var(--g-round))), calc(var(--vt) - 8px)), 112px);
        --vi: calc((var(--vt) - var(--vb)) / 2);
      }
      .vbar {
        position: relative;
        isolation: isolate;
        z-index: 1;
        min-height: 0;
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        padding: 12px 4px 0;
        border-radius: var(--glass-blind-vbar-radius, calc(var(--vt) / 2));
        overflow: hidden;
        color: var(--g-text);
        cursor: ns-resize;
        touch-action: none;
        -webkit-tap-highlight-color: transparent;
        user-select: none;
        -webkit-user-select: none;
      }
      .vbar.pos {
        flex: none;
        width: calc(var(--vt) * 1.35);
      }
      /* the slats' bar: fully round ends, as the minimal thermostat's bar; its round button as far
         from the bottom as from the sides (by the bar's width) */
      .vbar.tilt {
        flex: none;
        width: var(--vt);
        border-radius: var(--glass-blind-slats-radius, 999px);
      }
      :host([tiny]) .vbar.tilt {
        display: none;
      }
      :host([tiny]) .vbars:not(.solo) {
        --vt: min(var(--vw), var(--vcap, 100cqw), 100cqw);
      }
      :host([tiny]) .vbar.pos {
        width: var(--vt);
      }
      :host([tiny]) .frame.vert {
        padding: 12px 10px 10px;
      }
      .vbar.fixed {
        cursor: default;
      }
      /* as the volume: the track the text's colour faint, the level in it strong; what the level
         covers (the number, the buttons) turns to the other ink (--vink, set after each render) */
      .vbar:not(.mat):not(.liq) {
        background: color-mix(in srgb, var(--g-text) var(--g-track, 12%), transparent);
      }
      /* liquid glass (bar_glass / slats_glass / buttons_glass: liquid-gl): the card's colour bent in it, frosted until it draws */
      .vbar.liq:not(.lg-on),
      .bar.liq:not(.lg-on),
      .vbtn.liq:not(.lg-on) {
        background: color-mix(in srgb, #fff 26%, transparent);
        -webkit-backdrop-filter: blur(14px) saturate(160%);
        backdrop-filter: blur(14px) saturate(160%);
      }
      .vbar.lg-on,
      .bar.lg-on,
      .vbtn.lg-on {
        background: color-mix(in srgb, #fff 12%, transparent);
      }
      .vbtn.liq {
        position: relative;
        isolation: isolate;
        overflow: hidden;
      }
      .vbar canvas.lg,
      .bar canvas.lg,
      .vbtn canvas.lg {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        border-radius: inherit;
        z-index: -2;
        pointer-events: none;
      }
      .vfill {
        position: absolute;
        inset: auto 0 0 0;
        z-index: -1;
        height: calc(var(--pct, 0) * 1%);
        /* the level in its colour, a touch lighter at the top – as a coloured tile */
        background:
          radial-gradient(140% 60% at 20% 0%, color-mix(in srgb, #fff 16%, transparent), transparent 70%),
          linear-gradient(170deg, color-mix(in srgb, var(--fill, #ff9500) 84%, #fff 16%), var(--fill, #ff9500));
        transition: height 0.6s cubic-bezier(0.3, 0.8, 0.3, 1);
        pointer-events: none;
      }
      /* where it is going (dragged, or sent and not there yet): from the bar's start to there, faint – the
         fill follows the blind (the desk) to it */
      .vtarget {
        position: absolute;
        inset: auto 0 0 0;
        z-index: -1;
        height: calc(var(--tgt, 0) * 1%);
        background: color-mix(in srgb, var(--g-text, currentColor) 14%, transparent);
        pointer-events: none;
        animation: target-in 0.25s ease;
      }
      /* the position: the blind coming down from the top (a gate fills from the bottom, as far as it is open) */
      .vbar.pos:not(.gate) .vfill,
      .vbar.pos:not(.gate) .vtarget {
        inset: 0 0 auto 0;
      }
      .vbar.pos .vtarget:not(.back) {
        inset: auto 0 calc(var(--pct, 0) * 1%) 0;
        height: calc((var(--tgt, 0) - var(--pct, 0)) * 1%);
      }
      .vbar.pos:not(.gate) .vtarget:not(.back) {
        inset: calc(var(--pct, 0) * 1%) 0 auto 0;
      }
      .vbar.pos .vtarget.back {
        inset: auto 0 calc(var(--tgt, 0) * 1%) 0;
        height: calc((var(--pct, 0) - var(--tgt, 0)) * 1%);
      }
      .vbar.pos:not(.gate) .vtarget.back {
        inset: calc(var(--tgt, 0) * 1%) 0 auto 0;
      }
      /* one bar alone (a desk, a roller blind): a whole capsule, round at both ends */
      .vbar.solo {
        border-radius: 999px;
      }
      /* one bar alone: as wide as the slats' */
      .vbars.solo {
        --vt: min(var(--vw), var(--vcap, 100cqw), 100cqw);
      }
      .vbars.solo .vbar.pos {
        flex: none;
        width: var(--vt);
      }
      /* a low, wide card (_stand): the title and quick choices at the left, the bars at the right, as high as the card */
      .frame.vert.side {
        display: grid;
        grid-template: auto minmax(0, 1fr) / minmax(0, 1fr) auto;
        gap: 8px 12px;
        padding: 12px 14px;
      }
      .side > .title {
        grid-area: 1 / 1;
        min-width: 0;
        padding: 0;
      }
      .side > .title .name {
        white-space: normal;
        display: -webkit-box;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
      }
      .side > .title .sub {
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .side > .vbars {
        --vt: min(var(--vw), var(--vcap, 100vw));
        grid-area: 1 / 2 / 3 / 3;
        width: calc(var(--vt) * 2.35 + 8px);
        height: 100%;
      }
      .side > .vbars.solo {
        width: var(--vt);
      }
      .side > .vchoices {
        grid-area: 2 / 1;
        align-self: end;
        justify-self: start;
        justify-content: flex-start;
        min-width: 0;
        gap: 6px;
      }
      /* (no room for them in one row beside the bars) */
      .side > .vchoices > span {
        flex-wrap: wrap;
      }
      :host([in-sidebar]) .vbars {
        gap: 12px;
      }
      /* a desk's saved places: a handle across the bar at its height (its icon over it, if it has one), in
         the ink of what is under it (the fill or the track) – a tap takes it there, a drag holds there as it passes */
      .vdet {
        position: absolute;
        z-index: 1;
        left: 0;
        right: 0;
        bottom: calc(var(--at) * 1%);
        margin-bottom: -9px;
        padding: 0 0 8px;
        border: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 2px;
        color: inherit;
        background: none;
        opacity: 0.6;
        cursor: pointer;
        --mdc-icon-size: 16px;
        -webkit-tap-highlight-color: transparent;
        transition: opacity 0.2s ease, color 0.2s ease, transform 0.15s ease;
      }
      .vdet ha-icon {
        display: flex;
      }
      .vdet.low {
        flex-direction: column-reverse;
        bottom: auto;
        top: calc((100 - var(--at)) * 1%);
        margin: -9px 0 0;
        padding: 8px 0 0;
      }
      /* a hairline across the bar, fading out to both sides – a thin, wide ellipse */
      .vhandle {
        align-self: stretch;
        height: 1.5px;
        border-radius: 50%;
        background: radial-gradient(50% 50% at 50% 50%, currentColor 0%, color-mix(in srgb, currentColor 60%, transparent) 45%, transparent 100%);
      }
      .vdet.on-fill {
        color: var(--vink, #fff);
      }
      /* where it stands: whole, the others quieter */
      .vdet.at {
        opacity: 1;
      }
      .vdet:active {
        transform: scale(0.9);
      }
      /* on the card's colour: a white level in a white track, as a slider over a photo */
      .frame.toned .vbar:not(.mat):not(.liq) {
        background: color-mix(in srgb, #fff 24%, transparent);
      }
      .frame.toned .vfill {
        background: rgba(255, 255, 255, 0.9);
      }
      .vbar.drag .vfill {
        transition: none;
      }
      .vbar .on-fill {
        color: var(--vink, #fff);
      }
      .vnum {
        align-self: stretch;
        text-align: center;
        font-size: 13px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
        transition: color 0.2s ease;
      }
      .vbtn {
        flex: none;
        margin-top: auto;
        width: 36px;
        height: 36px;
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
          transform 0.15s ease;
      }
      /* as far from the bottom as the slats' button from its bar's sides */
      .vbar .vbtn {
        width: var(--vb, 36px);
        height: var(--vb, 36px);
        margin-bottom: max(4px, var(--vi, 4px));
      }
      /* the wider bar beside the slats': its button follows the bar's rounding, as far in all round */
      .vbars:not(.solo) .vbar.pos .vbtn {
        width: calc(100% + 8px - 2 * var(--vi, 4px));
        border-radius: calc(var(--vb, 36px) / 2);
      }
      .vbar .vbtn ha-icon {
        --mdc-icon-size: calc(var(--vb, 36px) * 0.5);
      }
      .vbar .vbtn .glyph {
        width: calc(var(--vb, 36px) * 0.5);
        height: calc(var(--vb, 36px) * 0.5);
      }
      /* default: frosted glass, as the minimal thermostat's ▲ / ▼ – the fill's colour, and its edge where it passes, blurred in it */
      .vbtn:not(.mat):not(.liq) {
        background: color-mix(in srgb, #fff 28%, transparent);
        -webkit-backdrop-filter: blur(7px) saturate(150%);
        backdrop-filter: blur(7px) saturate(150%);
        box-shadow:
          inset 0 1px 0 rgba(255, 255, 255, 0.4),
          inset 0 0 0 1px rgba(255, 255, 255, 0.22);
      }
      .vbtn:active {
        transform: scale(0.92);
      }
      .vbtn:disabled {
        cursor: default;
        opacity: 0.5;
      }
      .vbtn ha-icon {
        --mdc-icon-size: 20px;
        display: flex;
      }
      .vbtn .glyph {
        width: 20px;
        height: 20px;
      }
      /* the quick choices' marks: small, at the bar's foot (standing up: at its edge) */
      .mark {
        position: absolute;
        left: calc(var(--p) * 100%);
        /* a hairline across the bar, fading out to both sides, as a standing desk's saved places */
        top: 0;
        bottom: 0;
        width: 1.5px;
        margin-left: -0.75px;
        border-radius: 50%;
        background: radial-gradient(50% 50% at 50% 50%, currentColor 0%, color-mix(in srgb, currentColor 60%, transparent) 45%, transparent 100%);
        opacity: 0.5;
        pointer-events: none;
      }
      /* (over a text or a button: only above and below it) */
      .mark.split {
        border-radius: 0;
        --e: calc((100% - var(--gap)) / 2);
        background: linear-gradient(transparent, currentColor var(--e), transparent var(--e), transparent calc(100% - var(--e)), currentColor calc(100% - var(--e)), transparent);
      }
      .bar.lbar:not(.no-icon) > .mark {
        left: calc(var(--btn) + 8px + var(--p) * (100% - var(--btn) - 8px));
      }
      .vbar > .mark {
        left: 0;
        right: 0;
        top: calc((1 - var(--p)) * 100%);
        bottom: auto;
        width: auto;
        height: 1.5px;
        margin: -0.75px 0 0;
      }
      /* slats: sidebar – its button at the bar's end */
      .mode.tune {
        margin-left: auto;
      }
      .bar.lbar.tight .mode {
        display: none;
      }
      :host([tiny]) .vchoices {
        display: none;
      }
      .bar.lbar.aside {
        gap: 4px;
      }
      .bar.aside > .blabel {
        padding-left: 6px;
      }
      /* a card too low for the slats' drawer (_fit): closer, then without its tilts, then from the right */
      .frame:is(.low-close, .low-bar, .low-none) {
        gap: 6px;
        padding-top: 8px;
        padding-bottom: 10px;
      }
      .frame:is(.low-close, .low-bar) .tray {
        gap: 6px;
        padding-top: calc(var(--btn) / 2 + 4px + 6px);
        padding-bottom: 6px;
      }
      .frame.low-bar .tilts,
      .frame.low-none .tray {
        display: none;
      }
      /* (its words do not fit between the buttons, _fit: the number alone) */
      .bar.lbar.short .wide-only {
        display: none;
      }
      .bar.lbar.short .narrow-only {
        display: inline;
      }
      /* fill_height / bar_height: the bar's symbols grow less than the bar */
      :host([fills]) {
        height: 100%;
      }
      :host([fills]) .ctl {
        flex: 1;
        min-height: 0;
        justify-content: center;
      }
      .frame.sized .bar.lbar .btn .glyph {
        width: clamp(20px, calc(var(--btn) * 0.4), 28px);
        height: clamp(20px, calc(var(--btn) * 0.4), 28px);
      }
      .frame.sized .btn .gicon {
        --mdc-icon-size: clamp(20px, calc(var(--btn) * 0.4), 28px);
      }
      /* (its small round buttons as far from its end as from its top) */
      .frame.sized .bar.lbar .mode {
        --tn: min(var(--btn), calc(var(--g-round) + 4px));
        width: var(--tn);
        height: var(--tn);
      }
      .frame.sized .bar.lbar > :last-child {
        margin-right: calc((var(--btn) - min(var(--btn), var(--g-round) + 4px)) / 2);
      }
      .frame.sized .bar.lbar .blabel {
        font-size: clamp(13px, calc(var(--btn) * 0.12 + 9px), 17px);
      }
      /* layout: vertical – a paler level (fill_style, fill_strength), over the bar's own glass */
      .vbar.pale.pale > .vfill {
        --to: 180deg;
        background: color-mix(in srgb, var(--fill, #ff9500) calc(var(--fill-a, 34) * 1%), transparent);
      }
      .vbar.pale:is(.tilt, .gate) > .vfill {
        --to: 0deg;
      }
      .vbar.pale.pale.fill-fade > .vfill {
        background: linear-gradient(var(--to), color-mix(in srgb, var(--fill, #ff9500) calc(var(--fill-a, 34) * 1%), transparent), color-mix(in srgb, var(--fill, #ff9500) calc(var(--fill-a, 34) * 0.65%), transparent));
      }
      .vbar.pale.pale.fill-glow > .vfill {
        background: linear-gradient(var(--to), color-mix(in srgb, var(--fill, #ff9500) calc(var(--fill-a, 34) * 0.4%), transparent), color-mix(in srgb, var(--fill, #ff9500) calc(var(--fill-a, 34) * 1.6%), transparent));
      }
      .vbar.pale.pale.fill-none > .vfill {
        display: none;
      }
      .vchoices {
        flex: none;
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 8px 18px;
      }
      .vchoices > span {
        display: flex;
        gap: 6px;
      }
      .vchoices .round.side {
        width: var(--g-round);
        height: var(--g-round);
      }
      .vchoices .round.side ha-icon {
        --mdc-icon-size: 20px;
      }
      .vchoices .round.side .glyph {
        width: 24px;
        height: 24px;
        transform: translateY(1px);
      }
      .vchoices .round.side.auto:not(.cur) {
        color: var(--g-text);
        background: color-mix(in srgb, var(--g-text) 8%, transparent);
      }
      /* in a sidebar (slats: sidebar): the sidebar is the surface */
      :host([bare]) .frame.surface.vert {
        padding: 0 4px !important;
        background: none !important;
        border: 0 !important;
        box-shadow: none !important;
        -webkit-backdrop-filter: none !important;
        backdrop-filter: none !important;
        overflow: visible;
      }
      :host([bare]) .frame::before,
      :host([bare]) .frame::after {
        display: none;
      }
      :host([bare]) .title .sub {
        text-align: center;
        font-size: 15px;
      }
      /* motion: the fills wait empty as the card comes in, then travel to their value */
      .comes-wait :is(.fill, .vfill) {
        transition: none !important;
      }
      .comes-in :is(.fill, .vfill) {
        transition-duration: 1.2s !important;
        transition-timing-function: cubic-bezier(0.22, 0.75, 0.25, 1) !important;
      }
      @media (prefers-reduced-motion: reduce) {
        .fill,
        .vfill {
          transition: none !important;
        }
      }
    `,
    // last: an element's material wins over its rules above
    materials,
  ];
}

registerCard("glass-blind", GlassBlind, {
  name: "Glass – blind",
  description: "A room's blind, roller or gate: position and tilt bars (tap or drag), stop while it moves, quick choices, the automation's pause.",
});
