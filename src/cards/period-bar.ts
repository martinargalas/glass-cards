import { tr } from "../i18n";
import { css, html, nothing, unsafeCSS } from "lit";
import { GlassElement } from "../core/glass-element";
import type { BaseCardConfig } from "../core/types";
import { registerCard } from "../core/registry";
import { cardEditor } from "../editor/lazy";
import { control, liquidBar } from "../core/styles";
import { divide, GOO_CSS, GOO_FILTER } from "../core/divide";
import { haptic } from "../core/actions";
import { language } from "../core/settings";
import { PERIOD_PARTS } from "../core/card-parts";
import { materials, matTint, type Material } from "../core/materials";
import { onSelected } from "../core/select";
import { kindName, periodGroup, periodLabel, readPeriod, usesHelpers, writePeriod, type PeriodKind, type PeriodSource } from "../core/period";

/**
 * Period navigation for charts, as one liquid glass bar: ‹ › step back and forth,
 * "now" jumps to the current period, and on the right the period kind (day / month /
 * year) as a drop-down next to the period's name.
 *
 * Without helpers it keeps the period itself (per browser tab, core/period) and charts
 * follow it with glass-chart (`period: true`):
 *
 *   type: custom:glass-period-bar
 *   periods: [day, month, year]   # the drop-down: day | week | month | year (default day, month, year)
 *   group: energy                 # optional: several independent bars on one screen
 *
 * With Home Assistant helpers, for automations and templates that follow the period:
 *
 *   type: custom:glass-period-bar
 *   offset_entity: input_number.counter_graph    # 0 = now, −1 = the one before … (‹ −1, › +1)
 *   select_entity: input_select.graph_day_month_year   # the drop-down; options named Day / Month / Year (Den / Měsíc / Rok …)
 *   kinds: { Dny: day }                           # optional: options whose names aren't recognised
 *   label_entity: input_text.period_name          # optional: what is shown; default the period's name
 *                                                 #   ("Pondělí 27.10.", "Říjen"; short "Po 27.10." when compact / narrow)
 *   current_entity: input_boolean.switch_current  # optional: on with "now", off with ‹ ›
 *   now_label: Aktuálně
 *   compact: true          # phones: smaller controls
 *   center: true           # ‹ the period › in the middle of the pop-up header it sits in (else its own),
 *                          #   "now" and the kinds at the right end
 *   spread: true           # "now" at the left edge, the kind at the right, ‹ the period › centred between
 *   accent: true           # "now", ‹ › and the kind in the dashboard's accent colour, white text
 *   segmented: true        # the kinds side by side (Day | Week | Month), the current one lit – no drop-down
 *   parts: [now]           # only some of it: now | nav | kind (e.g. "now" in a pop-up header,
 *                          #   ‹ › and the kind in a second bar under it); default all
 */
interface PeriodBarConfig extends BaseCardConfig, PeriodSource {
  /** own materials (core/materials), *_color tints them: the bar, the arrows / drop-down / "now"
   *  while current (buttons_*), "now" otherwise (now_*) */
  bar_glass?: Material;
  bar_color?: string;
  buttons_glass?: Material;
  buttons_color?: string;
  now_glass?: Material;
  now_color?: string;
  periods?: PeriodKind[];
  label_entity?: string;
  current_entity?: string;
  now_label?: string;
  /** a tap on the period's name goes back to now (today, this month…); it lights while you look at another */
  label_now?: boolean;
  /** ‹ › at the bar's two ends, the period's name between them – for a phone */
  nav_ends?: boolean;
  compact?: boolean;
  spread?: boolean;
  center?: boolean;
  parts?: ("now" | "nav" | "kind")[];
  /** the kinds side by side, the current one lit, instead of the drop-down (a few of them: day / week / month) */
  segmented?: boolean;
  /** "now", the arrows and the kind in the accent colour (the dock's), a touch lighter at the top */
  accent?: boolean;
  /** segmented: the light divides into the kind picked (default on) */
  animate_kind?: boolean;
  /** the drop-down pops in (default on) */
  animate_menu?: boolean;
}

