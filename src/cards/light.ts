import type { PropertyValues } from "lit";
import { tr } from "../i18n";
import { css, html, nothing, unsafeCSS } from "lit";
import { assetUrl, backdropFor, canvasChanged, wallpaperUnder } from "../core/liquid-gl";
import { GlassElement } from "../core/glass-element";
import type { ActionConfig, BaseCardConfig, HassEntity, HomeAssistant } from "../core/types";
import { registerCard } from "../core/registry";
import { cardEditor } from "../editor/lazy";
import { cssColor, tint, themeKey } from "../core/colors";
import { control, liquidBar, surface } from "../core/styles";
import { haptic, pressHandlers, runAction, withDefaults, type ActionKind } from "../core/actions";
import { language, withAccent } from "../core/settings";
import { canMove, inIntro, onEnter } from "../core/motion";
import { LiquidController } from "../core/liquid";
import { SHEEN, liqPart, materials, matTint, type Material } from "../core/materials";
import { UnderCanvas, resolveColor, surfaceColor } from "../core/under-canvas";
import { backdropOf, contrastText, darkReads } from "../core/parts";
import { LIGHT_PARTS } from "../core/card-parts";
import { RING_IN, RING_LENS, RING_MID, RING_OUT, RING_UNDER, hueAt, paintRing, ringWhiteAt, whiteAt, type RingLight, RING_MARK, paintMarks, ringAt } from "../core/glass-ring";
import "../core/light-panel";

/**
 * Room lights tile, a sibling of the thermostat: the room's name, its scenes as
 * round buttons, and a liquid glass bar per light – the bulb switches it, the
 * bar is the brightness slider (filled as bright as the light is). Switches get
 * a bar without a slider; a WLED-style preset select adds its options as chips.
 *
 *   type: custom:glass-light
 *   name: Kuchyň
 *   icon: mdi:silverware-fork-knife   # optional: the room's icon before the name
 *   lights:
 *     - entity: light.kitchen
 *       name: Bar
 *     - entity: light.wled_main
 *       name: Linka LED
 *       levels: [25, 50, 75, 100]           # quick brightness chips under the bar
 *       presets: select.wled_preset_2
 *       preset_options:                     # optional: only these, with own name / icon
 *         - { option: Horni svetlo, name: Horní, icon: mdi:light-flood-up }
 *     - switch.wall_switch                  # on / off only
 *       scenes: [scene.kitchen_relax, …]    # this light's scenes, small buttons above its bar
 *     - entity: switch.bath_1               # one bar for several: on while any is on,
 *       entities: [switch.bath_1, switch.bath_2, switch.bath_3]   #   a tap switches them all
 *     - entity: scene.stars_on              # a pair of scenes as one switch: on while
 *       off_scene: scene.stars_off          #   the "on" scene ran last
 *   show_light_name: false                  # the bars without the lights' names …
 *   show_state: false                       # … and without On / Off / 35 %; a switch without both: its icon in the middle
 *   layout: buttons                         # the lights as round buttons (switches) instead of bars
 *   layout: ring                            # one light as a ring of liquid glass over its colours: a lens on it sets the colour
 *                                           #   (or the white's temperature); the switch in its middle, the brightness on a bar under it.
 *                                           #   Several lights: their names above, the picked one on the ring
 *   layout: glass                           # bars of liquid glass: the switch and the details as round buttons in each bar's ends
 *   details: sidebar | drawer               # layout: glass – what the button at the bar's end opens: the light on a glass ring from the
 *                                           #   right (default), or a drawer under the bar (one at a time; a single light's is always open)
 *   switch_light: active | light | none     # layout: glass – the lit switch in active_color (default: a warm yellow), in the light's own colour, or not lit
 *   fill_tone: warm | accent | glass        # layout: glass / ring – the filled part of the brightness bar: warm light (active_color; default of glass), the accent, or only a lighter glass (default of ring)
 *   switch_glow: false                      # … without its glow
 *   panel_view: ring                        # drawers: panel – its sidebar shows the light on a glass ring too, not all its settings in rows
 *   ring: brightness                        # what the ring sets: colour / temperature / brightness (default: the first the light can)
 *   scenes:
 *     - entity: scene.kitchen_relax
 *       name: Relax
 *       image: /local/scenes/relax.png      # or icon:
 *   active_color: yellow                    # the lit bulb (default)
 *   drawers: always                         # drawers open while off too: the card never grows
 *   drawers: panel                          # no drawers: a button on each bar opens its settings from the right
 *
 *   own materials of the parts (core/materials); a colour alone tints the default glass:
 *   pill_glass / pill_color         the bar of each light (default: flat, as the minimal thermostat's bar; under a ring liquid glass)
 *   icon_glass / icon_on_glass      the bulb's button off / on (off default: frosted; on keeps its halo)
 *   settings_glass / settings_color the settings button on a bar (drawers: panel; default frosted)
 *   icon_background                 its backing in every state (none = material only)
 *   icons: { icon: {…}, icon_on: {…} }  the bulb symbol while off / on (core/card-parts)
 *   modes_glass / modes_color       the picked one of brightness / temperature / colour
 *   presets_glass / presets_color   the picked preset
 *   scenes_glass / scenes_color     the scene buttons
 *   chips_glass / chips_color       the quick choices not picked (temperatures, presets, layout: ring – the lights' names)
 *   ring_glass / ring_color         layout: ring – the ring (default: liquid glass, WebGL)
 *   accent: accent | light | none   layout: ring – the card's soft tint and the lit switch: in the accent (default), in the light's
 *                                   own colour, or neither
 *   ticks: true                     layout: ring – marks on the ring where the quick choices under it are
 *   tick_color / lens_mark_color    layout: ring – the marks and the line in the lens; auto: dark or white, by the colour under each
 *   modes_at: header | bar | center layout: ring – where colour / temperature is switched: in the header (default), at the end of
 *                                   the brightness bar, or in the middle – the switch above, the two quarters under it
 *   show_choices: false             layout: ring – no quick colours / whites under it (the marks and magnets stay)
 *   snap: true                      layout: ring – the quick choices are magnets: the lens springs onto one as it is dragged near
 *   icon_light: false               layout: ring – the lens does not light the switch's glyph nor the modes' beside it (default: it does, softly)
 *   colors: [red, "#ffb35c", …]     the quick colours (default: six); { color, name } too
 *   whites: [2200, 2700, 4000]      the quick white temperatures in kelvin (default: 2700, 4000, 6500); { kelvin, name } too
 *   knob_glass / knob_color         layout: ring – the knob on it (default: liquid glass, WebGL)
 *   tray_glass / tray_color         the drawer under a bar (quick choices, the light's scenes)
 */
interface LightItem {
  entity: string;
  name?: string;
  icon?: string;
  levels?: number[];
  /** Several lights / switches as one (e.g. a bathroom's three): on while any is on, a tap switches all. */
  entities?: string[];
  /** Scenes of this light, as small round buttons just above its bar. */
  scenes?: (SceneItem | string)[];
  /** With a scene as `entity`: the scene that switches it off; together they act as one switch. */
  off_scene?: string;
  presets?: string;
  /** Warm / neutral / cool white as chips under the bar, also while it dims (a light with white temperature). */
  temperatures?: boolean;
  preset_options?: (string | { option: string; name?: string; icon?: string })[];
  hold_action?: ActionConfig;
}

interface SceneItem {
  entity: string;
  name?: string;
  icon?: string;
  image?: string;
}

interface LightConfig extends BaseCardConfig {
  name?: string;
  icon?: string;
  /** the lights: entities, or maps with a name, icon, scenes, levels… */
  lights: (LightItem | string)[];
  /** the room's scenes as round buttons over the lights */
  scenes?: (SceneItem | string)[];
  active_color?: string;
  show_name?: boolean;
  /** each light's name in its bar / under its button (default on) */
  show_light_name?: boolean;
  /** each light's state in its bar – On / Off, the brightness (default on) */
  show_state?: boolean;
  /** bars (default), glass (bars of liquid glass), ring (colour and white on a glass ring), buttons (round buttons) */
  layout?: "bars" | "buttons" | "ring" | "glass";
  /** layout: glass – what the button at a bar's end opens (default: sidebar) */
  details?: "sidebar" | "drawer";
  /** layout: glass – the switch of a light that is on: lit in `active_color` (default: a warm yellow), in the light's own colour, or not at all */
  switch_light?: "active" | "light" | "none";
  /** layout: glass – the lit switch glows (default: true) */
  switch_glow?: boolean;
  /** drawers: panel – the sidebar with the light on a glass ring instead of all its settings */
  panel_view?: "all" | "ring";
  /** layout: ring – what the ring sets (default: the first of these the light can) */
  ring?: "temperature" | "colour" | "brightness";
  ring_glass?: Material;
  /** layout: ring – the colour of the card's soft tint and of the switch when on: the accent (default), the light's own, or none */
  accent?: "accent" | "light" | "none";
  /** layout: ring – marks on the ring where the quick choices under it are */
  ticks?: boolean;
  /** layout: ring – where colour / temperature is switched (default: header) */
  modes_at?: "header" | "bar" | "center";
  /** layout: ring – the quick colours and whites under it (default: true) */
  show_choices?: boolean;
  /** layout: ring – the lens is pulled onto the quick choices (their marks, when shown) */
  snap?: boolean;
  /** layout: ring – the lens lights the switch's glyph (default: true) */
  icon_light?: boolean;
  /** the quick colours offered: CSS colours or { color, name } */
  colors?: (string | { color?: string; name?: string })[];
  /** the white temperatures offered: kelvins or { kelvin, name } */
  whites?: (number | string | { kelvin?: number; name?: string })[];
  ring_color?: string;
  knob_glass?: Material;
  knob_color?: string;
  /** layout: ring – the marks on the ring and the line in the lens (`auto`: by the colour each is on) */
  tick_color?: string;
  lens_mark_color?: string;
  /** the quick choices not picked: temperatures, presets, the lights' names over the ring */
  chips_glass?: Material;
  chips_color?: string;
  /** bars: the card as tall as its place – the last light's drawer grows down to the card's foot;
   *  glass: the bars (and the whites under them) grow with the card, up to 72 px */
  fill_height?: boolean;
  /** glass: how tall the bars are, px (default: an appliance's, --glass-room-bar-height) */
  bar_height?: number;
  /** the drawers under the bars: while the light is on (default), always (the card keeps its height), or panel – none: a button on each
   *  bar opens the light's whole settings (brightness, temperature, colour, its scenes) in the side panel */
  drawers?: "lit" | "always" | "panel";
  pill_glass?: Material;
  pill_color?: string;
  icon_glass?: Material;
  icon_on_glass?: Material;
  /** a colour behind the icon instead of its material */
  icon_background?: string;
  modes_glass?: Material;
  modes_color?: string;
  presets_glass?: Material;
  presets_color?: string;
  scenes_glass?: Material;
  scenes_color?: string;
  tray_glass?: Material;
  tray_color?: string;
  /** drawers: panel – the settings button on each bar */
  settings_glass?: Material;
  settings_color?: string;
  /** the brightness fill in the bar: the light's own colour (default) or the card's colour when on */
  fill_source?: "light" | "accent";
  fill_color?: string;
  /** layout: glass / ring – the filled part of the brightness bar: a warm light (`active_color`; default of glass),
   *  the accent, or no colour, only a lighter glass (default of ring); `fill_color` goes first */
  fill_tone?: "warm" | "accent" | "glass";
  /** fade (default, stronger on the left), solid, glow (bright edge at the value), none */
  fill_style?: "fade" | "solid" | "glow" | "none";
  /** how strong the fill is, % (default 34) */
  fill_strength?: number;
}

const has = (v?: string) => !!v && v !== "none";
/** A part's own material: class and tint (a colour alone keeps `def`); none set → the card's default glass. */
function part(m: Material | undefined, color: string | undefined, def: Material) {
  const use = m ?? (has(color) ? def : undefined);
  return use ? { cls: `mat mat-${use}`, style: matTint(color) } : undefined;
}
/** As part(), liquid glass drawn by WebGL (liquid-gl / dark-liquid-gl) bending the card's colour. */
function glPart(m: Material | undefined, color: string | undefined, def: Material) {
  return m === "liquid-gl" || m === "dark-liquid-gl" ? liqPart(m, color) : part(m, color, def);
}

/** Brightness in % (0 when off), or undefined for lights / switches without dimming. */
function brightnessOf(st: HassEntity | undefined): number | undefined {
  if (!st) return undefined;
  const modes: string[] = st.attributes.supported_color_modes ?? [];
  const dims = st.entity_id.startsWith("light.") && modes.some((m) => m !== "onoff");
  if (!dims) return undefined;
  if (st.state !== "on") return 0;
  const b = st.attributes.brightness;
  return typeof b === "number" ? Math.max(1, Math.round((b / 255) * 100)) : 100;
}

/** What the bar can set on this light: brightness always (if it dims), colour temperature, colour. */
type Mode = "b" | "t" | "c";
const COLOR_MODES = ["hs", "xy", "rgb", "rgbw", "rgbww"];
function modesOf(st: HassEntity | undefined): Mode[] {
  if (brightnessOf(st) === undefined) return [];
  const m: string[] = st!.attributes.supported_color_modes ?? [];
  const out: Mode[] = ["b"];
  if (m.includes("color_temp")) out.push("t");
  if (m.some((x) => COLOR_MODES.includes(x))) out.push("c");
  return out;
}
const kelvinRange = (st: HassEntity) => [Number(st.attributes.min_color_temp_kelvin) || 2000, Number(st.attributes.max_color_temp_kelvin) || 6500] as const;
/** Quick colour temperatures and colours. */
/** The temperatures' colours: warm, neutral, cool white. */
const TEMP_DOTS = ["#ffb35c", "#fff4e0", "#cfe2ff"];
const TEMPS: [number, string][] = [
  [2700, "Warm"],
  [4000, "Neutral"],
  [6500, "Cool"],
];
/** The white nearest to a colour (CIE xy), in kelvin (McCamy); far reds are the warmest, blues the coolest. */
function kelvinOf(xy?: number[]) {
  if (!xy || xy.length < 2) return undefined;
  const [x, y] = xy;
  // past the formula's reach (it turns back on itself there): by which side of white it is on
  if (y < 0.25 || (x < 0.25 && y < 0.35)) return x > 0.35 ? 1000 : 20000;
  if (x > 0.5) return 1000;
  const n = (x - 0.332) / (0.1858 - y);
  return Math.min(20000, Math.max(1000, 449 * n ** 3 + 3525 * n ** 2 + 6823.3 * n + 5520.33));
}
/** A quick choice: how it shows, what it is called and what it sets (hue and saturation, or kelvin). */
interface QuickColor {
  css: string;
  name: string;
  hs: [number, number];
}
interface QuickWhite {
  css: string;
  name: string;
  k: number;
}
/** Hue (0–360) and saturation (0–100) of a colour. */
function hsOf([r, g, b]: [number, number, number]): [number, number] {
  const top = Math.max(r, g, b);
  const d = top - Math.min(r, g, b);
  if (!d) return [0, 0];
  const h = top === r ? ((g - b) / d) % 6 : top === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [Math.round((h * 60 + 360) % 360), Math.round((d / top) * 100)];
}
/** The index of the choice the light shows (the nearest, within `reach`), -1 if none. */
function nearest(far: number[], reach: number) {
  const least = Math.min(...far);
  return least <= reach ? far.indexOf(least) : -1;
}
const hueGap = (a: number, b: number) => Math.abs(((((a - b) % 360) + 540) % 360) - 180);
/** The middle of the ring split into the switch and the two modes: how wide, in parts of the dial. */
const HUB = RING_IN * 2 * 0.88;
const RING_MODE = { temperature: "t", colour: "c", brightness: "b" } as const;
const HUES = [0, 30, 330, 280, 220, 130];
const MODE_ICON: Record<Mode, string> = { b: "mdi:brightness-6", t: "mdi:thermometer", c: "mdi:palette" };

/** layout: glass – how far what lies under a bar's glass reaches past it (its edges bend that in), px */
const GLASS_PAD = 14;

class GlassLight extends GlassElement<LightConfig> {
  /** its own sidebar (core/card-sidebar): `sidebar_opens` – a gesture anywhere on it */
  static override sidebarCapable = true;
  static override parts = LIGHT_PARTS;
  static getConfigElement() {
    return cardEditor("lightSpec");
  }

  static getStubConfig(hass: HomeAssistant) {
    const light = Object.keys(hass.states).find((e) => e.startsWith("light."));
    return { name: "Living room", lights: light ? [{ entity: light }] : [] };
  }

  constructor() {
    super();
    new LiquidController(this, ".frame");
    // the bars and their round buttons of liquid glass (liquid-gl): the WebGL glass over the card's colour, painted into a hidden canvas
    this._glass = new LiquidController(this, ".lbar.liq, .btn.liq, .tune.liq, .ring.liq, .knob.liq, .gpane.liq, .glens.liq", undefined, undefined, (el) => (el.matches(".gpane, .glens") ? el.closest(".gbar")?.querySelector(".gunder") : undefined) ?? (el.matches(".knob") ? el.parentElement?.querySelector(".halo.marked") : undefined) ?? (el.matches(".ring, .knob") ? el.parentElement?.querySelector(".halo") : undefined) ?? this._under.canvas);
  }
  private _glass: LiquidController;
  private _under = new UnderCanvas();
  private _painted = "";

  /** The card's colour under the parts' liquid glass, painted once per size / look. */
  private _paintUnder() {
    const frame = this.renderRoot.querySelector<HTMLElement>(".frame");
    if (!frame || !frame.querySelector(".liq:not(.ring):not(.knob)")) return;
    // the ring's brightness bar: the card as it shows under it – its colour, its tint – a little deeper, or
    // there would be nothing in the glass to see
    const bar = frame.querySelector<HTMLElement>(".rbar.liq");
    const night = this.nightNow();
    const rgb = bar ? this._cardRgb(frame, night) : undefined;
    const col = rgb ? `rgb(${rgb.join(", ")})` : surfaceColor(frame);
    const at = bar?.getBoundingClientRect();
    const box = frame.getBoundingClientRect();
    const tinted = frame.querySelector<HTMLElement>(".rtint");
    const glow = tinted && !this.hasAttribute("bare") && this.getAttribute("glass") !== "none" ? (frame.querySelector(".rlight.on") ? 1 : this._config.accent === "light" ? 0 : 0.35) : 0;
    const accent = this._tone?.rgb ?? [0, 0, 0];
    const key = `${frame.offsetWidth}x${frame.offsetHeight}|${col}|${at ? [at.left - box.left, at.top - box.top, at.width, at.height].map(Math.round).join() : ""}|${glow}|${accent}`;
    if (key === this._painted) return;
    this._painted = key;
    const track =
      at && rgb
        ? (g: CanvasRenderingContext2D, b: DOMRect, k: number) => {
            const W = b.width * k;
            const H = b.height * k;
            const a = (x: number) => `rgba(${accent.join(", ")}, ${x * glow})`;
            // the tint as .rtint shows it: an ellipse from the lower right corner
            g.save();
            g.translate(W, H);
            g.scale(1.3 * W, H);
            const breath = g.createRadialGradient(0, 0, 0, 0, 0, 1);
            breath.addColorStop(0, a(0.3));
            breath.addColorStop(0.55, a(0.08));
            breath.addColorStop(0.8, a(0));
            g.fillStyle = breath;
            g.fillRect(-1 / 1.3, -1, 1 / 1.3, 1);
            g.restore();
            // well past the bar: its edges bend in what lies beside it
            const y = (at.top - b.top - 24) * k;
            const h = (at.height + 48) * k;
            g.fillStyle = a(night ? 0.22 : 0.2);
            g.fillRect(0, y, W, h);
            g.fillStyle = night ? "rgba(255, 255, 255, 0.05)" : "rgba(0, 0, 0, 0.07)";
            g.fillRect(0, y, W, h);
          }
        : undefined;
    if (this._under.paint(frame, [col], [], track, 1)) this._glass.refresh();
  }

