import { css, html, nothing, type PropertyValues } from "lit";
import { tr } from "../i18n";
import { GlassElement } from "../core/glass-element";
import type { BaseCardConfig, HassEntity, HomeAssistant } from "../core/types";
import { registerCard } from "../core/registry";
import { cardEditor } from "../editor/lazy";
import { surface } from "../core/styles";
import { LiquidController } from "../core/liquid";
import { haptic, runAction } from "../core/actions";
import { cssColor } from "../core/colors";
import { hour12, language } from "../core/settings";
import { screenUnits } from "../core/layout";
import { act, matTint, materials, type Material } from "../core/materials";
import { hasHeader, lendHeader, refreshHeaders, returnHeader, type HeaderItem } from "../core/header-lend";
import { ACTIVITY_PARTS } from "../core/card-parts";

/**
 * What happened at home: Home Assistant's logbook as a time line – day by day, what changed, to what,
 * and who or which automation did it. Groups of entities become filters.
 *
 *   type: custom:glass-activity
 *   hours: 48                 # how far back (default 48)
 *   groups:
 *     - name: Security
 *       entities:
 *         - lock.front_door
 *         - { entity: binary_sensor.front_door, name: Front door, icon: mdi:door }
 *     - name: Family
 *       entities: [person.alex, person.sam]
 *   entities: [light.floor_lamp]   # without groups: just these
 *   show_filters: true        # All and the groups' names on top (in a pop-up with a header: in it)
 *   icon_style: colored       # filled while on / open (default plain: a thin ring, no colour); `color` per group
 *   show_by: true             # who, or which automation, did it
 *   height: 100%              # the card's height – what is longer scrolls in it
 *
 * Read with logbook/get_events, again whenever one of the entities changes. A motion sensor going quiet
 * and an entity dropping out are left out.
 */
interface ActivityEntity {
  entity: string;
  name?: string;
  icon?: string;
  color?: string;
}
interface ActivityGroup {
  name: string;
  icon?: string;
  /** icon_style: colored – the group's icons while their entity is on, open, home… (default: the accent) */
  color?: string;
  entities?: (string | ActivityEntity)[];
}
interface ActivityConfig extends BaseCardConfig {
  /** the filters: each a name and its entities */
  groups?: ActivityGroup[];
  /** entities without a group (they show under All) */
  entities?: (string | ActivityEntity)[];
  /** how far back, in hours (default 48) */
  hours?: number;
  /** at most this many lines (default 100) */
  limit?: number;
  /** All and the groups' names on top (default on when there are groups) */
  show_filters?: boolean;
  /** who, or which automation, did it (default on) */
  show_by?: boolean;
  /** in a pop-up with a glass header: the filters in the header (default on) */
  controls_in_header?: boolean;
  /** the card's height (CSS; 100%: its cell's) – what is longer scrolls in it */
  height?: string;
  /** the filters: material and colour */
  filters_glass?: Material;
  filters_color?: string;
  /** the round icons: plain – no colour, a thin ring (default) – or colored: filled while on / open / home */
  icon_style?: "plain" | "colored";
  /** the round icons: material and colour */
  icon_glass?: Material;
  icon_color?: string;
}

/** A line of Home Assistant's logbook. */
interface LogRow {
  when: number;
  entity_id?: string;
  name?: string;
  state?: string;
  message?: string;
  context_user_id?: string;
  context_name?: string;
  context_domain?: string;
  context_entity_id?: string;
  context_entity_id_name?: string;
}

const list = (l?: (string | ActivityEntity)[]): ActivityEntity[] => (l ?? []).map((e) => (typeof e === "string" ? { entity: e } : e)).filter((e) => !!e?.entity);
const GONE = new Set(["unavailable", "unknown", ""]);
const RESTING = new Set(["off", "closed", "locked", "not_home", "idle", "standby", "paused", "docked", "disarmed", "clear"]);
/** sensors that only pulse: their going quiet says nothing */
const PULSE = new Set(["motion", "occupancy", "presence", "vibration", "sound", "moving"]);
const ALL = "";