const hasColor = (v?: string) => !!v && v !== "none";
/** An element's own material (a colour alone tints the default one). */
function part(m: Material | undefined, color: string | undefined, def: Material) {
  const use = m ?? (hasColor(color) ? def : undefined);
  return use ? { cls: `mat mat-${use}`, style: hasColor(color) ? matTint(color) : "--mat-tint:initial;--mat-tinted:initial;--mat-sheen:initial" } : { cls: "", style: "" };
}

/** the current period by kind, in words */
const NOW_NAME: Record<string, string> = { day: "Today", week: "This week", month: "This month", year: "This year" };

class GlassPeriodBar extends GlassElement<PeriodBarConfig> {
  static override popupCapable = false;
  static override wrapTile = true;
  static override parts = PERIOD_PARTS;
  static override properties = { ...GlassElement.properties, _open: { state: true }, _hit: { state: true }, withKinds: { attribute: false }, oneRow: { attribute: false } };
  /** set by the pop-up header around it: the kinds of the pop-up's menu, as its drop-down at the end, ‹ the period › in the middle */
  declare withKinds?: PeriodKind[];
  /** …on a phone: ‹ the period › across the row, the kinds a drop-down at its end */
  declare oneRow?: boolean;
  declare _open: boolean;
  /** The arrow just pressed, lit for a moment (touch screens show no :active). */
  declare _hit?: 1 | -1;
  private _hitTimer?: number;
  private _btn?: { cls: string; style: string };
  private _unsub?: () => void;

  static getConfigElement() {
    return cardEditor("periodBarSpec");
  }

  static getStubConfig() {
    return { periods: ["day", "month", "year"] };
  }

  constructor() {
    super();
    this._open = false;
  }

  protected override validateConfig(c: PeriodBarConfig) {
    this._unsub?.();
    this._unsub = usesHelpers(c) ? undefined : onSelected(periodGroup(c), () => this.requestUpdate());
    return c;
  }

  override connectedCallback() {
    super.connectedCallback();
    if (this._config && !usesHelpers(this._config) && !this._unsub) this._unsub = onSelected(periodGroup(this._config), () => this.requestUpdate());
  }

  protected override updated(changed: Map<string, unknown>) {
    super.updated(changed);
    this.toggleAttribute("compact", !!this._config?.compact);
    this.toggleAttribute("no-menu-anim", this._config?.animate_menu === false);
    if (this._config?.center || this.withKinds) this._centre();
    this._fitLabel();
    this._layMenu();
    // segmented: the lit kind moves to another one as a cell divides (as the dock's highlight)
    const segs = [...(this.shadowRoot?.querySelectorAll<HTMLElement>(".seg") ?? [])];
    const at = segs.findIndex((b) => b.classList.contains("on"));
    const was = this._segAt;
    this._segAt = at;
    if (was !== undefined && was >= 0 && at >= 0 && was !== at && segs[was] && this._config?.animate_kind !== false) divide(segs[at].parentElement!, segs[was], segs[at]);
  }

  /** The period's name as long as there is room for: Wednesday 12/30, Wed 12/30, 12/30. */
  private _fitLabel() {
    const box = this.shadowRoot?.querySelector<HTMLElement>(".label");
    const text = box?.querySelector<HTMLElement>(".main") ?? box;
    this.removeAttribute("fit");
    if (!box?.clientWidth || !text?.querySelector(".tiny")) return;
    const cs = getComputedStyle(box);
    const room = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const over = () => {
      const shown = [...text.children].find((x) => (x as HTMLElement).offsetWidth) as HTMLElement | undefined;
      return !!shown && shown.offsetWidth > room + 0.5;
    };
    for (const fit of ["short", "tiny"]) {
      if (!over()) return;
      this.setAttribute("fit", fit);
    }
  }

  /** center: the middle group shifted so it sits in the middle of the pop-up header around it (its bar's
   *  box, beside the title and the ×), as far as the room beside it lets it. */
  private _centre = () => {
    const mid = this.shadowRoot?.querySelector<HTMLElement>(".bar.center > .mid");
    const end = this.shadowRoot?.querySelector<HTMLElement>(".bar.center > .end");
    if (!mid) return;
    let n: Node | null = this;
    let head: Element | undefined;
    for (let i = 0; n && i < 8; i++) {
      n = n.parentNode instanceof ShadowRoot ? n.parentNode.host : n.parentNode;
      if (n instanceof HTMLElement && n.localName === "glass-popup-header") head = n;
    }
    const box = (head?.shadowRoot?.querySelector(".bar")?.parentElement ?? head ?? this).getBoundingClientRect();
    const own = this.getBoundingClientRect();
    mid.style.transform = "";
    const m = mid.getBoundingClientRect();
    const want = box.left + box.width / 2 - (m.left + m.width / 2);
    const right = (end?.getBoundingClientRect().left ?? own.right) - 8 - m.right;
    const left = own.left - m.left;
    mid.style.transform = `translateX(${Math.max(left, Math.min(right, want))}px)`;
  };

