import { tr } from "../i18n";
import { css, html, nothing, type PropertyValues } from "lit";
import { GlassElement } from "../core/glass-element";
import type { BaseCardConfig, HomeAssistant } from "../core/types";
import { registerCard } from "../core/registry";
import { cardEditor } from "../editor/lazy";
import { control, liquidBar } from "../core/styles";
import { materials, matTint, type Material } from "../core/materials";
import { cssColor } from "../core/colors";
import { buildChildren, forward, type ChildEl, type Mode } from "../core/container";
import { resolveGlass, settings } from "../core/settings";
import { haptic, runAction } from "../core/actions";
import { loansFor, registerHeader, type HeaderItem } from "../core/header-lend";
import { claimDock, isDockPage, dockKept, dockLoan, onDockLoan, type DockLoan } from "../core/dock-lend";
import { onSelected, setOptions, setSelected } from "../core/select";
import type { ActionConfig } from "../core/types";
import { periodGroup, type PeriodKind, type PeriodSource } from "../core/period";
import { conditionEntities, evalCondition, type Condition } from "../core/conditions";
import { POPUP_HEADER_PARTS } from "../core/card-parts";
import { sendSearch } from "../core/search-bus";

/** the accent under a touch of light, as its buttons (.act.picked) */
const ACCENT_BG = "linear-gradient(180deg, rgba(255, 255, 255, 0.14), rgba(255, 255, 255, 0) 60%), var(--glass-accent, var(--glass-dock-active, rgba(40, 44, 52, 0.78)))";

/**
 * Header for a pop-up whose own header is hidden (Bubble Card `show_header: false`):
 * a liquid glass bar with the icon and name, any cards in the middle (e.g. a period
 * bar) and a round close button next to it. Closing removes the pop-up's #hash (in a card's sidebar: closes the sidebar).
 *
 *   type: custom:glass-popup-header
 *   name: Energie
 *   icon: mdi:solar-power-variant
 *   title_width: 352px     # optional: where the cards start (cqw = % of the header's width),
 *                          #   e.g. in line with the content under a side panel
 *   buttons:               # optional: dark pill buttons on the right (like the period bar's controls)
 *     - name: Zapnout vše
 *       icon: mdi:lightbulb-group
 *       tap_action: { action: perform-action, perform_action: light.turn_on, target: { entity_id: all } }
 *       active: { entity: input_boolean.camera_1, state: "on" }   # optional: a choice – dark while
 *                                                                #   active, light otherwise
 *       align: start          # optional: in the left part, right after the name (default: right)
 *       confirm: true         # optional: ask first – the button turns into ✕ and ✓ for a few seconds
 *   search: true           # optional: a search field – what's typed searches the library of a
 *                          #   media player card in the same pop-up
 *   search_placeholder: Hledat hudbu
 *   close: false           # optional: no close button (e.g. a second row of buttons on a phone)
 *   bar_glass: frosted     # optional materials (core/materials), each *_color tints it:
 *   icon_glass: liquid     #   the bar, the icon's circle, the chosen / not chosen buttons
 *   buttons_glass: dark    #   (off_glass) and the close button; fonts / icons colour
 *   close_glass: liquid    #   the name and the icon
 *   cards:
 *     - type: custom:glass-period-bar
 *       offset_entity: input_number.counter_graph
 */
interface PopupHeaderConfig extends BaseCardConfig {
  name?: string;
  /** false: the icon alone, the name not shown – more room for tabs and filters (default true) */
  show_name?: boolean;
  icon?: string;
  cards?: BaseCardConfig[];
  title_width?: string;
  close?: boolean;
  /** the bar's height, px (default: the pop-up's `header_height`, else as the dashboard's own header or 56) */
  bar_height?: number;
  /** the close button's size, px (default: the pop-up's `close_size`, else as tall as the bar) */
  close_size?: number;
  /** on a phone: the pop-up's bottom menu (its periods, its pages) shown in the header, the header's cards in a row
   *  under it (default true) */
  dock?: boolean;
  /** the pop-up's icon: `inline` – in the bar before the name; `apart` – a round of its own before the bar, without
   *  the name; `none`. Default: inline */
  icon_place?: "none" | "apart" | "inline" | "";
  /** the menu in a phone's header: the material of its open item (default: dark) */
  menu_glass?: Material;
  /** the menu in the header: the colour of its open item; accent – the header's drop-downs too */
  menu_color?: string;
  /** a search field: what's typed searches the library of a media player card in the same pop-up */
  search?: boolean;
  /** the search field's text (default Search) */
  search_placeholder?: string;
  buttons?: { name?: string; icon?: string; tap_action?: ActionConfig; active?: Condition; align?: "start" | "end"; confirm?: boolean }[];
  bar_glass?: Material;
  bar_color?: string;
  icon_glass?: Material;
  icon_background?: string;
  buttons_glass?: Material;
  buttons_color?: string;
  off_glass?: Material;
  off_color?: string;
  close_glass?: Material;
  close_color?: string;
}

const has = (v?: string) => !!v && v !== "none";
/** A period bar given the kinds of the pop-up's menu to show as its drop-down. */
type PeriodBarEl = ChildEl & { withKinds?: PeriodKind[]; oneRow?: boolean };
/** class and style of an element with its own material (a colour alone tints the default one) */
const mat = (m: Material | undefined, color: string | undefined, fallback: Material) => {
  const k = m ?? (has(color) ? fallback : undefined);
  return k ? { cls: `mat mat-${k}`, style: matTint(has(color) ? color : undefined) } : { cls: "", style: "" };
};

// the ring of a round ✓ runs out: --left animates (@property doesn't work inside a shadow root)
try {
  CSS.registerProperty({ name: "--left", syntax: "<number>", inherits: false, initialValue: "100" });
} catch {
  /* registered already, or not supported: the ring just stays full */
}

class GlassPopupHeader extends GlassElement<PopupHeaderConfig> {
  static override popupCapable = false;
  static override wrapTile = true;
  static override parts = POPUP_HEADER_PARTS;
  static override properties = { ...GlassElement.properties, _ask: { state: true }, _q: { state: true } };
  /** what's typed in the search field */
  declare _q: string;
  /** the button waiting for ✓ (index in `buttons`), -1 none */
  declare _ask: number;
  private _askTimer?: number;

  constructor() {
    super();
    this._ask = -1;
    this._q = "";
  }

