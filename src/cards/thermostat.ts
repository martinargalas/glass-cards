import { css, html, nothing, svg, type PropertyValues } from "lit";
import { keyed } from "lit/directives/keyed.js";
import { GlassElement } from "../core/glass-element";
import type { ActionConfig, BaseCardConfig, HassEntity, HomeAssistant } from "../core/types";
import { registerCard } from "../core/registry";
import { makeEditor } from "../editor/editor";
import { thermostatSpec } from "../editor/specs";
import { conditionEntities, evalCondition, type Condition } from "../core/conditions";
import { cssColor, tint } from "../core/colors";
import { control, liquidBar, surface } from "../core/styles";
import { pressHandlers, runAction, withDefaults, type ActionKind } from "../core/actions";
import { language, withAccent } from "../core/settings";
import { LiquidController } from "../core/liquid";
import { SHEEN, liqPart, materials, matTint, type Material } from "../core/materials";
import { curveAt, fetchHistory, onSpans, resample, smoothPath, stateValue, type Point } from "../core/history";
import { THERMOSTAT_PARTS } from "../core/card-parts";
import { tr } from "../i18n";
import { haptic } from "../core/actions";
import { inIntro, onEnter } from "../core/motion";
import { UnderCanvas, surfaceColor, darkInk } from "../core/under-canvas";
import { glassSwitch, glassSwitchStyles } from "../core/glass-switch";
import { watchWidth } from "../core/width";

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
  /** the dial's handle while held (core/materials); default: liquid glass (WebGL) bending the arc */
  handle_glass?: Material;
  handle_color?: string;
  icon_glass?: Material;
  icon_on_glass?: Material;
  icon_background?: string;
  buttons_glass?: Material;
  buttons_color?: string;
  /** dial: a climate as a dial – an arc to drag the set point on, the room's temperature in
   *  the middle, its modes as buttons under it (default: the tile with the graph);
   *  stepper: a low card (one row) – one number large, the room's temperature; ▲ / ▼ beside it
   *  bring the set point in (the room's temperature slides out), step it (its digits roll), and
   *  a few seconds later the room's temperature comes back */
  layout?: "tile" | "dial" | "stepper";
  /** dial: under the name (a room) */
  label?: string;
  /** dial: false – no mode buttons */
  show_modes?: boolean;
  /** dial: which mode buttons and in what order (hvac modes, e.g. [cool, heat, fan_only]); default the
   *  thermostat's own, up to 4 – fewer buttons are wider */
  modes?: string[];
  /** dial: the mode buttons' material (core/materials) – the current mode stays in its colour */
  modes_glass?: Material;
  modes_color?: string;
}

/** stepper: the swap – the old number out (0.2 s), then the new one in (0.26 s): never both at once. */
const SWAP_MS = 480;

