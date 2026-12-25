import { css, html, nothing, type PropertyValues } from "lit";
import { GlassElement } from "../core/glass-element";
import { control, selectable } from "../core/styles";
import type { BaseCardConfig } from "../core/types";
import { registerCard } from "../core/registry";
import { cardEditor } from "../editor/lazy";
import { dropGone, getOptions, getSelected, onOptions, onSelected, setDefault, setSelected, type SelectOption } from "../core/select";
import { haptic } from "../core/actions";
import { materials, matTint, type Material } from "../core/materials";
import { chipRow, chipStyles, revealPicked } from "../core/chips";

/**
 * A segmented switch: picks one id in a group. Cards in a glass panel show for it with
 * a visibility condition (`condition: select, group: …, id: …`) – as they do for an
 * appliance bar's pick.
 *
 *   type: custom:glass-tabs
 *   group: cleaning_mower
 *   default: front                   # picked until one is tapped
 *   tabs:
 *     - { id: front, name: Kamera, icon: mdi:cctv }
 *     - { id: zones, name: Zóny, icon: mdi:map-marker-radius-outline }
 *   tabs_glass: home                 # the track; tab_glass: the current tab (core/materials), *_color tints them
 *   fonts: { tab: {…}, tab_on: {…} } # the text of a tab / the current one (core/typography); icons: the same for icons
 *   style: chips                     # a row of filter chips instead (the alerts' filters): the picked one in the accent
 *   style: dropdown                  # one chip with the picked name and an arrow: the list opens under it (many rooms)
 *
 * Without `tabs` it shows what the group's cards offer: the rooms of panels with `room_group` (e.g. devices_room) –
 * e.g. a drop-down in a pop-up's header over panels of devices.
 */
interface TabsConfig extends BaseCardConfig {
  group: string;
  default?: string;
  /** the tabs – left out: what the group's cards offer (the rooms of panels with a room_group) */
  tabs?: { id: string; name?: string; short_name?: string; icon?: string }[];
  tabs_glass?: Material;
  tabs_color?: string;
  tab_glass?: Material;
  tab_color?: string;
  /** segmented (default): one track, the picked tab in it; chips: a row of filter chips, the picked one in the accent;
   *  dropdown: one chip with the picked name – a tap opens the list */
  style?: "segmented" | "chips" | "dropdown";
  /** in a pop-up's header: fills the width left, shared with other tabs set so */
  stretch?: boolean;
}

const has = (v?: string) => !!v && v !== "none";
/** An element's own material (a colour alone tints the default one). */
function part(m: Material | undefined, color: string | undefined, def: Material) {
  const use = m ?? (has(color) ? def : undefined);
  return use ? { cls: `mat mat-${use}`, style: has(color) ? matTint(color) : "--mat-tint:initial;--mat-tinted:initial;--mat-sheen:initial" } : { cls: "", style: "" };
}

class GlassTabs extends GlassElement<TabsConfig> {
  static override popupCapable = false;
  /** no tile of its own: with `glass` set, it gets one (liquid glass included) */
  static override wrapTile = true;
  static override properties = { ...GlassElement.properties, _cur: { state: true }, _offered: { state: true }, _open: { state: true } };
  /** dropdown: the list open, and where (under its chip, on the screen: drawn in the top layer, over any clipping glass) */
  declare _open?: { top: number; right: number };
  declare _cur?: string;
  declare _offered?: SelectOption[];
  private _unoffer?: () => void;
  private _unsub?: () => void;

  static getConfigElement() {
    return cardEditor("tabsSpec");
  }

  static getStubConfig() {
    return { group: "main", tabs: [{ id: "one", name: "One" }, { id: "two", name: "Two" }] };
  }

  protected override validateConfig(c: TabsConfig) {
    if (!c.group) throw new Error("`group` is required");
    if (c.tabs !== undefined && !Array.isArray(c.tabs)) throw new Error("`tabs` must be a list");
    return c;
  }

  protected watchedEntities() {
    return [];
  }

  override connectedCallback() {
    super.connectedCallback();
    if (!this._config) return;
    const c = this._config;
    // until one is picked: its default, else its first tab – cards shown for a tab (visibility: select) show for it
    const first = c.default ?? c.tabs?.[0]?.id;
    if (first) setDefault(c.group, first);
    if (c.tabs?.length) dropGone(c.group, c.tabs.map((t) => t.id));
    this._cur = getSelected(c.group);
    this._unsub = onSelected(c.group, (id) => (this._cur = id));
    this._offered = getOptions(c.group);
    this._unoffer = onOptions(c.group, (list) => (this._offered = list));
  }