class GlassActivity extends GlassElement<ActivityConfig> {
  static override parts = ACTIVITY_PARTS;
  static override properties = { ...GlassElement.properties, _rows: { state: true }, _group: { state: true }, _lent: { state: true } };
  declare _rows?: LogRow[] | "error";
  /** the filter picked: a group's name */
  declare _group: string;
  /** the filters show in the pop-up's header */
  declare _lent: boolean;

  private _byId = new Map<string, ActivityEntity & { group?: ActivityGroup }>();
  private _was = new Map<string, HassEntity | undefined>();
  private _timer?: number;
  private _run = 0;
  private _key?: string;

  constructor() {
    super();
    this._group = ALL;
    this._lent = false;
    new LiquidController(this, ".frame");
  }

  static getConfigElement() {
    return cardEditor("activitySpec");
  }

  static getStubConfig(hass?: HomeAssistant) {
    const ids = Object.keys(hass?.states ?? {});
    const pick = (...d: string[]) => ids.filter((e) => d.includes(e.split(".")[0])).slice(0, 8);
    const groups = [
      { name: tr("Devices"), entities: pick("light", "switch", "cover", "climate", "fan") },
      { name: tr("Security"), entities: pick("lock", "alarm_control_panel") },
      { name: tr("Family"), entities: pick("person") },
    ].filter((g) => g.entities.length);
    return { groups };
  }

  protected override validateConfig(c: ActivityConfig) {
    if (c.groups !== undefined && !Array.isArray(c.groups)) throw new Error("`groups` must be a list");
    if (c.entities !== undefined && !Array.isArray(c.entities)) throw new Error("`entities` must be a list");
    return c;
  }

  override setConfig(config: ActivityConfig) {
    super.setConfig(config);
    this._byId = new Map(list(this._config.entities).map((e) => [e.entity, e]));
    for (const g of this._config.groups ?? []) for (const e of list(g?.entities)) this._byId.set(e.entity, { ...e, group: g });
    if (this._group && !(this._config.groups ?? []).some((g) => g.name === this._group)) this._group = ALL;
    const key = JSON.stringify([[...this._byId.keys()], this._config.hours, this._config.limit]);
    if (key !== this._key) {
      this._key = key;
      this._rows = undefined;
      this._soon(0);
    }
  }

  protected override watchedEntities() {
    return [...this._byId.keys()];
  }

  override connectedCallback() {
    super.connectedCallback();
    this._soon(0);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    clearTimeout(this._timer);
    this._timer = undefined;
    returnHeader(this);
  }

  /** one of the entities changed: the logbook read again (it writes a moment after the change) */
  protected override forwardHass(hass: HomeAssistant) {
    let changed = !this._was.size;
    for (const id of this._byId.keys()) {
      const st = hass.states[id];
      if (this._was.get(id)?.state !== st?.state) changed = true;
      this._was.set(id, st);
    }
    if (changed) this._soon(this._rows ? 1500 : 0);
  }

  private _soon(ms: number) {
    if (!this.isConnected) return;
    clearTimeout(this._timer);
    this._timer = window.setTimeout(() => void this._load(), ms);
  }

  private async _load() {
    const hass = this._hass;
    if (!hass || !this._byId.size) return;
    const run = ++this._run;
    const now = Date.now();
    try {
      const rows = await hass.callWS<LogRow[]>({
        type: "logbook/get_events",
        start_time: new Date(now - (this._config.hours ?? 48) * 3600e3).toISOString(),
        end_time: new Date(now).toISOString(),
        entity_ids: [...this._byId.keys()],
      });
      if (run === this._run) this._rows = this._clean(rows ?? []);
    } catch (e) {
      console.warn("glass-activity: logbook", e);
      if (run === this._run && !Array.isArray(this._rows)) this._rows = "error";
    }
  }

