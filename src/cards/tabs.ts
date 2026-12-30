import { css, html, nothing, type PropertyValues } from "lit";
import { GlassElement } from "../core/glass-element";
import { control, selectable } from "../core/styles";
import type { BaseCardConfig } from "../core/types";
import { registerCard } from "../core/registry";
import { cardEditor } from "../editor/lazy";
import { dropGone, getOptions, getSelected, inFloorOrder, onOptions, onSelected, setDefault, setSelected, type SelectOption } from "../core/select";
import { haptic } from "../core/actions";
import { tr } from "../i18n";
import { cssColor } from "../core/colors";
import { DOCK_PLACES, dockNow, giveTabs, hasDockAt, onDockTabs, type DockPlace } from "../core/dock-tabs";
import { iconShift, textShift } from "../core/optical-center";
import { materials, matTint, type Material } from "../core/materials";
import { chipRow, chipStyles, revealPicked } from "../core/chips";
import { dropMenu } from "../core/drop-menu";
import type { HeaderItem } from "../core/header-lend";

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
 *   style: vertical                  # a narrow column, as a lift's buttons: the floors of a house, the top one at the top
 *   count_on: lights                 # after a floor or a room: how many lights are on there (devices: everything that is on)
 *   style: dropdown                  # one chip with the picked name and an arrow: the list opens under it (many rooms)
 *
 *   show: icons                      # a tab's icon (none: its short word) without its name – names: always the name; empty: names
 *                                    #   in a row, icons in a column
 *   dock: left                       # at the dashboard's left dock (right, top, bottom), a capsule after its buttons, in the dock's
 *                                    #   look, while this card is on the page. The dock keeps that name where a phone has it at
 *                                    #   another edge. No such dock on this device: in its place
 *
 * Without `tabs` it shows what the group's cards offer: the rooms of panels with `room_group` (e.g. devices_room) –
 * e.g. a drop-down in a pop-up's header over panels of devices.
 */
