import { checkDemosOnce } from "../demo/stamp";
import { onPageScrim, scrimIn } from "../core/page-scrim";
import { sourceOf } from "../core/weather-pictures";
import { HouseWeather, WEATHERS, gardenNow, houseOf, housePhoto, keptStill, keptUrl, weatherNow, type HouseConfig } from "../core/house";
import { scheduleAll, setWallpaper, swapWallpaper, wallpaperElement, wallpaperUrl } from "../core/liquid-gl";

/** The wallpaper last shown: put back as soon as the page loads, before the dashboard
 *  knows day from night – so a reload at night doesn't flash the bright day picture.
 *  Saved with the view it was shown on: browser storage is shared by every dashboard,
 *  so a bare URL would repaint the last glass dashboard's picture on all of them. */
const WALLPAPER_KEY = "glass-wallpaper";
(() => {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(WALLPAPER_KEY);
  } catch {
    return;
  }
  if (!raw) return;
  let stored: { url: string; path: string } | null = null;
  try {
    const value: unknown = JSON.parse(raw);
    if (value && typeof value === "object") {
      const { url, path } = value as { url?: unknown; path?: unknown };
      if (typeof url === "string" && typeof path === "string") stored = { url, path };
    }
  } catch {
    // an older version stored the bare URL: drop it, it belongs to no view
  }
  if (!stored) {
    try {
      localStorage.removeItem(WALLPAPER_KEY);
    } catch {
      /* private mode */
    }
    return;
  }
  if (stored.path !== location.pathname) return;
  // a house with weather: its last still, not the sunny photo
  const still = keptStill(stored.url);
  const url = still ? keptUrl(still) : stored.url;
  const until = Date.now() + 10000;
  const tick = () => {
    if (!setWallpaper(url) && Date.now() < until) requestAnimationFrame(tick);
  };
  tick();
})();
import { css, html, nothing, type LitElement } from "lit";
import { GlassElement, requestAll } from "../core/glass-element";
import { dayVars, gridGrips, nightVars, selectable, sideDayVars, sideFrostedVars, sideMonoVars, sideVars } from "../core/styles";
import type { BaseCardConfig, GlassMode, HomeAssistant } from "../core/types";
import { registerCard } from "../core/registry";
import { cardEditor, loadEditor } from "../editor/lazy";
import { GLASS_TONES, themeOf, preview, previewSize, resolveGlass, settings, lookOf, type HouseSky, type Look } from "../core/settings";
import { nightConfig } from "../core/night";
import { dockReserve, findSideDocks } from "../core/dock-space";
import { expectDocks, type DockPlace } from "../core/dock-tabs";
import { pagePlaces, placePages, type PagePlace } from "../core/page-popups";
import { dockClaimed, dockLoan, dockStays, onDockLoan } from "../core/dock-lend";
import type { FoldSetting } from "../core/fold";
import { FoldArrange } from "../core/fold-arrange";
import type { Material } from "../core/materials";
import { leaveFullscreen, syncFullscreen } from "../core/fullscreen";
import { holdStill, setMotion, startIntro } from "../core/motion";
import { DEFAULT_WALLPAPER, PRESETS, areaOrder, bubblePopupIn, cardKind, ident, overlayCards, parseAreas, dragGridLine, dragResult, rememberPopups, splitTracks, trackList, trackOne, type OverlaySource, type Preset } from "../core/layout";
import { buildChildren, configForMode, forward, type ChildEl, type Mode } from "../core/container";
import { demoHass, onDemoChange, setDemoWeather } from "../demo/hass";

/**
 * Whole-screen layout for a `panel` view. The screen is a CSS grid of named
 * areas; each area holds a column of cards.
 *
 *   type: custom:glass-dashboard
 *   preset: classic       # classic | right | stacked | three | single (ignored when grid.areas is set)
 *   grid:                 # optional, a fully custom layout
 *     columns: 380px 1fr 320px
 *     rows: auto 1fr
 *     areas: |
 *       "datum  stav      stav"
 *       "pocasi mistnosti kamery"
 *   areas:
 *     datum: [ cards ]
 *     pocasi: [ cards ]
 *   header / top / left / main: [ cards ]   # shorthand for areas of the same name
 *   overlay: [ cards ]   # outside the grid, e.g. bubble-card pop-ups and navigation
 *   overlay_source:      # …or taken from another dashboard (YAML or UI), not copied
 *     dashboard: adaptive-dash
 *     view: home         # optional; filter: popups (default) | all
 *
 * Mobile (narrower than breakpoints.mobile) stacks the areas in reading order
 * unless `responsive: { mobile: { grid: … } }` says otherwise. Every card – and
 * the dashboard itself – can adapt with `responsive:` and `visible_on:`.
 *
 *   look: apple-home     # liquid (default) | frosted | apple-home – sets everything below at once
 *   glass: auto          # auto | liquid | frosted | flat | none | home – the panels (large glass)
 *   tile_glass: frosted  # optional: cards inside panels (room cards…); default = glass
 *   control_glass: liquid # optional: buttons, chips, people; default = the card they sit on
 */
const LEGACY = ["header", "top", "left", "main"] as const;
let warnedBubble = false;

interface DashboardConfig extends BaseCardConfig {
  /** The look: liquid, frosted, light, solid or apple-home – the materials of every card at once. */
  look?: Look;
  glass?: GlassMode;
  tile_glass?: GlassMode;
  control_glass?: GlassMode;
  /** auto: by the screen's width; or always the mobile, tablet or desktop layout. */
  layout?: "auto" | "mobile" | "tablet" | "desktop";
  /** Legacy single breakpoint = breakpoints.mobile. */
  breakpoint?: number;
  /** Widths (px) where the phone layout ends and the desktop one starts: default { mobile: 700, desktop: 1500 }. */
  breakpoints?: { mobile?: number; desktop?: number };
  left_width?: string;
  /** Exact width of each layout column, as a panel's: "340px 1" (1 = the rest), "30% 1", "300px 1 300px". */
  column_widths?: string | (string | number)[];
  /** Height of each layout row, as column_widths: "120px 1". Rows not given keep the layout's own. */
  row_heights?: string | (string | number)[];
  gap?: number;
  padding?: string;
  max_width?: string;
  offset?: string;
  fill_height?: boolean;
  /** Space kept free at the bottom for a floating dock (bubble navigation). */
  dock_space?: number | "auto";
  appearance?: "auto" | "light" | "dark" | "sun";
  /** Wallpaper over the HA theme's; the night one in `dark: { wallpaper }`, switched with the appearance. */
  wallpaper?: string;
  /** A house that follows the weather, in the wallpaper's place by day and at night: `scene`, `weather`, `garden`, `snow` – see docs/live-weather.md. A phone shows its photo, or its own wallpaper. */
  house?: HouseConfig;
  /** Liquid glass shader parameters (edge_intensity, rim_intensity, blur, tint, dispersion…). */
  liquid?: Record<string, number>;
  /** A faint warm tint of the glass at sunrise and sunset (on when not set; new dashboards have it off). */
  time_tint?: boolean;
  /** Every card's round button one size, px (default 40) – the player's play / pause round_button_primary_size (default 48) */
  round_button_size?: number;
  round_button_primary_size?: number;
  /** Accent colour: teal, blue, rust, green, slate or any CSS colour – the side dock's open button,
   *  a thermostat's mode, the tiles without a colour of their own */
  accent?: string;
  /** Theme colours: lagoon, harbour, ember, grove, slate, dune or custom – the accent and two more, for the colours set to accent-2 / accent-3 */
  palette?: string;
  /** `palette: custom`: the user's own accent, second and third colour – kept while another palette is on */
  custom_palette?: (string | null)[];
  /** the tone of the whole dashboard's glass; none = neutral */
  glass_tone?: "cool" | "warm";
  /** the accent wins over the cards' own colours (default false: a card's own colour first) */
  accent_first?: boolean;
  /** The screen's areas: classic (column left), right, sidebar (column full height), three, stacked or single (main area only). */
  preset?: Preset;
  grid?: { columns?: string; rows?: string; areas?: string | string[] };
  /** Cards of each area of your own `grid:`, by the area's name. */
  areas?: Record<string, BaseCardConfig[]>;
  header?: BaseCardConfig[];
  top?: BaseCardConfig[];
  left?: BaseCardConfig[];
  main?: BaseCardConfig[];
  overlay?: BaseCardConfig[];
  /** Load pop-ups / navigation from another dashboard instead of listing them here. */
  overlay_source?: OverlaySource | OverlaySource[];
  /**
   * HA theme whose variables the pop-ups get (their card_mod styles usually read
   * theme variables), independent of the theme the user has selected. A name, or
   * { light, dark } following the dashboard's appearance.
   */
  overlay_theme?: string;
  /** Run every card on the made-up demo home instead of this Home Assistant's devices (src/demo). */
  demo?: boolean;
  /** Cards rise into place when the dashboard shows and when a page changes (default on). */
  motion?: boolean;
  /** false: nothing on the dashboard moves – the entrance, every card's own animations, sliding pop-ups and sidebars. */
  animations?: boolean;
  /** Home Assistant's header and sidebar hidden while the dashboard is shown, on every device. `?fullscreen=off` in the page's address brings them back on one, `?fullscreen=on` hides them on one without this setting. */
  fullscreen?: boolean;
  /** With Home Assistant's header shown, a panel's pages (`pages_fill`) get lower by it, so all stays on one page (default on). */
  fit_header?: boolean;
  /** A panel of cards folds away by its edge, dragged column by column until it is gone – to see more of the picture
   *  behind it; a round button brings it back. Tablets and computers. A panel's `fold: false` keeps it in place;
   *  any other card's `when_folded` moves it out of the picture's way meanwhile. */
  fold_panels?: boolean;
  /** fold_panels: the material of the button that brings a panel back (default: the panel's own glass) */
  fold_glass?: Material;
}

/**
 * Container of the overlay cards. Bubble Card's standalone pop-ups hide the
 * nearest <hui-card> above them when closed – which would be the card holding
 * this whole dashboard. They stop looking at an element whose tag ends in
 * "-view", so the overlay is one.
 */
class GlassOverlayView extends HTMLElement {
  connectedCallback() {
    this.style.display = "contents";
  }
}
if (!customElements.get("glass-overlay-view")) customElements.define("glass-overlay-view", GlassOverlayView);

/**
 * Bubble Card pop-ups (from 768 px): beside the side docks (and HA's sidebar), not under them – a
 * wide one from the dock's edge right to the screen's other edge, a narrower one (its
 * `width_desktop`) centred in that room. The menu at the screen's edge stays in sight and to hand. The docks' room comes from the overlay's
 * --glass-pop-l / --glass-pop-r (the dashboard measures the docks).
 */
let popSheet: CSSStyleSheet | undefined;
function popupSheet() {
  if (popSheet) return popSheet;
  popSheet = new CSSStyleSheet();
  popSheet.replaceSync(`@media (min-width: 768px) {
    .bubble-pop-up.is-standalone-pop-up:not(.editor):not(.popup-mode-centered):not(.popup-mode-adaptive-dialog) {
      --glass-pop-start: max(var(--bubble-pop-up-content-inline-start, 0px), var(--glass-pop-l, 0px));
      --glass-pop-w: min(var(--desktop-width, 540px), calc(100vw - var(--glass-pop-start) - var(--glass-pop-r, 0px)));
      min-width: var(--glass-pop-w) !important;
      max-width: var(--glass-pop-w) !important;
      inset-inline-start: calc(var(--glass-pop-start) + (100vw - var(--glass-pop-start) - var(--glass-pop-r, 0px) - var(--glass-pop-w)) / 2) !important;
    }
  }`);
  return popSheet;
}

class GlassDashboard extends GlassElement<DashboardConfig> {
  static override popupCapable = false;
  static override backgroundCapable = false;
  /** HA's own hass; with `demo` the cards get the demo home's built on it. */
  private _realHass?: HomeAssistant;
  private _demoUnsub?: () => void;

