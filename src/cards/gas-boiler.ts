import { locale, tr } from "../i18n";
import { css, html, nothing, svg, type PropertyValues } from "lit";
import { GlassElement } from "../core/glass-element";
import { LiquidController } from "../core/liquid";
import type { BaseCardConfig, HassEntity } from "../core/types";
import { registerCard } from "../core/registry";
import { cardEditor } from "../editor/lazy";
import { haptic } from "../core/actions";
import { cssColor } from "../core/colors";
import { matTint, type Material } from "../core/materials";
import { GAS_BOILER_PARTS } from "../core/card-parts";
import { surface } from "../core/styles";

/**
 * Gas boiler, drawn as the heat pump is: gas → the boiler → the circulation pump → the house.
 * The scheme alone says what goes on: what runs is lit, what flows has a beam. Gas used and
 * its cost over time belong to a status bar of their own under it.
 *
 *   type: custom:glass-gas-boiler
 *   entities:                              # all optional: what has no entity is left out
 *     boiler: switch.boiler                # on while the boiler burns
 *     gas: sensor.gas_today                # the number in the gas node, in the sensor's own unit
 *     pump: binary_sensor.circulation_pump
 *     demand: binary_sensor.heating_demand # the house asks for heat: a ring until it flows
 *     indoor: sensor.indoor_temperature
 *     blocked: input_boolean.boiler_block  # a badge on the boiler
 *     manual_hold: input_boolean.boiler_hold
 *     dhw: sensor.hot_water_temperature    # hot water: a branch of its own under the row
 *     dhw_active: binary_sensor.hot_water  # on while the boiler heats the water
 *     outside: sensor.outdoor_temperature  # weather compensation: what the boiler goes by, over it
 *     mode: input_select.heating_mode      # or a select, or a climate (off / presets); none: no modes
 *   modes_style: dropdown                  # buttons / dropdown; unset: buttons, a drop-down from five modes on
 */
type Role = "boiler" | "gas" | "pump" | "demand" | "indoor" | "blocked" | "manual_hold" | "dhw" | "dhw_active" | "outside" | "mode";

interface GasBoilerConfig extends BaseCardConfig {
  name?: string;
  entities?: Partial<Record<Role, string>>;
  show_animation?: boolean;
  show_modes?: boolean;
  /** the modes as buttons or a drop-down – unset: buttons, a drop-down from five modes on */
  modes_style?: "buttons" | "dropdown";
  modes_glass?: Material;
  modes_color?: string;
  active_glass?: Material;
  active_color?: string;
  gas_color?: string;
  heating_color?: string;
  dhw_color?: string;
  idle_color?: string;
}

const GAS = "#0084FF";
const ORANGE = "#ff9500";
const GREY = "rgba(160, 160, 165, 0.78)";
// (confort: the Spanish and French spelling, as an input_select may have it)
const PRESETS: Record<string, string> = { comfort: "Comfort", confort: "Comfort", home: "Home", sleep: "Sleep", eco: "Eco", away: "Away" };

const W = 300;
const R = 22;
/** the pump is a small disc on the heating pipe once the hot water takes the end of the row */
const RP = 13;
const SPEED = 40;
const TAIL = 34;
const N_TAIL = 20;

class GlassGasBoiler extends GlassElement<GasBoilerConfig> {
  static override sidebarCapable = true;
  constructor() {
    super();
    new LiquidController(this, ".frame");
  }
  static override parts = GAS_BOILER_PARTS;
  static getConfigElement() {
    return cardEditor("gasBoilerSpec");
  }
  static getStubConfig() {
    return { entities: {} };
  }

  protected override validateConfig(c: GasBoilerConfig) {
    if (!c.entities) throw new Error("Set `entities`");
    return c;
  }
  protected watchedEntities() {
    return Object.values(this._config?.entities ?? {}).filter(Boolean) as string[];
  }
  private _st(role: Role): HassEntity | undefined {
    const id = this._config?.entities?.[role];
    return id ? this._hass?.states[id] : undefined;
  }
  private _on(role: Role): boolean {
    return ["on", "true", "heat", "heating"].includes(String(this._st(role)?.state).toLowerCase());
  }
  /** A sensor's number with its own unit. */
  private _val(role: Role, unit?: string): string {
    const st = this._st(role);
    const v = parseFloat(st?.state ?? "");
    if (Number.isNaN(v)) return "";
    return `${v.toLocaleString(locale(), { maximumFractionDigits: 1 })}${unit ?? ` ${st!.attributes.unit_of_measurement ?? ""}`}`;
  }

