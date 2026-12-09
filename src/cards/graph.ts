import { tr } from "../i18n";
import { act } from "../core/materials";
import { css, html, nothing, svg, type PropertyValues } from "lit";
import { GlassElement } from "../core/glass-element";
import type { BaseCardConfig, HomeAssistant } from "../core/types";
import { registerCard } from "../core/registry";
import { makeEditor } from "../editor/editor";
import { graphSpec } from "../editor/specs";
import { surface } from "../core/styles";
import { LiquidController } from "../core/liquid";
import { UnderCanvas, surfaceColor } from "../core/under-canvas";
import { haptic } from "../core/actions";
import { cssColor } from "../core/colors";
import { language } from "../core/settings";
import { liqPart, materials, type Material } from "../core/materials";
import { curveAt, fetchHistory, resample, smoothPath, stateValue, type Point } from "../core/history";
import { GRAPH_PARTS } from "../core/card-parts";

/**
 * A graph of a few sensors' last hours, one at a time: their names as tabs at the top right – a
 * switch's look, on: its glass track in the accent, its white knob behind the one shown –, the line and its soft fill in the accent colour, the time under it –
 * the PM2.5, CO₂ and humidity of a room, say. A finger (or the pointer) on it shows the value then.
 *
 *   type: custom:glass-graph
 *   entities:
 *     - sensor.office_pm2_5
 *     - entity: sensor.office_co2
 *       name: CO₂
 *   hours: 24              # how far back (default 24)
 *   title: Office          # the line under the name; default the sensor's own name
 *   color: "#5fb3a6"       # the line (default the dashboard's accent); per entity `color` too
 *   smoothing: 1           # 0 – every step as it was … 12 – very calm
 *   tabs_glass: liquid-gl  # the tabs' track (core/materials), tabs_color tints it
 */
interface GraphEntity {
  entity: string;
  name?: string;
  color?: string;
}

interface GraphConfig extends BaseCardConfig {
  entities: (GraphEntity | string)[];
  hours?: number;
  title?: string;
  color?: string;
  smoothing?: number;
  tabs_glass?: Material;
  tabs_color?: string;
  /** the tabs' knob slides to the one picked (default on) */
  animate_tabs?: boolean;
}

const STEPS = 96;

/** Short names of the usual sensors (the tabs are small). */
const SHORT: [RegExp, string][] = [
  [/pm_?2[._]?5|pm25/i, "PM2.5"],
  [/pm_?10/i, "PM10"],
  [/carbon_?dioxide|co2/i, "CO₂"],
  [/volatile|\bvoc\b|_voc/i, "VOC"],
];

class GlassGraph extends GlassElement<GraphConfig> {
  static override parts = GRAPH_PARTS;
  static getConfigElement() {
    return makeEditor(graphSpec);
  }

  static getStubConfig(hass: HomeAssistant) {
    const ids = Object.values(hass.states)
      .filter((s) => s.entity_id.startsWith("sensor.") && s.attributes.state_class === "measurement")
      .slice(0, 3)
      .map((s) => s.entity_id);
    return { entities: ids };
  }

  private _list: GraphEntity[] = [];
  private _sel = 0;
  private _series: Record<string, Point[]> = {};
  private _fetchedAt = 0;
  private _loading = false;
  private _hover?: number;
  private _glass: LiquidController;
  private _under = new UnderCanvas();
  private _painted = "";

  constructor() {
    super();
    new LiquidController(this, ".frame");
    this._glass = new LiquidController(this, ".tabs.liq", undefined, undefined, () => this._under.canvas);
  }

  protected override validateConfig(c: GraphConfig) {
    this._list = (c.entities ?? []).map((e) => (typeof e === "string" ? { entity: e } : e)).filter((e) => e?.entity);
    if (!this._list.length) throw new Error("`entities` – at least one sensor – is required");
    if (this._sel >= this._list.length) this._sel = 0;
    this._fetchedAt = 0;
    return c;
  }

  protected watchedEntities() {
    return this._list.map((e) => e.entity);
  }

  private _name(e: GraphEntity) {
    const st = this._hass?.states[e.entity];
    if (e.name) return e.name;
    const short = SHORT.find(([re]) => re.test(e.entity));
    if (short) return short[1];
    const dc = st?.attributes.device_class;
    if (dc === "humidity") return tr("Humidity");
    if (dc === "temperature") return tr("Temperature");
    return String(st?.attributes.friendly_name ?? e.entity);
  }