/** The dial's arc: 240°, open at the bottom. */
const ARC_FROM = 150;
const ARC_SPAN = 240;
/** the arc's colours, cool blue to warm (the svg's gradient and the glass's picture of it) */
const DIAL_STOPS: [number, string][] = [
  [0, "#3a8fe0"],
  [0.3, "#9fd3e6"],
  [0.5, "#dcebc4"],
  [0.7, "#f2e3b5"],
  [1, "#f4c4a6"],
];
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
    return makeEditor(thermostatSpec);
  }

  static getStubConfig(hass: HomeAssistant) {
    const climate = Object.keys(hass.states).find((e) => e.startsWith("climate."));
    return { entity: climate ?? "" };
  }

  constructor() {
    super();
    new LiquidController(this, ".frame");
    // the dial's switch: liquid glass over the card's own colour (painted into a hidden canvas)
    this._glass = new LiquidController(this, ".dtoggle.liq, .svbar.liq, .sbtn.liq, .dmode.liq", undefined, undefined, () => this._under.canvas);
    // the dial's handle while held: a drop of liquid glass bending the arc under it
    this._lensGlass = new LiquidController(this, ".lens.liq", undefined, undefined, () => this._under.canvas);
  }
  private _lensGlass: LiquidController;
  private _lensRaf = 0;
  /** The handle's glass drawn every frame for `ms` (it grows / shrinks, follows the finger). */
  private _lensFrames(ms: number) {
    cancelAnimationFrame(this._lensRaf);
    const end = performance.now() + ms;
    const tick = () => {
      this._lensGlass.refresh();
      if (performance.now() < end || this._dialDrag !== undefined) this._lensRaf = requestAnimationFrame(tick);
    };
    tick();
  }
  private _under = new UnderCanvas();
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

  /** The card's colour under the switch's glass – painted once per size / look. */
  private _paintUnder() {
    const frame = this.shadowRoot?.querySelector<HTMLElement>(".dialcard");
    if (!frame) return;
    const col = surfaceColor(frame);
    const dial = frame.querySelector<SVGSVGElement>(".dial");
    const off = frame.classList.contains("off");
    // the low layout's glow, as strong as it shows (working: 0.7, the target showing: 1)
    const sglow = frame.querySelector<HTMLElement>(".sglow");
    const glowA = !sglow || off ? 0 : frame.classList.contains("setting") ? 1 : frame.classList.contains("working") ? 0.7 : 0;
    const glowCol = glowA ? frame.style.getPropertyValue("--glow") : "";
    const key = `${frame.offsetWidth}x${frame.offsetHeight}|${col}|${dial?.clientWidth}|${off}|${glowA}|${glowCol}`;
    // the switch's tint (the mode's colour, on / off) is read when the glass draws: drawn again
    // as soon as either changes – not left in the colour it had (another mode's, before the accent)
    const tint = `${frame.style.getPropertyValue("--mode")}|${frame.classList.contains("off")}`;
    if (key === this._painted) {
      if (tint !== this._tinted) ((this._tinted = tint), this._glass.refresh());
      return;
    }
    this._painted = key;
    this._tinted = tint;
    // the arc too, where the dial shows it: the handle's glass bends it
    const arc = (g: CanvasRenderingContext2D, box: DOMRect, k: number) => {
      const r = dial?.getBoundingClientRect();
      if (!r?.width) return;
      const s = (r.width / 200) * k;
      const ox = (r.left - box.left) * k;
      const oy = (r.top - box.top) * k;
      const grad = g.createLinearGradient(ox, 0, ox + 200 * s, 0);
      DIAL_STOPS.forEach(([at, col]) => grad.addColorStop(at, col));
      g.globalAlpha = off ? 0.3 : 1;
      g.strokeStyle = grad;
      g.lineWidth = 9 * s;
      g.lineCap = "round";
      g.beginPath();
      g.arc(ox + 100 * s, oy + 100 * s, 78 * s, (ARC_FROM * Math.PI) / 180, ((ARC_FROM + ARC_SPAN) * Math.PI) / 180);
      g.stroke();
      g.globalAlpha = 1;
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
    if (this._under.paint(frame, [col], [], extra, 1)) (this._glass.refresh(), this._lensGlass.refresh());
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

  private _track(e: PointerEvent) {
    document.addEventListener("pointerdown", this._outside, true);
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    if (!r.width) return;
    const f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    if (f === this._hover) return;
    this._hover = f;
    this.requestUpdate();
  }

  private _untrack() {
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
    return this._isClimate ? undefined : c.entity;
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
    fetchHistory(hass, ids, this._config.hours ?? 24)
      .then((res) => {
        this._series = res;
        this._fetchedAt = Date.now();
        this.requestUpdate();
      })
      .finally(() => (this._loading = false));
  }

  protected override hassChanged(hass: HomeAssistant) {
    // live: the newest state of each drawn entity joins its series
    for (const id of this._ids()) {
      const st = hass.states[id];
      const s = this._series[id];
      if (!st || !s) continue;
      const v = stateValue(st.state);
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
      }
    }
    this._ensureHistory();
  }

  private _offEnter?: () => void;
  private _unwidth?: () => void;

  override connectedCallback() {
    super.connectedCallback();
    this._ensureHistory();
    // its width (core/width): narrow – the mode buttons' names go, the big number shrinks to fit beside its bar
    this._unwidth = watchWidth(this, { narrow: 240 });
    // coming in with a new page (core/motion): the dial sweeps up again
    this._offEnter = onEnter(this, (d) => this._sweepIn(d + 300));
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this._offEnter?.();
    this._unwidth?.();
    clearTimeout(this._sendTimer);
    clearTimeout(this._pendingTimer);
    clearTimeout(this._hitTimer);
    clearTimeout(this._swapTimer);
    clearTimeout(this._backTimer);
    clearTimeout(this._stepTimer);
    this._untrack();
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
    if (!changed.size && (this._sweep !== undefined || this._dialDrag !== undefined)) {
      // the stepper's bar filling up: the buttons it reaches take the other ink as it does
      if (this._sweep !== undefined && this._config.layout === "stepper") this._stepInk();
      return;
    }
    requestAnimationFrame(() => (this._paintUnder(), this._stepInk()));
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
    const l = this._config?.layout;
    if (l !== "dial" && l !== "stepper") return;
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

  /** A point of the dial's arc: its angle (degrees, 0 = right, clockwise) on a circle of radius r around 100,100. */
  private static _at(deg: number, r: number) {
    const a = (deg * Math.PI) / 180;
    return [100 + r * Math.cos(a), 100 + r * Math.sin(a)];
  }

  /** Dragging along the arc: the angle to the centre picks the set point (snapped to the step). */
  private _dialMove = (e: PointerEvent) => {
    const st = this._hass?.states[this._config.entity];
    if (!st) return;
    const a = st.attributes;
    const svgEl = e.currentTarget as SVGSVGElement;
    const r = svgEl.getBoundingClientRect();
    if (e.type === "pointerdown") {
      svgEl.setPointerCapture(e.pointerId);
      haptic("selection");
    } else if (this._dialDrag === undefined) return;
    if (e.type === "pointerup" || e.type === "pointercancel") {
      const v = this._dialDrag;
      this._dialDrag = undefined;
      this._lensFrames(500);
      if (e.type === "pointerup" && v !== undefined) {
        this._pending = v;
        this._hass!.callService("climate", "set_temperature", { entity_id: this._config.entity, temperature: v });
        clearTimeout(this._pendingTimer);
        this._pendingTimer = window.setTimeout(() => ((this._pending = undefined), this.requestUpdate()), 8000);
      }
      this.requestUpdate();
      return;
    }
    let deg = (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI;
    deg = (deg - ARC_FROM + 720) % 360;
    // the gap at the bottom: the nearer end
    if (deg > ARC_SPAN) deg = deg > ARC_SPAN + (360 - ARC_SPAN) / 2 ? 0 : ARC_SPAN;
    const min = Number(a.min_temp ?? 7);
    const max = Number(a.max_temp ?? 35);
    const step = Number(a.target_temp_step ?? 0.5);
    const v = Math.min(max, Math.max(min, Math.round((min + (deg / ARC_SPAN) * (max - min)) / step) * step));
    if (v !== this._dialDrag) {
      if (this._dialDrag !== undefined) haptic("selection");
      else this._lensFrames(500);
      this._dialDrag = v;
      this.requestUpdate();
    }
  };

  /** stepper: the set point last shown, the one it rolled from, which way, and each roll's key */
  private _shownSp?: string;
  private _fromSp?: string;
  private _rollUp = true;
  private _rollKey = 0;

  /** The characters of a number, each that changed rolling – the old one out, the new one in, stacked one over the other in a window one digit tall (an odometer): up from below, down from above. */
  private _roll(text: string, value: number | undefined) {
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
    haptic("selection");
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
    this._backTimer = window.setTimeout(() => this._goBack(), 1700);
    window.setTimeout(() => this.requestUpdate(), 1700);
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
    const now = c.temperature_entity ? parseFloat(tempSt?.state ?? "") : Number(a.current_temperature);
    return Number.isFinite(now) ? new Intl.NumberFormat(language(hass), { minimumFractionDigits: 0, maximumFractionDigits: 1 }).format(now) : "–";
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
    const saved = setting && this._savedAt > 0 && Date.now() - this._savedAt < 1700;
    const saving = setting && !saved && (this._pending !== undefined || this._stepTimer !== undefined);
    const sub = saved ? tr("Saved") : setting ? tr("Target temperature") : (c.label ?? (doing ? `${tr("Now")} · ${doing}` : tr("Now")));
    const working = !off && (action === "heating" || action === "cooling");
    // the glow behind the number: the accent (the dashboard's, else the mode's colour)
    const glow = withAccent(undefined, MODE[st.state]?.color ?? "#2e9bd6");
    const name = c.name ?? a.friendly_name ?? c.entity;
    const togM = liqPart(c.toggle_glass, c.toggle_color);
    // the bar with ▲ / ▼: as the player's volume (a vertical blind's bars) – a faint track, the set
    // point's place in the range filled from the bottom in the accent; a material picked: that

    // every part its material: the bar (pill_glass, default flat as the volume) and ▲ / ▼
    // (buttons_glass, default frosted; a colour alone tints the frosted glass)
    const barM = c.pill_glass ? liqPart(c.pill_glass, c.pill_color) : undefined;
    const btnM = c.buttons_glass || (c.buttons_color && c.buttons_color !== "none") ? liqPart(c.buttons_glass ?? "frosted", c.buttons_color) : undefined;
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
        <ha-icon .icon=${dir > 0 ? "mdi:chevron-up" : "mdi:chevron-down"}></ha-icon>
      </button>`;
    const swapCls = this._swapToSet ? "to-set" : "to-now";
    // counting in: the number it ends on stands at once after the count – no digit rolling from what showed before
    if (sw !== undefined) ((this._shownSp = text), (this._fromSp = undefined));
    return html`<div
      class="frame surface dialcard stepper ${c.show_toggle === false ? "no-toggle" : ""} ${off ? "off" : ""} ${setting ? "setting" : ""} ${working ? "working" : ""}"
      style="--mode:${withAccent(undefined, MODE[st.state]?.color ?? "#2e9bd6")};--glow:${glow}"
    >
      ${this._under.canvas}
      <div class="dhead">
        <div class="dtxt">
          ${c.show_name === false ? nothing : html`<span class="dname">${name}</span>`}
          ${keyed(sub, html`<span class="dlabel ssub">${sub}${saving ? html`<i class="dots" aria-hidden="true"><b></b><b></b><b></b></i>` : nothing}</span>`)}
        </div>
        ${c.show_toggle === false ? nothing : glassSwitch({ on: !off, mat: togM, label: name, extra: "dtoggle", onClick: () => (haptic("light"), this._toggle()), onSettled: () => this._glass.refresh() })}
      </div>
      <i class="sglow" aria-hidden="true"></i>
      <div class="snum" aria-live="polite">
        ${this._swapOld !== undefined ? keyed(`o${this._swapKey}`, html`<span class="sbig sout ${swapCls}" aria-hidden="true">${this._swapOld}<span class="deg">°</span></span>`) : nothing}
        ${keyed(
          `n${this._swapKey}`,
          html`<span class="sbig ${this._swapOld !== undefined ? `sin ${swapCls}` : ""}"
            >${
              sw !== undefined && value !== undefined && Number.isFinite(value) && !off
                ? html`<span class="scount">${GlassThermostat._count(Math.max(min, value - 5), value, sw, text, lang, 1, 0)}</span>`
                : this._roll(text, value)
            }<span class="deg">°</span></span
          >`,
        )}
      </div>
      <div class="svbar ${barM?.cls ?? ""} ${sw !== undefined ? "sweep" : ""}" style="${barM ? `${barM.style};` : ""}--pct:${pct}">
        <i class="svfill" aria-hidden="true"></i>
        ${arrow(1)}${arrow(-1)}
      </div>
    </div>`;
  }

  private _dial() {
    const c = this._config;
    const hass = this._hass!;
    const st = hass.states[c.entity];
    if (!st) return html`<div class="frame surface dialcard"><span class="dname">${c.entity}?</span></div>`;
    const a = st.attributes;
    const lang = language(hass);
    const min = Number(a.min_temp ?? 7);
    const max = Number(a.max_temp ?? 35);
    const off = st.state === "off" || st.state === "unavailable";
    const target = this._dialDrag ?? this._pending ?? (a.temperature !== undefined && a.temperature !== null ? Number(a.temperature) : undefined);
    const shown = target === undefined ? undefined : this._sweep !== undefined ? min + (target - min) * this._sweep : target;
    const tempSt = c.temperature_entity ? hass.states[c.temperature_entity] : undefined;
    const now = c.temperature_entity ? parseFloat(tempSt?.state ?? "") : Number(a.current_temperature);
    const step = Number(a.target_temp_step ?? 0.5);
    const dec = step < 1 ? 1 : 0;
    const fmt = (v: number, d = dec) => new Intl.NumberFormat(lang, { minimumFractionDigits: d, maximumFractionDigits: d }).format(v);
    // the set point large: whole degrees without ".0" (21°), a half as 21.5°
    const big = (v: number) => new Intl.NumberFormat(lang, { minimumFractionDigits: 0, maximumFractionDigits: dec }).format(v);
    const f = shown === undefined ? 0 : Math.min(1, Math.max(0, (shown - min) / (max - min)));
    const R = 78;
    const [sx, sy] = GlassThermostat._at(ARC_FROM, R);
    const [ex, ey] = GlassThermostat._at(ARC_FROM + ARC_SPAN, R);
    const [vx, vy] = GlassThermostat._at(ARC_FROM + ARC_SPAN * f, R);
    const whole = `M ${sx} ${sy} A ${R} ${R} 0 1 1 ${ex} ${ey}`;
    const mid = (min + max) / 2;
    const [lx, ly] = GlassThermostat._at(ARC_FROM, R + 13);
    const [rx, ry] = GlassThermostat._at(ARC_FROM + ARC_SPAN, R + 13);
    const has = (a.hvac_modes ?? []) as string[];
    const modes = (c.modes?.length ? c.modes.filter((m) => has.includes(m)) : has).filter((m) => m !== "off" && MODE[m]).slice(0, 4);
    const name = c.name ?? a.friendly_name ?? c.entity;
    const togM = liqPart(c.toggle_glass, c.toggle_color);
    const lensM = liqPart(c.handle_glass, c.handle_color);
    const modeM = c.modes_glass || (c.modes_color && c.modes_color !== "none") ? liqPart(c.modes_glass ?? "frosted", c.modes_color) : undefined;
    return html`<div class="frame surface dialcard ${off ? "off" : ""}" style="--mode:${withAccent(undefined, MODE[st.state]?.color ?? "#2e9bd6")}">
      <div class="dhead">
        <div class="dtxt">${c.show_name === false ? nothing : html`<span class="dname">${name}</span>`} ${(c.label ?? GlassThermostat._doing(st, off)) ? html`<span class="dlabel">${c.label ?? GlassThermostat._doing(st, off)}</span>` : nothing}</div>
        ${this._under.canvas}${c.show_toggle === false ? nothing : glassSwitch({ on: !off, mat: togM, label: name, extra: "dtoggle", onClick: () => (haptic("light"), this._toggle()), onSettled: () => this._glass.refresh() })}
      </div>
      <div class="dialbox">
        <div class="dw">
            <svg
            class="dial ${this._dialDrag !== undefined ? "dragging" : ""}"
            viewBox="0 0 200 186"
            @pointerdown=${this._dialMove}
            @pointermove=${this._dialMove}
            @pointerup=${this._dialMove}
            @pointercancel=${this._dialMove}
          >
            <defs>
              <linearGradient id="dial-grad" x1="0" y1="0" x2="1" y2="0">${DIAL_STOPS.map(([at, col]) => svg`<stop offset=${at} stop-color=${col} />`)}</linearGradient>
            </defs>
            <path class="arc" d=${whole} stroke="url(#dial-grad)" />
            <circle class="inner" cx="100" cy="100" r="52" />
            <text class="tick" x="100" y=${100 - R - 11} text-anchor="middle">${fmt(mid, 0)}°</text>
            <text class="tick" x=${lx} y=${ly + 12} text-anchor="middle">${fmt(min, 0)}°</text>
            <text class="tick" x=${rx} y=${ry + 12} text-anchor="middle">${fmt(max, 0)}°</text>
            <text class="cap" x="100" y="80" text-anchor="middle">${off ? tr("Off") : tr("Set to")}</text>
            <text class="big" x="100" y="116" text-anchor="middle">
              ${shown === undefined ? "–" : this._sweep !== undefined ? GlassThermostat._count(min, target!, this._sweep, big(target!), lang, 1, 0) : big(shown)}°
            </text>
            ${Number.isFinite(now) ? svg`<text class="now" x="100" y="133" text-anchor="middle">${tr("Now")} ${fmt(now, 1)}°</text>` : nothing}
            ${shown !== undefined && !off ? svg`<circle class="knob" cx=${vx} cy=${vy} r="8" /><circle class="knobdot" cx=${vx} cy=${vy} r="4" />` : nothing}
          </svg>
          ${shown !== undefined && !off ? html`<i class="lens ${lensM.cls} ${this._dialDrag !== undefined ? "grab" : ""}" style="left:${vx / 2}%;top:${(vy / 186) * 100}%;${lensM.style ?? ""}" aria-hidden="true"><b></b></i>` : nothing}
        </div>
      </div>
      ${
        c.show_modes !== false && modes.length > 1
          ? html`<div class="dmodes">
              ${modes.map(
                (m) =>
                  html`<button
                    class="dmode ${st.state === m ? "cur" : (modeM?.cls ?? "")}"
                    style="--m:${withAccent(undefined, MODE[m].color)};${st.state === m ? "" : (modeM?.style ?? "")}"
                    @click=${() => (haptic("selection"), hass.callService("climate", "set_hvac_mode", { entity_id: c.entity, hvac_mode: m }))}
                  >
                    <ha-icon .icon=${MODE[m].icon}></ha-icon><span>${tr(MODE[m].label)}</span>
                  </button>`,
              )}
            </div>`
          : nothing
      }
    </div>`;
  }

  protected override render() {
    const c = this._config;
    const hass = this._hass;
    if (!c || !hass) return nothing;
    if (c.layout === "dial" && this._isClimate) return this._dial();
    if (c.layout === "stepper" && this._isClimate) return this._stepper();
    const st = hass.states[c.entity];
    const lang = language(hass);
    const fmt = new Intl.NumberFormat(lang, { minimumFractionDigits: c.precision ?? 1, maximumFractionDigits: c.precision ?? 1 });
    const climate = this._isClimate;
    const tempSt = c.temperature_entity ? hass.states[c.temperature_entity] : undefined;
    // a configured room sensor is the only source: missing / unavailable → no value at all
    const value = c.temperature_entity ? parseFloat(tempSt?.state ?? "") : climate ? Number(st?.attributes.current_temperature) : parseFloat(st?.state ?? "");
    const unit = (tempSt ?? (!climate ? st : undefined))?.attributes.unit_of_measurement ?? hass.config?.unit_system?.temperature ?? "°C";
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
      .dialbox {
        flex: 1;
        min-height: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        /* the dial sized by the room it has, both ways */
        container-type: size;
      }
      /* the dial and its handle's glass */
      .dw {
        /* as wide as fits the box's width and height (the viewBox's 200 × 186), centred */
        position: relative;
        width: min(100cqw, 320px, calc(100cqh * 200 / 186));
        aspect-ratio: 200 / 186;
        flex: none;
      }
      .dial {
        display: block;
        width: 100%;
        height: auto;
        aspect-ratio: 200 / 186;
        flex: none;
        /* not the tile ring's svg rule (absolute over the whole card) */
        position: static;
        inset: auto;
        touch-action: none;
        cursor: grab;
        overflow: visible;
      }
      .dial.dragging {
        cursor: grabbing;
      }
      .dial path {
        fill: none;
        stroke-linecap: round;
      }
      /* the arc: cool blue to warm, all along it */
      .dial .arc {
        stroke-width: 9;
        transition: opacity 0.3s ease;
      }
      .dialcard.off .arc {
        opacity: 0.3;
      }
      /* the middle: a hairline ring, the set point large inside it */
      .dial .inner {
        fill: none;
        stroke: color-mix(in srgb, var(--g-text) 14%, transparent);
        stroke-width: 0.8;
      }
      .dial text {
        fill: currentColor;
        font-family: inherit;
      }
      .dial .tick {
        font-size: 9px;
        /* its colour (a part's colour can set it): the text's fill follows it */
        color: var(--g-text-2);
      }
      .dial .cap {
        font-size: 6.5px;
        font-weight: 500;
        letter-spacing: 0.16em;
        text-transform: uppercase;
        /* its colour (a part's colour can set it): the text's fill follows it */
        color: var(--g-text-2);
      }
      .dial .big {
        font-family: var(--gt-number-font, ui-rounded, "SF Pro Rounded", system-ui, sans-serif);
        font-size: 40px;
        font-weight: var(--gt-number-weight, 300);
        letter-spacing: -0.05em;
        font-variant-numeric: tabular-nums;
      }
      .dial .now {
        font-size: 7.5px;
        /* its colour (a part's colour can set it): the text's fill follows it */
        color: var(--g-text-2);
      }
      .dial .knob {
        fill: #fff;
        stroke: color-mix(in srgb, var(--g-text) 12%, transparent);
        stroke-width: 0.8;
        filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.25));
      }
      .dial .knobdot {
        fill: var(--mode);
      }
      .dial .knob,
      .dial .knobdot {
        transition: opacity 0.2s ease;
      }
      /* held: the white handle gives way to a drop of liquid glass that swells up over the
         arc and bends it (the glass reads the arc painted under it), the mode's dot inside */
      .dial.dragging .knob,
      .dial.dragging .knobdot {
        opacity: 0;
      }
      .lens {
        position: absolute;
        z-index: 1;
        isolation: isolate;
        overflow: hidden;
        display: grid;
        place-items: center;
        width: 22px;
        height: 22px;
        margin: -11px 0 0 -11px;
        border-radius: 50%;
        pointer-events: none;
        opacity: 0;
        transition:
          width 0.45s cubic-bezier(0.34, 1.56, 0.64, 1),
          height 0.45s cubic-bezier(0.34, 1.56, 0.64, 1),
          margin 0.45s cubic-bezier(0.34, 1.56, 0.64, 1),
          opacity 0.2s ease;
        /* clear, by night too: the arc's own colours through it */
        --glass-liquid-dark: 0;
        --glass-liquid-blur: 0;
        --glass-liquid-tint: 0.06;
        --glass-liquid-edge-intensity: 0.1;
        --glass-liquid-edge-distance: 0.25;
        --glass-liquid-rim-intensity: 0.05;
        --glass-liquid-specular: 0.25;
        --glass-liquid-rim-light: 0.3;
        box-shadow: 0 3px 8px rgba(0, 0, 0, 0.16);
      }
      .lens:not(.lg-on):not(.own) {
        background: color-mix(in srgb, #fff 30%, transparent);
        -webkit-backdrop-filter: blur(2px) saturate(170%);
        backdrop-filter: blur(2px) saturate(170%);
        box-shadow:
          inset 0 0 0 1px rgba(255, 255, 255, 0.5),
          0 3px 8px rgba(0, 0, 0, 0.16);
      }
      .lens.grab {
        width: 36px;
        height: 36px;
        margin: -18px 0 0 -18px;
        opacity: 1;
        transition:
          width 0.45s cubic-bezier(0.34, 1.56, 0.64, 1),
          height 0.45s cubic-bezier(0.34, 1.56, 0.64, 1),
          margin 0.45s cubic-bezier(0.34, 1.56, 0.64, 1),
          opacity 0.12s ease;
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
        width: 10px;
        height: 10px;
        border-radius: 50%;
        background: var(--mode);
        box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.9);
      }
      /* ── stepper: one row – one number large in the card's middle (the room's / the set point),
            a glow of what it does behind it, ▲ / ▼ at the ends of a vertical liquid glass bar ── */
      /* (.frame's own padding comes later in the sheet: this one names both to win) – the
         switch's right edge and the bar's on one line, 18px in, as a tile's */
      .frame.stepper {
        position: relative;
        padding: 18px;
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
        font-size: max(28px, min(clamp(52px, 7.4vw, 80px), calc((var(--card-w, 1000px) - 118px) / 1.6)));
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
        font-size: 0.55em;
        margin-top: 0.12em;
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
        right: 18px;
        top: 62px;
        bottom: 18px;
        width: var(--glass-room-bar-height, 48px);
        isolation: isolate;
        overflow: hidden;
        border-radius: 999px;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        align-items: center;
        padding: 6px 0;
        box-sizing: border-box;
        color: var(--g-text);
      }
      /* no switch above it: the bar stands the card's whole height, the name keeps clear of it */
      .stepper.no-toggle .svbar {
        top: 18px;
      }
      .stepper.no-toggle .dhead {
        padding-right: calc(var(--glass-room-bar-height, 48px) + 10px);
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
          transform 0.15s ease,
          opacity 0.2s ease;
        --mdc-icon-size: 18px;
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
      .dmodes {
        display: grid;
        grid-auto-flow: column;
        grid-auto-columns: 1fr;
        gap: 10px;
      }
      .dmode {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 6px;
        min-height: 78px;
        padding: 12px 6px;
        border: 0;
        border-radius: 18px;
        cursor: pointer;
        color: inherit;
        font: 500 13px/1.1 inherit;
        position: relative;
        isolation: isolate;
        overflow: hidden;
        transition:
          background 0.3s ease,
          color 0.3s ease,
          transform 0.15s ease;
        -webkit-tap-highlight-color: transparent;
      }
      /* no material picked: a faint fill (modes_glass sets another; the current mode is in its colour) */
      .dmode:not(.own):not(.liq):not(.cur) {
        background: color-mix(in srgb, var(--g-text) 7%, transparent);
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.25);
      }
      .dmode ha-icon {
        --mdc-icon-size: 22px;
        display: flex;
      }
      /* a narrow card: the modes by their icons alone */
      :host([narrow]) .dmodes {
        gap: 6px;
      }
      :host([narrow]) .dmode {
        min-height: 48px;
        padding: 8px 2px;
      }
      :host([narrow]) .dmode span {
        display: none;
      }
      .dmode.cur {
        color: #fff;
        background: linear-gradient(170deg, color-mix(in srgb, var(--m) 88%, #fff 12%), var(--m));
        box-shadow:
          0 6px 16px color-mix(in srgb, var(--m) 35%, transparent),
          inset 0 1px 0 rgba(255, 255, 255, 0.35);
      }
      .dmode:active {
        transform: scale(0.96);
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
        background: var(--glass-home-fill, linear-gradient(var(--glass-home-surface, rgba(246, 246, 248, 0.8)), var(--glass-home-surface, rgba(246, 246, 248, 0.8)))) !important;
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
