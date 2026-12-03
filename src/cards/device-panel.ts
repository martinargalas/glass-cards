import { css, html, LitElement, nothing, svg, type PropertyValues } from "lit";
import type { BaseCardConfig, HomeAssistant } from "../core/types";
import { registerCard } from "../core/registry";
import { fetchHistory, resample } from "../core/history";
import { glassSwitch, glassSwitchStyles } from "../core/glass-switch";
import { haptic } from "../core/actions";
import { locale, tr } from "../i18n";

/**
 * A device's side panel (a server's, a PC's): what a tile keeps off itself. Pills of its state at
 * the top, a graph of the last hours per reading, bars of how full it is, its switches – in the
 * panel's ink, the dashboard's accent (--glass-accent, else the tile's colour) for the lines and fills.
 *
 *   panel:
 *     type: custom:glass-device-panel
 *     pills:  [{ entity: sensor.mac_mini_uptime, name: Uptime, icon: mdi:clock-outline }]
 *     charts: [{ entity: sensor.mac_mini_cpu, name: CPU, hours: 24 }]
 *     meters: [{ entity: sensor.mac_mini_disk, name: Disk, icon: mdi:harddisk, max: 100 }]
 *     switches: [{ entity: switch.gaming_pc, name: Power }]
 */
interface Item {
  entity: string;
  name?: string;
  icon?: string;
}
interface ChartItem extends Item {
  hours?: number;
  color?: string;
  /** the graph's floor and top (default: from the values; 0 – 100 for a %) */
  min?: number;
  max?: number;
}
interface MeterItem extends Item {
  max?: number;
}
interface DevicePanelConfig extends BaseCardConfig {
  pills?: (string | Item)[];
  charts?: (string | ChartItem)[];
  meters?: (string | MeterItem)[];
  switches?: (string | Item)[];
}

const item = <T extends Item>(x: string | T): T => (typeof x === "string" ? ({ entity: x } as T) : x);
const STEPS = 48;
const W = 300;
const H = 72;

class GlassDevicePanel extends LitElement {
  static override properties = { hass: { attribute: false }, _series: { state: true } };
  declare hass?: HomeAssistant;
  declare _series: Record<string, (number | undefined)[]>;
  private _c: DevicePanelConfig = { type: "" };
  private _fetched = 0;

  constructor() {
    super();
    this._series = {};
  }

  setConfig(c: DevicePanelConfig) {
    this._c = c;
    this._fetched = 0;
  }

  protected override willUpdate(changed: PropertyValues) {
    // the graphs' past: once, then every few minutes (the states between come with hass)
    if (changed.has("hass") && this.hass && Date.now() - this._fetched > 5 * 60000) {
      this._fetched = Date.now();
      void this._load();
    }
  }

  private async _load() {
    const charts = (this._c.charts ?? []).map((x) => item<ChartItem>(x));
    const byHours = new Map<number, string[]>();
    for (const ch of charts) byHours.set(ch.hours ?? 24, [...(byHours.get(ch.hours ?? 24) ?? []), ch.entity]);
    const out: Record<string, (number | undefined)[]> = {};
    const end = Date.now();
    for (const [hours, ids] of byHours) {
      const res = await fetchHistory(this.hass!, ids, hours);
      for (const id of ids) out[`${id}|${hours}`] = resample(res[id] ?? [], end - hours * 3600000, end, STEPS, 1);
    }
    this._series = out;
  }

  private _st(id: string) {
    return this.hass?.states[id];
  }

  /** A state as people read it: the number in the user's format with its unit, else HA's own words. */
  private _fmt(id: string) {
    const st = this._st(id);
    if (!st) return "–";
    const n = Number(st.state);
    const unit = st.attributes.unit_of_measurement ?? "";
    if (st.state !== "" && Number.isFinite(n)) return `${n.toLocaleString(locale(), { maximumFractionDigits: Math.abs(n) < 10 ? 1 : 0 })}${unit ? ` ${unit}` : ""}`;
    return this.hass?.formatEntityState?.(st) ?? st.state;
  }

  private _name(x: Item) {
    return x.name ?? this._st(x.entity)?.attributes.friendly_name ?? x.entity;
  }

  private _pill(x: Item) {
    return html`<div class="pill">
      ${x.icon ? html`<ha-icon .icon=${x.icon}></ha-icon>` : nothing}
      <span class="pv">${this._fmt(x.entity)}</span>
      <span class="pn">${this._name(x)}</span>
    </div>`;
  }

