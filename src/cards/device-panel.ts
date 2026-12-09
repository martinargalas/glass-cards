import { css, html, LitElement, nothing, svg, type PropertyValues } from "lit";
import type { BaseCardConfig, HomeAssistant } from "../core/types";
import { createCard, registerCard } from "../core/registry";
import { adoptShadowCss } from "../core/container";
import { SIDEBAR_PARTS, glassMaterial, setColumnStyle, tintRgb } from "../core/card-sidebar";
import { materials, matTint } from "../core/materials";
import { cssColor } from "../core/colors";
import { resolveGlass } from "../core/settings";
import type { GlassMode } from "../core/types";
import { fetchHistory, resample } from "../core/history";
import { glassSwitch, glassSwitchStyles } from "../core/glass-switch";
import { haptic } from "../core/actions";
import { locale, tr } from "../i18n";
import { choiceName, programName } from "../core/home-connect";
import { evalCondition, type Condition } from "../core/conditions";
import { onAnySelected } from "../core/select";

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
 *     buttons: [{ entity: button.coffee_espresso, name: Espresso, icon: mdi:coffee }]   # or { action: {…} }
 *     selects: [select.coffee_strength]          # its options as chips
 *     numbers: [number.coffee_target_temp]       # − value +
 *     counters: [sensor.coffee_cups]             # how many: pills of their own
 *
 *   A climate or a water heater speaks through its attributes (`attribute`):
 *     selects: [{ entity: climate.ac, attribute: fan_mode }]       # hvac_mode, fan_mode, swing_mode, swing_horizontal_mode, preset_mode; a water heater: operation_mode
 *     numbers: [climate.ac]                                       # its target temperature (− value +)
 *     pills:   [{ entity: climate.ac, attribute: current_humidity }]
 */
interface Item {
  entity: string;
  name?: string;
  icon?: string;
  /** a pill: this attribute's value; a climate's select: which of its modes (hvac_mode default) */
  attribute?: string;
}

/** a climate's / water heater's modes: [the list's attribute, the current one's (none: the state), the service, its field] */
const CLIMATE_SELECT: Record<string, [string, string, string, string]> = {
  hvac_mode: ["hvac_modes", "", "set_hvac_mode", "hvac_mode"],
  fan_mode: ["fan_modes", "fan_mode", "set_fan_mode", "fan_mode"],
  swing_mode: ["swing_modes", "swing_mode", "set_swing_mode", "swing_mode"],
  swing_horizontal_mode: ["swing_horizontal_modes", "swing_horizontal_mode", "set_swing_horizontal_mode", "swing_horizontal_mode"],
  preset_mode: ["preset_modes", "preset_mode", "set_preset_mode", "preset_mode"],
  operation_mode: ["operation_list", "operation_mode", "set_operation_mode", "operation_mode"],
};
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
interface ButtonItem extends Partial<Item> {
  /** an action instead of an entity to press: { action: perform-action, perform_action, target, data } –
   *  or the sidebar's own: close-sidebar, open-sidebar (sidebar: its id) */
  action?: { action?: string; perform_action?: string; service?: string; target?: Record<string, unknown>; data?: Record<string, unknown>; sidebar?: string };
  /** pressed: the sidebar closes too */
  close?: boolean;
  /** pressed: the sidebar with this id opens (core/card-sidebar) */
  open_sidebar?: string;
}
interface DevicePanelConfig extends BaseCardConfig {
  buttons?: (string | ButtonItem)[];
  /** buttons at the bottom of the sidebar that stay in view */
  footer?: (string | ButtonItem)[];
  selects?: (string | Item)[];
  numbers?: (string | Item)[];
  counters?: (string | Item)[];
  pills?: (string | Item)[];
  charts?: (string | ChartItem)[];
  meters?: (string | MeterItem)[];
  switches?: (string | Item)[];
  /** a card above the lists – a machine's own panel (its programs, its boilers), what you add following it */
  card?: BaseCardConfig;
  /** any cards under the lists – glass, HACS, Home Assistant's (a card's own sidebar: core/card-sidebar) */
  cards?: BaseCardConfig[];
  /** its parts top to bottom (core/card-sidebar SIDEBAR_PARTS); the rest after, in their usual order */
  order?: string[];
  /** px between its parts (14) */
  gap?: number;
  padding?: string;
  align?: string;
  justify?: string;
  /** as a panel's levels: its cards and its wells (groups, graphs) – tile_*; its buttons, chips, pills, switches – control_* */
  tile_glass?: GlassMode;
  tile_tint?: { color?: number[] | string; strength?: number };
  control_glass?: GlassMode;
  control_tint?: { color?: number[] | string; strength?: number };
}