  override set hass(hass: HomeAssistant) {
    this._realHass = hass;
    super.hass = this._rawConfig?.demo ? demoHass(hass) : hass;
    // a demo dashboard an administrator opens: an older one, unchanged, brought up to date (HA
    // then reloads the dashboard by itself); a changed one is offered the newest in the studio
    if (this._rawConfig?.demo && hass?.user?.is_admin && typeof (hass as { callWS?: unknown }).callWS === "function" && !this._inEditor())
      void checkDemosOnce(hass as never);
  }

  override get hass(): HomeAssistant | undefined {
    return super.hass;
  }

  /** Demo on: follow the demo home's changes; off: back to HA's states. */
  private _syncDemo() {
    const on = !!this._rawConfig?.demo;
    if (on && !this._demoUnsub && this.isConnected) this._demoUnsub = onDemoChange(() => this._realHass && (this.hass = this._realHass));
    if (!on && this._demoUnsub) {
      this._demoUnsub();
      this._demoUnsub = undefined;
    }
    if (this._realHass && !!(this._hass as { demo?: unknown } | undefined)?.demo !== on) this.hass = this._realHass;
  }
  static getConfigElement() {
    return cardEditor("dashboardSpec");
  }
  /** A new dashboard starts on the living-room wallpaper, by day and at night. */
  static getStubConfig() {
    // the tint by the time of day: only dashboards from before it left the editor (none set = on)
    return { ...structuredClone(DEFAULT_WALLPAPER), time_tint: false } as unknown as Partial<DashboardConfig>;
  }

  static override properties = { ...GlassElement.properties, _mode: { state: true } };
  declare _mode: Mode;
  /** Config with the current mode's `responsive` overrides applied. */
  private _eff?: DashboardConfig;
  private _areas: Record<string, ChildEl[]> = {};
  /** Editor preview: the overlay's bottom bar (no pop-ups), drawn at the bottom of the preview. */
  private _pvBar: ChildEl[] = [];
  /** the preview's docks at the screen's left / right edge (glass-dock side: left | right) */
  private _pvSide: ChildEl[] = [];
  /** Editor preview: docks floating at the screen's top (a phone's rooms). */
  private _pvTop: ChildEl[] = [];
  /** Grid of the current mode: column / row tracks and area rows. */
  private _grid: { columns: string; rows: string; template: string[][]; rowIdx: number[]; rowCount: number; resizable: boolean } = {
    columns: "",
    rows: "",
    template: [],
    rowIdx: [],
    rowCount: 0,
    resizable: false,
  };
  /** Large editor: lines between the layout's columns / rows to drag (writes column_widths / row_heights). */
  gridGrips = false;
  private _ro?: ResizeObserver;
  /** Built children per area, reused while that area's config, mode and glass stay the same. */
  private _cache = new Map<string, { key: string; els: ChildEl[] }>();
  private _pending?: number;
  /** Pop-ups / navigation still to build (retried until the page is ready for them). */
  private _overlayJob?: { c: DashboardConfig; key: string; srcs: OverlaySource[]; glass: string; mode: Mode; tries: number };
  private _overlayBusy = false;
  private _overlayRetry?: number;
  /** In HA's card editor: fixed preview mode, scaled to fit, no pop-ups, cheap glass. */
  private _preview = false;
  /** Editor preview of a custom grid: empty areas stay, as placeholders. */
  private _keepEmpty = false;
  /** The large editor showing a pop-up: build the overlay in the preview too. */
  studioOverlay = false;
  /** Editor preview: the wallpaper behind it, as on the device. */
  previewBackground = false;
  /** Editor preview: day (false) or night (true) instead of the appearance setting. */
  previewDark?: boolean;
  /** Editor preview: the house in this weather instead of the entity's (core/house WEATHERS). */
  previewWeather?: string;
  private _pvDarkShown?: boolean;
  private _zoom = 1;
  private _swallowVisibility = (e: Event) => e.stopPropagation();
  private _onPreviewMode = () => {
    if (!this._preview || !this._config) return;
    // a preview nobody sees (schematic view, HA's dialog behind the large editor) waits until shown
    this._studioBy = 0;
    if (this._hiddenPreview()) {
      this._stale = true;
      return;
    }
    this._stale = false;
    this._build(preview.mode);
    this._fitZoom();
  };
  /** Preview: the device changed while this one was hidden – rebuild once it shows. */
  private _stale = false;
  /** HA's card dialog just opened on this dashboard: Dashboard Studio covers it in a moment (until when it may take). */
  private _studioBy = 0;
  private _awaitStudio() {
    // (as the editor decides it, editor.ts _openStudio)
    if (window.innerWidth < 900) return;
    for (let n: Node | null = this; n; n = n instanceof ShadowRoot ? n.host : n.parentNode) {
      const el = n as Element & { _cardConfig?: { type?: string } };
      if (el.localName === "glass-studio") return;
      if (el.localName !== "hui-dialog-edit-card") continue;
      if (el._cardConfig?.type !== "custom:glass-dashboard") return;
      this._studioBy = performance.now() + 4000;
      // (what was built before it knew where it is: not drawn either)
      this._stale = true;
      this._areas = {};
      // it never came (its file can't be had): the preview after all
      window.setTimeout(() => this._studioBy && this._stale && this.isConnected && this._onPreviewMode(), 4000);
      return;
    }
  }
  private _hiddenPreview(): boolean {
    if (!this.offsetWidth || performance.now() < this._studioBy) return true;
    let inStudio = false;
    for (let n: Node | null = this; n; n = n instanceof ShadowRoot ? n.host : n.parentNode) if ((n as Element).localName === "glass-studio") inStudio = true;
    return !inStudio && !!document.querySelector("home-assistant")?.shadowRoot?.querySelector("dialog.glass-studio-dialog");
  }
  /** Preview: the phone's content scrolled – the WebGL glass follows. */
  private _onPvScroll = () => {
    scheduleAll();
    // the studio's outlines follow the cards
    this.dispatchEvent(new CustomEvent("glass-preview-scroll"));
  };
  /** Preview: the width it has to fit in. */
  private _fitWidth = 0;
  /** Preview: scale the device-sized layout down to the width it has. */
  private _fitZoom() {
    if (!this._fitWidth) return;
    const z = this._wantedZoom();
    if (this._held) {
      // the frame as it was drawn, only scaled (and centred, as its margins do): nothing inside it is laid out or drawn anew
      const x = Math.max(0, (this._fitWidth - previewSize(this._mode).w * z) / 2);
      // (its own zoom applies to the lengths in its transform too)
      this._held.style.transform = `translateX(${x / this._zoom}px) scale(${z / this._zoom})`;
      return;
    }
    if (Math.abs(z - this._zoom) > 0.005) {
      this._zoom = z;
      this.requestUpdate();
    }
    // the large editor shows the scale the preview is drawn at
    this.dispatchEvent(new CustomEvent("glass-preview-zoom", { detail: { zoom: this._zoom, fixed: this._fixedZoom !== undefined } }));
  }
  private _wantedZoom(): number {
    return this._fixedZoom ?? Math.min(1, this._fitWidth / previewSize(this._mode).w);
  }
  /** Preview: its frame while the room around it is being resized (see holdPreview). */
  private _held?: HTMLElement;
  /**
   * Preview: a side panel of the editor is being dragged. Every new zoom lays the whole dashboard out and
   * draws all its glass anew – far too slow for each frame. Held, the frame is only scaled as a picture;
   * let go, it is drawn once at its new size.
   */
  holdPreview(on: boolean) {
    const frame = on ? this.shadowRoot?.querySelector<HTMLElement>(".pv-frame") : undefined;
    if (!on === !this._held || (on && !frame)) return;
    if (frame) {
      this._held = frame;
      Object.assign(frame.style, { willChange: "transform", transformOrigin: "0 0", marginLeft: "0" });
      this._fitZoom();
      return;
    }
    for (const k of ["transform", "transform-origin", "will-change", "margin-left"]) this._held!.style.removeProperty(k);
    this._held = undefined;
    this._fitZoom();
    scheduleAll();
  }
  /** Preview: a scale picked in the editor (1 = the device's real size); undefined = fit the width. */
  private _fixedZoom?: number;
  setPreviewZoom(z: number | undefined) {
    this._fixedZoom = z;
    this._fitZoom();
  }
  private _measure?: number;

  constructor() {
    super();
    this._mode = settings.mode;
  }

  /**
   * HA sets `preview` on cards in its card editor – and on every card while the
   * dashboard is in edit mode. Only the editor dialog gets the preview treatment
   * (fixed device mode, cheap glass); edit mode renders the real dashboard, and
   * leaving either rebuilds it as it was.
   */
  set preview(v: boolean) {
    const want = !!v && this._inDialog();
    // edit mode: the editor's file now, so that it is here when its button is pressed
    if (v && !want && !this._editorAsked) {
      this._editorAsked = true;
      window.setTimeout(() => void loadEditor().catch(() => undefined), 300);
    }
    if (want === this._preview) return;
    this._preview = want;
    if (want) this._awaitStudio();
    if (want && this._studioBy) return;
    if (this._config) this._build(want ? preview.mode : this._modeFor(this.offsetWidth || window.innerWidth));
  }

  private _editorAsked = false;

  private _inEditor(): boolean {
    return this._preview || this._inDialog();
  }

  private _inDialog(): boolean {
    let n: Node | null = this;
    for (let i = 0; n && i < 40; i++) {
      const el = n as Element;
      if (el.localName === "hui-card-preview" || el.localName === "hui-dialog-edit-card" || el.localName === "hui-card-element-editor" || el.localName === "glass-studio") return true;
      n = (n as Element).parentNode ?? ((n as unknown as ShadowRoot).host ?? null);
    }
    return false;
  }

  private _modeFor(width: number, c = this._config): Mode {
    if (this._preview) return preview.mode;
    if (c?.layout && c.layout !== "auto") return c.layout;
    const mobile = c?.breakpoints?.mobile ?? c?.breakpoint ?? 700;
    const desktop = c?.breakpoints?.desktop ?? 1500;
    return width < mobile ? "mobile" : width >= desktop ? "desktop" : "tablet";
  }

  /** (Re)builds every area for a mode. Runs on config change and when the mode flips. */
  /**
   * The cards of every area for a mode. Cached per area and mode, so flipping
   * mobile ↔ tablet swaps in the other mode's cards instead of rebuilding them all.
   */
  private _areasFor(mode: Mode) {
    // (pop-ups that are pages of it: their cards in the page)
    const c = placePages(configForMode(this._config, mode) as DashboardConfig);
    const look = lookOf(c.look);
    const glass = resolveGlass(c.glass ?? look?.glass);
    // every area with cards: the legacy shorthand keys plus `areas:`
    const sources: Record<string, BaseCardConfig[] | undefined> = {};
    for (const k of LEGACY) if (c[k]) sources[k] = c[k];
    for (const [k, v] of Object.entries(c.areas ?? {})) sources[ident(k)] = v;
    const g = glass;
    const area = (name: string, cfg: BaseCardConfig[] | undefined) => {
      // the look's sidebar material for the left column
      const ag = look?.sidebar && (look.sidebar_areas?.[mode] ?? ["left"]).includes(name) ? look.sidebar : g;
      const key = `${ag}|${JSON.stringify(cfg ?? null)}`;
      const hit = this._cache.get(`${mode}|${name}`);
      if (hit && hit.key === key) return hit.els;
      const els = buildChildren(cfg, this._hass, { nested: false, glass: ag, mode, reuse: hit?.els });
      this._cache.set(`${mode}|${name}`, { key, els });
      return els;
    };
    const areas: Record<string, ChildEl[]> = {};
    for (const [k, v] of Object.entries(sources)) areas[k] = area(k, v);
    return { c, look, g, sources, areas, area };
  }

  /** Preview: builds the other device's cards while idle, so switching to it is quick. */
  private _prewarmJob?: number;
  private _prewarm() {
    const idle = (window as any).requestIdleCallback as ((f: () => void, o: object) => number) | undefined;
    (idle ? (window as any).cancelIdleCallback : clearTimeout)(this._prewarmJob);
    if (!this._preview) return;
    const run = () => {
      if (!this._preview || !this._config) return;
      for (const m of ["mobile", "tablet"] as Mode[]) if (m !== this._mode) this._areasFor(m);
    };
    this._prewarmJob = idle ? idle(run, { timeout: 4000 }) : window.setTimeout(run, 500);
  }

