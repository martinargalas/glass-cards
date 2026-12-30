import { locale, tr } from "../i18n";
import { picTone, type PicTone } from "../core/pic-tone";
import { act as withActive } from "../core/materials";
import { css, html, nothing, type PropertyValues } from "lit";
import { GlassElement } from "../core/glass-element";
import type { ActionConfig, BaseCardConfig, HassEntity, HomeAssistant } from "../core/types";
import { createCard, registerCard } from "../core/registry";
import { cardEditor } from "../editor/lazy";
import { LiquidController } from "../core/liquid";
import { assetUrl } from "../core/liquid-gl";
import { watchWidth } from "../core/width";
import { haptic, pressHandlers, runAction, withDefaults, type ActionKind } from "../core/actions";
import { cssColor, tint } from "../core/colors";
import { withAccent } from "../core/settings";
import { inIntro, onEnter } from "../core/motion";
import { TILE_PARTS } from "../core/card-parts";
import { UnderCanvas, resolveColor, surfaceColor, darkInk } from "../core/under-canvas";
import { airLevel, scaleAt } from "../core/air-scale";
import { materials, liqPart as partMat, type Material } from "../core/materials";
import { glassSwitch, glassSwitchStyles } from "../core/glass-switch";
import { openSheet, type SheetHandle } from "../core/sheet";
import "../core/light-panel";
import { leftOf, type Machine, type MachineView } from "../core/machines";
import { DEFAULT_COLOR, autoAnimation, isActive, type RoomEntityConfig } from "../core/entity-button";
import { applyRules, conditionEntities, evalCondition, type Condition } from "../core/conditions";
import { autoRound, playsOnly, type RoundJob } from "../core/round-job";
import { animations, animationOf } from "../core/styles";
import { sidebarLayout, sidebarWindow, withLayout } from "../core/card-sidebar";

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
 *   binary_sensor, sensor                       read only: a tap opens its dialog (a fridge's door:
 *     stats: [sensor.fridge_temp, sensor.freezer_temp]   coloured while open, its temperatures big)
 */
interface TileConfig extends BaseCardConfig {
  entity?: string;
  name?: string;
  /** under the name (a room, a model); default: none */
  label?: string;
  /** under the name: the device's state (Running, Open, Cleaning…) – where no label is given */
  show_state?: boolean;
  /** the bar's saved places – a desk's sitting and standing height: a mark on the bar each, a
   *  capsule above it that takes the device there; value in the entity's units (a number's cm, else %) */
  presets?: { name: string; value: number; icon?: string }[];
  /** on the bar: the word – All good / Problem / Offline – and its dot in the round button's place, read from this entity (a
   *  server's or a computer's health: binary_sensor problem / connectivity, or a sensor saying ok…) */
  status?: string;
  /** the status disc's icon (default a server) */
  status_icon?: string;
  /** the large tile without a picture: readings in its place, big (a fridge's and its freezer's temperature) */
  stats?: (string | { entity: string; name?: string; icon?: string })[];
  icon?: string;
  /** a picture of the device (a transparent PNG) – makes the tile large */
  image?: string;
  /** a cut-out picture larger (or smaller) than it fits: 1.25 = a quarter larger (it may reach under the name and the bar) */
  image_scale?: number;
  /** large: the picture and a level bar; small (compact): an icon, the name and its one value; auto: by the picture */
  size?: "auto" | "large" | "small";
  /** the tile's colour when on (default: by the device – amber lights, green speakers…) */
  color?: string;
  /** text and icons on its colour (on) and over a whole photo: auto (default – white or dark, whichever stands out), light, dark */
  ink?: "auto" | "light" | "dark";
  /** an entity whose state the bar shows instead of the device's level */
  value?: string;
  /** air: the bar shows the value's air on its scale (CO₂, VOC, PM, AQI) – green to red under the
   *  glass, bright as far as the air is, faint after – a purifier's room */
  value_scale?: "air";
  /** false: no level bar on the large tile */
  show_bar?: boolean;
  /** false: no switch in the corner */
  show_toggle?: boolean;
  /** the bar's round button: sidebar, power, play_pause, run (a cycle's pause / resume), clean (a robot), open_close / slats (a blind), dialog, action (button_icon + button_action), none; left out (auto): what fits the device */
  button?: { icon?: string; tap_action?: ActionConfig; play_pause?: boolean } | false | "auto" | RoundJob;
  /** button: action – its icon and what it does */
  button_icon?: string;
  button_action?: ActionConfig;
  tap_action?: ActionConfig;
  hold_action?: ActionConfig;
  double_tap_action?: ActionConfig;
  /** when the tile is lit (default: by its entity's state) – any condition: a scene that is the last one run, a script by a helper */
  active?: Condition;
  /** active (default): the picture greyscale while the device is off, in colour while on; always: in colour */
  image_color?: "active" | "always";
  /** active: the tile in its colour while the device is on, the card's surface while off; always: in its colour off too, the device resting (default on a large tile with its cut-out picture) */
  tile_color?: "active" | "always";
  /** the picture: cutout – a transparent PNG of the device on the tile's colour (default); cover – a photo over the whole tile */
  image_mode?: "cutout" | "cover";
  /** image_mode: cover – the part of the photo kept where the tile cuts it (CSS background-position, default center: "30% 40%", "left") */
  image_position?: string;
  /** the bar whole, or split: its text in one glass capsule, its round button in another (as a room card's) */
  bar_style?: "full" | "split";
  /** the animation over the picture while it runs: auto (default – sound waves on a speaker, air on a fan, dust streaks
   *  under a vacuum while it cleans), none, waves, air, steam (round a coffee maker), dust, edge (a light running
   *  along the device's outline – a computer at work; a cut-out picture only), window (a blind without a picture: drawn
   *  in its window, down as far as it is) */
  effect?: "auto" | "none" | "waves" | "air" | "steam" | "dust" | "edge" | "window";
  /** old: false = effect: none */
  show_effects?: boolean;
  /** where on a whole photo (cover) the device stands, for its waves / air: "78% 55%" (default the middle) */
  effect_position?: string;
  /** a run's progress in % (any device whose run is followed): a ring in the picture's place and the bar filling */
  progress?: string;
  /** how the progress shows: the bar only (default – the picture stays), the ring only (in the picture's place), both */
  progress_style?: "both" | "ring" | "bar";
  /** the main reading – a small tile's corner, a large one's bar: auto (by the device), progress (%), remaining (time
   *  left), state, or entity (`primary_entity`: any reading – its power, its battery); at rest a run's falls back to the state */
  primary?: "auto" | "progress" | "remaining" | "state" | "entity";
  primary_entity?: string;
  /** while it runs: a light gradient over the whole tile as well, filled as far as it got (the same % as the bar / ring);
   *  default on for a small tile (it has no bar), off for a large one */
  progress_overlay?: boolean;
  /** the gradient's colour (default white on the lit tile, the tile's colour on an unlit one) */
  overlay_color?: string;
  /** its time left: minutes, or the time it ends */
  remaining?: string;
  /** under the ring's % (e.g. Eco 50°); default: the state */
  program?: string;
  /** the round button while a cycle runs; default: pause_entity toggled, else the device's dialog */
  pause_action?: ActionConfig;
  /** on while the cycle is paused (a binary sensor, an input_boolean – the button toggles one it can); a device whose state is "paused" needs none */
  pause_entity?: string;
  /** a vacuum's battery when not an attribute of it */
  battery?: string;
  /** the bar's (and its round button's) material (core/materials); default: liquid glass (WebGL) */
  bar_glass?: Material;
  /** tints a CSS material of the bar */
  bar_color?: string;
  /** the switch's material; default: liquid glass (WebGL) */
  toggle_glass?: Material;
  toggle_color?: string;
  /** the bar's round button(s) (core/materials); default: in the bar as it is – on its own (split) the bar's material */
  button_glass?: Material;
  button_color?: string;
  /** the ring's disc; default over a whole photo the bar's material, else none */
  ring_glass?: Material;
  ring_color?: string;
  /** the ring's arc; default the dashboard's accent (with its light gradient) */
  ring_arc_color?: string;
  /** the small tile's icon disc; default: a faint round fill */
  icon_glass?: Material;
  icon_color?: string;
  /** a light's scenes in its panel: entities, or { entity, name, icon / image } */
  scenes?: (string | { entity: string; name?: string; icon?: string; image?: string })[];
  /** a large tile with a sidebar: a tap switches it (default) or opens the sidebar too – a small tile with one opens it on a tap */
  tap_opens?: "toggle" | "panel";
  /** a small lamp's / media player's tile: a drag across it sets the brightness / volume (default true) */
  drag_level?: boolean;
  /** a card of its own the round button opens in the side panel (a speaker's alarms: { type: custom:glass-alarms }) */
  panel?: BaseCardConfig;
  /** the side panel's title (default: the tile's name) */
  panel_title?: string;
  /** an icon by the sidebar's title */
  panel_icon?: string;
  /** buttons on the bar, before its round button – each an entity as a room card's (icon, colour when on, its states, badge, actions); a narrow tile shows as many as fit */
  bar_buttons?: RoomEntityConfig[];
  /** what its sidebar shows (glass-device-panel's lists) – set any and the round button opens it; a small tile on a tap */
  pills?: unknown[];
  charts?: unknown[];
  meters?: unknown[];
  switches?: unknown[];
  buttons?: unknown[];
  selects?: unknown[];
  numbers?: unknown[];
}


/** States that count as off (the tile without its colour). */
/** A lock counts as on while it is not locked (unlocked, open, jammed): what wants an eye. */
const OFF = new Set(["off", "idle", "standby", "closed", "unavailable", "unknown", "docked", "not_home", "locked", "disarmed"]);

/** Kinds that only report: no switch, a tap opens the dialog. */
const READ_ONLY = new Set(["binary_sensor", "sensor", "number", "input_number", "alarm_control_panel"]);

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
/** A number's range: min, max and step (attributes), a sane default when it gives none. */
const numRange = (st?: HassEntity) => {
  const min = Number(st?.attributes.min ?? 0);
  const max = Number(st?.attributes.max ?? 100);
  return { min, max: max > min ? max : min + 1, step: Number(st?.attributes.step ?? 1) || 1 };
};
const numFrac = (st: HassEntity) => {
  const v = Number(st.state);
  if (!Number.isFinite(v)) return undefined;
  const r = numRange(st);
  return Math.min(1, Math.max(0, (v - r.min) / (r.max - r.min)));
};
const numAt = (st: HassEntity | undefined, f: number) => {
  const r = numRange(st);
  const v = Math.round((r.min + f * (r.max - r.min)) / r.step) * r.step;
  return Math.round(Math.min(r.max, Math.max(r.min, v)) * 1000) / 1000;
};
const isNum = (id?: string) => domainOf(id) === "number" || domainOf(id) === "input_number";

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
    icon: "mdi:weather-windy",
    get: (st) => (st.attributes.percentage === undefined || st.attributes.percentage === null ? undefined : Number(st.attributes.percentage) / 100),
    set: (h, id, f) => h.callService("fan", "set_percentage", { entity_id: id, percentage: Math.round(f * 100) }),
  },
  // a number (a desk's height): its place between min and max, set in its own steps
  number: {
    icon: "mdi:arrow-expand-vertical",
    get: (st) => numFrac(st),
    set: (h, id, f) => h.callService(domainOf(id), "set_value", { entity_id: id, value: numAt(h.states[id], f) }),
  },
  input_number: {
    icon: "mdi:arrow-expand-vertical",
    get: (st) => numFrac(st),
    set: (h, id, f) => h.callService(domainOf(id), "set_value", { entity_id: id, value: numAt(h.states[id], f) }),
  },
  cover: {
    icon: "mdi:arrow-up-down",
    get: (st) => (st.attributes.current_position === undefined ? undefined : Number(st.attributes.current_position) / 100),
    set: (h, id, f) => h.callService("cover", "set_cover_position", { entity_id: id, position: Math.round(f * 100) }),
  },
};

/** where a picture shows on its card now (its transform too), whole px */
const pxRect = (el: Element | null | undefined, card: Element) => {
  const r = el?.getBoundingClientRect();
  if (!r) return "";
  const c = card.getBoundingClientRect();
  // a card scaled as it rises in: the same picture
  const k = c.width ? 100 / c.width : 1;
  return `${Math.round((r.left - c.left) * k)},${Math.round((r.top - c.top) * k)},${Math.round(r.width * k)}`;
};

/** A blind's slats: how open they stand (0 shut … 1 open), set by set_cover_tilt_position. */
const TILT: Level = {
  icon: "mdi:angle-acute",
  get: (st) => (st.attributes.current_tilt_position === undefined || st.attributes.current_tilt_position === null ? undefined : Number(st.attributes.current_tilt_position) / 100),
  set: (h, id, f) => h.callService("cover", "set_cover_tilt_position", { entity_id: id, tilt_position: Math.round(f * 100) }),
};

const domainOf = (id?: string) => (id ?? "").split(".")[0];


/**
 * On (the tile coloured, the switch on): a speaker that only plays and pauses while it plays –
 * paused it is off, or a tap that paused it would leave the switch on; a scene or a button is only
 * run (its state is when that last was); the rest by the state.
 */
const RUNS = new Set(["scene", "button", "input_button"]);
const isOn = (st?: HassEntity) => !!st && !RUNS.has(domainOf(st.entity_id)) && (playsOnly(st) ? st.state === "playing" : !OFF.has(st.state));