  /** One beam (head, white core, fading tail) along a pipe, like the energy card's laser. */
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

  private _node(at: [number, number], H: number, color: string | undefined, icon: string, value: string, label: string, cls = "") {
    const lit = !!color;
    return html`<div
      class="node ${lit ? "lit" : ""} ${cls}"
      style="left:${(at[0] / W) * 100}%;top:${(at[1] / H) * 100}%;--c:${color ?? `var(--hp-idle, ${GREY})`}"
      title=${label}
    >
      <ha-icon .icon=${icon}></ha-icon>
      ${value ? html`<span class="nval">${value}</span>` : nothing}
    </div>`;
  }

  /** the modes' drop-down: open, and where (in the top layer, over any clipping glass) */
  private _menu?: { top: number; right: number };
  private _outside = (e: Event) => {
    if (!e.composedPath().includes(this)) this._toggle(false);
  };
  private _toggle(open: boolean) {
    const r = this.renderRoot.querySelector(".drop")?.getBoundingClientRect();
    this._menu = open && r ? { top: r.bottom + 8, right: window.innerWidth - r.right } : undefined;
    document[this._menu ? "addEventListener" : "removeEventListener"]("pointerdown", this._outside, true);
    this.requestUpdate();
  }
  override disconnectedCallback() {
    super.disconnectedCallback();
    this._toggle(false);
  }
  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    const menu = this.renderRoot.querySelector<HTMLElement>(".menu");
    if (menu?.showPopover && !menu.matches(":popover-open")) menu.showPopover();
  }

  /** The heating modes: the options of an input_select / select, or a climate's off and presets. */
  private _modes(track: { cls: string; style: string }, act: { cls: string; style: string }) {
    const c = this._config!;
    const st = this._st("mode");
    if (!st) return nothing;
    const entity_id = c.entities!.mode!;
    const domain = entity_id.split(".")[0];
    const isClimate = domain === "climate";
    const hvac = (st.attributes.hvac_modes ?? []) as string[];
    const first = hvac.find((m) => m !== "off");
    const on = !isClimate || st.state !== "off";
    const options = ((isClimate ? st.attributes.preset_modes : st.attributes.options) ?? []) as string[];
    const current = isClimate ? (on ? st.attributes.preset_mode : undefined) : st.state;
    const call = (d: string, s: string, data: Record<string, unknown>) => this._hass?.callService(d, s, { entity_id, ...data });
    // a known mode in the user's language, a shouted one (NORMAL) in plain letters
    const name = (o: string) => {
      const known = PRESETS[o.toLowerCase()];
      return known ? tr(known) : o.length > 3 && o === o.toUpperCase() ? o[0] + o.slice(1).toLowerCase() : o;
    };
    const pick = async (o: string) => {
      haptic("selection");
      if (!isClimate) return void call(domain, "select_option", { option: o });
      if (!on) await call("climate", "set_hvac_mode", { hvac_mode: first });
      call("climate", "set_preset_mode", { preset_mode: o });
    };
    const power = isClimate && hvac.includes("off");
    const toggle = () => call("climate", "set_hvac_mode", { hvac_mode: on ? "off" : first });
    if (!options.length && !power) return nothing;

    if ((c.modes_style ?? (options.length > 4 ? "dropdown" : "buttons")) === "dropdown") {
      const open = this._menu;
      const items = [...(power ? [{ label: tr("Off"), cur: !on, run: () => call("climate", "set_hvac_mode", { hvac_mode: "off" }) }] : []), ...options.map((o) => ({ label: name(o), cur: current === o, run: () => pick(o) }))];
      return html`<div class="row">
        <span class="lbl">${tr("Mode")}</span>
        <button class="drop ${act.cls} ${open ? "open" : ""}" style=${act.style} aria-haspopup="listbox" aria-expanded=${open ? "true" : "false"} @click=${() => (haptic("selection"), this._toggle(!open))}>
          <span>${items.find((i) => i.cur)?.label ?? "–"}</span><ha-icon class="chev" icon="mdi:chevron-down"></ha-icon>
        </button>
        ${open
          ? html`<div class="menu" role="listbox" popover="manual" style="top:${open.top}px;right:${open.right}px">
              ${items.map(
                (i) => html`<button role="option" aria-selected=${i.cur ? "true" : "false"} class=${i.cur ? "cur" : ""} @click=${() => (i.run(), this._toggle(false))}>
                  <span>${i.label}</span>${i.cur ? html`<ha-icon icon="mdi:check"></ha-icon>` : nothing}
                </button>`,
              )}
            </div>`
          : nothing}
      </div>`;
    }
    return html`<div class="seg wide ${track.cls}" style=${track.style}>
      ${power
        ? html`<button class="segb power ${on ? "" : `cur ${act.cls}`}" style=${on ? "" : act.style} aria-label=${tr("Heating")} @click=${toggle}><ha-icon icon="mdi:power"></ha-icon></button>`
        : nothing}
      ${options.map((o) => html`<button class="segb ${current === o ? `cur ${act.cls}` : ""}" style=${current === o ? act.style : ""} @click=${() => pick(o)}>${name(o)}</button>`)}
    </div>`;
  }

  protected override render() {
    const c = this._config;
    const hass = this._hass;
    if (!c || !hass) return nothing;
    const col = (v: string | undefined, def: string) => (v && v !== "none" ? (cssColor(v) ?? def) : def);
    const GASC = col(c.gas_color, GAS);
    const HEATC = col(c.heating_color, ORANGE);
    const DHWC = col(c.dhw_color, ORANGE);
    const anim = c.show_animation !== false;
    const uid = "gb";

    const burning = this._on("boiler");
    const demand = this._on("demand");
    const hasPump = !!this._st("pump");
    const hasWater = !!this._st("dhw") || !!this._st("dhw_active");
    const toWater = this._on("dhw_active");
    // heat reaches the house while the pump runs; without a pump sensor, while the boiler burns for it
    const flowing = !toWater && (hasPump ? this._on("pump") : burning && (!this._st("demand") || demand));

    // ── where things are: one row, the outside temperature over the boiler, the hot water on an arc under it ──
    const outside = this._val("outside", "°");
    const Y = outside ? 64 : 34;
    const H = Y + (hasWater ? 62 : 34);
    const small = hasPump && hasWater;
    const n = small ? 4 : 3 + (hasPump || hasWater ? 1 : 0);
    const X = small ? [26, 100, 206, 274] : Array.from({ length: n }, (_, i) => 26 + (i * (W - 52)) / (n - 1));
    const BOILER = X[1];
    const HOUSE = hasWater ? X[2] : X[n - 1];
    const PUMP = small ? (BOILER + HOUSE) / 2 : X[2];
    const WATER = X[n - 1];
    const rp = small ? RP : R;
    const at = (x: number): [number, number] => [x, Y];
    const straight = (a: number, ra: number, b: number, rb: number) => ({ d: `M${a + ra + 2},${Y} L${b - rb - 2},${Y}`, len: b - a - ra - rb - 4 });
    const pipes = [
      { ...straight(X[0], R, BOILER, R), on: burning, color: GASC },
      ...(hasPump
        ? [
            { ...straight(BOILER, R, PUMP, rp), on: flowing, color: HEATC },
            { ...straight(PUMP, rp, HOUSE, R), on: flowing, color: HEATC },
          ]
        : [{ ...straight(BOILER, R, HOUSE, R), on: flowing, color: HEATC }]),
      ...(hasWater
        ? [
            {
              d: `M${BOILER},${Y + R + 2} L${BOILER},${Y + 40} Q${BOILER},${Y + 52} ${BOILER + 12},${Y + 52} L${WATER - 12},${Y + 52} Q${WATER},${Y + 52} ${WATER},${Y + 40} L${WATER},${Y + R + 2}`,
              len: WATER - BOILER + 2 * (52 - R),
              on: toWater,
              color: DHWC,
            },
          ]
        : []),
    ];
    const badge = (cls: string, icon: string, label: string) =>
      html`<span class="badge ${cls}" style="left:${((BOILER + R * 0.72) / W) * 100}%;top:${((Y - R * 0.72) / H) * 100}%" title=${label}><ha-icon .icon=${icon}></ha-icon></span>`;
    const node = (x: number, color: string | undefined, icon: string, value: string, label: string, cls = "") => this._node(at(x), H, color, icon, value, label, cls);

    const scheme = html`<div class="scheme" style="aspect-ratio:${W} / ${H}">
      <svg viewBox="0 0 ${W} ${H}" aria-hidden="true">
        <defs>
          <filter id="${uid}-h" x="-300%" y="-300%" width="700%" height="700%">
            <feGaussianBlur stdDeviation="8" result="b1"></feGaussianBlur>
            <feGaussianBlur in="SourceGraphic" stdDeviation="2.5" result="b2"></feGaussianBlur>
            <feMerge><feMergeNode in="b1"></feMergeNode><feMergeNode in="b2"></feMergeNode><feMergeNode in="SourceGraphic"></feMergeNode></feMerge>
          </filter>
          <filter id="${uid}-w" x="-300%" y="-300%" width="700%" height="700%">
            <feGaussianBlur stdDeviation="3.5" result="b"></feGaussianBlur>
            <feMerge><feMergeNode in="b"></feMergeNode><feMergeNode in="SourceGraphic"></feMergeNode></feMerge>
          </filter>
          <filter id="${uid}-t" x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="1.5"></feGaussianBlur>
          </filter>
          <linearGradient id="${uid}-c" gradientUnits="objectBoundingBox" x1="0" y1="0.5" x2="1" y2="0.5">
            <stop offset="0%" stop-color="white" stop-opacity="0"></stop>
            <stop offset="50%" stop-color="white" stop-opacity="0.35"></stop>
            <stop offset="100%" stop-color="white" stop-opacity="1"></stop>
          </linearGradient>
        </defs>
        ${outside ? svg`<path class="signal" d="M${BOILER},25 L${BOILER},${Y - R - 3}"></path>` : nothing}
        ${pipes.map((p) => svg`<path class="pipe" d=${p.d}></path>`)}
        ${pipes.map((p) => (anim && p.on ? this._beam(p.d, p.len, p.color, uid) : nothing))}
      </svg>
      ${outside
        ? html`<span class="outside" style="left:${(BOILER / W) * 100}%;top:${(13 / H) * 100}%" title=${tr("Outside")}><ha-icon icon="mdi:weather-partly-cloudy"></ha-icon>${outside}</span>`
        : nothing}
      ${node(X[0], burning ? GASC : undefined, "mdi:meter-gas", this._val("gas"), tr("Gas"))}
      ${node(BOILER, burning ? HEATC : undefined, "mdi:fire", "", tr("Gas boiler"), burning ? "pulse" : "")}
      ${hasPump ? node(PUMP, flowing ? HEATC : undefined, "mdi:pump", "", tr("Circulation pump"), `${flowing && anim ? "spin" : ""} ${small ? "small" : ""}`) : nothing}
      <div style="display:contents;--ask:${HEATC}">
        ${node(HOUSE, flowing ? HEATC : undefined, "mdi:home-thermometer-outline", this._val("indoor", "°"), tr("Indoor"), flowing ? "pulse" : demand ? "asks" : "")}
      </div>
      ${hasWater ? node(WATER, toWater ? DHWC : undefined, "mdi:water-boiler", this._val("dhw", "°"), tr("Hot water"), toWater ? "pulse" : "") : nothing}
      ${this._on("blocked") ? badge("block", "mdi:lock", tr("Manual block")) : this._on("manual_hold") ? badge("hold", "mdi:hand-back-right", tr("Manual hold")) : nothing}
    </div>`;

    const mat = (m: Material | undefined, color: string | undefined, def: Material) => {
      const use = m ?? (color ? def : undefined);
      return use ? { cls: `mat mat-${use}`, style: matTint(color) } : { cls: "", style: "" };
    };
    const track = mat(c.modes_glass, c.modes_color, "flat");
    const act = mat(c.active_glass, c.active_color, "dark");
    const modes = c.show_modes === false ? nothing : this._modes(track, act);

    const idle = c.idle_color && c.idle_color !== "none" ? `--hp-idle:${cssColor(c.idle_color)};` : "";
    return html`<div class="frame ${anim ? "" : "still"} ${this.tile}" style=${idle}>${c.name ? html`<div class="title">${c.name}</div>` : nothing} ${scheme} ${modes}</div>`;
  }

  static override styles = [
    GlassElement.styles,
    surface,
    css`
      :host {
        display: block;
      }
      .frame {
        display: flex;
        flex-direction: column;
        gap: 14px;
        color: var(--g-text);
      }
      /* in an Apple Home panel: its own text colours – the frame draws no surface that would bring them */
      :host([glass="home"]) .frame {
        --g-text: var(--glass-home-text, #1c1c1e);
        --g-text-2: var(--glass-home-text-2, rgba(60, 60, 67, 0.68));
      }
      .title {
        font-size: 15px;
        font-weight: 600;
        padding: 0 4px;
      }
      /* ── the scheme: SVG pipes and beams, HTML nodes on top ── */
      .scheme {
        position: relative;
        width: 100%;
        max-width: var(--glass-gas-boiler-scheme, 360px);
        margin: 0 auto;
      }
      svg {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        overflow: visible;
      }
      .pipe {
        fill: none;
        stroke: color-mix(in srgb, var(--g-text) 14%, transparent);
        stroke-width: 2;
        stroke-linecap: round;
      }
      /* what the boiler goes by, not a flow: a thin dashed line */
      .signal {
        fill: none;
        stroke: color-mix(in srgb, var(--g-text) 32%, transparent);
        stroke-width: 1.5;
        stroke-linecap: round;
        stroke-dasharray: 0.1 4;
      }
      .outside {
        position: absolute;
        transform: translate(-50%, -50%);
        display: flex;
        align-items: center;
        gap: 5px;
        font-size: 13px;
        font-weight: 600;
        white-space: nowrap;
      }
      .outside ha-icon {
        --mdc-icon-size: 17px;
        display: flex;
        color: var(--g-text-2);
      }
      .node.small {
        width: ${((2 * RP) / W) * 100}%;
      }
      .node.small ha-icon {
        --mdc-icon-size: 15px;
      }
      @keyframes beam {
        0% {
          offset-distance: 0%;
          opacity: 0;
        }
        8% {
          offset-distance: 8%;
          opacity: 1;
        }
        92% {
          offset-distance: 92%;
          opacity: 1;
        }
        100% {
          offset-distance: 100%;
          opacity: 0;
        }
      }
      .beam {
        offset-distance: 0%;
        offset-rotate: auto;
        transform-box: fill-box;
        transform-origin: center;
        animation: beam linear infinite;
      }
      @media (prefers-reduced-motion: reduce) {
        .beam {
          animation: none;
          opacity: 0;
        }
      }
      /* a node: a full colour disc in a soft halo (the energy card's), grey while idle */
      .node {
        position: absolute;
        width: ${((2 * R) / W) * 100}%;
        aspect-ratio: 1;
        transform: translate(-50%, -50%);
        border-radius: 50%;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 1px;
        background: var(--c);
        box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.2);
        color: var(--hp-icon, #fff);
        transition:
          background 0.5s ease,
          box-shadow 0.5s ease;
      }
      /* lit: a soft halo of the node's colour that slowly breathes (the energy card's glow,
         no ring – the ring there shows shares, which this scheme has none of) */
      .node.lit {
        box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.35);
      }
      .node::before {
        content: "";
        position: absolute;
        inset: -32%;
        z-index: -1;
        border-radius: 50%;
        background: radial-gradient(
          circle closest-side,
          color-mix(in srgb, var(--c) 45%, transparent) 55%,
          color-mix(in srgb, var(--c) 18%, transparent) 75%,
          transparent 100%
        );
        filter: blur(2px);
        opacity: 0;
        transition: opacity 0.5s ease;
        pointer-events: none;
      }
      .node.lit::before {
        opacity: 0.85;
        animation: hp-glow 6s ease-in-out infinite;
      }
      @keyframes hp-glow {
        0%,
        100% {
          opacity: 0.75;
        }
        50% {
          opacity: 1;
        }
      }
      /* what the heat goes to right now (heating / hot water): a deeper breath */
      .node.lit.pulse::before {
        animation: hp-glow-strong 4.5s ease-in-out infinite;
      }
      @keyframes hp-glow-strong {
        0%,
        100% {
          opacity: 0.6;
          transform: scale(0.96);
        }
        50% {
          opacity: 1;
          transform: scale(1.03);
        }
      }
      .node.spin ha-icon {
        animation: hp-spin 2.4s linear infinite;
      }
      @keyframes hp-spin {
        to {
          transform: rotate(360deg);
        }
      }
      /* show_animation: false – lit, but still */
      .still .node.lit::before {
        animation: none;
      }
      @media (prefers-reduced-motion: reduce) {
        .node.lit::before,
        .node.spin ha-icon {
          animation: none;
        }
      }
      /* a manual block or hold: a small badge on the boiler, only while it is on */
      .badge {
        position: absolute;
        width: 20px;
        height: 20px;
        transform: translate(-50%, -50%);
        border-radius: 50%;
        display: grid;
        place-items: center;
        color: #fff;
      }
      .badge ha-icon {
        --mdc-icon-size: 13px;
        display: flex;
      }
      .badge.block {
        background: #ff3b30;
      }
      .badge.hold {
        background: #5b6cff;
      }
      /* the house asks for heat but none flows yet: a ring, not lit */
      .node.asks {
        box-shadow: inset 0 0 0 2px var(--ask);
      }
      .node ha-icon {
        --mdc-icon-size: 18px;
        display: flex;
        filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.45));
      }
      .nval {
        font-size: 10px;
        font-weight: 600;
        line-height: 1;
        white-space: nowrap;
        text-shadow: 0 1px 2px rgba(0, 0, 0, 0.85);
      }
      /* choices: a recessed track, the current one lifted out of it */
      .seg {
        flex: none;
        display: flex;
        box-sizing: border-box;
        height: var(--hp-control-h, 34px);
        gap: 2px;
        padding: 3px;
        border-radius: 999px;
        min-width: 0;
      }
      .seg:not(.mat) {
        background: var(--glass-seg-bg, color-mix(in srgb, var(--g-text) 8%, transparent));
      }
      .seg.wide {
        flex: 1 0 auto;
      }
      .seg.wide .segb {
        flex: 1;
      }
      .segb {
        border: 0;
        padding: 0 12px;
        border-radius: 999px;
        background: none;
        color: var(--g-text-2);
        font: inherit;
        font-size: 13px;
        font-weight: 600;
        white-space: nowrap;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
      }
      .segb.power {
        flex: none;
        padding: 6px 9px;
        display: grid;
        place-items: center;
      }
      .segb ha-icon {
        --mdc-icon-size: 16px;
        display: flex;
      }
      .row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding-left: 4px;
      }
      .lbl {
        font-size: 14px;
        font-weight: 600;
      }
      .drop {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 4px;
        height: 40px;
        min-width: 130px;
        padding: 0 8px 0 14px;
        border: 0;
        border-radius: 999px;
        font: inherit;
        font-size: 14px;
        font-weight: 600;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
      }
      .drop:not(.mat) {
        color: var(--glass-home-side-text, #fff);
        background: var(--glass-control-bg);
        box-shadow: var(--glass-control-shadow);
      }
      .drop .chev {
        --mdc-icon-size: 20px;
        display: flex;
        transition: transform 0.25s ease;
      }
      .drop.open .chev {
        transform: rotate(180deg);
      }
      /* the list: the status bar's drop-down, in the top layer under its chip */
      .menu {
        position: fixed;
        inset: auto;
        margin: 0;
        min-width: 200px;
        max-height: min(60vh, 440px);
        overflow-y: auto;
        padding: 6px;
        border-radius: 22px;
        display: flex;
        flex-direction: column;
        gap: 2px;
        color: var(--glass-home-text, #1c1c1e);
        background: var(--glass-home-fill, linear-gradient(var(--glass-home-surface, rgba(246, 246, 248, 0.86)), var(--glass-home-surface, rgba(246, 246, 248, 0.86))));
        border: 0.5px solid var(--glass-home-border, rgba(255, 255, 255, 0.35));
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.18);
        -webkit-backdrop-filter: blur(calc(24px * var(--glass-blur-scale, 1))) saturate(160%);
        backdrop-filter: blur(calc(24px * var(--glass-blur-scale, 1))) saturate(160%);
        z-index: 1000;
        animation: gb-in 0.18s ease-out;
        transform-origin: top right;
      }
      @keyframes gb-in {
        from {
          opacity: 0;
          transform: scale(0.94) translateY(-4px);
        }
      }
      .menu button {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        min-height: 40px;
        padding: 0 14px;
        border: 0;
        border-radius: 16px;
        background: none;
        color: inherit;
        font: inherit;
        font-size: 14px;
        font-weight: 500;
        text-align: left;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
      }
      .menu button:hover {
        background: var(--glass-home-control, rgba(118, 118, 128, 0.12));
      }
      .menu button.cur {
        font-weight: 600;
        color: var(--glass-color-blue, #0a84ff);
      }
      .menu ha-icon {
        --mdc-icon-size: 18px;
      }
      .segb.cur:not(.mat) {
        color: var(--glass-home-side-text, #fff);
        background: var(--glass-control-bg);
        box-shadow: var(--glass-control-shadow);
      }
    `,
  ];
}

declare global {
  interface HTMLElementTagNameMap {
    "glass-gas-boiler": GlassGasBoiler;
  }
}
registerCard("glass-gas-boiler", GlassGasBoiler, { name: "Gas boiler", description: "Gas, the boiler, its pump and the house as a live scheme, with the heating modes" });
