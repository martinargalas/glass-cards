import { locale, tr } from "../i18n";
import { css, html, nothing, svg } from "lit";
import { GlassElement } from "../core/glass-element";
import { LiquidController } from "../core/liquid";
import type { BaseCardConfig, HassEntity } from "../core/types";
import { registerCard } from "../core/registry";
import { makeEditor } from "../editor/editor";
import { gasBoilerSpec } from "../editor/specs";
import { cssColor } from "../core/colors";
import { matTint, type Material } from "../core/materials";
import { HEAT_PUMP_PARTS } from "../core/card-parts";
import { surface } from "../core/styles";

/**
 * Gas boiler (custom): visual inspired by glass-heat-pump, adapted to a gas boiler.
 * No fake pump/flow/pressure signals. Only real entities configured.
 */
type Role =
  | "boiler_switch" | "blocked" | "manual_hold"
  | "outside" | "indoor"
  | "demand" | "pump"
  | "gas_m3_total" | "gas_kwh_total"
  | "gas_m3_day" | "gas_kwh_day" | "gas_m3_month" | "gas_kwh_month"
  | "gas_cost_day" | "gas_cost_month" | "runtime_today" | "runtime_month";

interface GasBoilerConfig extends BaseCardConfig {
  name?: string;
  entities?: Partial<Record<Role, string>>;
  show_animation?: boolean;
  show_modes?: boolean;
  show_gas?: boolean;
  modes_glass?: Material;
  modes_color?: string;
  active_glass?: Material;
  active_color?: string;
  buttons_glass?: Material;
  buttons_color?: string;
  outside_color?: string;
  heating_color?: string;
  gas_color?: string;
  idle_color?: string;
}

const BLUE = "#0084FF";
const ORANGE = "#ff9500";
const GREY = "rgba(160, 160, 165, 0.78)";

const W = 300; const H = 96; const R = 22; const Y = 34;
const OUT: [number, number] = [30, Y];
const BO: [number, number] = [120, Y];
const HOME: [number, number] = [210, Y];
const GAS: [number, number] = [274, Y];
const PATHS = {
  out: `M${OUT[0] + R + 2},${Y} L${BO[0] - R - 2},${Y}`,
  heat: `M${BO[0] + R + 2},${Y} L${HOME[0] - R - 2},${Y}`,
  gas: `M${BO[0]},${Y + R + 2} L${BO[0]},${H - 22} Q${BO[0]},${H - 10} ${BO[0] + 12},${H - 10} L${GAS[0] - 12},${H - 10} Q${GAS[0]},${H - 10} ${GAS[0]},${H - 22} L${GAS[0]},${Y + R + 2}`,
};
const LEN = { out: BO[0] - OUT[0] - 2 * R - 4, heat: HOME[0] - BO[0] - 2 * R - 4, gas: GAS[0] - BO[0] + 2 * (H - 10 - Y - R) };
const SPEED = 40; const TAIL = 34; const N_TAIL = 20;

const MODES = ["off", "comfort", "home", "sleep"] as const;
const MODE_LABELS: Record<string, string> = { off: "Off", comfort: "Comfort", home: "Home", sleep: "Sleep" };

class GlassGasBoiler extends GlassElement<GasBoilerConfig> {
  static override sidebarCapable = true;
  constructor() { super(); new LiquidController(this, ".frame"); }
  static override parts = HEAT_PUMP_PARTS;
  static getConfigElement() { return makeEditor(gasBoilerSpec); }
  static getStubConfig() { return { entities: { boiler_switch: "switch.shellycaldera", outside: "sensor.avamet_temperatura", indoor: "sensor.temperatura_media_de_casa" } }; }
  private _ids: Partial<Record<Role, string>> = {};

  protected override validateConfig(c: GasBoilerConfig) {
    if (!c.entities) throw new Error("Set `entities`");
    return c;
  }
  private _resolve() { this._ids = { ...(this._config?.entities ?? {}) }; }
  protected watchedEntities() { this._resolve(); return Object.values(this._ids).filter(Boolean) as string[]; }