  private _outside = (e: Event) => {
    if (!e.composedPath().includes(this)) this._toggle(false);
  };

  private _toggle(open: boolean) {
    const btn = this.renderRoot.querySelector<HTMLElement>(".drop-btn");
    if (open && btn) {
      const r = btn.getBoundingClientRect();
      this._open = { top: r.bottom + 8, right: window.innerWidth - r.right };
      document.addEventListener("pointerdown", this._outside, true);
    } else {
      this._open = undefined;
      document.removeEventListener("pointerdown", this._outside, true);
    }
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this._toggle(false);
    this._fitRo?.disconnect();
    this._fitRo = undefined;
    this._unsub?.();
    this._unoffer?.();
  }

  /** a row of tabs on a small phone: a name that would be cut gives way to its short one (short_name) – measured, so
   *  it holds in any language and font. Still too long (320 px): smaller letters closer together (tighter) */
  private _fitRo?: ResizeObserver;
  private _fit = () => {
    const row = this.renderRoot.querySelector<HTMLElement>(".tabs");
    if (row && !row.clientWidth) return;
    this.removeAttribute("tight");
    this.removeAttribute("tighter");
    if (!row?.querySelector(".short")) return;
    // (a hidden name measures 0 × 0: never cut)
    const cut = () => [...row.querySelectorAll<HTMLElement>(".tab span")].some((s) => s.scrollWidth > s.clientWidth) || row.scrollWidth > row.clientWidth;
    if (!cut()) return;
    this.setAttribute("tight", "");
    this.toggleAttribute("tighter", cut());
  };

  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    this._fit();
    if (!this._fitRo && this._config?.tabs?.some((t) => t.short_name)) {
      this._fitRo = new ResizeObserver(this._fit);
      this._fitRo.observe(this);
      // the font may come later than the first measure
      void document.fonts?.ready.then(() => this.isConnected && this._fit());
    }
    const style = this._config?.style ?? "segmented";
    if (this.getAttribute("look") !== style) this.setAttribute("look", style);
    this.toggleAttribute("stretch", !!this._config?.stretch);
    if (style === "chips") revealPicked(this.renderRoot);
    // the list in the top layer: over the header's glass, which clips what leaves it
    const menu = this.renderRoot.querySelector<HTMLElement & { showPopover?: () => void }>(".menu");
    if (menu?.showPopover && !menu.matches(":popover-open")) menu.showPopover();
    // …all of it on the screen: under its button, its right edge on the button's, unless that runs it off the
    // left (a drop-down at the start of a phone's header): then from 8 px in, as wide as the screen allows
    if (menu && this._open) {
      const vw = window.innerWidth;
      menu.style.maxWidth = `${vw - 16}px`;
      // (its layout width: the opening animation scales it)
      const w = menu.offsetWidth;
      const right = Math.min(this._open.right, vw - 8 - w);
      if (Math.abs(right - this._open.right) > 0.5) {
        menu.style.right = `${Math.max(8, right)}px`;
        menu.style.transformOrigin = "top left";
      }
    }
  }

  protected override render() {
    const c = this._config;
    // a narrow drop-down's word for a choice (All devices: Devices)
    const short = (t?: { short_name?: string; short?: string }) => t?.short_name ?? t?.short;
    if (!c) return nothing;
    const tabs = c.tabs ?? this._offered ?? [];
    const v = this._cur ?? c.default ?? tabs[0]?.id;
    if (c.style === "dropdown") {
      const picked = tabs.find((t) => t.id === v) ?? tabs[0];
      // the period bar's drop-down: a pill of dark liquid glass (tab_glass: a material of its own)
      const own = part(c.tab_glass, c.tab_color, "dark");
      const open = this._open;
      return html`<button
          class="drop drop-btn ${own.cls} ${open ? "open" : ""}"
          style=${own.style}
          aria-haspopup="listbox"
          aria-expanded=${open ? "true" : "false"}
          @click=${() => (haptic("selection"), this._toggle(!open))}
        >
          <span class="nm">${picked?.name ?? ""}</span>${short(picked) ? html`<span class="nm short">${short(picked)}</span>` : nothing}<ha-icon class="chev" icon="mdi:chevron-down"></ha-icon>
        </button>
        ${open
          ? html`<div class="menu" role="listbox" popover="manual" style="top:${open.top}px;right:${open.right}px">
              ${tabs.map(
                (t) => html`<button
                  role="option"
                  aria-selected=${t.id === v ? "true" : "false"}
                  class=${t.id === v ? "cur" : ""}
                  @click=${() => (haptic("selection"), setSelected(c.group, t.id, c.tabs?.map((o) => o.id)), this._toggle(false))}
                >
                  <span>${t.name ?? t.id}</span>${t.id === v ? html`<ha-icon icon="mdi:check"></ha-icon>` : nothing}
                </button>`,
              )}
            </div>`
          : nothing}`;
    }
    if (c.style === "chips") {
      const chip = has(c.tab_color) || c.tab_glass ? part(c.tab_glass, c.tab_color, "dark") : { cls: "control glass", style: "" };
      return chipRow(tabs, v, (id) => setSelected(c.group, id, c.tabs?.map((o) => o.id)), chip);
    }
    const track = part(c.tabs_glass, c.tabs_color, "home");
    const cur = part(c.tab_glass, c.tab_color, "dark");
    // role="tab": Glass Studio lets a click through to it (the tab opens in the preview, the card picked as well)
    return html`<div class="tabs ${track.cls}" style=${track.style} role="tablist">
      ${tabs.map(
        (t) => html`<button
          class="tab ${t.id === v ? `on ${cur.cls}` : ""}"
          style=${t.id === v ? cur.style : ""}
          role="tab"
          aria-selected=${t.id === v ? "true" : "false"}
          aria-label=${short(t) ? (t.name ?? nothing) : nothing}
          @click=${() => (haptic("selection"), setSelected(c.group, t.id, c.tabs?.map((o) => o.id)))}
        >
          ${t.icon ? html`<ha-icon .icon=${t.icon}></ha-icon>` : nothing}${t.name ? html`<span>${t.name}</span>` : nothing}${t.name && short(t) ? html`<span class="short">${short(t)}</span>` : nothing}
        </button>`,
      )}
    </div>`;
  }

  override getCardSize() {
    return 1;
  }

  static override styles = [
    GlassElement.styles,
    selectable,
    control,
    chipStyles,
    css`
      :host {
        display: block;
      }
      /* in a row (a pop-up's header): chips give way and scroll, the dropdown keeps its size */
      :host([look="chips"]) {
        flex: 1 1 auto;
        min-width: 0;
      }
      :host([look="dropdown"]) {
        flex: none;
        margin-left: 8px;
      }
      /* stretch: the row's room shared out (two drop-downs across a phone's header) */
      :host([stretch]) {
        flex: 1 1 0;
        min-width: 0;
      }
      :host([stretch]) .drop {
        width: 100%;
        max-width: none;
        justify-content: space-between;
      }
      /* stretched into a narrow share (two side by side on a phone, beside the header's icon and close): the
         short name if it has one (All devices: Devices), a size smaller, closer to its ends – the chevron stays */
      :host([stretch]) {
        container-type: inline-size;
      }
      .drop .nm {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .drop .short {
        display: none;
      }
      @container (max-width: 130px) {
        :host([stretch]) .drop {
          min-width: 0;
          padding: 0 6px 0 12px;
          font-size: 14px;
        }
        :host([stretch]) .drop .chev {
          --mdc-icon-size: 18px;
        }
        :host([stretch]) .drop:has(.short) .nm:not(.short) {
          display: none;
        }
        :host([stretch]) .drop .short {
          display: block;
        }
      }
      /* the period bar's drop-down: dark liquid glass, like the thermostat's − / + */
      .drop {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 4px;
        height: var(--glass-period-btn, 40px);
        /* a short pick (All) still a drop-down's width: the word at the start, the chevron at the end */
        min-width: var(--glass-tabs-drop-min, 120px);
        max-width: var(--glass-tabs-drop-max, 220px);
        /* (a phone's header: the bar's share – cards/popup-header) */
        width: var(--glass-tabs-drop-width, auto);
        box-sizing: border-box;
        padding: 0 8px 0 14px;
        border: 0;
        border-radius: 999px;
        font: inherit;
        font-size: 14px;
        font-weight: 600;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        transition: transform 0.15s ease;
      }
      .drop:active {
        transform: scale(0.94);
      }
      .drop:not(.mat) {
        color: var(--glass-home-side-text, #fff);
        /* (a schedule's rooms in a pop-up's header: the accent, set there) */
        background: var(--glass-tabs-drop-bg, var(--glass-control-bg));
        box-shadow: var(--glass-control-shadow);
        -webkit-backdrop-filter: var(--glass-control-backdrop, none);
        backdrop-filter: var(--glass-control-backdrop, none);
      }
      .drop span {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .drop .chev {
        flex: none;
        display: flex;
        --mdc-icon-size: 20px;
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
        animation: tb-in 0.18s ease-out;
        transform-origin: top right;
      }
      @keyframes tb-in {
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
      /* a segmented control – the current one in the dark glass of the other controls */
      .tabs {
        display: flex;
        gap: 4px;
        padding: 4px;
        border-radius: 999px;
      }
      .tabs:not(.mat) {
        background: var(--glass-home-control, rgba(118, 118, 128, 0.16));
      }
      .tab {
        flex: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        height: 40px;
        border: 0;
        border-radius: 999px;
        background: none;
        font: inherit;
        font-size: var(--gt-tab-size, 14px);
        font-weight: var(--gt-tab-weight, 600);
        color: var(--gt-tab-color, var(--glass-home-text, #1c1c1e));
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        transition: background 0.2s ease;
      }
      /* a name on one line: cut short rather than wrapped (three tabs in a narrow sidebar) */
      .tab {
        min-width: 0;
        padding: 0 10px;
      }
      .tab span {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .tab .short,
      :host([tight]) .tab:has(.short) span:not(.short) {
        display: none;
      }
      :host([tight]) .tab .short {
        display: block;
      }
      /* a narrow track (a phone's sidebar: Speakers · Play together · Library): each tab as wide as its name
         asks, the room left shared out – a long name whole rather than three equal shares cutting it */
      :host([in-sidebar]:not([look="chips"]):not([look="dropdown"])) {
        container-type: inline-size;
      }
      @container (max-width: 380px) {
        .tabs .tab {
          flex: 1 1 auto;
          padding: 0 8px;
        }
      }
      :host([tighter]) .tabs {
        gap: 2px;
      }
      :host([tighter]) .tabs .tab {
        padding: 0 5px;
        font-size: min(var(--gt-tab-size, 14px), 12.5px);
      }
      .tab ha-icon {
        flex: none;
        --mdc-icon-size: var(--gi-tab-size, 18px);
        color: var(--gi-tab-color, inherit);
        display: flex;
      }
      .tab.on {
        font-size: var(--gt-tab_on-size, var(--gt-tab-size, 14px));
        font-weight: var(--gt-tab_on-weight, var(--gt-tab-weight, 600));
      }
      .tab.on.mat {
        color: var(--gt-tab_on-color, var(--gt-tab-color, inherit));
      }
      .tab.on ha-icon {
        --mdc-icon-size: var(--gi-tab_on-size, var(--gi-tab-size, 18px));
        color: var(--gi-tab_on-color, var(--gi-tab-color, inherit));
      }
      .tab.on:not(.mat) {
        color: var(--gt-tab_on-color, var(--glass-home-side-text, #fff));
        background: var(--glass-control-bg);
        box-shadow: var(--glass-control-shadow);
        -webkit-backdrop-filter: var(--glass-control-backdrop, none);
        backdrop-filter: var(--glass-control-backdrop, none);
      }
      /* in a sidebar (core/side-styles): the panel's ink on its track, the picked tab in the dashboard's accent –
         as what is picked in the other sidebars */
      :host([in-sidebar]) {
        --line: var(--glass-accent, var(--accent, #0a84ff));
        --g-text: inherit;
        --g-text-2: inherit;
        color: inherit;
      }
      :host([in-sidebar]) .tabs:not(.mat) {
        background: color-mix(in srgb, currentColor 8%, transparent);
      }
      :host([in-sidebar]) .tab {
        color: var(--gt-tab-color, inherit);
      }
      :host([in-sidebar]) .tab.on:not(.mat) {
        color: var(--gt-tab_on-color, #fff);
        background: linear-gradient(180deg, color-mix(in srgb, var(--line) 78%, #fff), var(--line));
        box-shadow: 0 4px 14px color-mix(in srgb, var(--line) 30%, transparent);
        -webkit-backdrop-filter: none;
        backdrop-filter: none;
      }
    `,
    materials,
  ];
}

registerCard("glass-tabs", GlassTabs, {
  name: "Glass – tabs",
  description: "A segmented switch: cards in a panel show for the picked tab (visibility: picked in a group).",
});