  /** A colour as red, green, blue (0–255). */
  private _rgb(css: string): [number, number, number] {
    const v = resolveColor(this, css) ?? "rgb(46, 155, 214)";
    // hsl(), short hex and names as the canvas writes them
    const g = (this._probe ??= document.createElement("canvas").getContext("2d")!);
    g.fillStyle = v;
    const c = String(g.fillStyle);
    if (c.startsWith("#")) return [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as [number, number, number];
    return (c.match(/-?[\d.]+/g) ?? []).slice(0, 3).map((x) => Math.round(Number(x) * (c.startsWith("color(") ? 255 : 1))) as [number, number, number];
  }
  private _probe?: CanvasRenderingContext2D;

  private _accent?: { of: string; is: [number, number, number] };
  /** layout: glass / ring – the colour of the brightness bar's filled part; undefined: a lighter glass. */
  private _fillTone(def: "warm" | "glass"): string | undefined {
    const c = this._config;
    if (has(c.fill_color)) return cssColor(c.fill_color);
    const tone = c.fill_tone ?? def;
    return tone === "accent" ? `rgb(${this._accentRgb().join(", ")})` : tone === "warm" ? cssColor(c.active_color ?? "yellow") : undefined;
  }
  private _accentRgb() {
    const of = withAccent(undefined, "#2e9bd6")!;
    if (this._accent?.of !== of) this._accent = { of, is: this._rgb(of) };
    return this._accent.is;
  }
  /** the colour of the card's tint and of the switch when on (`accent`); none: undefined */
  private _tone?: { css: string; rgb: [number, number, number] };

  /** The quick colours and whites: the card's own, or as configured. */
  private _quick?: { of: string; colors: QuickColor[]; whites: QuickWhite[] };
  private _choices() {
    const { colors, whites } = this._config;
    const of = JSON.stringify([colors, whites]);
    if (this._quick?.of === of) return this._quick;
    const own = (colors ?? []).map((c) => (typeof c === "string" ? { color: c, name: undefined } : c)).filter((c) => has(c?.color));
    const temps = (whites ?? []).map((w) => (typeof w === "object" ? { k: Number(w?.kelvin), name: w?.name } : { k: Number(w), name: undefined })).filter((w) => w.k >= 1000);
    return (this._quick = {
      of,
      colors: own.length
        ? own.map((c) => {
            const rgb = this._rgb(cssColor(c.color!) ?? c.color!);
            const hs = hsOf(rgb);
            return { css: `rgb(${rgb.join(", ")})`, name: c.name || `${hs[0]}°`, hs };
          })
        : HUES.map((h) => ({ css: `hsl(${h} 90% 58%)`, name: `${h}°`, hs: [h, 100] as [number, number] })),
      whites: temps.length
        ? temps.map((w) => ({ css: `rgb(${whiteAt((w.k - 2000) / 4500).map(Math.round).join(", ")})`, name: w.name || `${w.k} K`, k: w.k }))
        : TEMPS.map(([k, en], i) => ({ css: TEMP_DOTS[i], name: tr(en), k })),
    });
  }

  /** The switch's glyph on whole device pixels (its size, its line, its middle): between them its thin lines blur and step. */
  private _snap() {
    const face = this.shadowRoot?.querySelector<HTMLElement>(".btn.face");
    const dial = face?.parentElement;
    if (!face || !dial?.offsetWidth) return;
    const px = window.devicePixelRatio || 1;
    // (the middle split: the switch is its upper half)
    const half = face.classList.contains("half");
    const size = 2 * Math.round((Math.max(half ? 20 : 30, dial.offsetWidth * (half ? 0.17 : 0.2)) * px) / 2);
    const line = Math.max(2, Math.round(size * 0.072));
    const box = dial.getBoundingClientRect();
    const off = (from: number, len: number) => {
      const mid = (from + len / 2) * px;
      const odd = line % 2 ? 0.5 : 0;
      return (Math.round(mid - odd) + odd - mid) / px;
    };
    face.style.setProperty("--pw", `${size / px}px`);
    face.style.setProperty("--pw-line", ((line / size) * 24).toFixed(3));
    face.style.setProperty("--pw-at", `${off(box.left, box.width).toFixed(3)}px ${off(box.top, half ? box.height * (1 - HUB / 2) : box.height).toFixed(3)}px`);
  }

  /** The card's own colour; by night its dark one as it is (surfaceColor lays its half-clear glass over white). */
  private _cardRgb(frame: HTMLElement, night: boolean) {
    const nums = (v: string) => (v.match(/[\d.]+/g) ?? []).map(Number).slice(0, 3) as [number, number, number];
    // a card one sees through (no glass, frosted): what is behind it
    const cs = getComputedStyle(frame);
    const solid = Math.max(0, ...[...`${cs.backgroundColor} ${cs.backgroundImage}`.matchAll(/(?:rgba?|color)\(([^)]+)\)/g)].map((m) => (/rgb\(/.test(m[0]) ? 1 : Number(m[1].split(/[,/]/).length === 4 || m[1].includes("/") ? m[1].split(/[,/]/).pop() : 1))));
    if (solid < 0.5) {
      // (the wallpaper may still be on its way)
      if (!wallpaperUnder(frame) && this._waits++ < 8) window.setTimeout(() => this.requestUpdate(), 500);
      return backdropOf(frame).map(Math.round) as [number, number, number];
    }
    if (!night) return nums(surfaceColor(frame));
    const own = nums(getComputedStyle(frame).backgroundColor);
    const sum = own.length === 3 ? own[0] + own[1] + own[2] : 0;
    return sum > 0 && sum < 300 ? own : ([30, 32, 38] as [number, number, number]);
  }

  private _waits = 0;

  /** (the wallpaper stays as the page scrolls: another part of it comes behind the card) */
  private _scrolled = () => {
    clearTimeout(this._scrollTimer);
    this._scrollTimer = window.setTimeout(() => this.isConnected && this._config?.layout === "ring" && this._inkClear(), 120);
  };
  private _scrollTimer = 0;

  /** A card without glass: what stands in the ring's middle in the colour that reads on the wallpaper there. */
  private _inkClear() {
    const face = this.getAttribute("glass") === "none" ? this.renderRoot.querySelector<HTMLElement>(".btn.face") : null;
    if (!face) return;
    const dark = darkReads(backdropOf(face));
    face.parentElement!.style.setProperty("--clear-ink", dark ? "#1c1c1e" : "#fff");
    face.parentElement!.style.setProperty("--clear-halo", dark ? "rgba(255, 255, 255, 0.45)" : "rgba(0, 0, 0, 0.45)");
  }

  /* layout: ring */
  /** the marks' colours when each goes by the colour under it (tick_color: auto) */
  private _inks?: string[];
  /** the light on the ring, when there are several */
  private _picked = 0;
  /** what the ring was switched to set (a light with both white temperatures and colours) */
  private _ringMode = new Map<string, Mode>();
  private _ringLight?: RingLight;
  /** how strongly the ring shines now, on its way to the light's brightness */
  private _ringLevel = 0;
  private _drawRaf = 0;
  private _ringPainted = "";
  /** the card's colour under the ring, read once per look and not on every frame of a turn */
  private _ground?: { key: string; rgb: [number, number, number]; night: boolean; ink: string };
  /** the marks on the ring (their angles, turns) */
  private _ringMarks: number[] = [];
  /** which half of the ring the lens is on (the whites run both ways from warm to cool) */
  private _lower = false;
  /** the half the whites' marks are on: the lens's */
  private _marksLower = false;

  /** While the ring is turned only what moves is drawn, once a frame (_drawRing) – not all the card's glass with every update. */
  get glassQuiet() {
    if (this._config?.layout === "glass") return this._drag.size > 0;
    return this._config?.layout === "ring" && (this._drag.size > 0 || this._steps.has("swing") || this._steps.has("reveal"));
  }

  /** What moves (the lens, the colours spreading, the light coming up), all in one frame: drawn once, however many of them run. */
  private _steps = new Map<"swing" | "reveal" | "level", () => void>();
  private _stepRaf = 0;
  private _drawNow = false;
  private _move(what: "swing" | "reveal" | "level", ms: number, to: (x: number) => void) {
    // from its first frame on, not from here: a slow first render would skip the start
    let t0: number | undefined;
    const step = () => {
      const now = performance.now();
      const x = Math.min(1, (now - (t0 ??= now)) / ms);
      if (x === 1) this._steps.delete(what);
      to(x);
    };
    this._steps.set(what, step);
    this._stepRaf ||= requestAnimationFrame(this._run);
  }
  private _run = () => {
    this._stepRaf = 0;
    if (!this.isConnected) return this._steps.clear();
    const render = this._steps.has("swing") || this._steps.has("reveal");
    for (const step of [...this._steps.values()]) step();
    if (render) {
      // rendered and drawn within this frame: the lens over the colours of where it is, not of where it was
      this._drawNow = true;
      this.requestUpdate();
    } else this._drawRing();
    if (this._steps.size) this._stepRaf ||= requestAnimationFrame(this._run);
  };

  /** where the lens shows (its angle), on its way to the light's value */
  private _swingAt = 0;
  private _swingTo?: { key: string; mode?: Mode; to: number };
  /** the ring's colours before it was switched to setting something else, and how far they are gone (0–1) */
  private _fade?: { from: RingLight; x: number };
  /** where it is on its way to, and whether it goes to a finger put down elsewhere on the ring */
  private _goal = 0;
  private _chase = false;
  /** a mark takes the lens, or lets it go: a short spring */
  private _pull = false;

  /** how much of the ring's colours is out (0–1): switched on they spread from the lens round the ring, off they go back into it */
  private _reveal = 0;
  private _lit?: { id: string; on: boolean };
  private _litLevel = 1;
  /** where the lens was, for its way out: a light that is off tells no colour */
  private _litAt?: { key: string; f: number };

  private _spread(on: boolean) {
    this._steps.delete("reveal");
    const to = on ? 1 : 0;
    if (!canMove(this)) {
      this._reveal = to;
      return;
    }
    const from = this._reveal;
    this._move("reveal", on ? 1100 : 650, (x) => (this._reveal = x < 1 ? from + (to - from) * (on ? 1 - (1 - x) ** 2 : x * x * (3 - 2 * x)) : to));
  }

  /** coming in: how long till the lens sets off (ms), while the card has not rendered its light yet */
  private _enterIn?: number;
  private _enterTimer = 0;
  private _offEnter?: () => void;

  override connectedCallback() {
    super.connectedCallback();
    addEventListener("scroll", this._scrolled, { capture: true, passive: true });
    // coming in with a new page or room (core/motion): the lens travels to the light's value, as the thermostat's dial sweeps up
    this._offEnter = onEnter(this, (d) => this._enter(d + 300));
  }

  protected override firstUpdated(changed: PropertyValues) {
    super.firstUpdated?.(changed);
    if (inIntro()) this._enter(300);
  }

  /** The lens's entrance: from the empty / far end (a colour: from part of the way round) to the light's value. */
  private _enter(delay: number) {
    if (this._config && this._config.layout !== "ring" && this._config.layout !== "buttons") return this._enterBars(delay);
    if (this._config?.layout !== "ring" || !canMove(this)) return;
    const aim = this._swingTo;
    if (!aim) {
      this._enterIn = delay;
      this.requestUpdate();
      return;
    }
    const { mode, to } = aim;
    // brightness from the top, the whites from their farther end, a colour clockwise to its place
    const from = mode === "b" ? -0.25 : mode === "t" ? (Math.abs(to) > 0.25 ? 0 : to < 0 || !this._lower ? -0.5 : 0.5) : to - 0.42;
    this._steps.delete("swing");
    clearTimeout(this._enterTimer);
    this._fade = undefined;
    this._swingAt = from;
    this.requestUpdate();
    this._enterTimer = window.setTimeout(() => this._travel(from, to, 1200, (x) => 1 - (1 - x) ** 3), delay);
  }

  /** The lens from one angle to another (`_goal`: it may still move a little on the way). */
  private _travel(from: number, to: number, ms: number, ease: (x: number) => number) {
    const x0 = this._fade?.x ?? 0;
    this._goal = to;
    this._move("swing", ms, (x) => {
      const e = ease(x);
      this._swingAt = x < 1 ? from + (this._goal - from) * e : (this._swingTo?.to ?? this._goal);
      if (this._fade) this._fade = x < 1 ? { from: this._fade.from, x: x0 + (1 - x0) * e } : undefined;
      if (x === 1) this._chase = false;
    });
  }

  /**
   * The angle to show the lens at: picked elsewhere (a colour under the ring, another card, the lamp's
   * app, a tap elsewhere on the ring) it travels there along the ring, the shorter way round – turned by
   * hand it is at the finger.
   */
  private _swing(key: string, mode: Mode | undefined, to: number) {
    const last = this._swingTo;
    if (last?.key === key && last.mode === mode && last.to === to) return this._swingAt;
    // the ring set to something else (colour / temperature): quickly over, its old colours melting into the new
    const other = last?.key === key && last.mode !== mode;
    this._swingTo = { key, mode, to };
    // on its way already, and the place only shifts (the finger moves on, the lamp reports its value a little off): on without a new start
    if (last?.key === key && !other && this._enterIn === undefined && this._steps.has("swing")) {
      const goal = mode === "b" ? to : to + Math.round(this._goal - to);
      if ((this._drag.size && this._chase) || Math.abs(goal - this._goal) < 0.02) {
        this._goal = goal;
        return this._swingAt;
      }
    }
    if (this._enterIn !== undefined) {
      const delay = this._enterIn;
      this._enterIn = undefined;
      this._swingAt = to;
      this._enter(delay);
      return this._swingAt;
    }
    clearTimeout(this._enterTimer);
    this._steps.delete("swing");
    const from = this._swingAt;
    let d = to - from;
    if (mode !== "b") d -= Math.round(d);
    if (last?.key !== key || (this._drag.size && !this._chase) || (!other && !this._fade && Math.abs(d) < 0.006) || !canMove(this)) {
      this._fade = undefined;
      return (this._swingAt = to);
    }
    if (this._chase) {
      this._travel(from, from + d, this._pull ? 170 : 260 + 500 * Math.min(0.5, Math.abs(d)), (x) => 1 - (1 - x) ** 3);
      this._pull = false;
      return from;
    }
    if (other && this._ringLight) this._fade = { from: this._ringLight, x: 0 };
    this._travel(from, from + d, other ? 380 : 420 + 560 * Math.min(0.5, Math.abs(d)), (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2));
    return from;
  }

  /** The ring's colours and glass drawn in the next frame, however often it is asked for. */
  private _drawSoon() {
    if (this._drawNow) {
      this._drawNow = false;
      cancelAnimationFrame(this._drawRaf);
      this._drawRaf = 0;
      this._drawRing();
      return;
    }
    this._drawRaf ||= requestAnimationFrame(() => {
      this._drawRaf = 0;
      this._drawRing();
    });
  }

  private _drawRing() {
    const dial = this.shadowRoot?.querySelector<HTMLElement>(".dial");
    const halo = dial?.querySelector<HTMLCanvasElement>(".halo:not(.marked)");
    const marked = dial?.querySelector<HTMLCanvasElement>(".halo.marked");
    const ring = dial?.querySelector<HTMLElement>(".ring");
    const side = dial?.offsetWidth ?? 0;
    const light = this._ringLight;
    if (!halo || !ring || !light || !side) return;
    if (!this._ground || !this.glassQuiet) {
      const frame = this.shadowRoot!.querySelector<HTMLElement>(".frame")!;
      const night = this.nightNow();
      const rgb = this._cardRgb(frame, night);
      const tick = marked && dial!.querySelector<HTMLElement>(".rtick");
      this._ground = { key: rgb.join(), rgb, night, ink: tick ? getComputedStyle(tick).backgroundColor : "" };
    }
    const { key: gk, rgb, night, ink } = this._ground;
    const key = `${side}|${light.key}|${this._ringLevel.toFixed(3)}|${gk}|${night}|${marked ? this._ringMarks.join() + (this._inks ?? ink) : ""}`;
    const parts: HTMLElement[] = [];
    const knob = dial!.querySelector<HTMLElement>(".knob.liq");
    if (knob) parts.push(knob);
    if (key !== this._ringPainted) {
      this._ringPainted = key;
      ring.style.setProperty("--glass-liquid-hole", (side * RING_IN).toFixed(1));
      // the same ring at every size: its blur (it grows with its square), how far its edges bend and how deep
      // that goes, all in step with its side. The bend is given in parts of the wallpaper's width: left alone
      // it is as many px on a narrow card as on a wide one, and eats the colours there to a strip
      const wall = backdropFor(ring)?.rect.w ?? window.innerWidth;
      ring.style.setProperty("--glass-liquid-blur", (4.6 * Math.sqrt(side / 294)).toFixed(2));
      ring.style.setProperty("--glass-liquid-edge-intensity", ((0.19 * side) / wall).toFixed(5));
      ring.style.setProperty("--glass-liquid-edge-distance", (35.3 / side).toFixed(4));
      // (the lens too: on a narrow card its bend would reach past it, to the white beside the colours)
      if (knob) {
        knob.style.setProperty("--glass-liquid-edge-intensity", ((0.042 * side) / wall).toFixed(5));
        knob.style.setProperty("--glass-liquid-rim-intensity", ((0.021 * side) / wall).toFixed(5));
      }
      const k = this._ringLevel;
      paintRing(halo, side, { ...light, strength: (t) => light.strength(t) * k }, rgb, night);
      if (marked) paintMarks(marked, halo, side, this._ringMarks, this._inks ?? ink);
      if (ring.classList.contains("liq")) parts.unshift(ring);
    }
    this._glass.renderOnly(parts);
  }

  /** The light in the ring comes up and goes down over a moment, as a lamp does. */
  private _shine() {
    const to = this._ringTo;
    if (this._drag.size || Math.abs(to - this._ringLevel) < 0.005 || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      this._steps.delete("level");
      this._ringAim = to;
      this._ringLevel = to;
      this._drawSoon();
      return;
    }
    // on its way there already
    if (this._ringAim === to && this._steps.has("level")) return this._drawSoon();
    this._ringAim = to;
    const from = this._ringLevel;
    this._move("level", 420, (x) => (this._ringLevel = from + (to - from) * (1 - Math.pow(1 - x, 3))));
  }
  private _ringTo = 0;
  private _ringAim = -1;
  /** the light's colour as the browser reads it (a probe in the page): once per colour and look */
  private _plain?: { of: string; is: string };

  private _lights: LightItem[] = [];
  private _scenes: SceneItem[] = [];
  /** Value being dragged (0–1 along the bar), per light and mode: shown at once, sent while / when the finger stops. */
  private _drag = new Map<string, number>();
  private _sendTimer = new Map<string, number>();
  /** Brightness sent but not reported back yet. */
  private _pending = new Map<string, number>();
  /** What each light's bar sets right now (brightness unless switched); back to brightness after a while. */
  private _mode = new Map<string, Mode>();
  private _modeTimer = new Map<string, number>();

  protected override validateConfig(c: LightConfig) {
    if (!Array.isArray(c.lights) || !c.lights.length) throw new Error("`lights` needs at least one light or switch");
    this._lights = c.lights.map((l) => (typeof l === "string" ? { entity: l } : l)).filter((l) => l?.entity);
    this._scenes = (c.scenes ?? []).map((s) => (typeof s === "string" ? { entity: s } : s)).filter((s) => s?.entity);
    return c;
  }

  protected watchedEntities() {
    return [...this._lights.flatMap((l) => [l.entity, l.presets ?? "", l.off_scene ?? "", ...(l.entities ?? [])]), ...this._scenes.map((s) => s.entity)];
  }

  protected override hassChanged(hass: HomeAssistant) {
    // the light reached the dragged value: stop showing ours
    for (const [id, v] of this._pending) {
      const b = brightnessOf(hass.states[id]);
      if (b !== undefined && Math.abs(b - v) <= 2) this._pending.delete(id);
    }
  }

  static override hasOwnSidebar(c: Record<string, unknown>) {
    return c.layout === "glass" ? c.details !== "drawer" : c.drawers === "panel";
  }

  /** drawers: panel – its sidebar shows a light's whole settings (core/light-panel; the first light's, unless one is given), the rows of `sidebar` under them. */
  override ownSidebar(arg?: unknown) {
    const hass = this._hass;
    const c = this._config;
    const at = arg as { l: LightItem; name: string } | undefined;
    const l = at?.l ?? this._lights?.[0];
    if (!hass || !c || !l || !GlassLight.hasOwnSidebar(c as unknown as Record<string, unknown>)) return undefined;
    if (c.layout === "glass" || c.panel_view === "ring") return { title: at?.name ?? l.name ?? hass.states[l.entity]?.attributes.friendly_name ?? l.entity, el: this._ringFor(l, hass), sheet: { opacity: 94, blur: 60 } }; // (the tiles behind would show as patches of colour round the ring)
    const scenes = (l.scenes ?? []).map((x) => (typeof x === "string" ? { entity: x } : x));
    const card = Object.assign(document.createElement("glass-light-panel"), { hass, entity: l.entity, scenes }) as HTMLElement & { hass?: HomeAssistant };
    return { title: at?.name ?? l.name ?? hass.states[l.entity]?.attributes.friendly_name ?? l.entity, el: card };
  }

  /** A light on a glass ring for the sidebar, in this card's materials and choices. The sidebar is its surface: it has none of its own. */
  private _ringFor(l: LightItem, hass: HomeAssistant) {
    const c = this._config as unknown as Record<string, unknown>;
    const keep = ["ring_glass", "ring_color", "knob_glass", "knob_color", "tick_color", "lens_mark_color", "pill_glass", "pill_color", "icon_glass", "icon_on_glass", "icon_background", "icon_light", "modes_glass", "modes_color", "chips_glass", "chips_color", "presets_glass", "presets_color", "scenes_glass", "scenes_color", "fill_color", "active_color", "colors", "whites", "ticks", "snap", "ring", "modes_at", "fonts", "icons"];
    const own = Object.fromEntries(keep.filter((k) => c[k] !== undefined).map((k) => [k, c[k]]));
    const el = document.createElement("glass-light") as GlassLight & HTMLElement;
    el.setAttribute("nested", "");
    el.setAttribute("bare", "");
    // (its brightness in the accent, unless the fill has a colour of its own)
    const fill = has(c.fill_color as string | undefined) ? {} : { fill_color: `rgb(${this._accentRgb().join(", ")})`, fill_strength: 85 };
    el.setConfig({ modes_at: "center", ticks: true, snap: true, ...own, ...fill, type: "custom:glass-light", layout: "ring", glass: "home", accent: "light", show_light_name: false, lights: [l] } as unknown as LightConfig);
    el.hass = hass;
    return el as HTMLElement & { hass?: HomeAssistant };
  }

  /** drawers: panel – the light's whole settings from the right, kept in step with the states. */
  private _openPanel(l: LightItem, name: string) {
    if (!this._hass) return;
    haptic("light");
    this.openSidebar(this.ownSidebar({ l, name }));
  }

  /** fit: the lights closer together, then smaller, until all of them fit the card's height (a grid row lower than they need). */
  private _fitRo?: ResizeObserver;
  /** layout: ring – how far (px) a low card's dial can grow up into the header: round between the name and the buttons there. */
  private _reach(stage: HTMLElement): number {
    const frame = stage.closest<HTMLElement>(".frame")!;
    const f = frame.getBoundingClientRect();
    const k = f.width / (frame.offsetWidth || 1) || 1;
    const b = stage.getBoundingClientRect();
    const [x, bottom, w, h] = [(b.left + b.right) / 2 - f.left, b.bottom - f.top, b.width, b.height].map((v) => v / k);
    const gap = 6;
    const others = [...frame.querySelectorAll(".title > *, .rnames > *, .rmodes:not(.hub) .mode, .sbtn, .lscene")]
      .map((n) => n.getBoundingClientRect())
      .filter((n) => n.width)
      .map((n) => [(n.left - f.left) / k, (n.top - f.top) / k, (n.right - f.left) / k, (n.bottom - f.top) / k]);
    for (let up = Math.floor(Math.min(w - h, bottom - h - gap)); up > 0; up--) {
      const side = h + up;
      const y = bottom - side / 2;
      if (others.every(([l, t, r, u]) => Math.hypot(Math.max(l - x, 0, x - r), Math.max(t - y, 0, y - u)) >= side * RING_OUT + gap)) return up;
    }
    return 0;
  }
  /** layout: ring – what the card holds, as last fitted. */
  private _parts = "";
  /** layout: ring – a card too low for the dial and the rest: first without its state, then without the quick choices. */
  private _tighten() {
    const stage = this.shadowRoot?.querySelector<HTMLElement>(".stage");
    const was = this.getAttribute("tight");
    this.removeAttribute("tight");
    if (!stage) return;
    const before = -parseFloat(stage.style.marginTop || "0");
    stage.style.marginTop = "";
    if (!stage.clientHeight) return;
    if (stage.clientHeight < Math.min(stage.clientWidth, 200)) this.setAttribute("tight", "1");
    if (stage.clientHeight < Math.min(stage.clientWidth * 0.8, 170) && !this.hasAttribute("wide")) this.setAttribute("tight", "2");
    const up = this.hasAttribute("tight") ? this._reach(stage) : 0;
    stage.style.marginTop = up ? `${-up}px` : "";
    if (this.getAttribute("tight") !== was || up !== before) {
      this._snap();
      this._drawSoon();
    }
  }
  private _fit = () => {
    const frame = this.shadowRoot?.querySelector<HTMLElement>(".frame");
    // layout: ring – a tile clearly wider than tall: the dial beside its controls
    this.toggleAttribute("wide", this._config?.layout === "ring" && !!frame && frame.clientWidth > 380 && frame.clientWidth > frame.clientHeight * 1.35);
    if (this._config?.layout === "ring") this._tighten();
    if (this._config?.layout === "glass") return this._fitGlass();
    if (!frame || !frame.clientHeight || this._config?.layout === "buttons" || this._config?.layout === "ring") return this.removeAttribute("fit");
    let level = 0;
    this.removeAttribute("fit");
    while (frame.scrollHeight > frame.clientHeight + 1 && level < 3) this.setAttribute("fit", String(++level));
  };

  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    const ring = this.renderRoot.querySelector<HTMLElement>(".ring");
    this._paintUnder();
    if (this._config?.layout === "glass") this._paintBars();
    if (ring) this._shine();
    if (ring && !this.glassQuiet) {
      this._snap();
      this._inkClear();
    }
    const frame = this.shadowRoot?.querySelector<HTMLElement>(".frame");
    if (frame && !this._fitRo) {
      this._fitRo = new ResizeObserver(() => requestAnimationFrame(() => (this._fit(), this._config?.layout === "ring" && (this._snap(), this._drawSoon()), this._config?.layout === "glass" && this._paintBars())));
      this._fitRo.observe(frame);
    }
    // (what stands under the ring's dial comes and goes: the room is dealt out again)
    const parts = ring ? [...this.renderRoot.querySelectorAll(".rtools > *, .rnames")].map((x) => x.classList[0]).join() : "";
    if (changed.has("_config" as any) || parts !== this._parts) requestAnimationFrame(this._fit);
    this._parts = parts;
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    removeEventListener("scroll", this._scrolled, true);
    clearTimeout(this._scrollTimer);
    this._fitRo?.disconnect();
    this._fitRo = undefined;
    cancelAnimationFrame(this._drawRaf);
    cancelAnimationFrame(this._stepRaf);
    this._drawRaf = this._stepRaf = 0;
    this._steps.clear();
    this._chase = this._drawNow = false;
    this._lit = undefined;
    this._swingTo = this._fade = this._enterIn = undefined;
    for (const s of this._lens.values()) cancelAnimationFrame(s.raf);
    this._lens.clear();
    this._comes = this._unfolds = undefined;
    clearTimeout(this._enterTimer);
    this._offEnter?.();
    this._ringPainted = "";
    for (const t of this._sendTimer.values()) clearTimeout(t);
    for (const t of this._modeTimer.values()) clearTimeout(t);
  }