  private _st(role: Role): HassEntity | undefined { const id = this._ids[role]; return id ? this._hass?.states[id] : undefined; }
  private _num(role: Role): number | undefined { const v = parseFloat(this._st(role)?.state ?? ""); return Number.isNaN(v) ? undefined : v; }
  private _on(role: Role): boolean { return ["on", "true", "heat", "heating"].includes(String(this._st(role)?.state ?? "").toLowerCase()); }

  private _beam(path: string, len: number, color: string, filterId: string) {
    const dur = len / SPEED;
    const tailDur = Math.min((TAIL * dur) / len, dur * 0.6);
    const step = tailDur / N_TAIL;
    const op = `offset-path:path('${path}');animation-duration:${dur.toFixed(2)}s;`;
    const delay = (s: number) => `animation-delay:${(-tailDur + s * step).toFixed(3)}s;`;
    return svg`
      <g filter="url(#${filterId}-t)">
        ${Array.from({ length: N_TAIL }, (_, s) => {
          const r = (2.4 - (s * 2.0) / (N_TAIL - 1)).toFixed(2);
          const o = (0.85 * Math.pow(1 - s / N_TAIL, 0.55)).toFixed(3);
          return svg`<ellipse class="beam" rx=${r} ry=${r} fill=${color} fill-opacity=${o} style="${op}${delay(s + 1)}"></ellipse>`;
        })}
      </g>
      <ellipse class="beam" rx="7" ry="2.5" fill=${color} filter="url(#${filterId}-h)" style="${op}${delay(0)}"></ellipse>
      <ellipse class="beam" rx="3.5" ry="1.2" fill="url(#${filterId}-c)" filter="url(#${filterId}-w)" style="${op}${delay(0)}transform:translateX(3.5px);"></ellipse>`;
  }

  private _node(at: [number, number], color: string | undefined, icon: string, value: string, label: string, cls = "") {
    const lit = !!color;
    return html`<div class="node ${lit ? "lit" : ""} ${cls}" style="left:${(at[0] / W) * 100}%;top:${(at[1] / H) * 100}%;--c:${color ?? `var(--hp-idle, ${GREY})`}" title=${label}>
      <ha-icon .icon=${icon}></ha-icon>
      ${value ? html`<span class="nval">${value}</span>` : nothing}
    </div>`;
  }