/** The animated angle of the light along a device's edge (a custom property that can transition / animate). */
try {
  (CSS as any).registerProperty?.({ name: "--edge-a", syntax: "<angle>", inherits: false, initialValue: "0deg" });
} catch {
  /* already registered (a second copy of the cards) */
}

/** A device's outline as a mask (a data URL): the solid part of its cut-out picture (faint halo and stray pixels
 *  left out), a ring `px` thick inside its edge – fitted as the picture is (contain) in a w × h box. */
const edgeMasks = new Map<string, string>();
function edgeMask(img: HTMLImageElement, w: number, h: number): string | undefined {
  // drawn at twice the size: a one-pixel ring is half a CSS pixel
  const dpr = 2;
  const W = Math.round(w * dpr), H = Math.round(h * dpr);
  const key = `${img.currentSrc}|${W}x${H}`;
  const known = edgeMasks.get(key);
  if (known) return known;
  if (!img.naturalWidth || !W || !H) return undefined;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const cx = cv.getContext("2d", { willReadFrequently: true });
  if (!cx) return undefined;
  const k = Math.min(W / img.naturalWidth, H / img.naturalHeight);
  const dw = img.naturalWidth * k, dh = img.naturalHeight * k;
  cx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
  let px: ImageData;
  try {
    px = cx.getImageData(0, 0, W, H);
  } catch {
    return undefined; // a picture from another site without CORS: no outline
  }
  const n = W * H;
  const solid = new Uint8Array(n);
  for (let i = 0; i < n; i++) solid[i] = px.data[i * 4 + 3] >= 128 ? 1 : 0;
  // erode / dilate by one pixel (a 3×3 neighbourhood)
  const morph = (src: Uint8Array, keep: 0 | 1) => {
    const out = new Uint8Array(n);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        let v = src[i];
        if (v !== keep) {
          out[i] = v;
          continue;
        }
        for (let dy = -1; dy <= 1 && v === keep; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const xx = x + dx, yy = y + dy;
            const o = xx < 0 || yy < 0 || xx >= W || yy >= H ? 0 : src[yy * W + xx];
            if (o !== keep) {
              v = o;
              break;
            }
          }
        out[i] = v;
      }
    return out;
  };
  // opened (a speck or a hair-thin stray line gone), then the ring: solid, but next to the outside
  const clean = morph(morph(solid, 1), 0);
  const inner = morph(clean, 1);
  const out = cx.createImageData(W, H);
  for (let i = 0; i < n; i++) if (clean[i] && !inner[i]) out.data[i * 4 + 3] = 255;
  cx.putImageData(out, 0, 0);
  const url = cv.toDataURL("image/png");
  edgeMasks.set(key, url);
  return url;
}