  private _ro?: ResizeObserver;
  override firstUpdated() {
    this._ro?.disconnect();
    this._ro = new ResizeObserver(() => {
      if (this._config?.center || this.withKinds) this._centre();
      this._fitLabel();
    });
    this._ro.observe(this);
  }

  /** Which kind was lit (segmented), to divide from. */
  private _segAt?: number;

  protected watchedEntities(c: PeriodBarConfig) {
    return [c.offset_entity, c.select_entity, c.label_entity, c.current_entity].filter(Boolean) as string[];
  }

  /** The list in the top layer, under its button: inside the header's glass its blur had nothing to blur, and it was cut. */
  private _layMenu() {
    const menu = this.shadowRoot?.querySelector<HTMLElement>(".menu");
    const at = this.shadowRoot?.querySelector<HTMLElement>(".drop")?.getBoundingClientRect();
    if (!menu || !at) return;
    if (menu.showPopover && !menu.matches(":popover-open")) menu.showPopover();
    const vw = document.documentElement.clientWidth;
    menu.style.top = `${Math.round(at.bottom + 8)}px`;
    menu.style.right = `${Math.round(Math.max(8, Math.min(vw - at.right, vw - 8 - menu.offsetWidth)))}px`;
  }
  /** The page scrolled under it: closed, it would stay behind. */
  private _scrolled = (e: Event) => {
    if (!e.composedPath().includes(this)) this._toggle(false);
  };

  /** The drop-down closes on a press anywhere else. */
  private _outside = (e: Event) => {
    if (!e.composedPath().includes(this)) this._toggle(false);
  };

  private _toggle(open = !this._open) {
    this._open = open;
    const on = open ? "addEventListener" : "removeEventListener";
    document[on]("pointerdown", this._outside, true);
    window[on]("scroll", this._scrolled, true);
    window[on]("resize", this._scrolled);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this._ro?.disconnect();
    this._ro = undefined;
    this._unsub?.();
    this._unsub = undefined;
    this._toggle(false);
    clearTimeout(this._hitTimer);
  }

  private _call(domain: string, service: string, data: Record<string, unknown>) {
    return this._hass!.callService(domain, service, data);
  }

  private _step(dir: 1 | -1) {
    const c = this._config;
    haptic();
    this._hit = dir;
    clearTimeout(this._hitTimer);
    this._hitTimer = window.setTimeout(() => (this._hit = undefined), 260);
    if (!usesHelpers(c)) {
      const p = readPeriod(this._hass, c, this._periods);
      return writePeriod(c, { ...p, offset: p.offset + dir });
    }
    this._call("input_number", dir > 0 ? "increment" : "decrement", { entity_id: c.offset_entity });
    if (c.current_entity) this._call("input_boolean", "turn_off", { entity_id: c.current_entity });
  }

  private _now() {
    const c = this._config;
    haptic();
    if (!usesHelpers(c)) return writePeriod(c, { ...readPeriod(this._hass, c, this._periods), offset: 0 });
    const st = this._hass!.states[c.offset_entity!];
    this._call("input_number", "set_value", { entity_id: c.offset_entity, value: Number(st?.attributes.max ?? 0) });
    if (c.current_entity) this._call("input_boolean", "turn_on", { entity_id: c.current_entity });
  }

  private _pick(option: string) {
    haptic("selection");
    this._toggle(false);
    if (!usesHelpers(this._config)) return writePeriod(this._config, { kind: option as PeriodKind, offset: 0 });
    this._call("input_select", "select_option", { entity_id: this._config.select_entity, option });
  }

  /** Without helpers: the kinds in the drop-down. */
  private get _periods(): PeriodKind[] {
    if (this.withKinds?.length) return this.withKinds;
    return this._config.periods?.length ? this._config.periods : ["day", "month", "year"];
  }