  /** The lines worth telling, the newest first: no drop-outs, no sensor going quiet, no state said twice. */
  private _clean(rows: LogRow[]): LogRow[] {
    const last = new Map<string, string>();
    const out: LogRow[] = [];
    for (const r of [...rows].sort((a, b) => a.when - b.when)) {
      const id = r.entity_id;
      if (!id || !this._byId.has(id) || (r.state === undefined && !r.message)) continue;
      if (r.state !== undefined) {
        if (GONE.has(r.state) || last.get(id) === r.state) continue;
        last.set(id, r.state);
        if (r.state === "off" && PULSE.has(this._hass?.states[id]?.attributes.device_class)) continue;
      }
      out.push(r);
    }
    return out.reverse();
  }

  /** What it changed to, in Home Assistant's own words. */
  private _what(r: LogRow, st?: HassEntity): string {
    if (r.state === undefined) return r.message ?? "";
    const id = r.entity_id!;
    // a scene, a button: its state is the time it was used
    if (/^(scene|button|input_button|event)\./.test(id)) return tr("Used");
    const fmt = this._hass?.formatEntityState;
    return st && fmt ? fmt(st, r.state) : r.state;
  }

  /** Who did it: a person, or the automation's or script's name. */
  private _who(r: LogRow): { name: string; icon: string } | undefined {
    const states = this._hass?.states ?? {};
    if (r.context_user_id) {
      const p = Object.keys(states).find((e) => e.startsWith("person.") && states[e].attributes.user_id === r.context_user_id);
      if (p && p !== r.entity_id) return { name: String(states[p].attributes.friendly_name ?? p), icon: "mdi:account-outline" };
    }
    const auto = r.context_domain === "automation" || r.context_domain === "script";
    const name = auto ? (r.context_name ?? r.context_entity_id_name) : undefined;
    return name ? { name, icon: "mdi:robot-outline" } : undefined;
  }

  private _dayName(t: Date): string {
    const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const n = Math.round((day(new Date()) - day(t)) / 86400e3);
    if (n === 0) return tr("Today");
    if (n === 1) return tr("Yesterday");
    return new Intl.DateTimeFormat(language(this._hass), { weekday: "long", day: "numeric", month: "long" }).format(t);
  }

  private _filters(): boolean {
    return (this._config.show_filters ?? true) && (this._config.groups ?? []).length > 1;
  }

  private _pick(name: string) {
    if (name === this._group) return;
    this._group = name;
    this.updateComplete.then(() => this.renderRoot.querySelector(".lines")?.scrollTo({ top: 0 }));
  }