class GlassTile extends GlassElement<TileConfig> {
  /** on, or over a photo: its own colour and ink */
  protected override backgroundInked = ".on, .covered";
  static override parts = TILE_PARTS;
  static override properties = { ...GlassElement.properties, _drag: { state: true }, _count: { state: true }, _tilt: { state: true }, _volSet: { state: true } };
  /** a small speaker's volume just let go: its overlay flashes and fades */
  declare _volSet?: boolean;
  /** a drag across a small speaker's tile: where it started (and its volume then) – live once it runs sideways */
  private _vol?: { x: number; y: number; f0: number; w: number; live: boolean; id: number };
  private _volTo?: number;
  /** this press became a drag of the level: no tap, no hold when it ends */
  private _volDragged = false;
  /** a blind's bar sets its slats' tilt instead of how far it is down (its round button switches) */
  declare _tilt?: boolean;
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
      const img = frame.querySelector<HTMLImageElement>(".pic img");
      // the light along its edge: laid exactly over the picture (it sizes itself by the photo)
      const edge = frame.querySelector<HTMLElement>(".pic .edge");
      const mask = edge && img?.complete ? edgeMask(img, img.offsetWidth, img.offsetHeight) : undefined;
      if (edge && img && mask)
        edge.setAttribute("style", `left:${img.offsetLeft}px;top:${img.offsetTop}px;width:${img.offsetWidth}px;height:${img.offsetHeight}px;--edge-mask:url("${mask}");visibility:visible`);
      // the same picture as last time (a card updating for something else): nothing to paint
      const airbar = frame.querySelector<HTMLElement>(".bar.airbar");
      const pct = airbar ? parseFloat(airbar.style.getPropertyValue("--pct")) || 0 : -1;
      const key = `${frame.offsetWidth}x${frame.offsetHeight}|${on}|${on ? resolveColor(frame, this._color) : surfaceColor(frame)}|${this._gk.toFixed(3)}|${this.hasAttribute("dark")}|${img?.currentSrc}|${img?.complete}|${pxRect(img, frame)}|${pct}|${airbar ? pxRect(airbar, frame) : ""}`;
      if (key === this._painted) return;
      this._painted = key;
      const cols = on ? [`color-mix(in srgb, ${this._color} 86%, #fff 14%)`, this._color] : [surfaceColor(frame)];
      if (this._under.paint(frame, cols, [img], airbar ? this._airScale(airbar, pct) : undefined)) this._glass.refresh();
    });
  };
  /**
   * value_scale air: the scale under the bar's glass – green → red, at full strength as far as the
   * air is, faint after –, and the bar's words and marker in the ink of what lies under them.
   */
  private _airScale(bar: HTMLElement, pct: number) {
    const night = this.groundDark;
    const FAINT = night ? 0.4 : 0.6;
    const FULL = night ? 0.8 : 1;
    const lum = (c: number[]) => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;
    const br = bar.getBoundingClientRect();
    // the words over the reached part: dark on its light colours by day
    for (const el of bar.querySelectorAll<HTMLElement>(".val, .aqmark")) {
      const r = el.getBoundingClientRect();
      const f = br.width ? (r.left + r.width / 2 - br.left) / br.width : 0;
      el.style.color = night ? (el.classList.contains("aqmark") ? "rgba(255, 255, 255, 0.92)" : "") : f * 100 <= pct && lum(scaleAt(f)) > 0.55 ? "#1c1c1e" : "";
    }
    return (g: CanvasRenderingContext2D, box: DOMRect, k: number) => {
      const r = bar.getBoundingClientRect();
      const x = (r.left - box.left) * k;
      const y = (r.top - box.top) * k;
      const w = r.width * k;
      const h = r.height * k;
      const grad = g.createLinearGradient(x, 0, x + w, 0);
      for (let i = 0; i <= 8; i++) grad.addColorStop(i / 8, `rgb(${scaleAt(i / 8).join(",")})`);
      g.save();
      g.beginPath();
      g.roundRect(x, y, w, h, h / 2);
      g.clip();
      g.fillStyle = grad;
      g.globalAlpha = FAINT;
      g.fillRect(x, y, w, h);
      g.globalAlpha = FULL;
      g.fillRect(x, y, (w * pct) / 100, h);
      g.restore();
    };
  }
  private _color = "";
  private _painted = "";
  private _ink = false;
  /** the state shown before Home Assistant confirms a tap on the switch */
  private _opt?: { on: boolean; from: string };
  private _optTimer?: number;

  override connectedCallback() {
    super.connectedCallback();
    // coming in with a new page (core/motion): the numbers count up again
    this._offEnter = onEnter(this, (d) => this._countUp(d + 250));
    this._ro = new ResizeObserver(() => this._paintUnder());
    this._unwidth = watchWidth(this, { narrow: 190, tiny: 130 });
    this._ro.observe(this);
  }

  /** How wide the card is (core/width): narrow ≤ 190 px – a large tile's bar drops its words; tiny ≤ 130 px – its switch goes too, a small tile's state text gives way to its switch. */
  private _unwidth?: () => void;

  override disconnectedCallback() {
    this._fitRo?.disconnect();
    this._fitRo = undefined;
    super.disconnectedCallback();
    this._offEnter?.();
    this._ro?.disconnect();
    this._unwidth?.();
  }

  protected override updated(changed: PropertyValues) {
    super.updated?.(changed);
    // only the counting-up number / level changed: nothing under the glass did (its fill lies
    // above the glass) – no repaint, no style reads, every frame of the count
    if (changed.size === 1 && changed.has("_count")) return;
    // a machine whose words move with the clock (an espresso machine heating up, pulling a shot)
    clearTimeout(this._tick);
    if (this._mv()?.tick) this._tick = window.setTimeout(() => this.requestUpdate(), 1000);
    this._paintUnder();
    this._greyTo(this.shadowRoot?.querySelector(".frame.grey") ? 1 : 0);
    this._fitBars();
  }

  /**
   * A bar's value never cut: what goes with it gives way first – its icon, then its unit (23 °C: 23°) –
   * the value itself stays (a small tile, a phone's two in a row).
   */
  private _fitRo?: ResizeObserver;
  private _fitBars() {
    const root = this.shadowRoot;
    if (!root) return;
    if (!this._fitRo) {
      this._fitRo = new ResizeObserver(() => this._fitBars());
      this._fitRo.observe(this);
    }
    for (const bar of root.querySelectorAll<HTMLElement>(".bar")) {
      bar.classList.remove("fit-noicon", "fit-nounit", "fit-tight");
      const val = [...bar.querySelectorAll<HTMLElement>(".val")].find((v) => v.offsetParent && v.clientWidth > 0);
      if (!val) continue;
      const over = () => val.scrollWidth > val.clientWidth + 1;
      if (!over()) continue;
      bar.classList.add("fit-noicon");
      if (over() && val.querySelector(".tu")) bar.classList.add("fit-nounit");
      // …and still not whole: its round buttons smaller, closer – the number stays
      if (over()) bar.classList.add("fit-tight");
    }
  }

  private _tick?: number;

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
  /** A cycle paused: its pause_entity on, or the device's state "paused". */
  private _paused(st?: HassEntity): boolean {
    const p = this._config.pause_entity;
    return (!!p && this._hass?.states[p]?.state === "on") || st?.state === "paused" || !!this._mv()?.paused;
  }

  /** The cycle's round button: off – it starts; running – pause (pause_action, else pause_entity toggled, else its dialog); paused – resume. */
  private _cycleBtn(e: Event, on: boolean) {
    const c = this._config;
    const hass = this._hass;
    if (!hass) return;
    haptic("light");
    if (this.machine) return this._openPanel();
    if (!on) return this._toggle();
    if (c.pause_action) return void runAction(this, hass, { entity: c.entity, tap_action: c.pause_action }, "tap", e.currentTarget as HTMLElement);
    const p = c.pause_entity;
    if (p && ["input_boolean", "switch"].includes(domainOf(p))) return void hass.callService(domainOf(p), "toggle", { entity_id: p });
    runAction(this, hass, { entity: c.entity, tap_action: { action: "more-info" } }, "tap", e.currentTarget as HTMLElement);
  }

  /** How bright the photo shows: dimmed while greyed (off) – its text and waves follow it. */
  private _picBright(): number {
    const c = this._config;
    if (!c.image || c.image_color === "always" || (this._opt ? this._opt.on : this._isOn(this._st))) return 1;
    const b = parseFloat(getComputedStyle(this).getPropertyValue("--glass-tile-image-off"));
    return Number.isNaN(b) ? (this.hasAttribute("dark") ? 0.6 : 0.9) : b;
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
    this._glass = new LiquidController(this, ".bar.liq, .bbtn.liq, .toggle.liq, .rdisc.liq, .disc.liq", undefined, undefined, under);
  }

  static getConfigElement() {
    return cardEditor("tileSpec");
  }

  static getStubConfig(hass?: HomeAssistant) {
    const id = Object.keys(hass?.states ?? {}).find((e) => /^(light|fan|media_player|switch)\./.test(e));
    return { entity: id ?? "" };
  }

  /**
   * A machine's brain (core/machines), handed over by glass-appliance (`view: tile`): what it does, in the tile's
   * words – set before the config. The tile itself knows no machines.
   */
  machine?: Machine;

  /** what the machine says now – in the words for how the tile shows its progress */
  /** the round button as set: none (false), play / pause, an action of its own, else the device's default (undefined) */
  private get _btn(): { icon?: string; tap_action?: ActionConfig; play_pause?: boolean } | false | undefined {
    const b = this._config?.button;
    if (b === false || b === "none") return false;
    if (b === "play_pause") return { play_pause: true };
    if (b === "action" || this._config?.button_action) return { icon: this._config?.button_icon, tap_action: this._config?.button_action };
    return typeof b === "object" ? b : undefined;
  }

  private _mv(): MachineView | undefined {
    return this.machine && this._hass ? this.machine.view(this._hass, { solo: this._pStyle === "bar", said: this._stateShown }) : undefined;
  }

  /** on: a device switched on; a machine as it says (a dishwasher while a program is on its way, a coffee machine while awake) */
  /** Where the switch stands: as the tile is lit – but a vacuum on its way home is switched off already (a tap starts it again). */
  private _switched(st?: HassEntity): boolean {
    if (this._opt) return this._opt.on;
    return domainOf(this._config.entity ?? "") === "vacuum" ? st?.state === "cleaning" : this._isOn(st);
  }

  private _isOn(st?: HassEntity): boolean {
    if (this._config.active && this._hass) return evalCondition(this._config.active, this._hass, this._config.entity);
    const mv = this._mv();
    return mv ? mv.on : isOn(st);
  }

  protected watchedEntities(c: TileConfig) {
    return [
      ...(this.machine?.watch ?? []), ...conditionEntities(c.active, c.entity), c.entity ?? "", c.value ?? "", c.progress ?? "", c.remaining ?? "", c.pause_entity ?? "", c.battery ?? "", c.primary_entity ?? "", c.status ?? "", ...(c.stats ?? []).map((x) => (typeof x === "string" ? x : x.entity)),
      ...(c.bar_buttons ?? []).map((b) => (typeof b === "string" ? b : b.entity))];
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
    picTone(assetUrl(c.image)!, c.effect_position).then((t) => {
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

  /** Counting up: only the number and the level change – the glass is not drawn anew (core/liquid). */
  get glassQuiet() {
    return this._count !== undefined;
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
    const on = this._switched(st);
    const d = domainOf(id);
    // an alarm has no on / off, it may want a code: Home Assistant's dialog arms and disarms it
    if (d === "alarm_control_panel") return void runAction(this, this._hass, { entity: id, tap_action: { action: "more-info" } }, "tap");
    // shown switched at once (the switch, the colour, the glass over it) – Home Assistant's
    // answer comes a moment later and takes over; none within 4 s: back to what it says
    if (st && d !== "cover" && d !== "lock" && d !== "script" && d !== "scene" && d !== "button") {
      clearTimeout(this._optTimer);
      this._opt = { on: !on, from: st.state };
      this._optTimer = window.setTimeout(() => ((this._opt = undefined), this.requestUpdate()), 4000);
      this.requestUpdate();
    }
    if (d === "cover") this._hass?.callService("cover", on ? "close_cover" : "open_cover", { entity_id: id });
    else if (d === "lock") this._hass?.callService("lock", on ? "lock" : "unlock", { entity_id: id });
    else if (d === "script" || d === "scene" || d === "button") runAction(this, this._hass, { entity: id, tap_action: { action: "toggle" } }, "tap");
    // Home Assistant's turn_on / turn_off don't know vacuums
    else if (d === "vacuum") this._hass?.callService("vacuum", on ? "return_to_base" : "start", { entity_id: id });
    else if (playsOnly(st)) this._hass?.callService("media_player", on ? "media_pause" : "media_play", { entity_id: id });
    else this._hass?.callService("homeassistant", on ? "turn_off" : "turn_on", { entity_id: id });
  }

  private _press = pressHandlers(
    () => this._target(),
    (kind: ActionKind, el: HTMLElement) => {
      // the press was a drag across the tile (a lamp's brightness, a speaker's volume): nothing to run
      if (this._volDragged) return;
      // a tap opens a light's panel, or switches the device (both sizes) – unless the tile was given its own tap_action
      // a sensor (a fridge's door) switches nothing: its dialog
      if (kind === "tap" && !this._config.tap_action && this._config.tap_opens === "panel" && this._hasPanel()) return this._openPanel();
      if (kind === "tap" && !this._config.tap_action && READ_ONLY.has(domainOf(this._config.entity))) return runAction(this, this._hass, { entity: this._config.entity, tap_action: { action: "more-info" } }, "tap", el);
      if (kind === "tap" && !this._config.tap_action) return this._hasPanel() && this._config.tap_opens === "panel" ? this._openPanel() : this._toggle();
      runAction(this, this._hass, this._target(), kind, el);
    },
  );

  /** A panel to open: a card of the tile's own (`panel`), or a light's controls (brightness, temperature, colour, its scenes). */
  /** the sidebar's lists set on the tile: a device panel of them (unless a card of its own is set) */
  protected override validateConfig(c: TileConfig): TileConfig {
    const keys = ["pills", "charts", "meters", "switches", "buttons", "selects", "numbers", "footer"] as const;
    // a row of a template without its entity yet doesn't count
    const real = (x: unknown) => typeof x === "string" || !!(x as { entity?: string })?.entity || !!(x as { action?: unknown })?.action;
    const cards = (c as { sidebar_cards?: BaseCardConfig[] }).sidebar_cards ?? [];
    if (!keys.some((k) => ((c[k] as unknown[] | undefined) ?? []).some(real)) && !cards.length) return c;
    // a card of its own: the rows under it
    const panel: Record<string, unknown> = { type: "custom:glass-device-panel", ...(c.panel ? { card: c.panel } : {}) };
    for (const k of keys) if ((c[k] as unknown[] | undefined)?.length) panel[k] = c[k];
    if (cards.length) panel.cards = cards;
    // a small tile has no round button: a tap opens it
    const small = c.size === "small" || (c.size !== "large" && !c.image);
    return { ...c, panel: panel as BaseCardConfig, ...(small && !c.tap_opens ? { tap_opens: "panel" as const } : {}) };
  }

  private _hasPanel() {
    const c = this._config;
    return !!c.panel || domainOf(c.entity) === "light";
  }

  private _panel?: { sheet: SheetHandle; card: HTMLElement & { hass?: HomeAssistant } };

  /** open-sidebar / the URL's #panel_id: its panel. */
  override showSidebar() {
    if (this._hasPanel()) this._openPanel();
  }

  /** Opens the panel from the right: the light's whole settings (core/light-panel), kept in step with the states. */
  private _openPanel() {
    const c = this._config;
    const hass = this._hass;
    if (!c.entity || !hass) return;
    haptic("light");
    const st = this._st;
    const name = c.name ?? st?.attributes.friendly_name ?? c.entity;
    // laid out and dressed as a panel (panel_order, panel_gap…, panel_tile_glass, panel_control_glass – core/card-sidebar)
    const lay = sidebarLayout(c as unknown as Record<string, unknown>, "panel_");
    const own = !!Object.keys(lay).length;
    // the tile's own card (a speaker's alarms, say), or a light's controls
    let card = (
      c.panel
        ? createCard(own ? withLayout(c.panel, lay) : c.panel, hass)
        : Object.assign(document.createElement("glass-light-panel"), { hass, entity: c.entity, scenes: c.scenes ?? [] })
    ) as HTMLElement & { hass?: HomeAssistant };
    // a light's controls in a panel of one column: they on top, as a card's own part
    if (own && !c.panel) {
      const dp = document.createElement("glass-device-panel") as HTMLElement & { hass?: HomeAssistant; topEl?: HTMLElement; setConfig(x: BaseCardConfig): void };
      dp.setConfig({ type: "custom:glass-device-panel", ...lay } as BaseCardConfig);
      dp.topEl = card;
      dp.hass = hass;
      card = dp;
    }
    // a card of ours in it: no glass of its own – the panel is its glass – and the panel's ink
    // (dark by day, white by night), unless it has its own glass
    if (card.localName.startsWith("glass-")) card.setAttribute("in-sidebar", "");
    if ((c.panel || own) && card.localName.startsWith("glass-") && !c.panel?.glass) {
      card.setAttribute("glass-inherited", "");
      card.setAttribute("glass", "none");
      card.style.setProperty("--g-text", "inherit");
      card.style.setProperty("--g-text-2", "inherit");
    }
    const sheet = openSheet({
      title: c.panel_title ?? name,
      icon: c.panel_icon,
      side: true,
      ...sidebarWindow(c as unknown as Record<string, unknown>, "panel_"),
      host: this,
      dark: this.nightNow(),
      accent: this._color || undefined,
      render: () => html`${card}`,
      onClose: () => ((this._panel = undefined), this.sidebarClosed()),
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
    const lv = this._lv();
    if (!lv || !this._hass) return;
    const r = bar.getBoundingClientRect();
    let f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    // near a saved place (presets): it holds there, with a tick
    const near = this._presetFs().find((p) => Math.abs(p.f - f) < 0.03);
    if (near) {
      if (this._drag !== near.f && e.type === "pointermove") haptic("selection");
      f = near.f;
    }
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

  /** A small speaker (a lamp): a drag across the tile sets its volume (brightness) (the way it runs, from where it is) – its
   *  overlay as far as the volume goes, the corner says it in %; let go, it's sent and the overlay fades. */
  private _volOk() {
    const c = this._config;
    const st = this._st;
    if (this._large() || c.drag_level === false || !st || st.state === "unavailable") return false;
    // a lamp: off too (a drag from 0 switches it on); a speaker: paused too – anything that reports its volume
    const d = domainOf(c.entity);
    if (d === "light") return true;
    // a blind that goes part way (it reports and takes a position); a gate or a garage door only opens and shuts
    if (d === "cover") return st.attributes.current_position !== undefined && ((Number(st.attributes.supported_features) || 0) & 4) !== 0;
    return d === "media_player" && st.state !== "off" && LEVEL.media_player.get(st) !== undefined;
  }

  private _volDown = (e: PointerEvent) => {
    this._volDragged = false;
    if (e.button !== 0 || !this._volOk()) return;
    // not from its switch
    if (e.composedPath().some((n) => (n as Element).classList?.contains("toggle"))) return;
    const w = (e.currentTarget as HTMLElement).getBoundingClientRect().width;
    this._vol = { x: e.clientX, y: e.clientY, f0: LEVEL[domainOf(this._config.entity)].get(this._st!) ?? 0, w, live: false, id: e.pointerId };
  };

  private _volMove = (e: PointerEvent) => {
    const v = this._vol;
    if (!v || e.pointerId !== v.id) return;
    const dx = e.clientX - v.x;
    const dy = e.clientY - v.y;
    if (!v.live) {
      // up / down: the page scrolls, not the volume
      if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) return void (this._vol = undefined);
      if (Math.abs(dx) < 8) return;
      v.live = true;
      v.x = e.clientX;
      // a drag, not a tap: the press's hold timer stops, its tap won't fire
      this._volDragged = true;
      this._press.cancel(e);
      try {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      } catch {
        /* a pointer already gone */
      }
      clearTimeout(this._volTo);
      this._volSet = false;
      haptic("selection");
    }
    const f = Math.min(1, Math.max(0, v.f0 + (e.clientX - v.x) / Math.max(120, v.w)));
    if ((f === 0 || f === 1) && this._drag !== f) haptic("selection");
    this._drag = f;
  };

  private _volUp = (e: PointerEvent) => {
    const v = this._vol;
    if (!v || e.pointerId !== v.id) return;
    this._vol = undefined;
    if (!v.live || this._drag === undefined) return;
    if (e.type === "pointerup" && this._hass) LEVEL[domainOf(this._config.entity)].set(this._hass, this._config.entity!, this._drag);
    haptic("light");
    // set: the overlay flashes, then fades away; the corner back to the state
    this._volSet = true;
    clearTimeout(this._volTo);
    this._volTo = window.setTimeout(() => ((this._drag = undefined), (this._volSet = false)), 900);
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
    return leftOf(this._config.remaining ? this._hass?.states[this._config.remaining] : undefined);
  }

  /** A machine's bar: what it says (the time left, when it is hot, the drink it makes), filling while it runs. */
  private _machineFoot(mv: MachineView, wrap: (inner: unknown, btn: unknown, fill?: number) => unknown, split: boolean) {
    const btn = this._jobBtn(this._job(this._hasPanel() ? "sidebar" : "none"), split, this._st);
    const own = this._primary(this._st, mv.on);
    return wrap(
      own
        ? html`${own.entity ? html`<ha-state-icon class="bicon" .hass=${this._hass} .stateObj=${own.entity}></ha-state-icon>` : html`<ha-icon class="bicon" icon=${own.icon ?? mv.bar.icon}></ha-icon>`}<span class="val">${own.text}</span>`
        : html`<ha-icon class="bicon" icon=${mv.bar.icon}></ha-icon><span class="val">${mv.bar.text}</span>`,
      btn,
      mv.running && this._pStyle !== "ring" ? (mv.pct / 100) * (this._count ?? 1) : undefined,
    );
  }

  /**
   * The bar's own buttons (bar_buttons): each an entity as a room card's – lit in its colour while on, its icon
   * by state, its badge, its actions. In one row that hides what doesn't fit: a narrow tile keeps the first ones.
   */
  private _barBtns() {
    const list = (this._config.bar_buttons ?? []).map((b) => (typeof b === "string" ? { entity: b } : b)).filter((b) => b?.entity);
    const hass = this._hass;
    if (!list.length || !hass) return nothing;
    return html`<span class="ebtns">${list.map((cfg) => {
      if (!evalCondition(cfg.visible, hass, cfg.entity)) return nothing;
      const st = hass.states[cfg.entity];
      const active = isActive(cfg, st, hass);
      const base: RoomEntityConfig = {
        ...cfg,
        color: cfg.color ?? (active ? (cfg.active_color ?? DEFAULT_COLOR[domainOf(cfg.entity)] ?? "var(--glass-accent, #7c8cf0)") : undefined),
        icon: (active && cfg.icon_active) || (st && cfg.state_icons?.[st.state]) || cfg.icon,
        animation: cfg.animation ?? autoAnimation(st),
      };
      const e = applyRules(base, cfg.rules, hass, cfg.entity);
      const anim = animationOf(e.animation);
      const fill = tint(e.color);
      const target = withDefaults(e);
      const h = pressHandlers(
        () => target,
        (kind: ActionKind, el: HTMLElement) => runAction(this, hass, target, kind, el),
      );
      const name = e.name ?? st?.attributes.friendly_name ?? e.entity;
      return html`<span
        class="bbtn ebtn ${fill ? "lit" : ""} ${anim.cls} ${st ? "" : "missing"}"
        role="button"
        tabindex="0"
        title=${name}
        aria-label=${name}
        aria-pressed=${active ? "true" : "false"}
        style="${fill ? `--bg:${fill};` : ""}${anim.glow ? `--glow:${cssColor(anim.glow)};` : `--glow:${cssColor(e.color) ?? "#fff"};`}"
        @pointerdown=${(ev: PointerEvent) => (ev.stopPropagation(), h.down(ev))}
        @pointermove=${h.move}
        @pointerup=${(ev: PointerEvent) => (ev.stopPropagation(), h.up(ev))}
        @pointercancel=${h.cancel}
        @keydown=${h.key}
        @contextmenu=${h.context}
        @click=${(ev: Event) => ev.stopPropagation()}
        >${e.icon
          ? html`<ha-icon .icon=${e.icon}></ha-icon>`
          : st
            ? html`<ha-state-icon .hass=${hass} .stateObj=${st}></ha-state-icon>`
            : html`<ha-icon icon="mdi:help-circle-outline"></ha-icon>`}${e.badge
          ? html`<span class="ebadge" style="--badge:${cssColor(e.badge_color ?? "red")}">${e.badge.startsWith("mdi:") ? html`<ha-icon .icon=${e.badge}></ha-icon>` : e.badge}</span>`
          : nothing}</span
      >`;
    })}</span>`;
  }

  /** The round button's job: as set (button), else `def` – what this bar does by itself. */
  private _job(def: RoundJob): RoundJob {
    const c = this._config;
    const b = c.button;
    if (b === false || b === "none") return "none";
    if (typeof b === "object" && b) return b.play_pause ? "play_pause" : "action";
    if (b === "action" || c.button_action) return "action";
    if (typeof b === "string" && b !== "auto") return b as RoundJob;
    return def;
  }

  /** The round button for a job any bar can do: the sidebar, power, play / pause, the device's dialog, an action. */
  private _jobBtn(job: RoundJob, split: boolean, st?: HassEntity): unknown {
    const c = this._config;
    const hass = this._hass!;
    const on = isOn(st);
    const own = this._btn || undefined;
    switch (job) {
      case "none":
        return nothing;
      case "sidebar":
        if (this._hasPanel()) return this._roundBtn("mdi:tune-variant", tr("Settings"), () => this._openPanel(), split, true);
        return this._jobBtn("dialog", split, st);
      case "power":
        // an alarm isn't switched: its dialog
        if (domainOf(c.entity) === "alarm_control_panel") return this._jobBtn("dialog", split, st);
        return this._roundBtn(playsOnly(st) ? (on ? "mdi:pause" : "mdi:play") : "mdi:power", playsOnly(st) ? (on ? tr("Pause") : tr("Play")) : tr("Power"), () => this._toggle(), split);
      case "play_pause": {
        if (domainOf(c.entity) !== "media_player") return this._jobBtn("power", split, st);
        const playing = st?.state === "playing";
        return this._roundBtn(own?.icon ?? (playing ? "mdi:pause" : "mdi:play"), playing ? tr("Pause") : tr("Play"), () => (haptic("light"), hass.callService("media_player", "media_play_pause", { entity_id: c.entity })), split);
      }
      case "action": {
        const target = { entity: c.entity, tap_action: own?.tap_action ?? c.button_action ?? { action: "more-info" } };
        return this._roundBtn(own?.icon ?? c.button_icon ?? "mdi:gesture-tap", tr("More"), (e) => runAction(this, hass, target, "tap", e.currentTarget as HTMLElement), split);
      }
      default:
        // the dialog – and a job that isn't this bar's (a cycle's pause on a lamp)
        return this._roundBtn("mdi:dots-horizontal", tr("More"), (e) => runAction(this, hass, { entity: c.entity, tap_action: { action: "more-info" } }, "tap", e.currentTarget as HTMLElement), split);
    }
  }

  /** The round button at the bar's end (or on its own, split). */
  private _roundBtn(icon: string, label: string, act: (e: Event) => void, solo: boolean, live = false) {
    const c = this._config;
    // on its own (split): its material, else the bar's; in the bar: only a material picked for it
    const m = solo ? withActive(partMat(c.button_glass ?? c.bar_glass, c.button_glass ? c.button_color : c.bar_color), c, "button") : c.button_glass ? withActive(partMat(c.button_glass, c.button_color), c, "button") : undefined;
    // live: it works in Dashboard Studio's preview too (where a click picks the card) – a light's panel to try
    return html`<button
      class="bbtn ${solo ? "solo" : ""} ${m?.cls ?? ""}"
      ?data-studio-live=${live}
      style=${m?.style ?? ""}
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
    const m = withActive(partMat(c.bar_glass, c.bar_color), c, "bar");
    // fill: how far it got (0–1) – a cycle's progress filling the bar as a level does
    const wrap = (inner: unknown, btn: unknown, fill?: number) => {
      const st2 = (fill === undefined ? "" : `--f:${fill};`) + m.style;
      const fi = fill === undefined ? nothing : html`<i class="fill"></i>`;
      return split
        ? html`<div class="foot">
            <div class="bar ${m.cls}" style=${st2} @pointerdown=${(e: Event) => e.stopPropagation()} @pointerup=${(e: Event) => e.stopPropagation()} @click=${(e: Event) => e.stopPropagation()}>${fi}${inner}${this._barBtns()}</div>
            ${btn}
          </div>`
        : html`<div class="bar ${m.cls}" style=${st2} @pointerdown=${(e: Event) => e.stopPropagation()} @pointerup=${(e: Event) => e.stopPropagation()} @click=${(e: Event) => e.stopPropagation()}>
            ${fi}${inner}${this._barBtns()}${btn}
          </div>`;
    };
    if (st && (d === "climate" || d === "water_heater") && !c.value) {
      const t = st.attributes.temperature ?? st.attributes.target_temperature;
      const unit = hass.config?.unit_system?.temperature ?? "°C";
      return html`<div class="bar ${m.cls} temp" style=${m.style} @pointerdown=${(e: Event) => e.stopPropagation()} @pointerup=${(e: Event) => e.stopPropagation()} @click=${(e: Event) => e.stopPropagation()}>
        ${this._roundBtn("mdi:minus", tr("Colder"), (e) => this._nudge(st, -1, e), false)}
        <span class="val mid"><ha-icon class="bicon" .icon=${d === "water_heater" ? "mdi:thermometer-water" : "mdi:thermometer"}></ha-icon>${t === undefined || t === null ? "–" : html`<span class="tnum">${Number(t)}<span class="tu">&nbsp;${unit}</span><span class="tdeg">°</span></span>`}</span>
        ${this._roundBtn("mdi:plus", tr("Warmer"), (e) => this._nudge(st, 1, e), false)}
      </div>`;
    }
    const mv = this._mv();
    if (mv) return this._machineFoot(mv, wrap, split);
    if (c.progress) {
      const left = this._left();
      const paused = on && this._paused(st);
      const running = on && !paused;
      const job = this._job("run");
      const btn = job === "run" ? this._roundBtn(running ? "mdi:pause" : "mdi:play", running ? tr("Pause") : paused ? tr("Resume") : tr("Turn on"), (e) => this._cycleBtn(e, on), split) : this._jobBtn(job, split, st);
      const pct = on ? Math.max(0, Math.min(100, Number(hass.states[c.progress]?.state) || 0)) : 0;
      // the bar alone: how far it got too (the % first); the ring shown: its % is there, not twice
      const now = paused ? tr("Paused") : running && left ? tr("{0} left").replace("{0}", left) : running ? ((st ? hass.formatEntityState?.(st) : "") ?? "") : tr("Ready");
      const text = on && this._pStyle === "bar" ? `${Math.round(pct)} % · ${now}` : now;
      const own = this._primary(st, on);
      return wrap(
        own
          ? html`${own.entity ? html`<ha-state-icon class="bicon" .hass=${hass} .stateObj=${own.entity}></ha-state-icon>` : html`<ha-icon class="bicon" icon=${own.icon ?? "mdi:timer-outline"}></ha-icon>`}<span class="val">${own.text}</span>`
          : html`<ha-icon class="bicon" icon=${paused ? "mdi:pause-circle-outline" : "mdi:timer-outline"}></ha-icon><span class="val">${text}</span>`,
        btn,
        this._pStyle === "ring" ? undefined : (pct / 100) * (this._count ?? 1),
      );
    }
    if (st && d === "vacuum" && !c.value) {
      const bs = c.battery ? hass.states[c.battery] : undefined;
      const lvl = bs ? Number(bs.state) : Number(st.attributes.battery_level);
      const cleaning = st.state === "cleaning";
      const job = this._job("clean");
      const btn =
        job === "clean"
          ? this._roundBtn(cleaning ? "mdi:home-import-outline" : "mdi:play", cleaning ? tr("Back to its dock") : tr("Start cleaning"), () => hass.callService("vacuum", cleaning ? "return_to_base" : "start", { entity_id: c.entity }), split)
          : this._jobBtn(job, split, st);
      return wrap(
        html`<ha-icon class="bicon" .icon=${Number.isFinite(lvl) ? `mdi:battery${lvl >= 95 ? "" : `-${Math.max(10, Math.round(lvl / 10) * 10)}`}` : "mdi:battery-unknown"}></ha-icon>
          <span class="val">${Number.isFinite(lvl) ? `${Math.round(lvl)} %` : ""}</span>${
            // its state under the name already (show_state): not twice
            c.show_state ? nothing : html`<span class="vstate">${hass.formatEntityState?.(st) ?? st.state}</span>`
          }`,
        btn,
      );
    }
    return this._bar(st, on);
  }

  /** What the bar sets: the level by the domain – a blind's slats while its tilt is picked. */
  private _lv(): Level | undefined {
    const d = domainOf(this._config.entity);
    return d === "cover" && this._tilt ? TILT : LEVEL[d];
  }

  /** A blind whose slats tilt (it reports their tilt). */
  private _tilts(st?: HassEntity) {
    return domainOf(this._config.entity) === "cover" && st?.attributes.current_tilt_position !== undefined;
  }

  /** The saved places (presets) as places on the bar (0–1): a number's in its units, else %. */
  private _presetFs(): { name: string; icon?: string; f: number }[] {
    const c = this._config;
    if (!c.presets?.length || !this._lv() || this._tilt) return [];
    const st = this._st;
    return c.presets
      .filter((p) => p && Number.isFinite(Number(p.value)))
      .map((p) => {
        const v = Number(p.value);
        const f = isNum(c.entity) ? (v - numRange(st).min) / (numRange(st).max - numRange(st).min) : v / 100;
        return { name: p.name, icon: p.icon, f: Math.min(1, Math.max(0, f)) };
      });
  }

  /** A saved place picked: the bar goes there at once, the device follows. */
  private _goPreset(e: Event, f: number) {
    e.stopPropagation();
    const lv = this._lv();
    if (!lv || !this._hass || !this._config.entity) return;
    haptic("light");
    lv.set(this._hass, this._config.entity, f);
    this._drag = f;
    window.setTimeout(() => {
      if (this._drag === f) this._drag = undefined;
    }, 1500);
  }

  private _bar(st: HassEntity | undefined, on: boolean) {
    const c = this._config;
    const hass = this._hass!;
    const split = c.bar_style === "split";
    const lv = this._lv();
    const blind = domainOf(c.entity) === "cover";
    const valSt = c.value ? hass.states[c.value] : undefined;
    const level = st && lv && !valSt ? lv.get(st) : undefined;
    const f = this._drag ?? (level === undefined ? undefined : level * (this._count ?? 1));
    // what it says: the value entity, the level in %, or the state
    let text: string;
    if (valSt) {
      const n = Number(valSt.state);
      const unit = valSt.attributes.unit_of_measurement ?? "";
      text = Number.isFinite(n) ? `${Math.round(n * (this._count ?? 1) * 10) / 10}${unit ? ` ${unit}` : ""}` : (hass.formatEntityState?.(valSt) ?? valSt.state);
    } else if (f !== undefined && isNum(c.entity)) {
      const unit = st?.attributes.unit_of_measurement ?? "";
      text = `${numAt(st, f).toLocaleString(locale())}${unit ? ` ${unit}` : ""}`;
    } else if (f !== undefined)
      text = blind ? (this._tilt ? tr("Slats {0} %") : tr("{0} % open")).replace("{0}", String(Math.round(f * 100))) : `${Math.round(f * 100)} %`;
    else text = st ? (hass.formatEntityState?.(st) ?? st.state) : "";
    const icon = valSt ? (valSt.attributes.icon ?? "mdi:information-outline") : (lv?.icon ?? "mdi:information-outline");
    const sliding = f !== undefined && !valSt && !!lv;
    // the round button: as set, else what fits the device (autoRound – Glass Studio shows the same)
    const job = this._job(autoRound(c, st, { panel: this._hasPanel() }));
    // a plain on / off (a switch: no level, no value): the bar shows the device's own icon, not an "info" one
    const plain = !valSt && !lv && !blind && job === "power" && domainOf(c.entity) !== "media_player" && domainOf(c.entity) !== "fan";
    const round =
      job === "slats" && this._tilts(st)
        ? this._roundBtn(this._tilt ? "mdi:arrow-up-down" : "mdi:angle-acute", this._tilt ? tr("Position") : tr("Slats"), () => (haptic("selection"), (this._tilt = !this._tilt)), split)
        : (job === "open_close" || job === "slats") && blind
          ? this._roundBtn(on ? "mdi:chevron-down" : "mdi:chevron-up", on ? tr("Close") : tr("Open"), () => this._toggle(), split)
          : this._jobBtn(job, split, st);
    // status: the health's word on the bar (where it has no level or value of its own), its dot in
    // the round button's place
    const health = c.status ? this._status() : undefined;
    const m = withActive(partMat(c.bar_glass, c.bar_color), c, "bar");
    // value_scale air: the value's air on its scale under the glass (painted in _paintUnder)
    const air = c.value_scale === "air" && valSt ? airLevel(valSt) : undefined;
    // saved places: a mark on the bar each, a capsule above it; the one it stands at named in the bar
    const presets = sliding ? this._presetFs() : [];
    const at = f === undefined ? undefined : presets.find((p) => Math.abs(p.f - f) < 0.015);
    if (at) text = `${at.name} · ${text}`;
    const bar = html`<div
      class="bar ${m.cls} ${sliding ? "slide" : ""} ${health ? "st" : ""} ${this._drag !== undefined ? "dragging" : ""} ${air ? "airbar" : ""}"
      style=${(f !== undefined && !valSt ? `--f:${f};` : "") + (air ? `--pct:${Math.round(air.frac * 1000) / 10};` : "") + m.style}
      @pointerdown=${sliding ? this._slide : (e: Event) => e.stopPropagation()}
      @pointermove=${sliding ? this._slide : nothing}
      @pointerup=${sliding ? this._slide : (e: Event) => e.stopPropagation()}
      @pointercancel=${sliding ? this._slide : nothing}
      @click=${(e: Event) => e.stopPropagation()}
    >
      ${sliding ? html`<i class="fill"></i>` : nothing}
      ${air ? html`<i class="aqmark"></i>` : nothing}
      ${presets.map((p) => html`<i class="pmark" style="--p:${p.f}"></i>`)}
      ${plain
        ? c.icon
          ? html`<ha-icon class="bicon" .icon=${c.icon}></ha-icon>`
          : st
            ? html`<ha-state-icon class="bicon" .hass=${hass} .stateObj=${st}></ha-state-icon>`
            : nothing
        : air
          ? nothing
          : html`<ha-icon class="bicon" .icon=${icon}></ha-icon>`}
      <span class="val">${text}</span>
      ${this._barBtns()}${split ? nothing : health ? this._statusDot(health) : round}
    </div>`;
    const chips = presets.length
      ? html`<div class="presets">
          ${presets.map(
            (p) => html`<button class="preset ${m.cls} ${at === p ? "at" : ""}" style=${m.style} @pointerdown=${(e: Event) => e.stopPropagation()} @pointerup=${(e: Event) => e.stopPropagation()} @click=${(e: Event) => this._goPreset(e, p.f)}>
              ${p.icon ? html`<ha-icon .icon=${p.icon}></ha-icon>` : nothing}${p.name}
            </button>`,
          )}
        </div>`
      : nothing;
    return html`${chips}${split ? html`<div class="foot">${bar}${health ? this._statusDot(health) : round}</div>` : bar}`;
  }

  /**
   * A blind's picture: a window with the blind as far down as it is (the sky above it), its slats
   * shut or open by their tilt – and as dragged, while the bar is dragged.
   */
  private _window(st: HassEntity | undefined) {
    const a = st?.attributes ?? {};
    const pos0 = a.current_position === undefined || a.current_position === null ? (st?.state === "closed" ? 0 : 1) : Number(a.current_position) / 100;
    const tilt0 = a.current_tilt_position === undefined || a.current_tilt_position === null ? 0 : Number(a.current_tilt_position) / 100;
    const dragging = this._drag !== undefined;
    const pos = dragging && !this._tilt ? this._drag! : pos0;
    const tilt = dragging && this._tilt ? this._drag! : tilt0;
    return html`<div class="pic window ${dragging ? "dragging" : ""}" aria-hidden="true">
      <div class="win" style="--down:${1 - pos};--tilt:${tilt}">
        <i class="sky"></i>
        <div class="blind">${Array.from({ length: 16 }, () => html`<i></i>`)}</div>
        <i class="sill"></i>
      </div>
    </div>`;
  }

  /** The picture's place: a cycle's ring, the device's cut-out picture or its icon – with its waves. */
  private _pic(st: HassEntity | undefined, on: boolean, icon: unknown) {
    const c = this._config;
    const d = domainOf(c.entity);
    // the effect: picked, or by the device (auto) – a speaker's waves while it plays, a fan's air while on
    const eff =
      c.effect && c.effect !== "auto" ? c.effect : c.show_effects === false ? "none" : d === "media_player" ? "waves" : d === "fan" ? "air" : d === "vacuum" ? "dust" : "none";
    const waves = on && eff === "waves" && (d !== "media_player" || st?.state === "playing");
    const air = on && eff === "air";
    // steam curling up round it while it runs
    const mv = this._mv();
    const steam = (mv ? mv.steam : on) && eff === "steam";
    // short streaks along the floor, sweeping out from under it – a vacuum only while it cleans
    const dust = eff === "dust" && (d === "vacuum" ? st?.state === "cleaning" : on);
    // a light running round the device's outline: its picture's own edge (its alpha), lit in one place at a time
    const edge = on && eff === "edge" && !!c.image && !this._cover;
    if ((c.progress || mv) && this._pStyle !== "bar" && (mv ? mv.running : true)) {
      const ps = this._hass?.states[c.progress ?? ""];
      const pct = mv ? mv.pct : on ? Math.max(0, Math.min(100, Number(ps?.state) || 0)) : 0;
      const R = 38;
      const L = 2 * Math.PI * R;
      // the state under the name already: the ring says only the % (and the program), not the state twice
      const said = this._stateShown;
      const ring = html`<svg viewBox="0 0 92 92" aria-hidden="true">
          <defs>
            <!-- the accent as the side dock's open button has it: lighter at the top (the arc is turned a quarter: its x runs up) -->
            <linearGradient id="racc" x1="1" y1="0" x2="0" y2="0"><stop class="s1" offset="0"></stop><stop class="s2" offset="1"></stop></linearGradient>
          </defs>
          <circle cx="46" cy="46" r=${R} class="rtrack"></circle>
          <circle cx="46" cy="46" r=${R} class="rarc" style="stroke-dasharray:${L};stroke-dashoffset:${L * (1 - (pct * (this._count ?? 1)) / 100)}" transform="rotate(-90 46 46)"></circle>
        </svg>
        <span class="rin"><b>${mv?.ring.big ?? `${Math.round(pct * (this._count ?? 1))}%`}</b><small>${mv ? mv.ring.small : !on ? tr("Off") : this._paused(st) ? tr("Paused") : (c.program ?? (said || !st ? "" : this._hass?.formatEntityState?.(st)))}</small></span>`;
      // over a whole photo: the ring on a disc of liquid glass (as the bar and the switch over it) – legible
      const m = withActive(partMat(c.ring_glass ?? c.bar_glass, c.ring_glass ? c.ring_color : c.bar_color), c, "ring");
      // its own ink by the photo round it: a light spot – a whiter disc, dark text; a dark one – a darker disc, white text
      const rInk = this._cover ? ((this._tone?.at ?? 0.7) * this._picBright() > 0.5 ? "ink-d" : "ink-l") : "";
      // its arc's own colour (else the dashboard's accent)
      const arc = c.ring_arc_color ? cssColor(c.ring_arc_color) : undefined;
      // a disc: over a whole photo always, elsewhere when a material is picked for it
      const disc = this._cover || !!c.ring_glass;
      return html`<div class="pic ring ${arc ? "arc" : ""}" style=${arc ? `--ring-arc:${arc}` : ""}>
        ${disc ? html`<div class="rdisc ${rInk} ${m.cls}" style=${m.style}>${ring}</div>` : ring}
      </div>`;
    }
    // round the device: the middle of the cut-out picture, or where it stands on a whole photo
    const at = this._cover && c.effect_position ? c.effect_position.trim().split(/\s+/) : undefined;
    const pos = at ? `--fx-x:${at[0]};--fx-y:${at[1] ?? "50%"}` : "";
    const fxDark = this._cover ? (this._tone?.at ?? 0) * this._picBright() > 0.62 : !on || this._ink;
    const cut = !!c.image && !this._cover;
    // a blind drawn in its window: asked for (effect: window) – else its icon, as a lamp's
    if (d === "cover" && !c.image && c.effect === "window") return this._window(st);
    if (c.stats?.length && !c.image) return this._stats();
    const sc = cut && Number(c.image_scale) > 0 ? `--img-scale:${Number(c.image_scale)};` : "";
    // each tile its own moment for the light (not two computers flashing together)
    const ed = edge ? `--edge-delay:${-([...(c.entity ?? "")].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7) % 80) / 10}s;` : "";
    return html`<div class="pic ${fxDark ? "fx-dark" : ""} ${cut ? "cut" : ""} ${edge ? "lit" : ""}" style=${sc + ed + pos}>
      ${waves ? html`<span class="waves" aria-hidden="true"><i></i><i></i><i></i></span>` : nothing}
      ${air ? html`<span class="air" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>` : nothing}
      ${steam
        ? html`<svg class="steam" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="steamfade" x1="0" y1="1" x2="0" y2="0">
                <stop offset="0" stop-opacity="0"></stop>
                <stop offset="0.45" stop-opacity="1"></stop>
                <stop offset="1" stop-opacity="0"></stop>
              </linearGradient>
            </defs>
            <path d="M13 72 C 9 64, 16 58, 12 50 S 9 40, 12 34"></path>
            <path d="M6 58 C 2 52, 9 46, 5 38 S 3 30, 6 24"></path>
            <path d="M87 66 C 91 58, 84 52, 88 44 S 91 36, 88 30"></path>
            <path d="M94 76 C 97 70, 91 66, 94 60 S 96 54, 94 50"></path>
          </svg>`
        : nothing}
      ${dust ? html`<span class="dust" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>` : nothing}
      ${edge ? html`<span class="edge" aria-hidden="true"><i></i></span>` : nothing}
      ${cut ? html`<img src=${assetUrl(c.image)} alt="" draggable="false" @load=${this._paintUnder} />` : this._cover ? nothing : html`<span class="bigicon">${icon}</span>`}
    </div>`;
  }

  /** the state written under the name (not a label, not a health word in its place) */
  private get _stateShown(): boolean {
    const c = this._config;
    return !c.label && !c.status && !!c.show_state;
  }

  /** how a run's progress shows: the bar (default), the ring, both */
  private get _pStyle(): "both" | "ring" | "bar" {
    return this._config.progress_style ?? "bar";
  }

  /** A run followed (progress): whether it runs now and how far it got (0–100). */
  private _prog(st: HassEntity | undefined, on: boolean): { running: boolean; pct: number } {
    const c = this._config;
    const mv = this._mv();
    if (mv) return { running: mv.running, pct: mv.pct };
    if (!c.progress) return { running: false, pct: 0 };
    const pct = on ? Math.max(0, Math.min(100, Number(this._hass?.states[c.progress]?.state) || 0)) : 0;
    return { running: on, pct };
  }

  /** The main reading picked (`primary`): its words and icon – undefined for auto (the device's own). */
  private _primary(st: HassEntity | undefined, on: boolean): { text: string; icon?: string; entity?: HassEntity } | undefined {
    const c = this._config;
    const k = c.primary;
    if (!k || k === "auto") return undefined;
    const hass = this._hass!;
    if (k === "entity") {
      const e = c.primary_entity ? hass.states[c.primary_entity] : undefined;
      return { text: e ? (hass.formatEntityState?.(e) ?? e.state) : "–", entity: e };
    }
    const mv = this._mv();
    const p = this._prog(st, on);
    const paused = p.running && this._paused(st);
    const state = mv ? mv.state : st ? (paused ? tr("Paused") : (hass.formatEntityState?.(st) ?? st.state)) : "";
    const stateIcon = paused ? "mdi:pause-circle-outline" : (mv?.bar.icon ?? "mdi:information-outline");
    if (k === "progress" && p.running && !mv?.noPct) return { text: `${Math.round(p.pct)} %`, icon: "mdi:progress-check" };
    if (k === "remaining" && p.running) {
      const left = mv?.left || this._left();
      if (left) return { text: tr("{0} left").replace("{0}", left), icon: "mdi:timer-outline" };
    }
    return { text: state, icon: stateIcon };
  }

  /** progress_overlay: the gradient over the tile, as far as its run got – none while it doesn't run or nothing says how far */
  private _pfill(st: HassEntity | undefined, on: boolean) {
    const p = this._prog(st, on);
    if (!p.running || this._mv()?.noPct) return nothing;
    const c = this._config;
    const color = c.overlay_color && c.overlay_color !== "none" ? `--pf-c:${cssColor(c.overlay_color)}` : "";
    return html`<i class="pfill ${this._paused(st) ? "paused" : ""}" style="--pf:${Math.max(0, Math.min(100, p.pct))};${color}"></i>`;
  }

  /** The small tile's icon on its disc: a material picked (icon_glass), else a faint round fill. */
  private _disc(icon: unknown) {
    const c = this._config;
    const m = c.icon_glass || (c.icon_color && c.icon_color !== "none") ? withActive(partMat(c.icon_glass ?? "frosted", c.icon_color), c, "icon") : undefined;
    return html`<span class="disc ${m?.cls ?? ""}" style=${m?.style ?? ""}>${icon}</span>`;
  }


  /** The state under the name: a cycle running or not (its switch says only on / off), else as Home Assistant words it. */
  private _stateText(st: HassEntity, on: boolean, off: boolean) {
    if (off) return tr("Unavailable");
    const mv = this._mv();
    if (mv) return mv.state;
    if (this._config.progress) return !on ? tr("Off") : this._paused(this._st) ? tr("Paused") : tr("Running");
    return this._hass?.formatEntityState?.(st) ?? st.state;
  }

  /** A device's health under its name (`status`): a dot in its colour and the word. */
  private _status(): { h: ReturnType<typeof GlassTile.health>; word: string } {
    const st = this._hass?.states[this._config.status!];
    const h = GlassTile.health(st);
    const word = h === "ok" ? tr("Running") : h === "problem" ? tr("Problem") : h === "warning" ? tr("Warning") : h === "offline" ? tr("Off") : (this._hass?.formatEntityState?.(st!) ?? st!.state);
    return { h, word };
  }

  /** The status in the round button's place: a glass disc with the health's dot. */
  private _statusDot(h: { h: string; word: string }) {
    const icon = h.h === "problem" || h.h === "warning" ? "mdi:alert-outline" : (this._config.status_icon ?? "mdi:server");
    // with a panel of its own the disc is its button too: the device's details
    if (this._hasPanel() && !(this._btn && this._btn.tap_action))
      return html`<button
        class="sbadge status ${h.h}"
        aria-label=${`${h.word} · ${tr("Settings")}`}
        title=${h.word}
        @pointerdown=${(e: Event) => e.stopPropagation()}
        @pointerup=${(e: Event) => e.stopPropagation()}
        @click=${(e: Event) => (e.stopPropagation(), this._openPanel())}
      ><ha-icon .icon=${icon}></ha-icon></button>`;
    return html`<span class="sbadge status ${h.h}" role="img" aria-label=${h.word} title=${h.word}><ha-icon .icon=${icon}></ha-icon></span>`;
  }

  /** ok / warning / problem / offline – or "other" (a state of its own, shown as it is). */
  static health(st: HassEntity | undefined): "ok" | "warning" | "problem" | "offline" | "other" {
    if (!st || st.state === "unavailable" || st.state === "unknown") return "offline";
    const s = st.state.toLowerCase();
    if (st.entity_id.startsWith("binary_sensor.")) {
      const dc = st.attributes.device_class;
      if (dc === "problem" || dc === "safety" || dc === "tamper") return s === "on" ? "problem" : "ok";
      return s === "on" ? "ok" : "offline";
    }
    if (["ok", "on", "online", "home", "connected", "running", "healthy", "good", "up"].includes(s)) return "ok";
    if (["warning", "warn", "degraded", "high", "busy", "update", "attention"].includes(s)) return "warning";
    if (["problem", "error", "critical", "failed", "fault", "alarm"].includes(s)) return "problem";
    if (["off", "offline", "not_home", "disconnected", "down", "stopped"].includes(s)) return "offline";
    return "other";
  }

  /** The small tile's corner: a sensor's state (a fridge's door: Closed), else on / off. */
  private _smallState(st: HassEntity | undefined, on: boolean, off: boolean) {
    const c = this._config;
    const hass = this._hass!;
    if (off) return tr("Unavailable");
    // the main reading picked: a corner as short as the device's own (12 min, not "12 min left")
    const own = this._primary(st, on);
    if (own) return c.primary === "remaining" ? (this._mv()?.left || this._left() || own.text) : own.text;
    const mv = this._mv();
    if (mv) return mv.small;
    // a run followed: how far it got in words – the time left, else its % (paused, or the appliance's state at rest)
    if (c.progress) {
      const p = this._prog(st, on);
      if (p.running && this._paused(st)) return tr("Paused");
      if (p.running) return this._left() || `${Math.round(p.pct)} %`;
    }
    if (st && READ_ONLY.has(domainOf(c.entity))) return hass.formatEntityState?.(st) ?? st.state;
    // a speaker: what it does (Playing, Paused) – its volume in % only while a drag sets it
    if (st && domainOf(c.entity) === "media_player") return this._drag !== undefined ? `${Math.round(this._drag * 100)} %` : (hass.formatEntityState?.(st) ?? st.state);
    if (this._drag !== undefined && ["light", "cover"].includes(domainOf(c.entity))) return `${Math.round(this._drag * 100)} %`;
    // what the large tile's bar says: its value (a purifier's air), else its level (a lamp's 60 %, a blind's 30 %)
    const val = c.value ? hass.states[c.value] : undefined;
    if (val) return hass.formatEntityState?.(val) ?? val.state;
    const lv = st && on ? LEVEL[domainOf(c.entity)]?.get(st) : undefined;
    // a blind all the way up or moving says so (Open, Opening) – its % only while it stands part way
    if (st && domainOf(c.entity) === "cover" && (lv === undefined || lv >= 1 || lv <= 0 || ["opening", "closing"].includes(st.state)))
      return hass.formatEntityState?.(st) ?? st.state;
    if (lv !== undefined && domainOf(c.entity) !== "number" && domainOf(c.entity) !== "input_number") return `${Math.round(lv * 100)} %`;
    if (st && on && (domainOf(c.entity) === "number" || domainOf(c.entity) === "input_number")) return hass.formatEntityState?.(st) ?? st.state;
    // a blind, a gate, a lock: Closed, Opening, Locked, Unlocked – not on / off
    if (st && ["cover", "lock"].includes(domainOf(c.entity))) return hass.formatEntityState?.(st) ?? st.state;
    if (RUNS.has(domainOf(c.entity))) return "";
    return on ? tr("On") : tr("Off");
  }

  /** Readings in the picture's place: each big, its name under it (a fridge 4 °C, its freezer −18 °C). */
  private _stats(small = false) {
    const hass = this._hass!;
    return html`<div class="${small ? "sstats" : "pic stats"}">
      ${(this._config.stats ?? []).map((x) => {
        const it = typeof x === "string" ? { entity: x } : x;
        const s = hass.states[it.entity];
        const n = Number(s?.state);
        const unit = s?.attributes.unit_of_measurement ?? "";
        const val = !s ? "–" : Number.isFinite(n) ? `${small ? Math.round(n) : Math.round(n * 10) / 10}`.replace("-", "−") : (hass.formatEntityState?.(s) ?? s.state);
        const name = it.name ?? s?.attributes.friendly_name ?? it.entity;
        return html`<div class="stat">
          <b>${val}<small>${Number.isFinite(n) ? (small && String(unit).startsWith("°") ? "°" : unit) : ""}</small></b>
          <span>${it.icon ? html`<ha-icon .icon=${it.icon}></ha-icon>` : nothing}${name}</span>
        </div>`;
      })}
    </div>`;
  }

  protected override render() {
    const c = this._config;
    const hass = this._hass;
    if (!c || !hass) return nothing;
    const st = this._st;
    // a switch just tapped: as tapped until Home Assistant's state changes
    if (this._opt && st?.state !== this._opt.from) this._opt = undefined;
    const on = this._opt ? this._opt.on : this._isOn(st);
    const off = !st || st.state === "unavailable";
    // in its colour: while on – or always (tile_color; a large tile's cut-out device by default), off too (not while unavailable)
    const tileColor = c.tile_color ?? (this._large() && c.image && !this._cover ? "always" : "active");
    const lit = on || (tileColor === "always" && !off);
    const large = this._large();
    this._syncTone();
    // its own colour, else the dashboard's accent, else the device's (accent_first: the accent always)
    const color = cssColor(withAccent(c.color, COLOR[domainOf(c.entity)] ?? "blue")!);
    this._color = color ?? "";
    // dark text on a light colour (amber, light green), white on a deep one
    const ink = c.ink ?? "auto";
    this._ink = lit && !(large && this._cover) && (ink === "auto" ? !!color && darkInk(this, color) : ink === "dark");
    // over a whole photo: dark text on a light one (its top's brightness), or as set
    const picLight = large && this._cover && (ink === "auto" ? (this._tone?.top ?? 0) * this._picBright() > 0.62 : ink === "dark");
    const name = c.name ?? st?.attributes.friendly_name ?? c.entity ?? "";
    const togM = withActive(partMat(c.toggle_glass, c.toggle_color), c, "toggle");
    const toggle =
      c.show_toggle === false || READ_ONLY.has(domainOf(c.entity))
        ? nothing
        : glassSwitch({ on: this._switched(st), mat: togM, label: name, disabled: off, clear: true, extra: "toggle", onClick: (e) => this._toggle(e), onSettled: () => this._glass.refresh() });
    const icon = c.icon
      ? html`<ha-icon .icon=${c.icon}></ha-icon>`
      : st
        ? html`<ha-state-icon .hass=${hass} .stateObj=${st}></ha-state-icon>`
        : html`<ha-icon icon="mdi:help-circle-outline"></ha-icon>`;
    return html`<div
      class="frame surface ${large ? "large" : "small"} ${lit ? "on" : ""} ${off ? "unavailable" : ""} ${large && this._cover ? "covered" : ""} ${picLight ? "pic-light" : ""} ${this._ink ? "ink-dark" : ""} ${large && c.image && !lit && c.image_color !== "always" ? "grey" : ""} ${lit && !on ? "rest" : ""} ${!large && c.drag_level !== false && ["media_player", "light", "cover"].includes(domainOf(c.entity)) ? "voldrag" : ""}"
      style="--on:${color}"
      role="button"
      tabindex="0"
      aria-label=${name}
      @pointerdown=${(e: PointerEvent) => (this._volDown(e), this._press.down(e))}
      @pointermove=${(e: PointerEvent) => (this._volMove(e), this._press.move(e))}
      @pointerup=${(e: PointerEvent) => (this._volUp(e), this._press.up(e))}
      @pointercancel=${(e: PointerEvent) => (this._volUp(e), this._press.cancel(e))}
      @keydown=${this._press.key}
      @contextmenu=${this._press.context}
      @transitionend=${this._paintUnder}
    >
      ${this._under.canvas}
      <i class="tint"></i>
      ${(c.progress_overlay ?? !large) ? this._pfill(st, on) : nothing}
      ${!large && this._drag !== undefined && ["media_player", "light", "cover"].includes(domainOf(c.entity))
        ? html`<i class="pfill vol ${this._volSet ? "set" : ""}" style="--pf:${Math.round(this._drag * 100)}"></i>`
        : nothing}
      ${large && this._cover ? html`<div class="cover" data-lg-own-filter style="background-image:url('${assetUrl(c.image)}');${c.image_position ? `background-position:${c.image_position}` : ""}"></div><i class="shade"></i>` : nothing}
      ${large
        ? html`<div class="head">
              <div class="txt">
                <span class="name">${name}</span>
                ${!c.label && c.status ? html`<span class="label">${this._status().word}</span>` : c.label ? html`<span class="label">${c.label}</span>` : c.show_state && st ? html`<span class="label">${this._stateText(st, on, off)}</span>` : nothing}
              </div>
              ${toggle}
            </div>
            ${this._pic(st, on, icon)}
            ${c.show_bar === false ? nothing : this._foot(st, on)}`
        : html`<div class="head">
              <span class="state">${this._smallState(st, on, off)}</span>
              ${toggle}
            </div>
            ${c.stats?.length ? this._stats(true) : this._disc(icon)}
            <span class="name">${name}</span>
            ${c.label ? html`<span class="slabel">${c.label}</span>` : nothing}`}
    </div>`;
  }

  static override styles = [
    GlassElement.styles,
    materials,
    glassSwitchStyles,
    animations,
    css`
      /* the switch on: the tile's colour through it over a photo or off; on its own colour a dark track, as Hovira's */
      .frame {
        --gsw-on: var(--on);
      }
      .frame.on:not(.covered) {
        --gsw-on: rgb(20, 22, 28);
      }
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
      /* progress_overlay: a light gradient from the left, as far as the run got – over the glass, under the words */
      .pfill {
        position: absolute;
        inset: 0;
        z-index: -1;
        border-radius: inherit;
        pointer-events: none;
        --pf-c: var(--on);
        background: linear-gradient(90deg, color-mix(in srgb, var(--pf-c) 3%, transparent), color-mix(in srgb, var(--pf-c) 26%, transparent));
        clip-path: inset(0 calc(100% - var(--pf) * 1%) 0 0);
        transition: clip-path 0.6s ease;
      }
      .frame.on .pfill {
        --pf-c: #fff;
      }
      .pfill.paused {
        opacity: 0.5;
      }
      /* a small speaker's volume: a drag across it (the page still scrolls up and down) */
      .frame.voldrag {
        touch-action: pan-y;
      }
      /* the volume being set follows the finger at once; let go, it lights up as it's taken and fades */
      .pfill.vol {
        transition: none;
        animation: vol-in 0.2s ease;
      }
      .pfill.vol.set {
        animation: vol-set 0.9s ease forwards;
      }
      @keyframes vol-in {
        from {
          opacity: 0;
        }
      }
      @keyframes vol-set {
        0% {
          opacity: 1;
          filter: none;
        }
        22% {
          opacity: 1;
          filter: brightness(1.5) saturate(1.3);
        }
        100% {
          opacity: 0;
          filter: none;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .pfill {
          transition: none;
        }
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
      /* status: in the round button's place, as a room card's device: running – a blue disc with its
         icon white, a warning yellow, a problem red (the room card's colours), off – the plain glass disc */
      .sbadge {
        flex: none;
        width: var(--g-round);
        height: var(--g-round);
        border-radius: 50%;
        display: grid;
        place-items: center;
        --mdc-icon-size: calc(var(--g-round) * 0.5);
        background: color-mix(in srgb, #fff 24%, transparent);
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.35);
        transition: background 0.3s ease, color 0.3s ease;
      }
      button.sbadge {
        color: inherit;
        border: 0;
        padding: 0;
        font: inherit;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
      }
      button.sbadge:active {
        transform: scale(0.94);
      }
      .sbadge ha-icon {
        display: flex;
      }
      .sbadge.ok,
      .sbadge.warning,
      .sbadge.problem {
        color: #fff;
        background:
          radial-gradient(120% 80% at 30% 0%, rgba(255, 255, 255, 0.35), transparent 60%),
          var(--sb);
        box-shadow:
          inset 0 1px 0 rgba(255, 255, 255, 0.4),
          0 2px 8px color-mix(in srgb, var(--sb) 45%, transparent);
      }
      .sbadge.ok {
        --sb: var(--glass-status-ok, var(--glass-color-blue, #0a84ff));
      }
      .sbadge.warning {
        --sb: var(--glass-status-warning, var(--glass-color-yellow, #febc2e));
      }
      .sbadge.problem {
        --sb: var(--glass-status-problem, var(--glass-color-red, #ff5f57));
      }
      .sbadge.offline ha-icon,
      .sbadge.other ha-icon {
        opacity: 0.6;
      }
      .frame.small .state {
        font-size: 15px;
        font-weight: 600;
        color: inherit;
      }
      /* by night the glass of the bar and its button goes smoky (darker than the tile's colour):
         its text and icons white, whatever the tile's own text (dark on a light colour by day) */
      :host([dark]) .bar,
      :host([dark]) .bbtn.solo {
        --g-text: #fff;
        --g-text-2: rgba(255, 255, 255, 0.78);
        color: #fff;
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
        /* image_scale: its own property, apart from the transform it rests / breathes with */
        scale: var(--img-scale, 1);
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
      .frame.on:not(.rest) .pic img {
        animation: breathe 6s ease-in-out infinite;
      }
      /* off in its colour (tile_color: always): the colour stays, the device rests – a little
         smaller (it settles with a bounce), paler and with a shorter shadow, not breathing */
      .frame.large .pic img {
        transition:
          transform 0.6s cubic-bezier(0.34, 1.4, 0.64, 1),
          opacity 0.4s ease,
          filter 0.4s ease;
      }
      .frame.large.rest .pic img {
        opacity: var(--glass-tile-image-rest, 0.7);
        transform: scale(0.96);
        filter: saturate(0.6) drop-shadow(0 3px 6px rgba(0, 0, 0, 0.1));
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
      /* a blind: a window, the blind down as far as it is, its slats as tilted */
      .pic.window {
        align-items: stretch;
        justify-content: stretch;
        padding: 2px 0 4px;
      }
      .win {
        position: relative;
        flex: 1;
        width: 100%;
        min-height: 0;
        border-radius: 12px;
        overflow: hidden;
        background: var(--glass-tile-window-frame, color-mix(in srgb, #fff 55%, transparent));
        box-shadow:
          inset 0 0 0 3px var(--glass-tile-window-frame, color-mix(in srgb, #fff 55%, transparent)),
          0 2px 8px rgba(0, 0, 0, 0.08);
      }
      .win .sky {
        position: absolute;
        inset: 3px;
        border-radius: 9px;
        background: var(--glass-tile-window-sky, linear-gradient(180deg, #a9cdea, #cfe4f3));
      }
      :host([dark]) .win .sky {
        background: var(--glass-tile-window-sky-night, linear-gradient(180deg, #1d2840, #36466a));
      }
      /* the blind: from the top as far down as it is; its slats stack at its foot */
      .blind {
        position: absolute;
        inset: 3px 3px auto;
        height: calc((100% - 6px) * var(--down));
        border-radius: 9px 9px 2px 2px;
        overflow: hidden;
        display: flex;
        flex-direction: column;
        justify-content: flex-end;
        border-bottom: 3px solid var(--glass-tile-blind-rail, #6b4a26);
        transition: height 0.6s cubic-bezier(0.2, 0.8, 0.2, 1);
      }
      /* a slat: shut (tilt 0) fills its row, open it narrows to a thin edge and the sky shows */
      .blind i {
        flex: none;
        height: calc((var(--slat-h, 9px)));
        display: flex;
        align-items: center;
      }
      .blind i::before {
        content: "";
        width: 100%;
        height: calc(100% * (1 - var(--tilt) * 0.72));
        background: linear-gradient(180deg, var(--glass-tile-blind, #c08a4e), var(--glass-tile-blind-shade, #9b6c38));
        box-shadow: 0 1px 0 rgba(0, 0, 0, 0.14);
        transition: height 0.45s ease;
      }
      .pic.window.dragging .blind,
      .pic.window.dragging .blind i::before {
        transition: none;
      }
      /* no picture: the icon on a disc – a circle as tall as the room leaves it (84 px at most), never
         squeezed into an oval where the tile is low */
      .bigicon {
        flex: none;
        display: grid;
        place-items: center;
        height: min(84px, 100%);
        width: auto;
        aspect-ratio: 1;
        border-radius: 50%;
        background: color-mix(in srgb, var(--g-text) 10%, transparent);
        --mdc-icon-size: clamp(24px, 48cqh, 40px);
        container-type: size;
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
      /* on the card's own light surface (off, no photo) the glass goes only a little grey: fully
         shaded (for white text over a bright picture) it stood out of a light dashboard */
      .frame:not(.on):not(.covered) .bar,
      .frame:not(.on):not(.covered) .bbtn.liq,
      .frame:not(.on):not(.covered) .disc {
        --glass-liquid-contrast: 0.4;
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
      /* saved places (presets): a short line on the bar each, capsules above it */
      .pmark {
        position: absolute;
        z-index: -1;
        left: calc(var(--p) * 100%);
        top: 30%;
        bottom: 30%;
        width: 2px;
        margin-left: -1px;
        border-radius: 1px;
        background: currentColor;
        opacity: 0.35;
        pointer-events: none;
      }
      .presets {
        flex: none;
        display: flex;
        justify-content: flex-end;
        gap: 6px;
        margin-bottom: 8px;
        position: relative;
        z-index: 2;
      }
      .preset {
        position: relative;
        isolation: isolate;
        overflow: hidden;
        display: inline-flex;
        align-items: center;
        gap: 4px;
        height: 28px;
        padding: 0 12px;
        border: 0;
        border-radius: 999px;
        font: inherit;
        font-size: 12px;
        font-weight: 600;
        color: inherit;
        cursor: pointer;
        --mdc-icon-size: 15px;
      }
      .preset:not(.own) {
        background: color-mix(in srgb, #fff 22%, transparent);
        -webkit-backdrop-filter: blur(14px) saturate(160%);
        backdrop-filter: blur(14px) saturate(160%);
        box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.28);
      }
      .preset.at {
        box-shadow: inset 0 0 0 1.5px currentColor;
      }
      .preset:active {
        transform: scale(0.96);
      }
      .bicon {
        --mdc-icon-size: 18px;
        display: flex;
      }
      /* the value too wide for its bar (_fitBars): the icon goes, then the unit – the number and ° stay */
      .bar.fit-noicon .bicon {
        display: none !important;
      }
      .tdeg {
        display: none;
      }
      .bar.fit-nounit .tu {
        display: none;
      }
      .bar.fit-nounit .tdeg {
        display: inline;
      }
      .bar.fit-tight {
        padding: 0 5px;
        gap: 2px;
      }
      .bar.fit-tight .bbtn {
        width: 30px;
        height: 30px;
      }
      /* value_scale air: the glass as the air quality card's bar – not deepened over the bright scale;
         by night clear (no smoke, no milk), the edge bends it */
      .bar.airbar {
        padding-left: 16px;
        --glass-liquid-contrast: 0;
      }
      :host([dark]:not([card-ink="dark"])) .bar.airbar.liq,
      :host([card-ink="light"]) .bar.airbar.liq {
        --glass-liquid-dark: 0;
        --glass-liquid-tint: 0;
        --glass-liquid-contrast: 0;
        --glass-panel-tint-a: 0;
        --glass-liquid-rim-light: 0.3;
      }
      /* where the air is on the scale: a hairline across the bar fading to both ends, in the ink of
         the scale under it (as the air quality card's) */
      .bar.airbar .aqmark {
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
        width: var(--g-round);
        height: var(--g-round);
        padding: 0;
        border: 0;
        border-radius: 50%;
        display: grid;
        place-items: center;
        color: inherit;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
      }
      .bbtn:not(.own):not(.liq) {
        background: color-mix(in srgb, #fff 24%, transparent);
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.35);
      }
      .bbtn ha-icon {
        --mdc-icon-size: calc(var(--g-round) * 0.5);
        display: flex;
      }
      .bbtn:active {
        transform: scale(0.92);
      }
      /* the bar's own buttons (bar_buttons): one row as tall as a button – what doesn't fit wraps out of
         sight, so a narrow tile keeps the first ones; the words give way first (down to a few letters) */
      .ebtns {
        flex: 0 1 auto;
        min-width: 0;
        height: 36px;
        display: flex;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: 4px;
        overflow: hidden;
      }
      .bar:has(.ebtns) .val:not(.mid) {
        min-width: 3.5em;
      }
      /* a narrow tile: its icon and one button – the round one, else the first of the bar's own */
      :host([narrow]) .ebtns > :not(:first-child),
      :host([narrow]) .bar:has(> .bbtn:not(.ebtn), > .sbadge) .ebtns,
      :host([narrow]) .foot:has(> .bbtn, > .sbadge) .ebtns {
        display: none;
      }
      .ebtn {
        position: relative;
        transition: background 0.25s ease, color 0.25s ease;
      }
      .ebtn.lit {
        background: var(--bg) !important;
        color: #fff;
      }
      .ebtn.missing {
        opacity: 0.45;
      }
      .ebtn ha-state-icon {
        --mdc-icon-size: 18px;
        display: flex;
      }
      .ebadge {
        position: absolute;
        top: 0;
        right: 0;
        min-width: 14px;
        height: 14px;
        padding: 0 3px;
        border-radius: 7px;
        background: var(--badge);
        color: #fff;
        font-size: 9px;
        font-weight: 700;
        line-height: 14px;
        text-align: center;
        box-sizing: border-box;
      }
      .ebadge ha-icon {
        --mdc-icon-size: 10px;
      }
      /* a narrow tile: the bar keeps its icon (as wide as the button, no disc) and its button – and drops
         its words (the level still shows as the fill); both whole, never cut by the capsule */
      /* the button keeps its place: as far from the bar's right edge as from its top and bottom; the bar as tall */
      :host([narrow]) .bar {
        padding: 0 6px 0 8px;
        gap: 4px;
        justify-content: space-between;
      }
      /* a round button at an end of the bar: concentric with it, as far in as from its top and bottom */
      .frame .bar.temp:not(.fit-tight),
      .frame .bar:not(.fit-tight):has(> .bbtn:first-child) {
        padding-left: calc((var(--glass-room-bar-height, 48px) - var(--g-round)) / 2);
      }
      .frame .bar:not(.fit-tight):has(> .bbtn:last-child) {
        padding-right: calc((var(--glass-room-bar-height, 48px) - var(--g-round)) / 2);
      }
      :host([narrow]) .bar .val:not(.mid) {
        display: none;
      }
      /* with a health disc the value stays (the disc tells what the device is), the icon steps back */
      :host([narrow]) .bar.st .val:not(.mid) {
        display: block;
        padding-left: 6px;
      }
      :host([narrow]) .bar.st > .bicon {
        display: none !important;
      }
      :host([narrow]) .bar > .bicon {
        flex: none;
        width: 28px;
        height: 36px;
        display: grid;
        place-items: center;
      }
      :host([narrow]) .frame.large {
        padding: 12px;
      }
      /* very narrow: less edge, and the switch steps back – the name keeps the head (a tap on the card still opens it) */
      :host([tiny]) .frame.large {
        padding: 10px;
      }
      :host([tiny]) .frame.large .head .toggle {
        display: none;
      }
      /* narrower still: a thermostat bar's − value + a little smaller */
      :host([tiny]) .bar.temp .val.mid {
        font-size: 12px;
      }
      :host([tiny]) .bar.temp .bbtn {
        width: 30px;
        height: 30px;
      }
      /* … and as far from the ends as from the top and bottom (30 px in the 48 px bar) */
      :host([tiny]) .frame .bar.temp.temp {
        padding: 0 9px;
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
      /* a round button in the bar with a material of its own (button_glass) */
      .bbtn:not(.solo).liq,
      .bbtn:not(.solo).own {
        position: relative;
        isolation: isolate;
        overflow: hidden;
      }
      .bbtn:not(.solo).liq:not(.lg-on) {
        background: color-mix(in srgb, #fff 26%, transparent);
        -webkit-backdrop-filter: blur(14px) saturate(160%);
        backdrop-filter: blur(14px) saturate(160%);
      }
      .bbtn:not(.solo).lg-on {
        background: color-mix(in srgb, #fff 12%, transparent);
      }
      .bbtn canvas.lg {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        border-radius: inherit;
        z-index: -2;
        pointer-events: none;
      }

      /* − / + the temperature: the number between the two round buttons – as far from the bar's
         ends as from its top and bottom (a 40 px button in the 48 px bar: 4 px all round) */
      .bar.temp {
        padding: 0 6px;
      }
      .val.mid {
        display: flex;
        align-items: center;
        /* (too wide: it runs out to the end, where it is measured – core of _fitBars) */
        justify-content: safe center;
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
        /* the ring as big as the room the tile leaves it – its text sized by the ring, so it always fits inside */
        container-type: size;
        /* a narrow tile: the ring takes more of its width (up to 110 px) – else it would shrink out of sight */
        --rs: min(100cqh, max(46cqw, min(80cqw, 110px)), 180px);
      }
      /* readings in the picture's place: side by side, big */
      .pic.stats {
        gap: clamp(14px, 8%, 32px);
      }
      .stat {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        min-width: 0;
      }
      .stat b {
        font-size: clamp(24px, 3.2vw, 34px);
        font-weight: 600;
        line-height: 1;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }
      .stat b small {
        font-size: 0.5em;
        font-weight: 500;
        margin-left: 2px;
        color: var(--g-text-2);
      }
      /* the small tile: its readings in its icon's place, side by side – each its icon over its value */
      .sstats {
        margin-top: auto;
        display: flex;
        justify-content: center;
        gap: 18px;
      }
      .sstats .stat {
        gap: 5px;
      }
      .sstats .stat span {
        order: -1;
        --mdc-icon-size: 16px;
      }
      .sstats .stat b {
        font-size: 24px;
      }
      .sstats .stat b small {
        font-size: 0.75em;
        margin-left: 0;
        color: inherit;
      }
      .sstats .stat span {
        font-size: 11px;
      }
      .stat span {
        display: flex;
        align-items: center;
        gap: 4px;
        font-size: 12px;
        color: var(--g-text-2);
        white-space: nowrap;
        --mdc-icon-size: 14px;
      }
      /* up into the head's free middle (the name left, the switch right): a bigger ring */
      .frame.large .pic.ring {
        margin-top: -40px;
      }
      .pic.ring svg {
        width: var(--rs);
        height: auto;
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
      /* the arc in the dashboard's accent (as the side dock's open button: a light gradient over it) –
         over a whole photo and on the plain glass; on the tile's own colour it stays white */
      .rarc,
      .frame.on .rdisc .rarc {
        stroke: url(#racc);
      }
      .s1 {
        stop-color: color-mix(in srgb, var(--ring-arc, var(--glass-accent, var(--on))) 80%, #fff);
      }
      .s2 {
        stop-color: var(--ring-arc, var(--glass-accent, var(--on)));
      }
      /* its own arc colour: on the tile's colour too */
      .frame.on .pic.ring.arc .rarc {
        stroke: url(#racc);
      }
      /* the disc's text: dark on a light spot of the photo, white on a dark one – over a milkier glass */
      .rdisc.ink-d {
        color: #1c1c1e;
        --g-text-2: rgba(28, 28, 30, 0.72);
      }
      .rdisc.ink-l {
        color: #fff;
        --g-text-2: rgba(255, 255, 255, 0.88);
        text-shadow: 0 1px 3px rgba(0, 0, 0, 0.35);
      }
      /* the tint over the disc's glass (the liquid glass is drawn over its background) */
      .rdisc.ink-d:not(.own)::before,
      .rdisc.ink-l:not(.own)::before {
        content: "";
        position: absolute;
        inset: 0;
        z-index: -1;
        border-radius: inherit;
        pointer-events: none;
      }
      .rdisc.ink-d:not(.own)::before {
        background: color-mix(in srgb, #fff 46%, transparent);
      }
      .rdisc.ink-l:not(.own)::before {
        background: rgba(22, 22, 26, 0.4);
      }
      .rdisc .rtrack {
        stroke: color-mix(in srgb, currentColor 14%, transparent);
      }
      /* the ring's glass disc over a whole photo: as big as the ring, the ring and its text in it */
      .rdisc {
        position: relative;
        isolation: isolate;
        display: grid;
        place-items: center;
        border-radius: 50%;
        overflow: hidden;
      }
      .rdisc:not(.own) {
        background: color-mix(in srgb, #fff 26%, transparent);
        -webkit-backdrop-filter: blur(14px) saturate(160%);
        backdrop-filter: blur(14px) saturate(160%);
        box-shadow:
          inset 0 0 0 1px rgba(255, 255, 255, 0.28),
          inset 0 1px 0 rgba(255, 255, 255, 0.4);
      }
      .rdisc.lg-on {
        background: color-mix(in srgb, #fff 12%, transparent);
        -webkit-backdrop-filter: none !important;
        backdrop-filter: none !important;
      }
      .rdisc canvas.lg {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        border-radius: inherit;
        z-index: -2;
        pointer-events: none;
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
        font-size: clamp(14px, calc(var(--rs) * 0.22), 34px);
        line-height: 1.05;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      .rin small {
        font-size: clamp(9px, calc(var(--rs) * 0.095), 13px);
        max-width: calc(var(--rs) * 0.62);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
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
      /* steam: thin wisps curling up round the machine – each its own length and pace, fading at both ends;
         white, grey over a light photo */
      .steam {
        position: absolute;
        left: var(--fx-x, 50%);
        top: var(--fx-y, 50%);
        width: min(100%, 240px);
        aspect-ratio: 1;
        transform: translate(-50%, -50%);
        pointer-events: none;
        z-index: 0;
        overflow: visible;
        --steam: rgba(255, 255, 255, 0.9);
      }
      /* grey only over a light photo; round a cut-out machine on the tile's colour it stays white */
      .pic.fx-dark:not(.cut) .steam {
        --steam: rgba(110, 110, 116, 0.6);
      }
      .steam stop {
        stop-color: var(--steam);
      }
      .steam path {
        fill: none;
        stroke: url(#steamfade);
        stroke-width: 1.2;
        stroke-linecap: round;
        vector-effect: non-scaling-stroke;
        opacity: 0;
        transform-box: fill-box;
        transform-origin: 50% 100%;
        animation: steam 4.6s ease-in-out infinite;
      }
      .steam path:nth-of-type(2) {
        animation-duration: 5.4s;
        animation-delay: 1.8s;
      }
      .steam path:nth-of-type(3) {
        animation-duration: 4.2s;
        animation-delay: 0.9s;
      }
      .steam path:nth-of-type(4) {
        animation-duration: 5s;
        animation-delay: 2.7s;
      }
      @keyframes steam {
        0% {
          transform: translateY(18%) scaleY(0.6) skewX(0deg);
          opacity: 0;
        }
        35% {
          opacity: 1;
        }
        70% {
          transform: translateY(-20%) scaleY(1) skewX(-6deg);
        }
        100% {
          transform: translateY(-40%) scaleY(1.1) skewX(5deg);
          opacity: 0;
        }
      }
      /* dust: short streaks by the robot's base (the floor, low in its picture), sweeping out to both sides –
         each its own height and pace */
      .dust {
        position: absolute;
        left: var(--fx-x, 50%);
        top: var(--fx-y, 50%);
        width: min(100%, 240px);
        aspect-ratio: 1;
        transform: translate(-50%, -50%);
        pointer-events: none;
        z-index: 0;
        --dust: rgba(255, 255, 255, 0.95);
      }
      .pic.fx-dark:not(.cut) .dust {
        --dust: rgba(110, 110, 116, 0.6);
      }
      .dust i {
        position: absolute;
        width: 12%;
        height: 1.6px;
        border-radius: 1px;
        opacity: 0;
        animation: dust-l 2.4s ease-out infinite;
      }
      .dust i:nth-child(-n + 3) {
        right: 79%;
        background: linear-gradient(to left, var(--dust), transparent);
      }
      .dust i:nth-child(n + 4) {
        left: 81%;
        background: linear-gradient(to right, var(--dust), transparent);
        animation-name: dust-r;
      }
      .dust i:nth-child(1) {
        top: 61%;
      }
      .dust i:nth-child(2) {
        top: 66%;
        width: 8%;
        animation-delay: 0.9s;
        animation-duration: 2.8s;
      }
      .dust i:nth-child(3) {
        top: 71%;
        animation-delay: 1.6s;
      }
      .dust i:nth-child(4) {
        top: 63%;
        animation-delay: 0.5s;
        animation-duration: 2.7s;
      }
      .dust i:nth-child(5) {
        top: 68%;
        width: 8%;
        animation-delay: 1.3s;
      }
      .dust i:nth-child(6) {
        top: 72%;
        animation-delay: 2s;
        animation-duration: 2.6s;
      }
      @keyframes dust-l {
        0% {
          transform: translateX(40%);
          opacity: 0;
        }
        30% {
          opacity: 1;
        }
        100% {
          transform: translateX(-70%);
          opacity: 0;
        }
      }
      @keyframes dust-r {
        0% {
          transform: translateX(-40%);
          opacity: 0;
        }
        30% {
          opacity: 1;
        }
        100% {
          transform: translateX(70%);
          opacity: 0;
        }
      }
      /* edge: a silver light running along the device's outline – a still mask of its outline (edgeMask, laid over
         the picture by _paintUnder), a turning light behind it; hidden till laid (else a moment out of place) */
      .pic .edge {
        scale: var(--img-scale, 1);
        position: absolute;
        visibility: hidden;
        z-index: 2;
        pointer-events: none;
        mix-blend-mode: plus-lighter;
        /* silver, a small glow (round the masked line: on the wrapper) */
        filter: drop-shadow(0 0 1.5px rgba(214, 222, 232, 0.7));
      }
      .frame.on:not(.rest) .pic .edge {
        animation: breathe 6s ease-in-out infinite;
      }
      .pic .edge i {
        position: absolute;
        inset: 0;
        -webkit-mask: var(--edge-mask) center / 100% 100% no-repeat;
        mask: var(--edge-mask) center / 100% 100% no-repeat;
        background: conic-gradient(from var(--edge-a), transparent 0deg 280deg, rgba(201, 210, 220, 0.5) 345deg, #eef2f6 360deg);
        opacity: 0;
        animation: edge 8s infinite;
        animation-delay: var(--edge-delay, 0s);
      }
      /* the light over the bar's glass too (the picture's own layer lies under it) */
      .frame.large .pic.cut.lit {
        z-index: auto;
      }
      .frame.large .pic.cut.lit img {
        z-index: 0;
      }
      /* now and then: one quick run round (about a second), then a long rest */
      @keyframes edge {
        0% {
          --edge-a: -40deg;
          opacity: 0;
          animation-timing-function: cubic-bezier(0.45, 0, 0.35, 1);
        }
        2% {
          opacity: 1;
        }
        13% {
          opacity: 1;
        }
        15% {
          --edge-a: 320deg;
          opacity: 0;
        }
        100% {
          --edge-a: 320deg;
          opacity: 0;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .pic .edge i,
        .dust i,
        .waves i,
        .air i,
        .steam svg {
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
      /* no glass of its own in a panel: the panel's text colour (white on a light sheet could not be read) */
      :host([nested][glass="none"]) .frame.small:not(.on) {
        --g-text: var(--glass-room-fg, #fff);
        --g-text-2: var(--glass-room-fg-2, rgba(255, 255, 255, 0.82));
        color: var(--g-text);
      }
      /* a tiny small tile: its switch stays, the state's word gives way; its readings smaller */
      :host([tiny]) .frame.small {
        padding: 10px;
      }
      /* …its name closer to the edges, so that a word like Natural stays whole with five tiles in a phone's row */
      :host([tiny]) .frame.small .name {
        max-width: calc(100% + 12px);
        margin-inline: -6px;
      }
      :host([tiny]) .frame.small .head .state {
        display: none;
      }
      :host([tiny]) .frame.small .head {
        justify-content: flex-end;
      }
      :host([tiny]) .sstats .stat b {
        font-size: min(24px, calc(var(--card-w, 200px) * 0.19));
      }
      .disc {
        align-self: center;
        display: grid;
        place-items: center;
        width: var(--g-round);
        height: var(--g-round);
        margin-top: auto;
        border-radius: 50%;
        --mdc-icon-size: calc(var(--g-round) * 0.52);
        transition:
          background 0.35s ease,
          transform 0.5s cubic-bezier(0.34, 1.6, 0.64, 1);
      }
      .disc:not(.own):not(.liq) {
        background: color-mix(in srgb, var(--g-text) 10%, transparent);
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.3);
      }
      .frame.on .disc:not(.own):not(.liq) {
        background: color-mix(in srgb, #fff 26%, transparent);
      }
      .frame.on.ink-dark .disc:not(.own):not(.liq) {
        background: color-mix(in srgb, #fff 34%, transparent);
      }
      .frame.on .disc {
        transform: scale(1.06);
      }
      /* the icon's disc with a material of its own (icon_glass) */
      .disc.liq,
      .disc.own {
        position: relative;
        isolation: isolate;
        overflow: hidden;
      }
      .disc.liq:not(.lg-on) {
        background: color-mix(in srgb, #fff 26%, transparent);
        -webkit-backdrop-filter: blur(14px) saturate(160%);
        backdrop-filter: blur(14px) saturate(160%);
      }
      .disc.lg-on {
        background: color-mix(in srgb, #fff 12%, transparent);
      }
      .disc canvas.lg {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        border-radius: inherit;
        z-index: -2;
        pointer-events: none;
      }
      .frame.small .name {
        align-self: center;
        max-width: 100%;
        font-size: 13px;
        text-align: center;
      }
      /* under the small tile's name: its room, quieter – the name moves up to make room */
      .frame.small .slabel {
        align-self: center;
        max-width: 100%;
        margin-top: -4px;
        font-size: 11px;
        line-height: 1.2;
        color: var(--g-text-2);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .frame.small.on .slabel {
        color: color-mix(in srgb, currentColor 72%, transparent);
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