  protected override render() {
    const c = this._config;
    const hass = this._hass;
    if (!c || !hass) return nothing;
    const lang = language(hass);
    const cs = lang.startsWith("cs");
    const helpers = usesHelpers(c);
    const period = readPeriod(hass, c, this._periods);
    const off = helpers ? hass.states[c.offset_entity!] : undefined;
    const value = helpers ? Number(off?.state) : period.offset;
    const min = Number(off?.attributes.min ?? -Infinity);
    const max = Number(off?.attributes.max ?? 0);
    const atNow = value >= max;
    // the drop-down: the input_select's options, or the kinds by name
    const sel = c.select_entity ? hass.states[c.select_entity] : undefined;
    const options: [string, string][] = helpers
      ? ((sel?.attributes.options as string[] | undefined) ?? []).map((o) => [o, o])
      : this._periods.map((k) => [k, kindName(k, lang)]);
    const current = helpers ? sel?.state : period.kind;
    // own name: a long and a short one, the bar shows the one that fits (CSS below)
    const own = c.label_entity ? hass.states[c.label_entity]?.state : undefined;
    const label = own ?? html`<span class="long">${periodLabel(period, lang)}</span><span class="short">${periodLabel(period, lang, true)}</span><span class="tiny">${periodLabel(period, lang, "number")}</span>`;
    const shown = c.parts?.length ? c.parts : (["now", "nav", "kind"] as const);
    const parts = this.withKinds && !shown.includes("kind") ? [...shown, "kind" as const] : [...shown];
    const has = (p: "now" | "nav" | "kind") => parts.includes(p);
    // a calendar's navigator: now, ‹ the period ›, and its kind as a drop-down – right-aligned
    const gap = html`<span class="gap"></span>`;
    const bar = part(c.bar_glass, c.bar_color, "frosted");
    const btn = part(c.buttons_glass, c.buttons_color, "dark");
    const nowMat = atNow ? btn : part(c.now_glass, c.now_color, "home");
    this._btn = btn;
    // the kinds alone, side by side: as wide as they are, no room before them
    const segOnly = !!c.segmented && !has("now") && !has("nav");
    // its own width (no container query: nothing in it changes with the width)
    this.toggleAttribute("seg-only", segOnly);
    this.toggleAttribute("accent", !!c.accent);
    const nowPart = html`<button class="now ${atNow ? "on" : ""} ${nowMat.cls}" style=${nowMat.style} aria-label=${c.now_label ?? tr("Now")} @click=${() => this._now()}>
      <span class="now-text">${c.now_label ?? tr("Now")}</span><ha-icon class="now-icon" icon="mdi:calendar-today"></ha-icon>
    </button>`;
    // segmented: the kinds in a track of their own, the lit one moving as a cell divides
    const kindPart =
      options.length > 1 && c.segmented
        ? html`<div class="segs">
            <div class="goo"><i class="pill"></i><i class="drop"></i></div>
            ${GOO_FILTER}
            ${options.map(
              ([o, name]) =>
                html`<button class="seg ${o === current ? `on ${btn.cls}` : ""}" style=${o === current ? btn.style : ""} aria-pressed=${o === current ? "true" : "false"} @click=${() => this._pick(o)}>
                  ${name}
                </button>`,
            )}
          </div>`
        : options.length > 1
        ? html`<button
            class="drop ${this._open ? "open" : ""} ${btn.cls}"
            style=${btn.style}
            aria-label=${tr("Choose period")}
            aria-haspopup="listbox"
            aria-expanded=${this._open ? "true" : "false"}
            @click=${() => this._toggle()}
          >
            <span>${options.find(([id]) => id === current)?.[1] ?? current}</span><ha-icon icon="mdi:chevron-down"></ha-icon>
          </button>`
        : nothing;
    // the parts in the order `parts` gives (default: now, ‹ period ›, kind – right-aligned)
    const order = parts.filter((x, i) => (x === "now" || x === "nav" || x === "kind") && parts.indexOf(x) === i) as ("now" | "nav" | "kind")[];
    const pieces = order.map((x) => (x === "now" ? nowPart : x === "nav" ? this._nav(value, min, atNow, label, cs) : kindPart));
    // kinds first: they stand at the start, the rest at the end
    const kindsFirst = order[0] === "kind" && order.length > 1 && !c.spread;
    const centred = (!!c.center || !!this.withKinds) && !c.spread;
    if (this.withKinds && this.oneRow) {
      return html`<div class="bar lbar ends row ${bar.cls || "control"}" style=${bar.style}>${this._nav(value, min, atNow, label, cs, c.label_now ? period.kind : undefined)}${kindPart}</div>
        ${this._menu(options, current)}`;
    }
    if (c.nav_ends && has("nav")) {
      // the arrows at the ends, the name (and the way back to now) between – the rest left out
      return html`<div class="bar lbar ends ${bar.cls || "control"}" style=${bar.style}>${this._nav(value, min, atNow, label, cs, period.kind)}</div>`;
    }
    return html`<div class="bar lbar ${bar.cls || "control"} ${c.spread ? "spread" : ""} ${centred ? "center" : ""} ${segOnly ? "seg-only" : ""}" style=${bar.style}>
        ${centred
          ? html`<span class="mid">${has("nav") ? this._nav(value, min, atNow, label, cs) : nothing}</span>${has("now") || has("kind")
              ? html`<span class="end">${order.filter((x) => x !== "nav").map((x) => (x === "now" ? nowPart : kindPart))}</span>`
              : nothing}`
          : kindsFirst
          ? html`${pieces[0]}${gap}${pieces.slice(1)}`
          : c.spread
          ? pieces.map((x, i) => html`${i ? gap : nothing}${x}`)
          : html`${segOnly ? nothing : gap}${pieces}`}
      </div>
      ${this._menu(options, current)}`;
  }