  private _search(text: string) {
    this._q = text;
    sendSearch(this, text);
  }

  /** The pop-up closed (its #hash gone): the search starts empty next time. */
  private _onLoc = () => {
    if (!location.hash && this._q) this._search("");
  };

  private _unreg?: () => void;

  override connectedCallback() {
    super.connectedCallback();
    this._unreg = registerHeader(this);
    this._undock = onDockLoan(this._onDock);
    queueMicrotask(this._onDock);
    window.addEventListener("location-changed", this._onLoc);
    window.addEventListener("popstate", this._onLoc);
  }

  private _searchField() {
    const clear = () => {
      haptic("selection");
      this._search("");
      this.renderRoot.querySelector<HTMLInputElement>(".search input")?.focus();
    };
    return html`<label class="search ${this._config.title_width ? "wide" : ""}">
      <ha-icon icon="mdi:magnify"></ha-icon>
      <input
        type="text"
        enterkeyhint="search"
        autocomplete="off"
        spellcheck="false"
        .value=${this._q}
        placeholder=${this._config.search_placeholder ?? tr("Search")}
        aria-label=${tr("Search")}
        @input=${(e: Event) => this._search((e.target as HTMLInputElement).value)}
        @keydown=${(e: KeyboardEvent) => {
          // typing is for the field – never Home Assistant's keyboard shortcuts
          e.stopPropagation();
          if (e.key === "Escape") clear();
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
        }}
      />
      ${this._q
        ? html`<button class="clr" aria-label=${tr("Clear search")} @click=${(e: Event) => (e.preventDefault(), clear())}>
            <ha-icon icon="mdi:close-circle"></ha-icon>
          </button>`
        : nothing}
    </label>`;
  }

  static getConfigElement() {
    return cardEditor("popupHeaderSpec");
  }

  static getStubConfig() {
    return { name: "Pop-up", icon: "mdi:home", cards: [] };
  }

  private _children: ChildEl[] = [];
  private _mode: Mode = settings.mode;

  protected watchedEntities(c: PopupHeaderConfig) {
    const out = new Set<string>();
    for (const b of c.buttons ?? []) conditionEntities(b.active, undefined, out);
    return out;
  }

  private _build() {
    this._children = buildChildren(this._config.cards, this._hass, {
      nested: true,
      glass: resolveGlass(settings.tile_glass ?? this._config.glass),
      mode: this._mode,
    });
  }

  override setConfig(config: PopupHeaderConfig) {
    super.setConfig(config);
    this._build();
  }

  setMode(mode: Mode) {
    if (mode === this._mode) return;
    this._mode = mode;
    queueMicrotask(this._onDock);
    if (this._config) {
      this._build();
      this.requestUpdate();
    }
  }

  protected override forwardHass(hass: HomeAssistant) {
    forward(this._children, hass);
    if (this._dockEl) this._dockEl.hass = hass;
    if (this._lentEl) this._lentEl.hass = hass;
    if (this._checkEl) this._checkEl.hass = hass;
  }