  /** History once, then again every ten minutes; live states are added in between. */
  private _ensureHistory() {
    const hass = this._hass;
    if (!hass || !this._config || this._loading || Date.now() - this._fetchedAt < 10 * 60 * 1000) return;
    this._loading = true;
    fetchHistory(
      hass,
      this._list.map((e) => e.entity),
      this._config.hours ?? 24,
    )
      .then((res) => {
        this._series = res;
        this._fetchedAt = Date.now();
        this.requestUpdate();
      })
      .finally(() => (this._loading = false));
  }

  protected override hassChanged(hass: HomeAssistant) {
    for (const e of this._list) {
      const st = hass.states[e.entity];
      const s = this._series[e.entity];
      if (!st || !s) continue;
      const v = stateValue(st.state);
      const t = Date.parse(st.last_updated);
      if (!Number.isNaN(v) && (!s.length || s[s.length - 1].t < t)) s.push({ t, v });
    }
    this._ensureHistory();
  }

  override connectedCallback() {
    super.connectedCallback();
    this._ensureHistory();
  }

  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    this.toggleAttribute("no-tab-anim", this._config?.animate_tabs === false);
    this._placeKnob();
    requestAnimationFrame(() => this._paintUnder());
  }

  /** The knob behind the tab shown – it slides there, as a switch's does. */
  private _placeKnob() {
    const tabs = this.shadowRoot?.querySelector<HTMLElement>(".tabs");
    const on = tabs?.querySelector<HTMLElement>(".tab.on");
    if (!tabs || !on) return;
    tabs.style.setProperty("--kx", `${on.offsetLeft}px`);
    tabs.style.setProperty("--kw", `${on.offsetWidth}px`);
  }

  /** What the shown tab's liquid glass bends: the card's own colour. */
  private _paintUnder() {
    const frame = this.shadowRoot?.querySelector<HTMLElement>(".frame");
    if (!frame) return;
    const col = surfaceColor(frame);
    const key = `${frame.offsetWidth}x${frame.offsetHeight}|${col}|${this._sel}`;
    if (key === this._painted) return;
    this._painted = key;
    if (this._under.paint(frame, [col])) this._glass.refresh();
  }

  private _pick(i: number) {
    if (i === this._sel) return;
    haptic("selection");
    this._sel = i;
    this._hover = undefined;
    this.requestUpdate();
  }

  private _track(e: PointerEvent) {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    this._hover = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    this.requestUpdate();
  }

  private _leave = () => {
    this._hover = undefined;
    this.requestUpdate();
  };

  protected override render() {
    const c = this._config;
    const hass = this._hass;
    if (!c || !hass) return nothing;
    const lang = language(hass);
    const cur = this._list[this._sel] ?? this._list[0];
    const st = hass.states[cur.entity];
    const unit = String(st?.attributes.unit_of_measurement ?? "");
    const hours = c.hours ?? 24;
    const end = Date.now();
    const start = end - hours * 3600 * 1000;
    const sm = Math.max(0, Math.min(12, Math.round(c.smoothing ?? 1)));
    const vals = resample(this._series[cur.entity] ?? [], start, end, STEPS, sm);
    const nums = vals.filter((v): v is number => v !== undefined);
    let lo = 0;
    let hi = 1;
    if (nums.length) {
      const mn = Math.min(...nums);
      const mx = Math.max(...nums);
      const span = Math.max(mx - mn, Math.abs(mx) * 0.05, 1);
      lo = mn - span * 0.12;
      hi = mx + span * 0.15;
    }
    const d = smoothPath(vals, lo, hi);
    const color = cssColor(cur.color) ?? cssColor(c.color);
    const digits = (x: number) => (Math.abs(x) >= 100 ? 0 : 1);
    const num = (x: number) => new Intl.NumberFormat(lang, { maximumFractionDigits: digits(x) }).format(x);
    const nowV = parseFloat(st?.state ?? "");
    // the finger on it: the hour there and its value
    const HOUR = 3600 * 1000;
    const at = this._hover !== undefined ? Math.min(end, Math.max(start, Math.round((start + this._hover * (end - start)) / HOUR) * HOUR)) : undefined;
    const f = at !== undefined ? (at - start) / (end - start) : undefined;
    const hv = f !== undefined && d ? curveAt(vals, f) : undefined;
    const time = (t: number) => new Intl.DateTimeFormat(lang, { hour: "numeric", minute: "2-digit" }).format(new Date(t));
    const day = (t: number) => {
      const dt = new Date(t);
      const today = new Date(end).toDateString() === dt.toDateString();
      return today ? time(t) : `${time(t)} ${new Intl.DateTimeFormat(lang, { weekday: "short" }).format(dt)}`;
    };
    const sub =
      hv !== undefined
        ? `${num(hv)}${unit ? ` ${unit}` : ""} · ${day(at!)}`
        : [c.title ?? st?.attributes.friendly_name, Number.isFinite(nowV) ? `${num(nowV)}${unit ? ` ${unit}` : ""}` : undefined].filter(Boolean).join(" · ");
    const tabM = act(liqPart(c.tabs_glass, c.tabs_color), c, "tabs");
    return html`<div class="frame surface" style=${color ? `--g-graph:${color}` : ""}>
      ${this._under.canvas}
      <div class="head">
        <div class="htxt">
          <span class="name">${this._name(cur)}${html`<span class="span">, ${tr("last {n} hours", { n: hours })}</span>`}</span>
          <span class="sub">${sub}</span>
        </div>
        ${this._list.length > 1
          ? html`<div class="tabs ${tabM.cls}" style=${tabM.style} role="tablist">
              <i class="knob" aria-hidden="true"></i>
              ${this._list.map(
                (e, i) =>
                  html`<button class="tab ${i === this._sel ? "on" : ""}" role="tab" aria-selected=${i === this._sel ? "true" : "false"} @click=${() => this._pick(i)}>
                    ${this._name(e)}
                  </button>`,
              )}
            </div>`
          : nothing}
      </div>
      <div class="graph" @pointermove=${this._track} @pointerdown=${this._track} @pointerleave=${this._leave}>
        <div class="plot">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="gfill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color="currentColor" stop-opacity="0.32"></stop>
              <stop offset="0.75" stop-color="currentColor" stop-opacity="0.08"></stop>
              <stop offset="1" stop-color="currentColor" stop-opacity="0"></stop>
            </linearGradient>
          </defs>
          ${d ? svg`<path class="area" d=${`${d}L100,100L0,100Z`}></path>` : nothing}
          ${f !== undefined ? svg`<line class="cursor" x1=${f * 100} x2=${f * 100} y1="0" y2="100"></line>` : nothing}
        </svg>
        ${d ? html`<svg class="lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="line" d=${d}></path></svg>` : nothing}
        </div>
        ${hv !== undefined ? html`<i class="marker" style="left:${f! * 100}%;top:${100 - ((hv - lo) / (hi - lo)) * 100}%"></i>` : nothing}
        ${!d ? html`<span class="empty">${this._loading || !this._fetchedAt ? "" : tr("No data")}</span>` : nothing}
      </div>
      <div class="axis">
        <span>${day(start)}</span>
        <span>${time(start + (end - start) / 2)}</span>
        <span>${tr("Now")}</span>
      </div>
    </div>`;
  }

  override getCardSize() {
    return 4;
  }

  static override styles = [
    GlassElement.styles,
    surface,
    css`
      :host {
        display: block;
        height: 100%;
        container-type: inline-size;
      }
      .frame {
        position: relative;
        isolation: isolate;
        box-sizing: border-box;
        height: 100%;
        min-height: 200px;
        padding: 18px 18px 14px;
        border-radius: var(--g-radius-lg);
        display: flex;
        flex-direction: column;
        gap: 10px;
        --g-graph-c: var(--g-graph, var(--glass-accent, #5fb3a6));
      }
      .head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        min-width: 0;
      }
      .htxt {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      .name {
        font-size: 17px;
        font-weight: 600;
        line-height: 1.2;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .name .span {
        font-weight: 500;
      }
      .sub {
        font-size: 13px;
        color: var(--g-text-2);
        font-variant-numeric: tabular-nums;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      /* the tabs: a switch's look – its glass track (in the accent, as a switch on), its white knob behind the one shown */
      .tabs {
        position: relative;
        isolation: isolate;
        flex: none;
        display: flex;
        padding: 3px;
        border-radius: 999px;
        overflow: hidden;
      }
      .tabs:not(.liq):not(.own) {
        background: color-mix(in srgb, var(--g-text) 18%, transparent);
        box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.15);
      }
      .tabs.liq {
        background: color-mix(in srgb, #fff 22%, transparent);
        -webkit-backdrop-filter: blur(12px) saturate(160%);
        backdrop-filter: blur(12px) saturate(160%);
        box-shadow:
          inset 0 0 0 1px rgba(255, 255, 255, 0.35),
          inset 0 1px 0 rgba(255, 255, 255, 0.5),
          0 1px 3px rgba(0, 0, 0, 0.08);
      }
      /* as the thermostat's switch, on: the accent shining through the glass (the WebGL glass's tint), the knob white */
      .tabs.liq {
        --mat-tint: color-mix(in srgb, var(--g-graph-c) 68%, transparent);
        --mat-tinted: 1;
        background: color-mix(in srgb, var(--g-graph-c) 72%, transparent);
      }
      .tabs.own {
        --mat-tint: color-mix(in srgb, var(--g-graph-c) 70%, transparent);
        --mat-tinted: 1;
      }
      .tabs.liq .tab:not(.on),
      .tabs.own .tab:not(.on),
      :host([dark]) .tabs.liq .tab:not(.on) {
        color: rgba(255, 255, 255, 0.95);
      }
      .tabs.liq.lg-on {
        background: transparent;
        -webkit-backdrop-filter: none !important;
        backdrop-filter: none !important;
      }
      .tabs canvas.lg {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        border-radius: inherit;
        z-index: -2;
        pointer-events: none;
      }
      .knob {
        position: absolute;
        top: 3px;
        bottom: 3px;
        left: 0;
        width: var(--kw, 0);
        transform: translateX(var(--kx, 0));
        border-radius: 999px;
        background: #fff;
        box-shadow: 0 1px 4px rgba(0, 0, 0, 0.3);
        z-index: -1;
        transition:
          transform 0.35s cubic-bezier(0.34, 1.3, 0.64, 1),
          width 0.35s cubic-bezier(0.34, 1.3, 0.64, 1);
      }
      :host([no-tab-anim]) .knob {
        transition: none;
      }
      :host([dark]) .knob {
        background: var(--glass-toggle-knob-night, #d4d4d8);
      }
      .tab {
        position: relative;
        height: 24px;
        padding: 0 12px;
        border: 0;
        border-radius: 999px;
        background: none;
        color: color-mix(in srgb, var(--g-text) 70%, transparent);
        font: inherit;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
        white-space: nowrap;
        -webkit-tap-highlight-color: transparent;
        transition: color 0.2s ease;
      }
      :host([dark]) .tab {
        color: rgba(255, 255, 255, 0.78);
      }
      /* on the knob: dark, as a switch's I / O */
      .tab.on,
      :host([dark]) .tab.on {
        color: #1c1c1e;
      }
      /* the line and its fill fade in at the start and out at the end (as the thermostat's graph – on a wide card no more than its 32 px) */
      .plot {
        position: absolute;
        inset: 0;
        -webkit-mask-image: linear-gradient(90deg, transparent, #000 min(12%, 32px), #000 max(88%, 100% - 32px), transparent);
        mask-image: linear-gradient(90deg, transparent, #000 min(12%, 32px), #000 max(88%, 100% - 32px), transparent);
      }
      .graph {
        position: relative;
        flex: 1;
        min-height: 60px;
        margin: 0 -18px;
        color: var(--g-graph-c);
        touch-action: pan-y;
        cursor: crosshair;
      }
      .graph svg {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        overflow: visible;
      }
      .area {
        fill: url(#gfill);
      }
      .line {
        fill: none;
        stroke: currentColor;
        stroke-width: 2.5px;
        stroke-linecap: round;
        stroke-linejoin: round;
        vector-effect: non-scaling-stroke;
      }
      .cursor {
        stroke: var(--g-text-2);
        stroke-opacity: 0.5;
        stroke-width: 1px;
        stroke-dasharray: 3 3;
        vector-effect: non-scaling-stroke;
      }
      .marker {
        position: absolute;
        width: 10px;
        height: 10px;
        margin: -7px 0 0 -7px;
        border-radius: 50%;
        background: currentColor;
        border: 2px solid #fff;
        box-shadow:
          0 0 8px color-mix(in srgb, currentColor 70%, transparent),
          0 1px 3px rgba(0, 0, 0, 0.2);
        pointer-events: none;
      }
      .empty {
        position: absolute;
        inset: 0;
        display: grid;
        place-items: center;
        font-size: 13px;
        color: var(--g-text-2);
      }
      .axis {
        display: flex;
        justify-content: space-between;
        font-size: 11px;
        font-weight: 500;
        color: var(--g-text-2);
        font-variant-numeric: tabular-nums;
      }
      /* narrow: the tabs under the name, the hours' words go */
      @container (max-width: 420px) {
        .head {
          flex-direction: column;
        }
        .name .span {
          display: none;
        }
      }
    `,
    materials,
  ];
}

registerCard("glass-graph", GlassGraph, {
  name: "Glass – graph",
  description: "A few sensors' last hours, one at a time – their names as tabs, the line in the accent colour.",
});