  private _chart(x: ChartItem) {
    const st = this._st(x.entity);
    const unit = st?.attributes.unit_of_measurement ?? "";
    const hours = x.hours ?? 24;
    const vals = this._series[`${x.entity}|${hours}`] ?? [];
    const nums = vals.filter((v): v is number => v !== undefined);
    const pct = unit === "%";
    let lo = x.min ?? (pct ? 0 : Math.min(...nums));
    // a % graph from zero to a little over its peak (a CPU at 12 % would be a flat line on 0–100)
    let hi = x.max ?? (pct ? Math.min(100, Math.max(10, Math.max(...nums) * 1.25)) : Math.max(...nums));
    if (!Number.isFinite(lo) || !Number.isFinite(hi)) (lo = 0), (hi = 1);
    if (hi - lo < 1e-6) (hi += 1), (lo = Math.max(0, lo - 1));
    // some air above the line, the floor at its lowest (or zero)
    const top = hi + (hi - lo) * 0.12;
    const bottom = x.min ?? (pct ? 0 : lo - (hi - lo) * 0.15);
    const y = (v: number) => H - 4 - ((v - bottom) / (top - bottom || 1)) * (H - 8);
    const pts = vals.map((v, i) => (v === undefined ? undefined : ([(i / (STEPS - 1)) * W, y(v)] as const))).filter((p): p is readonly [number, number] => !!p);
    // a smooth line through the points (Catmull-Rom as Béziers)
    let d = "";
    pts.forEach(([px, py], i) => {
      if (!i) return void (d = `M${px.toFixed(1)},${py.toFixed(1)}`);
      const p0 = pts[i - 2] ?? pts[i - 1];
      const p1 = pts[i - 1];
      const p3 = pts[i + 1] ?? [px, py];
      const c1 = [p1[0] + (px - p0[0]) / 6, p1[1] + (py - p0[1]) / 6];
      const c2 = [px - (p3[0] - p1[0]) / 6, py - (p3[1] - p1[1]) / 6];
      d += `C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${px.toFixed(1)},${py.toFixed(1)}`;
    });
    const area = pts.length ? `${d}L${pts[pts.length - 1][0].toFixed(1)},${H}L${pts[0][0].toFixed(1)},${H}Z` : "";
    const peak = nums.length ? Math.max(...nums) : undefined;
    const avg = nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : undefined;
    const f = (v: number | undefined) => (v === undefined ? "–" : `${v.toLocaleString(locale(), { maximumFractionDigits: Math.abs(v) < 10 ? 1 : 0 })}${unit ? ` ${unit}` : ""}`);
    const gid = `g${x.entity.replace(/\W/g, "")}`;
    const last = pts[pts.length - 1];
    return html`<section class="chart" style=${x.color ? `--line:${x.color}` : ""}>
      <div class="ch">
        <span class="cn">${x.icon ? html`<ha-icon .icon=${x.icon}></ha-icon>` : nothing}${this._name(x)}</span>
        <span class="cv">${this._fmt(x.entity)}</span>
      </div>
      <div class="plot">
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id=${gid} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="var(--line)" stop-opacity="0.32"></stop>
            <stop offset="1" stop-color="var(--line)" stop-opacity="0"></stop>
          </linearGradient>
        </defs>
        ${area ? svg`<path d=${area} fill="url(#${gid})"></path><path class="ln" d=${d}></path>` : nothing}
      </svg>
      ${last ? html`<i class="now" style="left:${(last[0] / W) * 100}%;top:${(last[1] / H) * 100}%"></i>` : nothing}
      </div>
      <div class="cf">
        <span>${tr("{n} h", { n: hours })}</span>
        <span>${tr("Avg")} <b>${f(avg)}</b> · ${tr("Peak")} <b>${f(peak)}</b></span>
      </div>
    </section>`;
  }

  private _meter(x: MeterItem) {
    const st = this._st(x.entity);
    const n = Number(st?.state);
    const f = Number.isFinite(n) ? Math.min(1, Math.max(0, n / (x.max ?? 100))) : 0;
    return html`<div class="meter">
      <div class="mh">
        <span class="mn">${x.icon ? html`<ha-icon .icon=${x.icon}></ha-icon>` : nothing}${this._name(x)}</span>
        <span class="mv">${this._fmt(x.entity)}</span>
      </div>
      <div class="track"><i style="width:${f * 100}%"></i></div>
    </div>`;
  }