const item = <T extends Item>(x: string | T): T => (typeof x === "string" ? ({ entity: x } as T) : x);
const STEPS = 48;
const W = 300;
const H = 72;

class GlassDevicePanel extends LitElement {
  static override properties = { hass: { attribute: false }, _series: { state: true }, studio: { type: Boolean }, selected: {}, topKey: {}, cardsKey: {}, topEl: { attribute: false } };
  declare hass?: HomeAssistant;
  /** Glass Studio: every row shown (one without its entity as a dashed "not found"), each to be picked */
  declare studio?: boolean;
  /** Glass Studio: the picked row – "list:index" (pills:2) */
  declare selected?: string;
  /** Glass Studio: what its card on top is picked as ("programs:0" – a Home Connect appliance's programs) */
  declare topKey?: string;
  /** Glass Studio: what the list of its cards is called in the card's config ("cards", an appliance's "sidebar_cards") */
  declare cardsKey?: string;
  /** what a card's own sidebar shows by itself (its details, a light's settings), on top – the rows under it */
  declare topEl?: HTMLElement & { hass?: HomeAssistant };
  /** its cards, made once per config (kept in step with the states) */
  private _kids: { key: string; el: HTMLElement & { hass?: HomeAssistant } }[] = [];

  /** Its cards: made anew only where one changed. */
  private _cardEls(list: BaseCardConfig[]) {
    this._kids = list.map((cfg, i) => {
      const key = JSON.stringify(cfg);
      const had = this._kids[i];
      if (had?.key === key) return had;
      const el = createCard(cfg, this.hass) as HTMLElement & { hass?: HomeAssistant };
      if (!(cfg as { glass?: unknown }).glass) {
        this._dress(el, false);
        // no glass of its own picked: its text in the window's ink (as the card above), not a bare card's white
        if (el.localName.startsWith("glass-") && !this._c.tile_glass) {
          el.style.setProperty("--g-text", "inherit");
          el.style.setProperty("--g-text-2", "inherit");
        }
      }
      // a third-party card's own CSS (as in a glass panel): e.g. its box taken away
      const extra = (cfg as { view_layout?: { shadow_css?: string } }).view_layout?.shadow_css;
      if (extra) adoptShadowCss(el, extra);
      return { key, el };
    });
    for (const k of this._kids) k.el.hass = this.hass;
    return this._kids.map((k) => k.el);
  }
  declare _series: Record<string, (number | undefined)[]>;
  private _c: DevicePanelConfig = { type: "" };
  private _fetched = 0;

  constructor() {
    super();
    this._series = {};
  }

  /** the card above (config.card), made once per its config */
  private _top?: { key: string; el: HTMLElement & { hass?: HomeAssistant } };

  /** a tabs card in it picked another: the cards that show for it */
  private _unsel?: () => void;
  override connectedCallback() {
    super.connectedCallback();
    this._unsel = onAnySelected(() => this.requestUpdate());
  }
  override disconnectedCallback() {
    super.disconnectedCallback();
    this._unsel?.();
  }

