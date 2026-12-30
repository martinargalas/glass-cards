import { hasBackground, type CardBackground } from "../core/card-background";
import { tr } from "../i18n";
import type { PropertyValues } from "lit";
import { css, html, nothing } from "lit";
import { GlassElement } from "../core/glass-element";
import type { BaseCardConfig, GlassMode, HomeAssistant } from "../core/types";
import { registerCard } from "../core/registry";
import { cardEditor } from "../editor/lazy";
import { gridGrips, selectable, sideDayVars, sideFrostedVars, sideMonoVars, sideVars, surface } from "../core/styles";
import { buildChildren, cardSource, forward, visibleChildren, type ChildEl, type Mode } from "../core/container";
import { announcePages, hasIndicator, onPageGo, onPages, pageScope } from "../core/pages";
import { conditionEntities, usesScreen, usesSelect } from "../core/conditions";
import { getOptions, getSelected, onAnySelected, onOptions, setDefault, setOptions, type SelectOption } from "../core/select";
import { devicesOn, floorOfCard, roomName, roomOf } from "../core/rooms";
import { resolveGlass, settings } from "../core/settings";
import { LiquidController } from "../core/liquid";
import { enter, inIntro, inStudio, leave, motionOn, movers, onPageBack } from "../core/motion";
import { dragGridLine, dragResult, screenUnits, splitTracks, trackCss as tracks, trackList, trackOne } from "../core/layout";
import { PANEL_PARTS } from "../core/card-parts";
import { dragScroll } from "../core/drag-scroll";
import { pageScrim } from "../core/page-scrim";
import { PanelFold, type FoldSetting } from "../core/fold";

/**
 * Glass container that composes other cards. The panel owns the only backdrop blur;
 * glass cards inside render flat, which is what keeps the dashboard fast.
 *
 *   type: custom:glass-panel
 *   layout: row            # row | column | grid
 *   columns: 3             # grid only
 *   gap: 16
 *   padding: 20
 *   align: center          # cross axis
 *   justify: space-between # main axis
 *   title: Obývák          # optional heading with a separator line (inside a panel: a room card name)
 *   icon: mdi:sofa
 *   description: …         # optional: a short line under the title
 *   collapsible: true      # the title a header to fold the cards away (closed to start; open: true)
 *   masonry: true          # grid: cards as tall as their content, packed without gaps
 *   masonry_fill: true     # … stretched so every column ends at the panel's bottom
 *   min_column_width: 180  # grid: as many columns as fit at this width, instead of `columns`
 *   tile_glass: frosted    # optional glass tier for the cards inside (default: dashboard tile_glass, else the panel's)
 *   bar: true              # optional: the liquid glass bars' material (clear, bright rims) instead of a tile – while no glass is picked
 *   role: sidebar          # optional: look's side-column material (panel = look's panel glass), even when nested
 *   control_glass: liquid  # optional tier for their buttons / chips / people (default: dashboard control_glass, else the card's)
 *   room_group: devices_room  # optional: only the cards of the room picked in this select group (a card's `room`, else its
 *                          #   entity's area) – the panel gone when none is left; its rooms offered to the group's pickers
 *   count: true            # optional: after the title, how many cards it shows (how many of them are on)
 *   empty: No devices here # optional: a line in its place while none of its cards shows (all of them hidden or room-filtered)
 *   cards:
 *     - type: custom:glass-status-bar
 *       view_layout: { grow: 1 }
 *     - type: custom:glass-people
 */
interface PanelConfig extends BaseCardConfig {
  cards: BaseCardConfig[];
  tile_glass?: GlassMode;
  /** Grid: every card the same height (default on tablets / computers) or each row as tall as it needs (phones). */
  equal_rows?: boolean | "true" | "false";
  /** Grid: each card only as tall as its content, packed into the columns without gaps (left to right, like a wall). */
  masonry?: boolean;
  /** masonry: the cards share out the height the panel has beyond its tallest column */
  masonry_fill?: boolean;
  /** Grid: as many columns as fit at this width (px) instead of a fixed `columns` – e.g. two on a wide phone, one on a narrow one. */
  min_column_width?: number;
  control_glass?: GlassMode;
  layout?: "row" | "column" | "grid";
  wrap?: boolean;
  /** Row: a strip that scrolls sideways (swipe), the cards snapping to its start – e.g. rooms on a phone. */
  scroll?: boolean;
  /** scroll: each card's width (px or CSS); its height is the panel's `height` / the row's */
  item_width?: number | string;
  /** scroll: the strip runs this many px past the panel's sides, e.g. to the screen's edges; its first card stays in line */
  scroll_bleed?: number;
  columns?: number;
  rows?: number;
  /** grid: own column widths, e.g. "2 1" (shares), "60% 40%", "300px 1" – the number of columns follows. */
  column_widths?: string | (string | number)[];
  /** grid: own row heights, as column_widths. */
  row_heights?: string | (string | number)[];
  /** grid: every row this tall (px or CSS; after the ones row_heights sets) – with `scroll`, the rows past the panel's height scroll up and down inside it. */
  row_height?: number | string;
  gap?: number;
  padding?: number | string;
  align?: string;
  justify?: string;
  title?: string;
  icon?: string;
  /** a short line under the title: what the cards below are for */
  description?: string;
  /** the title a header that folds the cards away – closed to start (`open: true`: open) */
  collapsible?: boolean;
  /** collapsible: open to start */
  open?: boolean;
  height?: string;
  /**
   * A top-level surface wherever the panel sits (e.g. inside a pop-up layout): `panel` takes
   * the look's panel glass, `sidebar` the look's side-column material (Apple Home: dark liquid).
   */
  role?: "panel" | "sidebar";
  /** The material of the liquid glass bars (thermostat, light, period bar) instead of a tile. */
  bar?: boolean;
  /**
   * Pages: only as many rows of cards as fit the screen (under the header, down to the dashboard's
   * bottom), the rest on the next pages – turned from a menu (a tap on the picked room again, its
   * dots), by a swipe up / down or the wheel. A page breaks only between rows no card spans.
   */
  pages?: boolean;
  /** pages: the panel's own dots at its right edge – default: only while no menu shows the pages */
  page_dots?: boolean | "true" | "false";
  /** pages: the dock at the screen's bottom keeps its room – no card under it */
  pages_avoid_dock?: boolean;
  /** pages, grid: all on one page – its rows (the px ones row_heights sets) grow alike down to the screen's bottom; empty rows (another room's) left out */
  pages_fill?: boolean;
  /** pages: picks (a room of the dock, say – ids of a select group) where the panel keeps scrolling */
  pages_off?: string[];
  /** only the cards of the room picked in this select group (a card's `room`, else its entity's area; `all`: every one) –
   *  the panel hidden while none is left; the rooms of its cards are offered to the group's pickers (glass-tabs, the dock) */
  room_group?: string;
  /** only the cards of the floor picked in this select group (a card's `floor`, else its room's or its entities' area's floor
   *  in Home Assistant; `all`: every one) – the floors of its cards are offered to the group's pickers, as with room_group */
  floor_group?: string;
  /** a page of the dashboard (shown for a dock's button): frosted – the wallpaper behind it turns to milky glass while it is shown, as behind a pop-up */
  scrim?: "none" | "frosted";
  /** after the title: how many cards it shows – and how many of them are on */
  count?: boolean;
  /** a line in its place while none of its cards shows – each hidden, or a panel inside with none in the room picked */
  empty?: string;
  /** false: this one stays put on a dashboard whose panels fold away by their edges (its `fold_panels`) */
  fold?: boolean;
}

/** A grid somewhere in it that lays out its cards: its own, or of a panel inside. */
const hasGrid = (c: any): boolean => c?.type === "custom:glass-panel" && ((c.layout === "grid" && (c.cards?.length ?? 0) > 1) || (c.cards ?? []).some(hasGrid));

/** one object per offer key: the same panel (by what it holds) offers under the same source, however often it is built */
const offerKeys = new Map<string, object>();
const offerKey = (k: string) => offerKeys.get(k) ?? (offerKeys.set(k, {}), offerKeys.get(k)!);

/** what a room filter picks to show every room */
const ALL_ROOMS = "all";
/** states in which a card's device counts as off (the title's count) */
const OFF_STATES = ["off", "idle", "standby", "closed", "unavailable", "unknown", "docked", "locked", "paused"];

/** The most a header above the dashboard makes pages_fill's rows lower (px): HA's own is 56, a notch adds to it */
const MAX_HEADER = 100;

class GlassPanel extends GlassElement<PanelConfig> {
  static override popupCapable = false;
  static override parts = PANEL_PARTS;
  static getConfigElement() {
    return cardEditor("panelSpec");
  }

  private _children: ChildEl[] = [];
  private _mode: Mode = settings.mode;

  static getStubConfig() {
    return { layout: "column", cards: [] };
  }

  protected override validateConfig(c: PanelConfig) {
    if (!Array.isArray(c.cards)) throw new Error("`cards` must be a list");
    return c;
  }

  /** The entities the cards' visibility conditions read: a change shows or hides a card. */
  protected watchedEntities(c: PanelConfig) {
    const out = new Set<string>();
    for (const card of c.cards ?? []) conditionEntities((card as { visibility?: any }).visibility, undefined, out);
    // the title's count: how many of its cards' devices are on
    if (c.count)
      for (const card of c.cards ?? []) {
        const id = (card as { entity?: unknown }).entity;
        if (typeof id === "string") out.add(id);
      }
    return out;
  }

  /** A card with a screen condition: the window's size decides – checked again when it changes. */
  private _onResize = () => {
    if ((this._config?.cards ?? []).some((card) => usesScreen((card as { visibility?: any }).visibility))) this.requestUpdate();
  };