  protected override render() {
    const c = this._config; const hass = this._hass;
    if (!c || !hass) return nothing;
    const fmt = (v: number | undefined, d = 1) => (v === undefined ? "–" : v.toLocaleString(locale(), { maximumFractionDigits: d, minimumFractionDigits: 0 }));
    const boilerOn = this._on("boiler_switch");
    const demandOn = this._on("demand");
    const blocked = this._on("blocked");
    const hold = this._on("manual_hold");
    const pumpKnown = !!this._st("pump");
    const pumpOn = pumpKnown ? this._on("pump") : false;
    const anim = c.show_animation !== false;
    const col = (v: string | undefined, def: string) => (v && v !== "none" ? (cssColor(v) ?? def) : def);
    const OUTC = col(c.outside_color, BLUE);
    const HEATC = col(c.heating_color, ORANGE);
    const GASC = col(c.gas_color, "#f5a623");
    const uid = "gb";

    const outV = this._num("outside");
    const inV = this._num("indoor");

    const scheme = html`<div class="scheme">
      <svg viewBox="0 0 ${W} ${H}" aria-hidden="true">
        <defs>
          <filter id="${uid}-h" x="-300%" y="-300%" width="700%" height="700%"><feGaussianBlur stdDeviation="8" result="b1"></feGaussianBlur><feGaussianBlur in="SourceGraphic" stdDeviation="2.5" result="b2"></feGaussianBlur><feMerge><feMergeNode in="b1"></feMergeNode><feMergeNode in="b2"></feMergeNode><feMergeNode in="SourceGraphic"></feMergeNode></feMerge></filter>
          <filter id="${uid}-w" x="-300%" y="-300%" width="700%" height="700%"><feGaussianBlur stdDeviation="3.5" result="b"></feGaussianBlur><feMerge><feMergeNode in="b"></feMergeNode><feMergeNode in="SourceGraphic"></feMergeNode></feMerge></filter>
          <filter id="${uid}-t" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="1.5"></feGaussianBlur></filter>
          <linearGradient id="${uid}-c" gradientUnits="objectBoundingBox" x1="0" y1="0.5" x2="1" y2="0.5"><stop offset="0%" stop-color="white" stop-opacity="0"></stop><stop offset="50%" stop-color="white" stop-opacity="0.35"></stop><stop offset="100%" stop-color="white" stop-opacity="1"></stop></linearGradient>
        </defs>
        <path class="pipe" d=${PATHS.out}></path>
        <path class="pipe" d=${PATHS.heat}></path>
        <path class="pipe" d=${PATHS.gas}></path>
        ${anim && boilerOn ? this._beam(PATHS.out, LEN.out, OUTC, uid) : nothing}
        ${anim && boilerOn && demandOn ? this._beam(PATHS.heat, LEN.heat, HEATC, uid) : nothing}
        ${anim && boilerOn ? this._beam(PATHS.gas, LEN.gas, GASC, uid) : nothing}
      </svg>
      ${this._node(OUT, boilerOn ? OUTC : undefined, "mdi:weather-partly-cloudy", outV !== undefined ? `${fmt(outV)}°` : "", tr("Outside temperature"))}
      ${this._node(BO, boilerOn ? HEATC : undefined, "mdi:fire", "", tr(boilerOn ? "Boiler: on (relay)" : "Boiler: off"), boilerOn ? "pulse" : "")}
      ${this._node(HOME, boilerOn && demandOn ? HEATC : undefined, "mdi:home-thermometer-outline", inV !== undefined ? `${fmt(inV)}°` : "", tr("Indoor average temperature"), boilerOn && demandOn ? "pulse" : "")}
      ${this._node(GAS, boilerOn ? GASC : undefined, "mdi:gas-burner", this._num("gas_m3_day") !== undefined ? `${fmt(this._num("gas_m3_day"), 2)}m³` : "", tr("Gas day (m³)"))}
    </div>`;

    const chips: unknown[] = [];
    if (blocked) chips.push(html`<span class="chip warn"><ha-icon icon="mdi:hand-back-right-off"></ha-icon>${tr("Manual block")}</span>`);
    if (hold) chips.push(html`<span class="chip"><ha-icon icon="mdi:account-wrench"></ha-icon>${tr("Manual hold")}</span>`);
    if (demandOn) chips.push(html`<span class="chip hot"><ha-icon icon="mdi:radiator"></ha-icon>${tr("Heat demand")}</span>`);
    else chips.push(html`<span class="chip"><ha-icon icon="mdi:radiator-off"></ha-icon>${tr("No demand")}</span>`);
    if (pumpKnown) chips.push(html`<span class="chip ${pumpOn ? "hot" : ""}"><ha-icon icon="mdi:pump"></ha-icon>${tr(pumpOn ? "Pump on" : "Pump off")}</span>`);
    else chips.push(html`<span class="chip muted"><ha-icon icon="mdi:help-circle-outline"></ha-icon>${tr("Pump: unknown")}</span>`);

    const mat = (m: Material | undefined, color: string | undefined, def: Material | undefined) => {
      const use = m ?? (color ? def : undefined);
      return use ? { cls: `mat mat-${use}`, style: matTint(color) } : { cls: "", style: "" };
    };
    const track = mat(c.modes_glass, c.modes_color, "flat");
    const act = mat(c.active_glass, c.active_color, "dark");

    // Modes are display-only placeholders (no service calls / no automations)
    const mode = c.show_modes !== false ? html`<div class="row modes-row">
      <div class=${`seg wide ${track.cls}`} style=${track.style} title=${tr("Planned modes (not connected yet)")}>
        ${MODES.map((m) => html`<button class="segb ${m === "off" ? `cur ${act.cls}` : "disabled"}" style=${m === "off" ? act.style : ""} disabled aria-disabled="true" title=${tr("Mode not connected (visual only)")}>
          ${tr(MODE_LABELS[m])}
        </button>`)}
      </div>
      <span class="mode-note">${tr("modes not connected")}</span>
    </div>` : nothing;

    const gas = c.show_gas !== false ? html`<div class="gas">
      <div class="gas-head"><ha-icon icon="mdi:counter"></ha-icon><span>${tr("Gas meter")}</span></div>
      <div class="gas-period">
        <div class="gas-period-title">${tr("Today")}</div>
        <div class="gas-grid">
          ${this._st("gas_m3_day") ? html`<div class="gk"><span class="k">m³</span><span class="v">${fmt(this._num("gas_m3_day"), 2)}</span></div>` : nothing}
          ${this._st("gas_kwh_day") ? html`<div class="gk"><span class="k">kWh</span><span class="v">${fmt(this._num("gas_kwh_day"), 2)}</span></div>` : nothing}
          ${this._st("gas_cost_day") ? html`<div class="gk"><span class="k">${tr("Cost")}</span><span class="v">${fmt(this._num("gas_cost_day"), 2)}<small> €</small></span></div>` : nothing}
          ${this._st("runtime_today") ? html`<div class="gk"><span class="k">${tr("Runtime")}</span><span class="v">${fmt(this._num("runtime_today"), 2)}<small> h</small></span></div>` : nothing}
        </div>
      </div>
      <div class="gas-period">
        <div class="gas-period-title">${tr("Month")}</div>
        <div class="gas-grid">
          ${this._st("gas_m3_month") ? html`<div class="gk"><span class="k">m³</span><span class="v">${fmt(this._num("gas_m3_month"), 2)}</span></div>` : nothing}
          ${this._st("gas_kwh_month") ? html`<div class="gk"><span class="k">kWh</span><span class="v">${fmt(this._num("gas_kwh_month"), 1)}</span></div>` : nothing}
          ${this._st("gas_cost_month") ? html`<div class="gk"><span class="k">${tr("Cost")}</span><span class="v">${fmt(this._num("gas_cost_month"), 2)}<small> €</small></span></div>` : nothing}
          ${this._st("runtime_month") ? html`<div class="gk"><span class="k">${tr("Runtime")}</span><span class="v">${fmt(this._num("runtime_month"), 2)}<small> h</small></span></div>` : nothing}
        </div>
      </div>
    </div>` : nothing;

    const nodeVars = `${c.idle_color && c.idle_color !== "none" ? `--hp-idle:${cssColor(c.idle_color)};` : ""}`;
    return html`<div class="frame ${anim ? "" : "still"} ${this.tile}" style=${nodeVars}>
      ${c.name ? html`<div class="title">${c.name}</div>` : nothing}
      ${scheme}
      ${chips.length ? html`<div class="chips">${chips}</div>` : nothing}
      ${mode !== nothing ? html`<div class="rows">${mode}</div>` : nothing}
      ${gas}
    </div>`;
  }