interface TabsConfig extends BaseCardConfig {
  group: string;
  /** the tab picked until one is tapped (its id) */
  default?: string;
  /** the tabs – left out: what the group's cards offer (the rooms or floors of panels with a room_group or a floor_group) */
  tabs?: { id: string; name?: string; short_name?: string; icon?: string }[];
  tabs_glass?: Material;
  tabs_color?: string;
  tab_glass?: Material;
  tab_color?: string;
  /** segmented (default): one track, the picked tab in it; chips: a row of filter chips, the picked one in the accent;
   *  vertical: a narrow column, a tab its icon or short word (a floor: its number), the top floor at the top;
   *  dropdown: one chip with the picked name – a tap opens the list */
  style?: "segmented" | "chips" | "dropdown" | "vertical";
  /** after each floor or room its panels offer (floor_group, room_group): how many of its lights – or of all its devices – are on */
  count_on?: "lights" | "devices";
  /** the icon beside that number (default: a bulb, for devices a power sign) and its colour */
  count_icon?: string;
  count_color?: string;
  /** what a tab shows: its icon and name, or its icon alone (none: its short word). Empty: names in a row, icons in a column */
  show?: "names" | "icons";
  /** left, right, top or bottom: at the dashboard's dock on that edge, in a capsule of its own, instead of in its place */
  dock?: DockPlace;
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
  static override properties = { ...GlassElement.properties, _cur: { state: true }, _offered: { state: true }, _open: { state: true }, _docked: { state: true }, checks: { attribute: false } };
  /** set by a pop-up's header: a drop-down of checkboxes instead of tabs, each on or off by itself */
  declare checks?: HeaderItem[];
  /** shown by the dock (`dock`), not here */
  declare _docked?: boolean;
  private _undock?: () => void;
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
    this._undock = onDockTabs(this._dockSeen);
    this._dockSeen();
  }

  /** Is there the dock it is set to? In a pop-up (and a card editor's preview) the tabs stay in their place. */
  private _dockSeen = () => {
    const at = this._config?.dock;
    const was = this._docked;
    this._docked = !!at && DOCK_PLACES.includes(at) && this.isConnected && !this._inPopup() && hasDockAt(this, at);
    // (the dock may have moved to another edge: a column's order is another)
    if (was && this._docked) this.requestUpdate();
  };
  private _inPopup() {
    for (let n: Node | null = this; n; n = n instanceof ShadowRoot ? n.host : n.parentNode) if (["glass-popup", "hui-card-preview", "hui-dialog-edit-card"].includes((n as Element).localName)) return true;
    return false;
  }

  /** A column: set so, or at a side dock. */
  private _column() {
    const c = this._config!;
    const at = this._docked ? dockNow(this, c.dock!) : undefined;
    return at ? at === "left" || at === "right" : c.style === "vertical";
  }
  /** Icons (short words) without names. */
  private _marks() {
    const c = this._config!;
    return c.show ? c.show === "icons" : c.style === "vertical";
  }

  /** The tabs: its own – what they don't say (a floor's level, its icon) from the group's choice of that id – else what the
   *  group's cards offer, floors in the house's order (in a column the top floor at the top). */
  private _tabs(): (SelectOption & { short_name?: string })[] {
    const c = this._config!;
    const column = this._column();
    // (the icon of every floor is for where there is no name)
    const offered = (this._offered ?? []).map((o) => (this._docked || this._marks() || o.id !== "all" ? o : { ...o, icon: undefined }));
    if (c.tabs?.length) return c.tabs.map((t) => ({ ...offered.find((o) => o.id === t.id), ...t }));
    return inFloorOrder(offered, column);
  }

  /** How many lights or devices are on on a floor, in a room (count_on). */
  private _on(t: SelectOption): number {
    const what = this._config?.count_on;
    if (what !== "lights" && what !== "devices") return 0;
    return (t.on ?? []).filter((id) => what === "devices" || id.startsWith("light.")).length;
  }

  /** …after its name – nothing while none is. */
  private _lights(t: SelectOption) {
    const n = this._on(t);
    const c = this._config!;
    const lights = c.count_on === "lights";
    return n
      ? html`<span class="cnt" aria-label=${lights ? tr("{n} lights", { n }) : nothing} style=${has(c.count_color) ? `--count:${cssColor(c.count_color)}` : ""}><ha-icon .icon=${c.count_icon || (lights ? "mdi:lightbulb" : "mdi:power")}></ha-icon>${n}</span>`
      : nothing;
  }

  private _outside = (e: Event) => {
    if (e.composedPath().includes(this)) return;
    // checkboxes are closed by a press beside them: it does nothing else there (a new event in the calendar below)
    if (this.checks) this._swallow(e);
    this._toggle(false);
  };
  /** this press and what comes of it (its release, its click) reach nothing */
  private _swallow(down: Event) {
    const types = ["pointerup", "mousedown", "mouseup", "touchstart", "touchend", "click"];
    const eat = (e: Event) => {
      e.stopImmediatePropagation();
      if (e.type === "click") done();
    };
    const done = () => {
      clearTimeout(timer);
      types.forEach((t) => window.removeEventListener(t, eat, true));
      window.removeEventListener("pointerdown", done, true);
    };
    // (a drag has no click: until the next press, a second at most)
    const timer = setTimeout(done, 1000);
    down.stopImmediatePropagation();
    types.forEach((t) => window.addEventListener(t, eat, true));
    window.addEventListener("pointerdown", done, true);
  }

  /** the screen turned or resized: its button is elsewhere now */
  private _resized = () => this._toggle(false);

  private _toggle(open: boolean) {
    const btn = this.renderRoot.querySelector<HTMLElement>(".drop-btn");
    if (open && btn) {
      const r = btn.getBoundingClientRect();
      this._open = { top: r.bottom + 8, right: window.innerWidth - r.right };
      document.addEventListener("pointerdown", this._outside, true);
      window.addEventListener("resize", this._resized);
    } else {
      this._open = undefined;
      document.removeEventListener("pointerdown", this._outside, true);
      window.removeEventListener("resize", this._resized);
    }
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this._toggle(false);
    this._fitRo?.disconnect();
    this._fitRo = undefined;
    this._unsub?.();
    this._unoffer?.();
    this._undock?.();
    giveTabs(this, undefined);
    this._centerTimers.forEach(clearTimeout);
  }

  /** a column's icons and numbers centred by what is drawn, not by their boxes (core/optical-center) */
  private _centerTimers: ReturnType<typeof setTimeout>[] = [];
  private _center = () => {
    for (const el of this.renderRoot.querySelectorAll<HTMLElement>(".marks .tab > ha-icon, .marks .mark")) {
      const at = this._config?.count_on ? undefined : el.matches(".mark") ? textShift(el) : iconShift(el);
      el.style.transform = at ? `translate(${at[0].toFixed(2)}px, ${at[1].toFixed(2)}px)` : "";
    }
  };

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
    const cut = () => [...row.querySelectorAll<HTMLElement>(".tab span:not(.cnt)")].some((s) => s.scrollWidth > s.clientWidth) || row.scrollWidth > row.clientWidth;
    if (!cut()) return;
    this.setAttribute("tight", "");
    this.toggleAttribute("tighter", cut());
  };

  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    if (changed.has("_config" as any)) this._dockSeen();
    this.toggleAttribute("docked", !!this._docked);
    this._give();
    this._fit();
    if (!this._fitRo && (this._config?.tabs ?? this._offered)?.some((t: { short_name?: string; short?: string }) => t.short_name || t.short)) {
      this._fitRo = new ResizeObserver(this._fit);
      this._fitRo.observe(this);
      // the font may come later than the first measure
      void document.fonts?.ready.then(() => this.isConnected && this._fit());
    }
    const style = this._config?.style ?? "segmented";
    if (this.getAttribute("look") !== style) this.setAttribute("look", style);
    this.toggleAttribute("stretch", !!this._config?.stretch);
    this._centerTimers.forEach(clearTimeout);
    this._centerTimers = [];
    if (this._marks() && !this._docked) {
      this._center();
      // an icon's picture and the font come later than the first drawing
      this._centerTimers = [100, 500, 2000].map((ms) => setTimeout(this._center, ms));
    }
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

  /** Its tabs to the dock, as they are now. */
  private _give() {
    const c = this._config;
    if (!c || !this._docked || !this.isConnected) return giveTabs(this, undefined);
    const tabs = this._tabs();
    giveTabs(this, {
      place: c.dock!,
      owner: this,
      current: this._cur ?? c.default ?? tabs[0]?.id,
      drop: c.style === "dropdown",
      ...(has(c.count_color) ? { count_color: c.count_color } : {}),
      items: tabs.map((t) => ({ id: t.id, name: t.name ?? t.id, icon: t.icon, mark: String(t.level ?? t.short_name ?? t.short ?? t.name ?? t.id), count: this._on(t) || undefined })),
      pick: (id) => (haptic("selection"), setSelected(c.group, id, c.tabs?.map((o) => o.id))),
    });
  }

  protected override render() {
    const c = this._config;
    if (this._docked) return nothing;
    // a narrow drop-down's word for a choice (All devices: Devices)
    const short = (t?: { short_name?: string; short?: string }) => t?.short_name ?? t?.short;
    if (!c) return nothing;
    if (this.checks) return this._checkList(this.checks);
    const tabs = this._tabs();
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
                  <span>${t.name ?? t.id}</span>${this._lights(t)}${t.id === v ? html`<ha-icon icon="mdi:check"></ha-icon>` : nothing}
                </button>`,
              )}
            </div>`
          : nothing}`;
    }
    if (c.style === "chips") {
      const chip = has(c.tab_color) || c.tab_glass ? part(c.tab_glass, c.tab_color, "dark") : { cls: "control glass", style: "" };
      return chipRow(c.count_on ? tabs.map((t) => ({ ...t, count: this._on(t) || undefined })) : tabs, v, (id) => setSelected(c.group, id, c.tabs?.map((o) => o.id)), chip);
    }
    const track = part(c.tabs_glass, c.tabs_color, "home");
    const cur = part(c.tab_glass, c.tab_color, "dark");
    const column = this._column();
    const marks = this._marks();
    // without names: its icon, else a floor's number, else its short word
    const mark = (t: SelectOption & { short_name?: string }) =>
      t.icon ? html`<ha-icon .icon=${t.icon}></ha-icon>` : html`<span class="mark">${t.level ?? short(t) ?? t.name ?? t.id}</span>`;
    // role="tab": Glass Studio lets a click through to it (the tab opens in the preview, the card picked as well)
    return html`<div class="tabs ${column ? "column" : ""} ${marks ? `marks ${c.count_on ? "counted" : ""}` : !column && tabs.some((t) => t.level !== undefined) ? "floors" : ""} ${track.cls}" style=${track.style} role="tablist" aria-orientation=${column ? "vertical" : nothing}>
      ${tabs.map(
        (t) => html`<button
          class="tab ${t.id === v ? `on ${cur.cls}` : ""}"
          style=${t.id === v ? cur.style : ""}
          role="tab"
          aria-selected=${t.id === v ? "true" : "false"}
          aria-label=${marks || short(t) ? (t.name ?? nothing) : nothing}
          title=${marks ? (t.name ?? nothing) : nothing}
          @click=${() => (haptic("selection"), setSelected(c.group, t.id, c.tabs?.map((o) => o.id)))}
        >
          ${marks
            ? mark(t)
            : html`${t.icon ? html`<ha-icon .icon=${t.icon}></ha-icon>` : nothing}${t.name ? html`<span>${t.name}</span>` : nothing}${t.name && short(t) ? html`<span class="short">${short(t)}</span>` : nothing}`}${this._lights(t)}
        </button>`,
      )}
    </div>`;
  }

  /** The drop-down of checkboxes: it stays open while they are ticked. */
  private _checkList(items: HeaderItem[]) {
    const c = this._config!;
    const own = part(c.tab_glass, c.tab_color, "dark");
    const open = this._open;
    const n = items.filter((i) => i.shown).length;
    return html`<button
        class="drop drop-btn ${own.cls} ${open ? "open" : ""}"
        style=${own.style}
        aria-haspopup="menu"
        aria-expanded=${open ? "true" : "false"}
        @click=${() => (haptic("selection"), this._toggle(!open))}
      >
        <span class="nm">${items[0]?.check ?? ""}</span>${n < items.length ? html`<span class="some">${n}/${items.length}</span>` : nothing}<ha-icon class="chev" icon="mdi:chevron-down"></ha-icon>
      </button>
      ${open
        ? html`<div class="menu checks" role="menu" popover="manual" style="top:${open.top}px;right:${open.right}px">
            ${items.map(
              (i) => html`<button role="menuitemcheckbox" aria-checked=${i.shown ? "true" : "false"} style=${i.dot ? `--c:${i.dot}` : ""} @click=${() => i.act()}>
                <i class="box ${i.shown ? "on" : ""}"><ha-icon icon="mdi:check-bold"></ha-icon></i><span>${i.name ?? i.title ?? i.id}</span>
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
    selectable,
    control,
    chipStyles,
    dropMenu,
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
        /* (the name whole rather than the count) */
        :host([stretch]) .drop .some {
          display: none;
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
      /* checkboxes: how many of them are on, once not all are */
      .drop .some {
        flex: none;
        margin-left: auto;
        font-size: 12px;
        opacity: 0.8;
        font-variant-numeric: tabular-nums;
      }
      .menu.checks button {
        justify-content: flex-start;
        min-height: 44px;
      }
      /* the box in the choice's own colour: filled with a tick, or its outline */
      .box {
        flex: none;
        display: grid;
        place-items: center;
        width: 22px;
        height: 22px;
        box-sizing: border-box;
        border-radius: 7px;
        border: 2px solid var(--c, var(--glass-accent, #0a84ff));
        color: #fff;
        transition: background 0.18s ease;
      }
      .box.on {
        background: var(--c, var(--glass-accent, #0a84ff));
      }
      .box ha-icon {
        --mdc-icon-size: 14px;
        display: flex;
        opacity: 0;
        transform: scale(0.5);
        transition:
          opacity 0.18s ease,
          transform 0.22s cubic-bezier(0.34, 1.6, 0.64, 1);
      }
      .box.on ha-icon {
        opacity: 1;
        transform: none;
      }
      .menu.checks button:not([aria-checked="true"]) span {
        opacity: 0.6;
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
      /* what is on on a floor: a small lit bulb and how many */
      .cnt {
        flex: none;
        display: inline-flex;
        align-items: center;
        gap: 1px;
        font-size: 12px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        opacity: 0.85;
      }
      .tab .cnt ha-icon,
      .tab.on .cnt ha-icon,
      .cnt ha-icon {
        --mdc-icon-size: 15px;
        filter: none;
        color: var(--count, #f5a300);
      }
      .menu .cnt {
        margin-left: auto;
      }
      /* a column: round tabs one under another, as wide as a lift's buttons */
      :host([look="vertical"]) {
        flex: none;
        width: max-content;
        align-self: center;
        justify-self: center;
      }
      .tabs.column {
        flex-direction: column;
      }
      /* …with names: as wide as the longest */
      .column .tab {
        flex: none;
        padding: 0 18px;
      }
      .tabs.column:not(.marks) {
        border-radius: 24px;
      }
      /* without names: round tabs */
      .marks .tab {
        flex: none;
        justify-content: center;
        flex-direction: column;
        gap: 0;
        min-width: 50px;
        height: 50px;
        padding: 0 8px;
      }
      /* room for what is on under each */
      .marks.counted .tab {
        height: 58px;
      }
      :host([look="segmented"]) .marks {
        width: max-content;
        max-width: 100%;
        box-sizing: border-box;
        margin: 0 auto;
      }
      :host([docked]) {
        display: none !important;
      }
      .marks .mark {
        font-size: var(--gt-tab-size, 17px);
        line-height: 1.15;
      }
      .marks .tab > ha-icon {
        --mdc-icon-size: var(--gi-tab-size, 22px);
      }
      .marks .tab.on > ha-icon {
        --mdc-icon-size: var(--gi-tab_on-size, var(--gi-tab-size, 22px));
      }
      .marks .cnt {
        line-height: 1.1;
      }
      .tab .short,
      :host([tight]) .tab:has(.short) span:not(.short, .cnt) {
        display: none;
      }
      :host([tight]) .tab .short {
        display: block;
      }
      /* floors on a phone: whole names, each tab as wide as its own – the lights under the name, no icon beside it */
      :host([tight]) .floors .tab {
        flex: 1 1 auto;
        flex-direction: column;
        gap: 1px;
        height: 46px;
        padding: 0 8px;
      }
      :host([tight]) .floors .tab > span:not(.cnt) {
        max-width: 100%;
      }
      :host([tight]) .floors .tab > ha-icon {
        display: none;
      }
      :host([tight]) .floors .cnt {
        line-height: 1;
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