  /** A card shown by what is picked in a group: a tap elsewhere on the screen decides. */
  private _unsel?: () => void;
  private _unback?: () => void;
  private _onSelect = () => {
    if (!this._config?.room_group && !this._config?.floor_group && !(this._config?.cards ?? []).some((card) => usesSelect((card as { visibility?: any }).visibility))) return;
    // another room: its first page – and a paged panel shown from its top (the room before may have scrolled the screen)
    this._page = 0;
    if (this._config?.pages) this._toTop = true;
    // another page: what leaves sinks away first, then the new cards rise in (core/motion)
    const shown = this._shown;
    if (this._config.floor_group) this._measureTall();
    if (!shown || !motionOn() || inStudio(this)) return this.requestUpdate();
    const next = new Set(this._visible());
    const going = [...shown].filter((el) => !next.has(el) && el.isConnected);
    const turn = ++this._turn;
    const show = (cleanup?: () => void) => {
      if (turn !== this._turn) return cleanup?.();
      this._entering = true;
      this.requestUpdate();
      if (cleanup) this.updateComplete.then(cleanup);
    };
    if (!going.length) return show();
    leave(going as HTMLElement[]).then(show);
  };
  /** The cards shown now: their visibility conditions hold and, with a room_group, they are in the room picked. */
  private _visible(): ChildEl[] {
    const vis = this._onFloor(visibleChildren(this._children, this._hass));
    const g = this._config?.room_group;
    if (!g) return vis;
    const room = getSelected(g) ?? ALL_ROOMS;
    // a room no card offers (any more): every room, as the pickers show it
    if (room === ALL_ROOMS || !getOptions(g)?.some((o) => o.id === room)) return vis;
    return vis.filter((el) => this._roomOfCard(el) === room);
  }

  /** floor_group: the cards of the floor picked. */
  private _onFloor(vis: ChildEl[]): ChildEl[] {
    const g = this._config?.floor_group;
    const floor = g && getSelected(g);
    if (!g || !floor || floor === ALL_ROOMS || !getOptions(g)?.some((o) => o.id === floor)) return vis;
    return vis.filter((el) => floorOfCard(this._hass, cardSource.get(el))?.id === floor);
  }

  /** floor_group: the cards of the other floors. Each leaves an empty place at the end, so the cards shown keep their
   *  size and the panel – with the page or the pop-up round it – its own, whichever floor is picked. */
  private _others(shown: ChildEl[]): ChildEl[] {
    if (!this._config?.floor_group || !shown.length || (this._config.layout ?? "column") === "row") return [];
    const all = visibleChildren(this._children, this._hass);
    return all.length === shown.length ? [] : all.filter((el) => !shown.includes(el));
  }
  /** how tall each card was when last shown: its place keeps that where the cards' heights make the rows */
  private _tall = new WeakMap<Element, number>();
  private _tallAsked = false;
  private _measureTall() {
    for (const el of this._shown ?? []) if (el.offsetHeight) this._tall.set(el, el.offsetHeight);
  }
  private _places(shown: ChildEl[], byContent: boolean) {
    return this._others(shown).map((el) => {
      const s = el.style;
      const h = byContent ? (this._tall.get(el) ?? this._tall.get(shown[0]) ?? 0) : 0;
      if (byContent && !h) this._tallAsked = true;
      return html`<i class="place" aria-hidden="true" style="${s.gridColumn ? `grid-column:${s.gridColumn};` : ""}${s.gridRow ? `grid-row:${s.gridRow};` : ""}${h ? `height:${h}px;` : ""}"></i>`;
    });
  }

  /** A card's room: its own `room` (a name, or an area's id), else its entity's area. */
  private _roomOfCard(el: ChildEl): string | undefined {
    const src = cardSource.get(el) as { room?: string; entity?: string } | undefined;
    return src?.room ? roomName(this._hass, String(src.room)) : roomOf(this._hass, src?.entity);
  }

  /** room_group: the rooms of its cards, offered to the group's pickers (every panel in the group adds its own).
   *  Kept while it is out of sight (another category picked: its visibility takes it out of the page) – under a key
   *  of what it holds, so a pop-up opened again (new panels, the same cards) offers the same, not more. */
  private _offerKey?: string;
  /** the offer key of the config it has now (made anew with a new config) */
  private _keyOf?: string;
  private _unoffer?: () => void;
  private _offerRooms() {
    const g = this._config?.room_group;
    if (!g || !this._hass) return;
    const rooms = new Map<string, Set<string>>();
    const all = new Set<string>();
    for (const el of visibleChildren(this._children, this._hass)) {
      const on = devicesOn(this._hass, cardSource.get(el));
      on.forEach((id) => all.add(id));
      const room = this._roomOfCard(el);
      if (!room) continue;
      if (!rooms.has(room)) rooms.set(room, new Set());
      on.forEach((id) => rooms.get(room)!.add(id));
    }
    const key = (this._keyOf ??= `${g}|${JSON.stringify(this._config.cards)}`);
    if (this._offerKey && this._offerKey !== key) setOptions(this._offerKey.split("|")[0], undefined, offerKey(this._offerKey));
    this._offerKey = key;
    setOptions(g, [{ id: ALL_ROOMS, name: tr("All rooms"), short: tr("Rooms"), on: [...all] }, ...[...rooms].map(([r, on]) => ({ id: r, name: r, on: [...on] }))], offerKey(key));
  }

  /** floor_group: the floors of its cards and what is on there, offered as the rooms are. */
  private _floorKey?: string;
  private _floorKeyOf?: string;
  private _unfloors?: () => void;
  private _offerFloors() {
    const g = this._config?.floor_group;
    if (!g || !this._hass) return;
    const floors = new Map<string, SelectOption & { on: string[] }>();
    const all = new Set<string>();
    for (const el of visibleChildren(this._children, this._hass)) {
      const card = cardSource.get(el);
      const f = floorOfCard(this._hass, card);
      const on = devicesOn(this._hass, card);
      on.forEach((id) => all.add(id));
      if (!f) continue;
      const o = floors.get(f.id) ?? { ...f, on: [] };
      o.on = [...new Set([...o.on, ...on])];
      floors.set(f.id, o);
    }
    const key = (this._floorKeyOf ??= `${g}|floors|${JSON.stringify(this._config.cards)}`);
    if (this._floorKey && this._floorKey !== key) setOptions(this._floorKey.split("|")[0], undefined, offerKey(this._floorKey));
    this._floorKey = key;
    setOptions(g, [{ id: ALL_ROOMS, name: tr("All floors"), short: tr("All"), icon: "mdi:layers-triple-outline", on: [...all] }, ...floors.values()], offerKey(key));
  }

  /** The children shown at the last render (motion: who came, who left). */
  private _shown?: Set<ChildEl>;
  /** The next render follows a page change: its new cards rise in. */
  private _entering = false;
  private _turn = 0;

  /** What rises in for these children (core/motion). */
  movers(els: ChildEl[] = this._visible()): HTMLElement[] {
    return movers(els);
  }

  /** Its cards rise in themselves when it is transparent, or glass holding tiles: that glass stands still under
   *  them (faded in as a whole it would show the sharp wallpaper until it arrives: nothing blurs behind a card
   *  that is still fading). */
  inner(): HTMLElement[] | undefined {
    if (this._bare) return this.movers();
    const inside = this._tray ? this.movers() : [];
    return inside.length ? inside : undefined;
  }

  /** A glass panel holding tiles with glass of their own (tile_glass), not a card made of parts. */
  private get _tray(): boolean {
    const g = this._config?.tile_glass;
    return !!g && g !== "none" && !this._config?.side;
  }

  /** The topmost panel in one of the dashboard's areas (not a pop-up's, not inside another panel). */
  private _areaTop(): boolean {
    if ((this.getRootNode() as ShadowRoot).host?.localName === "glass-panel") return false;
    for (let n: Node | null = this; n; n = n instanceof ShadowRoot ? n.host : n.parentNode) {
      const el = n as Element;
      if (el.localName === "section" && el.classList?.contains("area")) return true;
      if (el.localName === "glass-overlay-view" || el.localName === "bubble-card") return false;
    }
    return false;
  }

  /** Folded away by its edges, column by column (the dashboard's fold_panels, core/fold). */
  private _fold = new PanelFold(this, () => this._foldSetting());
  private _foldSetting(): FoldSetting {
    for (let n: Node | null = this; n; n = n instanceof ShadowRoot ? n.host : n.parentNode)
      if ((n as Element).localName === "glass-dashboard") return (n as unknown as { foldSetting?: () => FoldSetting }).foldSetting?.() ?? { on: false };
    return { on: false };
  }
  /** Glass with a grid of cards on it, or a grid of cards right on the wallpaper; a panel that only places others doesn't fold – they do. */
  foldable(): boolean {
    const c = this._config;
    if (!c || c.fold === false || this._mode === "mobile") return false;
    if (!(this._bare ? c.layout === "grid" && c.cards.some((x) => x.type !== "custom:glass-panel") && c.cards.length > 1 : hasGrid({ ...c, type: "custom:glass-panel" }))) return false;
    // the outermost one that can, in the dashboard's areas (not in a pop-up)
    for (let n: Node | null = this.parentNode; n; n = n instanceof ShadowRoot ? n.host : n.parentNode) {
      const el = n as Element;
      if (el.localName === "glass-panel" && (!(el as GlassPanel)._bare || (el as GlassPanel).foldable())) return false;
      if (el.localName === "section" && el.classList?.contains("area")) return true;
      if (el.localName === "glass-overlay-view" || el.localName === "bubble-card") return false;
    }
    return false;
  }
  /** The cards shown, those of the panels without glass inside one by one: their edges make the columns. */
  foldCards(): HTMLElement[] {
    return this._visible().flatMap((el) => (el.localName === "glass-panel" && (el as unknown as GlassPanel)._bare ? (el as unknown as GlassPanel).foldCards() : [el as HTMLElement]));
  }
  get bare(): boolean {
    return this._bare;
  }
  private _foldId?: string;
  foldKey(): string {
    if (this._foldId === undefined) {
      let h = 5381;
      for (const ch of JSON.stringify(this._config.cards)) h = ((h * 33) ^ ch.charCodeAt(0)) >>> 0;
      this._foldId = h.toString(36);
    }
    return `${location.pathname}#${this._foldId}`;
  }
  private _onFold = () => this.requestUpdate();