  /** A scene pair is on while its "on" scene ran last (a scene's state is when it last ran). */
  private _isOn(l: LightItem, st: HassEntity | undefined) {
    if (!st) return false;
    if (l.off_scene) {
      const off = this._hass?.states[l.off_scene];
      return Date.parse(st.state) > (off ? Date.parse(off.state) || 0 : 0);
    }
    if (l.entities?.length) return l.entities.some((id) => this._hass?.states[id]?.state === "on");
    return st.state === "on";
  }

  private _switch(l: LightItem) {
    if (l.off_scene) {
      const on = this._isOn(l, this._hass?.states[l.entity]);
      this._hass?.callService("scene", "turn_on", { entity_id: on ? l.off_scene : l.entity });
    } else if (l.entities?.length) {
      // a group: all off when any is on, else all on
      const on = this._isOn(l, this._hass?.states[l.entity]);
      this._hass?.callService("homeassistant", on ? "turn_off" : "turn_on", { entity_id: l.entities });
    } else this._toggle(l.entity);
  }

  private _toggle(id: string) {
    const domain = id.split(".")[0];
    this._hass?.callService(domain === "switch" ? "switch" : domain === "light" ? "light" : "homeassistant", "toggle", { entity_id: id });
  }

  /** Switch what the bar sets; it returns to brightness after 20 s without a touch. */
  private _setMode(id: string, m: Mode) {
    this._mode.set(id, m);
    clearTimeout(this._modeTimer.get(id));
    if (m !== "b") this._modeTimer.set(id, window.setTimeout(() => (this._mode.delete(id), this.requestUpdate()), 20000));
    this.requestUpdate();
  }

  /** The light set from a place on the bar (0–1) in the given mode. */
  private _apply(id: string, m: Mode, f: number) {
    const st = this._hass?.states[id];
    if (!st) return;
    if (m === "b") {
      const pct = Math.min(100, Math.max(1, Math.round(f * 100)));
      this._pending.set(id, pct);
      this._hass!.callService("light", "turn_on", { entity_id: id, brightness_pct: pct });
    } else if (m === "t") {
      const [lo, hi] = kelvinRange(st);
      this._hass!.callService("light", "turn_on", { entity_id: id, color_temp_kelvin: Math.round(lo + f * (hi - lo)) });
    } else {
      this._hass!.callService("light", "turn_on", { entity_id: id, hs_color: [Math.round(f * 360) % 360, 100] });
    }
  }