  private _build(mode: Mode) {
    const flipped = mode !== this._mode;
    this._mode = mode;
    settings.mode = mode;
    this.setAttribute("mode", mode);
    if (flipped) this._applyGlobals(configForMode(this._config, mode) as DashboardConfig);
    const { c, g, sources, areas, area } = this._areasFor(mode);
    this._eff = c;
    this._areas = areas;
    // cards kept from the last time this mode was shown missed the states since
    if (flipped && this._hass) for (const list of Object.values(areas)) forward(list, this._hass);
    this._prewarm();
    // pop-ups / navigation: not in the editor preview; otherwise built once the
    // visible layout is up (they are the heaviest cards and start hidden)
    const srcs = c.overlay_source ? (Array.isArray(c.overlay_source) ? c.overlay_source : [c.overlay_source]) : [];
    const okey = `${mode}|${g}|${JSON.stringify(c.overlay ?? null)}|${JSON.stringify(srcs)}`;
    const cached = this._cache.get("overlay");
    rememberPopups(c.overlay as Record<string, any>[] | undefined, "overlay");
    if (!customElements.get("bubble-card") && (c.overlay ?? []).some((x) => bubblePopupIn(x as any)) && !warnedBubble) {
      warnedBubble = true;
      console.warn("glass-cards: pop-ups need Bubble Card (HACS) – it is not installed, so they stay empty");
    }
    const noOverlay = this._preview && !this.studioOverlay;
    // where each dock floats on this device (its `responsive` place: a side dock may sit at a phone's bottom)
    const placeOf = (x: any) => {
      if (x?.type !== "custom:glass-dock") return "bottom";
      const m = (configForMode(x, mode) ?? x) as any;
      return m.inline || m.side === "inline" ? "bottom" : m.side === "left" || m.side === "right" ? "side" : m.side === "top" ? "top" : "bottom";
    };
    const bars = (c.overlay ?? []).filter((x) => cardKind(x as any) !== "popup" && configForMode(x as BaseCardConfig, mode));
    this._pvBar = noOverlay ? area("preview-bar", bars.filter((x) => placeOf(x) === "bottom")) : [];
    this._pvTop = noOverlay ? area("preview-top", bars.filter((x) => placeOf(x) === "top")) : [];
    this._pvSide = noOverlay ? area("preview-side", bars.filter((x) => placeOf(x) === "side")) : [];
    this._areas.overlay = noOverlay ? [] : cached?.key === okey ? cached.els : [];
    this._overlayJob = undefined;
    if (!noOverlay && this._areas.overlay.length === 0 && (c.overlay?.length || srcs.length)) {
      this._overlayJob = { c, key: okey, srcs, glass: g, mode, tries: 0 };
      this._scheduleOverlay();
    }
    // the docks to come: their room is kept, tabs shown at one wait for it
    if (flipped) this._dockTopRoom = undefined;
    if (this.isConnected) this._expect(this._overlayJob ? c : ({} as DashboardConfig));

    // grid: explicit `grid.areas`, else a preset; mobile stacks unless it has its own grid
    const side = c.left_width ?? "minmax(320px, 0.36fr)";
    const preset = PRESETS[c.preset ?? "classic"] ?? PRESETS.classic;
    const own = parseAreas(c.grid?.areas);
    let template = own.length ? own : parseAreas(preset.areas.map((r) => `"${r}"`));
    const filled = Object.keys(sources).filter((k) => this._areas[k]?.length);
    // areas with cards that the template doesn't place go below, full width
    const placed = areaOrder(template);
    const width = Math.max(1, ...template.map((r) => r.length));
    for (const k of filled) if (!placed.includes(k)) template = [...template, Array(width).fill(k)];
    let columns = c.grid?.columns ?? (own.length ? `repeat(${width}, minmax(0, 1fr))` : preset.columns(side));
    let rows = c.grid?.rows ?? (own.length ? "" : preset.rows);
    // column_widths / row_heights: exact sizes, one per column / row of the template;
    // the ones not given keep the layout's own
    const cw = trackList(c.column_widths);
    if (cw.length) {
      const base = splitTracks(columns);
      columns = Array.from({ length: width }, (_, i) => (cw[i] ? trackOne(cw[i]) : (base[i] ?? "minmax(0, 1fr)"))).join(" ");
    }
    const rh = trackList(c.row_heights);
    const baseRows = splitTracks(rows);
    const rowTracks = template.map((_, i) => (rh[i] ? trackOne(rh[i]) : (baseRows[i] ?? "auto")));
    const rowCount = template.length;
    // empty areas collapse: drop rows whose areas are all empty – except in an editor's
    // preview of a custom grid, where a new area shows up right away to put cards in
    this._keepEmpty = this._preview && own.length > 0;
    const keep = (n: string) => n !== "." && (this._keepEmpty || !!this._areas[n]?.length);
    const rowIdx = template.map((r, i) => (r.some(keep) ? i : -1)).filter((i) => i >= 0);
    template = rowIdx.map((i) => template[i]);
    if (rh.length) rows = rowIdx.map((i) => rowTracks[i]).join(" ");
    let resizable = true;
    if (mode === "mobile" && !(this._config.responsive as any)?.mobile?.grid) {
      // stacked: only areas that have cards here (an empty one would still cost a gap)
      template = areaOrder(template)
        .filter(keep)
        .map((n) => [n]);
      columns = "minmax(0, 1fr)";
      rows = "";
      resizable = false;
    }
    this._grid = { columns, rows, template, rowIdx, rowCount, resizable };
    this.requestUpdate();
  }

  protected watchedEntities() {
    return ["sun.sun"];
  }

  /** Large editor: the lines between columns / rows, placed on the grid's own lines. */
  private _grips() {
    const g = this._grid;
    if (!this._preview || !this.gridGrips || !g.resizable) return nothing;
    const cols = Math.max(1, ...g.template.map((r) => r.length));
    return html`${Array.from(
      { length: cols - 1 },
      (_, k) => html`<div class="grid-grip col" style="grid-column-start:${k + 2};grid-row:1 / -1" @pointerdown=${(e: PointerEvent) => this._gripDown("columns", k, e)}></div>`,
    )}${Array.from(
      { length: g.template.length - 1 },
      (_, k) => html`<div class="grid-grip row" style="grid-row-start:${k + 2};grid-column:1 / -1" @pointerdown=${(e: PointerEvent) => this._gripDown("rows", k, e)}></div>`,
    )}`;
  }

  private _gripDown(axis: "columns" | "rows", k: number, e: PointerEvent) {
    dragGridLine(e, axis, k, (px) => this._emitGrid(axis, px));
  }

  /** The dragged sizes to the editor (column_widths / row_heights). */
  private _emitGrid(axis: "columns" | "rows", px: number[]) {
    let list = dragResult(px);
    if (axis === "rows") {
      // the rows shown → the template's rows (collapsed ones keep what they had)
      const old = trackList(this._eff?.row_heights);
      const full = Array.from({ length: this._grid.rowCount }, (_, i) => old[i] ?? "auto");
      this._grid.rowIdx.forEach((ti, i) => (full[ti] = list[i]));
      list = full;
    }
    this.dispatchEvent(
      new CustomEvent("glass-grid-resize", {
        detail: { key: axis === "columns" ? "column_widths" : "row_heights", value: list.join(" "), mode: this._mode },
        bubbles: true,
        composed: true,
      }),
    );
  }

  /**
   * Builds the overlay once the visible layout is up (pop-ups are the heaviest
   * cards and start hidden). Kept pending – not dropped – while the dashboard is
   * detached, HA is not connected yet or a source dashboard fails to load;
   * connecting, the next hass and a timer try again.
   */
  private _scheduleOverlay(delay = 0) {
    clearTimeout(this._overlayRetry);
    const run = () => void this._loadOverlay();
    if (delay) this._overlayRetry = window.setTimeout(run, delay);
    else {
      const idle = (window as any).requestIdleCallback;
      if (idle) idle(run, { timeout: 1500 });
      else this._overlayRetry = window.setTimeout(run, 200);
    }
  }

  /** A pop-up that is a page of this dashboard (`fit: page`): what picks it. */
  pagePlace(hash: string): PagePlace | undefined {
    return this._config && pagePlaces(configForMode(this._config, this._mode) as DashboardConfig).get(hash);
  }

  /** Its panels' rows make room for Home Assistant's header (fit_header). */
  fitsHeader(): boolean {
    return (this._eff ?? this._config)?.fit_header !== false;
  }

  /** Its panels fold away by their edges (fold_panels, core/fold). */
  foldSetting(): FoldSetting {
    const c = this._eff ?? this._config;
    return { on: c?.fold_panels === true, glass: c?.fold_glass || undefined };
  }
  private _foldSeen = "";
  /** The cards beside them, once they are gone (each card's when_folded). */
  private _foldArrange = new FoldArrange(this, () => (this._preview || !this.foldSetting().on ? undefined : this._mode));
  private _onFoldAway = (e: Event) => !this._preview && this._foldArrange.ask(!!(e as CustomEvent<{ animate: boolean }>).detail?.animate);

  /** No dock will float at the bottom here: its own docks stand elsewhere (undefined: not known until its overlay loads). */
  noBottomDock(): boolean | undefined {
    const c = this._config;
    if (!c) return undefined;
    const docks = (c.overlay ?? []).filter((x) => (x as { type?: string }).type === "custom:glass-dock").map((x) => configForMode(x as BaseCardConfig, settings.mode) as Record<string, any> | null);
    if (docks.some((d) => d && !d.inline && !["top", "left", "right", "inline"].includes(d.side))) return false;
    // none of its own: one may come with the pop-ups' dashboard
    return docks.length || !c.overlay_source ? true : undefined;
  }