  constructor() {
    super();
    new LiquidController(this, ".panel:not(.transparent), .unfold.surface", undefined, ".panel.transparent:not(.tiles)");
    // a panel inside lost (or found) its last card in the room picked: the `empty` line may come or go
    this.addEventListener("glass-room-empty", (e) => {
      // the event's own source (from inside the shadow root it reads as this panel)
      if (e.composedPath()[0] === this || !this._config?.empty) return;
      e.stopPropagation();
      this.requestUpdate();
    });
  }

  /**
   * The panel is the glass (with lens); children render nested – no blur of their
   * own, because inside a backdrop-filter parent they could only refract the
   * parent ("backdrop root"). They still get the glass tier so liquid styling
   * (luminous bezel) applies to them.
   */
  private _build() {
    this._children = buildChildren(this._config.cards, this._hass, {
      nested: true,
      // tiles may use their own tier (tile_glass on the panel or the dashboard)
      glass: resolveGlass(this._config.tile_glass ?? settings.tile_glass ?? this._config.glass),
      // and their buttons / chips a third one (panel control_glass; else each card decides)
      controlGlass: this._config.control_glass ? resolveGlass(this._config.control_glass) : undefined,
      mode: this._mode,
      reuse: this._children,
    });
    // new children: measure them again for the masonry rows
    this._masonryDone = false;
  }

  override setConfig(config: PanelConfig) {
    super.setConfig(config);
    this._keyOf = undefined;
    this._floorKeyOf = undefined;
    this._foldId = undefined;
    this._build();
  }

  /** Called by the parent container; rebuilds children with that mode's overrides. */
  setMode(mode: Mode) {
    if (mode === this._mode) return;
    this._mode = mode;
    if (this._config) {
      this._build();
      this.requestUpdate();
    }
  }

  protected override forwardHass(hass: HomeAssistant) {
    forward(this._children, hass);
    // hidden too (another category picked): what rooms its cards are in is known to the pickers all the same
    this._offerRooms();
    this._offerFloors();
  }

  override getCardSize() {
    return Math.max(1, this._children.length * 2);
  }

  protected override willUpdate(changed: PropertyValues) {
    super.willUpdate(changed);
    const role = this._config?.role;
    if (!role) return;
    // a surface of its own, as on the dashboard: not nested, the look's material
    this.removeAttribute("nested");
    this.removeAttribute("on-bare");
    this.removeAttribute("own-tile");
    const look = role === "sidebar" ? (settings.sidebar ?? settings.glass) : settings.glass;
    // a look without a sidebar material (liquid, frosted): keep the sidebar's colours
    this.toggleAttribute("side", role === "sidebar" && !settings.sidebar);
    this.setAttribute("glass", resolveGlass(this._config.glass ?? look));
  }

  /** Whether this panel draws no glass – its own `glass: none` or none handed down. */
  get _bare() {
    return this._config?.glass === "none" || this.getAttribute("glass") === "none";
  }