  private _switch(x: Item) {
    const on = this._st(x.entity)?.state === "on";
    return html`<div class="row">
      <span class="mn">${x.icon ? html`<ha-icon .icon=${x.icon}></ha-icon>` : nothing}${this._name(x)}</span>
      ${glassSwitch({
        on,
        mat: { cls: "", style: "" },
        label: this._name(x),
        onClick: () => {
          haptic("light");
          this.hass?.callService("homeassistant", on ? "turn_off" : "turn_on", { entity_id: x.entity });
        },
      })}
    </div>`;
  }

  protected override render() {
    if (!this.hass) return nothing;
    const c = this._c;
    const pills = (c.pills ?? []).map((x) => item<Item>(x));
    const charts = (c.charts ?? []).map((x) => item<ChartItem>(x));
    const meters = (c.meters ?? []).map((x) => item<MeterItem>(x));
    const switches = (c.switches ?? []).map((x) => item<Item>(x));
    return html`
      ${switches.length ? html`<div class="group">${switches.map((x) => this._switch(x))}</div>` : nothing}
      ${pills.length ? html`<div class="pills">${pills.map((x) => this._pill(x))}</div>` : nothing}
      ${charts.map((x) => this._chart(x))}
      ${meters.length ? html`<div class="group">${meters.map((x) => this._meter(x))}</div>` : nothing}
    `;
  }

  static override styles = [
    glassSwitchStyles,
    css`
      :host {
        display: flex;
        flex-direction: column;
        gap: 14px;
        color: inherit;
        --line: var(--glass-accent, var(--accent, #0a84ff));
        --gsw-on: var(--line);
        --well: color-mix(in srgb, currentColor 7%, transparent);
      }
      ha-icon {
        --mdc-icon-size: 16px;
        display: flex;
        opacity: 0.7;
      }
      /* the state at a glance: capsules that wrap */
      .pills {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .pill {
        display: inline-flex;
        align-items: baseline;
        gap: 6px;
        padding: 8px 14px;
        border-radius: 999px;
        background: var(--well);
        box-shadow: inset 0 0 0 0.5px color-mix(in srgb, currentColor 10%, transparent);
        white-space: nowrap;
      }
      .pill ha-icon {
        align-self: center;
      }
      .pv {
        font-size: 14px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      .pn {
        font-size: 12px;
        opacity: 0.6;
      }
      /* a reading over the last hours: its value now, a soft line with a fill fading down */
      .chart {
        position: relative;
        padding: 14px 16px 12px;
        border-radius: 22px;
        background: var(--well);
      }
      .ch,
      .mh,
      .row,
      .cf {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .cn,
      .mn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 13px;
        font-weight: 600;
        opacity: 0.85;
      }
      .cv {
        font-size: 22px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        letter-spacing: -0.01em;
      }
      .plot {
        position: relative;
        margin: 10px 0 6px;
      }
      svg {
        display: block;
        width: 100%;
        height: 72px;
        overflow: visible;
      }
      .ln {
        fill: none;
        stroke: var(--line);
        stroke-width: 2;
        stroke-linecap: round;
        stroke-linejoin: round;
        vector-effect: non-scaling-stroke;
      }
      /* where it is now: a dot at the line's end */
      .now {
        position: absolute;
        width: 9px;
        height: 9px;
        margin: -4.5px 0 0 -4.5px;
        border-radius: 50%;
        background: var(--line);
        box-shadow: 0 0 0 3px color-mix(in srgb, var(--line) 25%, transparent);
        pointer-events: none;
      }
      .cf {
        font-size: 11px;
        opacity: 0.6;
        font-variant-numeric: tabular-nums;
      }
      .cf b {
        font-weight: 600;
      }
      /* how full: a name, the value, a thin track */
      .group {
        display: flex;
        flex-direction: column;
        gap: 14px;
        padding: 14px 16px;
        border-radius: 22px;
        background: var(--well);
      }
      .mv {
        font-size: 13px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      .track {
        height: 6px;
        margin-top: 8px;
        border-radius: 3px;
        background: color-mix(in srgb, currentColor 10%, transparent);
        overflow: hidden;
      }
      .track i {
        display: block;
        height: 100%;
        border-radius: inherit;
        background: linear-gradient(90deg, color-mix(in srgb, var(--line) 70%, #fff), var(--line));
      }
    `,
  ];
}

registerCard("glass-device-panel", GlassDevicePanel, {
  name: "Glass – device panel",
  description: "A device's side panel: state pills, graphs of the last hours, fill bars and switches.",
});