  /** ‹ the period's name › */
  /* (the name of now in the period's kind, under the period: where you are, or where a tap takes you back) */
  private _nav(value: number, min: number, atNow: boolean, label: unknown, cs: boolean, kind?: string) {
    const btn = this._btn ?? { cls: "", style: "" };
    return html`<button class="nav ${this._hit === -1 ? "hit" : ""} ${btn.cls}" style=${btn.style} aria-label=${tr("Previous")} ?disabled=${!(value > min)} @click=${() => this._step(-1)}>
          <ha-icon icon="mdi:chevron-left"></ha-icon>
        </button>
        ${label
          ? this._config?.label_now
            ? html`<button class="label to-now ${atNow ? "" : "away"} ${kind ? "two" : ""}" aria-label=${this._config.now_label ?? tr("Now")} ?disabled=${atNow} @click=${() => this._now()}>
                ${kind
                  ? // two lines: the period, under it where you are – this week; looking at another: ↩ back to it
                    html`<span class="main">${label}</span><span class="cap">${atNow ? nothing : html`<ha-icon icon="mdi:arrow-u-left-top"></ha-icon>`}${tr(NOW_NAME[kind] ?? "Now")}</span>`
                  : label}
              </button>`
            : html`<span class="label">${label}</span>`
          : nothing}
        <button class="nav ${this._hit === 1 ? "hit" : ""} ${btn.cls}" style=${btn.style} aria-label=${tr("Next")} ?disabled=${atNow} @click=${() => this._step(1)}>
          <ha-icon icon="mdi:chevron-right"></ha-icon>
        </button>`;
  }

  private _menu(options: [string, string][], current: string | undefined) {
    return html`${this._open && options.length
        ? html`<div class="menu" role="listbox" popover="manual">
            ${options.map(
              ([o, name]) =>
                html`<button role="option" aria-selected=${o === current ? "true" : "false"} class=${o === current ? "cur" : ""} @click=${() => this._pick(o)}>
                  <span>${name}</span>${o === current ? html`<ha-icon icon="mdi:check"></ha-icon>` : nothing}
                </button>`,
            )}
          </div>`
        : nothing}`;
  }

  override getCardSize() {
    return 1;
  }