  setConfig(c: DevicePanelConfig) {
    this._c = c;
    this._fetched = 0;
    // laid out as a panel of one column: the gap between its parts, its padding, how they align
    const st = this.style;
    const set = (k: string, v: string | undefined) => (v ? st.setProperty(k, v) : st.removeProperty(k));
    // the column (gap, padding, align, justify) and the colours over its cards' and controls' glass – a glass pop-up's the same
    setColumnStyle(this, c as unknown as Record<string, unknown>);
    // a footer: the panel fills the sidebar's height, so the footer sits at its bottom
    set("flex-grow", (c.footer ?? []).length ? "1" : undefined);
    this._tm = this._mat(c.tile_glass, c.tile_tint);
    this._cm = this._mat(c.control_glass, c.control_tint);
    // the cards dressed anew when their glass changed
    const dress = JSON.stringify([c.tile_glass, c.control_glass]);
    if (dress !== this._dressKey) {
      this._dressKey = dress;
      this._kids = [];
      this._top = undefined;
    }
  }
  private _dressKey = "[null,null]";

  /** its wells' (tile) and its controls' material: a level's glass as a material of the parts, its colour over it */
  private _tm = { cls: "", style: "", mat: "" };
  private _cm = { cls: "", style: "", mat: "" };
  private _mat(g: GlassMode | undefined, tint: DevicePanelConfig["tile_tint"]) {
    const t = tintRgb(tint);
    const color = t ? `rgb(${t.rgb})` : undefined;
    if (!g) return color ? { cls: "mat mat-frosted", style: matTint(color, Math.round((t!.a / 0.6) * 100)), mat: "frosted" } : { cls: "", style: "", mat: "" };
    const m = glassMaterial(g);
    return { cls: `mat mat-${m}`, style: color ? matTint(color, Math.round((t!.a / 0.6) * 100)) : "", mat: m };
  }