  static override styles = [GlassElement.styles, surface, css`
    :host{display:block}
    .frame{display:flex;flex-direction:column;gap:10px;color:var(--g-text)}
    .title{font-size:15px;font-weight:600;padding:0 4px}
    .scheme{position:relative;width:100%;max-width:420px;align-self:center;aspect-ratio:${W}/${H};--n:${22}px}
    .scheme svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
    .pipe{fill:none;stroke:rgba(140,140,150,.22);stroke-width:2.5;stroke-linecap:round}
    .beam{offset-rotate:auto;animation:beam linear infinite}
    @keyframes beam{from{offset-distance:0%}to{offset-distance:100%}}
    .node{position:absolute;transform:translate(-50%,-50%);width:calc(var(--n)*2);height:calc(var(--n)*2);border-radius:50%;display:flex;align-items:center;justify-content:center;color:rgba(255,255,255,.45);background:rgba(120,120,130,.18);border:1px solid rgba(255,255,255,.1);box-shadow:inset 0 1px 0 rgba(255,255,255,.18);transition:color .35s,background .35s,box-shadow .35s}
    .node ha-icon{--mdc-icon-size:18px}
    .node.lit{color:var(--c);background:rgba(var(--glass-rgb),.08);border-color:color-mix(in srgb,var(--c) 35%, transparent);box-shadow:0 0 0 2px color-mix(in srgb,var(--c) 10%, transparent),0 6px 18px color-mix(in srgb,var(--c) 28%, transparent)}
    .node.pulse{animation:nodePulse 2.2s ease-in-out infinite}
    @keyframes nodePulse{0%,100%{box-shadow:0 0 0 2px color-mix(in srgb,var(--c) 10%, transparent),0 6px 18px color-mix(in srgb,var(--c) 28%, transparent)}50%{box-shadow:0 0 0 5px color-mix(in srgb,var(--c) 6%, transparent),0 10px 28px color-mix(in srgb,var(--c) 42%, transparent)}}
    .nval{position:absolute;top:calc(100% + 2px);left:50%;transform:translateX(-50%);font-size:11px;font-weight:700;font-variant-numeric:tabular-nums;color:var(--g-text);white-space:nowrap;text-shadow:0 1px 4px rgba(0,0,0,.35)}
    .chips{display:flex;flex-wrap:wrap;gap:6px;padding:0 2px}
    .chip{display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:600;padding:4px 10px;border-radius:999px;background:rgba(var(--glass-rgb),.08);color:var(--g-text-muted)}
    .chip ha-icon{--mdc-icon-size:14px}
    .chip.warn{color:#ff9f0a;background:rgba(255,159,10,.12)}
    .chip.hot{color:#ff9500;background:rgba(255,149,0,.12)}
    .chip.muted{opacity:.85}
    .rows{display:flex;flex-direction:column;gap:8px}
    .row{display:flex;align-items:center;gap:10px;min-width:0}
    .modes-row{flex-direction:column;align-items:stretch}
    .mode-note{font-size:10px;color:var(--g-text-muted);padding:0 4px}
    .seg{display:flex;gap:2px;padding:3px;border-radius:999px;background:rgba(120,120,128,.16);min-width:0;overflow:hidden}
    .seg.wide{width:100%}
    .segb{flex:1 1 0;min-width:0;border:0;background:transparent;color:var(--g-text-muted);font:inherit;font-size:12px;font-weight:600;padding:7px 10px;border-radius:999px;cursor:default;white-space:nowrap}
    .segb.cur{color:#fff;background:rgba(120,120,130,.55);box-shadow:0 1px 3px rgba(0,0,0,.18)}
    .segb.disabled{opacity:.75}
    .gas{display:flex;flex-direction:column;gap:10px;padding:10px 4px 0;border-top:1px solid rgba(255,255,255,.08)}
    .gas-period{display:flex;flex-direction:column;gap:5px}
    .gas-period-title{font-size:11px;font-weight:700;color:var(--g-text-muted);text-transform:uppercase;letter-spacing:.03em}
    .gas-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
    .gas-head{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600}
    .gas-head ha-icon{--mdc-icon-size:16px;color:var(--g-text-muted)}
    .gas-sub{font-size:11px;font-weight:500;color:var(--g-text-muted);margin-left:auto}
    .gas-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
    .gk{display:flex;flex-direction:column;gap:2px;min-width:0}
    .k{font-size:10px;color:var(--g-text-muted);text-transform:uppercase;letter-spacing:.02em}
    .v{font-size:14px;font-weight:700;font-variant-numeric:tabular-nums}
    .v small{font-size:10px;font-weight:600;color:var(--g-text-muted)}
    .gas-note{font-size:10px;color:var(--g-text-muted);line-height:1.35}
    .still .beam,.still .node.pulse{animation:none}
    @media (max-width:420px){.gas-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
  `];
}

declare global { interface HTMLElementTagNameMap { "glass-gas-boiler": GlassGasBoiler; } }
registerCard("glass-gas-boiler", GlassGasBoiler, { name: "Gas boiler", description: "Gas boiler status, demand and gas counter (no fake pump/flow signals)" });