  private _controls(): HeaderItem[] {
    if (!this._config || !this._filters()) return [];
    const c = this._config;
    return [{ name: ALL, label: tr("All") }, ...c.groups!.map((g) => ({ name: g.name, label: g.name }))].map((g) => ({
      id: `activity-${g.name || "all"}`,
      name: g.label,
      tab: true,
      on: this._group === g.name,
      glass: c.filters_glass,
      color: c.filters_color,
      act: () => this._pick(g.name),
    }));
  }

  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    const up = !!this._config && this._config.controls_in_header !== false && this._filters() && hasHeader(this);
    if (!up) returnHeader(this);
    const lent = up ? lendHeader({ owner: this, items: () => this._controls() }) : false;
    if (lent !== this._lent) this._lent = lent;
    else if (lent) refreshHeaders(this);
  }

  private _line(r: LogRow) {
    const c = this._config;
    const e = this._byId.get(r.entity_id!)!;
    const st = this._hass!.states[e.entity];
    const lit = c.icon_style === "colored" && r.state !== undefined && !RESTING.has(r.state);
    const color = c.icon_color ?? e.color ?? e.group?.color;
    const who = c.show_by === false ? undefined : this._who(r);
    const at = new Date(r.when * 1000);
    const m = c.icon_glass ? act({ cls: `mat mat-${c.icon_glass}`, style: matTint(c.icon_color) }, c, "icon") : undefined;
    // the state then, not now: its icon (an open door, a home person)
    const then = st && r.state !== undefined ? { ...st, state: r.state } : st;
    const icon = e.icon ?? (st?.attributes.icon as string | undefined) ?? e.group?.icon;
    return html`<button class="line" @click=${(ev: Event) => runAction(this, this._hass, { entity: e.entity, tap_action: { action: "more-info" } }, "tap", ev.currentTarget as HTMLElement)}>
      <time datetime=${at.toISOString()}>${new Intl.DateTimeFormat(language(this._hass), { hour: "2-digit", minute: "2-digit", hour12: hour12(this._hass) }).format(at)}</time>
      <span class="dot ${lit ? "lit" : ""} ${m?.cls ?? ""}" style="${color ? `--dot:${cssColor(color)};` : ""}${m?.style ?? ""}"
        >${icon ? html`<ha-icon .icon=${icon}></ha-icon>` : html`<ha-state-icon .hass=${this._hass} .stateObj=${then}></ha-state-icon>`}</span
      >
      <span class="txt">
        <span class="main"><b>${e.name ?? st?.attributes.friendly_name ?? r.name ?? e.entity}</b> <span class="what">${this._what(r, st)}</span></span>
        ${who ? html`<span class="by"><ha-icon .icon=${who.icon}></ha-icon>${who.name}</span>` : nothing}
      </span>
    </button>`;
  }

  protected override render() {
    const c = this._config;
    if (!c || !this._hass) return nothing;
    const rows = this._rows;
    let body: unknown;
    if (!this._byId.size) body = html`<div class="hint">${tr("Pick the entities to follow")}</div>`;
    else if (rows === undefined) body = html`<div class="hint">${tr("Loading…")}</div>`;
    else if (rows === "error") body = html`<div class="hint">${tr("The logbook could not be read.")}</div>`;
    else {
      const mine = rows.filter((r) => !this._group || this._byId.get(r.entity_id!)?.group?.name === this._group).slice(0, c.limit ?? 100);
      if (!mine.length) body = html`<div class="hint">${tr("Nothing happened in the last {hours} h", { hours: c.hours ?? 48 })}</div>`;
      else {
        const days: [string, LogRow[]][] = [];
        for (const r of mine) {
          const d = this._dayName(new Date(r.when * 1000));
          if (days[days.length - 1]?.[0] === d) days[days.length - 1][1].push(r);
          else days.push([d, [r]]);
        }
        body = days.map(([d, l]) => html`<div class="day">${d}</div><div class="set">${l.map((r) => this._line(r))}</div>`);
      }
    }
    const f = this._filters() && !this._lent;
    const m = act({ cls: c.filters_glass ? `mat mat-${c.filters_glass}` : "", style: matTint(c.filters_color) }, c, "filters");
    const h = c.height ? screenUnits(c.height) : "";
    return html`<div class="frame surface" style=${h ? `height:${h}` : ""}>
      ${f
        ? html`<div class="filters" role="tablist">
            ${this._controls().map(
              (g) => html`<button role="tab" aria-selected=${g.on ? "true" : "false"} class="chip ${g.on ? "on" : ""} ${m.cls}" style=${m.style} @click=${() => (haptic("selection"), g.act())}>${g.name}</button>`,
            )}
          </div>`
        : nothing}
      <div class="lines">${body}</div>
    </div>`;
  }

  override getCardSize() {
    return 6;
  }

  static override styles = [
    GlassElement.styles,
    surface,
    materials,
    css`
      :host {
        display: block;
        min-width: 0;
        height: 100%;
      }
      .frame {
        box-sizing: border-box;
        height: 100%;
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding: 14px 18px 0;
        border-radius: var(--g-radius);
        color: var(--g-text);
        overflow: hidden;
      }
      .filters {
        flex: none;
        display: flex;
        gap: 6px;
        overflow-x: auto;
        scrollbar-width: none;
      }
      .chip {
        flex: none;
        height: 36px;
        padding: 0 14px;
        border: 0;
        border-radius: 999px;
        background: color-mix(in srgb, var(--g-text) 8%, transparent);
        color: inherit;
        font: inherit;
        font-size: 13.5px;
        font-weight: 600;
        cursor: pointer;
      }
      .chip.on:not(.mat) {
        background: var(--g-text);
        color: var(--glass-home-text-inverse, #fff);
      }
      :host([dark]) .chip.on:not(.mat) {
        color: #1c1c1e;
      }
      .lines {
        flex: 1 1 auto;
        min-height: 0;
        overflow-y: auto;
        overscroll-behavior: contain;
        scrollbar-width: none;
        padding-bottom: 14px;
      }
      .lines::-webkit-scrollbar {
        display: none;
      }
      .day {
        padding: 10px 0 6px;
        font-size: 13px;
        font-weight: 600;
        color: var(--g-text-2);
      }
      .day:first-child {
        padding-top: 0;
      }
      .line {
        position: relative;
        display: grid;
        --line-x: 90px;
        grid-template-columns: 58px 36px minmax(0, 1fr);
        align-items: center;
        gap: 14px;
        width: 100%;
        min-height: 50px;
        padding: 5px 0;
        border: 0;
        background: none;
        color: inherit;
        font: inherit;
        text-align: left;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
      }
      .line:focus-visible {
        outline: 2px solid var(--glass-accent, currentColor);
        outline-offset: -2px;
        border-radius: 14px;
      }
      time {
        white-space: nowrap;
        font-size: 13px;
        font-variant-numeric: tabular-nums;
        color: var(--g-text-2);
      }
      .dot {
        position: relative;
        display: grid;
        place-items: center;
        box-sizing: border-box;
        width: 36px;
        height: 36px;
        border-radius: 50%;
        --mdc-icon-size: 19px;
      }
      .dot:not(.mat) {
        border: 1px solid color-mix(in srgb, var(--g-text) 22%, transparent);
        background: color-mix(in srgb, var(--g-text) 3%, transparent);
      }
      .dot.lit:not(.mat) {
        border-color: transparent;
        background: var(--dot, var(--glass-accent, #34a853));
        color: #fff;
      }
      /* the time line: from one icon to the next, within a day */
      .line:not(:last-child)::after {
        content: "";
        position: absolute;
        right: calc(100% - var(--line-x) - 0.5px);
        top: calc(50% + 18px);
        height: calc(100% - 36px);
        width: 1px;
        background: color-mix(in srgb, var(--g-text) 22%, transparent);
      }
      .dot ha-icon,
      .dot ha-state-icon {
        display: flex;
        color: inherit;
      }
      .txt {
        display: flex;
        flex-direction: column;
        gap: 1px;
        min-width: 0;
      }
      .main {
        font-size: 15px;
        line-height: 1.3;
        overflow-wrap: anywhere;
      }
      .main b {
        font-weight: 600;
      }
      .what {
        margin-left: 4px;
        color: var(--g-text-2);
      }
      .by {
        display: flex;
        align-items: center;
        gap: 4px;
        font-size: 12.5px;
        color: var(--g-text-2);
        --mdc-icon-size: 14px;
      }
      .by ha-icon {
        display: flex;
      }
      .hint {
        padding: 24px 0;
        text-align: center;
        color: var(--g-text-2);
      }
    `,
  ];
}

registerCard("glass-activity", GlassActivity, {
  name: "Glass – activity",
  description: "What happened at home, day by day: Home Assistant's logbook as a time line, with filters and who did it.",
});