  /** `snap`: brightness levels the bar clicks to when let go near one (±4 %). */
  private _slide(id: string, m: Mode, e: PointerEvent, snap: number[] = []) {
    const el = e.currentTarget as HTMLElement;
    if (e.type === "pointerdown") el.setPointerCapture(e.pointerId);
    else if (!el.hasPointerCapture(e.pointerId)) return;
    const r = el.getBoundingClientRect();
    this._moved(id, m, e, Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), snap);
  }

  /** The ring turned: where the finger is round it, as a value (0–1). */
  private _turn(id: string, m: Mode, e: PointerEvent, marks: number[] = []) {
    const el = e.currentTarget as HTMLElement;
    if (e.type === "pointerdown") el.setPointerCapture(e.pointerId);
    else if (!el.hasPointerCapture(e.pointerId)) return;
    const r = el.getBoundingClientRect();
    const a = Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) / (Math.PI * 2);
    // put down away from the lens: it travels there (and on to where the finger goes meanwhile)
    if (e.type === "pointerdown") {
      const d = a - this._swingAt;
      this._chase = this._reveal > 0 && canMove(this) && Math.abs(d - Math.round(d)) > 0.02;
    }
    let f: number;
    if (m === "t") {
      // warm on the right, cool on the left, over the top and under the bottom alike
      f = Math.abs(a) * 2;
      this._lower = a > 0;
    } else if (m === "c") f = (a + 1) % 1;
    else {
      f = (a + 1.25) % 1;
      // the ends meet at the top: past it the value stays at the end it came from
      const was = this._drag.get(`${id}|b`);
      if (was !== undefined && Math.abs(was - f) > 0.5) f = was > 0.5 ? 1 : 0;
    }
    f = this._catch(f, m, marks, e);
    this._moved(id, m, e, f);
  }

  /** The mark the lens is held by now. */
  private _caught?: number;

  /** `snap`: the marks are magnets. Close to one – dragged there, or put down and held – the lens leaves the
   *  finger and springs onto it; it holds till the finger is a little further off than where it took it, then
   *  springs back to the finger. */
  private _catch(f: number, m: Mode, marks: number[], e: PointerEvent): number {
    const gap = (a: number, b: number) => (m === "c" ? a - b - Math.round(a - b) : a - b);
    let mark: number | undefined;
    for (const p of marks) if (mark === undefined || Math.abs(gap(f, p)) < Math.abs(gap(f, mark))) mark = p;
    if (e.type === "pointerdown") this._caught = undefined;
    if (mark === undefined) return f;
    // how far it pulls (the whites run twice round); marks close together share the way between them
    let reach = (m === "t" ? 2 : 1) * (this._caught === mark ? 0.038 : 0.026);
    for (const p of marks) if (Math.abs(gap(p, mark)) > 0.001) reach = Math.min(reach, Math.abs(gap(p, mark)) * 0.4);
    const now = Math.abs(gap(f, mark)) <= reach ? mark : undefined;
    if (now !== this._caught) {
      if (now !== undefined) haptic("selection");
      // (put down far from the lens it is on its long way already)
      if (canMove(this) && this._reveal > 0 && !(e.type === "pointerdown" && this._chase)) {
        this._steps.delete("swing");
        this._chase = this._pull = true;
      }
      this._caught = now;
    }
    return now ?? f;
  }

  /** A value set by a finger, on a bar or round the ring. */
  private _moved(id: string, m: Mode, e: PointerEvent, f: number, snap: number[] = []) {
    const el = e.currentTarget as HTMLElement;
    const key = `${id}|${m}`;
    this._drag.set(key, f);
    if (m !== "b") this._setMode(id, m); // keep the mode while dragging
    this.requestUpdate();
    // while dragging: a few updates a second; on release: the final value
    const send = () => {
      this._sendTimer.delete(key);
      const v = this._drag.get(key);
      if (v !== undefined) this._apply(id, m, v);
    };
    if (e.type === "pointerup" || e.type === "pointercancel") {
      if (m === "b") {
        const near = snap.find((p) => Math.abs(p - f * 100) <= 4);
        if (near !== undefined) this._drag.set(key, near / 100);
      }
      clearTimeout(this._sendTimer.get(key));
      send();
      if ((this._config.layout === "ring" || this._config.layout === "glass") && m !== "b") {
        // the knob stays where it was let go till the light says the same
        const f = this._drag.get(key)!;
        this._held = { key, f };
        clearTimeout(this._heldTimer);
        this._heldTimer = window.setTimeout(() => ((this._held = undefined), this.requestUpdate()), 1500);
      }
      this._drag.delete(key);
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
      this.requestUpdate();
    } else if (e.type !== "pointerdown" && !this._sendTimer.has(key)) this._sendTimer.set(key, window.setTimeout(send, 300));
  }

  private _held?: { key: string; f: number };
  private _heldTimer?: number;

  /** Its sidebar opened by the tap / hold: a bar pressed is let go without a change. */
  protected override sidebarWillOpen() {
    for (const t of this._sendTimer.values()) clearTimeout(t);
    this._sendTimer.clear();
    this._drag.clear();
    this.requestUpdate();
  }

  private _bar(l: LightItem, hass: HomeAssistant, cs: boolean) {
    const st = hass.states[l.entity];
    const on = this._isOn(l, st);
    const dim = brightnessOf(st);
    // the temperatures as chips under the bar: no temperature mode on it as well – the chips set it
    const tempChips = !!l.temperatures && modesOf(st).includes("t");
    const modes = modesOf(st).filter((m) => !(tempChips && m === "t"));
    const mode: Mode = modes.includes(this._mode.get(l.entity) as Mode) ? this._mode.get(l.entity)! : "b";
    const drag = this._drag.get(`${l.entity}|${mode}`);
    const color = this._config.active_color ?? "yellow";
    // the light's own colour for the fill when it has one, else a warm bulb
    const rgb = st?.attributes.rgb_color as number[] | undefined;
    const cf = this._config;
    const fillColor = has(cf.fill_color) ? cssColor(cf.fill_color) : on && rgb && cf.fill_source !== "accent" ? `rgb(${rgb.join(",")})` : cssColor(color);
    const name = l.name ?? st?.attributes.friendly_name ?? l.entity;
    // where the bar's value sits (0–1) and what it says
    let pos = 0;
    let state = !st ? (tr("Unavailable")) : on ? (tr("On")) : tr("Off");
    if (st && mode === "b" && dim !== undefined) {
      const shown = drag !== undefined ? Math.max(1, Math.round(drag * 100)) : (this._pending.get(l.entity) ?? dim);
      pos = on ? shown / 100 : 0;
      if (on) state = `${shown} %`;
    } else if (st && mode === "t") {
      const [lo, hi] = kelvinRange(st);
      const k = drag !== undefined ? lo + drag * (hi - lo) : Number(st.attributes.color_temp_kelvin) || lo;
      pos = (k - lo) / (hi - lo || 1);
      state = st.attributes.color_mode === "color_temp" || drag !== undefined ? `${Math.round(k / 50) * 50} K` : tr("Colour");
    } else if (st && mode === "c") {
      const hs = st.attributes.hs_color as number[] | undefined;
      const hue = drag !== undefined ? drag * 360 : (hs?.[0] ?? 0);
      pos = hue / 360;
      state = tr("Hue");
    }
    const target = withDefaults({ entity: l.entity, tap_action: { action: "none" }, hold_action: l.hold_action ?? { action: "more-info" } });
    const h = pressHandlers(
      () => target,
      // tap switches the light, hold opens its details – never both
      (kind: ActionKind) => (kind === "tap" ? this._switch(l) : runAction(this, hass, target, kind)),
    );
    const presets = l.presets ? hass.states[l.presets] : undefined;
    const all: string[] = presets?.attributes.options ?? [];
    const options = (l.preset_options?.length ? l.preset_options : all)
      .map((o) => (typeof o === "string" ? { option: o } : o) as { option: string; name?: string; icon?: string })
      .filter((o) => all.includes(o.option));
    const levels = dim !== undefined ? (l.levels ?? []) : [];
    const turnOn = (data: Record<string, unknown>) => this._hass?.callService("light", "turn_on", { entity_id: l.entity, ...data });
    const sliding = dim !== undefined;
    const slide = (e: PointerEvent) => this._slide(l.entity, mode, e, l.levels ?? []);
    // quick choices for what the bar sets
    let quick: unknown = nothing;
    // segmented control: one recessed track, the current choice lifted out of it
    const presetMat = part(this._config.presets_glass, this._config.presets_color, "liquid");
    const chip = part(this._config.chips_glass, this._config.chips_color, "flat");
    const seg = (items: { cur: boolean; label: unknown; icon?: string; dot?: string; act: () => void }[]) =>
      html`<div class="seg">
        ${items.map(
          (i) => html`<button
            class="segb ${i.cur ? "cur" : ""} ${i.dot ? "has-dot" : i.cur ? (presetMat?.cls ?? "") : (chip?.cls ?? "")}"
            title=${String(i.label)}
            aria-label=${String(i.label)}
            aria-pressed=${i.cur ? "true" : "false"}
            style=${i.dot ? `--c:${i.dot}` : i.cur ? (presetMat?.style ?? "") : (chip?.style ?? "")}
            @click=${i.act}
          >
            ${i.icon ? html`<ha-icon .icon=${i.icon}></ha-icon>` : nothing}
          </button>`,
        )}
      </div>`;
    // brightness levels are marks on the bar itself (it clicks to them), not buttons
    if (mode === "t" && st) {
      const [lo, hi] = kelvinRange(st);
      const k = Number(st.attributes.color_temp_kelvin);
      const isTemp = on && st.attributes.color_mode === "color_temp";
      quick = seg(
        this._choices().whites.map((w, i, all) => ({
          cur: isTemp && nearest(all.map((o) => Math.abs(k - Math.min(hi, Math.max(lo, o.k)))), 250) === i,
          dot: w.css,
          label: w.name,
          act: () => turnOn({ color_temp_kelvin: Math.min(hi, Math.max(lo, w.k)) }),
        })),
      );
    } else if (mode === "c") {
      const hs = st?.attributes.hs_color as number[] | undefined;
      const isColor = on && !!hs && st?.attributes.color_mode !== "color_temp";
      quick = html`<div class="swatches">
        ${this._choices().colors.map((q, i, all) => {
          const cur = isColor && nearest(all.map((o) => hueGap(hs[0], o.hs[0]) + Math.abs(hs[1] - o.hs[1]) / 50), 12) === i;
          return html`<button class="swatch control ${cur ? "cur" : ""}" aria-label=${q.name} style="--sw:${q.css}" @click=${() => turnOn({ hs_color: q.hs })}></button>`;
        })}
      </div>`;
    }
    // the current preset: exactly, or a variant of it ("Horni Svetlo Tepla" is "Horni svetlo"
    // in a warm white) – the longest option the state starts with
    const now = String(presets?.state ?? "").toLowerCase();
    const curOpt = options
      .map((o) => o.option)
      .filter((o) => now === o.toLowerCase() || now.startsWith(`${o.toLowerCase()} `))
      .sort((a, b) => b.length - a.length)[0];
    const presetSeg = options.length
      ? seg(
          options.map((o) => ({
            cur: o.option === curOpt,
            icon: o.icon,
            label: o.name ?? o.option,
            act: () => this._hass?.callService("select", "select_option", { entity_id: l.presets, option: o.option }),
          })),
        )
      : nothing;
    const scenes = this._sceneRow(l.scenes, hass, on ? st : undefined);
    // temperatures: warm / neutral / cool as labelled chips under the brightness bar
    let temps: unknown = nothing;
    if (tempChips && st) {
      const [lo, hi] = kelvinRange(st);
      const k = Number(st.attributes.color_temp_kelvin);
      const isTemp = on && st.attributes.color_mode === "color_temp";
      temps = html`<div class="tchips">
        ${this._choices().whites.map((w, i, all) => {
          const kk = Math.min(hi, Math.max(lo, w.k));
          const cur = isTemp && nearest(all.map((o) => Math.abs(k - Math.min(hi, Math.max(lo, o.k)))), 250) === i;
          return html`<button
            class="tchip ${cur ? `cur ${presetMat?.cls ?? ""}` : (chip?.cls ?? "")}"
            style="--c:${w.css};${(cur ? presetMat : chip)?.style ?? ""}"
            aria-pressed=${cur ? "true" : "false"}
            aria-label=${w.name}
            title=${w.name}
            @click=${() => (haptic("light"), turnOn({ color_temp_kelvin: kk }))}
          >
            <i class="tdot"></i><span>${w.name}</span>
          </button>`;
        })}
      </div>`;
    }
    // one row under the bar, for what the bar sets: scenes (and presets) with brightness, the quick temperatures / colours otherwise
    const row = mode === "b" ? html`${temps}${presetSeg}${scenes}` : quick;
    const hasTray = mode === "b" ? temps !== nothing || presetSeg !== nothing || scenes !== nothing : quick !== nothing;
    // what the bar sets: on the bar, or (a narrow tile) in a row of its own under it
    const modesBar = (where: "in" | "out") =>
      modes.length > 1 && on
        ? html`<div class="modes ${where}">
            ${modes.map(
              (m) => html`<button
                class="mode ${m === mode ? `cur ${modeMat?.cls ?? ""}` : ""}"
                style=${m === mode ? (modeMat?.style ?? "") : ""}
                aria-label=${m}
                @pointerdown=${(e: Event) => e.stopPropagation()}
                @click=${(e: Event) => (e.stopPropagation(), this._setMode(l.entity, m))}
              >
                <ha-icon .icon=${MODE_ICON[m]}></ha-icon>
              </button>`,
            )}
          </div>`
        : nothing;
    const c = this._config;
    const icon = this._icon(on);
    const pill = glPart(c.pill_glass, c.pill_color, "flat");
    const tune = glPart(c.settings_glass, c.settings_color, "frosted");
    const tray = part(c.tray_glass, c.tray_color, "flat");
    const modeMat = part(c.modes_glass, c.modes_color, "dark");
    return html`<div class="light ${this._way(l.entity, on)} ${this._comes ? `comes-${this._comes}` : ""} ${drag !== undefined ? "grab" : ""}" style="--i:${this._lights.indexOf(l)}">
      <div
        class="lbar ${pill ? pill.cls : "plain"} ${on ? "on" : ""} ${dim === undefined ? "switch" : ""} ${c.show_light_name === false && c.show_state === false ? "bare" : ""} mode-${mode} fill-${c.fill_style ?? "fade"}"
        style="${pill ? `${pill.style};` : ""}--fill:${fillColor};--fill-a:${c.fill_strength ?? 34};--pos:${pos};--pct:${Math.round(pos * 100)}"
        @click=${dim === undefined ? () => this._switch(l) : nothing}
      >
        ${sliding ? html`<i class="fill"></i>` : nothing}
        <div
          class="btn ${icon.cls}"
          role="button"
          aria-label=${name}
          title=${name}
          aria-pressed=${on ? "true" : "false"}
          style=${icon.style}
          @pointerdown=${(e: PointerEvent) => (e.stopPropagation(), h.down(e))}
          @pointermove=${h.move}
          @pointerup=${(e: PointerEvent) => (e.stopPropagation(), h.up(e))}
          @pointercancel=${h.cancel}
          @contextmenu=${h.context}
          @click=${(e: Event) => e.stopPropagation()}
        >
          ${l.icon ? html`<ha-icon .icon=${l.icon}></ha-icon>` : st ? html`<ha-state-icon .hass=${hass} .stateObj=${st}></ha-state-icon>` : nothing}
        </div>
        <div
          class="slider"
          @pointerdown=${sliding ? slide : nothing}
          @pointermove=${sliding ? slide : nothing}
          @pointerup=${sliding ? slide : nothing}
          @pointercancel=${sliding ? slide : nothing}
        >
          ${mode !== "b" ? html`<i class="thumb"></i>` : nothing}
          ${mode === "b" && on ? levels.filter((p) => p > 0 && p < 100).map((p) => html`<i class="tick" style="left:${p}%"></i>`) : nothing}
          ${c.show_light_name === false ? nothing : html`<span class="lname">${name}</span>`}
          ${c.show_state === false ? nothing : html`<span class="lstate">${state}</span>`}
        </div>
        ${c.drawers === "panel"
          ? html`<button
              class="tune ${tune ? tune.cls : ""}"
              style=${tune?.style ?? ""}
              aria-label=${tr("Settings")}
              title=${tr("Settings")}
              @pointerdown=${(e: Event) => e.stopPropagation()}
              @click=${(e: Event) => (e.stopPropagation(), this._openPanel(l, name))}
            >
              <ha-icon icon="mdi:tune-variant"></ha-icon>
            </button>`
          : modesBar("in")}
      </div>
      ${c.drawers === "panel"
        ? nothing
        : // the temperatures stay while it's off too (a tap lights it in that white): else the card empties
          (on && (hasTray || modes.length > 1)) || (!on && hasTray && (c.drawers === "always" || temps !== nothing))
        ? html`<div class="tray ${hasTray ? "" : "modes-only"} ${on ? "" : "unlit"} ${tray?.cls ?? ""}" style=${tray?.style ?? ""}>${modesBar("out")}${hasTray ? row : nothing}</div>`
        : nothing}
    </div>`;
  }

  /** The bulb's button: own material / backing / symbol colours (icon_*), else the control glass lit by `active_color`. */
  private _icon(on: boolean) {
    const c = this._config;
    const color = c.active_color ?? "yellow";
    const fill = on ? tint(color) : undefined;
    const accent = cssColor(color);
    const ownBg = !!c.icon_background;
    const lit = !!fill && !ownBg;
    // the symbol's colours: icons.icon / icon_on (core/card-parts)
    const onColor = c.icons?.icon_on?.color;
    const offColor = c.icons?.icon?.color;
    const sym = on ? (has(onColor) ? cssColor(onColor) : ownBg ? accent : undefined) : has(offColor) ? cssColor(offColor) : undefined;
    const bg = c.icon_background === "none" ? "transparent" : ownBg ? tint(c.icon_background) : undefined;
    // off and on each with its own material (icon_glass / icon_on_glass); unset → the control glass
    const m = on ? c.icon_on_glass : c.icon_glass;
    // off, liquid glass drawn by WebGL (it bends the card's colour)
    if (!on && (m === "liquid-gl" || m === "dark-liquid-gl"))
      return { cls: liqPart(m).cls, style: `${sym ? `color:${sym};` : ""}--glow:${accent}` };
    // off, by default: frosted glass, as the minimal thermostat's ▲ / ▼
    if (!m && !on && !ownBg) return { cls: "frost", style: `${sym ? `--fg:${sym};` : ""}--glow:${accent}` };
    if (m)
      return {
        cls: `mat mat-${m} ${lit ? "on" : ""} ${on ? "glow" : ""}`,
        style: `${ownBg ? (bg === "transparent" ? "" : `${matTint(c.icon_background)};`) : lit ? `${matTint(color, 70)};` : ""}${sym ? `color:${sym};` : ""}--glow:${accent}`,
      };
    return {
      cls: `control ${lit ? "active glow" : ""} ${ownBg ? "own-bg" : ""} ${sym ? "own-fg" : ""}`,
      style: `${ownBg ? `--bg:${bg};${bg === "transparent" ? "" : `--sheen:${SHEEN};`}` : lit ? `--bg:${fill};--accent:${accent};` : ""}${sym ? `--fg:${sym};` : ""}--glow:${accent}`,
    };
  }

  /**
   * Scenes as small round buttons with their picture (the name as a tooltip), quiet until
   * one is what the light shows: the last one run, no earlier than the light came on.
   */
  private _sceneRow(list: (SceneItem | string)[] | undefined, hass: HomeAssistant, light?: HassEntity) {
    const scenes = (list ?? []).map((x) => (typeof x === "string" ? { entity: x } : x)).filter((x) => x?.entity);
    if (!scenes.length) return nothing;
    const ran = (id: string) => Date.parse(hass.states[id]?.state ?? "") || 0;
    const last = scenes.reduce<SceneItem | undefined>((a, b) => (!a || ran(b.entity) > ran(a.entity) ? b : a), undefined);
    const since = light ? Date.parse(light.last_changed) - 5000 : Infinity;
    const cur = last && ran(last.entity) >= since ? last.entity : undefined;
    const mat = part(this._config.scenes_glass, this._config.scenes_color, "frosted");
    // layout: glass, and its ring in the sidebar: as big as the bar's buttons, in full colour, each with its name
    if (this._config.layout === "glass" || this.hasAttribute("bare"))
      return html`<div class="lscenes">
        ${scenes.map((sc, n) => {
          const name = sc.name ?? hass.states[sc.entity]?.attributes.friendly_name ?? sc.entity;
          return html`<button
            class="lscene ${sc.entity === cur ? "cur" : ""}"
            style="--n:${n}"
            title=${name}
            aria-pressed=${sc.entity === cur ? "true" : "false"}
            @click=${() => (haptic("light"), this._hass?.callService("scene", "turn_on", { entity_id: sc.entity }))}
          >
            <i class="lspic ${mat?.cls ?? ""}" style=${mat?.style ?? ""}>${sc.image ? html`<i class="simg" style="background-image:url('${assetUrl(sc.image)}')"></i>` : html`<ha-icon .icon=${sc.icon ?? "mdi:palette"}></ha-icon>`}</i>
            <span>${name}</span>
          </button>`;
        })}
      </div>`;
    return html`<div class="scenes">
      ${scenes.map((sc) => {
        const name = sc.name ?? hass.states[sc.entity]?.attributes.friendly_name ?? sc.entity;
        return html`<button
          class="sbtn ${mat ? mat.cls : "control"} ${sc.entity === cur ? "cur" : ""}"
          style=${mat?.style ?? ""}
          title=${name}
          aria-label=${name}
          @click=${() => this._hass?.callService("scene", "turn_on", { entity_id: sc.entity })}
        >
          ${sc.image ? html`<i class="simg" style="background-image:url('${assetUrl(sc.image)}')"></i>` : html`<ha-icon .icon=${sc.icon ?? "mdi:palette"}></ha-icon>`}
        </button>`;
      })}
    </div>`;
  }

  /** layout: buttons – a light as a round button (the bulb), its name under it. */
  private _button(l: LightItem, hass: HomeAssistant) {
    const st = hass.states[l.entity];
    const on = this._isOn(l, st);
    const name = l.name ?? st?.attributes.friendly_name ?? l.entity;
    const target = withDefaults({ entity: l.entity, tap_action: { action: "none" }, hold_action: l.hold_action ?? { action: "more-info" } });
    const h = pressHandlers(
      () => target,
      // tap switches the light, hold opens its details – never both
      (kind: ActionKind) => (kind === "tap" ? this._switch(l) : runAction(this, hass, target, kind)),
    );
    const icon = this._icon(on);
    return html`<div class="bitem">
      <div
        class="btn ${icon.cls}"
        role="button"
        aria-pressed=${on ? "true" : "false"}
        title=${name}
        style=${icon.style}
        @pointerdown=${h.down}
        @pointermove=${h.move}
        @pointerup=${h.up}
        @pointercancel=${h.cancel}
        @contextmenu=${h.context}
      >
        ${l.icon ? html`<ha-icon .icon=${l.icon}></ha-icon>` : st ? html`<ha-state-icon .hass=${hass} .stateObj=${st}></ha-state-icon>` : nothing}
      </div>
      ${this._config.show_light_name === false ? nothing : html`<span class="slabel">${name}</span>`}
    </div>`;
  }

  /** layout: ring – a light as a ring of glass with its light in it, the switch in the middle, the brightness under it. */
  private _ring(hass: HomeAssistant) {
    const c = this._config;
    const l = this._lights[Math.min(this._picked, this._lights.length - 1)];
    if (!l) return nothing;
    const id = l.entity;
    const st = hass.states[id];
    const on = this._isOn(l, st);
    const dim = brightnessOf(st);
    const modes = modesOf(st);
    const name = l.name ?? st?.attributes.friendly_name ?? id;
    // what it sets: as picked on the card, as configured, else the first the light can
    const can = (m?: Mode) => (m && modes.includes(m) ? m : undefined);
    const mode = can(this._ringMode.get(id)) ?? can(c.ring && RING_MODE[c.ring]) ?? can("c") ?? can("t") ?? can("b");
    const value = (m: Mode) => this._drag.get(`${id}|${m}`) ?? (this._held?.key === `${id}|${m}` ? this._held.f : undefined);
    const bright = !on ? 0 : dim === undefined ? 100 : Math.max(1, Math.round((this._drag.get(`${id}|b`) ?? (this._pending.get(id) ?? dim) / 100) * 100));
    const rgb = st?.attributes.rgb_color as number[] | undefined;
    const rtone = this._fillTone("glass");
    // in the sidebar, on a coloured fill: what stands on it in the colour that reads there, past its end in the card's own
    const says = () => html`<ha-icon icon="mdi:white-balance-sunny"></ha-icon>${c.show_state === false ? nothing : html`<span class="lstate">${state}</span>`}`;
    const inkOn = this.hasAttribute("bare") && rtone && c.fill_style !== "none" ? this._inkOn(rtone, (c.fill_strength ?? 60) / 100) : undefined;
    const own = has(c.fill_color) ? cssColor(c.fill_color) : on && rgb && c.fill_source !== "accent" ? `rgb(${rgb.join(",")})` : cssColor(c.active_color ?? "yellow");

    // the knob: its value, its angle (turns from the right, clockwise)
    let f: number | undefined;
    let said = "";
    let kelvin: number | undefined;
    if (mode === "t") {
      const [lo, hi] = kelvinRange(st);
      const isTemp = st.attributes.color_mode === "color_temp" || !st.attributes.color_mode;
      f = value("t") ?? (on && isTemp ? ((Number(st.attributes.color_temp_kelvin) || lo) - lo) / (hi - lo || 1) : undefined);
      if (f === undefined && on) {
        // in a colour now: the lens at the white nearest to it (no quick choice is marked, it is none of them)
        const near = kelvinOf(st.attributes.xy_color as number[] | undefined);
        if (near) f = Math.min(1, Math.max(0, (near - lo) / (hi - lo || 1)));
      } else if (f !== undefined) said = `${(kelvin = Math.round((lo + f * (hi - lo)) / 50) * 50)} K`;
    } else if (mode === "c") {
      const hs = st.attributes.hs_color as number[] | undefined;
      f = value("c") ?? (on && hs ? hs[0] / 360 : undefined);
      if (f !== undefined) said = `${Math.round(f * 360)}°`;
    } else if (mode === "b") {
      f = on ? bright / 100 : undefined;
      said = `${bright} %`;
    }
    // switched on / off: the lens sets off to its value, the colours spread from it (off: they go back)
    if (this._lit?.id !== id) {
      this._steps.delete("reveal");
      this._reveal = on ? 1 : 0;
    } else if (this._lit.on !== on) {
      if (on && this._reveal < 0.05 && !this._drag.size && canMove(this)) this._enterIn = 0;
      this._spread(on);
    }
    this._lit = { id, on };
    const litKey = `${id}|${mode}`;
    if (on) this._litAt = f === undefined ? undefined : { key: litKey, f };
    else if (f === undefined && this._reveal > 0 && this._litAt?.key === litKey) f = this._litAt.f;
    const to = f === undefined ? 0 : mode === "t" ? (f / 2) * (this._lower ? 1 : -1) : mode === "c" ? f : f - 0.25;
    const angle = this._swing(`${id}|${f === undefined}`, mode, to);
    const of = `${own}|${themeKey(this)}|${this.hasAttribute("dark")}`;
    if (this._plain?.of !== of) this._plain = { of, is: resolveColor(this, own ?? "#ffd60a") ?? "rgb(255, 214, 10)" };
    // a white as the ring shows it there, not the light's rgb for it (a neutral white reads as peach)
    const plain = mode === "t" && f !== undefined ? `rgb(${ringWhiteAt(f).map(Math.round).join(", ")})` : this._plain.is;
    // the colours as the air card shows its scale: in full where the light is, faint in the rest
    // (the whites are pale as they are: hardly fainter away from the lens, or they would be lost in the card's white)
    const faint = mode === "t" ? 0.1 : 0.42;
    const near = (t: number) => {
      const d = Math.abs(((((t - angle) % 1) + 1.5) % 1) - 0.5) * 2;
      const x = Math.min(1, Math.max(0, (d - 0.1) / 0.5));
      return f === undefined ? 0.5 : 1 - faint * x * x * (3 - 2 * x);
    };
    if (mode === "c") this._ringLight = { color: hueAt, strength: near, key: `c${angle.toFixed(4)}|${f === undefined}` };
    else if (mode === "t") this._ringLight = { color: (t) => ringWhiteAt(Math.abs(((t + 1.5) % 1) - 0.5) * 2), strength: near, key: `t${angle.toFixed(4)}|${f === undefined}` };
    else {
      const rgb = (plain.startsWith("#") ? [1, 3, 5].map((i) => parseInt(plain.slice(i, i + 2), 16)) : plain.match(/[\d.]+/g)!.slice(0, 3).map((v) => Number(v) * (plain.startsWith("color(") ? 255 : 1))) as [number, number, number];
      const upTo = mode === "b" ? (f === undefined ? 0 : angle + 0.25) : 1;
      this._ringLight = { color: () => rgb, strength: (t) => ((t + 0.25) % 1 <= upTo ? 1 : 0.22), key: `b${upTo}|${plain}` };
    }
    if (this._fade) {
      const { from, x } = this._fade;
      const now = this._ringLight;
      this._ringLight = {
        color: (t) => {
          const a = from.color(t);
          const b = now.color(t);
          return [a[0] + (b[0] - a[0]) * x, a[1] + (b[1] - a[1]) * x, a[2] + (b[2] - a[2]) * x];
        },
        strength: (t) => from.strength(t) + (now.strength(t) - from.strength(t)) * x,
        key: `${from.key}>${now.key}|${x.toFixed(3)}`,
      };
    }
    if (this._reveal < 1) {
      const all = this._ringLight;
      const mid = f === undefined ? -0.25 : angle;
      const out = this._reveal * 1.35;
      this._ringLight = {
        color: all.color,
        strength: (t) => {
          const d = Math.abs(((((t - mid) % 1) + 1.5) % 1) - 0.5) * 2;
          const x = Math.min(1, Math.max(0, (out - d) / 0.35));
          return all.strength(t) * x * x * (3 - 2 * x);
        },
        key: `${all.key}~${this._reveal.toFixed(3)}`,
      };
    }
    // dimmed it still shows which colour it is; brighter, more of it
    if (on) this._litLevel = mode === "b" ? 1 : 0.55 + 0.45 * Math.sqrt(bright / 100);
    this._ringTo = on || this._reveal > 0 ? this._litLevel : 0;

    const target = withDefaults({ entity: id, tap_action: { action: "none" }, hold_action: l.hold_action ?? { action: "more-info" } });
    const h = pressHandlers(
      () => target,
      (kind: ActionKind) => (kind === "tap" ? (haptic("light"), this._switch(l)) : runAction(this, hass, target, kind)),
    );
    // marks on the ring (`ticks`) and its magnets (`snap`): the quick choices' places as values of the ring (0–1)
    let marks: number[] = [];
    if (mode === "c") marks = this._choices().colors.map((q) => q.hs[0] / 360);
    else if (mode === "t") {
      const [lo, hi] = kelvinRange(st);
      marks = this._choices().whites.map((w) => Math.min(1, Math.max(0, (w.k - lo) / (hi - lo || 1))));
    } else if (mode === "b") marks = (l.levels ?? [25, 50, 75, 100]).map((p) => p / 100);
    // (the whites run down both halves: one mark for each, on the half the lens is on; they change over only
    // once it is clear of the ends, not back and forth on them)
    if (mode === "t" && f !== undefined && f > 0.04 && f < 0.96) this._marksLower = this._lower;
    const half = mode !== "t" ? "" : this._marksLower ? "low" : "up";
    const at = !c.ticks ? [] : mode === "t" ? marks.map((v) => (half === "low" ? v : -v) / 2) : mode === "b" ? marks.map((v) => v - 0.25) : marks;
    this._ringMarks = at;
    const ground = this._ground?.rgb ?? (this.nightNow() ? [30, 32, 38] : [246, 246, 248]);
    const inkAt = (a: number) => contrastText(ringAt(this._ringLight!, a, ground as [number, number, number], this._litLevel));
    const auto = (v?: string) => v?.trim().toLowerCase() === "auto";
    this._inks = auto(c.tick_color) ? at.map(inkAt) : undefined;
    const tickInk = (i: number) => (this._inks ? `background:${this._inks[i]};` : has(c.tick_color) ? `background:${cssColor(c.tick_color)};` : "");
    const lensInk = auto(c.lens_mark_color) ? `color:${inkAt(angle)};` : has(c.lens_mark_color) ? `color:${cssColor(c.lens_mark_color)};` : "";
    const turn = mode ? (e: PointerEvent) => this._turn(id, mode, e, c.snap ? marks : []) : nothing;
    const ring = liqPart(c.ring_glass ?? "liquid-gl", c.ring_color);
    const knob = liqPart(c.knob_glass ?? "liquid-gl", c.knob_color);
    const face = on ? c.icon_on_glass : c.icon_glass;
    const faceMat = face === "liquid-gl" || face === "dark-liquid-gl" ? liqPart(face, has(c.icon_background) ? c.icon_background : undefined) : part(face, has(c.icon_background) ? c.icon_background : undefined, "flat");
    const pill = glPart(c.pill_glass ?? "liquid-gl", c.pill_color, "flat");
    const chip = part(c.chips_glass, c.chips_color, "flat");
    const picked = part(c.presets_glass, c.presets_color, "liquid");
    const modeMat = part(c.modes_glass, c.modes_color, "dark");
    const send = (data: Record<string, unknown>) => (haptic("light"), (this._held = undefined), this._hass?.callService("light", "turn_on", { entity_id: id, ...data }));
    const x = 50 + RING_MID * 100 * Math.cos(angle * Math.PI * 2);
    const y = 50 + RING_MID * 100 * Math.sin(angle * Math.PI * 2);
    const use = c.accent ?? "accent";
    // the ring's edge lit by the lens, next to it
    const beam = this._ringLight.color(((angle % 1) + 1) % 1).map(Math.round).join(", ");
    const shine = `--c:rgb(${beam});rotate:${(angle * 360).toFixed(1)}deg;opacity:${Math.min(1, this._reveal * 2).toFixed(3)}`;
    // and the switch's glyph, from the side the lens is on
    const glyphLit = f !== undefined && use !== "none" && c.icon_light !== false && this._reveal > 0;
    const glyph = `--c:rgb(${beam});--by:${Math.round(this._reveal * 45)}%`;
    // the arrow keys on the knob
    const keys = (e: KeyboardEvent) => {
      const d = { ArrowRight: 0.05, ArrowUp: 0.05, ArrowLeft: -0.05, ArrowDown: -0.05 }[e.key];
      if (!d || !mode || f === undefined) return;
      e.preventDefault();
      this._apply(id, mode, mode === "c" ? (f + d + 1) % 1 : Math.min(1, Math.max(0, f + d)));
    };

    // quick choices: the whites, or the colours
    const choices = this._choices();
    const sat = Number((st?.attributes.hs_color as number[] | undefined)?.[1] ?? 100);
    // as big in both modes, by the longer row: the row's height, and with it the ring, stays as it is
    const most = Math.max(1, modes.includes("c") ? choices.colors.length : 0, modes.includes("t") ? choices.whites.length : 0);
    let quick: unknown = nothing;
    // a glass one can see through lies on the colour, a dark or solid one is a bed round it
    const bed = (m?: { cls: string }) => !!m && /mat-(dark|home)/.test(m.cls);
    if (mode === "t") {
      const [lo, hi] = kelvinRange(st);
      quick = html`<div class="rquick" style="--n:${most}">
        ${choices.whites.map((w, i, all) => {
          const kk = Math.min(hi, Math.max(lo, w.k));
          const cur = kelvin !== undefined && nearest(all.map((o) => Math.abs(kelvin - Math.min(hi, Math.max(lo, o.k)))), 250) === i;
          const mat = cur ? picked : chip;
          return html`<button class="rchip ${cur ? "cur" : ""} ${bed(mat) ? mat!.cls : ""}" style="--c:${w.css};${bed(mat) ? mat!.style : ""}" aria-pressed=${cur ? "true" : "false"} aria-label=${w.name} title=${w.name} @click=${() => send({ color_temp_kelvin: kk })}>
            <i class=${mat && !bed(mat) ? mat.cls : ""} style=${mat && !bed(mat) ? mat.style : ""}></i></button>`;
        })}
      </div>`;
    } else if (mode === "c") {
      quick = html`<div class="rquick" style="--n:${most}">
        ${choices.colors.map((q, i, all) => {
          const cur = on && f !== undefined && st.attributes.color_mode !== "color_temp" && nearest(all.map((o) => hueGap(f * 360, o.hs[0]) + Math.abs(sat - o.hs[1]) / 50), 12) === i;
          const mat = cur ? picked : chip;
          return html`<button class="rchip ${cur ? "cur" : ""} ${bed(mat) ? mat!.cls : ""}" style="--c:${q.css};${bed(mat) ? mat!.style : ""}" aria-pressed=${cur ? "true" : "false"} aria-label=${q.name} title=${q.name} @click=${() => send({ hs_color: q.hs })}><i class=${mat && !bed(mat) ? mat.cls : ""} style=${mat && !bed(mat) ? mat.style : ""}></i></button>`;
        })}
      </div>`;
    }
    const ways = modes.filter((m) => m !== "b").reverse();
    // colour / temperature: in the card's header, without one in the corners the round dial leaves free; or in
    // the brightness bar (while there is one), or in the middle under the switch
    const several = ways.length > 1 && !!mode;
    const spot = !several ? undefined : c.modes_at === "center" ? "hub" : c.modes_at === "bar" && dim !== undefined && mode !== "b" ? "inbar" : c.name && c.show_name !== false ? "headed" : "corners";
    const split = spot === "hub";
    const way = (m: Mode, to: Mode, cls: string) => {
      const cur = m === mode;
      // in the ring's middle lit by the lens as the switch is: more, the nearer it is (colour lower left, temperature lower right)
      const lit = glyphLit && split;
      const by = Math.round(this._reveal * 45 * (0.7 + 0.3 * Math.cos((angle - (m === ways[0] ? 0.375 : 0.125)) * Math.PI * 2)));
      return html`<button class="mode ${cls} ${cur ? `cur ${modeMat?.cls ?? ""}` : ""}" style=${cur ? (modeMat?.style ?? "") : ""} aria-label=${m === "t" ? tr("Temperature") : m === "b" ? tr("Brightness") : tr("Colour")} @pointerdown=${(e: Event) => e.stopPropagation()} @click=${() => (haptic("selection"), this._ringMode.set(id, to), this.requestUpdate())}>
        <ha-icon class=${lit ? "beam" : ""} style=${lit ? `--c:rgb(${beam});--by:${by}%` : ""} .icon=${MODE_ICON[m]}></ha-icon>
      </button>`;
    };
    // (a narrow header or bar has room for one: it shows what the ring sets now, a tap goes to the next. A ring
    // set to brightness comes back to it: the one after the last, or the picked one tapped again)
    const round: Mode[] = c.ring === "brightness" && modes.includes("b") ? ["b", ...ways] : ways;
    const back = (m: Mode): Mode => (m === mode && round[0] === "b" ? "b" : m);
    const pick =
      spot && mode
        ? html`<div class="modes rmodes ${spot}">
            ${ways.map((m) => way(m, back(m), "each"))}${spot === "headed" || spot === "inbar" ? way(mode, round[(round.indexOf(mode) + 1) % round.length], "one") : nothing}
          </div>`
        : nothing;
    const choicesShown = quick !== nothing && c.show_choices !== false;
    // nothing to set beside the dial (a plain switch, a brightness ring): a wide tile keeps the dial in its middle
    const solo = !choicesShown && (dim === undefined || mode === "b") && !l.scenes?.length;
    const slide = (e: PointerEvent) => this._slide(id, "b", e, l.levels ?? []);
    const state = !st ? tr("Unavailable") : !on ? tr("Off") : dim === undefined ? tr("On") : `${bright} %`;
    // the tint's colour: the light's own only once it has settled – over the whole card and under its bar's glass
    // it would be painted anew with every frame of a turn
    if (use === "none") this._tone = undefined;
    else if (use !== "light") this._tone = { css: "", rgb: this._accentRgb() };
    else if (!this._tone || (on && (!this.glassQuiet || this._reveal === 0))) this._tone = this._tone?.css === plain ? this._tone : { css: plain, rgb: this._rgb(plain) };
    return html`<div class="rlight ${on ? "on" : ""} ${solo ? "solo" : ""} tone-${use}" style="--fill:${plain};${this._tone ? `--accent:rgb(${this._tone.rgb.join(", ")});` : ""}--fill-a:${c.fill_strength ?? 34}">
      ${!this._tone ? nothing : html`<i class="rtint" aria-hidden="true"></i>`}
      ${spot === "headed" ? pick : nothing}
      ${this._lights.length > 1
        ? html`<div class="rnames">
            ${this._lights.map((x, i) => {
              const cur = x === l;
              const mat = cur ? picked : chip;
              return html`<button class="tchip rname ${cur ? "cur" : ""} ${mat?.cls ?? ""}" style=${mat?.style ?? ""} aria-pressed=${cur ? "true" : "false"} @click=${() => ((this._picked = i), this.requestUpdate())}>
                <span>${x.name ?? hass.states[x.entity]?.attributes.friendly_name ?? x.entity}</span>
              </button>`;
            })}
          </div>`
        : nothing}
      <div class="stage">
        <div class="dial">
          <canvas class="halo" aria-hidden="true"></canvas>
          ${at.length ? html`<canvas class="halo marked" aria-hidden="true"></canvas>` : nothing}
          <div class="ring ${ring.cls}" style=${ring.style}></div>
          ${ring.cls.includes("liq") ? html`<i class="rrim"></i><i class="rrim in"></i>${f !== undefined ? html`<i class="rrim lit" style=${shine}></i><i class="rrim in lit" style=${shine}></i>` : nothing}` : nothing}
          <div class="turn ${mode ? "" : "still"}" @pointerdown=${turn} @pointermove=${turn} @pointerup=${turn} @pointercancel=${turn}></div>
          ${at.map((a, i) => html`<i class="rtick ${half}" style="${tickInk(i)}left:${(50 + RING_MID * 100 * Math.cos(a * Math.PI * 2)).toFixed(2)}%;top:${(50 + RING_MID * 100 * Math.sin(a * Math.PI * 2)).toFixed(2)}%;rotate:${(a * 360).toFixed(1)}deg"></i>`)}
          ${f !== undefined
            ? html`<div
                class="knob ${knob.cls} ${this._drag.has(`${id}|${mode}`) ? "grab" : ""}"
                style="--show:${Math.min(1, this._reveal * 4).toFixed(3)};left:${x.toFixed(2)}%;top:${y.toFixed(2)}%;${knob.style}"
                role="slider"
                tabindex="0"
                aria-label=${name}
                aria-valuemin="0"
                aria-valuemax="100"
                aria-valuenow=${Math.round(f * 100)}
                aria-valuetext=${said}
                @keydown=${keys}
              ><i style="${lensInk}transform:rotate(${(angle * 360).toFixed(1)}deg)"></i></div>`
            : nothing}
          <div
            class="btn face ${split ? "half" : ""} ${faceMat?.cls ?? ""}"
            style=${faceMat?.style ?? ""}
            role="button"
            aria-label=${name}
            title=${name}
            aria-pressed=${on ? "true" : "false"}
            @pointerdown=${h.down}
            @pointermove=${h.move}
            @pointerup=${h.up}
            @pointercancel=${h.cancel}
            @contextmenu=${h.context}
          >
            ${mode !== "c" && this._drag.has(`${id}|${mode}`)
              ? html`<span class="said">${said}</span>`
              : l.icon
                ? html`<ha-icon class=${glyphLit ? "beam" : ""} style=${glyphLit ? glyph : ""} .icon=${l.icon}></ha-icon>`
                : html`<svg class="pw ${glyphLit ? "beam" : ""}" style=${glyphLit ? glyph : ""} viewBox="0 0 24 24" aria-hidden="true"><defs><radialGradient id="beam" gradientUnits="userSpaceOnUse" cx=${(12 + 8 * Math.cos(angle * Math.PI * 2)).toFixed(2)} cy=${(12 + 8 * Math.sin(angle * Math.PI * 2)).toFixed(2)} r="17"><stop offset="0.15" class="near"></stop><stop offset="1" class="far"></stop></radialGradient></defs><path d="M7.44 6.67A7.4 7.4 0 1 0 16.56 6.67M12 3.8V11.2" /></svg>`}
          </div>
          ${split ? pick : nothing}
        </div>
        ${spot === "corners" ? pick : nothing}
      </div>
      <div class="rtools">
        ${this._lights.length === 1 && c.show_light_name !== false && (l.name || !c.name || c.show_name === false) ? html`<span class="lname">${name}</span>` : nothing}
        ${choicesShown ? quick : nothing}
        ${dim !== undefined && mode !== "b"
          ? html`<div
              class="lbar rbar ${pill ? pill.cls : "plain"} ${on ? "on" : ""} fill-${c.fill_style ?? "solid"} ${rtone ? "" : "white"}"
              style="${pill ? `${pill.style};` : ""}${!rtone ? "--fill:#fff;" : `--fill:${rtone};${has(c.fill_color) ? "" : `--fill-a:${c.fill_strength ?? 60};`}`}--pct:${bright}"
              role="slider"
              aria-label=${tr("Brightness")}
              aria-valuemin="0"
              aria-valuemax="100"
              aria-valuenow=${bright}
              @pointerdown=${slide}
              @pointermove=${slide}
              @pointerup=${slide}
              @pointercancel=${slide}
            >
              <i class="fill"></i>${inkOn
                ? html`<div class="rink over" style="color:${inkOn}">${says()}</div><div class="rink" aria-hidden="true">${says()}</div>`
                : says()}${spot === "inbar" ? pick : nothing}
            </div>`
          : // (a brightness ring says its value in the middle, while it is set)
            c.show_state === false || mode === "b"
            ? nothing
            : html`<span class="lstate rstate">${state}</span>`}
        ${this._sceneRow(l.scenes, hass, on ? st : undefined)}
      </div>
    </div>`;
  }

  /** Dark or light, whichever reads on a fill this strong. */
  private _inkOn(fill: string, k: number) {
    const base = this.nightNow() ? 40 : 240;
    return contrastText(this._rgb(fill).map((v) => base + (v - base) * k) as [number, number, number]);
  }

  /* layout: glass */
  /** the light whose drawer is open (-1: none); undefined till the card knows whether one has room */
  private _open?: number;
  /** what a light's scale of colours sets, when it can do both */
  private _scaleOf = new Map<string, Mode>();
  private _whiteLast = new Map<string, boolean>();
  /** the bars (flat and of glass) – coming in: they wait empty, then fill up one after another (as the ring's lens sets off) */
  private _comes?: "wait" | "in";
  private _enterBars(delay: number) {
    if (!canMove(this)) return;
    clearTimeout(this._enterTimer);
    this._comes = "wait";
    this.requestUpdate();
    this._enterTimer = window.setTimeout(() => {
      this._comes = "in";
      this.requestUpdate();
      this._enterTimer = window.setTimeout(() => {
        this._comes = undefined;
        this.requestUpdate();
      }, 1300 + 90 * this._lights.length);
    }, delay);
  }
  /** each light last seen on / off, and which way it has just gone: up, its bar fills from the switch; down, back into it */
  private _went = new Map<string, { on: boolean; way: "" | "up" | "down" }>();
  private _way(id: string, on: boolean) {
    const last = this._went.get(id);
    if (!last || last.on !== on) this._went.set(id, { on, way: last && canMove(this) ? (on ? "up" : "down") : "" });
    return this._went.get(id)!.way;
  }
  /** the drawer just opened: its lens comes from the scale's far end */
  private _unfolds?: string;
  /** the colours each scale shows, and those on their way to others (switched on / off, set to something else) */
  private _scaleNow = new WeakMap<HTMLElement, number[][]>();
  private _melting = new WeakMap<HTMLElement, number>();

  /** where each lens shows, on its way to the light's colour */
  private _lens = new Map<string, { x: number; to: number; w: number; raf: number }>();

  /** The bars as tall as an appliance's (--glass-room-bar-height), lower only in a card without the room (36 px at least);
   *  room for one open drawer is kept while they stay tall enough. */
  private _fitGlass() {
    this.removeAttribute("fit");
    const list = this.shadowRoot?.querySelector<HTMLElement>(".glist");
    const n = this._lights.length;
    if (!list?.clientHeight || !n) return;
    const frame = list.closest<HTMLElement>(".frame")!;
    const was = frame.style.getPropertyValue("--gh");
    frame.style.removeProperty("--gh");
    const { fill_height: fill, bar_height: tall } = this._config;
    if (tall && !fill) frame.style.setProperty("--bar-h", `${Math.min(120, Math.max(36, Number(tall) || 48))}px`);
    else frame.style.removeProperty("--bar-h");
    const full = list.querySelector<HTMLElement>(".gbar.bright")!.offsetHeight;
    const gap = parseFloat(getComputedStyle(list).rowGap) || 0;
    // (a row that always stands under a bar: the whites as chips)
    const fixed = [...list.querySelectorAll<HTMLElement>(".gfix, .gcap")].reduce((a, x) => a + x.offsetHeight, 0);
    const room = list.clientHeight - gap * (n - 1) - fixed;
    const drawer = Math.max(0, ...[...list.querySelectorAll<HTMLElement>(".gin")].map((x) => x.offsetHeight));
    const keep = drawer > 0 && (n === 1 || (room - drawer) / n >= Math.min(full, 44));
    let h = Math.floor(Math.max(36, (room - (keep ? drawer : 0)) / n));
    if (fill && h > full) {
      // as tall as they get together with the whites under them, which grow with the bars; no taller
      // than a bar still reads as one, nor so tall that its two buttons push the name out
      const rows = list.querySelectorAll(".gfix").length;
      const white = (x: number) => Math.max(36, (x - 8) * 0.8);
      h = Math.max(full, Math.min(h, 72, Math.floor(list.clientWidth / 5)));
      while (h > full && n * h + rows * (white(h) - white(full)) > room - (keep ? drawer : 0)) h--;
    }
    const now = h < full || (fill && h > full) ? `${h}px` : "";
    if (now) frame.style.setProperty("--gh", now);
    if (now !== was) requestAnimationFrame(() => this._paintBars());
    if (this._open === undefined && drawer) {
      this._open = keep ? 0 : -1;
      this.requestUpdate();
    }
  }

  private _glassBars(hass: HomeAssistant) {
    const one = this._lights.length === 1;
    return html`<div class="glist ${one ? "one" : ""}">${this._lights.map((l, i) => this._glassBar(l, i, one, hass))}</div>`;
  }

  /** A finger on a bar (or on the scale in its drawer): where it is, as a value; the marks are magnets (`snap`). */
  private _glide(id: string, m: Mode, e: PointerEvent, marks: number[], levels: number[]) {
    const el = e.currentTarget as HTMLElement;
    if (e.type === "pointerdown") el.setPointerCapture(e.pointerId);
    else if (!el.hasPointerCapture(e.pointerId)) return;
    const r = el.getBoundingClientRect();
    // (the lens stays inside the scale: its ends are half a lens in)
    const end = m === "b" ? 0 : r.height;
    let f = Math.min(1, Math.max(0, (e.clientX - r.left - end / 2) / (r.width - end || 1)));
    // (a magnet's pull stays short of the next one's: on a narrow scale the colours between them can be had too)
    const near = marks.find((p) => {
      const next = Math.min(1, ...marks.filter((q) => q !== p).map((q) => Math.abs(q - p)));
      return Math.abs(p - f) * (r.width - end) < Math.min(9, next * (r.width - end) * 0.3);
    });
    if (near !== undefined) f = near;
    this._moved(id, m, e, f, levels);
  }

  private _pulled?: { id: string; x: number; y: number; from: number; on: boolean };

  /** The brightness on a bar: at the finger – or, begun on one of its buttons (on a narrow bar there is hardly
   *  anything else), from where it is by as much as the finger moves; a mere press stays the button's. */
  private _tow(id: string, e: PointerEvent, levels: number[], now: number) {
    const el = e.currentTarget as HTMLElement;
    if (e.type === "pointerdown") {
      this._pulled = undefined;
      if (!(e.target as Element).closest?.(".gbtn")) return this._glide(id, "b", e, [], levels);
      if (e.button === 0) this._pulled = { id, x: e.clientX, y: e.clientY, from: now, on: false };
      return;
    }
    const p = this._pulled;
    if (!p || p.id !== id) return this._glide(id, "b", e, [], levels);
    const [dx, dy] = [e.clientX - p.x, e.clientY - p.y];
    const over = e.type === "pointerup" || e.type === "pointercancel";
    if (!p.on) {
      if (over) this._pulled = undefined;
      if (over || !(e.buttons & 1) || Math.abs(dx) <= 10 || Math.abs(dx) <= Math.abs(dy)) return;
      p.on = true;
      el.setPointerCapture(e.pointerId);
    }
    this._moved(id, "b", e, Math.min(1, Math.max(0, p.from + dx / (el.offsetWidth || 1))), levels);
    // (the click that follows is no press of the button)
    if (over) setTimeout(() => (this._pulled = undefined));
  }

  private _glassBar(l: LightItem, i: number, one: boolean, hass: HomeAssistant) {
    const c = this._config;
    const id = l.entity;
    const st = hass.states[id];
    const on = this._isOn(l, st);
    const dim = brightnessOf(st);
    const name = l.name ?? st?.attributes.friendly_name ?? id;
    // the whites as chips under the bar (`temperatures`): then no scale for them as well
    const chips = !!l.temperatures && modesOf(st).includes("t");
    const can: Mode[] = modesOf(st).filter((m) => m !== "b" && !(chips && m === "t"));
    // (off, a light tells no colour: the scale stays the one it was last on)
    if (on) this._whiteLast.set(id, st?.attributes.color_mode === "color_temp");
    const white = this._whiteLast.get(id) ?? !can.includes("c");
    const [lo, hi] = st ? kelvinRange(st) : [2000, 6500];
    const live = (m: Mode) => this._drag.get(`${id}|${m}`) ?? (this._held?.key === `${id}|${m}` ? this._held.f : undefined);
    const kelvin = Number(st?.attributes.color_temp_kelvin) || lo;
    const at = { b: 0, t: live("t") ?? Math.min(1, Math.max(0, (kelvin - lo) / (hi - lo || 1))), c: live("c") ?? Number(st?.attributes.hs_color?.[0] ?? 0) / 360 };
    const drag = this._drag.get(`${id}|b`);
    const pct = !on && drag === undefined ? 0 : dim === undefined ? 100 : drag !== undefined ? Math.max(1, Math.round(drag * 100)) : (this._pending.get(id) ?? dim);
    const state = !st ? tr("Unavailable") : !on && drag === undefined ? tr("Off") : dim === undefined ? tr("On") : `${pct} %`;
    // the light's own colour: on its switch
    const tone: Mode = this._scaleOf.get(id) && can.includes(this._scaleOf.get(id)!) ? this._scaleOf.get(id)! : white || !can.includes("c") ? (can[0] ?? "b") : "c";
    const glows = on && c.switch_light !== "none";
    const own3 = c.switch_light === "light" && (can.length > 0 || chips);
    const pure = own3 ? (white || !can.includes("c") ? whiteAt(at.t) : hueAt(at.c)) : glows ? this._rgb(cssColor(c.active_color ?? "yellow") ?? "#ffcc00") : [0, 0, 0];
    const bright = (x: number[]) => 0.299 * x[0] + 0.587 * x[1] + 0.114 * x[2];
    // (a white as pale as the bar's glass would not read as lit: a little of a lamp's warmth in it)
    const pale = Math.min(1, Math.max(0, (bright(pure) - 195) / 45));
    const bulb = pure.map((v, k) => Math.round(v + ([255, 196, 84][k] - v) * 0.5 * pale));
    const lit = `--c:rgb(${bulb.join(", ")});--on:${bright(bulb) > 194 ? "#1c1c1e" : "#fff"};`;

    const target = withDefaults({ entity: id, tap_action: { action: "none" }, hold_action: l.hold_action ?? { action: "more-info" } });
    const h = pressHandlers(
      () => target,
      (kind: ActionKind) => (kind === "tap" ? (haptic("light"), this._switch(l)) : runAction(this, hass, target, kind)),
    );
    const keys = (m: Mode, f: number) => (e: KeyboardEvent) => {
      const d = { ArrowRight: 0.05, ArrowUp: 0.05, ArrowLeft: -0.05, ArrowDown: -0.05 }[e.key];
      if (!d || e.target !== e.currentTarget) return;
      e.preventDefault();
      this._apply(id, m, m === "c" ? (f + d + 1) % 1 : Math.min(1, Math.max(0, f + d)));
    };

    const fillTone = this._fillTone("warm");
    const pane = glPart(c.pill_glass ?? "liquid-gl", c.pill_color, "flat");
    const ring = liqPart(c.ring_glass ?? "liquid-gl", c.ring_color);
    const knob = liqPart(c.knob_glass ?? "liquid-gl", c.knob_color);
    const face = on ? c.icon_on_glass : c.icon_glass;
    const own = has(c.icon_background) ? c.icon_background : undefined;
    const faceMat = face === "liquid-gl" || face === "dark-liquid-gl" ? liqPart(face, own) : part(face, own, "flat");
    const tune = glPart(c.settings_glass, c.settings_color, "flat");
    const tray = part(c.tray_glass, c.tray_color, "flat");
    const modeMat = part(c.modes_glass, c.modes_color, "dark");

    const presetMat = part(c.presets_glass, c.presets_color, "liquid");
    const chipMat = part(c.chips_glass, c.chips_color, "flat");
    const temps = !chips
      ? nothing
      : html`<div class="tchips">
          ${this._choices().whites.map((w, n, all) => {
            const near = (k: number) => Math.min(hi, Math.max(lo, k));
            const cur = on && white && nearest(all.map((o) => Math.abs(kelvin - near(o.k))), 250) === n;
            const mat = cur ? (c.presets_glass || c.presets_color ? presetMat : undefined) : chipMat;
            return html`<button
              class="tchip ${cur ? "cur" : ""} ${mat?.cls ?? ""}"
              style="--c:${w.css};${mat?.style ?? ""}"
              aria-pressed=${cur ? "true" : "false"}
              aria-label=${w.name}
              title=${w.name}
              @click=${() => (haptic("light"), this._hass?.callService("light", "turn_on", { entity_id: id, color_temp_kelvin: near(w.k) }))}
            >
              <i class="tdot"></i><span>${w.name}</span>
            </button>`;
          })}
        </div>`;
    const drawer = c.details === "drawer" && (chips || can.length > 0 || !!l.scenes?.length);
    const more = c.details !== "drawer" && (chips || can.length > 0 || !!l.scenes?.length);
    const open = drawer && (one || this._open === i);
    const levels = l.levels ?? [];
    const slide = dim === undefined ? nothing : (e: PointerEvent) => this._tow(id, e, levels, pct / 100);
    const choices = this._choices();
    const marks = tone === "c" ? choices.colors.map((q) => q.hs[0] / 360) : tone === "t" ? choices.whites.map((w) => Math.min(1, Math.max(0, (w.k - lo) / (hi - lo || 1)))) : [];
    const turn = (e: PointerEvent) => this._glide(id, tone, e, c.snap === false ? [] : marks, []);
    const auto = (v?: string) => v?.trim().toLowerCase() === "auto";
    const inkAt = (f: number) => contrastText((tone === "c" ? hueAt(f) : whiteAt(f)) as [number, number, number]);
    const f = tone === "b" ? 0 : at[tone];
    const lensInk = auto(c.lens_mark_color) ? `color:${inkAt(f)}` : has(c.lens_mark_color) ? `color:${cssColor(c.lens_mark_color)}` : "";
    const tickInk = (p: number) => (auto(c.tick_color) ? `background:${inkAt(p)};` : has(c.tick_color) ? `background:${cssColor(c.tick_color)};` : "");
    return html`<div class="gitem ${on ? "on" : ""} ${open ? "open" : ""} ${this._way(id, on)} ${this._comes ? `comes-${this._comes}` : ""}" style="--i:${i}">
      ${drawer ? html`<i class="gtray ${tray?.cls ?? ""}" style=${tray?.style ?? ""}></i>` : nothing}
      ${c.show_light_name === false && c.show_state === false
        ? nothing
        : html`<div class="gcap" aria-hidden="true">${c.show_light_name === false ? nothing : html`<span class="lname">${name}</span>`}${c.show_state === false ? nothing : html`<span class="lstate">${state}</span>`}</div>`}
      <div
        class="gbar bright lbar ${on ? "on" : ""} ${this._drag.has(`${id}|b`) ? "grab" : ""} ${dim === undefined ? "switch" : ""} ${fillTone ? `toned fill-${c.fill_style ?? "fade"}` : ""}"
        style="--pct:${pct};${fillTone ? `--gfill:${fillTone};` : ""}${c.fill_strength !== undefined ? `--gfill-a:${c.fill_strength};` : ""}"
        role=${dim === undefined ? "group" : "slider"}
        tabindex=${dim === undefined ? "-1" : "0"}
        aria-label=${name}
        aria-valuemin="0"
        aria-valuemax="100"
        aria-valuenow=${pct}
        @keydown=${dim === undefined ? nothing : keys("b", pct / 100)}
        @pointerdown=${slide}
        @pointermove=${slide}
        @pointerup=${slide}
        @pointercancel=${slide}
        @click=${dim === undefined ? () => (haptic("light"), this._switch(l)) : nothing}
      >
        <canvas class="gunder" aria-hidden="true"></canvas>
        <div class="gpane ${pane?.cls ?? ""} ${c.pill_glass ? "" : "auto"}" style=${pane?.style ?? ""}></div>
        ${c.fill_style === "none" ? nothing : html`<i class="gfill"></i>`}
        ${levels.filter((p) => p > 0 && p < 100).map((p) => html`<i class="tick" style="left:${p}%"></i>`)}
        <div
          class="btn gbtn ${faceMat?.cls ?? ""} ${glows ? "lit" : ""} ${glows && c.switch_glow !== false ? "glows" : ""}"
          style="${lit}${faceMat?.style ?? ""}"
          role="button"
          tabindex="0"
          aria-label=${name}
          title=${name}
          aria-pressed=${on ? "true" : "false"}
          @keydown=${(e: KeyboardEvent) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), e.stopPropagation(), this._switch(l))}
          @pointerdown=${h.down}
          @pointermove=${h.move}
          @pointerup=${h.up}
          @pointercancel=${h.cancel}
          @contextmenu=${h.context}
          @click=${(e: Event) => e.stopPropagation()}
        >
          ${l.icon ? html`<ha-icon .icon=${l.icon}></ha-icon>` : html`<svg class="pw" viewBox="0 0 24 24" aria-hidden="true"><path d="M7.44 6.67A7.4 7.4 0 1 0 16.56 6.67M12 3.8V11.2" /></svg>`}
        </div>
        <div class="gtext">${c.show_light_name === false ? nothing : html`<span class="lname">${name}</span>`}${c.show_state === false ? nothing : html`<span class="lstate">${state}</span>`}</div>
        ${more || (drawer && !one)
          ? html`<button
              class="tune gbtn ${tune?.cls ?? "plain"}"
              style=${tune?.style ?? ""}
              aria-label=${tr("Settings")}
              title=${tr("Settings")}
              aria-expanded=${drawer ? (open ? "true" : "false") : nothing}
              @click=${(e: Event) => {
                e.stopPropagation();
                if (this._pulled?.on) return;
                if (more) return this._openPanel(l, name);
                haptic("selection");
                this._open = open ? -1 : i;
                if (!open && canMove(this)) this._unfolds = `${id}|${tone}`;
                this.requestUpdate();
              }}
            >
              <ha-icon icon=${more ? "mdi:tune-variant" : "mdi:chevron-down"}></ha-icon>
            </button>`
          : nothing}
      </div>
      ${chips && !drawer ? html`<div class="gfix">${temps}</div>` : nothing}
      ${drawer
        ? html`<div class="gdraw" ?inert=${!open}><div class="gclip"><div class="gin">
            ${temps}
            ${tone === "b"
              ? nothing
              : html`<div class="grow">
                  <div
                    class="gbar scale ${on ? "on" : ""}"
                    data-m=${tone}
                    data-f=${f}
                    data-key="${id}|${tone}"
                    role="slider"
                    tabindex="0"
                    aria-label=${tone === "c" ? tr("Colour") : tr("Temperature")}
                    aria-valuemin="0"
                    aria-valuemax="100"
                    aria-valuenow=${Math.round(f * 100)}
                    @keydown=${keys(tone, f)}
                    @pointerdown=${turn}
                    @pointermove=${turn}
                    @pointerup=${turn}
                    @pointercancel=${turn}
                  >
                    <canvas class="gunder" aria-hidden="true"></canvas>
                    <div class="gpane ${ring.cls}" style=${ring.style}></div>
                    ${c.ticks === false ? nothing : marks.map((p) => html`<i class="gtick" style="${tickInk(p)}--p:${p.toFixed(4)}"></i>`)}
                    <div class="glens ${knob.cls} ${this._drag.has(`${id}|${tone}`) ? "grab" : ""}" style=${knob.style}><i style=${lensInk}></i></div>
                  </div>
                  ${can.length > 1
                    ? html`<div class="modes gmodes">
                        ${can.map(
                          (m) => html`<button
                            class="mode ${m === tone ? `cur ${modeMat?.cls ?? ""}` : ""}"
                            style=${m === tone ? (modeMat?.style ?? "") : ""}
                            aria-label=${m === "t" ? tr("Temperature") : tr("Colour")}
                            aria-pressed=${m === tone ? "true" : "false"}
                            @click=${() => (haptic("selection"), this._scaleOf.set(id, m), this.requestUpdate())}
                          >
                            <ha-icon .icon=${MODE_ICON[m]}></ha-icon>
                          </button>`,
                        )}
                      </div>`
                    : nothing}
                </div>`}
            ${this._sceneRow(l.scenes, hass, on ? st : undefined)}
          </div></div></div>`
        : nothing}
    </div>`;
  }

  /** What lies under the bars' glass – the card a little deeper, or the colours – and the lenses on them. */
  private _paintBars() {
    const frame = this.renderRoot.querySelector<HTMLElement>(".frame");
    if (!frame) return;
    const night = this.nightNow();
    const blend = (a: number[], b: number[], t: number) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
    const ground = blend(this._cardRgb(frame, night), night ? [255, 255, 255] : [0, 0, 0], night ? 0.13 : 0.12);
    let fresh = false;
    for (const b of this.renderRoot.querySelectorAll<HTMLElement>(".gbar")) {
      const [w, h, m] = [b.offsetWidth, b.offsetHeight, b.dataset.m as Mode | undefined];
      if (!w || !h) continue;
      const on = b.classList.contains("on");
      const under = b.querySelector<HTMLCanvasElement>(".gunder")!;
      const key = [w, h, m, on, ground].join();
      if (under.dataset.k !== key) {
        under.dataset.k = key;
        fresh = true;
        under.width = w + 2 * GLASS_PAD;
        under.height = h + 2 * GLASS_PAD;
        const k = on ? (night ? 0.8 : 0.9) : 0.22;
        const to = m ? Array.from({ length: 37 }, (_, n) => blend(ground, m === "c" ? hueAt(n / 36) : whiteAt(n / 36), k)) : [ground];
        const from = this._scaleNow.get(under);
        cancelAnimationFrame(this._melting.get(under) ?? 0);
        const paint = (cols: number[][]) => {
          this._scaleNow.set(under, cols);
          const g = under.getContext("2d", { willReadFrequently: true })!;
          g.fillStyle = `rgb(${ground})`;
          g.fillRect(0, 0, under.width, under.height);
          if (!m) return;
          const s = g.createLinearGradient(GLASS_PAD, 0, GLASS_PAD + w, 0);
          const a = h / 2 / w;
          cols.forEach((c, n) => s.addColorStop(a + (n / 36) * (1 - 2 * a), `rgb(${c})`));
          // the half a lens at each end: the colours go on round the wheel there – as one flat red they
          // would take up most of a narrow scale
          if (m === "c") {
            const past = Math.min(5, Math.round((36 * h) / 2 / (w - h || 1)));
            for (let n = 1; n <= past; n++) {
              const x = a * (1 - n / past);
              s.addColorStop(x, `rgb(${cols[36 - n]})`);
              s.addColorStop(1 - x, `rgb(${cols[n]})`);
            }
          }
          g.fillStyle = s;
          g.fillRect(0, 0, under.width, under.height);
        };
        // as on the ring: switched on its colours spread from the lens, off they go back into it; set to something else they melt
        const flip = under.dataset.on !== String(on);
        const still = !m || from?.length !== to.length || under.dataset.at !== `${w},${h},${ground}` || !canMove(this);
        under.dataset.on = String(on);
        under.dataset.at = `${w},${h},${ground}`;
        paint(still ? to : from!);
        if (!still) {
          const at = Number(b.dataset.f);
          const glass = [...b.querySelectorAll<HTMLElement>(":scope > .gpane.liq, :scope > .glens.liq")];
          const ms = flip ? (on ? 1100 : 650) : 380;
          let t0: number | undefined;
          const step = (now: number) => {
            const x = Math.min(1, (now - (t0 ??= now)) / ms);
            const e = 1 - (1 - x) ** 2;
            paint(
              x === 1
                ? to
                : to.map((c, n) => {
                    const far = Math.abs(n / 36 - at);
                    const p = !flip ? e : Math.min(1, Math.max(0, (e * 1.35 - (on ? far : 1 - far)) / 0.35));
                    return blend(from![n], c, p);
                  }),
            );
            canvasChanged(under);
            this._glass.renderOnly(glass);
            if (x < 1 && this.isConnected) this._melting.set(under, requestAnimationFrame(step));
          };
          this._melting.set(under, requestAnimationFrame(step));
        }
        canvasChanged(under);
      }
      const lens = b.querySelector<HTMLElement>(".glens");
      if (!lens) continue;
      // marks too close to tell apart on a narrow scale: every one that has room
      let last = -Infinity;
      for (const t of [...b.querySelectorAll<HTMLElement>(".gtick")].sort((x, y) => Number(x.style.getPropertyValue("--p")) - Number(y.style.getPropertyValue("--p")))) {
        const x = Number(t.style.getPropertyValue("--p")) * (w - h);
        const room = x - last >= 11;
        t.style.visibility = room ? "" : "hidden";
        if (room) last = x;
      }
      const lkey = b.dataset.key!;
      const to = h / 2 + Number(b.dataset.f) * (w - h);
      if (this._comes === "wait" || this._unfolds === lkey) {
        // (from the farther end)
        cancelAnimationFrame(this._lens.get(lkey)?.raf ?? 0);
        const x = to > w / 2 ? h / 2 : w - h / 2;
        this._lens.set(lkey, { x, to: x, w, raf: 0 });
        lens.style.left = `${x.toFixed(1)}px`;
        if (this._comes === "wait") continue;
      }
      this._lensTo(lkey, lens, w, to, this._comes ? 1200 : this._unfolds === lkey ? 750 : 480);
    }
    this._unfolds = undefined;
    if (fresh) this._glass.refresh();
  }

  /** The lens to its place on the scale: at a finger at once, picked elsewhere it travels there. */
  private _lensTo(key: string, lens: HTMLElement, w: number, to: number, ms: number) {
    const put = (x: number) => {
      lens.style.left = `${x.toFixed(1)}px`;
      if (lens.classList.contains("liq")) this._glass.renderOnly([lens]);
    };
    const s = this._lens.get(key);
    if (!s || s.w !== w || this._drag.has(key) || Math.abs(s.x - to) < 1.5 || !canMove(this)) {
      if (s) cancelAnimationFrame(s.raf);
      this._lens.set(key, { x: to, to, w, raf: 0 });
      return put(to);
    }
    if (s.to === to && s.raf) return;
    cancelAnimationFrame(s.raf);
    const from = s.x;
    let t0: number | undefined;
    s.to = to;
    const step = (now: number) => {
      const x = Math.min(1, (now - (t0 ??= now)) / ms);
      s.x = from + (to - from) * (1 - (1 - x) ** 3);
      put(s.x);
      s.raf = x < 1 && this.isConnected ? requestAnimationFrame(step) : 0;
    };
    s.raf = requestAnimationFrame(step);
  }

  protected override render() {
    const c = this._config;
    const hass = this._hass;
    if (!c || !hass) return nothing;
    const cs = language(hass).startsWith("cs");
    return html`<div class="frame surface ${c.fill_height && c.layout !== "buttons" && c.layout !== "ring" && c.layout !== "glass" ? "tall" : ""} ${c.layout === "glass" ? `gframe ${c.fill_height ? "gfull" : ""} ${c.fill_height || c.bar_height ? "gbig" : ""}` : ""}">
      ${this._under.canvas}
      ${c.name && c.show_name !== false
        ? html`<div class="title">${c.icon ? html`<ha-icon class="ricon" .icon=${c.icon}></ha-icon>` : nothing}<span class="name">${c.name}</span></div>`
        : nothing}
      ${this._sceneRow(this._scenes, hass)}
      ${c.layout === "ring"
        ? this._ring(hass)
        : c.layout === "glass"
        ? this._glassBars(hass)
        : c.layout === "buttons"
        ? html`<div class="buttons">${this._lights.map((l) => this._button(l, hass))}</div>`
        : html`<div class="lights">${this._lights.map((l) => this._bar(l, hass, cs))}</div>`}
    </div>`;
  }

  override getCardSize() {
    return 3;
  }

  getGridOptions() {
    return this._config?.layout === "ring" ? { columns: 6, rows: 6, min_rows: 4 } : { columns: 6, rows: 3, min_rows: 2 };
  }

  static override styles = [
    GlassElement.styles,
    surface,
    control,
    liquidBar,
    css`
      :host {
        display: block;
        height: 100%;
        /* the tile adapts to its own width (two columns on a wide phone) */
        container: lighttile / inline-size;
      }
      /* the mode buttons' row in the drawer: only on a narrow tile (on a wide one they sit
         on the bar), so a drawer holding nothing else stays shut there */
      .modes.out,
      .tray.modes-only {
        display: none;
      }
      /* narrow tile: the mode buttons leave the bar (the name needs the room) for a row
         under it, the scenes shrink to fit across */
      @container lighttile (max-width: 250px) {
        .modes.in {
          display: none;
        }
        /* no room for the level marks next to the name and value */
        .tick {
          display: none;
        }
        .modes.out,
        .tray.modes-only {
          display: flex;
        }
        .modes.out {
          justify-content: space-around;
          padding: 0 4px;
        }
        .scenes,
        .tray .scenes {
          gap: 4px;
          padding: 0 2px 2px;
        }
        /* temperature dots / presets: the size of the scenes and swatches next to them */
        .seg .segb {
          width: 24px;
          height: 24px;
        }
        .seg .segb ha-icon {
          --mdc-icon-size: 15px;
        }
        /* the colour swatches the same way */
        .swatches {
          gap: 4px;
          padding: 2px;
        }
        .swatches .swatch {
          flex: 0 1 28px;
          width: auto;
          height: auto;
          min-width: 0;
          aspect-ratio: 1;
        }
        /* as many as there are, always across: they give way down to fit, 28 px at most */
        .scenes .sbtn {
          flex: 0 1 28px;
          width: auto;
          height: auto;
          min-width: 0;
          aspect-ratio: 1;
        }
      }
      .frame {
        --btn: var(--glass-light-button-size, var(--g-round));
        position: relative;
        box-sizing: border-box;
        height: 100%;
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding: 12px 10px 10px;
        border-radius: var(--g-radius);
        overflow: hidden;
        isolation: isolate;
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
      :host([nested]:not([on-bare])) .frame.surface {
        padding: 0;
      }
      /* (on Apple Home tiles the tier sets the text: dark on a light tile, white on a dark one) */
      :host([nested]:not([on-bare]):not([glass="home"])) .frame.surface {
        --g-text: inherit;
        --g-text-2: inherit;
        --g-text-shadow: inherit;
        --g-icon-shadow: inherit;
        color: inherit;
      }
      .title {
        padding: 0 4px;
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
      }
      /* the room's icon before the name, in the accent of the sidebar icons */
      .ricon {
        flex: none;
        --mdc-icon-size: 20px;
        display: flex;
        color: var(--glass-accent-icon, var(--glass-color-orange, #ff9f0a));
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

      /* scenes: small round buttons with the scene's picture */
      /* spread evenly across the tile */
      .scenes {
        display: flex;
        justify-content: space-between;
        gap: 8px;
        padding: 0 6px;
      }
      .sbtn {
        flex: none;
        width: var(--glass-scene-size, 32px);
        height: var(--glass-scene-size, 32px);
        padding: 0;
        display: grid;
        place-items: center;
        -webkit-tap-highlight-color: transparent;
      }
      /* the scene's picture: its own layer, so the look's button material can't cover it */
      .simg {
        position: absolute;
        inset: 0;
        border-radius: inherit;
        background-size: var(--glass-scene-image-size, 125%);
        background-position: center;
        background-repeat: no-repeat;
      }
      /* quiet until it's the scene the light shows: smaller and muted, so the lights'
         state reads first; the current one in full colour and full size */
      .sbtn {
        transition:
          transform 0.25s ease,
          filter 0.25s ease,
          opacity 0.25s ease;
      }
      .sbtn:not(.cur) {
        transform: scale(0.82);
        filter: saturate(0.35);
        opacity: 0.7;
      }
      .sbtn:not(.cur):hover {
        filter: saturate(0.8);
        opacity: 0.9;
      }
      .sbtn ha-icon {
        --mdc-icon-size: 22px;
      }
      .slabel {
        max-width: 100%;
        font-size: 11px;
        font-weight: 600;
        color: var(--g-text-2);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      /* layout: buttons – round bulbs side by side, at the bottom of the tile */
      .buttons {
        margin-top: auto;
        display: flex;
        justify-content: space-around;
        gap: 8px;
        padding: 0 4px 2px;
      }
      .bitem {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 5px;
      }
      /* fit: lower than the lights need – closer together, then smaller buttons */
      :host([fit]) .frame {
        gap: 6px;
      }
      :host([fit]) .lights {
        gap: 5px;
      }
      :host([fit]) .light + .light {
        padding-top: 5px;
      }
      :host([fit="2"]) .frame {
        --btn: min(var(--glass-light-button-size, var(--g-round)), 36px);
      }
      :host([fit="3"]) .frame {
        --btn: min(var(--glass-light-button-size, var(--g-round)), 32px);
        padding-top: 9px;
      }
      /* the lights from the top, so the first ones line up across tiles; a line between them */
      .lights {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .light + .light {
        padding-top: 10px;
        border-top: var(--glass-divider-size, 1px) solid var(--glass-divider-color, color-mix(in srgb, var(--g-text) 14%, transparent));
      }
      .light {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .lbar {
        position: relative;
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 4px;
        isolation: isolate;
      }
      /* brightness: the bar fills from the left, in the light's colour */
      .fill {
        position: absolute;
        inset: 0;
        z-index: -1;
        border-radius: inherit;
        pointer-events: none;
        background: linear-gradient(
          90deg,
          color-mix(in srgb, var(--fill) calc(var(--fill-a) * 1%), transparent),
          color-mix(in srgb, var(--fill) calc(var(--fill-a) * 0.65%), transparent)
        );
        clip-path: inset(0 calc(100% - (var(--btn) + 8px) - (100% - var(--btn) - 8px) * var(--pct) / 100) 0 0 round 999px);
        transition: clip-path 0.25s ease;
      }
      .lbar:not(.on) .fill {
        opacity: 0;
      }
      /* fill_style: one even colour, or a glow that brightens towards the value */
      .lbar.fill-solid .fill {
        background: color-mix(in srgb, var(--fill) calc(var(--fill-a) * 1%), transparent);
      }
      .lbar.fill-glow .fill {
        background: linear-gradient(
          90deg,
          color-mix(in srgb, var(--fill) calc(var(--fill-a) * 0.4%), transparent),
          color-mix(in srgb, var(--fill) calc(var(--fill-a) * 1.6%), transparent)
        );
      }
      .lbar.mode-b.fill-none .fill {
        display: none;
      }
      /* colour temperature / hue: the bar shows the whole range, a thumb marks the value */
      .lbar.mode-t .fill,
      .lbar.mode-c .fill {
        opacity: 0.55;
        clip-path: none;
      }
      .lbar.mode-t .fill {
        background: linear-gradient(90deg, #ffa34d, #ffd9a8 45%, #f4f6ff 70%, #bcd6ff);
      }
      .lbar.mode-c .fill {
        background: linear-gradient(90deg, #ff3b30, #ff9500, #ffcc00, #34c759, #00c7be, #007aff, #af52de, #ff2d55, #ff3b30);
      }
      .slider {
        position: relative;
      }
      /* brightness levels: small marks along the bar's bottom edge */
      .tick {
        position: absolute;
        bottom: 5px;
        width: 2px;
        height: 6px;
        margin-left: -1px;
        border-radius: 1px;
        background: currentColor;
        opacity: 0.28;
        pointer-events: none;
      }
      .thumb {
        position: absolute;
        top: 50%;
        left: calc(var(--pos) * 100%);
        width: 18px;
        height: 18px;
        margin: -9px 0 0 -9px;
        border-radius: 50%;
        background: #fff;
        box-shadow:
          0 0 0 1px rgba(0, 0, 0, 0.08),
          0 2px 6px rgba(0, 0, 0, 0.3);
        pointer-events: none;
      }
      /* what the bar sets: brightness / temperature / colour */
      .modes {
        flex: none;
        display: flex;
        gap: 2px;
        padding-right: 4px;
      }
      .mode {
        width: 32px;
        height: 32px;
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
      .mode.cur:not(.mat) {
        color: var(--g-text);
        background: color-mix(in srgb, var(--g-text) 12%, transparent);
      }
      .mode ha-icon {
        --mdc-icon-size: 17px;
      }
      .lbar.switch {
        cursor: pointer;
      }
      /* drawers: panel – the light's settings from the right */
      /* as big as the bulb's button, as far from the bar's end as it from the other */
      .tune {
        position: relative;
        isolation: isolate;
        overflow: hidden;
        flex: none;
        width: var(--btn);
        height: var(--btn);
        padding: 0;
        border: 0;
        border-radius: 50%;
        color: var(--g-text);
        display: grid;
        place-items: center;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        --mdc-icon-size: calc(var(--btn) * 0.45);
        transition: transform 0.15s ease;
      }
      .tune:active {
        transform: scale(0.92);
      }
      .tune.mat {
        border-radius: 50%;
      }
      /* the bar by default: flat, as the minimal thermostat's – the track the text's colour faint */
      .lbar.plain {
        border-radius: 999px;
        background: color-mix(in srgb, var(--g-text) var(--g-track, 12%), transparent);
      }
      /* the bulb's button off and the settings button by default: frosted glass, as the minimal thermostat's ▲ / ▼ */
      .btn.frost,
      .tune:not(.mat):not(.liq) {
        background: color-mix(in srgb, #fff 28%, transparent);
        -webkit-backdrop-filter: blur(7px) saturate(150%);
        backdrop-filter: blur(7px) saturate(150%);
        box-shadow:
          inset 0 1px 0 rgba(255, 255, 255, 0.4),
          inset 0 0 0 1px rgba(255, 255, 255, 0.22);
      }
      .btn.frost,
      .btn.liq {
        position: relative;
        isolation: isolate;
        overflow: hidden;
        border-radius: 50%;
        color: var(--fg, var(--g-text));
        transition:
          background 0.3s ease,
          transform 0.18s ease;
      }
      .btn.frost:active,
      .btn.liq:active {
        transform: scale(0.94);
      }
      :host([dark]) .btn.frost,
      :host([dark]) .tune:not(.mat):not(.liq) {
        background: color-mix(in srgb, #fff 12%, transparent);
      }
      /* liquid glass (pill_glass / icon_glass / settings_glass: liquid-gl): the card's colour bent in it, frosted until it draws */
      .lbar.liq {
        border-radius: 999px;
      }
      .lbar.liq:not(.lg-on),
      .btn.liq:not(.lg-on),
      .tune.liq:not(.lg-on) {
        background: color-mix(in srgb, #fff 26%, transparent);
        -webkit-backdrop-filter: blur(14px) saturate(160%);
        backdrop-filter: blur(14px) saturate(160%);
      }
      .lbar.lg-on,
      .btn.lg-on,
      .tune.lg-on {
        background: color-mix(in srgb, #fff 12%, transparent);
      }
      .lbar canvas.lg,
      .btn canvas.lg,
      .tune canvas.lg {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        border-radius: inherit;
        z-index: -2;
        pointer-events: none;
      }
      .btn {
        flex: none;
        width: var(--btn);
        height: var(--btn);
        display: grid;
        place-items: center;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
      }
      .btn ha-icon,
      .btn ha-state-icon {
        --mdc-icon-size: calc(var(--btn) * 0.52);
        display: flex;
        filter: var(--g-icon-shadow);
      }
      .btn:not(.active) {
        --fg: var(--glass-icon-inactive, var(--g-text));
      }
      /* on: a lit bulb (specific enough to beat the look's button shadow) */
      :host([control-glass]) .btn.control.active.glow,
      .btn.control.active.glow {
        overflow: visible;
        box-shadow:
          0 0 10px 1px color-mix(in srgb, var(--glow) 55%, transparent),
          0 0 22px 5px color-mix(in srgb, var(--glow) 25%, transparent),
          inset 0 1px 0 rgba(255, 255, 255, 0.5) !important;
      }
      .slider {
        flex: 1;
        min-width: 0;
        align-self: stretch;
        display: flex;
        flex-direction: column;
        justify-content: center;
        padding-right: 12px;
        cursor: ew-resize;
        touch-action: pan-y;
        user-select: none;
        -webkit-user-select: none;
      }
      .lbar.switch .slider {
        cursor: pointer;
      }
      /* a switch without its name and state: the icon in the middle of its bar */
      .lbar.switch.bare {
        justify-content: center;
        cursor: pointer;
      }
      .lbar.switch.bare .slider {
        display: none;
      }
      .lname {
        font-size: 14px;
        font-weight: 600;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .lstate {
        font-size: 12px;
        color: var(--g-text-2);
        font-variant-numeric: tabular-nums;
      }
      /* quick choices: a segmented control – a recessed track, the current one lifted out */
      .seg {
        display: flex;
        gap: 2px;
        padding: 3px;
        border-radius: 999px;
        background: var(--glass-seg-bg, color-mix(in srgb, var(--g-text) 7%, transparent));
        box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.07);
      }
      /* right under its bar, as wide as it: tucked beneath from the bar's vertical
         middle, square on top, rounded only at the bottom */
      .lbar {
        z-index: 1;
      }
      /* under the bar, as wide as it: a drawer tucked beneath from the bar's vertical
         middle – square on top, rounded at the bottom – with the quick choices and the
         light's scenes */
      .lbar {
        z-index: 1;
      }
      .tray {
        position: relative;
        z-index: 0;
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin-top: calc(-6px - var(--btn) / 2 - 4px);
        padding: calc(var(--btn) / 2 + 4px + 10px) 4px 8px;
        border-radius: 0 0 22px 22px;
        /* the bar is see-through glass: cut its lower half out of the drawer, leaving only
           the corners beside its round ends, so the tint does not show through it */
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
      .tray:not(.mat) {
        background: var(--glass-seg-bg, color-mix(in srgb, var(--g-text) 7%, transparent));
        box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.07);
      }
      /* under a flat bar (the default): the drawer is no tray of its own – the bar's 7 % and the
         drawer's would run together; its buttons stand under the bar on the card */
      .lbar.plain + .tray:not(.mat) {
        margin-top: 0;
        padding: 2px 0 0;
        background: none;
        box-shadow: none;
        -webkit-mask: none;
        mask: none;
      }
      /* own materials (pill_glass, icon_glass, scenes_glass): the shape the control glass would give */
      .lbar.mat,
      .btn.mat,
      .sbtn.mat {
        border-radius: 999px;
      }
      .sbtn.mat {
        position: relative;
        border: 0;
        cursor: pointer;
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
      /* inside the drawer the rows need no track of their own */
      .tray .seg {
        padding: 0;
        background: none;
        box-shadow: none;
      }
      .tray .scenes {
        padding: 0 8px 2px;
      }
      /* round icon buttons like the scenes, spread across, no labels (the value as a tooltip) */
      .tray .seg,
      .seg {
        justify-content: space-between;
        padding: 0 8px;
      }
      .segb {
        flex: none;
        width: 32px;
        height: 32px;
        padding: 0;
        border: 0;
        border-radius: 50%;
        background: color-mix(in srgb, var(--g-text) 8%, transparent);
        color: var(--g-text-2);
        display: grid;
        place-items: center;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        transition:
          background 0.25s ease,
          color 0.25s ease,
          box-shadow 0.25s ease,
          transform 0.15s ease;
      }
      .segb:active {
        transform: scale(0.92);
      }
      .segb ha-icon {
        --mdc-icon-size: 18px;
      }
      /* the current one lifted out, lit */
      /* the current preset: the light liquid glass of the appliance list's lit button
         (dark icon by day), smoky glass with a light icon by night */
      .segb.cur:not(.has-dot):not(.mat) {
        color: #1c1c1e;
        background: linear-gradient(180deg, rgba(255, 255, 255, 0.62), rgba(255, 255, 255, 0.22) 55%, rgba(255, 255, 255, 0.34));
        box-shadow:
          inset 0 1px 0 rgba(255, 255, 255, 0.95),
          inset 0 -1px 0 rgba(255, 255, 255, 0.45),
          inset 0 0 14px rgba(255, 255, 255, 0.35),
          0 1px 2px rgba(0, 0, 0, 0.06),
          0 6px 18px rgba(0, 0, 0, 0.08);
        -webkit-backdrop-filter: blur(calc(10px * var(--glass-blur-scale, 1))) saturate(170%) brightness(1.04);
        backdrop-filter: blur(calc(10px * var(--glass-blur-scale, 1))) saturate(170%) brightness(1.04);
      }
      :host([dark]) .segb.cur:not(.has-dot):not(.mat) {
        color: #fff;
        background: linear-gradient(180deg, rgba(255, 255, 255, 0.42), rgba(255, 255, 255, 0.2) 55%, rgba(255, 255, 255, 0.28));
        box-shadow:
          inset 0 1px 0 rgba(255, 255, 255, 0.6),
          inset 0 -1px 0 rgba(255, 255, 255, 0.2),
          0 1px 2px rgba(0, 0, 0, 0.12),
          0 6px 18px rgba(0, 0, 0, 0.18);
        -webkit-backdrop-filter: blur(calc(10px * var(--glass-blur-scale, 1))) saturate(150%);
        backdrop-filter: blur(calc(10px * var(--glass-blur-scale, 1))) saturate(150%);
      }
      /* colour temperatures: the button is the colour, the current one ringed */
      .segb.has-dot {
        background: var(--c);
        box-shadow:
          inset 0 1px 0 rgba(255, 255, 255, 0.5),
          0 0 0 1px rgba(0, 0, 0, 0.08);
      }
      .segb.has-dot.cur {
        box-shadow:
          0 0 0 2px var(--glass-seg-ring, #fff),
          0 0 0 3.5px var(--c),
          0 2px 6px rgba(0, 0, 0, 0.18);
      }
      /* temperatures: labelled chips across, a dot of each white; the current one lifted with a ring */
      /* fill_height: the lights take the card's height, the last one's drawer grows, its row in the middle */
      .frame.tall .lights,
      .frame.tall .light:last-child {
        flex: 1;
        min-height: 0;
      }
      .frame.tall .light:last-child .tray {
        flex: 1;
        justify-content: center;
      }
      .tchips {
        display: flex;
        gap: 8px;
        padding: 0 4px;
      }
      .tchip {
        flex: 1;
        min-width: 0;
        /* as big as the bar's button makes it: 36 px by the default one, bigger with a bigger bar */
        height: max(36px, calc(var(--btn) * 0.8));
        padding: 0 10px;
        border: 0;
        border-radius: 999px;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        font: inherit;
        font-size: max(13px, calc(var(--btn) * 0.24));
        font-weight: 500;
        color: var(--g-text-2);
        background: color-mix(in srgb, var(--g-text) 8%, transparent);
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        transition:
          background 0.25s ease,
          color 0.25s ease,
          box-shadow 0.25s ease,
          transform 0.15s ease;
      }
      .tchip:active {
        transform: scale(0.96);
      }
      .tchip span {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      /* a narrow tile: the chips' dots alone, their words don't fit */
      @container lighttile (max-width: 330px) {
        .tchip {
          padding: 0;
        }
        .tchip span {
          display: none;
        }
      }
      .tdot {
        flex: none;
        width: max(12px, calc(var(--btn) * 0.22));
        height: max(12px, calc(var(--btn) * 0.22));
        border-radius: 50%;
        background: var(--c);
        box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.1);
      }
      .tchip.cur {
        color: var(--g-text);
      }
      .tchip.cur:not(.mat) {
        background: color-mix(in srgb, var(--g-text) 6%, transparent);
        box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--g-text) 70%, transparent);
      }
      /* colour swatches; the current one gets a ring */
      .swatches {
        display: flex;
        justify-content: space-between;
        padding: 2px 10px;
      }
      .swatch {
        flex: none;
        width: 28px;
        height: 28px;
        padding: 0;
      }
      /* specific enough to beat the look's button material */
      :host([control-glass]) .swatch.control,
      .swatch.control {
        background: var(--sw) !important;
        box-shadow:
          inset 0 1px 0 rgba(255, 255, 255, 0.45),
          0 2px 6px rgba(0, 0, 0, 0.18) !important;
      }
      :host([control-glass]) .swatch.control.cur,
      .swatch.control.cur {
        box-shadow:
          0 0 0 2px var(--glass-seg-ring, #fff),
          0 0 0 3.5px var(--sw),
          0 2px 6px rgba(0, 0, 0, 0.18) !important;
      }

      /* layout: glass */
      /* (the padding does not go by the bars' height: that is dealt out by the room it leaves) */
      .gframe {
        /* the bar and its round buttons as the appliance tile's */
        --gh: max(var(--bar-h, var(--glass-room-bar-height, 48px)), calc(var(--glass-light-button-size, 0px) + 8px));
        --btn: min(var(--glass-light-button-size, var(--g-round)), calc(var(--gh) - 8px));
        --in: calc((var(--gh) - var(--btn)) / 2);
        padding: 10px;
      }
      /* taller bars (fill_height, bar_height): their buttons and names grow with them */
      .gframe.gbig {
        --gh: var(--bar-h, var(--glass-room-bar-height, 48px));
        --btn: calc(var(--gh) - 8px);
      }
      .gbig .gbar.bright .gtext :is(.lname, .lstate) {
        font-size: clamp(13px, calc(var(--gh) * 0.12 + 8px), 17px);
      }
      .gbig .gfix .tchip {
        font-size: clamp(13px, calc(var(--gh) * 0.1 + 8px), 16px);
      }
      .gframe.gbig .btn.gbtn svg.pw {
        width: clamp(20px, calc(var(--btn) * 0.36), 28px);
        height: clamp(20px, calc(var(--btn) * 0.36), 28px);
      }
      .gframe.gbig .gbtn.gbtn ha-icon {
        --mdc-icon-size: clamp(18px, calc(var(--btn) * 0.36), 28px);
      }
      /* the settings stay as big as on the other cards, as far from the bar's end as from its top */
      .gframe.gbig .tune.gbtn {
        --tn: min(var(--btn), calc(var(--g-round) + 4px));
        width: var(--tn);
        height: var(--tn);
        margin-right: calc((var(--btn) - var(--tn)) / 2);
      }
      .gframe.gbig .tune.gbtn ha-icon {
        --mdc-icon-size: 20px;
      }
      .gbig .gin {
        --btn: var(--g-round);
      }
      .gfull > .glist {
        justify-content: space-evenly;
      }
      .gframe > .title {
        padding: 2px 6px 0;
      }
      .glist {
        flex: 1;
        min-height: 0;
        display: flex;
        flex-direction: column;
        gap: 8px;
        overflow: hidden auto;
        scrollbar-width: none;
      }
      .glist.one:has(.gdraw) {
        justify-content: center;
      }
      .gitem {
        position: relative;
        flex: none;
        /* (what lies under the glass reaches past the bars: nothing to scroll to) */
        overflow: clip;
        border-radius: calc(var(--gh) / 2);
      }
      /* (the whites stand in its bottom corners: a round one would cut into them) */
      .gitem:has(> .gfix) {
        border-bottom-left-radius: 0;
        border-bottom-right-radius: 0;
      }
      /* the open drawer: a tray round the bar and what is in it */
      .gtray {
        position: absolute;
        inset: 0;
        border-radius: calc(var(--gh) / 2);
        opacity: 0;
        transition: opacity 0.3s ease;
      }
      .gtray:not(.mat) {
        background: color-mix(in srgb, var(--g-text) 6%, transparent);
      }
      .open > .gtray {
        opacity: 1;
      }
      .gbar {
        position: relative;
        z-index: 1;
        box-sizing: border-box;
        height: var(--gh);
        border-radius: 999px;
        isolation: isolate;
        cursor: ew-resize;
        touch-action: pan-y;
        user-select: none;
        -webkit-user-select: none;
        outline: none;
      }
      .gbar:focus-visible,
      .gbtn:focus-visible {
        outline: 2px solid var(--g-text);
        outline-offset: -2px;
      }
      .gbar.bright {
        padding: var(--in);
        gap: 10px;
      }
      .gbar.switch {
        cursor: pointer;
      }
      .gunder {
        position: absolute;
        left: ${unsafeCSS(-GLASS_PAD)}px;
        top: ${unsafeCSS(-GLASS_PAD)}px;
        z-index: -4;
        opacity: 0;
        pointer-events: none;
        clip-path: inset(${unsafeCSS(GLASS_PAD)}px round 999px);
      }
      /* (a scale without the WebGL glass shows its colours itself) */
      .scale:not(:has(> .gpane.lg-on)) .gunder {
        opacity: 1;
      }
      .gpane {
        position: absolute;
        inset: 0;
        z-index: -3;
        /* px, not %: the glass reads its roundness from it */
        border-radius: 9999px;
        pointer-events: none;
        --glass-liquid-tint: 0.08;
        --glass-liquid-contrast: 0;
        --glass-liquid-blur: 3;
      }
      /* the bar with no material picked: at night the dark liquid glass, as on the appliance tile */
      /* the scale's ends bend little: its colours stay where the lens and the marks say they are */
      .scale > .gpane {
        --glass-liquid-edge-intensity: 0.004;
        --glass-liquid-rim-intensity: 0.01;
        --glass-liquid-base-intensity: 0;
        --glass-liquid-corner-boost: 0;
        --glass-liquid-dispersion: 0.1;
      }
      :host([dark]) .gpane.liq.auto {
        --glass-liquid-dark: 1;
        --glass-panel-tint: var(--glass-home-side-rgb, 22, 30, 46);
        --glass-panel-tint-a: var(--glass-home-side-a, 0.45);
      }
      :host([dark]) .gpane.liq:not(.ldark, .auto) {
        --glass-liquid-dark: 0;
        --glass-liquid-tint: 0;
        --glass-panel-tint-a: 0;
        --glass-liquid-rim-light: 0.3;
      }
      /* dark glass picked, also by day: what stands on it is light */
      .gframe .gbar.bright:has(> .gpane:is(.ldark, .mat-dark, .mat-dark-liquid)) {
        --g-text: #fff;
        --g-text-2: rgba(235, 235, 245, 0.7);
        color: #fff;
      }
      .bright > .gpane.liq:not(.lg-on) {
        background: color-mix(in srgb, var(--g-text) 12%, transparent);
      }
      .gpane canvas.lg,
      .glens canvas.lg {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        border-radius: inherit;
        z-index: -1;
        pointer-events: none;
      }
      /* filled with a lighter glass */
      .gfill {
        position: absolute;
        inset: 0;
        z-index: -2;
        border-radius: inherit;
        pointer-events: none;
        --a: var(--gfill-a, 50);
        background: color-mix(in srgb, var(--gfill, #fff) calc(var(--a) * 1%), transparent);
        /* round at its end as the bar; never narrower than the switch in it */
        clip-path: inset(0 calc(100% - max(var(--gh), var(--pct) * 1%)) 0 0 round 999px);
      }
      :host([dark]) .gfill {
        --a: var(--gfill-a, 20);
      }
      /* in a colour: the pale, fading fill of the flat bars */
      .gbar.toned > .gfill {
        --a: var(--gfill-a, 34);
      }
      .gbar.toned:not(.fill-solid) > .gfill {
        background: linear-gradient(90deg, color-mix(in srgb, var(--gfill) calc(var(--a) * 1%), transparent), color-mix(in srgb, var(--gfill) calc(var(--a) * 0.65%), transparent));
      }
      .gbar.toned.fill-glow > .gfill {
        background: linear-gradient(90deg, color-mix(in srgb, var(--gfill) calc(var(--a) * 0.5%), transparent), color-mix(in srgb, var(--gfill) calc(var(--a) * 1.6%), transparent) calc(var(--pct) * 1%));
      }
      .gbar:not(.on) > .gfill {
        opacity: 0;
      }
      /* the fill travels to its value, as the ring's lens does; at a finger it is there at once */
      .gfill {
        transition:
          clip-path 0.6s cubic-bezier(0.3, 0.8, 0.3, 1),
          opacity 0.3s ease;
      }
      .grab > .gfill {
        transition: clip-path 0.09s linear;
      }
      .up > .gbar:not(.grab) > .gfill {
        transition:
          clip-path 1.1s cubic-bezier(0.22, 0.75, 0.25, 1),
          opacity 0.2s ease;
      }
      .down > .gbar > .gfill {
        transition:
          clip-path 0.5s cubic-bezier(0.5, 0, 0.3, 1),
          opacity 0.25s ease 0.35s;
      }
      .comes-wait > .gbar > .gfill {
        transition: none;
        clip-path: inset(0 calc(100% - max(var(--gh), 0%)) 0 0 round 999px);
      }
      .comes-in > .gbar > .gfill {
        transition: clip-path 1.2s cubic-bezier(0.22, 0.75, 0.25, 1) calc(var(--i) * 90ms);
      }
      /* the flat bars move the same way */
      .light > .lbar > .fill {
        transition:
          clip-path 0.6s cubic-bezier(0.3, 0.8, 0.3, 1),
          opacity 0.3s ease;
      }
      .light > .lbar .thumb {
        transition: left 0.48s cubic-bezier(0.3, 0.8, 0.3, 1);
      }
      .light.up > .lbar > .fill {
        transition:
          clip-path 1.1s cubic-bezier(0.22, 0.75, 0.25, 1),
          opacity 0.2s ease;
      }
      .light.down > .lbar > .fill {
        transition:
          clip-path 0.5s cubic-bezier(0.5, 0, 0.3, 1),
          opacity 0.25s ease 0.35s;
      }
      .light.grab > .lbar > .fill,
      .light.grab > .lbar .thumb {
        transition-duration: 0.09s;
        transition-delay: 0s;
      }
      .light.comes-wait > .lbar.mode-b > .fill {
        transition: none;
        clip-path: inset(0 calc(100% - (var(--btn) + 8px)) 0 0 round 999px);
      }
      .light.comes-in > .lbar.mode-b > .fill {
        transition: clip-path 1.2s cubic-bezier(0.22, 0.75, 0.25, 1) calc(var(--i) * 90ms);
      }
      .light.up > .lbar > .btn {
        animation: glit 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
      }
      .light.up > .tray > * {
        animation: lrow 0.4s cubic-bezier(0.3, 0.8, 0.3, 1) backwards;
      }
      .light.up > .tray > :nth-child(2) {
        animation-delay: 0.06s;
      }
      @keyframes lrow {
        from {
          opacity: 0;
          translate: 0 -8px;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .light > .lbar > .fill,
        .light > .lbar .thumb,
        .light > .lbar > .btn,
        .light > .tray > * {
          transition: none !important;
          animation: none !important;
        }
      }
      /* the switch lights up with a small spring, its glow a moment after it */
      .gframe .gbar .btn.gbtn {
        transition:
          transform 0.15s ease,
          box-shadow 0.5s ease,
          color 0.25s ease;
      }
      .up > .gbar > .btn.gbtn {
        animation: glit 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
      }
      @keyframes glit {
        from {
          scale: 0.86;
          filter: brightness(1.25);
        }
      }
      /* what is in a drawer comes in one after another as it opens */
      .gin > :not(.lscenes),
      .gin .lscene {
        transition:
          opacity 0.3s ease,
          translate 0.4s cubic-bezier(0.3, 0.8, 0.3, 1);
      }
      .gitem:not(.open) .gin > :not(.lscenes),
      .gitem:not(.open) .gin .lscene {
        opacity: 0;
        translate: 0 -8px;
        transition-duration: 0.15s;
      }
      .open .gin > :nth-child(2) {
        transition-delay: 0.05s;
      }
      .open .gin .lscene {
        transition-delay: calc(0.08s + var(--n, 0) * 0.045s);
      }
      /* the switch and the details: round, in the bar's ends, their edge along its edge */
      .gbtn {
        flex: none;
        width: var(--btn);
        height: var(--btn);
        border-radius: 50%;
        transition: transform 0.15s ease;
      }
      .gbtn:active {
        transform: scale(0.93);
      }
      /* only a breath of lighter glass on the bar's glass: a dark disc would be a second button on it */
      .gframe .btn.gbtn:not(.mat):not(.liq):not(.own),
      .gframe .tune.gbtn.plain {
        background: rgba(255, 255, 255, 0.28);
        -webkit-backdrop-filter: none;
        backdrop-filter: none;
        box-shadow: inset 0 0 0 0.5px rgba(255, 255, 255, 0.45);
      }
      :host([dark]) .gframe .btn.gbtn:not(.mat):not(.liq):not(.own),
      :host([dark]) .gframe .tune.gbtn.plain {
        background: rgba(255, 255, 255, 0.06);
        box-shadow: inset 0 0 0 0.5px rgba(255, 255, 255, 0.1);
      }
      /* on: a lit lamp in the light's colour, its glow in the glass round it */
      .gframe .gbar .btn.gbtn.lit {
        color: var(--on);
      }
      .gframe .gbar .btn.gbtn.lit:not(.mat):not(.liq):not(.own) {
        background:
          radial-gradient(120% 90% at 30% 15%, rgba(255, 255, 255, 0.4), rgba(255, 255, 255, 0) 55%),
          color-mix(in srgb, var(--c) 68%, transparent);
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.5);
      }
      .gframe .gbar .btn.gbtn.glows {
        box-shadow:
          0 0 10px 1px color-mix(in srgb, var(--c) 55%, transparent),
          0 0 22px 5px color-mix(in srgb, var(--c) 25%, transparent),
          inset 0 1px 0 rgba(255, 255, 255, 0.5) !important;
      }
      .btn.gbtn {
        color: var(--g-text);
      }
      .btn.gbtn svg.pw {
        width: calc(var(--btn) * 0.55);
        height: calc(var(--btn) * 0.55);
        stroke-width: 2;
        translate: none;
      }
      .gitem:not(.on) .btn.gbtn > * {
        opacity: 0.6;
      }
      .btn.gbtn ha-icon,
      .tune.gbtn ha-icon {
        --mdc-icon-size: calc(var(--btn) * 0.5);
      }
      .tune.gbtn ha-icon {
        display: flex;
        transition: rotate 0.3s ease;
      }
      .open .tune.gbtn ha-icon {
        rotate: 180deg;
      }
      .gtext {
        flex: 1;
        min-width: 0;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        pointer-events: none;
      }
      .gcap {
        display: none;
      }
      .gtext:last-child {
        padding-right: 14px;
      }
      .gtext .lstate {
        flex: none;
        font-size: 14px;
        font-weight: 600;
        color: inherit;
      }
      .gdraw {
        position: relative;
        z-index: 1;
        display: grid;
        grid-template-rows: 0fr;
        transition: grid-template-rows 0.32s cubic-bezier(0.3, 0.8, 0.3, 1);
      }
      .open > .gdraw {
        grid-template-rows: 1fr;
      }
      /* scenes: round pictures as big as the bar's buttons, the name under each */
      .lscenes {
        --pic: min(var(--glass-scene-size, var(--g-round)), 48px);
        display: flex;
        flex-wrap: wrap;
        gap: 8px 4px;
      }
      .lscene {
        flex: 1 1 52px;
        min-width: 0;
        padding: 0;
        border: 0;
        background: none;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 5px;
        font: inherit;
        font-size: 11.5px;
        font-weight: 500;
        line-height: 1.2;
        color: var(--g-text-2);
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
      }
      .lspic {
        position: relative;
        flex: none;
        width: var(--pic);
        height: var(--pic);
        border-radius: 50%;
        display: grid;
        place-items: center;
        color: var(--g-text);
        transition: transform 0.15s ease;
      }
      .lspic:not(.mat) {
        background: color-mix(in srgb, var(--g-text) 8%, transparent);
      }
      .lspic ha-icon {
        --mdc-icon-size: calc(var(--pic) * 0.5);
        display: flex;
      }
      .lscene:active .lspic {
        transform: scale(0.93);
      }
      .lscene span {
        max-width: 100%;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      /* the one the light shows */
      .lscene.cur {
        color: var(--g-text);
        font-weight: 600;
      }
      .lscene.cur .lspic {
        outline: 2px solid color-mix(in srgb, var(--g-text) 75%, transparent);
        outline-offset: 2px;
      }
      .lscene:focus-visible {
        outline: none;
      }
      .lscene:focus-visible .lspic {
        outline: 2px solid var(--g-text);
        outline-offset: 2px;
      }
      .gfix {
        padding: 8px 0 2px;
      }
      .gframe .tchips {
        padding: 0;
      }
      .gclip {
        min-height: 0;
        overflow: hidden;
      }
      .gin {
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding: 10px 6px 10px 10px;
      }
      .grow {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .scale {
        --gh: 34px;
        flex: 1;
        min-width: 0;
      }
      .gtick {
        position: absolute;
        left: calc(var(--gh) / 2 + var(--p) * (100% - var(--gh)));
        top: 32%;
        bottom: 32%;
        width: 2px;
        margin-left: -1px;
        border-radius: 1px;
        pointer-events: none;
        background: rgba(28, 28, 30, 0.42);
      }
      :host([dark]) .gtick {
        background: rgba(255, 255, 255, 0.55);
      }
      .scale:not(.on) :is(.gtick, .glens) {
        opacity: 0.35;
      }
      /* the ring's lens */
      .glens {
        position: absolute;
        top: 50%;
        width: 29px;
        height: 29px;
        margin: -14.5px 0 0 -14.5px;
        border-radius: 9999px;
        isolation: isolate;
        overflow: hidden;
        pointer-events: none;
        transition: transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
        --glass-liquid-dark: 0;
        --glass-liquid-blur: 0;
        --glass-liquid-tint: 0;
        --glass-liquid-contrast: 0;
        --glass-liquid-lens: 1.08;
        --glass-liquid-edge-intensity: 0.004;
        --glass-liquid-edge-distance: 0.25;
        --glass-liquid-rim-intensity: 0.002;
        --glass-liquid-dispersion: 0.12;
        --glass-liquid-specular: 0.35;
        --glass-liquid-rim-light: 0;
        --glass-panel-tint-a: 0;
        box-shadow: 0 3px 8px rgba(0, 0, 0, 0.18);
      }
      .glens.grab {
        transform: scale(1.14);
      }
      .glens::after {
        content: "";
        position: absolute;
        inset: 0;
        border-radius: inherit;
        box-shadow: inset 0 0 0 1.25px rgba(255, 255, 255, 0.85);
      }
      .glens > i {
        position: absolute;
        top: 16%;
        bottom: 16%;
        left: calc(50% - 1.25px);
        width: 2.5px;
        border-radius: 50%;
        color: rgba(28, 28, 30, 0.85);
        background: radial-gradient(50% 50% at 50% 50%, currentColor, color-mix(in srgb, currentColor 60%, transparent) 45%, transparent);
      }
      .gmodes {
        padding: 0;
        gap: 2px;
      }
      .gmodes .mode {
        width: 34px;
        height: 34px;
      }
      /* a narrow tile: the state under the name, the modes under the scale */
      @container lighttile (max-width: 250px) {
        .gbar.bright {
          gap: 6px;
        }
        .gtext {
          flex-direction: column;
          align-items: flex-start;
          justify-content: center;
          gap: 0;
        }
        .gtext .lname {
          max-width: 100%;
          font-size: 13px;
        }
        .gtext .lstate {
          white-space: nowrap;
          font-size: 12px;
          font-weight: 500;
          color: var(--g-text-2);
        }
        .grow {
          flex-wrap: wrap;
          justify-content: center;
        }
        .scale {
          flex: 1 0 100%;
        }
      }
      /* the narrowest: the bar has room for its two buttons only – name and state stand above it */
      @container lighttile (max-width: 156px) {
        .gcap {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
          box-sizing: border-box;
          height: 20px;
          padding: 0 6px 4px 8px;
          font-size: 12px;
          line-height: 16px;
          font-weight: 600;
          color: var(--g-text);
        }
        .gcap .lname {
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          font-size: 12px;
        }
        .gcap .lstate {
          flex: none;
          white-space: nowrap;
          font-size: 12px;
          font-weight: 500;
          color: var(--g-text-2);
        }
        .gcap ~ .gbar > .gtext > * {
          display: none;
        }
        .gcap ~ .gbar.bright {
          justify-content: space-between;
        }
        .gitem:has(> .gcap) > .gtray {
          top: 20px;
        }
        .gin {
          padding: 8px 4px;
        }
        .gframe .tchips {
          justify-content: space-between;
          gap: 4px;
        }
        .gframe .tchip {
          flex: 0 0 28px;
          height: 28px;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .gdraw,
        .gtray,
        .glens,
        .gfill,
        .gbtn,
        .gin > *,
        .gin .lscene,
        .tune.gbtn ha-icon {
          transition: none !important;
          animation: none !important;
        }
      }
      /* in a sidebar (its ring): the sidebar is the surface, nothing of its own round the controls */
      :host([bare]) {
        height: 450px;
      }
      :host([bare]) .frame.surface {
        padding: 0 4px !important;
        background: none !important;
        border: 0 !important;
        box-shadow: none !important;
        -webkit-backdrop-filter: none !important;
        backdrop-filter: none !important;
        overflow: visible;
      }
      :host([bare]) .rtint,
      :host([bare]) .frame::before,
      :host([bare]) .frame::after {
        display: none;
      }

      /* layout: ring */
      /* the bar as far from the card's edges as the appliance tile's: 16 px, 12 on a phone or a narrow tile */
      .frame:has(> .rlight) {
        padding: 16px;
      }
      .frame:has(> .rlight) > .title {
        padding: 0;
      }
      @media (max-width: 600px) {
        .frame:has(> .rlight) {
          padding: 12px;
        }
      }
      @container lighttile (max-width: 250px) {
        .frame:has(> .rlight) {
          padding: 12px;
        }
      }
      .rlight {
        flex: 1;
        min-height: 0;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      /* a soft breath of the accent, as on the thermostat's dial */
      .rtint {
        position: absolute;
        inset: 0;
        z-index: -1;
        border-radius: inherit;
        pointer-events: none;
        opacity: 0.35;
        background-color: var(--accent);
        -webkit-mask: radial-gradient(130% 100% at 100% 100%, rgba(0, 0, 0, 0.3), rgba(0, 0, 0, 0.08) 55%, transparent 80%);
        mask: radial-gradient(130% 100% at 100% 100%, rgba(0, 0, 0, 0.3), rgba(0, 0, 0, 0.08) 55%, transparent 80%);
        transition:
          opacity 0.4s ease,
          background-color 0.5s ease;
      }
      .rlight.tone-light > .rtint {
        opacity: 0;
      }
      .rlight.on > .rtint {
        opacity: 1;
      }
      .rnames {
        display: flex;
        gap: 6px;
      }
      .tchip.rname {
        height: 30px;
        font-size: 13px;
      }
      .rlight .rname span {
        display: block;
      }
      /* the dial: a square as big as the room for it */
      .stage {
        flex: 1 1 220px;
        min-height: 90px;
        position: relative;
        container-type: size;
        display: grid;
        place-items: center;
      }
      .dial {
        --s: min(100cqw, 100cqh);
        position: relative;
        width: var(--s);
        height: var(--s);
        flex: none;
      }
      /* the colours under the glass: only the glass shows them (else they show themselves, cut to the ring) */
      .halo {
        position: absolute;
        inset: ${unsafeCSS((1 - RING_UNDER) * 50)}%;
        width: ${unsafeCSS(RING_UNDER * 100)}%;
        height: ${unsafeCSS(RING_UNDER * 100)}%;
        pointer-events: none;
        -webkit-mask: radial-gradient(closest-side, transparent ${unsafeCSS((RING_IN / RING_UNDER) * 200 - 0.4)}%, #000 ${unsafeCSS((RING_IN / RING_UNDER) * 200 + 0.4)}%, #000 ${unsafeCSS((RING_OUT / RING_UNDER) * 200 - 0.4)}%, transparent ${unsafeCSS((RING_OUT / RING_UNDER) * 200 + 0.4)}%);
        mask: radial-gradient(closest-side, transparent ${unsafeCSS((RING_IN / RING_UNDER) * 200 - 0.4)}%, #000 ${unsafeCSS((RING_IN / RING_UNDER) * 200 + 0.4)}%, #000 ${unsafeCSS((RING_OUT / RING_UNDER) * 200 - 0.4)}%, transparent ${unsafeCSS((RING_OUT / RING_UNDER) * 200 + 0.4)}%);
      }
      /* (the same with the marks: only for the lens to show) */
      .halo.marked,
      .dial:has(.ring.lg-on) .halo {
        opacity: 0;
      }
      .ring {
        position: absolute;
        inset: ${unsafeCSS((0.5 - RING_OUT) * 100)}%;
        /* px, not %: the glass reads its roundness from it */
        border-radius: 9999px;
        isolation: isolate;
        pointer-events: none;
        /* the glass as the air card's bar, not deepened over the bright colours; the colours far more
           blurred – they lie deep under it, melting into its edges */
        --glass-liquid-tint: 0.1;
        /* no line along its edges (the glass's thickness): round a ring it reads as a drawn outline;
           nor its outermost px bent so far that the ring's other side shows there */
        --glass-liquid-rim-light: 0;
        --glass-liquid-rim-intensity: 0;
        --glass-liquid-contrast: 0;
      }
      :host([dark]) .ring.liq:not(.ldark) {
        --glass-liquid-dark: 0;
        --glass-liquid-tint: 0;
        --glass-panel-tint-a: 0;
      }
      /* its edges melt into the card (and the card's tint), whatever colour lies under the glass there */
      .ring.lg-on {
        -webkit-mask: radial-gradient(closest-side, transparent ${unsafeCSS((RING_IN / RING_OUT) * 100)}%, #000 ${unsafeCSS((RING_IN / RING_OUT) * 100 + 2)}%, #000 98.6%, transparent 100%);
        mask: radial-gradient(closest-side, transparent ${unsafeCSS((RING_IN / RING_OUT) * 100)}%, #000 ${unsafeCSS((RING_IN / RING_OUT) * 100 + 2)}%, #000 98.6%, transparent 100%);
      }
      /* not drawn by WebGL: its CSS material, cut to the ring */
      .ring:not(.lg-on) {
        -webkit-mask: radial-gradient(closest-side, transparent ${unsafeCSS((RING_IN / RING_OUT) * 100 - 0.4)}%, #000 ${unsafeCSS((RING_IN / RING_OUT) * 100 + 0.4)}%);
        mask: radial-gradient(closest-side, transparent ${unsafeCSS((RING_IN / RING_OUT) * 100 - 0.4)}%, #000 ${unsafeCSS((RING_IN / RING_OUT) * 100 + 0.4)}%);
      }
      .ring.liq:not(.lg-on) {
        background: color-mix(in srgb, #fff 22%, transparent);
      }
      /* its edges, as the other liquid glass has them: light above and below, dark at the sides – round a
         ring the one passes into the other; the inner edge the same, fainter */
      .rrim {
        position: absolute;
        inset: ${unsafeCSS((0.5 - RING_OUT) * 100)}%;
        border-radius: 50%;
        /* in step with the ring: a hairline on a narrow card, on a wide one it would be lost */
        padding: clamp(0.5px, calc(var(--s) * 0.0036), 1.5px);
        pointer-events: none;
        --lit: rgba(255, 255, 255, 0.9);
        --dim: rgba(var(--glass-edge-dark, 8, 12, 24), 0.42);
        background: conic-gradient(var(--lit) 0deg 18deg, var(--dim) 72deg 108deg, var(--lit) 162deg 198deg, var(--dim) 252deg 288deg, var(--lit) 342deg);
        -webkit-mask:
          linear-gradient(#000 0 0) content-box,
          linear-gradient(#000 0 0);
        -webkit-mask-composite: xor;
        mask-composite: exclude;
      }
      .rrim.in {
        inset: ${unsafeCSS((0.5 - RING_IN) * 100)}%;
        opacity: 0.7;
      }
      /* by the lens they take its light: a stretch in its colour, fading out along the ring, that goes with it */
      .rrim.lit {
        --l: color-mix(in srgb, var(--c) 55%, transparent);
        background: conic-gradient(
          from 90deg,
          var(--l),
          color-mix(in srgb, var(--l) 50%, transparent) 15deg,
          transparent 36deg 324deg,
          color-mix(in srgb, var(--l) 50%, transparent) 345deg,
          var(--l)
        );
      }
      :host([dark]) .rrim.lit {
        --l: color-mix(in srgb, color-mix(in srgb, var(--c) 80%, #fff) 50%, transparent);
      }
      :host([dark]) .rrim {
        --lit: rgba(255, 255, 255, 0.5);
        --dim: rgba(0, 0, 0, 0.55);
      }
      .turn {
        position: absolute;
        inset: 3%;
        border-radius: 50%;
        cursor: grab;
        touch-action: none;
      }
      .turn:active {
        cursor: grabbing;
      }
      .turn.still {
        display: none;
      }
      /* where the quick choices are: fine marks across the ring, as the lens's own hairline */
      .rtick {
        position: absolute;
        width: ${unsafeCSS((RING_MARK * 100).toFixed(2))}%;
        height: 2px;
        margin-top: -1px;
        translate: -50% 0;
        border-radius: 1px;
        pointer-events: none;
        background: color-mix(in srgb, var(--g-text) 55%, transparent);
        transition: opacity 0.4s ease;
      }
      /* the whites' marks come in softly when they change halves (two names: a new one starts it again) */
      .rtick.up {
        animation: rtick-up 0.25s ease;
      }
      .rtick.low {
        animation: rtick-low 0.25s ease;
      }
      @keyframes rtick-up {
        from {
          opacity: 0;
        }
      }
      @keyframes rtick-low {
        from {
          opacity: 0;
        }
      }
      .rlight:not(.on) .rtick {
        opacity: 0.4;
      }
      /* the lens: the bead of clear glass of the thermostat's dial, enlarging the colours under it */
      .knob {
        position: absolute;
        width: ${unsafeCSS((RING_LENS * 100).toFixed(2))}%;
        aspect-ratio: 1;
        transform: translate(-50%, -50%);
        /* it only fades in: its glass is drawn at the size it shows at, and growing from half of a small one's
           few px it would be drawn coarser and at another size with every frame */
        opacity: var(--show, 1);
        border-radius: 50%;
        isolation: isolate;
        overflow: hidden;
        pointer-events: none;
        outline: none;
        transition: transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
        --glass-liquid-dark: 0;
        --glass-liquid-blur: 0;
        --glass-liquid-tint: 0;
        --glass-liquid-contrast: 0;
        --glass-liquid-lens: 1.08;
        /* (its edge bends less than the dial's: the band is narrower, the card beside it would show) */
        --glass-liquid-edge-intensity: 0.012;
        --glass-liquid-edge-distance: 0.25;
        --glass-liquid-rim-intensity: 0.006;
        --glass-liquid-dispersion: 0.12;
        --glass-liquid-specular: 0.35;
        --glass-liquid-rim-light: 0;
        --glass-panel-tint-a: 0;
        box-shadow: 0 3px 8px rgba(0, 0, 0, 0.18);
      }
      .knob.grab {
        transform: translate(-50%, -50%) scale(1.14);
      }
      .knob.liq:not(.lg-on) {
        background: rgba(255, 255, 255, 0.34);
      }
      /* its rim, as the dial's: a fine line catching the light */
      .knob::after {
        content: "";
        position: absolute;
        inset: 0;
        border-radius: inherit;
        padding: 1.25px;
        background: conic-gradient(
          from 200deg,
          rgba(255, 255, 255, 0.85),
          rgba(255, 255, 255, 0.35) 25%,
          rgba(255, 255, 255, 0.65) 45%,
          rgba(255, 255, 255, 0.95) 62%,
          rgba(255, 255, 255, 0.4) 85%,
          rgba(255, 255, 255, 0.85)
        );
        -webkit-mask:
          linear-gradient(#000 0 0) content-box,
          linear-gradient(#000 0 0);
        -webkit-mask-composite: xor;
        mask-composite: exclude;
      }
      /* the value: a hairline across the ring, as the air card's marker */
      .knob > i {
        position: absolute;
        left: 14%;
        right: 14%;
        top: calc(50% - 1.25px);
        height: 2.5px;
        border-radius: 50%;
        color: rgba(28, 28, 30, 0.85);
        background: radial-gradient(50% 50% at 50% 50%, currentColor 0%, color-mix(in srgb, currentColor 60%, transparent) 45%, transparent 100%);
      }
      .knob:focus-visible {
        outline: 2px solid var(--g-text);
        outline-offset: 2px;
      }
      /* the switch in the middle, without the light's colour: the lens shows that */
      .btn.face {
        position: absolute;
        inset: ${unsafeCSS((0.5 - RING_IN * 0.7) * 100)}%;
        width: auto;
        height: auto;
        border-radius: 50%;
        display: grid;
        place-items: center;
        color: var(--g-text);
        transition: transform 0.18s ease;
      }
      /* on: the glyph lit in the accent; off: only faint – no disc behind it, the ring is its frame */
      .rlight.on:not(.tone-none) .btn.face:not(.mat):not(.liq) {
        color: var(--accent);
      }
      /* (the light's own colour may be as pale as the card) */
      .rlight.on.tone-light .btn.face:not(.mat):not(.liq) {
        color: color-mix(in srgb, var(--accent) 65%, var(--g-text));
      }
      :host([dark]) .rlight.on:not(.tone-none) .btn.face:not(.mat):not(.liq) {
        color: color-mix(in srgb, var(--accent) 62%, #fff);
      }
      /* no glass at all: no tint either (it would draw the card's corner); the glyph and the value in its place
         dark or white, by what is behind them (_inkClear) */
      :host([glass="none"]) .rtint {
        display: none;
      }
      :host([glass="none"]) .rlight.on:not(.tone-none) .btn.face:not(.mat):not(.liq) {
        color: var(--clear-ink, var(--g-text));
      }
      :host([glass="none"]) .rmodes.hub .mode:not(.mat) {
        --ink: var(--clear-ink, var(--g-text));
        color: color-mix(in srgb, var(--ink) 62%, transparent);
      }
      :host([glass="none"]) .rmodes.hub .mode.cur:not(.mat) {
        color: var(--ink);
      }
      :host([glass="none"]) .said {
        text-shadow: 0 0 8px var(--clear-halo, transparent);
      }
      /* the middle split: the switch its upper half, colour and temperature a quarter each under it */
      .btn.face.half {
        inset: ${unsafeCSS((0.5 - HUB / 2) * 100)}% ${unsafeCSS((0.5 - HUB / 2) * 100)}% 50%;
        border-radius: 0;
        clip-path: ellipse(50% 100% at 50% 100%);
        transform-origin: 50% 100%;
      }
      .btn.face:active {
        transform: scale(0.95);
      }
      /* (no shadow filter: it draws the glyph as a picture, soft on a sharp screen) */
      .btn.face ha-icon {
        --mdc-icon-size: max(24px, calc(var(--s) * 0.15));
        filter: none;
      }
      .pw {
        display: block;
        width: var(--pw, 40px);
        height: var(--pw, 40px);
        translate: var(--pw-at, 0 0);
        shape-rendering: geometricPrecision;
        fill: none;
        stroke: currentColor;
        stroke-width: var(--pw-line, 1.7);
        stroke-linecap: round;
      }
      /* lit by the lens: its colour on the side it is on, fading over the glyph into the glyph's own */
      .beam {
        /* (a pale or yellow light would be lost on a white card) */
        --near: color-mix(in srgb, color-mix(in srgb, var(--c) 82%, var(--g-text)) var(--by), currentColor);
      }
      :host([dark]) .beam {
        --near: color-mix(in srgb, color-mix(in srgb, var(--c) 85%, #fff) var(--by), currentColor);
      }
      /* (on the bare wallpaper it would take the contrast away) */
      :host([glass="none"]:not([dark])) .beam {
        --near: color-mix(in srgb, color-mix(in srgb, var(--c) 82%, var(--clear-ink, var(--g-text))) calc(var(--by) * 0.5), currentColor);
      }
      .pw.beam {
        stroke: url(#beam);
      }
      .pw .near {
        stop-color: var(--near);
      }
      .pw .far {
        stop-color: currentColor;
      }
      /* (another icon is one colour throughout) */
      ha-icon.beam {
        color: var(--near);
      }
      .rlight:not(.on) .face :is(ha-icon, .pw) {
        opacity: 0.4;
      }
      .said {
        font-size: clamp(15px, calc(var(--s) * 0.125), 40px);
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      .lstate.rstate {
        text-align: center;
        font-size: 17px;
        font-weight: 600;
        color: var(--g-text);
      }
      .rtools {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .rtools > .lname {
        text-align: center;
      }
      .rquick {
        display: flex;
        justify-content: center;
        --gap: clamp(8px, 6cqw, 26px);
        gap: var(--gap);
      }
      /* a low card: the dial comes first. What it can do without goes – the state (the ring says it), then the
         quick choices (the ring has them) */
      :host([tight]) .rstate,
      :host([tight="2"]) .rquick {
        display: none;
      }
      /* only the state, or nothing, under the dial: as much room as the choices and the bar take, so that dials in a row
         stand level */
      .rlight.solo .rtools {
        min-height: calc(var(--glass-room-bar-height, 48px) + 44px);
      }
      :host([tight]) .rlight.solo .rtools {
        min-height: 0;
      }
      :host([tight]) .rtools:not(:has(> :not(.rstate, .rquick))) {
        display: none;
      }
      /* a colour: as big as a finger, the colour itself smaller in it; the picked one ringed */
      .rchip {
        flex: 0 1 min(36px, calc((100% - (var(--n) - 1) * var(--gap)) / var(--n)));
        min-width: 0;
        aspect-ratio: 1;
        padding: 0;
        border: 0;
        border-radius: 50%;
        display: grid;
        place-items: center;
        background: none;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
      }
      .rchip i {
        width: 68%;
        aspect-ratio: 1;
        border-radius: 50%;
      }
      /* its material lies on the colour: round it, it would read as the picked one's ring */
      .rchip i.mat {
        background-color: var(--c);
        -webkit-backdrop-filter: none;
        backdrop-filter: none;
      }
      .rchip i:not(.mat) {
        background: var(--c);
        box-shadow: inset 0 0 0 0.5px rgba(0, 0, 0, 0.14);
      }
      .rchip.cur:not(.mat) {
        box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--g-text) 75%, transparent);
      }
      .rchip.cur.mat {
        outline: 2px solid color-mix(in srgb, var(--g-text) 75%, transparent);
        outline-offset: -2px;
      }
      .rbar {
        --btn: 30px;
        /* as tall as the appliance tile's bar */
        height: var(--glass-room-bar-height, 48px);
        box-sizing: border-box;
        padding: 0 14px;
        gap: 8px;
        overflow: hidden;
        cursor: ew-resize;
        touch-action: pan-y;
      }
      .rbar .fill {
        clip-path: inset(0 calc(100% - var(--pct) * 1%) 0 0);
      }
      /* the glass bar of the appliance tile: no colour of its own, filled with a lighter glass */
      /* its sun and value twice: on the fill, and past its end */
      .rink {
        position: absolute;
        inset: 0;
        padding: inherit;
        display: flex;
        align-items: center;
        gap: 8px;
        pointer-events: none;
        clip-path: inset(0 0 0 calc(var(--pct) * 1%));
        transition: clip-path 0.25s ease;
      }
      .rink.over {
        clip-path: inset(0 calc(100% - var(--pct) * 1%) 0 0);
      }
      .rbar.white {
        --fill-a: 46 !important;
      }
      :host([dark]) .rbar.white,
      .rbar.white:is(.ldark, .mat-dark, .mat-dark-liquid) {
        --fill-a: 22 !important;
      }
      /* the others the same way: light where it is filled, the rest darker */
      .rbar.white:is(.plain, .mat-flat, .mat-frosted, .mat-home) {
        --fill-a: 62 !important;
      }
      .rbar.white:is(.mat-frosted, .mat-home) {
        background-color: rgba(0, 0, 0, 0.12);
      }
      :host([dark]) .rbar.white:is(.plain, .mat-flat, .mat-frosted, .mat-home) {
        --fill-a: 26 !important;
      }
      .rbar.white.mat-none {
        --fill: var(--g-text) !important;
        --fill-a: 18 !important;
      }
      .rbar.lg-on {
        background: none;
      }
      /* little milk of its own: the card's colour shows in it */
      .rbar.liq:not(.ldark) {
        --glass-liquid-tint: 0.08;
        --glass-liquid-contrast: 0;
      }
      .rbar ha-icon {
        --mdc-icon-size: 20px;
        display: flex;
        pointer-events: none;
      }
      .rbar .lstate {
        font-size: 14px;
        font-weight: 600;
        color: inherit;
      }
      /* temperature / colour: the cards' round button size; one in each upper corner the dial leaves free */
      .rmodes {
        position: absolute;
        inset: 0 0 auto;
        z-index: 2;
        justify-content: space-between;
        padding: 0;
        pointer-events: none;
      }
      .rmodes .mode {
        width: var(--btn);
        height: var(--btn);
        pointer-events: auto;
      }
      .rmodes .mode ha-icon {
        --mdc-icon-size: calc(var(--btn) * 0.5);
      }
      .rmodes .one {
        display: none;
      }
      .rmodes.hub {
        inset: 50% ${unsafeCSS((0.5 - HUB / 2) * 100)}% ${unsafeCSS((0.5 - HUB / 2) * 100)}%;
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 0;
        --q: calc(var(--s) * ${unsafeCSS((HUB / 2).toFixed(4))});
      }
      .rmodes.hub .mode {
        width: 100%;
        height: 100%;
        border-radius: 0;
      }
      /* the picked one: light from the middle, gone before the ring – no edge of its own but the fine lines */
      .rmodes.hub .mode.cur:not(.mat) {
        background: radial-gradient(circle farthest-side at var(--from, 100%) 0, color-mix(in srgb, var(--ink, var(--g-text)) 20%, transparent), color-mix(in srgb, var(--ink, var(--g-text)) 11%, transparent) 45%, transparent 96%);
      }
      .rmodes.hub .mode:last-child {
        --from: 0%;
      }
      .rmodes.hub .mode:first-child {
        border-bottom-left-radius: var(--q);
      }
      .rmodes.hub .mode:last-child {
        border-bottom-right-radius: var(--q);
      }
      /* (in the middle of the quarter as the eye sees it, not of its square) */
      .rmodes.hub ha-icon {
        --mdc-icon-size: clamp(13px, calc(var(--q) * 0.38), 26px);
        translate: calc(var(--q) * 0.06) calc(var(--q) * -0.06);
      }
      .rmodes.hub .mode:last-child ha-icon {
        translate: calc(var(--q) * -0.06) calc(var(--q) * -0.06);
      }
      /* fine lines between the three, gone towards the ring */
      .rmodes.hub::before,
      .rmodes.hub::after {
        content: "";
        position: absolute;
        z-index: 1;
        --line: color-mix(in srgb, var(--g-text) 22%, transparent);
      }
      .rmodes.hub::before {
        inset: -0.5px 0 auto;
        height: 1px;
        background: linear-gradient(90deg, transparent, var(--line) 25% 75%, transparent);
      }
      .rmodes.hub::after {
        inset: 0 auto 0 calc(50% - 0.5px);
        width: 1px;
        background: linear-gradient(var(--line) 45%, transparent);
      }
      /* at the end of the brightness bar, as far from its end as from its edges */
      .rmodes.inbar {
        position: relative;
        inset: auto;
        margin: 0 -10px 0 auto;
        gap: 2px;
        --btn: min(var(--glass-light-button-size, var(--g-round)), calc(var(--glass-room-bar-height, 48px) - 8px));
      }
      /* with a header: side by side at its end (of the frame: they reach a little into the dial's free corner) */
      .rmodes.headed {
        inset: 10px 12px auto auto;
        gap: 4px;
      }
      .frame:has(.rmodes.headed) .title {
        padding-right: calc(var(--btn) * 2 + 8px);
      }
      /* (several lights: their names follow under it, clear of the buttons) */
      .frame:has(.rmodes.headed):has(.rnames) .title {
        margin-bottom: max(0px, calc(var(--btn) - 30px));
      }
      @container lighttile (max-width: 250px) {
        /* (no header: the dial comes up between them, the full size would lie over it) */
        .rmodes.corners {
          --btn: 26px;
          inset: -4px -4px auto;
        }
        .rmodes.headed {
          inset: 6px 6px auto auto;
        }
        .rmodes:is(.headed, .inbar) .each {
          display: none;
        }
        .rmodes:is(.headed, .inbar) .one {
          display: grid;
        }
        .frame:has(.rmodes.headed) .title {
          padding-right: calc(var(--btn) - 2px);
        }
        .rquick {
          --gap: 4px;
        }
      }
      /* a wide tile: the dial on the left, what goes with it beside it */
      :host([wide]) .rlight {
        display: grid;
        grid-template: "n n" auto "d t" minmax(0, 1fr) / minmax(0, 1fr) minmax(0, 1fr);
        column-gap: 18px;
      }
      :host([wide]) .rquick {
        --gap: clamp(6px, 2cqw, 18px);
      }
      :host([wide]) .rlight.solo {
        display: flex;
      }
      :host([wide]) .rnames {
        grid-area: n;
      }
      :host([wide]) .stage {
        grid-area: d;
      }
      :host([wide]) .rtools {
        grid-area: t;
        justify-content: center;
      }
    `,
    // after the card's own rules: a picked material replaces the default glass
    materials,
  ];
}

registerCard("glass-light", GlassLight, {
  name: "Glass – lights",
  description: "Room lights tile: scenes as round buttons and a liquid glass brightness bar per light.",
});