  /** A glass card in it: on the window as it is (no glass of its own), or in the sidebar's tile_glass, its controls in control_glass. */
  private _dress(el: HTMLElement, flat: boolean) {
    if (!el.localName.startsWith("glass-")) return;
    const c = this._c;
    if (c.tile_glass) {
      el.setAttribute("glass-inherited", "");
      el.setAttribute("nested", "");
      el.setAttribute("glass", resolveGlass(c.tile_glass));
    } else if (flat) {
      el.setAttribute("glass-inherited", "");
      el.setAttribute("glass", "none");
    }
    if (c.control_glass) {
      el.setAttribute("control-glass-inherited", "");
      el.setAttribute("control-glass", resolveGlass(c.control_glass));
    }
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

  /** the words all its entities' names start with (the device's: "Coffee maker") – left out of each */
  private _prefix = "";
  private _name(x: Item) {
    if (x.name) return x.name;
    const fn = String(this._st(x.entity)?.attributes.friendly_name ?? x.entity);
    const p = this._prefix;
    return p && fn.startsWith(p + " ") && fn.length > p.length + 1 ? fn.slice(p.length + 1).replace(/^./, (ch) => ch.toUpperCase()) : fn;
  }

  private _commonPrefix(ids: string[]) {
    const names = ids.map((id) => String(this._st(id)?.attributes.friendly_name ?? "").split(" ")).filter((w) => w.length > 1);
    if (names.length < 2) return "";
    const out: string[] = [];
    for (let i = 0; ; i++) {
      const w = names[0][i];
      if (!w || names.some((n) => n[i] !== w || n.length <= i + 1)) break;
      out.push(w);
    }
    return out.join(" ");
  }

  /** an attribute as people read it (a climate's humidity: 48 %) */
  private _fmtAttr(id: string, attr: string) {
    const st = this._st(id);
    const v = st?.attributes[attr];
    if (v === undefined || v === null || v === "") return "–";
    const h = this.hass as unknown as { formatEntityAttributeValue?: (s: unknown, k: string, v?: unknown) => string };
    if (typeof v === "number") {
      const unit = /humidity/.test(attr) ? " %" : /temperature/.test(attr) ? ` ${this.hass?.config?.unit_system?.temperature ?? "°C"}` : "";
      return `${v.toLocaleString(locale(), { maximumFractionDigits: Math.abs(v) < 10 ? 1 : 0 })}${unit}`;
    }
    return h.formatEntityAttributeValue?.(st, attr, v) ?? String(v);
  }

  private _pill(x: Item) {
    return html`<div class="pill ${this._cm.cls}" style=${this._cm.style}>
      ${x.icon ? html`<ha-icon .icon=${x.icon}></ha-icon>` : nothing}
      <span class="pv">${x.attribute ? this._fmtAttr(x.entity, x.attribute) : this._fmt(x.entity)}</span>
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
    return html`<section class="chart ${this._tm.cls}" style=${`${x.color ? `--line:${cssColor(x.color)};` : ""}${this._tm.style}`}>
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
        mat: this._cm.mat ? { cls: `own mat-${this._cm.mat}`, style: this._cm.style } : { cls: "", style: "" },
        label: this._name(x),
        onClick: () => {
          haptic("light");
          this.hass?.callService("homeassistant", on ? "turn_off" : "turn_on", { entity_id: x.entity });
        },
      })}
    </div>`;
  }

  /** a button: an entity pressed (button, script, scene, automation) or an action performed */
  private _press(x: ButtonItem) {
    haptic("light");
    this._run(x);
    // then the sidebar: another one opened (it closes this one), or this one closed
    const open = x.open_sidebar ?? (x.action?.action === "open-sidebar" ? x.action.sidebar : undefined);
    if (open) window.dispatchEvent(new CustomEvent("glass-open-sidebar", { detail: { id: open } }));
    else if (x.close || x.action?.action === "close-sidebar") this.dispatchEvent(new CustomEvent("glass-sheet-close", { bubbles: true, composed: true, cancelable: true }));
  }

  private _run(x: ButtonItem) {
    const h = this.hass!;
    const a = x.action;
    const svc = a?.perform_action ?? a?.service;
    if (svc) {
      const [d, s] = svc.split(".");
      return void h.callService(d, s, { ...(a!.data ?? {}) }, a!.target as never);
    }
    if (!x.entity) return;
    const d = x.entity.split(".")[0];
    const map: Record<string, [string, string]> = {
      button: ["button", "press"],
      input_button: ["input_button", "press"],
      script: ["script", "turn_on"],
      scene: ["scene", "turn_on"],
      automation: ["automation", "trigger"],
    };
    const [dom, svc2] = map[d] ?? ["homeassistant", "toggle"];
    h.callService(dom, svc2, { entity_id: x.entity });
  }

  private _button(x: ButtonItem) {
    const name = x.name ?? (x.entity ? this._name(x as Item) : "");
    const icon = x.icon ?? (x.entity ? this._st(x.entity)?.attributes.icon : undefined) ?? "mdi:gesture-tap-button";
    return html`<button class="btn ${this._cm.cls}" style=${this._cm.style} @click=${() => this._press(x)} aria-label=${name}>
      <ha-icon .icon=${icon}></ha-icon><span>${name}</span>
    </button>`;
  }

  /** a select's options as chips, the current one lit */
  private _select(x: Item) {
    const st = this._st(x.entity);
    const dom = x.entity.split(".")[0];
    // a fan's preset modes, a player's sources, a climate's modes, else a select's options
    const [listKey, curKey, service, field] =
      dom === "climate" || dom === "water_heater"
        ? CLIMATE_SELECT[x.attribute ?? (dom === "climate" ? "hvac_mode" : "operation_mode")] ?? CLIMATE_SELECT.hvac_mode
        : dom === "fan"
          ? ["preset_modes", "preset_mode", "set_preset_mode", "preset_mode"]
          : dom === "media_player"
            ? ["source_list", "source", "select_source", "source"]
            : ["options", "", "select_option", "option"];
    const opts = (st?.attributes[listKey] as string[] | undefined) ?? [];
    if (!st || !opts.length) return nothing;
    const cur = curKey ? st.attributes[curKey] : st.state;
    return html`<div class="sel">
      <span class="mn">${x.icon ? html`<ha-icon .icon=${x.icon}></ha-icon>` : nothing}${this._name(x)}</span>
      <div class="chips">
        ${opts.map(
          (o) => html`<button
            class="chip ${o === cur ? "on" : ""} ${this._cm.cls}"
            style=${this._cm.style}
            @click=${() => {
              haptic("light");
              this.hass!.callService(dom, service, { entity_id: x.entity, [field]: o });
            }}
          >
            ${dom === "climate" && !curKey
              ? (this.hass?.formatEntityState?.(st, o) ?? o)
              : curKey ? (((this.hass as unknown as { formatEntityAttributeValue?: (s: unknown, k: string, v: string) => string }).formatEntityAttributeValue?.(st, curKey, o) ?? o).replace(/^./, (ch) => ch.toUpperCase()).replace(/_/g, " ")) : /program/.test(x.entity) ? programName(this.hass, st, o) : choiceName(this.hass, st, o)}
          </button>`,
        )}
      </div>
    </div>`;
  }

  /** a number: − its value + (its own step, held within min – max) */
  private _number(x: Item) {
    const st = this._st(x.entity);
    if (!st) return nothing;
    const dom = x.entity.split(".")[0];
    // a fan: its speed in %, in its own steps; a climate / water heater: its target temperature; else a number's value
    const fan = dom === "fan";
    const temp = dom === "climate" || dom === "water_heater";
    const at = st.attributes;
    const v = fan ? Number(at.percentage) : temp ? Number(at.temperature) : Number(st.state);
    const a = (fan ? { step: at.percentage_step, min: 0, max: 100 } : temp ? { step: at.target_temp_step ?? (dom === "climate" ? 0.5 : 1), min: at.min_temp, max: at.max_temp } : at) as { step?: number; min?: number; max?: number };
    const step = Number(a.step) || (fan ? 10 : 1);
    const set = (d: number) => {
      if (!Number.isFinite(v)) return;
      haptic("light");
      const n = Math.min(a.max ?? Infinity, Math.max(a.min ?? -Infinity, Math.round((v + d) / step) * step));
      if (fan) this.hass!.callService("fan", "set_percentage", { entity_id: x.entity, percentage: Math.round(n) });
      else if (temp) this.hass!.callService(dom, "set_temperature", { entity_id: x.entity, temperature: n });
      else this.hass!.callService(dom, "set_value", { entity_id: x.entity, value: n });
    };
    return html`<div class="row">
      <span class="mn">${x.icon ? html`<ha-icon .icon=${x.icon}></ha-icon>` : nothing}${this._name(x)}</span>
      <span class="step">
        <button class="pm ${this._cm.cls}" style=${this._cm.style} aria-label="−" @click=${() => set(-step)}><ha-icon icon="mdi:minus"></ha-icon></button>
        <span class="mv">${fan ? (Number.isFinite(v) ? `${Math.round(v)} %` : "–") : temp ? (Number.isFinite(v) ? `${v.toLocaleString(locale(), { maximumFractionDigits: 1 })}°` : "–") : this._fmt(x.entity)}</span>
        <button class="pm ${this._cm.cls}" style=${this._cm.style} aria-label="+" @click=${() => set(step)}><ha-icon icon="mdi:plus"></ha-icon></button>
      </span>
    </div>`;
  }

  protected override render() {
    if (!this.hass) return nothing;
    const c = this._c;
    // a row of a template no entity was found for (Glass Studio lists it to pick one): not shown – but in the studio
    const studio = !!this.studio;
    const has = (x: { entity?: string; action?: unknown; open_sidebar?: string; close?: boolean }) => !!x.entity || !!x.action || !!x.open_sidebar || !!x.close;
    type R<T> = { x: T; i: number };
    const rows = <T extends { entity?: string }>(list: unknown[] | undefined, map: (x: never) => T, buttons = false): R<T>[] =>
      (list ?? []).map((x, i) => ({ x: map(x as never), i })).filter((o) => studio || has(o.x as { entity?: string; action?: unknown }) || (buttons && has(o.x)));
    const pills = rows(c.pills, (x: string | Item) => item<Item>(x));
    const charts = rows(c.charts, (x: string | ChartItem) => item<ChartItem>(x));
    const meters = rows(c.meters, (x: string | MeterItem) => item<MeterItem>(x));
    const switches = rows(c.switches, (x: string | Item) => item<Item>(x));
    const buttons = rows(c.buttons, (x: string | ButtonItem) => (typeof x === "string" ? { entity: x } : x) as ButtonItem, true);
    const footer = rows(c.footer, (x: string | ButtonItem) => (typeof x === "string" ? { entity: x } : x) as ButtonItem, true);
    const selects = rows(c.selects, (x: string | Item) => item<Item>(x));
    const numbers = rows(c.numbers, (x: string | Item) => item<Item>(x));
    const counters = rows(c.counters, (x: string | Item) => item<Item>(x));
    this._prefix = this._commonPrefix([...pills, ...charts, ...meters, ...switches, ...selects, ...numbers, ...counters, ...buttons].map((o) => o.x.entity ?? "").filter(Boolean));
    let top: unknown = nothing;
    if (c.card) {
      const key = JSON.stringify(c.card);
      if (this._top?.key !== key) {
        const el = createCard(c.card, this.hass) as HTMLElement & { hass?: HomeAssistant };
        if (el.localName.startsWith("glass-")) {
          this._dress(el, true);
          if (!c.tile_glass) {
            el.style.setProperty("--g-text", "inherit");
            el.style.setProperty("--g-text-2", "inherit");
          }
        }
        this._top = { key, el };
      }
      this._top.el.hass = this.hass;
      top = this._top.el;
    } else if (this.topEl) {
      if (this._c.control_glass) this._dress(this.topEl, false);
      this.topEl.hass = this.hass;
      top = this.topEl;
    }
    // each row in the studio: marked with where it sits (picked by a click), a missing one as a dashed capsule
    const w = <T extends { entity?: string; icon?: string; name?: string }>(list: string, o: R<T>, draw: (x: T) => unknown) => {
      if (!studio) return draw(o.x);
      const key = `${list}:${o.i}`;
      const missing = !has(o.x as { entity?: string; action?: unknown });
      return html`<div class="srow ${this.selected === key ? "sel" : ""}" data-row=${key}>
        ${missing
          ? html`<div class="missing">${o.x.icon ? html`<ha-icon .icon=${o.x.icon}></ha-icon>` : nothing}<b>${o.x.name ?? ""}</b><span>${tr("Not found – pick its entity")}</span></div>`
          : draw(o.x)}
      </div>`;
    };
    // each group of rows (a panel of them) in the studio: picked as a whole
    const g = (list: string) => (studio ? list : nothing);
    const topRow = studio && top !== nothing ? html`<div class="srow" data-row=${this.topKey ?? "programs:0"}>${top}</div>` : top;
    // its parts, in the order it is given (the rest after, as they always came)
    const parts: Record<string, () => unknown> = {
      top: () => topRow,
      switches: () => (switches.length ? html`<div class="group ${this._tm.cls}" style=${this._tm.style} data-group=${g("switches")}>${switches.map((o) => w("switches", o, (x) => this._switch(x)))}</div>` : nothing),
      buttons: () => (buttons.length ? html`<div class="btns" data-group=${g("buttons")}>${buttons.map((o) => w("buttons", o, (x) => this._button(x)))}</div>` : nothing),
      pills: () => (pills.length ? html`<div class="pills" data-group=${g("pills")}>${pills.map((o) => w("pills", o, (x) => this._pill(x)))}</div>` : nothing),
      selects: () =>
        selects.length || numbers.length
          ? html`<div class="group ${this._tm.cls}" style=${this._tm.style} data-group=${g(selects.length ? "selects" : "numbers")}>${selects.map((o) => w("selects", o, (x) => this._select(x)))}${numbers.map((o) => w("numbers", o, (x) => this._number(x)))}</div>`
          : nothing,
      counters: () => (counters.length ? html`<div class="pills" data-group=${g("counters")}>${counters.map((o) => w("counters", o, (x) => this._pill(x)))}</div>` : nothing),
      charts: () => charts.map((o) => w("charts", o, (x) => this._chart(x))),
      meters: () => (meters.length ? html`<div class="group ${this._tm.cls}" style=${this._tm.style} data-group=${g("meters")}>${meters.map((o) => w("meters", o, (x) => this._meter(x)))}</div>` : nothing),
      cards: () =>
        (c.cards ?? []).length
          ? this._cardEls(c.cards!).map((el, i) => {
              // a card's visibility (as in a panel: a tabs card's pick, a state) – Glass Studio shows them all to edit
              const cond = (c.cards![i] as { visibility?: Condition }).visibility;
              if (!studio && cond && this.hass && !evalCondition(cond, this.hass)) return nothing;
              return studio ? html`<div class="srow kid" data-row=${`${this.cardsKey ?? "cards"}:${i}`}>${el}</div>` : html`<div class="kid">${el}</div>`;
            })
          : nothing,
    };
    const order = [...(c.order ?? []).filter((k) => k in parts), ...SIDEBAR_PARTS.filter((k) => !(c.order ?? []).includes(k))];
    // the footer: always last, at the bottom of the sidebar, in view while the rest scrolls
    const foot = footer.length ? html`<div class="btns foot" data-group=${g("footer")}>${footer.map((o) => w("footer", o, (x) => this._button(x)))}</div>` : nothing;
    return html`${[...new Set(order)].map((k) => parts[k]())}${foot}`;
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
      /* Glass Studio: a row to pick (the studio draws its outline, as for a card); one without its entity dashed */
      .srow {
        position: relative;
        cursor: pointer;
        border-radius: 22px;
      }
      .pills > .srow,
      .btns > .srow {
        display: inline-flex;
      }
      .btns > .srow {
        flex: 1;
      }
      .btns > .srow > * {
        flex: 1;
      }
      .srow > * {
        pointer-events: none;
      }
      .missing {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 10px 14px;
        border-radius: 18px;
        border: 1.5px dashed color-mix(in srgb, var(--warning-color, #ffa600) 75%, transparent);
        color: inherit;
        font-size: 13px;
      }
      .missing span {
        opacity: 0.65;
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
      /* what it can do: buttons in a row, each an icon over its word */
      .btns {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(72px, 1fr));
        gap: 8px;
      }
      button {
        font: inherit;
        color: inherit;
        border: 0;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
      }
      /* the footer: at the bottom of the sidebar, in view over what scrolls under it */
      .foot {
        position: sticky;
        bottom: 0;
        z-index: 2;
        margin-top: auto;
        padding: 10px 0 2px;
        -webkit-backdrop-filter: blur(14px);
        backdrop-filter: blur(14px);
        -webkit-mask-image: linear-gradient(transparent, #000 10px);
        mask-image: linear-gradient(transparent, #000 10px);
      }
      .btn {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
        padding: 12px 6px 10px;
        border-radius: 18px;
        background: var(--well);
        font-size: 12px;
        font-weight: 600;
      }
      .btn ha-icon {
        --mdc-icon-size: 22px;
        opacity: 0.85;
      }
      .btn:active,
      .chip:active,
      .pm:active {
        transform: scale(0.96);
      }
      .chips {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-top: 8px;
      }
      .chip {
        padding: 6px 12px;
        border-radius: 999px;
        background: color-mix(in srgb, currentColor 8%, transparent);
        font-size: 12px;
        font-weight: 600;
      }
      .chip.on {
        background: var(--line);
        color: #fff;
      }
      .step {
        display: inline-flex;
        align-items: center;
        gap: 10px;
      }
      .pm {
        display: grid;
        place-items: center;
        width: 30px;
        height: 30px;
        border-radius: 50%;
        background: color-mix(in srgb, currentColor 8%, transparent);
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
    // last: a part's material wins over its look above
    materials,
  ];
}

registerCard("glass-device-panel", GlassDevicePanel, {
  name: "Glass – device panel",
  description: "A device's side panel: state pills, graphs of the last hours, fill bars, switches, buttons, selects and numbers.",
});
