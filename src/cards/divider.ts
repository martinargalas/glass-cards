import { css, html, nothing, type PropertyValues } from "lit";
import { GlassElement } from "../core/glass-element";
import type { BaseCardConfig } from "../core/types";
import { PERIOD_KINDS, periodName, readPeriod, type PeriodKind, type PeriodSource } from "../core/period";
import { onAnySelected } from "../core/select";
import { language } from "../core/settings";
import { registerCard } from "../core/registry";
import { makeEditor } from "../editor/editor";
import { dividerSpec } from "../editor/specs";
import { DIVIDER_PARTS } from "../core/card-parts";

/**
 * Rounded separator line.
 *
 *   type: custom:glass-divider
 *   width: 92%          # line length
 *   thickness: 4        # px
 *   opacity: 0.55
 *   margin: 0           # extra px above and below (on top of the panel gap)
 *   name: Výroba        # optional: a heading in front of the line (section of a card)
 *   icon: mdi:flash
 *   line: false         # with a name / icon: just the heading, no line
 *   secondary: Each hour, kWh   # a quieter line under the name
 *   period: { group: energy }   # with a period bar: {period} in it is the one picked (Today, This week,
 *   secondary:                  #   December…), and a line per kind
 *     day: "Each hour · {period}"
 *     month: "Each day · {period}"
 *   secondary: "Outside {sensor.outside_temperature}"   # an entity's state in the line, as Home Assistant says it
 */
interface DividerConfig extends BaseCardConfig {
  name?: string;
  /** a quieter line under the name ("Each hour, kWh") */
  secondary?: string | Partial<Record<PeriodKind, string>>;
  /** the period bar whose period {period} in `secondary` names (its group / helpers) */
  period?: PeriodSource;
  icon?: string;
  line?: boolean;
  width?: string | number;
  thickness?: number;
  opacity?: number;
  margin?: number;
}

/** an entity named in the second line: {sensor.outside_temperature} */
const ENTITY_REF = /\{([a-z_]+\.[a-z0-9_]+)\}/g;

class GlassDivider extends GlassElement<DividerConfig> {
  static override popupCapable = false;
  static override wrapTile = true;
  static override parts = DIVIDER_PARTS;
  static getConfigElement() {
    return makeEditor(dividerSpec);
  }

  static getStubConfig() {
    return {};
  }

  protected watchedEntities(c: DividerConfig) {
    const own = typeof c.secondary === "string" ? [...c.secondary.matchAll(ENTITY_REF)].map((m) => m[1]) : [];
    return [c.period?.offset_entity, c.period?.select_entity, ...own].filter((e): e is string => !!e);
  }

  private _unsel?: () => void;
  override connectedCallback() {
    super.connectedCallback();
    // another period picked on the bar: its line again
    this._unsel = onAnySelected(() => this._config?.period && this.requestUpdate());
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this._unsel?.();
  }

  /** Its second line: the one for the period's kind, {period} its name. */
  private _secondary(): string | undefined {
    const c = this._config;
    const sec = c.secondary;
    if (!sec) return undefined;
    if (!c.period && typeof sec === "string") return this._states(sec);
    const p = readPeriod(this._hass, c.period ?? {}, PERIOD_KINDS);
    const text = typeof sec === "string" ? sec : (sec[p.kind] ?? Object.values(sec)[0] ?? "");
    return this._states(text.replace(/\{period\}/g, periodName(p, language(this._hass))));
  }

  /** {sensor.x} in the line: its state as Home Assistant says it (14.8 °C) */
  private _states(text: string): string {
    return text.replace(ENTITY_REF, (_m, id: string) => {
      const st = this._hass?.states[id];
      return st ? (this._hass?.formatEntityState?.(st) ?? st.state) : "–";
    });
  }

  /** In a grid a divider is a row of its own: it separates rows, not two cells. */
  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    const p = this.parentElement;
    this.toggleAttribute("in-grid", !!p && /grid/.test(getComputedStyle(p).display));
    this.toggleAttribute("heading", !!(this._config?.name || this._config?.icon));
  }

  protected override render() {
    if (!this._config) return nothing;
    const c = this._config;
    const w = typeof c.width === "number" ? `${c.width}%` : (c.width ?? "92%");
    if (c.name || c.icon)
      return html`<div class="head" style="margin:${c.margin ?? 0}px 0">
        ${c.icon ? html`<ha-icon .icon=${c.icon}></ha-icon>` : nothing}${c.name && this._secondary()
          ? html`<span class="titles"><span>${c.name}</span><small>${this._secondary()}</small></span>`
          : c.name
            ? html`<span>${c.name}</span>`
            : nothing}
        ${c.line === false
          ? nothing
          : html`<i class="line" style="height:${c.thickness !== undefined ? `${c.thickness}px` : "var(--glass-divider-size, 2px)"};${c.opacity !== undefined ? `opacity:${c.opacity}` : ""}"></i>`}
      </div>`;
    return html`<div
      class="line"
      style="width:${w};height:${c.thickness !== undefined ? `${c.thickness}px` : "var(--glass-divider-size, 2px)"};margin:${c.margin ?? 0}px auto;${c.opacity !== undefined ? `opacity:${c.opacity}` : ""}"
    ></div>`;
  }

  static override styles = [
    GlassElement.styles,
    css`
      :host {
        display: block;
      }
      /* in a grid: across the whole row (a span picked in the editor still wins) */
      :host([in-grid]) {
        grid-column: 1 / -1;
        align-self: center;
      }
      /* between separate home tiles in a line or column a line has nothing to divide;
         in a grid it parts the rows (a heading always shows) */
      :host([on-bare][glass="home"]:not([in-grid]):not([heading])) {
        display: none;
      }
      /* a heading: icon, name and the line to the right edge */
      .head {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 0 4px;
        font-size: 15px;
        font-weight: 600;
        /* the text colour of the card it sits in (a panel hands it down) */
        color: var(--primary-text-color, var(--g-text));
        text-shadow: var(--g-text-shadow);
      }
      /* on Apple Home glass (in a panel row of its own too): the home's text colour */
      :host([control-glass="home"]) .head {
        color: var(--glass-home-text, #1c1c1e);
        text-shadow: none;
      }
      .head ha-icon {
        --mdc-icon-size: 20px;
        display: flex;
        filter: var(--g-icon-shadow);
      }
      .head span {
        white-space: nowrap;
      }
      .titles {
        display: flex;
        flex-direction: column;
        gap: 1px;
        min-width: 0;
      }
      .titles small {
        font-size: 12px;
        font-weight: 500;
        color: color-mix(in srgb, currentColor 58%, transparent);
        text-shadow: none;
      }
      .head .line {
        flex: 1;
        margin-left: 8px;
      }
      .line {
        border-radius: 999px;
        background: var(--glass-divider-color, color-mix(in srgb, var(--g-text, #fff) 55%, transparent));
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
      }
    `,
  ];
}

registerCard("glass-divider", GlassDivider, {
  name: "Glass – divider",
  description: "Rounded separator line between cards.",
});