  private async _loadOverlay() {
    const job = this._overlayJob;
    if (!job || this._overlayBusy || (this._preview && !this.studioOverlay) || !this.isConnected || !this._hass) return;
    this._overlayBusy = true;
    try {
      const lists = await Promise.all(job.srcs.map((s) => overlayCards(this._hass!, s, job.mode).then((l) => l, () => undefined)));
      if (this._overlayJob !== job) return;
      if (lists.some((l) => l === undefined) && job.tries < 5) {
        job.tries++;
        this._scheduleOverlay(2000 * job.tries);
        return;
      }
      const loaded = lists.flatMap((l) => l ?? []);
      const els = buildChildren([...loaded, ...(job.c.overlay ?? [])] as BaseCardConfig[], this._hass, { nested: false, glass: job.glass as any, mode: job.mode });
      this._cache.set("overlay", { key: job.key, els });
      this._areas.overlay = els;
      this._overlayJob = undefined;
      if (this._hass) forward(els, this._hass);
      this.requestUpdate();
      // the docks are there: measured at once (not on the next tick, a second later), no longer to come
      void this.updateComplete.then(() =>
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            if (!this._overlayJob) this._expect({} as DashboardConfig);
            if (!this.isConnected) return;
            this._measureView();
            this._measureDock();
          }),
        ),
      );
    } finally {
      this._overlayBusy = false;
    }
  }

  private _headerRo?: ResizeObserver;
  private _headerSeen?: HTMLElement;

  /** The pop-ups keep clear of the side docks (see popupSheet). */
  private _fitPopups() {
    const ov = this.shadowRoot?.querySelector<HTMLElement>(".overlay");
    if (!ov) return;
    const side = this._mode !== "mobile";
    // the docks' room is counted from the dashboard's edges; the pop-ups' from the screen's
    const v = this._preview ? { l: 0, r: 0 } : this._view;
    ov.style.setProperty("--glass-pop-l", `${side && this._dockLeft ? v.l + this._dockLeft : 0}px`);
    ov.style.setProperty("--glass-pop-r", `${side && this._dockRight ? v.r + this._dockRight : 0}px`);
    // a glass pop-up's bottom edge: the dashboard's (its areas'), the bottom dock staying over it; on a phone
    // the screen's, its content fading out where the bottom dock is (and scrolling clear of it)
    ov.style.setProperty("--glass-pop-b", `${this._preview || !side ? 0 : this._areasRoom()}px`);
    // a phone's dock at the top holding a pop-up's menu, or staying as it is (keep): the pop-up opens below it
    const lent = dockLoan();
    // (one still to come that will stay: the pop-up starts where it will be)
    const cfg = this._eff ?? this._config;
    const below = !side && !this._preview && (dockStays() || (!!this._overlayJob && !!this._dockAt(cfg, "top")?.keep) || (lent && !lent.hidden && !lent.studio && !dockClaimed()));
    ov.style.setProperty("--glass-pop-t", below ? `calc(${this._topReserve(cfg) || "0px"} + ${Math.max(0, this._viewT)}px)` : "0px");
    // a glass pop-up with `fit: dashboard`: the dashboard's box (its areas), its distance from the screen's edges
    const box = this._preview || !side ? undefined : this._areasBox();
    for (const [k, v] of Object.entries(box ?? { t: 0, l: 0, r: 0, b: 0 })) ov.style.setProperty(`--glass-area-${k}`, `${v}px`);
    const shell = box ? this._areaShell() : undefined;
    // …and the page under it ends where it does: a page running past the screen doesn't hang out below it
    const dash = this.shadowRoot?.querySelector<HTMLElement>(".dash");
    // (nor above it, scrolled down) – cut to the pop-up's box, its corners rounded as the pop-up's
    const cuts = ["t", "r", "b", "l"].map((k) => `--glass-cut-${k}`);
    if (dash && box) {
      const dr = dash.getBoundingClientRect();
      const W = document.documentElement.clientWidth;
      const cut = { t: box.t - dr.top, r: dr.right - (W - box.r), b: dr.bottom - (window.innerHeight - box.b), l: box.l - dr.left };
      for (const [k, v] of Object.entries(cut)) dash.style.setProperty(`--glass-cut-${k}`, `${Math.round(v)}px`);
      dash.style.setProperty("--glass-cut-radius", shell?.radius ?? "30px");
    } else for (const k of [...cuts, "--glass-cut-radius"]) dash?.style.removeProperty(k);
    // …its corners and its edge (the panel filling it: its rounding, the room inside it) – the pop-up the same
    if (shell) {
      ov.style.setProperty("--glass-area-radius", shell.radius);
      ov.style.setProperty("--glass-area-pad", shell.pad);
    } else {
      ov.style.removeProperty("--glass-area-radius");
      ov.style.removeProperty("--glass-area-pad");
    }
    // …and its header's height: a pop-up's header (glass-popup-header) the same, by day and by night
    if (shell?.header) ov.style.setProperty("--glass-popup-header-h", shell.header);
    else ov.style.removeProperty("--glass-popup-header-h");
    // (measured again when it changes – it settles a moment after the page is built)
    if (shell?.headerEl !== this._headerSeen) {
      this._headerRo ??= new ResizeObserver(() => requestAnimationFrame(() => this.isConnected && this._fitPopups()));
      this._headerRo.disconnect();
      this._headerSeen = shell?.headerEl;
      if (this._headerSeen) this._headerRo.observe(this._headerSeen, { box: "border-box" });
    }
    ov.style.setProperty("--glass-pop-fade", `${this._preview || side ? 0 : this._bottomDockRoom(ov)}px`);
    // Bubble Card's pop-ups sit inside the overlay's cards (their stacks, their own wrappers)
    const sheet = popupSheet();
    const walk = (root: Element | ShadowRoot, depth: number) => {
      for (const el of root.querySelectorAll("*")) {
        if (el.localName === "bubble-card" && el.shadowRoot && !el.shadowRoot.adoptedStyleSheets.includes(sheet))
          el.shadowRoot.adoptedStyleSheets = [...el.shadowRoot.adoptedStyleSheets, sheet];
        if (el.shadowRoot && depth < 6) walk(el.shadowRoot, depth + 1);
      }
    };
    walk(ov, 0);
  }

  /** The dashboard's areas together: how far from the screen's edges (top, left, right, bottom) – within the screen. */
  private _areasBox(): { t: number; l: number; r: number; b: number } | undefined {
    let t = Infinity, l = Infinity, r = -Infinity, b = -Infinity;
    for (const a of this.shadowRoot?.querySelectorAll<HTMLElement>("section.area") ?? []) {
      if (a.closest(".overlay")) continue;
      const x = a.getBoundingClientRect();
      if (!x.height || !x.width) continue;
      t = Math.min(t, x.top);
      l = Math.min(l, x.left);
      r = Math.max(r, x.right);
      b = Math.max(b, x.bottom);
    }
    if (t === Infinity) return undefined;
    const W = document.documentElement.clientWidth;
    const H = window.innerHeight;
    // a page taller than the screen (fill_height: false, its cards running past it): the box a page that
    // fits the screen has – from the layout's top (scrolled or not) down to its bottom dock
    const dash = this.shadowRoot?.querySelector<HTMLElement>(".dash");
    if (dash) {
      const cs = getComputedStyle(dash);
      const top = dash.getBoundingClientRect().top + (document.scrollingElement?.scrollTop ?? 0);
      t = Math.max(t, top + parseFloat(cs.paddingTop));
      const end = H - parseFloat(cs.marginBottom) - parseFloat(cs.paddingBottom);
      // (a page that fits: down to where its areas end – a little under the bottom dock, as the page's own glass)
      b = dash.classList.contains("fill") ? Math.min(b, end) : b <= H ? Math.max(b, end) : end;
    }
    const px = (n: number) => Math.max(0, Math.round(n));
    return { t: px(t), l: px(l), r: px(W - r), b: px(H - b) };
  }

  /** The glass filling the dashboard's (first) area – a panel around its cards: its corners and the room inside it. */
  private _areaShell(): { radius: string; pad: string; header?: string; headerEl?: HTMLElement } | undefined {
    const areas = [...(this.shadowRoot?.querySelectorAll<HTMLElement>("section.area") ?? [])].filter((x) => !x.closest(".overlay"));
    const a = areas[0];
    const card = a?.firstElementChild as HTMLElement | null;
    const ar = a?.getBoundingClientRect();
    if (!card || !ar?.width) return undefined;
    // the areas' span: a header is a bar across the dashboard, not a sidebar's first row (the classic demo's clock)
    const rs = areas.map((x) => x.getBoundingClientRect()).filter((r) => r.width);
    const across = ar.width >= (Math.max(...rs.map((r) => r.right)) - Math.min(...rs.map((r) => r.left))) * 0.6;
    for (const el of [card, ...(card.shadowRoot?.querySelectorAll<HTMLElement>("*") ?? [])].slice(0, 12)) {
      const r = el.getBoundingClientRect();
      if (r.width < ar.width - 2 || r.height < ar.height - 2) continue;
      const cs = getComputedStyle(el);
      const radius = parseFloat(cs.borderTopLeftRadius);
      // its padding (the pop-up has its own 1px rim, as the panel)
      const pad = parseFloat(cs.paddingTop);
      if (!(radius > 0 && pad > 0)) continue;
      // its first row, a bar across it (the header of a dashboard like the demo's): a pop-up's header as tall
      const first = (el.querySelector(".body") ?? el).firstElementChild as HTMLElement | null;
      const fr = first?.getBoundingClientRect();
      const fh = first?.offsetHeight ?? 0; // its layout height: not the moment of an entrance animation (a transform)
      const header = across && fr && fh >= 36 && fh <= 110 && fr.width >= (ar.width - 2 * pad) * 0.9 ? `${fh}px` : undefined;
      return { radius: `${radius}px`, pad: `${pad}px`, header, headerEl: header ? (first as HTMLElement) : undefined };
    }
    return undefined;
  }

  /** How far above the screen's bottom the dashboard's areas end (0: at the edge, or none). */
  private _areasRoom(): number {
    let bottom = 0;
    for (const a of this.shadowRoot?.querySelectorAll<HTMLElement>("section.area") ?? []) {
      if (a.closest(".overlay")) continue;
      const r = a.getBoundingClientRect();
      if (r.height) bottom = Math.max(bottom, r.bottom);
    }
    return bottom ? Math.max(0, Math.round(window.innerHeight - bottom)) : 0;
  }

  /** How high from the screen's bottom the floating bottom dock reaches, with a little air (0: none). */
  private _bottomDockRoom(ov: HTMLElement): number {
    if (this._dockTop) return this._dockTop + 8;
    const find = (n: Element | ShadowRoot, depth: number): Element | null => {
      const hit = n.querySelector("glass-dock:not([inline]):not([side]):not([top])");
      if (hit || !depth) return hit;
      for (const el of n.querySelectorAll("*")) {
        const r = el.shadowRoot && find(el.shadowRoot, depth - 1);
        if (r) return r;
      }
      return null;
    };
    const r = find(ov, 3)?.getBoundingClientRect();
    return r?.height ? Math.round(window.innerHeight - r.top) + 8 : 0;
  }

  /** A pop-up opened (its hash): Bubble builds it now – fit it too. */
  private _onPopHash = () => {
    for (const ms of [0, 150, 600]) setTimeout(() => this.isConnected && this._fitPopups(), ms);
  };

  /**
   * Variables of `overlay_theme` (and its light/dark mode) set on the overlay one
   * by one – a single style attribute would be cut short by the first value the
   * CSS parser rejects.
   */
  private _themeProps: string[] = [];
  private _applyOverlayTheme() {
    const el = this.shadowRoot?.querySelector<HTMLElement>(".overlay");
    if (!el) return;
    for (const k of this._themeProps) el.style.removeProperty(k);
    this._themeProps = [];
    const t = (this._eff ?? this._config)?.overlay_theme;
    if (!t) return;
    const dark = this.hasAttribute("dark");
    const theme = this._hass?.themes?.themes?.[t];
    if (!theme) return;
    const vars: Record<string, any> = { ...theme, ...(theme.modes?.[dark ? "dark" : "light"] ?? {}) };
    for (const [k, v] of Object.entries(vars)) {
      if (k === "modes" || k.startsWith("card-mod") || (typeof v !== "string" && typeof v !== "number")) continue;
      el.style.setProperty(`--${k}`, String(v));
      this._themeProps.push(`--${k}`);
    }
  }

  protected override updated(changed: Map<string, unknown>) {
    super.updated(changed);
    this._applyHouse(this._night(this._hass));
    this._applyOverlayTheme();
    this._fitPopups();
    const fold = JSON.stringify(this.foldSetting());
    if (fold !== this._foldSeen) {
      this._foldSeen = fold;
      window.dispatchEvent(new Event("glass-fold"));
    }
    // preview: the dock may have changed – the layout follows at once, not on the next tick
    if (this._preview) requestAnimationFrame(() => this._measureDock());
  }

  /** `styles:` of the current mode (responsive overrides included). */
  protected override styleConfig() {
    return this._eff ?? this._config;
  }

  /** Grid currently in use (for the editor). */
  get layoutAreas(): string[] {
    return areaOrder(this._grid.template);
  }

  /** Bubble-card horizontal button stacks float at the bottom; keep room for them. */
  private _dock(): number {
    const c = this._eff ?? this._config;
    const d = c.dock_space ?? "auto";
    if (typeof d === "number") return d;
    const hasDock =
      !!c.overlay_source ||
      (c.overlay ?? []).some((c) => c.type === "custom:bubble-card" && c.card_type === "horizontal-buttons-stack");
    return hasDock ? 78 : 0;
  }

  /** Distance of the floating dock's top edge from the bottom of the screen, if there is one. */
  private _dockTop?: number;
  /** The overlay's own glass-dock floating at that edge on this device (its `responsive` place: a side dock may sit at a phone's bottom). */
  private _dockAt(c: DashboardConfig, at: DockPlace): Record<string, any> | undefined {
    return (c.overlay ?? [])
      .map((x: any) => (x?.type === "custom:glass-dock" ? (configForMode(x, this._mode) as Record<string, any> | null) : null))
      .find((m) => !!m && !m.inline && m.side !== "inline" && (["left", "right", "top"].includes(m.side) ? m.side : "bottom") === at) ?? undefined;
  }

  /** The room a side dock of the overlay will take, before it is there to measure (14 px between it and the cards). */
  private _sideReserve(c: DashboardConfig, side: "left" | "right"): number {
    const dock = this._dockAt(c, side);
    return dock ? dockReserve(this, dock, "side", 14) : 0;
  }

  /** The room a floating glass-dock at the bottom will take before it is measured. */
  private _bottomReserve(c: DashboardConfig): number | undefined {
    if (typeof c.dock_space === "number") return undefined;
    const dock = this._dockAt(c, "bottom");
    return dock ? dockReserve(this, dock, "bottom", 0) : undefined;
  }

  /** Where the bottom dock's top will be, before it is drawn (undefined: none on this device). */
  bottomDockTop(): number | undefined {
    const c = this._eff ?? this._config;
    const dock = c && !this._preview ? this._dockAt(c, "bottom") : undefined;
    return dock ? window.innerHeight - dockReserve(this, dock, "bottom", 0) : undefined;
  }

  /**
   * A phone's page scrolls under its bottom dock: the room that lets its last card end above it.
   * A bottom padding made larger by hand for the dock counts towards it (16 px is the default).
   */
  private _phoneDockRoom(c: DashboardConfig): number {
    const room = this._preview ? undefined : this._bottomReserve(c);
    if (room === undefined) return this._dock();
    const pad = String(c.padding ?? "").trim().split(/\s+/);
    const bottom = pad[2] ?? pad[0];
    const own = /^[\d.]+px$/.test(bottom) ? parseFloat(bottom) : 16;
    return Math.max(this._dock(), room - Math.max(0, own - 16));
  }

  /** Room kept at the top for a floating dock there, as measured – before that (undefined) what it will take. */
  private _dockTopRoom?: number;
  private _unloan?: () => void;
  /** …as CSS (empty: none). The safe area is in what is measured, not in what is reckoned. */
  private _topReserve(c: DashboardConfig): string {
    if (this._dockTopRoom !== undefined) return this._dockTopRoom ? `${this._dockTopRoom}px` : "";
    const dock = this._dockAt(c, "top");
    return dock ? `calc(${dockReserve(this, dock, "top", 6)}px + ${this._preview ? "0px" : "env(safe-area-inset-top, 0px)"})` : "";
  }

  /** Tells the cards which docks are still to come (their names: where their own settings put them). */
  private _expect(c: DashboardConfig) {
    const names = (c.overlay ?? []).flatMap((x: any): DockPlace[] => {
      const m = x?.type === "custom:glass-dock" ? (configForMode(x, this._mode) as Record<string, any> | null) : null;
      if (!m || m.inline || m.side === "inline" || x.inline || x.side === "inline") return [];
      return [["left", "right", "top"].includes(x.side) ? x.side : "bottom"];
    });
    expectDocks(this, names);
  }

  /** Room kept at the screen's left / right edge for a dock there. */
  private _dockLeft = 0;
  private _dockRight = 0;
  /** What lies beside the dashboard on the screen (HA's sidebar): the floating docks keep within it. */
  private _view = { l: 0, r: 0 };
  private _viewT = -1;

  /** --glass-view-l / -r: the screen's room left and right of the dashboard (the docks are fixed to the screen). */
  private _measureView() {
    if (this._pushed) return;
    let l = 0;
    let r = 0;
    if (!this._preview) {
      const b = this.getBoundingClientRect();
      if (b.width) {
        l = Math.max(0, Math.round(b.left));
        r = Math.max(0, Math.round(document.documentElement.clientWidth - b.right));
      }
    }
    // what lies above it (HA's header): a dock at the top floats below that
    const t = this._preview ? 0 : Math.max(0, Math.round(this.getBoundingClientRect().top + window.scrollY));
    if (t !== this._viewT) {
      this._viewT = t;
      this.style.setProperty("--glass-view-t", `${t}px`);
      window.dispatchEvent(new Event("glass-view-top"));
    }
    if (l === this._view.l && r === this._view.r) return;
    this._view = { l, r };
    this.style.setProperty("--glass-view-l", `${l}px`);
    this.style.setProperty("--glass-view-r", `${r}px`);
    this._fitPopups();
  }

  /** How far the cards of a layout as tall as the screen run past its end (tablet / desktop; 0: they fit). */
  private _spill = 0;

  /**
   * More cards than fit the screen: they run past the layout, which ends at the dock, and the page
   * scrolls. Measured on the layout itself (offsets: no entrance animation, no preview zoom); the
   * room it adds is out of the layout's flow, so it changes nothing it measures.
   */
  private _measureSpill() {
    const c = this._eff ?? this._config;
    const dash = this.shadowRoot?.querySelector<HTMLElement>(".dash");
    let end = 0;
    if (dash && this._mode !== "mobile" && c?.fill_height !== false)
      for (const a of dash.querySelectorAll<HTMLElement>(":scope > section.area"))
        for (const card of a.children as HTMLCollectionOf<HTMLElement>) {
          // a panel keeps its own height and its cards run out of it – past its `contain: layout` the page
          // would not even scroll to them
          const inner = card.localName === "glass-panel" ? (card.shadowRoot?.querySelector<HTMLElement>(".panel")?.scrollHeight ?? 0) : 0;
          end = Math.max(end, (card.offsetParent === a ? a.offsetTop : 0) + card.offsetTop + Math.max(card.offsetHeight, inner));
        }
    const over = dash && end ? end - dash.offsetHeight : 0;
    // a pixel of rounding is not a card out of sight
    const spill = over > 1 ? over : 0;
    if (spill === this._spill) return;
    this._spill = spill;
    this.requestUpdate();
  }

  /** Tablet/desktop: end the layout at the dock's top edge, so it sits centred between screen top and dock. */
  private _measureDock() {
    if (this._pushed) return;
    this._measureSpill();
    const c = this._eff ?? this._config;
    let top: number | undefined;
    // preview: the dock drawn on the device's bottom edge, measured in the device's own px
    // the dock element itself: its capsule may still be sliding in (a transform) at the entrance
    const pvDock = this._preview && this.shadowRoot?.querySelector(".pv-bar glass-dock:not([inline]):not([side]):not([top])");
    if (pvDock && this._mode !== "mobile" && typeof c?.dock_space !== "number") {
      const frame = this.shadowRoot!.querySelector(".pv-frame")!.getBoundingClientRect();
      const r = pvDock.getBoundingClientRect();
      if (r.height) top = Math.round((frame.bottom - r.top) / (this._zoom || 1));
    } else if (c && !this._preview && this._mode !== "mobile" && typeof c.dock_space !== "number") {
      const find = (n: Element | ShadowRoot, depth: number): Element | null => {
        const hit = n.querySelector("glass-dock:not([inline]):not([side]):not([top])");
        if (hit || !depth) return hit;
        for (const el of n.querySelectorAll("*")) {
          const r = el.shadowRoot && find(el.shadowRoot, depth - 1);
          if (r) return r;
        }
        return null;
      };
      const ov = this.shadowRoot?.querySelector(".overlay");
      const bar = ov && find(ov, 3);
      const r = bar?.getBoundingClientRect();
      if (r?.height) top = Math.round(window.innerHeight - r.top);
    }
    // a dock at the screen's left / right edge: the layout starts beside it
    let left = 0;
    let right = 0;
    if (c && this._mode !== "mobile") {
      // the preview's device frame, else the dashboard's own box (HA's sidebar takes the screen's left)
      const frame = this._preview ? this.shadowRoot?.querySelector(".pv-frame")?.getBoundingClientRect() : this.getBoundingClientRect();
      const z = this._preview ? this._zoom || 1 : 1;
      const x0 = frame?.width ? frame.left : 0;
      const x1 = frame?.width ? frame.right : window.innerWidth;
      const docks = this._preview
        ? [...(this.shadowRoot?.querySelectorAll(".pv-side glass-dock[side]") ?? [])]
        : findSideDocks(this.shadowRoot?.querySelector(".overlay") ?? undefined);
      for (const d of docks) {
        const r = d.getBoundingClientRect();
        if (!r.height) continue;
        if (d.getAttribute("side") === "left") left = Math.max(left, Math.round((r.right - x0) / z) + 14);
        else right = Math.max(right, Math.round((x1 - r.left) / z) + 14);
      }
    }
    // a dock floating at the top: the cards start below it (they scroll under it)
    let topRoom: number | undefined;
    if (c && !this._preview) {
      const ov = this.shadowRoot?.querySelector(".overlay");
      const find = (n: Element | ShadowRoot, depth: number): Element | null => {
        const hit = n.querySelector("glass-dock[top]");
        if (hit || !depth) return hit;
        for (const el of n.querySelectorAll("*")) {
          const r = el.shadowRoot && find(el.shadowRoot, depth - 1);
          if (r) return r;
        }
        return null;
      };
      const d = ov && find(ov, 3);
      const nav = d?.shadowRoot?.querySelector(".dock");
      const r = nav?.getBoundingClientRect();
      // its resting place: the top it is fixed at plus its height (not where its entrance has it now)
      if (d && r?.height) topRoom = Math.round(parseFloat(getComputedStyle(d).top) - Math.max(0, this._viewT) + r.height + 6);
      else if (d) topRoom = undefined;
      // (still to be built: its room stays kept, the cards must not move up and then down again)
      else if (!this._dockAt(c, "top")) topRoom = 0;
    } else if (c && this._preview) {
      // the preview: the phone's top dock drawn in its own bar – the same room, in the device's px
      const d = this.shadowRoot?.querySelector(".pv-bar.pv-top glass-dock");
      const r = d?.shadowRoot?.querySelector(".dock")?.getBoundingClientRect();
      const bar = d?.parentElement;
      if (d && r?.height && bar) topRoom = Math.round((r.bottom - bar.getBoundingClientRect().top) / (this._zoom || 1) + 6);
      else if (!d) topRoom = 0;
    }
    if (topRoom !== undefined && topRoom !== this._dockTopRoom) {
      this._dockTopRoom = topRoom;
      this.requestUpdate();
    }
    if (top !== this._dockTop || left !== this._dockLeft || right !== this._dockRight) {
      this._dockTop = top;
      this._dockLeft = left;
      this._dockRight = right;
      this.requestUpdate();
    }
  }

  /**
   * Subtle tint of every glass surface by time of day, like macOS wallpapers:
   * warm at dawn, neutral during the day, faint amber at dusk, deep blue at night.
   */
  private _tint(hass: HomeAssistant | undefined, dark = false): string {
    if ((this._eff ?? this._config).time_tint === false || !hass) return "transparent";
    // on dark glass a tint shows far more than on light: a third as strong there (no brown panels at dusk)
    const a = (x: number) => +(dark ? x / 3 : x).toFixed(3);
    // editor preview forced to day / night: no sunset tones, the night tint by the switch
    if (this._preview && this.previewDark !== undefined) return this.previewDark ? `rgba(40, 60, 150, ${a(0.12)})` : "transparent";
    const sun = hass.states["sun.sun"];
    if (!sun) return "transparent";
    const el = Number(sun.attributes.elevation);
    const rising = !!sun.attributes.rising;
    if (Number.isNaN(el)) return "transparent";
    if (el < -6) return `rgba(40, 60, 150, ${a(0.12)})`;
    // warm amber, faint: a salmon tone turns white glass pink
    if (el < 8) return rising ? `rgba(255, 190, 120, ${a(0.05)})` : `rgba(255, 165, 70, ${a(0.06)})`;
    return "transparent";
  }

  private _toned = "";
  private _liquidSet: string[] = [];

  /**
   * The dashboard's glass tone (glass_tone: cool | warm) as the tint its panels and cards inherit –
   * under a tint set for the dashboard's glass, and under any card's own.
   */
  private _applyTone(dark: boolean) {
    const tone = GLASS_TONES[(this._eff ?? this._config).glass_tone ?? ""]?.[dark ? "night" : "day"];
    // pills on the glass (Apple Home's): the tone alone, a tint of the tiles is not theirs
    if (tone) this.style.setProperty("--glass-tone", `rgba(${tone[0]}, ${tone[1]})`);
    else this.style.removeProperty("--glass-tone");
    const c = (this._eff ?? this._config) as Record<string, any>;
    const levels = tone ? (["panel", "tile"] as const).filter((l) => !c[l === "panel" ? "glass_tint" : "tile_tint"]) : [];
    for (const l of this._toned.split(" ").filter((x) => x && !(levels as string[]).includes(x))) {
      // a tint set meanwhile stays
      if (c[l === "panel" ? "glass_tint" : "tile_tint"]) continue;
      this.style.removeProperty(`--glass-${l}-tint`);
      this.style.removeProperty(`--glass-${l}-tint-a`);
    }
    for (const l of levels) {
      this.style.setProperty(`--glass-${l}-tint`, tone![0]);
      this.style.setProperty(`--glass-${l}-tint-a`, String(tone![1]));
    }
    const now = levels.join(" ");
    const key = `${now}${tone ?? ""}`;
    if (key !== this._toneKey) {
      this._toneKey = key;
      requestAnimationFrame(() => scheduleAll());
    }
    this._toned = now;
  }
  private _toneKey = "";
  private _theme?: string;

  private _wallpaper?: string;
  private _wallpaperTries = 0;

  /** The wallpaper of the time of day on this device: a phone may have its own (`responsive: { mobile: { wallpaper } }`). */
  private _wallpaperNow(dark: boolean): string | undefined {
    const c = nightConfig<DashboardConfig>(this._rawConfig ?? ({} as DashboardConfig), dark);
    const house = this._houseNow();
    if (house) return housePhoto(house, dark, this._mode === "mobile");
    return (configForMode(c, this._mode) as DashboardConfig | null)?.wallpaper ?? c.wallpaper;
  }
  /** The phone's own wallpaper is the one shown: it keeps its top, whatever the screen's height. */
  private get _wallpaperTop(): boolean {
    return this._mode === "mobile" && (this._phoneWallpaper || !!this._houseNow()?.phoneDay);
  }
  private get _phoneWallpaper(): boolean {
    return !!(this._rawConfig?.responsive as { mobile?: DashboardConfig } | undefined)?.mobile?.wallpaper;
  }

  /** The house in the wallpaper's place (`house:`); on a phone its own wallpaper comes first. */
  private _houseNow() {
    if (this._mode === "mobile" && this._phoneWallpaper) return undefined;
    return houseOf(this._rawConfig?.house);
  }
  private _house?: HouseWeather;
  private _houseWeather = "clear";
  private _sky?: HouseSky;
  /** The weather over the house, on the page's background or in the editor's preview; a phone keeps the photo. */
  private _applyHouse(dark: boolean) {
    const cfg = this._rawConfig?.house;
    const house = this.isConnected && this._mode !== "mobile" && !(this._preview && (!this.previewBackground || this._hiddenPreview())) ? this._houseNow() : undefined;
    if (!house || !cfg || house.still) {
      this._setSky(undefined);
      if (this._demoPage) setDemoWeather(undefined);
      return this._house?.stop();
    }
    const host = this._preview ? this.renderRoot.querySelector(".pv-house") : wallpaperElement();
    // the page's background only once the photo is on it (_applyWallpaper tries until then)
    if (!host || (!this._preview && !this._wallpaper)) return;
    // ?weather=snow&garden=autumn in the page's address: a look at them on one device
    const q = this._preview ? undefined : new URLSearchParams(location.search);
    const asked = this._preview ? this.previewWeather : q!.get("weather");
    const w = asked && WEATHERS[asked] ? asked : weatherNow(cfg, this._hass);
    // a house just put on the page starts from the still it shows
    const still = !this._preview && !this._house ? keptStill(this._wallpaper) : undefined;
    if (w) this._houseWeather = w;
    else if (still) this._houseWeather = still.weather;
    this._house ??= new HouseWeather(this._preview, (url, old, on) => {
      if (this._preview) this.requestUpdate();
      else if (url) swapWallpaper(on, url);
      else if (this._wallpaper) swapWallpaper(on, wallpaperUrl(this._wallpaper)!, old);
    });
    if (still) this._house.adopt(still);
    const garden = gardenNow(house, { ...cfg, garden: q?.get("garden") ?? cfg.garden }, this._houseWeather, this._hass);
    const calm = this._rawConfig?.animations === false || matchMedia("(prefers-reduced-motion: reduce)").matches;
    this._setSky({ weather: this._houseWeather, garden, calm, cameras: sourceOf(cfg.pictures, "cameras") });
    // the made-up home stands under the same sky: its weather and forecast say what the house shows
    if (this._demoPage) setDemoWeather(this._houseWeather, dark, garden);
    this._house.set(host, {
      house,
      dark,
      weather: this._houseWeather,
      garden,
      calm,
    });
  }

  /** The page's own dashboard on the made-up home (not an editor's preview). */
  private get _demoPage(): boolean {
    return !!this._rawConfig?.demo && this.isConnected && !this._preview;
  }

  /** Another weather or garden: the demo's cameras show it too. */
  private _setSky(sky: HouseSky | undefined) {
    // the page's one: a dashboard opened after a house's must not keep that house's sky
    const page = !this._preview && this.isConnected;
    const same = (a?: HouseSky) => a?.weather === sky?.weather && a?.garden === sky?.garden && a?.calm === sky?.calm && a?.cameras === sky?.cameras;
    if (same(this._sky) && (!page || same(settings.sky))) return;
    this._sky = sky;
    if (page) settings.sky = sky;
    if ((this._hass as { demo?: unknown } | undefined)?.demo) rerenderAll(this.renderRoot);
  }

  /** The configured day / night wallpaper on HA's view background (it may not exist yet on first render). */
  private _applyWallpaper(dark: boolean) {
    // the page's wallpaper belongs to the real dashboard, not to an editor preview
    if (this._preview) return;
    // from the config as set: this one may still be the other time of day's
    const url = this._wallpaperNow(dark);
    if (url === this._wallpaper) return;
    const still = this._mode !== "mobile" && !this._house && this._houseNow() && !this._houseNow()!.still ? keptStill(url) : undefined;
    if (setWallpaper(still ? keptUrl(still) : url, this._wallpaperTop)) {
      this._wallpaper = url;
      try {
        url
          ? localStorage.setItem(WALLPAPER_KEY, JSON.stringify({ url, path: location.pathname }))
          : localStorage.removeItem(WALLPAPER_KEY);
      } catch {
        /* private mode: no head start next time */
      }
      this._wallpaperTries = 0;
      requestAnimationFrame(() => scheduleAll());
    } else if (this._wallpaperTries++ < 20) setTimeout(() => this._applyWallpaper(dark), 250);
  }

  protected override willUpdate(changed: Map<string, unknown>) {
    super.willUpdate(changed);
    if (!this._config) return;
    const dark = this._night(this._hass);
    settings.dark = dark;
    // the preview's day / night switch: cards with their own night look (room photos) re-render too
    if (this._preview && this.previewDark !== this._pvDarkShown) {
      this._pvDarkShown = this.previewDark;
      rerenderAll(this.renderRoot);
      // the WebGL glass samples the preview's wallpaper: repaint once it has swapped
      requestAnimationFrame(() => requestAnimationFrame(() => scheduleAll()));
    }
    this._applyWallpaper(dark);
    if (dark !== this.hasAttribute("dark")) {
      this.toggleAttribute("dark", dark);
      // the cards inside only re-check day / night on a hass update: hand it down again
      if (this._hass) this.forwardHass(this._hass);
      // the WebGL glass only re-renders on resize / scroll; repaint it for the new tint
      requestAnimationFrame(() => scheduleAll());
    }
    this.style.setProperty("--glass-tint", this._tint(this._hass, dark));
    this._applyTone(dark);
    const eff = this._eff ?? this._config;
    // the round buttons one size across the cards (core/styles --g-round)
    for (const [k, v] of [["--glass-round-button", eff.round_button_size], ["--glass-round-button-primary", eff.round_button_primary_size]] as const) {
      if (typeof v === "number" && v > 0) this.style.setProperty(k, `${v}px`);
      else this.style.removeProperty(k);
    }
    // liquid: { rim_intensity: 0.05 } → --glass-liquid-rim-intensity, inherited by every card
    const liquid = Object.entries(eff.liquid ?? {}).map(([k, v]) => [`--glass-liquid-${k.replace(/_/g, "-")}`, String(v)]);
    for (const k of this._liquidSet) if (!liquid.some(([x]) => x === k)) this.style.removeProperty(k);
    for (const [k, v] of liquid) this.style.setProperty(k, v);
    this._liquidSet = liquid.map(([k]) => k);
  }

  protected override nightNow(): boolean {
    return this._night(this._hass);
  }

  /** What the cards read from the dashboard: its glass, its theme – this device's (a phone may have its own). */
  private _applyGlobals(c: DashboardConfig) {
    const look = lookOf(c.look);
    settings.glass = c.glass ?? look?.glass ?? "auto";
    settings.tile_glass = c.tile_glass ?? look?.tile_glass;
    settings.control_glass = c.control_glass ?? look?.control_glass;
    settings.sidebar = look?.sidebar;
    settings.bar_glass = look?.bar_glass;
    [settings.accent, settings.accent_2, settings.accent_3] = themeOf(c);
    settings.accent_first = !!c.accent_first;
    // the cards' CSS reads it as --glass-accent (inherited through their shadow roots)
    for (const [name, v] of [["--glass-accent", settings.accent], ["--glass-accent-2", settings.accent_2], ["--glass-accent-3", settings.accent_3]] as const)
      if (v) this.style.setProperty(name, v);
      else this.style.removeProperty(name);
    // the cards kept through a change of settings: tints and glass worked out from the accent, anew
    // (against this dashboard's own last theme: the settings are shared with the studio's preview, which had it first)
    const theme = [settings.accent, settings.accent_2, settings.accent_3].join();
    if (this._theme !== undefined && this._theme !== theme) setTimeout(() => {
        if (!this.shadowRoot) return;
        requestAll(this.shadowRoot);
        // then the glass itself: its tints are set by the cards' update
        requestAnimationFrame(() => requestAnimationFrame(() => scheduleAll()));
      }, 80);
    this._theme = theme;
  }

  override setConfig(config: DashboardConfig) {
    // Global defaults first, so children created below already see them – by night with its `dark:`
    this._rawConfig = config;
    const c = nightConfig(config, this.nightNow());
    this._applyGlobals(configForMode(c, this._modeFor(this.offsetWidth || window.innerWidth, c)) as DashboardConfig);
    super.setConfig(config);
    this._syncDemo();
    // Editor typing sends a config per keystroke: rebuild once it settles.
    if (this._preview || (this.isConnected && this._inEditor())) {
      if (!this._preview) this._awaitStudio();
      this._preview = true;
      clearTimeout(this._pending);
      // a preview nobody sees (HA's dialog behind the large editor, the schematic) builds once shown
      if (this.isConnected && this._hiddenPreview()) {
        this._stale = true;
        return;
      }
      // unchanged cards are reused, a changed one only gets its new config: short enough to follow typing
      this._pending = window.setTimeout(() => this._build(this._modeFor(0)), this._areas.main || Object.keys(this._areas).length ? 40 : 0);
      return;
    }
    // motion: the first showing is the entrance – the cards built now rise in (core/motion)
    setMotion(config.motion !== false);
    // animations: false – nothing on the page moves: no entrance, no card's own animation, no sliding pop-up
    holdStill(config.animations === false);
    if (!this._introDone) {
      this._introDone = true;
      startIntro();
    }
    this._build(this._modeFor(this.offsetWidth || window.innerWidth));
    // tint / tuning may have changed: repaint the WebGL glass once styles are applied
    requestAnimationFrame(() => requestAnimationFrame(() => scheduleAll()));
  }

  private _introDone = false;

  /** Day / night for the cards inside (read by isDark); undefined until configured. */
  glassNight(): boolean | undefined {
    return this._config ? this._night(this._hass) : undefined;
  }

  /** The drawn house's weather and garden (read by houseSky); undefined = no house drawn. */
  glassSky(): HouseSky | undefined {
    return this._sky;
  }

  /** Editor preview's day / night switch (read by previewNight); undefined = not forced. */
  glassPreviewNight(): boolean | undefined {
    return this._preview ? this.previewDark : undefined;
  }

  /** Night by the dashboard's appearance: HA's dark mode (auto), fixed, or the sun. */
  private _night(hass?: HomeAssistant): boolean {
    if (this._preview && this.previewDark !== undefined) return this.previewDark;
    // the config as set: `dark:` never says when it is night
    // ?appearance=light|dark|sun|auto in the page's address over it (try a look on one device, e.g. by day at night)
    // – not in the editor's preview: that shows the setting being changed
    const q = this._preview ? null : new URLSearchParams(location.search).get("appearance");
    const a = q && ["auto", "light", "dark", "sun"].includes(q) ? q : ((this._rawConfig ?? this._config)?.appearance ?? "auto");
    return a === "dark" || (a === "auto" && !!hass?.themes?.darkMode) || (a === "sun" && hass?.states["sun.sun"]?.state === "below_horizon");
  }

  protected override forwardHass(hass: HomeAssistant) {
    // the cards inside see the dashboard's day / night already on this update
    if (this._config) settings.dark = this._night(hass);
    for (const list of Object.values(this._areas)) if (list) forward(list, hass);
    if (this._overlayJob && !this._overlayBusy) this._scheduleOverlay();
  }

  /** A sidebar has the dashboard moved aside: its place on the screen isn't measured meanwhile (the docks would
   *  move a second time). */
  private _pushed = false;
  private _pushEnd?: number;

  /** A sidebar with push: the whole dashboard, its docks too, shrinks into the room the sidebar leaves. As a picture:
   *  a narrower one would lay its cards out anew, and the card whose sidebar it is might be gone. */
  private _onPush = (e: Event) => {
    if (this._preview) return;
    const d = (e as CustomEvent<{ side: "left" | "right"; size: number }>).detail;
    const st = this.style;
    const was = [st.translate, st.scale];
    const docks = ([...(this._areas.overlay ?? [])] as HTMLElement[]).filter((x) => x.localName === "glass-dock");
    // where it is without a push
    st.transition = "none";
    st.translate = st.scale = "";
    const held = docks.map((x) => x.style.translate);
    for (const x of docks) x.style.translate = "";
    const r = this.getBoundingClientRect();
    const at = docks.map((x) => x.getBoundingClientRect());
    const back = docks.map(() => "");
    if (d.size) {
      // moved, it is what its docks are fixed to: on a page longer than the screen they would go to the page's end
      st.translate = "0 0";
      docks.forEach((x, i) => {
        const b = x.getBoundingClientRect();
        const [dx, dy] = [Math.round(at[i].left - b.left), Math.round(at[i].top - b.top)];
        if (dx || dy) back[i] = `${dx}px ${dy}px`;
      });
    }
    [st.translate, st.scale] = was;
    void this.offsetWidth;
    st.transition = "translate 0.34s cubic-bezier(0.2, 0.9, 0.3, 1), scale 0.34s cubic-bezier(0.2, 0.9, 0.3, 1)";
    st.transformOrigin = "0 0";
    // only as far as the sidebar would cover it (HA's own sidebar may already keep it off that edge)
    const from = d.side === "left" ? Math.max(r.left, d.size) : r.left;
    const to = d.side === "left" ? r.right : Math.min(r.right, window.innerWidth - d.size);
    clearTimeout(this._pushEnd);
    if (!d.size || !r.width || to - from >= r.width - 1) {
      st.translate = st.scale = "";
      // the docks are the screen's again once it is back
      docks.forEach((x, i) => (x.style.translate = held[i]));
      this._pushEnd = window.setTimeout(() => {
        this._pushed = false;
        for (const x of docks) x.style.translate = "";
      }, 350);
      return;
    }
    this._pushed = true;
    docks.forEach((x, i) => (x.style.translate = back[i]));
    // no smaller than half: on a narrow screen the rest slides out behind the edge
    const k = Math.max(0.5, (to - from) / r.width);
    const x = d.side === "left" ? from - r.left : to - k * r.width - r.left;
    // the middle of the screen stays where it is
    st.translate = `${Math.round(x)}px ${Math.round((1 - k) * (window.innerHeight / 2 - r.top))}px`;
    st.scale = k.toFixed(4);
  };

  /** a page on milky glass (a panel with scrim: frosted) shown: the wallpaper clouds over */
  private _unscrim?: () => void;
  private _onScrim = () => {
    this.renderRoot.querySelector(".page-scrim")?.classList.toggle("open", scrimIn(this));
  };

  override connectedCallback() {
    super.connectedCallback();
    // a pop-up's menu lent to a phone's top dock: the pop-up then starts below it
    this._unloan = onDockLoan(() => requestAnimationFrame(() => this.isConnected && this._fitPopups()));
    this._unscrim = onPageScrim(this._onScrim);
    window.addEventListener("glass-sheet-push", this._onPush);
    window.addEventListener("hashchange", this._onPopHash);
    window.addEventListener("location-changed", this._onPopHash);
    this._syncDemo();
    if (!this._preview && this._inEditor()) {
      this._preview = true;
      this._awaitStudio();
      if (this._config && !this._studioBy) this._build(preview.mode);
    }
    window.addEventListener("glass-preview-mode", this._onPreviewMode);
    if (this._overlayJob) {
      this._expect(this._eff ?? this._config);
      this._scheduleOverlay();
    }
    // Cards inside (e.g. Bubble Card standalone pop-ups) announce their own
    // visibility with `card-visibility-changed`; HA's <hui-card> wrapper around
    // this dashboard would take it as ours and hide the whole screen.
    this.addEventListener("card-visibility-changed", this._swallowVisibility);
    this.addEventListener("glass-fold-away", this._onFoldAway);
    this._ro = new ResizeObserver(([e]) => {
      if (!this._config) return;
      if (this._preview) {
        this._fitWidth = e.contentRect.width;
        if (this._stale && !this._hiddenPreview()) this._onPreviewMode();
        else this._fitZoom();
        return;
      }
      // HA's sidebar opened / closed: the docks move with the dashboard at once
      this._measureView();
      this._measureDock();
      const mode = this._modeFor(e.contentRect.width);
      if (mode !== this._mode) this._build(mode);
    });
    this._ro.observe(this);
    // Toolbars get hidden/shown after load (WallPanel, kiosk-mode); re-measuring
    // the space above once a second costs one getBoundingClientRect.
    const measure = () => {
      if (this._config?.offset || this._pushed) return;
      const top = Math.max(0, Math.round(this.getBoundingClientRect().top + window.scrollY));
      const v = `${top}px`;
      if (this.style.getPropertyValue("--auto-offset") !== v) this.style.setProperty("--auto-offset", v);
    };
    // HA's edit mode wraps the card in hui-card-options with an "Edit" bar at the
    // bottom of the screen – the dock would cover it, so it hides while editing
    const editing = () => {
      let n: Node | null = this.parentNode;
      let on = false;
      for (let i = 0; n && i < 12 && !on; i++) {
        on = (n as Element).localName === "hui-card-options";
        // cards taller than the window: the bar with "Edit" (the way to the studio) stays at its bottom edge
        const bar = on ? (n as Element).shadowRoot?.querySelector<HTMLElement>("ha-card") : undefined;
        if (bar && bar.style.position !== "sticky") Object.assign(bar.style, { position: "sticky", bottom: "0", zIndex: "5" });
        n = (n as Element).parentNode ?? ((n as unknown as ShadowRoot).host ?? null);
      }
      if (on !== this.hasAttribute("editing")) this.toggleAttribute("editing", on);
    };
    const tick = () => {
      // the weather, the month, the preview shown again: the house looks for itself
      if (this._rawConfig?.house) this._applyHouse(this._night(this._hass));
      if (!this._preview && this._config) syncFullscreen(this, (this._eff ?? this._config).fullscreen === true);
      measure();
      editing();
      this._measureView();
      this._measureDock();
    };
    tick();
    this._measure = window.setInterval(tick, 1000);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this._house?.stop();
    leaveFullscreen(this);
    expectDocks(this, []);
    // another page of Home Assistant: its animations are its own again
    if (this._config?.animations === false && !this._preview) holdStill(false);
    this._headerRo?.disconnect();
    this._headerSeen = undefined;
    this._unscrim?.();
    this._unloan?.();
    this._unloan = undefined;
    window.removeEventListener("glass-sheet-push", this._onPush);
    clearTimeout(this._pushEnd);
    this._pushed = false;
    window.removeEventListener("hashchange", this._onPopHash);
    window.removeEventListener("location-changed", this._onPopHash);
    this._demoUnsub?.();
    this._demoUnsub = undefined;
    window.removeEventListener("glass-preview-mode", this._onPreviewMode);
    this.removeEventListener("card-visibility-changed", this._swallowVisibility);
    this.removeEventListener("glass-fold-away", this._onFoldAway);
    this._foldArrange.stop();
    clearTimeout(this._pending);
    clearTimeout(this._overlayRetry);
    this._ro?.disconnect();
    clearInterval(this._measure);
  }

  override getCardSize() {
    return 12;
  }

  protected override render() {
    if (!this._config) return nothing;
    const c = this._eff ?? this._config;
    const mobile = this._mode === "mobile";
    // a dock at the bottom: its room from the start too (measured a moment later, see _sideReserve)
    const dockTop = this._dockTop ?? this._bottomReserve(c);
    const docked = !mobile && dockTop != null;
    // a dock at the side: its room from the start (the overlay is built a moment later – the
    // cards must not sit where it will slide in and then jump aside); measured once it is there
    const dockL = this._dockLeft || this._sideReserve(c, "left");
    const dockR = this._dockRight || this._sideReserve(c, "right");
    // a dock floating at the top (a phone's rooms): the cards begin below it
    const dockT = this._topReserve(c);
    // cards running past a layout as tall as the screen: the last one scrolls up above the dock
    const spills = !mobile && this._spill > 0;
    // looks without a sidebar material (liquid, frosted): the side column still gets
    // the sidebar's colours – white text, accent icons, monochrome weather
    const look = lookOf(c.look);
    const side = look.sidebar ? [] : (look.sidebar_areas?.[this._mode] ?? ["left"]);
    // light glass looks frosted: the frosted side colours (graphite by day)
    const frosted = ["frosted", "light"].includes(resolveGlass(c.glass ?? look.glass));
    const vars = [
      `--left:${c.left_width ?? "minmax(320px, 0.36fr)"}`,
      `--gap:${c.gap ?? 22}px`,
      `--pad:${c.padding ?? (mobile ? "12px 14px 16px" : docked ? "30px 24px 14px" : "14px 24px 24px")}`,
      `--offset:${c.offset ?? "var(--auto-offset, var(--header-height, 56px))"}`,
      `--dock:${docked ? dockTop : mobile ? this._phoneDockRoom(c) : this._dock()}px`,
      c.max_width ? `--max:${c.max_width}` : "",
      !mobile && dockL ? `--dock-left:${dockL}px` : "",
      !mobile && dockR ? `--dock-right:${dockR}px` : "",
      dockT ? `--dock-t:${dockT}` : "",
      spills ? `--spill:${this._spill}px` : "",
    ].join(";");
    const g = this._grid;
    const tracks = [
      `grid-template-columns:${g.columns}`,
      g.rows ? `grid-template-rows:${g.rows}` : "",
      `grid-template-areas:${g.template.map((r) => `"${r.join(" ")}"`).join(" ")}`,
    ]
      .filter(Boolean)
      .join(";");
    // preview: the device's screen; --glass-vw / --glass-vh stand in for vw / vh in card sizes
    const { w: pvW, h: pvH } = previewSize(this._mode);
    const pv = this._preview
      ? `;width:${pvW}px;height:${this._mode === "mobile" || c.fill_height === false ? "auto" : `calc(${pvH}px - var(--dock, 0px))`};--offset:0px;--glass-vw:${pvW / 100}px;--glass-vh:${pvH / 100}px`
      : "";
    const dash = html`<div class="dash ${mobile ? "mobile" : ""} ${dockT ? "dock-t" : ""} ${!mobile && dockL ? "dock-l" : ""} ${!mobile && dockR ? "dock-r" : ""} ${spills ? "spills" : ""} ${c.fill_height === false || this._preview ? "" : "fill"} ${this._preview && c.fill_height === false ? "grows" : ""}" style="${vars};${tracks}${pv}">
      ${areaOrder(g.template).map((a) =>
        this._areas[a]?.length
          ? html`<section class="area ${a === "header" ? "header" : ""} ${side.includes(a) ? `side ${frosted ? "frosted" : ""}` : ""}" style="grid-area:${a}">${this._areas[a]}</section>`
          : this._keepEmpty && a !== "."
            ? html`<section class="area empty-area" style="grid-area:${a}"><span>${a}</span></section>`
            : nothing,
      )}${this._grips()}
    </div>`;
    const overlay = html`<glass-overlay-view class="overlay">${this._areas.overlay ?? nothing}</glass-overlay-view>`;
    if (!this._preview) return html`<div class="page-scrim"></div>${dash}${overlay}`;
    // editor preview: the dashboard with its dock below, scaled to fit, on the wallpaper if asked
    let bg = "";
    if (this.previewBackground) {
      const url = this._house?.still ?? wallpaperUrl(this._wallpaperNow(this.hasAttribute("dark")));
      bg = `background:${url ? `url('${url}') center ${this._wallpaperTop ? "top" : "center"} / cover no-repeat` : "var(--lovelace-background, var(--primary-background-color))"}`;
    }
    // the device's screen: a phone's content scrolls under the dock at the bottom edge; a tablet's
    // layout ends at the dock's top edge, as on the screen (the space measured in _measureDock)
    // a tablet's screen scrolls too when its cards run past it (fill_height: false, tall cards); what the
    // studio draws over it (a sidebar, a pop-up) sits on the screen above the dock, not on the cards
    const phone = this._mode === "mobile";
    const dockPx = docked ? dockTop : this._dock();
    return html`<div
        class="pv-frame ${bg ? "bg" : ""} ${phone ? "phone" : ""}"
        style="zoom:${this._zoom};height:${pvH}px;${bg}"
      >
        ${bg && this._houseNow() ? html`<div class="pv-house"></div>` : nothing}<div class="pv-scroll" @scroll=${this._onPvScroll}>${dash}${phone ? html`<div class="pv-room"></div>` : nothing}</div>${phone
          ? nothing
          : html`<div class="pv-screen" style="height:calc(100% - ${dockPx}px)"></div>`}${this._pvSide.length && !phone
          ? html`<div class="pv-side">${this._pvSide}</div>`
          : nothing}${this._pvTop.length ? html`<div class="pv-bar pv-top">${this._pvTop}</div>` : nothing}${this._pvBar.length
          ? html`<div class="pv-bar">${this._pvBar}</div>`
          : nothing}
      </div>
      ${overlay}`;
  }

  static override styles = [
    GlassElement.styles,
    selectable,
    gridGrips,
    css`
      :host {
        display: block;
        /* the room-card tile as it looks on the wallpaper – also inside the dark
           sidebar, which re-tints the --glass-home-* tokens for its own content */
        ${dayVars}
      }
      /* Dark appearance: same tokens, darker glass (core/styles nightVars). Inherited by every card inside. */
      :host([dark]) {
        ${nightVars}
      }
      /* behind the cards, over the wallpaper: a pop-up's frosted scrim (core/sheet) */
      .page-scrim {
        position: fixed;
        inset: 0;
        pointer-events: none;
        background: linear-gradient(180deg, rgba(244, 245, 247, 0.34), rgba(244, 245, 247, 0.44));
        -webkit-backdrop-filter: blur(32px) saturate(110%);
        backdrop-filter: blur(32px) saturate(110%);
        opacity: 0;
        visibility: hidden;
        transition:
          opacity 0.45s cubic-bezier(0.3, 0, 0.2, 1),
          visibility 0s 0.45s;
      }
      :host([dark]) .page-scrim {
        background: linear-gradient(180deg, rgba(22, 24, 30, 0.4), rgba(22, 24, 30, 0.5));
      }
      .page-scrim.open {
        opacity: 1;
        visibility: visible;
        transition: opacity 0.45s cubic-bezier(0.3, 0, 0.2, 1);
      }
      .dash {
        box-sizing: border-box;
        /* the large editor draws pop-up previews over it */
        position: relative;
        display: grid;
        gap: var(--gap);
        padding: var(--pad);
        max-width: var(--max, none);
        margin: 0 auto;
      }
      .dash {
        margin-bottom: calc(var(--dock, 0px) + env(safe-area-inset-bottom, 0px));
      }
      /* a dock at the screen's side: the layout starts beside it (the dock's width and its margin) */
      .dash.dock-l {
        padding-left: var(--dock-left);
      }
      /* a dock floating at the top: the cards start below it */
      .dash.dock-t {
        padding-top: var(--dock-t);
      }
      .dash.dock-r {
        padding-right: var(--dock-right);
      }
      /* the preview's side docks: on the device's edge, centred on it */
      .pv-side {
        position: absolute;
        inset: 0;
        pointer-events: none;
      }
      .pv-side > * {
        position: absolute !important;
        pointer-events: auto;
      }
      .dash.fill {
        height: calc(100dvh - var(--offset) - var(--dock, 0px));
      }
      /* its cards run past the screen: the page scrolls on until the last one is above the dock */
      .dash.spills::after {
        content: "";
        position: absolute;
        top: calc(100% + var(--spill));
        left: 0;
        width: 1px;
        height: calc(var(--dock, 0px) + 16px);
        pointer-events: none;
      }
      /* a glass pop-up over the dashboard's box (fit: dashboard): nothing of the page below it */
      .dash:has(~ .overlay > glass-sheet[fit]) {
        clip-path: inset(var(--glass-cut-t, 0px) var(--glass-cut-r, 0px) var(--glass-cut-b, 0px) var(--glass-cut-l, 0px) round var(--glass-cut-radius, 30px));
      }
      .dash.mobile {
        align-content: start;
        height: auto;
        min-height: calc(100dvh - var(--offset) - var(--dock, 0px));
      }
      .area {
        min-width: 0;
        min-height: 0;
        display: flex;
        flex-direction: column;
        gap: var(--gap);
      }
      .area > * {
        flex: 1 1 auto;
      }
      .area.empty-area {
        min-height: 120px;
        display: grid;
        place-items: center;
        border: 2px dashed rgba(127, 127, 127, 0.5);
        border-radius: 20px;
        color: rgba(127, 127, 127, 0.95);
        font-size: 14px;
      }
      .area.side {
        ${sideDayVars}
        ${sideMonoVars}
      }
      /* graphite by day only: at night the side column's white comes back (the night set doesn't
         name the clock's or the temperature's colour, so the day's would stay) */
      :host(:not([dark])) .area.side.frosted {
        ${sideFrostedVars}
      }
      :host([dark]) .area.side {
        ${sideVars}
        ${sideMonoVars}
      }
      .header {
        justify-content: center;
      }
      .overlay {
        display: contents;
      }
      .pv-frame {
        width: fit-content;
        margin: 0 auto;
      }
      /* the space kept for the floating dock: the preview draws it at the screen's bottom edge */
      .pv-frame {
        position: relative;
      }
      .pv-frame .dash {
        margin-bottom: 0;
      }
      .pv-frame:not(.phone) .pv-bar {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        padding: 0 0 var(--glass-dock-bottom, 6px);
      }
      .pv-frame.phone {
        overflow: hidden;
        border-radius: 18px;
        outline: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      }
      /* the phone's screen scrolls; the dock stays on its bottom edge */
      .pv-scroll {
        height: 100%;
        overflow-x: hidden;
        overflow-y: auto;
        scrollbar-width: none;
      }
      .pv-scroll::-webkit-scrollbar {
        display: none;
      }
      .pv-frame:not(.phone) .pv-scroll {
        overflow-x: hidden;
      }
      /* the tablet's screen above the dock: the studio's sidebar and pop-ups, still while the cards scroll */
      .pv-screen {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        pointer-events: none;
      }
      .pv-screen > :not(glass-sheet) {
        pointer-events: auto;
      }
      /* room below the last cards for the dock, as on the phone */
      .pv-room {
        height: 84px;
      }
      .pv-frame.phone .dash {
        min-height: 0;
      }
      .pv-frame.phone .pv-bar {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        padding-bottom: var(--glass-dock-bottom, 6px);
        isolation: isolate;
      }
      /* a pop-up shown over it: the bottom dock stays above it, as on the phone */
      .pv-frame.phone:has(> .glass-studio-pop) > .pv-bar:not(.pv-top) {
        z-index: 51;
      }
      /* a dock at the top of the screen (a phone's rooms): on its top edge, the cards scroll under it */
      .pv-frame .pv-bar.pv-top {
        top: 0;
        bottom: auto;
        padding: var(--glass-dock-top, 8px) 0 0;
        z-index: 2;
      }
      .pv-frame .pv-bar.pv-top::before {
        display: none;
      }
      /* as the dock's fade on the phone: what scrolls below it blurs out */
      .pv-frame.phone .pv-bar::before {
        content: "";
        position: absolute;
        inset: -28px 0 0;
        z-index: -1;
        -webkit-backdrop-filter: blur(14px);
        backdrop-filter: blur(14px);
        -webkit-mask-image: linear-gradient(to bottom, transparent, #000 55%);
        mask-image: linear-gradient(to bottom, transparent, #000 55%);
        pointer-events: none;
      }
      .pv-frame.bg {
        border-radius: 18px;
        overflow: hidden;
      }
      .pv-house {
        position: absolute;
        inset: 0;
        overflow: hidden;
        pointer-events: none;
      }
      /* Studio: a pop-up over the whole screen (fit: screen) – the docks under it */
      :host([pv-cover]) .pv-bar,
      :host([pv-cover]) .pv-side {
        visibility: hidden;
      }
      /* the dock in the editor preview: below the preview, where it sits on the screen */
      .pv-bar {
        display: flex;
        justify-content: center;
        padding: 4px 0 8px;
        /* as wide as the device: a scrolling dock must not widen the frame */
        width: 0;
        min-width: 100%;
      }
      .pv-bar > * {
        max-width: 100%;
        min-width: 0;
      }
      .pv-bar > * {
        position: static !important;
        left: auto !important;
        transform: none !important;
        pointer-events: auto;
      }
      /* a dock across the screen (stretch – a phone's rooms): as on the phone, the screen's width less its
         inset a side, not the width of its buttons */
      .pv-bar > glass-dock:not([stretch]):not([scroll]):not([fade]) {
        max-width: calc(100% - 32px);
      }
      .pv-bar > glass-dock[stretch] {
        flex: 1 1 auto;
        margin: 0 var(--glass-dock-inset, 16px);
      }
      :host([editing]) .overlay {
        /* the overlay view sets display inline */
        display: none !important;
      }
      /* room for HA's edit bar (about 65 px) instead of the dock */
      :host([editing]) .dash {
        margin-bottom: 0;
      }
      :host([editing]) .dash.fill {
        height: calc(100dvh - var(--offset) - 72px);
      }
    `,
  ];
}

registerCard("glass-dashboard", GlassDashboard, {
  name: "Glass – dashboard",
  description: "Full-screen layout of named areas (presets or a custom grid). Use it in a Panel view.",
});

/** requestUpdate() on every Lit element below, through shadow roots. */
function rerenderAll(root: ParentNode) {
  for (const el of root.querySelectorAll("*")) {
    (el as Partial<LitElement>).requestUpdate?.();
    if (el.shadowRoot) rerenderAll(el.shadowRoot);
  }
}