  static override styles = [
    GlassElement.styles,
    control,
    liquidBar,
    unsafeCSS(GOO_CSS),
    css`
      :host {
        display: block;
        position: relative;
        z-index: 3;
        /* a header around the bar may size the controls to its own height */
        --btn: var(--glass-period-btn, 40px);
      }
      /* phones: smaller controls */
      /* "now" is text; only where the bar is too narrow for it (small phones) a calendar icon */
      :host {
        container-type: inline-size;
      }
      .now-icon {
        display: none;
        --mdc-icon-size: 20px;
      }
      @container (max-width: 379px) {
        .bar .now.now {
          width: var(--btn);
          padding: 0;
          display: grid;
          place-items: center;
        }
        .now-text {
          display: none;
        }
        .now-icon {
          display: flex;
        }
      }
      :host([compact]) {
        --btn: var(--glass-period-btn, 36px);
        --glass-period-label-width: 98px;
        --glass-period-kind-width: 84px;
      }
      :host([compact]) .bar {
        gap: 3px;
      }
      :host([compact]) .drop {
        margin-left: 3px;
      }
      .bar {
        display: flex;
        align-items: center;
        gap: 4px;
        height: calc(var(--btn) + 12px);
        padding: 0 var(--glass-period-inset, 6px);
        color: var(--glass-home-text, #1c1c1e);
      }
      /* inside a glass panel: the panel is the bar's glass – only the controls on it */
      /* own materials: the bar's / buttons' shapes */
      .bar.mat,
      .now.mat,
      .drop.mat {
        border-radius: 999px;
      }
      .nav.mat {
        border-radius: 50%;
      }
      :host([control-glass][nested]:not([on-bare])) .bar.lbar.control {
        border: 0 !important;
        background: none !important;
        box-shadow: none !important;
        -webkit-backdrop-filter: none;
        backdrop-filter: none;
      }
      button {
        font: inherit;
        color: inherit;
        border: 0;
        padding: 0;
        background: none;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        transition:
          transform 0.15s ease,
          background 0.2s ease,
          opacity 0.2s ease;
      }
      button:active {
        transform: scale(0.92);
      }
      ha-icon {
        display: flex;
        --mdc-icon-size: 22px;
      }
      /* the arrows and the drop-down: dark liquid glass, like the thermostat's − / + */
      .nav:not(.mat),
      .drop:not(.mat) {
        color: var(--glass-home-side-text, #fff);
        background: var(--glass-control-bg);
        box-shadow: var(--glass-control-shadow);
        -webkit-backdrop-filter: var(--glass-control-backdrop, none);
        backdrop-filter: var(--glass-control-backdrop, none);
      }
      .nav {
        /* round at any width: on a narrow phone the label gives way, not the arrows */
        flex: none;
        width: var(--btn);
        height: var(--btn);
        border-radius: 50%;
        display: grid;
        place-items: center;
      }
      /* pressed: lighter and a small bump, held a moment so a tap is seen */
      .nav.hit,
      .nav:not(:disabled):active {
        background:
          linear-gradient(180deg, rgba(255, 255, 255, 0.3), rgba(255, 255, 255, 0.1) 60%),
          rgba(var(--glass-home-side-rgb, 22, 30, 46), 0.5);
        transform: scale(0.88);
      }
      .nav:disabled {
        opacity: 0.3;
        cursor: default;
        transform: none;
      }
      /* "now": a quiet pill, dark while the current period is shown */
      .now {
        height: var(--btn);
        margin-right: 6px;
        padding: 0 16px;
        border-radius: 999px;
        font-size: 14px;
        font-weight: 600;
      }
      .now:not(.mat) {
        background: var(--glass-home-control, rgba(118, 118, 128, 0.16));
      }
      /* the current period: the dark glass of the arrows and the drop-down */
      .now.on:not(.mat) {
        color: var(--glass-home-side-text, #fff);
        background: var(--glass-control-bg);
        box-shadow: var(--glass-control-shadow);
        -webkit-backdrop-filter: var(--glass-control-backdrop, none);
        backdrop-filter: var(--glass-control-backdrop, none);
      }
      .gap {
        flex: 1;
      }
      /* spread: the margins are the gaps' job; "now" as wide as the kind, so it is symmetric */
      .bar.spread .now {
        margin-right: 0;
        width: var(--glass-period-kind-width, 104px);
        padding: 0;
      }
      .bar.spread .drop {
        margin-left: 0;
      }
      /* the period's name between the arrows, wide enough that they don't jump */
      .label .short,
      .label .tiny {
        display: none;
      }
      :host([compact]) .label .long {
        display: none;
      }
      :host([compact]) .label .short {
        display: inline;
      }
      @container (max-width: 379px) {
        .label .long {
          display: none;
        }
        .label .short {
          display: inline;
        }
      }
      :host([fit]) .label .long,
      :host([fit="tiny"]) .label .short {
        display: none;
      }
      :host([fit="short"]) .label .short,
      :host([fit="tiny"]) .label .tiny {
        display: inline;
      }
      .label {
        flex: 0 1 var(--glass-period-label-width, 132px);
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        padding: 0 4px;
        text-align: center;
        font-size: 14px;
        font-weight: 600;
        white-space: nowrap;
        font-variant-numeric: tabular-nums;
      }
      /* nav_ends: the arrows at the bar's ends (as far in as from its top), the name across the room between */
      .bar.ends {
        height: 100%;
        min-height: var(--btn);
        padding: 0;
        gap: 6px;
        background: none;
        border: 0;
        box-shadow: none;
        -webkit-backdrop-filter: none;
        backdrop-filter: none;
      }
      .bar.ends .label {
        flex: 1 1 auto;
      }
      /* a phone's header: the kinds' drop-down at its end, as wide as its longest word */
      .bar.row .drop {
        width: var(--glass-period-kind-width, 90px);
        margin-left: 0;
        padding: 0 6px 0 10px;
      }
      .bar.row .label {
        padding: 0 2px;
      }
      /* two lines: the period, and under it now's name – the accent while you are there, a way back when not */
      .label.to-now.two {
        height: var(--btn);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 1px;
        line-height: 1.1;
      }
      .label.to-now.two.away {
        background: none;
        color: inherit;
      }
      .two .main {
        font-size: 15px;
        font-weight: 650;
      }
      .two .cap {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        font-size: 11px;
        font-weight: 600;
        color: var(--glass-accent, #0a84ff);
      }
      .two.away .cap {
        padding: 1px 7px 1px 5px;
        border-radius: 999px;
        background: color-mix(in srgb, var(--glass-accent, #0a84ff) 16%, transparent);
      }
      .two .cap ha-icon {
        --mdc-icon-size: 12px;
      }
      /* label_now: the period's name a button back to now – plain while it is now, lit while another is shown */
      .label.to-now {
        border: 0;
        background: none;
        color: inherit;
        font: inherit;
        font-size: 14px;
        font-weight: 600;
        height: calc(var(--btn) - 8px);
        border-radius: 999px;
        cursor: pointer;
        transition: background 0.25s ease, color 0.25s ease;
      }
      .label.to-now:disabled {
        cursor: default;
      }
      .label.to-now.away {
        background: color-mix(in srgb, var(--glass-accent, #0a84ff) 18%, transparent);
        color: var(--glass-accent, #0a84ff);
      }
      /* accent: the buttons in the dashboard's accent, a touch lighter at the top (as a coloured tile) */
      :host([accent]) .nav.nav,
      :host([accent]) .drop.drop,
      :host([accent]) .seg.on {
        color: #fff;
        opacity: 1;
        background:
          radial-gradient(140% 60% at 20% 0%, color-mix(in srgb, #fff 16%, transparent), transparent 70%),
          linear-gradient(170deg, color-mix(in srgb, var(--glass-accent, #7c8cf0) 84%, #fff 16%), var(--glass-accent, #7c8cf0));
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.25), 0 2px 8px color-mix(in srgb, var(--glass-accent, #7c8cf0) 28%, transparent);
        -webkit-backdrop-filter: none;
        backdrop-filter: none;
      }
      :host([accent]) .nav.nav:disabled {
        opacity: 0.35;
        box-shadow: none;
      }
      /* "now": not filled as the arrows – a ring of the accent, its name in it. While it is now, only a
         faint ring (nothing to go back to); another period shown, the ring strong, with a glow */
      :host([accent]) .now.now {
        color: var(--glass-accent, #7c8cf0);
        opacity: 1;
        background: transparent;
        box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--glass-accent, #7c8cf0) 30%, transparent);
        -webkit-backdrop-filter: none;
        backdrop-filter: none;
        transition:
          box-shadow 0.3s ease,
          background 0.3s ease,
          color 0.3s ease;
      }
      :host([accent]) .now.now.on {
        color: color-mix(in srgb, var(--glass-accent, #7c8cf0) 55%, transparent);
      }
      :host([accent]) .now.now:not(.on) {
        background: color-mix(in srgb, var(--glass-accent, #7c8cf0) 10%, transparent);
        box-shadow:
          inset 0 0 0 2px var(--glass-accent, #7c8cf0),
          0 0 14px color-mix(in srgb, var(--glass-accent, #7c8cf0) 35%, transparent);
      }
      /* segmented alone: the bar as wide as its kinds */
      .bar.seg-only {
        display: inline-flex;
        gap: 2px;
      }
      :host([seg-only]) {
        container-type: normal;
        display: inline-block;
      }
      /* segmented: the kinds side by side, the current one a button of its own */
      .seg {
        flex: none;
        height: var(--btn);
        padding: 0 14px;
        border-radius: 999px;
        font-size: 13px;
        font-weight: 600;
        color: inherit;
        opacity: 0.62;
        transition: opacity 0.2s ease;
      }
      .seg.on {
        opacity: 1;
      }
      /* center: the middle group in the middle (shifted by _centre), the kinds at the end */
      .bar.center {
        display: grid;
        grid-template-columns: 1fr auto;
        gap: 8px;
      }
      .bar.center > .mid {
        justify-self: center;
        display: flex;
        align-items: center;
        gap: 6px;
      }
      /* the period's name a fixed width: the arrows and "now" stay put whatever it says */
      .bar.center > .mid .label {
        flex: none;
        width: var(--glass-period-label-width, 132px);
        box-sizing: border-box;
      }
      .bar.center > .end {
        display: flex;
        align-items: center;
        gap: 6px;
        justify-content: flex-end;
      }
      /* the kinds in a track of their own */
      .segs {
        position: relative;
        flex: none;
        display: inline-flex;
        align-items: center;
        gap: 2px;
        padding: 3px;
        border-radius: 999px;
        background: color-mix(in srgb, currentColor 7%, transparent);
      }
      .segs .seg {
        height: calc(var(--btn) - 2px);
      }
      .bar.seg-only .segs {
        padding: 0;
        background: none;
      }
      .seg {
        position: relative;
        z-index: 1;
      }
      /* dividing: the highlight is the goo's, the lit kind shows only its name */
      .dividing .seg.on {
        background: none !important;
        box-shadow: none !important;
      }
      .seg.on:not(.mat) {
        background: color-mix(in srgb, currentColor 13%, transparent);
      }
      .seg.mat {
        border-radius: 999px;
      }
      /* the kind of period, as a drop-down pill */
      /* fixed widths: switching day / month / year never moves the other controls */
      .drop {
        flex: none;
        width: var(--glass-period-kind-width, 104px);
        box-sizing: border-box;
        justify-content: center;
        display: flex;
        align-items: center;
        gap: 4px;
        height: var(--btn);
        margin-left: 6px;
        padding: 0 8px 0 12px;
        border-radius: 999px;
        font-size: 14px;
        font-weight: 600;
      }
      .drop ha-icon {
        --mdc-icon-size: 20px;
      }
      .drop ha-icon {
        transition: transform 0.25s ease;
      }
      .drop.open ha-icon {
        transform: rotate(180deg);
      }
      .menu {
        position: fixed;
        inset: auto;
        margin: 0;
        min-width: 180px;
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
        animation: pb-in 0.18s ease-out;
        transform-origin: top right;
      }
      :host([no-menu-anim]) .menu {
        animation: none;
      }
      @keyframes pb-in {
        from {
          opacity: 0;
          transform: scale(0.94) translateY(-4px);
        }
      }
      .menu button {
        display: flex;
        align-items: center;
        justify-content: space-between;
        height: 40px;
        padding: 0 14px;
        border-radius: 16px;
        font-size: 14px;
        font-weight: 500;
        text-align: left;
      }
      .menu button:hover {
        background: var(--glass-home-control, rgba(118, 118, 128, 0.12));
      }
      .menu button.cur {
        font-weight: 600;
        color: var(--glass-color-blue, #0a84ff);
      }
      :host([accent]) .menu button.cur {
        color: var(--glass-accent, #0a84ff);
      }
      .menu ha-icon {
        --mdc-icon-size: 18px;
      }
    `,
    materials,
  ];
}

registerCard("glass-period-bar", GlassPeriodBar, {
  name: "Glass – period bar",
  description: "Back / forward / now and a day–month–year drop-down for charts, in one liquid glass bar.",
});