  /**
   * Masonry: 1px grid rows, each card spans as many as it is tall (plus the gap), so
   * cards keep their reading order left to right and short ones pack under tall ones.
   */
  private _masonryRo?: ResizeObserver;
  private _masonryDone = false;
  private _masonry() {
    const on = this._config?.layout === "grid" && !!this._config.masonry;
    this._masonryRo?.disconnect();
    for (const el of this._children ?? []) {
      if (!on) {
        el.style.removeProperty("grid-row-end");
        continue;
      }
      el.style.alignSelf = "start";
      el.style.height = "auto";
    }
    if (!on) return;
    let queued = false;
    this._masonryRo ??= new ResizeObserver(() => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => ((queued = false), this._layMasonry()));
    });
    const body = this.shadowRoot?.querySelector(".body");
    if (body) this._masonryRo.observe(body);
    for (const el of this._children) this._masonryRo.observe(el);
    this._layMasonry();
  }

  /**
   * Each card spans as many 1px rows as it is tall. With masonry_fill, a panel given more height
   * than its tallest column shares the rest out among each column's cards, so they end at its bottom.
   * Layout px (offsetHeight), not the screen's: the editor preview is scaled down.
   */
  private _layMasonry() {
    const body = this.shadowRoot?.querySelector<HTMLElement>(".body");
    const kids = (this._children ?? []).filter((el) => el.isConnected);
    if (!body || !kids.length || !this._config?.masonry) return;
    const gap = this._config.gap ?? 16;
    const span = (el: HTMLElement, h: number) => (el.style.gridRowEnd = `span ${Math.max(1, Math.ceil(h + gap))}`);
    for (const el of kids) el.style.height = "auto";
    const nat = kids.map((el) => el.offsetHeight);
    kids.forEach((el, i) => span(el, nat[i]));
    const cols = new Map<number, number[]>();
    kids.forEach((el, i) => {
      if (!nat[i]) return;
      const x = Math.round(el.offsetLeft);
      cols.set(x, [...(cols.get(x) ?? []), i]);
    });
    const tall = (ix: number[]) => ix.reduce((n, i) => n + nat[i] + gap, 0) - gap;
    const tallest = Math.max(0, ...[...cols.values()].map(tall));
    const room = body.clientHeight;
    if (!this._config.masonry_fill || room - tallest < 2) return;
    for (const ix of cols.values()) {
      const extra = (room - tall(ix)) / ix.length;
      for (const i of ix) {
        kids[i].style.height = `${nat[i] + extra}px`;
        span(kids[i], nat[i] + extra);
      }
    }
  }

  /* ── pages ─────────────────────────────────────────────────────────────── */

  /** Where each page starts (layout px from the body's top) – one page: [0]. */
  private _starts: number[] = [0];
  private _page = 0;
  /** The body's height while paged (what the screen has room for). */
  private _pageH = 0;
  /** pages_fill: the grid's rows grown to the screen (grid-template-rows), while all is on one page */
  private _fillRows?: string;
  private _pagesRo?: ResizeObserver;
  private _unpages?: () => void;
  private _ungo?: () => void;
  private _laying = false;
  private _scope?: object;
  private _toTop = false;

  /** The screen scrolled back to its top: what scrolls round the panel (the window, HA's view). */
  private _scrollTop() {
    for (let n: Node | null = this; n; ) {
      if (n instanceof HTMLElement && n.scrollTop > 0) n.scrollTop = 0;
      n = n.parentNode ?? (n as ShadowRoot).host ?? null;
      if (n instanceof ShadowRoot) n = n.host;
    }
    if (window.scrollY > 0) window.scrollTo({ top: 0 });
  }

  private get _paged() {
    // tablets and computers: a phone keeps scrolling
    return !!this._config?.pages && (this._config.layout ?? "column") !== "row" && this._mode !== "mobile" && !this._pickedOff();
  }

  /** A pick of pages_off is what the panel shows now (a group its cards' visibility looks at). */
  private _pickedOff() {
    const off = this._config?.pages_off;
    if (!off?.length) return false;
    const groups = new Set<string>();
    const walk = (c: any) => {
      if (!c || typeof c !== "object") return;
      if (Array.isArray(c)) return c.forEach(walk);
      if (c.condition === "select" && c.group) groups.add(c.group);
      for (const k of ["and", "or", "not", "conditions"]) walk(c[k]);
    };
    for (const card of this._config.cards ?? []) walk((card as { visibility?: unknown }).visibility);
    return [...groups].some((g) => {
      const id = getSelected(g);
      return id !== undefined && off.includes(id);
    });
  }

  /** The dashboard's screen around the panel (its `.dash`: under the header, above a bottom dock) – the box pages fit. */
  private _screenBox(): { bottom: number; pad: number; header: number } | undefined {
    const body = this.shadowRoot?.querySelector<HTMLElement>(".body");
    if (!body) return undefined;
    let pad = 0;
    // padding and borders below the body, up to the dashboard's screen (layout px)
    for (let n: Node | null = body.parentNode; n; ) {
      if (n instanceof ShadowRoot) {
        n = n.host;
        continue;
      }
      const el = n as HTMLElement;
      if (!el.getBoundingClientRect) break;
      const cs = getComputedStyle(el);
      pad += (parseFloat(cs.paddingBottom) || 0) + (parseFloat(cs.borderBottomWidth) || 0);
      if (el.classList?.contains("dash")) {
        const r = el.getBoundingClientRect();
        const k = el.offsetHeight ? r.height / el.offsetHeight : 1;
        // Studio: the previewed device's screen is the dash; on a screen, the window (a dash
        // without fill_height grows with its cards)
        // a preview of a dashboard that grows with its cards (fill_height: false): the device's
        // screen ends where its frame does, the dock over the cards as on the screen
        const frame = el.classList.contains("grows") ? el.closest(".pv-frame")?.getBoundingClientRect() : undefined;
        const bottom = frame ? frame.bottom : inStudio(this) || el.classList.contains("fill") ? r.bottom : window.innerHeight;
        // what Home Assistant's header takes of the screen (a preview has none)
        const dashboard = (el.getRootNode() as ShadowRoot).host as (Element & { fitsHeader?: () => boolean }) | undefined;
        const top = frame || inStudio(this) || dashboard?.fitsHeader?.() === false ? 0 : r.top + window.scrollY;
        return { bottom: bottom / k, pad, header: Math.min(MAX_HEADER, Math.max(0, top)) / k };
      }
      if (el.localName === "glass-overlay-view" || el.localName === "bubble-card" || el.localName === "hui-view") break;
      n = el.parentNode;
    }
    return { bottom: window.innerHeight, pad: 16, header: 0 };
  }

  /** The dashboard has no dock at the bottom to wait for. */
  private _noBottomDock(): boolean {
    for (let n: Node | null = this; n; n = n instanceof ShadowRoot ? n.host : n.parentNode)
      if ((n as Element).localName === "glass-dashboard") return (n as unknown as { noBottomDock?: () => boolean | undefined }).noBottomDock?.() === true;
    return false;
  }

  /** A bottom dock's top on this screen (layout px), for pages_avoid_dock. */
  private _dockTop(): number | undefined {
    const find = (root: Document | ShadowRoot, depth: number): HTMLElement | undefined => {
      for (const el of root.querySelectorAll<HTMLElement>("*")) {
        // the bottom one (a phone's rooms at the top are not it), one drawn (not a hidden one of another dashboard)
        if (el.localName === "glass-dock" && !el.hasAttribute("side") && !el.hasAttribute("inline") && !el.hasAttribute("top") && el.getClientRects().length) return el;
        if (el.shadowRoot && depth < 6) {
          const f = find(el.shadowRoot, depth + 1);
          if (f) return f;
        }
      }
      return undefined;
    };
    // its own dashboard's first (the editor's preview: the device's dock, not one of the page behind it)
    let own: ShadowRoot | undefined;
    for (let n: Node | null = this; n; n = n instanceof ShadowRoot ? n.host : n.parentNode) {
      if ((n as Element).localName === "glass-dashboard") {
        own = (n as Element).shadowRoot ?? undefined;
        break;
      }
    }
    const mine = own && find(own, 0);
    // still to be built, or not drawn yet: where it will stand
    const will = mine?.shadowRoot?.querySelector<HTMLElement>(".dock")?.offsetHeight ? undefined : (own?.host as (Element & { bottomDockTop?: () => number | undefined }) | undefined)?.bottomDockTop?.();
    if (will !== undefined) return will;
    const dock = (mine ?? find(document, 0)) as (HTMLElement & { restTop?: () => number | undefined }) | undefined;
    // a dock that shrinks when left alone: where it rests (not where it is while open)
    const rest = dock?.restTop?.();
    if (rest !== undefined) return rest;
    const r = dock?.shadowRoot?.querySelector(".dock")?.getBoundingClientRect();
    return r && r.height ? r.top : undefined;
  }

  /** Measures the rows and where the pages break; shows the page picked. */
  private _layPages = () => {
    const body = this.shadowRoot?.querySelector<HTMLElement>(".body");
    if (!body || !this._paged) return;
    const r = body.getBoundingClientRect();
    const k = body.offsetHeight ? r.height / body.offsetHeight : 1;
    const box = this._screenBox();
    if (!box) return;
    let bottom = box.bottom - box.pad;
    if (this._config.pages_avoid_dock) {
      const t = this._dockTop();
      if (t !== undefined) bottom = Math.min(bottom, t / k - 10);
    }
    // a scaled preview (Studio) draws each 1px border as a whole screen pixel – a few layout px
    // more each: as much slack back, so its pages break where the device's do
    const slack = k < 0.95 ? Math.min(12, Math.round(3 * (1 / k - 1))) : 0;
    const avail = Math.max(120, Math.floor(bottom - r.top / k) + slack);
    const gap = this._config.gap ?? 16;
    const kids = this._visible().filter((el) => el.isConnected && el.offsetHeight);
    const boxes = kids.map((el) => ({
      el,
      top: el.offsetTop,
      bottom: el.offsetTop + el.offsetHeight,
      brk: !!(cardSource.get(el)?.view_layout as { page_break?: boolean } | undefined)?.page_break,
    }));
    // pages_fill: all of it on one page – the rows it uses grown alike (as row_heights' px share them) down to the screen's bottom
    // grown down to the bottom dock (if there is one), not under it
    let fillAvail = avail;
    if (this._config.pages_fill && !this._config.pages_avoid_dock) {
      const t = this._dockTop();
      if (t !== undefined) fillAvail = Math.max(120, Math.min(avail, Math.floor(t / k - 10 - r.top / k) + slack));
    }
    // floor_group: the other floors' places count too – the rows and the page are as tall as with every floor
    const places = [...body.querySelectorAll<HTMLElement>(":scope > .place")].map((el) => ({ top: el.offsetTop, bottom: el.offsetTop + el.offsetHeight, brk: false }));
    const all = [...boxes, ...places];
    const fill = this._fillGrid(body, all, fillAvail, gap, avail, box.header);
    const fillRows = fill?.rows;
    if (fill) fillAvail = fill.height;
    if (this._config.pages_fill) this._fillSettle(`${Math.round(fillAvail)}|${Math.round(r.top)}|${fillRows ?? ""}`, this._config.pages_avoid_dock || this._dockTop() !== undefined);
    if (fillRows) {
      const grew = Math.abs(fillAvail - this._pageH) > 2;
      const changed = this._starts.length !== 1 || grew || this._page !== 0 || fillRows !== this._fillRows;
      this._starts = [0];
      if (grew) this._pageH = fillAvail;
      this._page = 0;
      this._fillRows = fillRows;
      this._showPage(kids);
      announcePages(pageScope(this), 1, 0, this._layoutKey(kids));
      if (changed) this.requestUpdate();
      return;
    }
    if (this._fillRows) {
      // more than a page now: back to the rows as set, measured again once they are
      this._fillRows = undefined;
      this.requestUpdate();
      return;
    }
    // a page may begin where a row begins and no card reaches across
    const cand = [...new Set(all.map((b) => b.top))].filter((t) => t > 0 && !all.some((b) => b.top < t && b.bottom > t + 1)).sort((a, b) => a - b);
    const starts = [0];
    let s = 0;
    let best: number | undefined;
    for (const t of cand) {
      const forced = all.some((b) => b.brk && b.top === t);
      if (t - gap - s > avail) {
        if (best !== undefined && best > s) {
          starts.push(best);
          s = best;
        }
        best = undefined;
        // still too much from the new start: break here too (a row taller than the screen)
        if (t - gap - s > avail) {
          starts.push(t);
          s = t;
          continue;
        }
      }
      if (forced && t > s) {
        starts.push(t);
        s = t;
        best = undefined;
        continue;
      }
      best = t;
    }
    const end = Math.max(0, ...all.map((b) => b.bottom));
    if (end - s > avail && best !== undefined && best > s) starts.push(best);
    const whole = [...starts];
    // no page of empty places only
    while (starts.length > 1 && !boxes.some((x) => x.top >= starts[starts.length - 1])) starts.pop();
    const page = Math.min(this._page, starts.length - 1);
    // as tall as its tallest page, not down to the screen's bottom: no empty band under the cards
    const tallest = Math.max(
      0,
      ...whole.map((from, i) => {
        const to = whole[i + 1] ?? Infinity;
        return Math.max(0, ...all.filter((b) => b.top >= from && b.top < to).map((b) => b.bottom - from));
      }),
    );
    // (its cards still to come: as tall as they will fill)
    const h = tallest > 0 ? Math.min(avail, Math.ceil(tallest)) : fillAvail;
    // a scaled preview rounds a px either way from one layout to the next: not a change
    const grew = Math.abs(h - this._pageH) > 2;
    const changed = JSON.stringify(starts) !== JSON.stringify(this._starts) || grew || page !== this._page;
    this._starts = starts;
    if (grew) this._pageH = h;
    this._page = page;
    this._showPage(kids);
    // the rooms' cards differ: told again with another room laid out, even with as many pages
    announcePages(pageScope(this), starts.length, page, this._layoutKey(kids));
    if (changed) this.requestUpdate();
  };

  /** pages_fill on a fresh load: the grid kept out of sight until its size is settled – the dock drawn
   *  and where it and the grid are the same 3 times in a row (0.15 s apart, at most 2.5 s) – then faded in
   *  at its size: no jump as the dock and the bars above come in */
  private _fillReady = false;
  /** how many cards it was last laid out for at once */
  private _laidFor?: number;
  /** shown without waiting: nothing to fade in (faded, its cards' glass would blur only at the end) */
  private _fillNow = false;
  private _fillSeen?: string;
  private _fillSame = 0;
  private _fillFrom = 0;
  private _fillTimer?: number;
  private _fillSettle(key: string, dock: boolean) {
    if (this._fillReady) return;
    // no dock at the bottom to wait for (a dashboard with its docks at the top and the side): shown at once
    if (!dock && this._noBottomDock()) {
      this._fillNow = this._fillReady = true;
      this.requestUpdate();
      return;
    }
    this._fillFrom ||= performance.now();
    this._fillSame = dock && key === this._fillSeen ? this._fillSame + 1 : 0;
    this._fillSeen = key;
    if (this._fillSame >= 2 || performance.now() - this._fillFrom > 2500) {
      this._fillReady = true;
      this.requestUpdate();
      return;
    }
    clearTimeout(this._fillTimer);
    this._fillTimer = window.setTimeout(() => this.isConnected && this._layPages(), 150);
  }

  /**
   * pages_fill: the grid's track list with the rows its cards use grown to `avail` – each px row of
   * row_heights by the same factor, the others as laid out – when all of it fits on one page; else none.
   * Rows that would fit the page (`most`) but for Home Assistant's header (`header`, its height) are made
   * lower by it at most: they end where they do without it.
   * Rows below the last card (another room's, hidden now) keep their size: the body's height ends above them.
   */
  private _fillGrid(body: HTMLElement, boxes: { bottom: number }[], avail: number, gap: number, most: number, header: number): { rows: string; height: number } | undefined {
    const c = this._config;
    if (!c.pages_fill || (c.layout ?? "column") !== "grid" || !boxes.length) return undefined;
    const set = trackList(c.row_heights);
    if (!set.length) return undefined;
    const now = splitTracks(getComputedStyle(body).gridTemplateRows).map((t) => parseFloat(t) || 0);
    const end = Math.max(...boxes.map((b) => b.bottom));
    let n = 0;
    for (let i = 0, y = 0; i < now.length; y += now[i] + gap, i++) if (y < end - 1) n = i + 1;
    if (!n) return undefined;
    const px = now.map((v, i) => {
      const m = /^(\d*\.?\d+)(px)?$/.exec(set[i] ?? "");
      return m && m[2] ? Number(m[1]) : undefined;
    });
    let grow = 0;
    let fixed = (n - 1) * gap;
    for (let i = 0; i < n; i++) px[i] !== undefined ? (grow += px[i]!) : (fixed += now[i]);
    const need = grow + fixed;
    if (!grow || (need > avail && (!header || need > most + header))) return undefined;
    const height = Math.max(avail, need - header);
    if (height <= fixed) return undefined;
    const f = (height - fixed) / grow;
    const rows = now.map((v, i) => (i < n && px[i] !== undefined ? `${(px[i]! * f).toFixed(2)}px` : i < set.length ? trackOne(set[i]) : `${v}px`)).join(" ");
    return { rows, height };
  }

  /** Which cards make the pages (by their place in the panel) and where they break: another room's differ. */
  private _layoutKey(kids: ChildEl[]) {
    return `${this._starts.join(",")}|${kids.map((el) => this._children.indexOf(el)).join(",")}`;
  }

  /** The page's cards shown and awake; the others hidden (their place kept) and asleep. */
  private _showPage(kids = this._visible()) {
    const body = this.shadowRoot?.querySelector<HTMLElement>(".body");
    if (!body) return;
    const from = this._starts[this._page] ?? 0;
    const to = this._starts[this._page + 1] ?? Infinity;
    for (const el of kids) {
      const off = el.offsetTop < from || el.offsetTop >= to;
      if (off !== el.hasAttribute("glass-offpage")) {
        el.toggleAttribute("glass-offpage", off);
        // asleep: its camera stops streaming; woken: its glass is drawn, its camera streams again
        (el as { requestUpdate?: () => void }).requestUpdate?.();
      }
    }
    if (body.scrollTop !== from) body.scrollTop = from;
  }

  private _turning = false;
  /** Turns to page `i`: the cards shown sink away, the page's rise in (core/motion) – no glass drawn while it moves. */
  private _go = (i: number) => {
    if (!this._paged || i === this._page || i < 0 || i >= this._starts.length || this._turning) return;
    const going = this.movers(this._visible().filter((el) => !el.hasAttribute("glass-offpage")));
    const show = () => {
      this._page = i;
      this._showPage();
      announcePages(pageScope(this), this._starts.length, i, this._layoutKey(this._visible()));
      this.requestUpdate();
      if (motionOn() && !inStudio(this)) enter(this.movers(this._visible().filter((el) => !el.hasAttribute("glass-offpage"))));
    };
    if (!motionOn() || inStudio(this)) return show();
    this._turning = true;
    leave(going as HTMLElement[]).then((cleanup) => {
      this._turning = false;
      show();
      this.updateComplete.then(cleanup);
    });
  };

  /** A swipe up / down on the cards, the wheel: the next / previous page. */
  private _swipe?: { x: number; y: number; t: number };
  private _onDown = (e: PointerEvent) => {
    if (this._paged && this._starts.length > 1) this._swipe = { x: e.clientX, y: e.clientY, t: performance.now() };
  };
  private _onUp = (e: PointerEvent) => {
    const s = this._swipe;
    this._swipe = undefined;
    if (!s || performance.now() - s.t > 700) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.abs(dy) < 60 || Math.abs(dy) < 2 * Math.abs(dx)) return;
    this._go(this._page + (dy < 0 ? 1 : -1));
  };
  private _wheelAt = 0;
  private _onWheel = (e: WheelEvent) => {
    if (!this._paged || this._starts.length < 2 || Math.abs(e.deltaY) < 20 || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
    const next = this._page + (e.deltaY > 0 ? 1 : -1);
    if (next < 0 || next >= this._starts.length) return;
    e.preventDefault();
    const now = performance.now();
    if (now - this._wheelAt < 600) return;
    this._wheelAt = now;
    this._go(next);
  };

  private _pageDots() {
    const n = this._starts.length;
    if (!this._paged || n < 2) return nothing;
    const d = this._config.page_dots as boolean | string | undefined; // the editor's drop-down stores "true" / "false"
    const own = d === undefined || d === "" ? !hasIndicator(pageScope(this)) : d === true || d === "true";
    if (!own) return nothing;
    return html`<div class="pdots" role="tablist">
      ${this._starts.map(
        (_, i) => html`<button class=${i === this._page ? "on" : ""} role="tab" aria-selected=${i === this._page ? "true" : "false"} aria-label=${`${tr("Page")} ${i + 1}`} @click=${() => this._go(i)}></button>`,
      )}
    </div>`;
  }

  /** scrim: asked for while the panel is on the screen (hidden by its visibility: no size) */
  private _scrimRo?: ResizeObserver;
  private _syncScrim() {
    const want = this._config?.scrim === "frosted" && this.isConnected && !inStudio(this);
    if (want && !this._scrimRo) {
      this._scrimRo = new ResizeObserver(() => pageScrim(this, this._config?.scrim === "frosted" && this.offsetHeight > 0));
      this._scrimRo.observe(this);
    } else if (!want && this._scrimRo) {
      this._scrimRo.disconnect();
      this._scrimRo = undefined;
      pageScrim(this, false);
    }
  }

  override disconnectedCallback() {
    this._undrag?.();
    this._undrag = this._dragEl = undefined;
    super.disconnectedCallback();
    this._fold.disconnected();
    window.removeEventListener("glass-fold", this._onFold);
    this._pagesRo?.disconnect();
    window.removeEventListener("glass-view-top", this._layPages);
    this._unpages?.();
    this._ungo?.();
    // gone from its dashboard: no pages left there (the scope found while it was in it)
    if (this._paged && this._scope) announcePages(this._scope, 1, 0);
    window.removeEventListener("resize", this._onResize);
    this._unsel?.();
    this._unback?.();
    this._unoffer?.();
    this._unoffer = undefined;
    this._unfloors?.();
    this._unfloors = undefined;
    this._flexRo?.disconnect();
    this._flexRo = undefined;
    this._masonryRo?.disconnect();
    this._syncScrim();
  }

  override connectedCallback() {
    super.connectedCallback();
    this._syncScrim();
    window.addEventListener("glass-fold", this._onFold);
    // back on its page: folded as it was left
    if (this.hasUpdated) this.requestUpdate();
    window.addEventListener("resize", this._onResize);
    // HA's header shown or hidden: the room for the pages changes with no box resized
    window.addEventListener("glass-view-top", this._layPages);
    this._unsel = onAnySelected(this._onSelect);
    this._unback = onPageBack(() => {
      if (this._shown && this._areaTop() && !inStudio(this)) enter(this.movers());
    });
    if (this._config?.room_group) {
      setDefault(this._config.room_group, ALL_ROOMS);
      // the rooms other panels offer decide whether the room picked is still one (core/select)
      this._unoffer = onOptions(this._config.room_group, () => this.requestUpdate());
    }
    if (this._config?.floor_group) this._unfloors = onOptions(this._config.floor_group, () => this.requestUpdate());
    this._unpages = onPages((sc) => this._paged && sc === pageScope(this) && this.requestUpdate());
    this._ungo = onPageGo(() => pageScope(this), this._go);
    this._scope = pageScope(this);
    this._studio = this._inStudio();
    if (this.hasUpdated) this._masonry();
  }

  /** Cards of other authors inside (Mushroom, arr-stack…) read the text colour as an RGB triplet
   *  (HA's --rgb-primary-text-color): the panel's text, day or night – only while there is one. */
  private _foreignInk() {
    const el = this.shadowRoot?.querySelector<HTMLElement>(".panel.surface:not(.transparent)");
    if (!el || !this._children.some((c) => !c.tagName.startsWith("GLASS-"))) return;
    const m = getComputedStyle(el).color.match(/\d+(\.\d+)?/g);
    const rgb = m && m.length >= 3 ? `${m[0]}, ${m[1]}, ${m[2]}` : "";
    if (rgb && el.style.getPropertyValue("--rgb-primary-text-color") !== rgb) el.style.setProperty("--rgb-primary-text-color", rgb);
  }

  /** the sideways strip (scroll) dragged too – a mouse, a finger on a card that keeps it (core/drag-scroll) */
  private _dragEl?: HTMLElement;
  private _undrag?: () => void;
  private _dragStrip() {
    const el = (this.shadowRoot?.querySelector<HTMLElement>(".body.scroll") ?? undefined) as HTMLElement | undefined;
    if (el === this._dragEl) return;
    this._undrag?.();
    this._dragEl = el;
    this._undrag = el ? dragScroll(el) : undefined;
  }

  protected override updated(changed: PropertyValues) {
    this._dragStrip();
    this._syncScrim();
    super.updated(changed);
    // motion: the dashboard's entrance (the top panel of an area moves all its cards), and the
    // cards of a new page
    const vis = this._visible();
    if (!this._shown) {
      if (vis.length && inIntro() && this._areaTop() && !inStudio(this)) enter(this.movers(vis));
    } else if (this._entering) {
      this._entering = false;
      enter(this.movers(vis.filter((el) => !this._shown!.has(el))));
    }
    if (vis.length || this._shown) this._shown = new Set(vis);
    // opened with a floor picked already: the other cards not seen yet, their places as tall as the first one shown
    if (this._tallAsked) {
      this._tallAsked = false;
      if (!this._shown || ![...this._shown].some((el) => this._tall.has(el)))
        requestAnimationFrame(() => {
          this._measureTall();
          if ([...(this._shown ?? [])].some((el) => this._tall.has(el))) this.requestUpdate();
        });
    }
    this._foreignInk();
    if (!this._masonryDone) {
      this._masonryDone = true;
      this._masonry();
    }
    if (this._toTop && this._paged) {
      this._toTop = false;
      this._scrollTop();
    }
    if (this._paged) {
      if (!this._pagesRo) {
        this._pagesRo = new ResizeObserver(() => {
          if (this._laying) return;
          this._laying = true;
          requestAnimationFrame(() => ((this._laying = false), this._layPages()));
        });
        const body = this.shadowRoot?.querySelector(".body");
        if (body) this._pagesRo.observe(body);
        this._pagesRo.observe(document.documentElement);
      }
      // its first cards: before they are painted, not seen at the rows' own size first (once for each number of them)
      if (this._config.pages_fill && !this._fillRows && this._laidFor !== vis.length && !inStudio(this)) {
        this._laidFor = vis.length;
        void this.updateComplete.then(() => this.isConnected && this._layPages());
      }
      // after the frame (never inside this update: a new height renders again – no loop of updates)
      if (!this._laying) {
        this._laying = true;
        requestAnimationFrame(() => ((this._laying = false), this._layPages()));
      }
    } else if (this._pagesRo) {
      this._pagesRo.disconnect();
      this._pagesRo = undefined;
      for (const el of this._children) {
        if (!el.hasAttribute("glass-offpage")) continue;
        el.removeAttribute("glass-offpage");
        (el as { requestUpdate?: () => void }).requestUpdate?.();
      }
      const body = this.shadowRoot?.querySelector<HTMLElement>(".body");
      if (body) body.scrollTop = 0;
      this._starts = [0];
      this._pageH = 0;
      this._fillRows = undefined;
      announcePages(pageScope(this), 1, 0);
    }
    // the dashboard sets our glass attribute after the children were built:
    // keep their on-bare flag in step with what the panel really is
    const bare = this._bare;
    for (const el of this._children ?? []) {
      if (!el.hasAttribute("nested")) continue;
      el.toggleAttribute("on-bare", bare);
      // with no glass around it a card with glass (its own or the panel's "cards inside")
      // is a tile of its own, as on the dashboard; on a glass panel only a card that picked
      // its own background material (not the one passed down) draws a tile
      // (by the card's config: its glass attribute may not be set yet when the panel is drawn)
      const g = el.getAttribute("glass");
      const conf = (el as { _config?: { glass?: string; card_background?: CardBackground } })._config;
      const mine = conf?.glass;
      // a background of its own is a tile too (its paddings, its corners)
      const own = bare ? g !== "none" : (!!mine && mine !== "none") || hasBackground(conf?.card_background);
      if (own !== el.hasAttribute("own-tile")) {
        el.toggleAttribute("own-tile", own);
        (el as any).requestUpdate?.();
      }
    }
    // large editor: as many lines to drag as the grid has tracks (rows come from the cards)
    const b = this._gripsOn() ? this.shadowRoot?.querySelector<HTMLElement>(".body") : undefined;
    const cs = b && getComputedStyle(b);
    const n = (v?: string) => (!v || v === "none" ? 0 : v.trim().split(/\s+/).length);
    const cols = n(cs?.gridTemplateColumns);
    const rows = n(cs?.gridTemplateRows);
    if (cols !== this._tracks.cols || rows !== this._tracks.rows) {
      this._tracks = { cols, rows };
      this.requestUpdate();
    }
    // a line / column: the handles follow their cards' edges
    if (this._flexGripsOn()) {
      this._flexRo ??= new ResizeObserver(() => requestAnimationFrame(this._placeFlex));
      this._flexRo.disconnect();
      const body = this.shadowRoot?.querySelector(".body");
      if (body) this._flexRo.observe(body);
      for (const el of this._children) this._flexRo.observe(el);
      this._placeFlex();
    } else {
      this._flexRo?.disconnect();
    }
    this._fold.updated();
  }

  /** Large editor, line / column panel: a handle on each card's end edge sets its own width / height. */
  private _flexRo?: ResizeObserver;
  private _flexGripsOn() {
    const l = this._config?.layout ?? "column";
    return this._studio && (l === "row" || l === "column") && !this._config?.scroll;
  }

  private _flexGrips() {
    if (!this._flexGripsOn()) return nothing;
    const dir = this._config?.layout === "row" ? "col" : "row";
    return this._children.map(
      (_, i) => html`<div
        class="flex-grip ${dir}"
        data-i=${i}
        title=${tr("Drag to size the card, double-click for automatic")}
        @pointerdown=${(e: PointerEvent) => this._flexDown(i, e)}
        @dblclick=${() => this._emitCardSize(this._children[i], undefined)}
      ></div>`,
    );
  }

  /** Puts each handle on its card's end edge, in the middle of the gap (in % – right at any preview scale). */
  private _placeFlex = () => {
    const body = this.shadowRoot?.querySelector<HTMLElement>(".body");
    if (!body) return;
    const br = body.getBoundingClientRect();
    if (!br.width || !br.height) return;
    const row = this._config?.layout === "row";
    const scale = br.width / (parseFloat(getComputedStyle(body).width) || br.width);
    const half = ((this._config?.gap ?? 16) * scale) / 2;
    const pct = (v: number, total: number) => `${(v / total) * 100}%`;
    for (const g of body.querySelectorAll<HTMLElement>(":scope > .flex-grip")) {
      const r = this._children[Number(g.dataset.i)]?.getBoundingClientRect();
      g.style.display = r && r.width && r.height ? "" : "none";
      if (!r || !r.width || !r.height) continue;
      if (row) Object.assign(g.style, { left: pct(r.right - br.left + half, br.width), top: pct(r.top - br.top, br.height), height: pct(r.height, br.height) });
      else Object.assign(g.style, { top: pct(r.bottom - br.top + half, br.height), left: pct(r.left - br.left, br.width), width: pct(r.width, br.width) });
    }
  };

  /** Drag on a card's edge: its width (line) / height (column) follows the pointer, in layout px. */
  private _flexDown(i: number, e: PointerEvent) {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const el = this._children[i];
    const grip = e.currentTarget as HTMLElement;
    const body = grip.parentElement as HTMLElement;
    if (!el) return;
    const row = this._config?.layout === "row";
    const scale = body.getBoundingClientRect().width / (parseFloat(getComputedStyle(body).width) || 1) || 1;
    const s0 = parseFloat(row ? getComputedStyle(el).width : getComputedStyle(el).height) || 0;
    const p0 = row ? e.clientX : e.clientY;
    let size = s0;
    grip.setPointerCapture(e.pointerId);
    grip.classList.add("on");
    const move = (ev: PointerEvent) => {
      size = Math.max(40, s0 + ((row ? ev.clientX : ev.clientY) - p0) / scale);
      el.style.flexGrow = "0";
      if (row) {
        el.style.flexBasis = "auto";
        el.style.width = `${size}px`;
      } else el.style.height = `${size}px`;
      this._placeFlex();
    };
    const up = () => {
      grip.removeEventListener("pointermove", move);
      grip.removeEventListener("pointerup", up);
      grip.removeEventListener("pointercancel", up);
      grip.classList.remove("on");
      if (size !== s0) this._emitCardSize(el, Math.round(size));
    };
    grip.addEventListener("pointermove", move);
    grip.addEventListener("pointerup", up);
    grip.addEventListener("pointercancel", up);
  }

  /** A card's new size to the editor: view_layout width (line) / height (column); undefined = automatic. */
  private _emitCardSize(card: Element | undefined, px: number | undefined) {
    if (!card) return;
    this.dispatchEvent(
      new CustomEvent("glass-card-resize", {
        detail: { card, key: this._config?.layout === "row" ? "width" : "height", value: px === undefined ? undefined : `${px}px`, mode: this._mode },
        bubbles: true,
        composed: true,
      }),
    );
  }

  /** In the large editor: lines between a grid's columns / rows to drag (writes column_widths / row_heights). */
  private _studio = false;
  private _tracks = { cols: 0, rows: 0 };
  private _gripsOn() {
    return this._studio && this._config?.layout === "grid" && !this._config.masonry;
  }

  private _inStudio(): boolean {
    for (let n: Node | null = this; n; n = n instanceof ShadowRoot ? n.host : n.parentNode) if ((n as Element).localName === "glass-studio") return true;
    return false;
  }

  private _grips() {
    if (!this._gripsOn()) return nothing;
    const { cols, rows } = this._tracks;
    const down = (axis: "columns" | "rows", k: number) => (e: PointerEvent) =>
      dragGridLine(e, axis, k, (px) =>
        this.dispatchEvent(
          new CustomEvent("glass-panel-resize", {
            detail: { panel: this, key: axis === "columns" ? "column_widths" : "row_heights", value: dragResult(px).join(" "), mode: this._mode },
            bubbles: true,
            composed: true,
          }),
        ),
      );
    return html`${Array.from({ length: Math.max(0, cols - 1) }, (_, k) => html`<div class="grid-grip col" style="grid-column-start:${k + 2}" @pointerdown=${down("columns", k)}></div>`)}${Array.from(
      { length: Math.max(0, rows - 1) },
      (_, k) => html`<div class="grid-grip row" style="grid-row-start:${k + 2}" @pointerdown=${down("rows", k)}></div>`,
    )}`;
  }

  protected override render() {
    if (!this._config) return nothing;
    const c = this._config;
    const layout = c.layout ?? "column";

    // no glass → nothing to pad: the cards line up with the other areas' edges
    const pad = this._bare ? "0" : typeof c.padding === "number" ? `${c.padding}px` : (c.padding ?? "20px");
    const er = c.equal_rows as boolean | string | undefined; // the editor's drop-down stores "true" / "false"
    const masonry = layout === "grid" && !!c.masonry;
    const equal = masonry ? false : er === undefined || er === "" ? this._mode !== "mobile" : er === true || er === "true";
    // a grid of same-height rows shares out the height it is given; rows by content, a line or a
    // column are as tall as their cards
    const rowH = c.row_height === undefined || c.row_height === "" ? undefined : typeof c.row_height === "number" ? `${c.row_height}px` : screenUnits(c.row_height);
    this.toggleAttribute("grid", layout === "grid" && equal && !trackList(c.row_heights).length && !rowH);
    // its rooms offered first: a room picked that only its cards have is then a room the picker knows
    this._offerRooms();
    this._offerFloors();
    const shown = this._visible();
    const columns = c.columns ?? 3;
    const body =
      layout === "grid"
        ? `display:grid;grid-template-columns:${tracks(c.column_widths) ?? (c.min_column_width ? `repeat(auto-fill,minmax(min(100%,${c.min_column_width}px),1fr))` : `repeat(${columns},minmax(0,1fr))`)};${masonry ? `grid-auto-rows:1px;row-gap:0;--masonry-gap:${c.gap ?? 16}px;` : rowH ? `${tracks(c.row_heights) ? `grid-template-rows:${tracks(c.row_heights)};` : ""}grid-auto-rows:${rowH};align-content:start;` : tracks(c.row_heights) ? `grid-template-rows:${tracks(c.row_heights)};` : c.rows ? `grid-template-rows:repeat(${c.rows},${equal ? "minmax(0,1fr)" : "auto"});${equal ? "" : "align-content:start;"}` : equal ? "grid-auto-rows:1fr;" : "grid-auto-rows:auto;"}--room-grow:${equal ? 0 : 1};${this._mode === "mobile" ? "" : "--room-min:0px;--room-max:100%;"}`
        : `display:flex;flex-direction:${layout};${c.wrap ? "flex-wrap:wrap;" : ""}`;
    // own `glass: none` or none inherited from the dashboard
    const bare = this._bare;
    // home tiles bring their own backing – no legibility shading behind them
    const tiles = resolveGlass(c.tile_glass ?? settings.tile_glass ?? c.glass) === "home";
    // a room picked that none of its cards is in: the panel is gone, title and all (an editor keeps it, to edit)
    const roomEmpty = !!(c.room_group || c.floor_group) && !shown.length && !!this._children.length && !this._inEditor();
    if (roomEmpty !== this.hasAttribute("room-empty")) {
      this.toggleAttribute("room-empty", roomEmpty);
      // a panel round it with an `empty` line looks again: is anything left to show?
      this.dispatchEvent(new Event("glass-room-empty", { bubbles: true, composed: true }));
    }
    // nothing left to show: its own cards hidden, or the panels among them without a card in the room picked
    const none = !!c.empty && !this._inEditor() && shown.every((el) => el.hasAttribute("room-empty"));
    const count = c.count ? this._count(shown) : undefined;
    return html`<div class="panel surface ${bare ? "transparent" : ""} ${c.bar && !c.glass ? "barglass" : ""} ${bare && tiles ? "tiles" : ""}" style="padding:${pad};${c.height ? `height:${screenUnits(c.height)};` : ""}">
      ${c.collapsible
        ? html`<button class="fold ${this._isOpen ? "open" : ""}" aria-expanded=${this._isOpen ? "true" : "false"} @click=${this._toggle}>
            ${c.icon ? html`<ha-icon .icon=${c.icon}></ha-icon>` : nothing}
            <span class="ftxt"><b>${c.title ?? ""}</b>${c.description ? html`<small>${c.description}</small>` : nothing}</span>
            <ha-icon class="chev" .icon=${"mdi:chevron-down"}></ha-icon>
          </button>`
        : c.title || c.icon
          ? html`<div class="title">
              ${c.icon ? html`<ha-icon .icon=${c.icon}></ha-icon>` : nothing}<span class="ttxt">${c.title ? html`<span>${c.title}</span>` : nothing}${c.description ? html`<small>${c.description}</small>` : nothing}</span><i></i>${count ? html`<span class="count">${count}</span>` : nothing}
            </div>`
          : nothing}
      ${c.collapsible && !this._isOpen
        ? nothing
        : html`<div
        class="body ${c.scroll && layout === "row" ? "scroll" : ""} ${c.scroll && layout === "grid" ? "vscroll" : ""} ${layout !== "grid" && !c.scroll && c.height && this._children.length === 1 ? "lone" : ""} ${this._paged ? "paged" : ""}"
        @pointerdown=${this._onDown}
        @pointerup=${this._onUp}
        @wheel=${this._onWheel}
        style="${this._paged && this._pageH ? `height:${this._pageH}px;flex:none;` : ""}${this._paged && this._config.pages_fill ? (this._fillNow ? "" : this._fillReady ? "transition:opacity 0.3s ease;" : "opacity:0;") : ""}${this._paged && this._fillRows ? body.replace(/grid-template-rows:[^;]*;/, `grid-template-rows:${this._fillRows};`) : body}${masonry ? "column-gap" : "gap"}:${c.gap ?? 16}px;--grip-gap:${c.gap ?? 16}px;${this._gripsOn() || this._flexGripsOn() ? "position:relative;" : ""}align-items:${c.align ?? "stretch"};justify-content:${c.justify ?? "start"};${c.scroll && layout === "row" && Number(c.scroll_bleed) > 0 ? `--bleed:${Number(c.scroll_bleed)}px;` : ""}${c.item_width !== undefined ? `--item-width:${typeof c.item_width === "number" ? `${c.item_width}px` : screenUnits(c.item_width)};` : ""}"
      >
        ${none ? html`<div class="none">${c.empty}</div>` : nothing}${this._children.length || !this._inEditor()
          ? [shown, this._places(shown, layout !== "grid" || masonry || (!equal && !rowH && !trackList(c.row_heights).length))]
          : html`<div class="empty">${tr("Empty panel – add a card")}</div>`}${this._grips()}${this._flexGrips()}${this._paged && this._starts.length > 1
            ? html`<i class="pspace" style="top:${this._starts[this._starts.length - 1] + this._pageH}px"></i>`
            : nothing}
      </div>`}${this._pageDots()}
    </div>${this._fold.render()}`;
  }

  /** The title's count: how many cards it shows – "3 of 8 on" while some of their devices are on. */
  private _count(shown: ChildEl[]): string {
    const st = this._hass?.states ?? {};
    const on = shown.filter((el) => {
      const id = (cardSource.get(el) as { entity?: unknown } | undefined)?.entity;
      const s = typeof id === "string" ? st[id]?.state : undefined;
      return !!s && !OFF_STATES.includes(s);
    }).length;
    return on ? tr("{on} of {n} on").replace("{on}", String(on)).replace("{n}", String(shown.length)) : String(shown.length);
  }

  /** collapsible: open now (the user's tap, else `open`) */
  private _opened?: boolean;
  private get _isOpen(): boolean {
    return this._opened ?? !!this._config?.open;
  }
  private _toggle = () => {
    this._opened = !this._isOpen;
    this.requestUpdate();
  };

  /** In an editor (HA's card dialog or the large editor) an empty panel stays visible, to drop or add cards into. */
  private _inEditor(): boolean {
    let n: Node | null = this;
    for (let i = 0; n && i < 60; i++) {
      const name = (n as Element).localName;
      if (name === "glass-studio" || name === "hui-card-preview" || name === "hui-dialog-edit-card") return true;
      n = (n as Element).parentNode ?? (n as unknown as ShadowRoot).host ?? null;
    }
    return false;
  }

  static override styles = [
    GlassElement.styles,
    selectable,
    surface,
    gridGrips,
    css`
      :host {
        display: block;
        height: 100%;
      }
      /* no glass of its own: the ink of what it lies on (a light pop-up's dark text), not white */
      :host([glass="none"]) {
        --g-text: inherit;
        --g-text-2: inherit;
        --g-text-shadow: inherit;
        --g-icon-shadow: inherit;
      }
      /* room_group: none of its cards in the room picked */
      :host([room-empty]) {
        display: none;
      }
      /* a row / column panel inside a panel or column: as tall as its cards (a grid cell or a
         row still stretches it; view_layout grow lets it take the rest of a column) */
      :host([nested]:not([grid])) {
        height: auto;
      }
      /* the dashboard's fold_panels (core/fold): the glass between its edges as dragged, the cards where they
         were – cut off at its sides only, the passed ones faded out */
      :host([foldable]) {
        position: relative;
      }
      :host([folding]) .panel:not(.transparent) {
        margin-left: var(--fold-l, 0px);
        margin-right: var(--fold-r, 0px);
        opacity: var(--fold-a, 1);
        overflow-x: clip;
        overflow-y: visible;
      }
      :host([folding]) .panel:not(.transparent) > :not(.pdots, canvas) {
        position: relative;
        left: calc(-1 * var(--fold-l, 0px));
        box-sizing: border-box;
        flex-shrink: 0;
        align-self: flex-start;
        width: var(--fold-w);
      }
      :host([folding]) .panel:not(.transparent) > .body {
        flex-shrink: 1;
      }
      :host([folding]) .panel:not(.transparent) > .vscroll {
        width: calc(var(--fold-w) + 12px);
      }
      :host([folded]) .panel {
        visibility: hidden;
        pointer-events: none;
      }
      [glass-folded] {
        visibility: hidden;
        pointer-events: none;
      }
      .fold-edge {
        position: absolute;
        top: 0;
        bottom: 0;
        z-index: 4;
        width: 28px;
        cursor: ew-resize;
        touch-action: none;
        outline: none;
        -webkit-tap-highlight-color: transparent;
        -webkit-touch-callout: none;
        user-select: none;
      }
      .fold-edge.l {
        left: calc(var(--fold-l, 0px) - 18px);
      }
      .fold-edge.r {
        right: calc(var(--fold-r, 0px) - 18px);
      }
      /* nothing to see on it, only the pointer changes; reached with the keyboard: a line at the edge */
      .fold-edge:focus-visible {
        background: linear-gradient(rgba(255, 255, 255, 0.85), rgba(255, 255, 255, 0.85)) center / 2px 100% no-repeat;
      }
      /* folded away: the round button that brings it back, always at the panel's outer edge */
      .unfold {
        box-sizing: border-box;
        position: absolute !important;
        right: 0;
        top: 50%;
        z-index: 4;
        display: grid;
        place-items: center;
        width: 52px;
        height: 52px;
        margin: -26px 0 0;
        padding: 0;
        border: 0;
        border-radius: 50% !important;
        font: inherit;
        color: var(--g-text);
        cursor: pointer;
        touch-action: none;
        -webkit-tap-highlight-color: transparent;
        isolation: isolate;
        animation: unfold-in 0.4s cubic-bezier(0.3, 1.4, 0.5, 1);
      }
      /* milky glass by day: a dark arrow, a little more milk under it */
      :host([glass="frosted"]:not([dark])) .unfold.surface,
      :host([glass="light"]:not([dark])) .unfold.surface {
        color: rgba(0, 0, 0, 0.72);
      }
      :host([glass="frosted"]:not([dark])) .unfold.surface::before,
      :host([glass="light"]:not([dark])) .unfold.surface::before {
        background: rgba(255, 255, 255, 0.35);
        opacity: 1;
      }
      .unfold.left {
        right: auto;
        left: 0;
      }
      .unfold ha-icon {
        --mdc-icon-size: 24px;
        pointer-events: none;
      }
      .unfold:active {
        scale: 0.94;
      }
      .unfold:focus-visible {
        outline: 2px solid color-mix(in srgb, var(--g-text, #fff) 60%, transparent);
        outline-offset: 2px;
      }
      @keyframes unfold-in {
        from {
          opacity: 0;
          scale: 0.5;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .unfold {
          animation: none;
        }
      }
      /* large editor: a card's end edge in a line / column, dragged to size it */
      .flex-grip {
        position: absolute;
        z-index: 4;
        touch-action: none;
        display: var(--glass-grips, block);
      }
      .flex-grip.col {
        width: 12px;
        margin-left: -6px;
        cursor: col-resize;
      }
      .flex-grip.row {
        height: 12px;
        margin-top: -6px;
        cursor: row-resize;
      }
      .flex-grip::after {
        content: "";
        position: absolute;
        border-radius: 2px;
        background: var(--primary-color, #03a9f4);
        opacity: 0;
        transition: opacity 0.15s;
      }
      .flex-grip.col::after {
        top: 0;
        bottom: 0;
        left: 4px;
        width: 4px;
      }
      .flex-grip.row::after {
        left: 0;
        right: 0;
        top: 4px;
        height: 4px;
      }
      .flex-grip:hover::after,
      .flex-grip.on::after {
        opacity: 0.9;
      }
      /* floor_group: the place of a card of another floor, kept empty */
      .place {
        visibility: hidden;
        pointer-events: none;
        min-width: 0;
        min-height: 0;
      }
      /* empty: nothing of its cards to show */
      .none {
        grid-column: 1 / -1;
        padding: 48px 16px;
        text-align: center;
        font-size: 15px;
        color: var(--g-text-2);
      }
      .empty {
        flex: 1;
        min-height: 96px;
        display: grid;
        place-items: center;
        border: 2px dashed rgba(127, 127, 127, 0.45);
        border-radius: 14px;
        color: rgba(127, 127, 127, 0.9);
        font-size: 13px;
      }
      /* the heat pump's settings open inside its card and take the room of the panel's
         other cards (its graphs) until they close – the panel keeps its height */
      .body:has(> glass-heat-pump[glass-expanded]) > :not(glass-heat-pump) {
        display: none !important;
      }
      /* same as the dashboard's side column (.area.side) */
      :host([side]) {
        ${sideDayVars}
        ${sideMonoVars}
      }
      :host([side][glass="frosted"]:not([dark])),
      :host([side][glass="light"]:not([dark])) {
        ${sideFrostedVars}
      }
      :host([side][dark]) {
        ${sideVars}
        ${sideMonoVars}
      }
      .panel {
        position: relative;
        height: 100%;
        border-radius: var(--g-radius-lg);
        display: flex;
        flex-direction: column;
        gap: 14px;
        contain: layout;
        /* other cards inside (charts, …) take the panel's text colours */
        --primary-text-color: var(--g-text);
        --secondary-text-color: var(--g-text-2);
      }
      /* the panel is their glass: other authors' cards (Mushroom, arr-stack…) inside draw no card of
         their own over it – no background, border, shadow or blur; a transparent panel (only a
         layout) leaves them theirs */
      .panel.surface:not(.transparent) {
        color: var(--g-text);
        --ha-card-background: transparent;
        --ha-card-border-width: 0;
        --ha-card-box-shadow: none;
        --ha-card-backdrop-filter: none;
        --arr-background: transparent;
        --arr-border: 0;
        --arr-blur: none;
        --arr-shine: 0;
        --arr-panel-shadow: none;
        --arr-text-rgb: var(--rgb-primary-text-color);
        --arr-fill-rgb: var(--rgb-primary-text-color);
        --arr-line-rgb: var(--rgb-primary-text-color);
      }
      /* bar material: as the liquid glass bars (core/styles.ts liquidBar), night via --glass-bar */
      :host([glass]) .panel.surface.barglass {
        border: 0 !important;
        /* its own colour (glass_tint) over the bars' material */
        background:
          linear-gradient(rgba(var(--glass-own-tint, 255, 255, 255), var(--glass-own-tint-a, 0)), rgba(var(--glass-own-tint, 255, 255, 255), var(--glass-own-tint-a, 0))),
          var(--glass-panel-bar, var(--glass-bar, linear-gradient(180deg, rgba(255, 255, 255, 0.62), rgba(255, 255, 255, 0.22) 55%, rgba(255, 255, 255, 0.34)))) !important;
        box-shadow: var(
          --glass-bar-shadow,
          inset 0 1px 0 rgba(255, 255, 255, 0.95),
          inset 0 -1px 0 rgba(255, 255, 255, 0.45),
          inset 0 0 14px rgba(255, 255, 255, 0.35),
          0 1px 2px rgba(0, 0, 0, 0.06),
          0 6px 18px rgba(0, 0, 0, 0.08)
        ) !important;
        -webkit-backdrop-filter: blur(calc(10px * var(--glass-blur-scale, 1))) saturate(170%) brightness(1.04) !important;
        backdrop-filter: blur(calc(10px * var(--glass-blur-scale, 1))) saturate(170%) brightness(1.04) !important;
      }
      /* stronger than a glass tier's .surface (a nested panel on home tiles takes their glass) */
      .panel.transparent,
      :host([glass]) .panel.surface.transparent {
        background: none !important;
        border: none !important;
        box-shadow: none !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
      }
      .panel.transparent::before,
      .panel.transparent::after {
        display: none;
      }
      /* scroll: a sideways strip – swipe on a phone, the cards snap to the start */
      .body.scroll {
        overflow-x: auto;
        overscroll-behavior-x: contain;
        scroll-snap-type: x mandatory;
        scrollbar-width: none;
        -webkit-overflow-scrolling: touch;
        /* room for the cards' shadows inside the clipping box (--glass-shadow: 18 px down, 30 px soft – about
           12 px above a card, 44 below), given back by the margins: the strip lies where it did */
        padding: 14px var(--bleed, 0px) 44px;
        margin: -14px calc(-1 * var(--bleed, 0px)) -44px;
        scroll-padding-inline: var(--bleed, 0px);
      }
      /* scroll, a grid: its rows past the panel's height scroll up and down inside it – the page
         and what holds the panel (a pop-up) stay put */
      .body.vscroll {
        overflow-y: auto;
        overflow-x: hidden;
        overscroll-behavior: contain;
        scrollbar-width: none;
        -webkit-overflow-scrolling: touch;
        touch-action: pan-y;
        /* room for the cards' shadows inside the clipping box */
        padding: 4px 6px 10px;
        margin: -4px -6px -10px;
      }
      .body.vscroll::-webkit-scrollbar {
        display: none;
      }
      .body.scroll::-webkit-scrollbar {
        display: none;
      }
      .body.scroll > * {
        flex: none !important;
        width: var(--item-width, 158px);
        scroll-snap-align: start;
      }
      .body {
        flex: 1;
        min-height: 0;
      }
      /* pages: the screen's height, the page's rows scrolled into it; the other pages' cards
         keep their place but are neither drawn nor laid out (they sleep) */
      .body.paged {
        position: relative;
        overflow: hidden;
        overscroll-behavior: contain;
      }
      /* the last page can scroll to the top too: the room under it */
      .pspace {
        position: absolute;
        left: 0;
        width: 1px;
        height: 1px;
        pointer-events: none;
      }
      .body.paged > [glass-offpage] {
        visibility: hidden;
        content-visibility: hidden;
        pointer-events: none;
      }
      .pdots {
        position: absolute;
        right: 4px;
        top: 50%;
        transform: translateY(-50%);
        display: flex;
        flex-direction: column;
        gap: 8px;
        z-index: 3;
      }
      .pdots button {
        all: unset;
        width: 7px;
        height: 7px;
        border-radius: 50%;
        cursor: pointer;
        background: color-mix(in srgb, var(--g-text) 28%, transparent);
        transition:
          background 0.2s ease,
          height 0.25s ease;
      }
      .pdots button.on {
        height: 18px;
        border-radius: 4px;
        background: var(--g-text);
      }
      /* a line / column of one card given a height: the card takes all of it (its own
         view_layout grow / basis, set inline, still wins) */
      .body.lone > * {
        flex-grow: 1;
      }
      .title {
        display: flex;
        align-items: center;
        gap: 12px;
        font-size: 16px;
        font-weight: 600;
        text-shadow: var(--g-text-shadow);
      }
      .title ha-icon {
        --mdc-icon-size: 22px;
      }
      .ttxt {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .title small,
      .fold small {
        font-size: 13px;
        font-weight: 400;
        opacity: 0.72;
        letter-spacing: 0;
      }
      /* collapsible: the title a header that folds the cards away */
      .fold {
        all: unset;
        box-sizing: border-box;
        display: flex;
        align-items: center;
        gap: 14px;
        width: 100%;
        padding: 14px 18px;
        border-radius: 22px;
        cursor: pointer;
        color: var(--g-text, #fff);
        text-shadow: var(--g-text-shadow);
        background: color-mix(in srgb, var(--g-text, #fff) 9%, transparent);
        transition: background 0.2s ease;
        -webkit-tap-highlight-color: transparent;
      }
      .fold:hover {
        background: color-mix(in srgb, var(--g-text, #fff) 14%, transparent);
      }
      .fold:focus-visible {
        outline: 2px solid color-mix(in srgb, var(--g-text, #fff) 60%, transparent);
      }
      .fold > ha-icon:first-child {
        --mdc-icon-size: 24px;
        flex: none;
      }
      .ftxt {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .ftxt b {
        font-size: 17px;
        font-weight: 600;
      }
      .fold .chev {
        --mdc-icon-size: 24px;
        flex: none;
        opacity: 0.8;
        transition: transform 0.25s ease;
      }
      .fold.open .chev {
        transform: rotate(180deg);
      }
      .fold.open {
        margin-bottom: 14px;
      }
      /* count: how many cards it shows, at the end of the title's line */
      .title .count {
        flex: none;
        margin-left: auto;
        font-size: 13px;
        font-weight: 500;
        opacity: 0.72;
        font-variant-numeric: tabular-nums;
        text-shadow: none;
      }
      .title i {
        flex: 1;
        height: 6px;
        border-radius: 3px;
        background: rgba(255, 255, 255, 0.35);
      }
      /* a tile among tiles: the name top left as on the room cards, no rule */
      :host([nested]) .title {
        gap: 8px;
        padding: 0 4px;
        font-size: var(--glass-room-title-size, 15px);
        letter-spacing: -0.01em;
        color: var(--glass-room-title-color, var(--g-text));
        text-shadow: none;
      }
      :host([nested]) .title ha-icon {
        --mdc-icon-size: 18px;
      }
      :host([nested]) .title i {
        display: none;
      }
    `,
  ];
}

registerCard("glass-panel", GlassPanel, {
  name: "Glass – panel",
  description: "Glass container that arranges other cards in a row, column or grid.",
});