  /** As Bubble Card closes a pop-up: drop the #hash and tell the frontend the location changed. */
  private _close() {
    haptic();
    if (this._q) this._search("");
    // in a card's sidebar: the sidebar closes (it takes the event)
    const inSheet = new CustomEvent("glass-sheet-close", { bubbles: true, composed: true, cancelable: true });
    this.dispatchEvent(inSheet);
    if (inSheet.defaultPrevented) return;
    if (!location.hash) return;
    history.replaceState(history.state, "", location.href.split("#")[0]);
    window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: true } }));
  }

  private _setAsk(i: number) {
    clearTimeout(this._askTimer);
    this._ask = i;
    // not answered: back to the button after a while
    if (i >= 0) this._askTimer = window.setTimeout(() => (this._ask = -1), 5000);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    window.removeEventListener("location-changed", this._onLoc);
    window.removeEventListener("popstate", this._onLoc);
    this._unreg?.();
    this._unreg = undefined;
    this._undock?.();
    this._undock = undefined;
    this._undockSel?.();
    this._undockSel = undefined;
    this._dock = undefined;
    this._dockEl = undefined;
    this._unlentSel?.();
    this._unlentSel = undefined;
    this._lentEl = undefined;
    setOptions(this._lentGroup, undefined, this);
    claimDock(this, false);
    clearTimeout(this._askTimer);
    this._ask = -1;
  }

  private _buttons(list?: PopupHeaderConfig["buttons"]) {
    return (list ?? []).map((b) => {
      const i = this._config.buttons!.indexOf(b);
      if (i === this._ask) {
        const yes = (e: Event) => {
          this._setAsk(-1);
          runAction(this, this._hass, { tap_action: b.tap_action }, "tap", e.currentTarget as HTMLElement);
        };
        // same size as the button: its content stays (unseen) underneath, the answer lies on top –
        // a named pill gets ✕ and ✓, a round one is the ✓ itself (tap again; it runs out by itself)
        return html`<span class="act ask ${b.name ? "" : "round"}" aria-label=${b.name ?? ""}>
          <span class="keep" aria-hidden="true">
            ${b.icon ? html`<ha-icon .icon=${b.icon}></ha-icon>` : nothing}${b.name ? html`<span>${b.name}</span>` : nothing}
          </span>
          <span class="answer">
            ${b.name
              ? html`<button class="yn" aria-label=${tr("Cancel")} @click=${() => (haptic(), this._setAsk(-1))}>
                    <ha-icon icon="mdi:close"></ha-icon>
                  </button>
                  <button class="yn yes" aria-label=${tr("Confirm")} @click=${yes}><ha-icon icon="mdi:check"></ha-icon></button>`
              : html`<button class="yn yes whole" aria-label=${tr("Confirm")} @click=${yes}>
                  <ha-icon icon="mdi:check"></ha-icon>
                </button>`}
          </span>
        </span>`;
      }
      const off = b.active !== undefined && !!this._hass && !evalCondition(b.active, this._hass);
      const c = this._config;
      const m = off ? mat(c.off_glass, c.off_color, "home") : mat(c.buttons_glass, c.buttons_color, "dark");
      return html`<button
        class="act ${b.name ? "" : "round"} ${off ? "off" : ""} ${m.cls}"
        style=${m.style}
        aria-label=${b.name ?? b.icon ?? ""}
        @click=${(e: Event) =>
          b.confirm ? (haptic(), this._setAsk(i)) : runAction(this, this._hass, { tap_action: b.tap_action }, "tap", e.currentTarget as HTMLElement)}
      >
        ${b.icon ? html`<ha-icon .icon=${b.icon}></ha-icon>` : nothing}${b.name ? html`<span>${b.name}</span>` : nothing}
      </button>`;
    });
  }

  /** On a phone, and beside a main menu (a dock with keep: true): the period bar this header holds, when the menu lent is its kinds – they
   *  become its drop-down, one row instead of two. */
  private _periodBar(l: DockLoan): PeriodBarEl | undefined {
    if (!l.period) return undefined;
    const at = (this._config.cards ?? []).find((c) => c.type === "custom:glass-period-bar" && periodGroup(c as PeriodSource) === l.period);
    return at ? (this._children.find((el) => el.localName === "glass-period-bar") as PeriodBarEl | undefined) : undefined;
  }

  private _undock?: () => void;
  private _undockSel?: () => void;
  /** a phone: the menu its pop-up lent to the dock (its periods, its pages) – drawn here, as the header's own row */
  private _dock?: DockLoan;
  private _onDock = () => {
    if (!this.isConnected) return;
    const l = dockLoan();
    // lent by the pop-up this header is in (its owner an ancestor, across shadow roots)
    let n: Node | null = this;
    let inside = false;
    // (Dashboard Studio's drawing of a pop-up says whose it is itself – the studio is around everything else too)
    while (n && l) {
      if ((!l.studio && n === l.owner) || (n as Node & { glassPopup?: object }).glassPopup === l.owner) inside = true;
      n = n.parentNode ?? (n as ShadowRoot).host ?? null;
    }
    const mine = (this._mode === "mobile" || dockKept()) && this._config?.dock !== false && l && !l.hidden && l.items.length > 1 && inside ? l : undefined;
    const bar = mine && this._periodBar(mine);
    for (const el of this._children)
      if (el.localName === "glass-period-bar") {
        (el as PeriodBarEl).oneRow = this._mode === "mobile";
        (el as PeriodBarEl).withKinds = el === bar ? mine!.items.map((i) => i.id as PeriodKind) : undefined;
      }
    const next = bar ? undefined : mine;
    if (next !== this._dock) {
      this._dock = next;
      this._undockSel?.();
      this._undockSel = next?.subscribe(() => this.requestUpdate());
      if (next && !this._dockEl) this._dockEl = this._makeDock();
      if (!next) this._dockEl = undefined;
      this.toggleAttribute("docked", !!next && this._mode === "mobile");
      this.requestUpdate();
    }
    claimDock(this, !!mine);
  };

  /** The dock drawn in the header: the dashboard's own (the top one on a phone, else the first) – its glass, colours,
   *  its highlight springing between the choices – showing the pop-up's lent menu. */
  private _dockEl?: HTMLElement & { setConfig?(c: unknown): void; hass?: HomeAssistant };
  private _srcIndicator?: string;
  private _makeDock() {
    let dash: Element | undefined;
    for (let n: Node | null = this; n; n = n instanceof ShadowRoot ? n.host : n.parentNode) {
      if ((n as Element).localName === "glass-dashboard") {
        dash = n as Element;
        break;
      }
    }
    const docks: (HTMLElement & { _config?: Record<string, unknown> })[] = [];
    const find = (r: ParentNode | null | undefined, depth: number) => {
      if (!r || depth > 4) return;
      for (const el of r.querySelectorAll<HTMLElement>("*")) {
        if (el.localName === "glass-dock") docks.push(el);
        else if (el.shadowRoot) find(el.shadowRoot, depth + 1);
      }
    };
    find(dash?.shadowRoot, 0);
    const src = docks.find((d) => d.hasAttribute("top")) ?? docks.find((d) => !d.hasAttribute("in-header"));
    this._srcIndicator = src?._config?.indicator as string | undefined;
    const base = src?._config ?? { items: [{ icon: "mdi:circle" }] };
    const el = document.createElement("glass-dock") as NonNullable<typeof this._dockEl>;
    // on the header's glass (its bar's material, set on this element): none of its own
    el.setConfig?.({ ...base, side: undefined, inline: false, in_header: true, bare: true, scroll: false, fade: false, compact: undefined, collapse: undefined, responsive: undefined });
    if (this._hass) el.hass = this._hass;
    return el;
  }

  /** A card's controls lent to the header (a schedule's tabs and buttons): its choices together, then its round buttons. */
  private _lent() {
    // each item with the card that lent it (Glass Studio picks that card on a click)
    const items = loansFor(this).flatMap((l) => l.items().map((it) => ({ ...it, owner: l.owner })));
    if (!items.length) return nothing;
    const c = this._config;
    const tap = (it: HeaderItem) => () => {
      haptic("selection");
      it.act();
    };
    const btn = (it: HeaderItem & { owner?: HTMLElement }) => {
      const off = (it.tab && !it.on) || it.shown !== undefined;
      const own = !off && (it.glass || it.color);
      const m = off ? mat(c.off_glass, c.off_color, "home") : own ? mat(it.glass as Material | undefined, it.color, "dark") : mat(undefined, undefined, "dark");
      return html`<button
        class="act ${it.name ? "" : "round"} ${off ? "off" : ""} ${off ? "" : "picked"} ${it.shown === false ? "hid" : ""} ${m.cls}"
        style=${m.style}
        aria-pressed=${it.shown ?? nothing}
        title=${it.title ?? ""}
        aria-label=${it.name ?? it.title ?? ""}
        .lentBy=${it.owner}
        @click=${tap(it)}
      >
        ${it.dot ? html`<i class="dot" style="--c:${it.dot}"></i>` : nothing}${it.icon ? html`<ha-icon .icon=${it.icon}></ha-icon>` : nothing}${it.name
          ? html`<span>${it.name}</span>`
          : nothing}
      </button>`;
    };
    const tabs = items.filter((i) => i.tab);
    const checks = items.filter((i) => i.check);
    const rest = items.filter((i) => !i.tab && !i.check);
    const drop = checks.length ? this._checkDrop(checks) : nothing;
    // a phone: the choices (a schedule's rooms) one drop-down across what the buttons leave – never two lines, never cut
    if (this._mode === "mobile" && tabs.length > 1) return html`${this._lentDrop(tabs)}${drop}${rest.map(btn)}`;
    return html`${tabs.map(btn)}${tabs.length ? html`<span class="spacer"></span>` : nothing}${drop}${rest.map(btn)}`;
  }

  /** The pop-up's own menu (its pages) as the header's buttons, the open one in the accent (menu_glass / menu_color: its own look). */
  private _menu(l: DockLoan) {
    const c = this._config;
    const cur = l.current();
    const own = !!c.menu_glass || (has(c.menu_color) && c.menu_color !== "accent");
    return html`${l.items.map((it) => {
        const on = it.id === cur;
        const m = !on ? mat(c.off_glass, c.off_color, "home") : own ? mat(c.menu_glass, c.menu_color, "dark") : mat(undefined, undefined, "dark");
        return html`<button class="act ${on ? "picked" : "off"} ${m.cls}" style=${m.style} aria-pressed=${on ? "true" : "false"} @click=${() => (haptic("selection"), on || l.pick(it.id))}>
          <span>${it.name}</span>
        </button>`;
      })}<span class="spacer"></span>`;
  }

  /** What is shown or hidden, each on its own (a calendar's calendars), as one drop-down with checkboxes. */
  private _checkEl?: HTMLElement & { setConfig?(c: unknown): void; hass?: HomeAssistant; checks?: HeaderItem[] };
  private _checkWide?: boolean;
  private _checkDrop(items: HeaderItem[]) {
    const el: NonNullable<GlassPopupHeader["_checkEl"]> = this._checkEl ?? document.createElement("glass-tabs");
    if (!this._checkEl) {
      this._checkEl = el;
      el.style.setProperty("--glass-tabs-drop-bg", ACCENT_BG);
      this._checkWide = undefined;
    }
    const wide = this._mode === "mobile";
    if (wide !== this._checkWide) {
      this._checkWide = wide;
      el.setConfig?.({ type: "custom:glass-tabs", group: `${this._lentGroup}-checks`, style: "dropdown", stretch: wide });
    }
    if (this._hass) el.hass = this._hass;
    el.checks = items;
    return el;
  }

  /** The lent choices as a Tabs drop-down: its own group, offered the choices; a pick runs the choice. */
  private _lentGroup = `glass-header-lent-${Math.random().toString(36).slice(2, 8)}`;
  private _lentEl?: HTMLElement & { setConfig?(c: unknown): void; hass?: HomeAssistant };
  private _lentItems: HeaderItem[] = [];
  private _lentLook?: string;
  private _unlentSel?: () => void;
  private _lentDrop(tabs: HeaderItem[]) {
    const g = this._lentGroup;
    this._lentItems = tabs;
    setOptions(g, tabs.map((t) => ({ id: t.id, name: t.name ?? t.title ?? t.id })), this);
    const on = tabs.find((t) => t.on);
    if (on) setSelected(g, on.id);
    if (!this._lentEl) {
      this._unlentSel = onSelected(g, (id) => {
        const it = this._lentItems.find((t) => t.id === id);
        if (it && !it.on) it.act();
      });
      const el = document.createElement("glass-tabs") as HTMLElement & { setConfig?(c: unknown): void; hass?: HomeAssistant };
      // the dashboard's accent, as its buttons beside it (.act.picked) – the lending card's own material instead
      el.style.setProperty("--glass-tabs-drop-bg", ACCENT_BG);
      if (this._hass) el.hass = this._hass;
      this._lentEl = el;
      this._lentLook = undefined;
    }
    const look = JSON.stringify([tabs[0]?.glass, tabs[0]?.color]);
    if (look !== this._lentLook) {
      this._lentLook = look;
      this._lentEl.setConfig?.({ type: "custom:glass-tabs", group: g, style: "dropdown", stretch: true, tab_glass: tabs[0]?.glass, tab_color: tabs[0]?.color });
    }
    return this._lentEl;
  }

  protected override render() {
    const c = this._config;
    if (!c) return nothing;
    const place = this._iconPlace();
    const apart = place === "apart";
    // apart: the round is its title – no name beside it
    const name = apart || c.show_name === false ? undefined : c.name;
    const plain = place !== "inline" && !name;
    const bar = mat(c.bar_glass, c.bar_color, "frosted");
    const ico = mat(c.icon_glass, undefined, "liquid");
    const icoBg = has(c.icon_background) ? (ico.cls ? matTint(c.icon_background, 70) : `background:${cssColor(c.icon_background)};`) : "";
    // a card's tabs lent to it (a schedule's rooms): on a phone they take the bar, the title its icon alone
    // … and so do cards inside it (a period bar): the name gives way first
    const tabs = this._children.length > 0 || loansFor(this).some((l) => l.items().some((i) => i.tab));
    // beside a main menu: its pages are buttons in the bar, as every other header's choices; a phone: its own dock
    const wide = this._mode !== "mobile" ? this._dock : undefined;
    const dock = wide ? undefined : this._dock;
    return html`${apart ? this._iconBtn() : nothing}${dock ? this._dockEl : nothing}${dock ? this._closeBtn() : nothing}<div class="bar ${dock ? "sub" : ""} ${dock && !this._subHas() ? "gone" : ""} ${bar.cls || "lbar control"} ${plain || dock ? "plain" : ""} ${c.search ? "searching" : ""} ${tabs ? "tabs" : ""} ${c.icon_place === "inline" ? "keep-ico" : ""}" style=${bar.style}>
        ${plain
          ? nothing
          : html`<span class="title" style=${c.title_width ? `width:${c.title_width}` : ""}>
              ${place === "inline"
                ? html`<span class="ico ${ico.cls} ${icoBg ? "own-bg" : ""}" style=${icoBg}
                    ><ha-icon .icon=${c.icon}></ha-icon
                  ></span>`
                : nothing}
              ${name ? html`<span class="name">${name}</span>` : nothing}
            </span>`}
        <div class="mid">
          ${c.search ? this._searchField() : nothing}
          ${this._buttons(c.buttons?.filter((b) => b.align === "start"))}
          ${c.buttons?.some((b) => b.align === "start") ? html`<span class="spacer"></span>` : nothing}
          ${wide ? this._menu(wide) : nothing}
          ${this._children}
          ${this._lent()}
          ${this._buttons(c.buttons?.filter((b) => b.align !== "start"))}
        </div>
      </div>
      ${dock ? nothing : this._closeBtn()}`;
  }

  /** inline beside a phone's dock: the icon in the dock's glass, before its items */
  protected override willUpdate(changed: PropertyValues) {
    super.willUpdate(changed);
    this.toggleAttribute("phone", this._mode === "mobile");
    for (const [name, v] of [["--bar-h", this._config?.bar_height], ["--close-size", this._config?.close_size]] as const)
      if (Number(v) > 0) this.style.setProperty(name, `${Number(v)}px`);
      else this.style.removeProperty(name);
    const el = this._dockEl as (HTMLElement & { setConfig?(c: unknown): void; _config?: Record<string, unknown> }) | undefined;
    const c = this._config;
    // menu_color: accent – the accent itself, as the buttons beside it; the header's drop-downs too
    const accent = c?.menu_color === "accent" && !c.menu_glass;
    for (const [k, v] of [["--glass-tabs-drop-bg", ACCENT_BG], ["--glass-tabs-menu-on", "var(--glass-accent, #0a84ff)"]]) {
      if (accent) this.style.setProperty(k, v);
      else this.style.removeProperty(k);
    }
    const want = { lead_icon: this._dock && this._iconPlace() === "inline" ? c.icon : undefined, indicator: accent ? "accent" : this._srcIndicator, pill_glass: accent ? undefined : (c.menu_glass ?? "dark"), pill_color: !accent && has(c.menu_color) ? c.menu_color : undefined };
    if (el?._config && (Object.keys(want) as (keyof typeof want)[]).some((k) => el._config![k] !== want[k])) el.setConfig?.({ ...el._config, ...want });
    // the dock's glass: the header bar's material, on its element (the header's styles reach it)
    if (el) {
      const bar = mat(c.bar_glass, c.bar_color, "frosted");
      const cls = `dockbar ${bar.cls || "lbar control"}`;
      if (el.className !== cls) el.className = cls;
      if ((el.getAttribute("style") ?? "") !== bar.style) el.setAttribute("style", bar.style);
    }
  }

  /** Where the pop-up's icon goes (the editor's choice, else in the bar – or the menu's row). */
  private _iconPlace(): "none" | "apart" | "inline" {
    const v = this._config.icon_place;
    if (!this._config.icon) return "none";
    return v === "none" || v === "apart" || v === "inline" ? v : "inline";
  }

  /** Under a header turned dock: a row only for what it holds besides its title (cards, buttons, lent controls, search). */
  private _subHas() {
    const c = this._config;
    return !!c.search || !!c.buttons?.length || this._children.length > 0 || loansFor(this).some((l) => l.items().length > 0);
  }

  /** A header turned dock keeps the pop-up's icon: a round of the close button's glass at its start. */
  private _iconBtn() {
    const c = this._config;
    // the round behind the icon: the header bar's material (its dock's, its drop-downs' bar) – the icon's own when set
    const m = c.icon_glass || has(c.icon_background) ? mat(c.icon_glass, c.icon_background, "liquid") : mat(c.bar_glass, c.bar_color, "frosted");
    return html`<span class="close pico ${m.cls || "lbar control"}" style=${m.style} aria-hidden="true"><ha-icon .icon=${c.icon}></ha-icon></span>`;
  }

  /** On a dashboard with a main menu (a dock with keep: true): no close button – its buttons and a tap beside the pop-up
   *  lead away from it. On a phone only where the menu has a button for the pop-up. */
  private _inPage(): boolean {
    for (let n: Node | null = this; n; n = n.parentNode ?? (n as ShadowRoot).host ?? null) {
      const p = (n as Node & { glassPopup?: { _config?: { hash?: string } } }).glassPopup;
      if (p) return dockKept() || isDockPage(p._config?.hash);
    }
    return false;
  }

  private _closeBtn() {
    const c = this._config;
    const close = mat(c.close_glass, c.close_color, "frosted");
    return c.close === false || this._inPage()
      ? nothing
      : html`<button class="close ${close.cls || "lbar control"}" style=${close.style} aria-label=${tr("Close")} @click=${() => this._close()}>
          <ha-icon icon="mdi:close"></ha-icon>
        </button>`;
  }

  override getCardSize() {
    return 1;
  }

  static override styles = [
    GlassElement.styles,
    control,
    liquidBar,
    css`
      /* at night the header bar (and its close button) take the panels' graphite, not white smoke */
      :host([dark]) {
        --glass-bar: var(--glass-panel-bar, linear-gradient(180deg, rgba(36, 39, 47, 0.82), rgba(26, 29, 36, 0.86)));
      }
      :host {
        display: flex;
        align-items: center;
        gap: 12px;
        /* a glass pop-up with header_sticky (default): it stays at the window's top while its cards scroll */
        position: var(--glass-popup-header-pos, relative);
        top: 0;
        z-index: 3;
        /* a glass dashboard's pop-up: as tall as the dashboard's own header (dashboard _fitPopups) */
        --h: var(--bar-h, var(--glass-popup-header-h, 56px));
        /* controls inside: concentric with the bar – as far in from its rounded ends as from its top and bottom */
        --ctl: max(28px, calc(var(--h) - 20px));
        --in: calc((var(--h) - var(--ctl)) / 2);
        --glass-period-btn: var(--ctl);
        --glass-period-inset: var(--in);
        /* title_width may use cqw: a share of the header's width, like the panels under it */
        container-type: inline-size;
        /* the content starts where it did under Bubble Card's own header */
        margin-bottom: var(--glass-popup-header-gap, 4px);
      }
      /* a phone: they are the tiles' round buttons' size */
      :host([phone]) {
        --ctl: min(var(--g-round, 40px), calc(var(--h) - 8px));
      }
      /* a phone: the pop-up's dock menu is the header's row, what the header had a row of its own under it */
      :host([docked]) {
        flex-wrap: wrap;
        row-gap: 8px;
      }
      .bar.sub {
        flex: 1 0 100%;
        order: 3;
      }
      .bar.sub.gone {
        display: none;
      }
      /* the dock in the header: on the bar's glass (classes set on it), in the row – not where a floating dock sits */
      .dockbar {
        /* never wider than the row leaves it: the close button stays beside it, not on a row of its own */
        flex: 1 1 0;
        min-width: 0;
        position: relative;
        inset: auto;
        transform: none;
        margin: 0;
        padding: 0;
      }
      /* the row's ends concentric with its rounded ends: as from its top */
      .bar.sub .mid,
      .bar.sub.tabs .mid {
        padding: 0 calc(var(--in) - 6px);
        overflow: visible;
        -webkit-mask-image: none;
        mask-image: none;
      }
      .bar.sub .mid > :not(.act):not(.spacer):not(.search):first-child,
      .bar.sub .mid > :not(.act):not(.spacer):not(.search):last-child {
        margin-left: 0;
        margin-right: 0;
      }
      /* its icon is up in the header now: the row under it starts with what it holds */
      .bar.sub .title {
        display: none;
      }
      .close.pico {
        cursor: default;
      }
      .close.pico:active {
        transform: none;
      }
      .title {
        flex: none;
        display: flex;
        align-items: center;
        gap: 12px;
        min-width: 0;
        /* too narrow for the buttons: the title is cut, never drawn under them */
        overflow: hidden;
      }
      .bar {
        flex: 1;
        min-width: 0;
        display: flex;
        align-items: center;
        gap: 12px;
        height: var(--h);
        padding: 0 0 0 6px;
        color: var(--glass-home-text, #1c1c1e);
      }
      .ico {
        flex: none;
        width: calc(var(--h) - 12px);
        height: calc(var(--h) - 12px);
        display: grid;
        place-items: center;
      }
      .ico ha-icon {
        --mdc-icon-size: 24px;
        display: flex;
      }
      .name {
        flex: none;
        font-size: 15px;
        font-weight: 600;
        white-space: nowrap;
      }
      /* the cards inside sit on the header's glass (they drop their own) */
      .mid {
        flex: 1;
        min-width: 0;
        display: flex;
        align-items: center;
        justify-content: flex-end;
      }
      .spacer {
        flex: 1;
      }
      /* the search field: a light pill on the bar, concentric with it */
      .mid > .search {
        flex: 0 1 440px;
        min-width: 120px;
        margin: 0 var(--in) 0 18px;
      }
      /* lined up with the content under it (title_width): it takes that column's width */
      .mid > .search.wide {
        flex: 1 1 auto;
      }
      /* a phone: lent tabs (a schedule's rooms) or cards inside it take the bar – the title keeps its icon, and what
         doesn't fit is swiped sideways (pushed to the end while it fits) */
      @container (max-width: 560px) {
        /* …unless all it holds is one drop-down of its own width: the name stays beside it */
        .bar.tabs:not(:has(> .mid > glass-tabs[look="dropdown"]:not([stretch]):only-child)) .name {
          display: none;
        }
        .bar.tabs .mid {
          justify-content: flex-start;
          overflow-x: auto;
          scrollbar-width: none;
          -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 12px, #000 calc(100% - 12px), transparent 100%);
          mask-image: linear-gradient(90deg, transparent 0, #000 12px, #000 calc(100% - 12px), transparent 100%);
          padding: 0 6px;
        }
        .bar.tabs .mid::-webkit-scrollbar {
          display: none;
        }
        .bar.tabs .mid > * {
          flex-shrink: 0;
        }
        .bar.tabs .mid > :first-child {
          margin-left: auto;
        }
      }
      /* a phone: its choices (two dropdowns, a row of chips) take the whole bar – the icon gives way too */
      @container (max-width: 400px) {
        .bar.tabs:not(.keep-ico):has(> .mid > glass-tabs[stretch]) .title,
        .bar.tabs:not(.keep-ico):has(> .mid > :not(glass-tabs[look="dropdown"]):not(glass-period-bar)) .title {
          display: none;
        }
      }
      /* …a period's row keeps it down to the smallest phones */
      @container (max-width: 300px) {
        .bar.tabs:has(> .mid > glass-period-bar) .title {
          display: none;
        }
      }
      /* a phone: the search field takes the whole bar – the title gives way */
      @container (max-width: 560px) {
        .bar.searching .title {
          display: none;
        }
        .bar.searching .mid > .search {
          flex: 1 1 auto;
          min-width: 0;
          margin: 0 4px 0 4px;
        }
      }
      .search {
        display: flex;
        align-items: center;
        gap: 8px;
        height: var(--ctl);
        padding: 0 6px 0 14px;
        border-radius: 999px;
        box-sizing: border-box;
        color: var(--glass-home-text, #1c1c1e);
        /* a field to type in, not a button: lighter, sunk into the bar */
        background: var(--glass-search-bg, rgba(255, 255, 255, 0.58));
        box-shadow:
          inset 0 1px 3px rgba(0, 0, 0, 0.1),
          inset 0 0 0 0.5px rgba(0, 0, 0, 0.08);
        cursor: text;
        transition: box-shadow 0.2s ease, background 0.2s ease;
      }
      .search:focus-within {
        background: var(--glass-search-bg-focus, rgba(255, 255, 255, 0.78));
        box-shadow:
          inset 0 1px 3px rgba(0, 0, 0, 0.1),
          inset 0 0 0 1px rgba(0, 0, 0, 0.12);
      }
      :host([dark]) .search {
        color: var(--glass-home-text, #fff);
        background: var(--glass-search-bg-dark, rgba(0, 0, 0, 0.24));
        box-shadow:
          inset 0 1px 3px rgba(0, 0, 0, 0.35),
          inset 0 0 0 0.5px rgba(255, 255, 255, 0.08);
      }
      :host([dark]) .search:focus-within {
        background: rgba(0, 0, 0, 0.34);
      }
      .search > ha-icon {
        flex: none;
        --mdc-icon-size: 20px;
        display: flex;
        opacity: 0.6;
      }
      .search input {
        flex: 1;
        min-width: 0;
        height: 100%;
        padding: 0;
        border: 0;
        outline: none;
        background: none;
        font: inherit;
        font-size: 15px;
        color: inherit;
      }
      .search input::placeholder {
        color: inherit;
        opacity: 0.55;
      }
      .clr {
        flex: none;
        width: 28px;
        height: 28px;
        padding: 0;
        border: 0;
        border-radius: 50%;
        display: grid;
        place-items: center;
        background: none;
        color: inherit;
        opacity: 0.55;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
      }
      .clr ha-icon {
        --mdc-icon-size: 18px;
        display: flex;
      }
      /* no name or icon (a row of buttons only): the buttons share the bar evenly */
      .plain {
        padding: 0 6px;
      }
      .plain .mid {
        gap: 6px;
      }
      .plain .spacer {
        display: none;
      }
      .plain .act {
        flex: 1;
        min-width: 0;
        margin-left: 0;
        padding: 0 8px;
        justify-content: center;
      }
      /* an icon alone stays round: the words beside it (a drop-down) take the rest */
      .plain .act.round {
        flex: none;
        aspect-ratio: 1;
        width: auto;
        padding: 0;
      }
      .mid > :not(.act):not(.spacer) {
        flex: 1;
        min-width: 0;
      }
      /* a phone: the bar's drop-downs (a pop-up's filters) as its menu's choices – as tall, 5 px in from the bar
         all round, 6 px apart like the bar's buttons (the alarm's Home · Away · Night), sharing its whole width */
      :host([phone]) .bar.tabs {
        padding: 0 5px;
      }
      /* …and a period bar's ‹ › (a row of its own under the menu): as big, as far in from the bar's ends */
      :host([phone]) .bar:not(.sub):has(> .mid > glass-period-bar) {
        padding: 0;
      }
      :host([phone]) .bar .mid:has(> glass-period-bar) {
        padding: 0 5px;
      }
      /* the icon before them: as far in as they are, close to what follows; the drop-down's menu not cut */
      :host([phone]) .bar.tabs:not(.sub) {
        gap: 0;
      }
      :host([phone]) .bar.tabs:not(.sub):has(> .mid > glass-period-bar) .title {
        margin-left: 5px;
      }
      :host([phone]) .bar.tabs:not(.sub):has(> .title) .ico:not(.mat):not(.own-bg) {
        width: 40px;
      }
      :host([phone]) .bar.tabs .mid:has(> glass-period-bar) {
        overflow: visible;
        -webkit-mask-image: none;
        mask-image: none;
      }
      :host([phone]) .bar.tabs .mid > glass-period-bar {
        flex: 1 1 0;
        min-width: 0;
      }
      :host([phone]) .bar .mid > glass-period-bar {
        margin: 0;
        --glass-period-btn: calc(var(--h) - 10px);
        --glass-period-inset: 5px;
      }
      :host([phone]) .bar.tabs .mid:has(> glass-tabs[look="dropdown"]) {
        padding: 0;
        gap: 6px;
        overflow: visible;
        -webkit-mask-image: none;
        mask-image: none;
      }
      :host([phone]) .bar.tabs .mid > glass-tabs[look="dropdown"] {
        flex: 1 1 0;
        min-width: 0;
        margin: 0;
        --glass-period-btn: calc(var(--h) - 10px);
        --glass-tabs-drop-width: 100%;
        --glass-tabs-drop-max: none;
      }
      /* the alarm's modes, a drop-down too: as tall and as wide as the one beside it */
      :host([phone]) .bar.tabs .mid:has(> glass-tabs[look="dropdown"]) > glass-security {
        --ctl: calc(var(--h) - 10px);
        flex: 1 1 0;
        min-width: 0;
      }
      /* one drop-down alone (an activity's groups): half the bar at the most, at its end – the pop-up's name beside it */
      :host([phone]) .bar.tabs:has(> .title .name):has(> .mid > glass-tabs[look="dropdown"]:only-child) > .title {
        display: flex;
        flex: 1 1 0;
        min-width: 0;
      }
      :host([phone]) .bar.tabs:has(> .title .name):has(> .mid > glass-tabs[look="dropdown"]:only-child) .name {
        display: block;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      :host([phone]) .bar.tabs:has(> .title .name):has(> .mid > glass-tabs[look="dropdown"]:only-child) > .mid {
        flex: 0 0 50%;
      }
      /* …and the buttons beside a drop-down (a schedule's settings, +): as tall, the last one concentric with the bar's end */
      :host([phone]) .bar.tabs .mid:has(> glass-tabs[look="dropdown"]) > .act {
        height: calc(var(--h) - 10px);
        margin: 0;
      }
      :host([phone]) .bar.tabs .mid:has(> glass-tabs[look="dropdown"]) > .act.round {
        width: calc(var(--h) - 10px);
      }
      :host([phone]) .bar.tabs .mid:has(> glass-tabs[look="dropdown"]) > .act ha-icon {
        --mdc-icon-size: 20px;
      }
      /* the row under the menu: whatever it holds (the alarm's buttons, a period bar, a schedule's rooms) sits alike –
         as far in from the bar all round */
      :host([phone]) .bar.sub,
      :host([phone]) .bar.sub.tabs {
        padding: 0 6px;
      }
      :host([phone]) .bar.sub .mid,
      :host([phone]) .bar.sub .mid:has(> glass-period-bar),
      :host([phone]) .bar.sub.tabs .mid:has(> glass-tabs[look="dropdown"]) {
        padding: 0 calc(var(--in) - 6px);
      }
      :host([phone]) .bar.sub .mid > glass-period-bar {
        --glass-period-btn: var(--ctl);
        --glass-period-inset: 0px;
      }
      :host([phone]) .bar.sub.tabs .mid > glass-tabs[look="dropdown"] {
        --glass-period-btn: var(--ctl);
      }
      :host([phone]) .bar.sub.tabs .mid:has(> glass-tabs[look="dropdown"]) > .act {
        height: var(--ctl);
      }
      :host([phone]) .bar.sub.tabs .mid:has(> glass-tabs[look="dropdown"]) > .act.round {
        width: var(--ctl);
      }
      :host([phone]) .bar.sub.tabs .mid:has(> glass-tabs[look="dropdown"]) > .act ha-icon {
        --mdc-icon-size: 18px;
      }
      /* a drop-down (glass-tabs style: dropdown – a pop-up's rooms): its own width, at the end of the bar */
      .mid > glass-tabs[look="dropdown"]:not(.act):not(.spacer) {
        flex: none;
      }
      /* …unless it fills the width (stretch): the bar's room shared with the other stretched ones */
      .mid > glass-tabs[stretch]:not(.act):not(.spacer),
      .bar.tabs .mid > glass-tabs[stretch] {
        flex: 1 1 0;
        min-width: 0;
        margin-left: 0;
      }
      /* …side by side with a gap, nothing to scroll – so no faded edges either */
      .bar .mid:has(> glass-tabs[stretch]) {
        gap: 8px;
        overflow: visible;
        -webkit-mask-image: none;
        mask-image: none;
        padding: 0 var(--in) 0 calc(var(--in) - 6px);
      }
      /* the end ones concentric with the bar's rounded ends: as far from them as from its top and bottom */
      .mid > glass-tabs[stretch]:not(.act):not(.spacer):last-child {
        margin-right: 0;
      }
      /* a card inside (e.g. the alarm's buttons, aligned to the end): as far from the bar's end as the search field */
      .mid > :not(.act):not(.spacer):not(.search):last-child {
        margin-right: var(--in);
      }
      /* buttons: the dark liquid glass of the period bar's controls, concentric with the bar */
      .act {
        flex: none;
        display: flex;
        align-items: center;
        gap: 7px;
        height: var(--ctl);
        margin-left: 6px;
        padding: 0 15px 0 12px;
        border: 0;
        border-radius: 999px;
        font: inherit;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        color: var(--glass-home-side-text, #fff);
        background: var(--glass-control-bg);
        box-shadow: var(--glass-control-shadow);
        -webkit-backdrop-filter: var(--glass-control-backdrop, none);
        backdrop-filter: var(--glass-control-backdrop, none);
        transition: transform 0.15s ease;
      }
      /* asking first: the same pill, its content kept unseen underneath, ✕ and ✓ on top */
      .act.ask {
        position: relative;
        cursor: default;
      }
      .keep {
        display: contents;
      }
      .keep > * {
        visibility: hidden;
      }
      .answer {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0 4px;
      }
      .yn {
        flex: none;
        width: var(--ctl);
        height: var(--ctl);
        padding: 0;
        border: 0;
        border-radius: 50%;
        display: grid;
        place-items: center;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        color: inherit;
        background: rgba(255, 255, 255, 0.12);
        transition: transform 0.15s ease;
      }
      .yn.yes {
        color: #fff;
        background: var(--glass-color-orange, #ff9f0a);
      }
      /* a round button is the ✓ itself, a ring running out the 5 s it waits */
      .yn.whole {
        width: 100%;
        height: 100%;
        background:
          radial-gradient(closest-side, var(--glass-color-orange, #ff9f0a) calc(100% - 3px), transparent calc(100% - 2px)),
          conic-gradient(rgba(255, 255, 255, 0.85) calc(var(--left) * 1%), rgba(255, 255, 255, 0.15) 0);
        animation: ask-left 5s linear forwards;
      }
      @keyframes ask-left {
        to {
          --left: 0;
        }
      }
      .answer:has(.whole) {
        padding: 0;
      }
      .yn:active {
        transform: scale(0.9);
      }
      .yn ha-icon {
        --mdc-icon-size: 20px;
        display: flex;
      }
      /* a card's lent controls (a schedule's tab picked, its settings, +): the dashboard's accent – the card's own material (tabs_glass / tabs_color) instead */
      .act.picked:not(.mat) {
        color: #fff;
        background:
          linear-gradient(180deg, rgba(255, 255, 255, 0.14), rgba(255, 255, 255, 0) 60%),
          var(--glass-accent, var(--glass-dock-active, rgba(40, 44, 52, 0.78)));
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.25);
        -webkit-backdrop-filter: none;
        backdrop-filter: none;
      }
      /* a choice that isn't selected: the light pill of the period bar's "now" */
      .act.off {
        color: var(--glass-home-text, #1c1c1e);
        background: var(--glass-home-control, rgba(118, 118, 128, 0.16));
        box-shadow: none;
        -webkit-backdrop-filter: none;
        backdrop-filter: none;
      }
      /* by night a choice that isn't selected stays quiet: a faint flat sheen, no edge, dimmer text */
      :host([dark]) .act.off {
        color: var(--glass-home-text-2, rgba(235, 235, 245, 0.62));
        background: linear-gradient(180deg, rgba(255, 255, 255, 0.08), rgba(255, 255, 255, 0.03));
        box-shadow: none;
      }
      /* something shown or hidden (a calendar): its colour before its name, a ring while hidden */
      .act .dot {
        flex: none;
        width: 9px;
        height: 9px;
        box-sizing: border-box;
        border-radius: 50%;
        background: var(--c);
      }
      .act.hid .dot {
        background: none;
        border: 2px solid var(--c);
      }
      .act.hid span {
        opacity: 0.5;
      }
      .act.round {
        width: var(--ctl);
        padding: 0;
        justify-content: center;
      }
      .act:active {
        transform: scale(0.94);
      }
      .act ha-icon {
        --mdc-icon-size: 18px;
        display: flex;
      }
      .act:last-child {
        margin-right: var(--in);
      }
      /* the left group starts a little after the name */
      .mid > .act:first-child {
        margin-left: 18px;
      }
      /* a plain bar has no name: the row sits evenly, as far from both ends as from its top */
      .plain .mid > .act:first-child {
        margin-left: calc(var(--in) - 6px);
      }
      .plain .act:last-child {
        margin-right: var(--in);
      }
      /* the row under a phone's header: its mid already in from its rounds */
      .bar.sub .mid > .act:last-child {
        margin-right: 0;
      }
      .close {
        flex: none;
        width: var(--h);
        height: var(--h);
        padding: 0;
        border-radius: 50%;
        display: grid;
        place-items: center;
        cursor: pointer;
        font: inherit;
        color: var(--glass-home-text, #1c1c1e);
        -webkit-tap-highlight-color: transparent;
      }
      /* its own size (not the pop-up's icon standing apart, a round as tall as the bar) */
      .close:not(.pico) {
        width: var(--close-size, var(--glass-popup-close, var(--h)));
        height: var(--close-size, var(--glass-popup-close, var(--h)));
      }
      .close:not(.pico) ha-icon {
        --mdc-icon-size: min(24px, calc(var(--close-size, var(--glass-popup-close, 48px)) * 0.5));
      }
      .close:active {
        transform: scale(0.92);
      }
      .close ha-icon {
        --mdc-icon-size: 24px;
        display: flex;
      }
      /* own materials: the shape the bar glass would give */
      .bar.mat,
      .act.mat {
        border-radius: 999px;
      }
      .close.mat,
      .ico.mat,
      .ico.own-bg {
        border-radius: 50%;
      }
      .ico.mat,
      .ico.own-bg {
        width: var(--ctl);
        height: var(--ctl);
        margin: 0 calc(var(--in) - 6px);
      }
      .close.mat {
        border: 0;
      }
    `,
    // after the header's own rules: a picked material replaces the default glass
    materials,
  ];
}

registerCard("glass-popup-header", GlassPopupHeader, {
  name: "Glass – pop-up header",
  description: "Header for a pop-up with its own header hidden: icon, name, cards in the middle and a close button.",
});
