import { scrollingStrip } from "../core/dock-strip";
import { LitElement, css, html, nothing } from "lit";
import { keyed } from "lit/directives/keyed.js";
import { mdiArrowDown, mdiArrowUp, mdiCardOutline, mdiChevronDown, mdiChevronRight, mdiDeleteOutline, mdiDockRight } from "@mdi/js";
import type { HomeAssistant } from "../core/types";
import { buildChildren, cardSource, configForMode, forward, type ChildEl } from "../core/container";
import { DEFAULT_WALLPAPER, PRESETS, areaOrder, bubblePopupIn, foldsAway, forgetSources, overlayOf, setEditedDashboard, overlayCards, parseAreas, popupOf, trackList, type OverlaySource, type Preset } from "../core/layout";
import { popupBody, popupMenu } from "../cards/popup";
import { WEATHERS, houseOf, type HouseConfig } from "../core/house";
import { language, phoneScope, preview, previewSize, setPreviewMode, THEME_COLORS } from "../core/settings";
import { phoneView, withPhone } from "../core/phone";
import { phoneRow, phoneRowStyles, phoneSame } from "./phone-row";
import { guideLink, guideStyles } from "./guides";
import { LiquidController } from "../core/liquid";
import { assetUrl } from "../core/liquid-gl";
import { askName } from "./rename-dashboard";
import { addStarterDashboard, STARTER_TITLE, STARTER_URL } from "./starter";
import { addDemoDashboard, backup, offerRooms, roomsLater, showInSidebar, checkDemos, demoOf, demoTitle, DEMOS, deleteDemo, deletePopups, isDemoPopups, movePopupsInside, popupHomes, popupsOf, type PopupHomes, type DemoKind, dropBackup, dropOldBackups, findGlass, keepDemoAsOwn, demoWritten, renameDashboard, lastBackup, listDashboards, loadConfig, putAt, replaceDemo, saveConfig, untouchedSince, writeLatestDemo, type DashInfo, type DemoState } from "./store";
import { merge, same as equal } from "./merge";
import { AREA_TITLES, DEVICE_MODES, MODE_NAMES, NEW_CARDS, SUPPORT_BUTTON, SUPPORT_URL, bubbleNotice, missingFor,
  foreignNotice, describeCard, bareCard, withStudioName, clipTitle, cardTypeName, focusSections, dockPlace, getClip, lookSchemaFor, makeEditor, pasteCardLook, move, orderOn, setClip, shownOn, stubFor, withOrder, withShown, withVisibility, type CardPlace } from "./editor";
import { copyLook, getLookClip, lookButtons, lookClipStyles, pasteLook, setLookClip, type LookItem } from "./look-clip";
import { PANEL_LISTS, PROGRAMS_LIST, dashboardSpec, offeredTabs } from "./specs";
import { tSchema } from "./i18n";
import { machineOf, sidebarOf, type MachineConfig } from "../core/machines";
import { SIDEBAR_TEMPLATES, deviceEntities, fillSidebar, refillSidebar } from "../core/sidebar-template";
import "../cards/device-panel";
import { SIDEBAR_PARTS, sidebarLayout, sidebarWindow, tintRgb, withLayout } from "../core/card-sidebar";
import type { SheetOptions } from "../core/sheet";
import "../core/sheet";
import { editorLang, editorLangPref, setEditorLang, t } from "./i18n";
import { LANGS, langReady, syncLang } from "../i18n";
import { demoHass, onDemoChange } from "../demo/hass";
import { getSelected, onAnySelected, setSelected } from "../core/select";
import { goPage, onPages, pageScope } from "../core/pages";
import { evalCondition } from "../core/conditions";
import { buttonFits, buttonName, dockShown, editButtons, getButtonClip, setButtonClip, type ButtonOp } from "./dock-buttons";
import { lendDock, pickNext, returnDock, type DockLoan } from "../core/dock-lend";
import { kindName, periodGroup, readPeriod, writePeriod, type PeriodKind } from "../core/period";
import { getOptions, onAnyOptions, onOptions, onSelected } from "../core/select";
import { setStill, stillTree, unblurTree } from "../core/motion";
import { onDockTabs } from "../core/dock-tabs";
import { cardOrigin, pagePlaces, type PagePlace } from "../core/page-popups";

/**
 * Dashboard Studio: the dashboard editor on the whole screen, laid out like Home
 * Assistant's automation editor – the structure on the left (areas → panels →
 * cards, drag to move anything anywhere), a live preview in the middle (click a
 * card to pick it) and the picked item's settings on the right.
 *
 * It edits a copy of the dashboard card's config and hands every change back to
 * the card editor it was opened from; saving stays HA's own Save button.
 */

type Cfg = Record<string, any>;
/** Keys from the dashboard config down to a node: ["main", 0, "cards", 2]. */
type Path = (string | number)[];

/** A dashboard to write: what it was when loaded, what it should be, where the edited card sits in it. */
type Target = { base: string; next: Cfg; card?: Path; save?: (cfg: Cfg) => Promise<unknown> };
/** What was written: merged – with changes made elsewhere in it, the edited card now at `path`. */
type Written = { cfg: Cfg; path?: Path; merged: boolean };
/** Marks the edited card while two versions are merged. */
const HERE = "__glass_here";
type DashEl = HTMLElement & { setConfig(c: Cfg): void; hass?: HomeAssistant; preview?: boolean };
type EditorEl = HTMLElement & { setConfig(c: Cfg): void; hass?: HomeAssistant; lovelace?: unknown };

const BASE_AREAS = ["header", "top", "left", "main", "right"];

const get = (o: any, p: Path) => p.reduce((x, k) => (x == null ? undefined : x[k]), o);

/** A card shown for what is picked in a group (`visibility: condition: select` – a room of a dock): its group and id. */
function roomOf(c: Cfg | undefined): { group: string; id: string } | undefined {
  const v = c?.visibility;
  const conds = Array.isArray(v) ? v : v ? [v] : [];
  const s = conds.find((x: any) => x?.condition === "select" && x.group && x.id !== undefined);
  return s ? { group: String(s.group), id: String(Array.isArray(s.id) ? s.id[0] : s.id) } : undefined;
}
/** The tabs among `list` (glass-tabs with tabs of its own): what a card beside them can be shown for. */
const tabsAmong = (list: unknown): Cfg | undefined =>
  Array.isArray(list) ? (list as Cfg[]).find((c) => c?.type === "custom:glass-tabs" && Array.isArray(c.tabs) && c.tabs.length > 1) : undefined;
const tabsGroup = (tabs: Cfg) => String(tabs.group ?? "main");
/** `card` shown for one tab of `tabs` (undefined: for all of them); its other conditions stay. */
function withTab(card: Cfg, tabs: Cfg, id: string | undefined): Cfg {
  const group = tabsGroup(tabs);
  const rest = [card.visibility ?? []].flat().filter((v: any) => !(v?.condition === "select" && String(v.group) === group));
  return withVisibility(card, id === undefined ? rest : [{ condition: "select", group, id }, ...rest]) as Cfg;
}
const same = (a: Path, b: Path) => a.length === b.length && a.every((k, i) => k === b[i]);
const within = (p: Path, root: Path) => p.length >= root.length && root.every((k, i) => p[i] === k);
/** a card's sidebar rows, in the order its sidebar shows them */
const SB_LISTS = ["programs", "switches", "buttons", "pills", "selects", "numbers", "charts", "meters", "cards", "sidebar_cards", "footer"];
/** the sidebar window's options as the sheet takes them, all cleared (what the config no longer sets goes back to the default) */
const SHEET_RESET = {
  left: undefined, glass: undefined, tint: undefined, header: undefined, closeButton: undefined, headerSticky: undefined, width: undefined, height: undefined,
  position: undefined, inset: undefined, radius: undefined, phoneMode: undefined, scrim: undefined, closeOutside: undefined, push: undefined, autoClose: undefined,
};
/** the sidebar's lists of whole cards (a glass card's own sidebar: "cards"; an appliance's, a tile's: "sidebar_cards") */
const SB_CARDS = ["cards", "sidebar_cards"];
/** the dashboard's sidebar (core/sheet), shown inline over the preview */
type StudioSheet = HTMLElement & { opts: SheetOptions; close(): void; requestUpdate(): void };
/** the sidebar's lists whose rows sit side by side (and wrap) */
const SB_ACROSS = ["pills", "buttons", "counters"];
/** the lists one group (panel) of the sidebar shows together: named by its first */
const SB_GROUP: Record<string, string[]> = { selects: ["selects", "numbers"] };
/** the part of a sidebar a list's rows are drawn in (core/card-sidebar SIDEBAR_PARTS) */
const partOfList = (l: string) => (l === "numbers" ? "selects" : SB_CARDS.includes(l) ? "cards" : l === "programs" ? "top" : l);
const sbGroupLists = (list: string, c: Cfg) => (SB_GROUP[list] ?? [list]).filter((l) => l === list || (c[l] ?? []).length);
const KIND_NAMES: Record<string, string> = { coffee: "Coffee machine", dishwasher: "Dishwasher", washer: "Washer", dryer: "Dryer", vacuum: "Vacuum", mower: "Mower", computer: "Computer", purifier: "Air purifier", speaker: "Speaker" };

/** A dock in the preview; `_loan`: lent to the open pop-up, its buttons are not its own then. */
type DockEl = HTMLElement & { _loan?: unknown; _hash?: string; requestUpdate?: () => void };

/** The page of a glass pop-up with pages shown in the preview (its dock, lent, switches it). */
let popPage = 0;

/** A glass pop-up with pages: the one shown (the first when it has fewer). */
const pageOf = (c: Cfg) => Math.min(popPage, Math.max(0, (c.pages?.length ?? 1) - 1));
const hasPages = (c: Cfg) => c?.type === "custom:glass-popup" && Array.isArray(c.pages) && c.pages.length > 0;

/** A card's children – where they are in it (`at`) and the list: `cards: [...]` (panels, stacks, grids);
 *  a glass pop-up with pages: the shown page's cards. */
function kids(c: Cfg): { at: Path; list: Cfg[] } | undefined {
  if (hasPages(c)) {
    const i = pageOf(c);
    return { at: ["pages", i, "cards"], list: c.pages[i]?.cards ?? [] };
  }
  if (Array.isArray(c?.cards)) return { at: ["cards"], list: c.cards };
  return undefined;
}

/** Devices the preview can show, in CSS px (landscape for tablets / computers). */
const DEVICES: { name: string; w: number; h: number }[] = [
  { name: "Phone – small (iPhone SE)", w: 375, h: 667 },
  { name: "Phone (Galaxy S24)", w: 360, h: 780 },
  { name: "Phone (iPhone 16)", w: 393, h: 852 },
  { name: "Phone (Pixel 8)", w: 412, h: 915 },
  { name: "Phone – large (iPhone 16 Pro Max)", w: 440, h: 956 },
  { name: "Galaxy Tab A8", w: 1280, h: 800 },
  { name: "Nest Hub Max", w: 1280, h: 800 },
  { name: "iPad mini", w: 1133, h: 744 },
  { name: "iPad", w: 1180, h: 820 },
  { name: "iPad Pro 13\"", w: 1376, h: 1032 },
  { name: "Laptop", w: 1440, h: 900 },
  { name: "Computer (Full HD)", w: 1920, h: 1080 },
];
/** A path to a card (not to an area or the dashboard). */
const isCard = (p: Path) => typeof p[p.length - 1] === "number";

/** A card in the Studio's lists: its name there if it has one, else its own, else its kind – and what is under it. */
function rowText(c: Cfg, d = describeCard(c)): [string, string] {
  return c.name && !c.studio_name ? [String(c.name), popupOf(c) ? d.title : cardTypeName(c)] : [d.title, d.sub];
}

const SIZE_KEY = "glass-studio-size";
/** HA user data: the studio's welcome was read */
const WELCOME_KEY = "glass-studio-welcome";
/** live weather over a house's photo: `at` = it was offered (once per person), `tried` = they have had it on (nothing points to it any more) */
const HOUSE_KEY = "glass-studio-house-weather";
/** the website's pages on the studio: guides, training, videos */
const STUDIO_DOCS = "https://glass.argalas.org/docs/studio";
/** The YouTube playlist of Glass Cards videos – the install, Dashboard Studio, the cards. */
const VIDEOS = "https://www.youtube.com/playlist?list=PLIpSbG71Ky3o";
/** Widths of the structure / settings panels, as the user dragged them. */
const PANES_KEY = "glass-studio-panes";
/** The preview's scale as picked (none = fit the width). */
const ZOOM_KEY = "glass-studio-zoom";
/** Whether the card's Placement box is open, remembered per browser. */
const PLACE_KEY = "glass-studio-placement";
/** Standalone: the dashboard edited last. */
const LAST_KEY = "glass-studio-dashboard";
/** The preview's weather button: the picture of the weather picked. */
const WEATHER_ICONS: Record<string, string> = {
  clear: "mdi:weather-sunny",
  partly: "mdi:weather-partly-cloudy",
  cloudy: "mdi:weather-cloudy",
  rain: "mdi:weather-rainy",
  pouring: "mdi:weather-pouring",
  storm: "mdi:weather-lightning-rainy",
  snow: "mdi:weather-snowy",
  sleet: "mdi:weather-snowy-rainy",
  fog: "mdi:weather-fog",
};
const ZOOMS = [0.25, 0.33, 0.5, 0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 2];
const PANE_DEFAULT = { tree: 280, insp: 420, yaml: 640 };
const PANE_MIN = { tree: 180, insp: 280, yaml: 360 };

/** The size of the screen the dashboard is shown on here: this window, less HA's top bar. */
const WINDOW = "This window";
function windowSize(): { w: number; h: number } {
  const bar = parseFloat(getComputedStyle(document.querySelector("home-assistant") ?? document.documentElement).getPropertyValue("--header-height")) || 56;
  return { w: window.innerWidth, h: window.innerHeight - bar };
}

/**
 * The size last picked per mode, remembered per browser. "This window" follows the window; a
 * tablet / computer never picked is this window, so the preview shows what saving will show.
 */
function savedSizes(): Partial<Record<"mobile" | "tablet", { w: number; h: number; name?: string }>> {
  let saved: Partial<Record<"mobile" | "tablet", { w: number; h: number; name?: string }>> = {};
  try {
    saved = JSON.parse(localStorage.getItem(SIZE_KEY) ?? "{}");
  } catch {
    /* private mode */
  }
  const win = windowSize();
  for (const m of ["mobile", "tablet"] as const) if (saved[m]?.name === WINDOW) saved[m] = { ...win, name: WINDOW };
  if (!saved.tablet && win.w >= 700) saved.tablet = { ...win, name: WINDOW };
  return saved;
}

/** The tree's small icons, three or four a row and mostly hidden: plain pictures. A hundred rows of <ha-icon> take long
 *  to come up – and card-mod, where it is installed, reads the styles of every one of them, several times over. */
const GLYPHS: Record<string, string> = {
  "mdi:arrow-up": mdiArrowUp,
  "mdi:arrow-down": mdiArrowDown,
  "mdi:delete-outline": mdiDeleteOutline,
  "mdi:chevron-down": mdiChevronDown,
  "mdi:chevron-right": mdiChevronRight,
  "mdi:card-outline": mdiCardOutline,
  "mdi:dock-right": mdiDockRight,
};
const glyph = (icon: string) =>
  GLYPHS[icon] ? html`<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true"><path d=${GLYPHS[icon]}></path></svg>` : html`<ha-icon .icon=${icon}></ha-icon>`;

export class GlassStudio extends LitElement {
  static override properties = {
    studioTheme: { type: String, reflect: true, attribute: "studio-theme" },
    _config: { state: true },
    _sel: { state: true },
    _hover: { state: true },
    _drop: { state: true },
    _picker: { state: true },
    _pdrag: { state: true },
    _target: { state: true },
    _fast: { state: true },
    _anim: { state: true },
    _lock: { state: true },
    _sbTab: { state: true },
    _pvZoom: { state: true },
    _pvBg: { state: true },
    _pvDark: { state: true },
    _pvWeather: { state: true },
    _tdrag: { state: true },
    _plus: { state: true },
    _yaml: { state: true },
    _confirmCancel: { state: true },
    _q: { state: true },
    _impDash: { state: true },
    _impCards: { state: true },
    _impSel: { state: true },
    _marks: { state: true },
    _marking: { state: true },
    _rename: { state: true },
    _toast: { state: true },
    _markBoxes: { state: true },
    _wire: { state: true },
    _srcPops: { state: true },
    _host: { state: true },
    _dashList: { state: true },
    _notice: { state: true },
    _conflict: { state: true },
    _pageAsk: { state: true },
    _busy: { state: true },
    _demoOffer: { state: true },
    _roomsOffer: { state: true },
    _popHomes: { state: true },
    _welcome: { state: true },
    _houseOffer: { state: true },
    _houseTold: { state: true },
    _resizing: { state: true },
    _popOpen: { state: true },
    _popX: { state: true },
    _newPop: { state: true },
    _gallery: { state: true },
    _galleryNight: { state: true },
    _wdrag: { state: true },
    _guiAvail: { state: true },
    _del: { state: true },
    _addAt: { state: true },
    _hideTree: { state: true },
    _collapsed: { state: true },
    _selBox: { state: true },
    _cover: { state: true },
    _menu: { state: true },
    _opening: { state: true },
    _hideInspector: { state: true },
    _wide: { state: true },
    _yamlErr: { state: true },
  };
  /** Widths of the side panels in px (dragged on their edges); `yaml` is the wide YAML editor's. */
  private _panes: { tree: number; insp: number; yaml: number };
  /** The wide YAML editor in place of the settings: what it shows (undefined = off). */
  declare _wide?: "card" | "panel" | "dashboard";
  /** Its text doesn't parse: not applied. */
  declare _yamlErr?: boolean;
  /** What the YAML editor was last filled with or applied (JSON): a different config there is a change from elsewhere. */
  private _yamlShown?: string;
  private _yamlRev = 0;
  private _yamlTimer?: number;
  /** The scale the preview is drawn at now (1 = the device's real size). */
  declare _pvZoom: number;
  /** The scale picked for the preview; undefined = fit the width. */
  private _zoomPick?: number;
  /** Performance: the preview without blur (glass is the slowest part to draw). */
  declare _fast: boolean;
  /** Animations in the preview (off: everything holds still, as with reduced motion). */
  declare _anim: boolean;
  /** The preview's cards locked (default): no hover, wheel or keys reach them – only the docks' buttons and view switches react. */
  declare _lock: boolean;
  /** the sidebar's settings: the tab open (what is in it, layout, appearance), as a card's editor */
  declare _sbTab: number;
  private _stillTimer?: number;
  /** The wallpaper behind the preview. */
  declare _pvBg: boolean;
  /** Preview by day / by night; undefined = as the appearance setting says. */
  declare _pvDark?: boolean;
  /** the house's weather in the preview (core/house WEATHERS); undefined = as the entity says */
  declare _pvWeather?: string;
  declare _hideTree: boolean;
  /** Tree branches rolled up (areas, panels, overlay groups), remembered per browser. */
  declare _collapsed: Set<string>;
  declare _hideInspector: boolean;
  declare _config: Cfg;
  declare _sel: Path;
  declare _hover?: { x: number; y: number; w: number; h: number };
  declare _drop?: { list: Path; i: number; into?: boolean };
  declare _picker?: Path;
  private _hass?: HomeAssistant;
  lovelace?: unknown;
  private _shown?: Cfg;
  private _shownKey?: string;
  /** every change goes back to the card editor */
  onChange?: (c: Cfg) => void;
  onClose?: () => void;
  /** HA's card dialog the studio was opened from: Save / Cancel act on it */
  haDialog?: HTMLElement & Record<string, any>;
  /** Opened on its own (not from HA's card dialog): picks a dashboard and saves straight to HA. */
  standalone = false;
  /** The note at the bottom (opened from a card editor); "" hides it – the web demo saves nothing. */
  footer?: string;
  /** Standalone: the dashboard being edited and where its glass-dashboard card sits. */
  declare _host?: {
    url: string | null;
    mode: "storage" | "yaml";
    /** the dashboard's config as loaded / last saved, and its JSON */
    full: Cfg;
    base: string;
    path: Path;
    /** the card's JSON as loaded – changed when the edited config differs */
    card: string;
    /** no glass-dashboard yet: saving adds a view "Glass" with one */
    newView: boolean;
    hits: { path: Path; label: string }[];
    which: number;
  };
  declare _dashList?: DashInfo[];
  /** demos in HA older than the cards' and changed by the user: the newest offered beside them */
  declare _demoOffer?: DemoState[];
  /** the rooms layout of the demo, offered once to an administrator who hasn't added it */
  declare _roomsOffer?: boolean;
  /** the first time someone opens the studio: what it is, and where to learn it */
  declare _welcome?: boolean;
  declare _houseOffer?: boolean;
  /** HOUSE_KEY of this person; undefined = not read (yet) */
  declare _houseTold?: { at?: string; tried?: boolean };
  /** the dashboards that hold only pop-ups; undefined = not looked for (yet) */
  declare _popHomes?: PopupHomes;
  private _demoChecked = false;
  /** A message over the preview: saved, a conflict, an error. */
  declare _notice?: { text: string; kind: "ok" | "warn" | "error" };
  /** Someone else changed the same place: asked whose version stays. */
  declare _conflict?: { text: string; again: () => void };
  /** A card added to a paged panel landed on the next page: fit it on the page it was added to, or leave it. */
  declare _pageAsk?: { list: Path; card: Cfg; page: number; rows?: string; text: string };
  declare _busy: boolean;
  /**
   * Pop-up dashboards opened for editing live in the config under `__sources` (by url_path),
   * so the tree, the inspector, drag and undo work on them as on the rest. This is their
   * stored config as loaded: what changed is saved there, and only if nobody saved meanwhile.
   */
  private _srcBase: Record<string, string> = {};

  private _past: Cfg[] = [];
  private _future: Cfg[] = [];
  private _dash?: DashEl;
  private _dashEditor?: EditorEl;

  constructor() {
    super();
    this._config = {};
    this._sel = [];
    try {
      this._collapsed = new Set(JSON.parse(localStorage.getItem("glass-studio-collapsed") ?? "[]"));
    } catch {
      this._collapsed = new Set();
    }
    this._fast = localStorage.getItem("glass-studio-fast") !== "0";
    this._anim = localStorage.getItem("glass-studio-anim") !== "0";
    this._lock = localStorage.getItem("glass-studio-lock") !== "0";
    // light / dark of the studio itself (not of the dashboard previewed): as Home Assistant, or set here
    this.studioTheme = localStorage.getItem("glass-studio-theme") ?? "";
    this._pvBg = localStorage.getItem("glass-studio-bg") !== "0";
    this._hideTree = false;
    this._hideInspector = false;
    try {
      this._panes = { ...PANE_DEFAULT, ...JSON.parse(localStorage.getItem(PANES_KEY) ?? "{}") };
    } catch {
      this._panes = { ...PANE_DEFAULT };
    }
    this._pvZoom = 1;
    try {
      const z = Number(localStorage.getItem(ZOOM_KEY));
      this._zoomPick = ZOOMS.includes(z) ? z : undefined;
    } catch {
      /* private mode */
    }
    this._yaml = false;
    this._guiAvail = true;
    this._marks = [];
    this._marking = false;
    this._rename = false;
    this._confirmCancel = false;
    try {
      this._wire = localStorage.getItem("glass-studio-wire") === "1";
    } catch {
      this._wire = false;
    }
  }

  /** the dashboard's appearance (day / night) as last seen: a change of it shows at once, see willUpdate */
  private _appearance?: string;

  protected override willUpdate(changed: Map<string, unknown>) {
    // light / dark mode picked: the preview held at day or night lets go, or the choice would show nothing
    const look = this._config?.appearance ?? "auto";
    if (this._config && look !== this._appearance) {
      if (this._appearance !== undefined) this._pvDark = undefined;
      this._appearance = look;
    }
    // another card: its editor starts in visual mode again
    if (changed.has("_sel")) {
      this._yaml = false;
      this._guiAvail = true;
      if (this._renameOf !== this._sel) this._rename = false;
    }
    // something else picked, or the cards changed under them: the ticked ones are over
    if (this._marks?.length && (this._sel !== this._markSel || this._config !== this._markCfg)) {
      const one = this._marking && isCard(this._sel);
      this._marks = one ? [this._sel] : [];
      this._markSel = this._sel;
      this._markCfg = this._config;
    }
  }

  set config(c: Cfg) {
    this._config = c;
  }

  /** New states go straight to the preview and the open editor (no re-render of the studio). */
  set hass(h: HomeAssistant | undefined) {
    const first = !this._hass;
    syncLang(h);
    this._hass = h;
    // the dashboard swaps in the demo home itself (its `demo` option)
    if (this._dash) this._dash.hass = h;
    this._pushCardHass();
    if (first) this.requestUpdate();
  }
  get hass() {
    return this._hass;
  }

  /* ── demo mode: the cards outside the dashboard element get its demo home too ── */

  private _demoOf?: { real: HomeAssistant; rev: number; hass: HomeAssistant };
  private _demoRev = 0;
  private _demoUnsub?: () => void;
  private _demoWas = false;

  /**
   * What the cards and their editors get: HA's hass, or – when the edited dashboard has `demo` –
   * the demo home built on it, as glass-dashboard gives its own cards. The pop-up preview and the
   * card editors are drawn here, not by the dashboard, so they need it from here.
   * Everything else (loading and saving dashboards) keeps HA's own hass.
   */
  private get _cardHass(): HomeAssistant | undefined {
    const h = this._hass;
    if (!h || !this._main()?.demo) return h;
    if (this._demoOf?.real !== h || this._demoOf.rev !== this._demoRev) this._demoOf = { real: h, rev: this._demoRev, hass: demoHass(h) };
    return this._demoOf.hass;
  }

  /** New states for the pop-up preview and every open card editor. */
  private _pushCardHass() {
    const h = this._cardHass;
    if (h && this._popEls.length) forward(this._popEls, h);
    if (this._dashEditor) this._dashEditor.hass = h;
    if (this._own) this._own.el.hass = h;
    this.renderRoot?.querySelectorAll?.("hui-card-element-editor").forEach((e) => ((e as any).hass = h));
  }

  /** Demo on: follow the demo home's changes (covers moving, a scene…); off or closed: stop. */
  private _syncDemo() {
    const on = !!this._main()?.demo && this.isConnected;
    if (on && !this._demoUnsub)
      this._demoUnsub = onDemoChange(() => {
        this._demoRev++;
        this._pushCardHass();
      });
    if (!on && this._demoUnsub) {
      this._demoUnsub();
      this._demoUnsub = undefined;
    }
    // switched on or off: the pop-up preview and the editors move to the other home now
    if (on !== this._demoWas) {
      this._demoWas = on;
      this._demoOf = undefined;
      this._pushCardHass();
    }
  }

  /* ── state ─────────────────────────────────────────────────────────────── */

  private _set(next: Cfg, keepHistory = true) {
    if (keepHistory) {
      this._past = [...this._past.slice(-49), this._config];
      this._future = [];
    }
    this._config = next;
    // HA's dialog behind this window re-renders its own (hidden) preview on every
    // change: hand it the result once the edits pause
    clearTimeout(this._emitTimer);
    this._emitTimer = window.setTimeout(() => this.flush(), 600);
  }

  private _emitTimer?: number;
  /** Hands the pending change to the card editor now (e.g. on close). */
  flush() {
    clearTimeout(this._emitTimer);
    this._emitTimer = undefined;
    if (this._sent !== this._main()) {
      this._sent = this._main();
      this.onChange?.(this._main());
    }
  }
  private _sent?: Cfg;

  private _undo() {
    const prev = this._past.pop();
    if (!prev) return;
    this._future.push(this._config);
    this._set(prev, false);
    this.requestUpdate();
  }

  private _redo() {
    const next = this._future.pop();
    if (!next) return;
    this._past.push(this._config);
    this._set(next, false);
    this.requestUpdate();
  }

  /** Copy of the config with the node at `path` replaced (undefined removes a list item / key). */
  /**
   * A copy of the config to change: the dashboard's own part in full; of the pop-up
   * dashboards (large) only the parts at `touch` – the rest stays shared with the history.
   */
  private _draft(...touch: Path[]): Cfg {
    const { __sources, ...main } = this._config;
    const root = structuredClone(main) as Cfg;
    if (!__sources) return root;
    root.__sources = __sources;
    for (const p of touch) {
      if (p[0] !== "__sources") continue;
      let o: any = root;
      for (let i = 0; i < p.length; i++) {
        const v = o?.[p[i]];
        if (!v || typeof v !== "object") break;
        o[p[i]] = i === p.length - 1 ? structuredClone(v) : Array.isArray(v) ? [...v] : { ...v };
        o = o[p[i]];
      }
    }
    return root;
  }

  /** The dashboard card's own config (what HA, the preview and the settings get). */
  private _mainOf?: { from: Cfg; main: Cfg };
  private _main(): Cfg {
    if (this._mainOf?.from !== this._config) {
      const { __sources: _, ...main } = this._config;
      this._mainOf = { from: this._config, main: this._config.__sources ? main : this._config };
    }
    return this._mainOf.main;
  }

  /** Can the card at `path` have settings of its own on a phone: built by a glass container, not in a sidebar. */
  private _phoneOk(path: Path): boolean {
    if (!isCard(path) || path[0] === "responsive" || this._sbCardOf(path) || this._placeOf(path)) return false;
    const holder = path[path.length - 2] === "cards" ? (get(this._config, path.slice(0, -2)) as Cfg | undefined) : undefined;
    return !holder?.type || String(holder.type).startsWith("custom:glass-");
  }
  /** Is a change of the card at `path` for the phone alone now. */
  private _phoneAt(path: Path): boolean {
    return phoneScope() && this._phoneOk(path);
  }
  /** The card at `path` as its settings show it: on a phone with the phone's own. */
  private _viewOf(path: Path, card: Cfg): Cfg {
    return this._phoneAt(path) ? phoneView(bareCard(card)) : bareCard(card);
  }
  /** Writes the card at `path`, changed on what `_viewOf` gave: for the phone alone, or for every screen. */
  private _writeCard(path: Path, next: Cfg) {
    const card = get(this._config, path) as Cfg;
    this._set(this._with(path, withStudioName(this._phoneAt(path) ? withPhone(bareCard(card), next) : next, card?.studio_name)));
  }
  /** The dashboard card's own settings, likewise. */
  private _dashView(): Cfg {
    return phoneScope() ? phoneView(this._main(), true) : this._main();
  }

  private _with(path: Path, value: Cfg | undefined): Cfg {
    const root = this._draft(path.slice(0, -1));
    const parent = get(root, path.slice(0, -1));
    const k = path[path.length - 1];
    if (Array.isArray(parent) && typeof k === "number") {
      if (value === undefined) parent.splice(k, 1);
      else parent[k] = value;
    } else if (parent) {
      if (value === undefined) delete parent[k];
      else parent[k] = value;
    }
    return root;
  }

  /** The areas shown for the device being previewed: its own (responsive) list if it has one. */
  private _areas(): { name: string; path: Path; own: boolean }[] {
    const c = this._config;
    const mode = preview.mode;
    const over = c.responsive?.[mode] ?? {};
    // the areas a custom grid names, even before they hold cards
    const gridNames = areaOrder(parseAreas((over.grid ?? c.grid)?.areas)).filter((n) => n !== "." && !BASE_AREAS.includes(n) && !(n in (c.areas ?? {})));
    const names = [...BASE_AREAS, ...Object.keys(c.areas ?? {}).map((k) => `areas.${k}`), ...gridNames.map((n) => `areas.${n}`), "overlay"];
    const out: { name: string; path: Path; own: boolean }[] = [];
    for (const n of names) {
      const base: Path = n.startsWith("areas.") ? ["areas", n.slice(6)] : [n];
      const ownList = n.startsWith("areas.") ? over.areas?.[n.slice(6)] : over[n];
      if (ownList === null) continue; // switched off on this device
      if (Array.isArray(ownList)) out.push({ name: n, path: ["responsive", mode, ...base], own: true });
      // the overlay and a custom grid's areas are listed even when empty: new cards go there
      else if (Array.isArray(get(c, base)) || n === "overlay" || (n.startsWith("areas.") && gridNames.includes(n.slice(6))) || (BASE_AREAS.includes(n) && areaOrder(parseAreas((over.grid ?? c.grid)?.areas)).includes(n)))
        out.push({ name: n, path: base, own: false });
    }
    return out;
  }

  /** Every node of the shown tree by object and by content, built once per config. */
  private _index?: { cfg: Cfg; mode: string; byObj: Map<Cfg, Path>; byJson: Map<string, Path[]> };
  private _json = new WeakMap<Cfg, string>();
  private _jsonOf(c: Cfg) {
    let j = this._json.get(c);
    if (j === undefined) this._json.set(c, (j = JSON.stringify(c)));
    return j;
  }

  /** Where a config object sits: the same object, else an equal one – the one `el` shows, if given. */
  private _find(target: Cfg, el?: Element): Path | undefined {
    // (a pop-up that is a page: drawn in the dashboard, its card here among the pop-ups)
    target = cardOrigin(target);
    let ix = this._index;
    if (!ix || ix.cfg !== this._config || ix.mode !== preview.mode) {
      ix = { cfg: this._config, mode: preview.mode, byObj: new Map(), byJson: new Map() };
      const visit = (c: Cfg, p: Path) => {
        ix!.byObj.set(c, p);
        const j = this._jsonOf(c);
        ix!.byJson.set(j, [...(ix!.byJson.get(j) ?? []), p]);
        const k = kids(c);
        if (k) walk(k.list, [...p, ...k.at]);
      };
      const walk = (list: Cfg[], path: Path) => list.forEach((c, i) => visit(c, [...path, i]));
      for (const a of this._areas()) walk((get(this._config, a.path) ?? []) as Cfg[], a.path);
      // pop-ups of the pop-up dashboards opened for editing (only them: the rest is large)
      for (const l of this._srcLists())
        l.list.forEach((c, i) => {
          if (popupOf(c)) visit(c, [...l.path, i]);
        });
      this._index = ix;
    }
    const hit = ix.byObj.get(target);
    if (hit) return hit;
    const all = ix.byJson.get(this._jsonOf(target)) ?? [];
    if (all.length < 2 || !el) return all[0];
    // the same content in several places (two empty panels, say): the one in the area the
    // element sits in, and among twins there the n-th on screen is the n-th in the config
    const section = this._sectionOf(el);
    const name = (section?.getAttribute("style") ?? "").match(/grid-area:\s*([\w-]+)/)?.[1];
    const area = this._areas().find((x) => x.name === name || x.name === `areas.${name}`);
    const here = area ? all.filter((p) => same(p.slice(0, area.path.length), area.path)) : all;
    if (here.length < 2 || !section) return here[0] ?? all[0];
    const json = this._jsonOf(target);
    const twins: Element[] = [];
    const walk = (n: Element | ShadowRoot, depth: number) => {
      for (const x of n.querySelectorAll("*")) {
        if (cardSource.has(x) && this._jsonOf(cardSource.get(x) as Cfg) === json) twins.push(x);
        if (x.shadowRoot && depth < 8) walk(x.shadowRoot, depth + 1);
      }
    };
    walk(section, 0);
    return here[twins.indexOf(el)] ?? here[0];
  }

  /** The dashboard area (its `section.area`) an element of the preview sits in. */
  private _sectionOf(el: Element): Element | undefined {
    let n: Node | null = el;
    while (n && n !== this._dash) {
      if (n instanceof Element && n.localName === "section" && n.classList.contains("area")) return n;
      n = (n as Element).parentNode instanceof ShadowRoot ? ((n as Element).parentNode as ShadowRoot).host : (n as Element).parentNode;
    }
    return undefined;
  }

  /* ── moving ────────────────────────────────────────────────────────────── */

  /**
   * A drop from the preview: next to `anchor`, or around it in a new row / column
   * (both cards wrapped in a panel of their own), keeping per-device order right.
   */
  private _dropAt(from: Path, tg: NonNullable<GlassStudio["_target"]>) {
    const all = this._dragSet(from);
    if (all.length > 1) return this._dropAll(all, tg);
    this._dropOne(from, tg);
  }

  /** What a drag of the card at `from` moves: every picked card when it is one of them. */
  private _dragSet(from: Path): Path[] {
    return this._marks?.length > 1 && this._marks.some((p) => same(p, from)) ? this._markPaths() : [from];
  }

  /** Is `path` (in) a card being dragged? */
  private _inDrag(from: Path, path: Path): boolean {
    return this._dragSet(from).some((p) => within(path, p));
  }

  /** "3 cards · After Kitchen": how many cards a drag of several moves. */
  private _dragCount(from: Path | undefined): string {
    const n = from ? this._dragSet(from).length : 1;
    return n > 1 ? `${t("{n} cards", { n })} · ` : "";
  }

  /**
   * Several cards dropped together, in the dashboard's order, as one step for Undo: the first goes where
   * a single one would, the others right after it.
   */
  private _dropAll(all: Path[], tg: NonNullable<GlassStudio["_target"]>) {
    const [lead, ...rest] = all;
    if (all.some((p) => within(tg.list, p) || (tg.group && within(tg.group.anchor, p))) || !Array.isArray(get(this._config, tg.list))) return;
    const before = this._config;
    const past = this._past;
    if (tg.anchor && all.every((p) => same(p.slice(0, -1), tg.list) && this._phoneOrder(p))) {
      const cards = all.map((p) => get(before, p) as Cfg);
      if (cards.some((c) => this._jsonOf(c) === this._jsonOf(tg.anchor!))) return;
      let anchor = tg.anchor;
      all.forEach((p, k) => {
        this._sel = p;
        this._reorder(tg.list, anchor, k ? true : tg.after!, true);
        anchor = get(this._config, p) as Cfg;
      });
      if (this._config !== before) this._past = [...past.slice(-49), before];
      this._setMarks(all);
      return;
    }
    // the places once the others are taken out
    const less = (list: Path, i: number) => rest.filter((p) => same(p.slice(0, -1), list) && (p[p.length - 1] as number) < i).length;
    const now = (p: Path) => p.map((k, d) => (typeof k === "number" ? k - less(p.slice(0, d), k) : k));
    const nodes = rest.map((p) => structuredClone(get(before, p)) as Cfg);
    const root = this._draft(...rest.map((p) => p.slice(0, -1)));
    for (const p of [...rest].reverse()) (get(root, p.slice(0, -1)) as Cfg[]).splice(p[p.length - 1] as number, 1);
    this._set(root, false);
    this._sel = now(lead);
    this._dropOne(this._sel, {
      ...tg,
      list: now(tg.list),
      i: tg.i - less(tg.list, tg.i),
      ...(tg.group ? { group: { ...tg.group, anchor: now(tg.group.anchor) } } : {}),
    });
    this._insertRest(nodes);
    const at = this._sel;
    const list = at.slice(0, -1);
    const first = at[at.length - 1] as number;
    const marks = all.map((_, k) => [...list, first + k] as Path);
    // a list with an order of its own on this device: the others follow the first there too
    if (tg.anchor)
      for (let k = 1; k < marks.length; k++) {
        this._sel = marks[k];
        this._reorder(list, get(this._config, marks[k - 1]) as Cfg, true);
      }
    const moved = JSON.stringify(this._config) !== JSON.stringify(before);
    this._past = moved ? [...past.slice(-49), before] : past;
    if (moved) this._future = [];
    else this._set(before, false);
    this._setMarks(marks);
  }

  private _dropOne(from: Path, tg: NonNullable<GlassStudio["_target"]>) {
    if (tg.group) return this._group(from, tg.group.anchor, tg.group.layout, tg.group.after);
    // on a phone alone: its order there, the list stays as the other screens have it
    if (tg.anchor && same(from.slice(0, -1), tg.list) && this._phoneOrder(from)) {
      this._sel = from;
      this._reorder(tg.list, tg.anchor, tg.after!, true);
      return;
    }
    this._move(from, tg.list, tg.i);
    if (tg.anchor) this._reorder(tg.list, tg.anchor, tg.after!);
  }

  /** Wraps the card at `anchor` and the dragged one into a new row / column panel. */
  private _group(from: Path, anchor: Path, layout: "row" | "column", after: boolean) {
    if (within(anchor, from) || same(anchor, from)) return;
    const root = this._draft(from.slice(0, -1), anchor.slice(0, -1));
    const dragged = get(root, from) as Cfg;
    const target = get(root, anchor) as Cfg;
    // the two cards share the target's place; the group takes over its placement
    const { view_layout, ...rest } = target;
    const group: Cfg = {
      type: "custom:glass-panel",
      layout,
      gap: 14,
      padding: 0,
      transparent: true,
      ...(view_layout ? { view_layout } : {}),
      cards: after ? [rest, dragged] : [dragged, rest],
    };
    const list = get(root, anchor.slice(0, -1)) as Cfg[];
    list[anchor[anchor.length - 1] as number] = group;
    const src = get(root, from.slice(0, -1)) as Cfg[];
    src.splice(src.indexOf(dragged), 1);
    this._set(root);
    const at = this._findIn(root, group);
    this._sel = at ? [...at, "cards", after ? 1 : 0] : [];
  }

  /**
   * A new card beside `anchor`, across its container's axis. The only card of a panel:
   * the panel turns that way; otherwise the anchor and the new card become a group.
   */
  private _groupAdd(g: { anchor: Path; layout: "row" | "column"; after: boolean }, card: Cfg) {
    const root = this._draft(g.anchor.slice(0, -2));
    const list = get(root, g.anchor.slice(0, -1)) as Cfg[];
    const holder = get(root, g.anchor.slice(0, -2)) as Cfg | Cfg[];
    const i = g.anchor[g.anchor.length - 1] as number;
    // a grid keeps its layout (it wraps by itself): the new card just joins it
    if (!Array.isArray(holder) && holder?.type === "custom:glass-panel" && this._parentLayout(g.anchor) === "grid") {
      list.splice(g.after ? i + 1 : i, 0, card);
      this._set(root);
      this._sel = [...g.anchor.slice(0, -1), g.after ? i + 1 : i];
      return;
    }
    if (!Array.isArray(holder) && holder?.type === "custom:glass-panel" && list.length === 1) {
      holder.layout = g.layout;
      list.splice(g.after ? 1 : 0, 0, card);
      this._set(root);
      this._sel = [...g.anchor.slice(0, -1), g.after ? 1 : 0];
      return;
    }
    const target = list[i];
    const { view_layout, ...rest } = target;
    const group: Cfg = {
      type: "custom:glass-panel",
      layout: g.layout,
      gap: 14,
      padding: 0,
      transparent: true,
      ...(view_layout ? { view_layout } : {}),
      cards: g.after ? [rest, card] : [card, rest],
    };
    list[i] = group;
    this._set(root);
    this._sel = [...g.anchor, "cards", g.after ? 1 : 0];
  }

  private _findIn(root: Cfg, node: Cfg): Path | undefined {
    const walk = (o: any, p: Path): Path | undefined => {
      if (o === node) return p;
      if (o && typeof o === "object")
        for (const [k, v] of Object.entries(o)) {
          const hit = walk(v, [...p, Array.isArray(o) ? Number(k) : k]);
          if (hit) return hit;
        }
      return undefined;
    };
    return walk(root, []);
  }

  /**
   * The list's cards have their own order on this device: the preview shows that
   * order, not the list's – so the moved card is put next to the anchor there too
   * (every card of the list gets its place on this device).
   */
  private _reorder(list: Path, anchor: Cfg, after: boolean, own = false) {
    const mode = preview.mode;
    const cards = get(this._config, list) as Cfg[] | undefined;
    const moved = this._sel.length ? (get(this._config, this._sel) as Cfg) : undefined;
    if (!cards || !moved || (!own && !cards.some((c) => orderOn(c, mode) !== ""))) return;
    const visual = this._inOrder(cards).filter((c) => c !== moved);
    const a = visual.findIndex((c) => this._jsonOf(c) === this._jsonOf(anchor));
    if (a < 0) return;
    visual.splice(after ? a + 1 : a, 0, moved);
    const root = this._draft(list);
    const arr = get(root, list) as Cfg[];
    cards.forEach((c, i) => (arr[i] = withOrder(arr[i], mode, String(visual.indexOf(c) + 1))));
    this._set(root, own);
  }

  /** The cards of a list as the previewed device orders them. */
  private _inOrder(cards: Cfg[], mode: string = preview.mode): Cfg[] {
    const pos = (c: Cfg, i: number) => (Number(orderOn(c, mode as any)) || 0) * 1000 + i;
    return cards.map((c, i) => ({ c, k: pos(c, i) })).sort((a, b) => a.k - b.k).map((x) => x.c);
  }

  /** The indexes of a list in the order the previewed device shows them. */
  private _seenIdx(list: Path): number[] {
    const cards = (get(this._config, list) as Cfg[] | undefined) ?? [];
    return this._inOrder(cards).map((c) => cards.indexOf(c));
  }
  /** Where a new card goes in the list to show right before its card `k` on the previewed device: after the one shown before it. */
  private _before(list: Path, k: number): number {
    const seen = this._seenIdx(list);
    const at = seen.indexOf(k);
    return at < 0 ? k : at ? seen[at - 1] + 1 : 0;
  }

  /** Is the card moved among its siblings for the phone alone (a panel with pages has one order for all). */
  private _phoneOrder(path: Path): boolean {
    if (!this._phoneAt(path)) return false;
    const holder = path[path.length - 2] === "cards" ? (get(this._config, path.slice(0, -2)) as Cfg | undefined) : undefined;
    return !holder || !(configForMode(holder as any, "mobile") as Cfg | null)?.pages;
  }

  /** A card new in a list whose cards have an order of their own on a device: it follows the one before it there too. */
  private _settleIn(list: Cfg[], at: number) {
    for (const m of DEVICE_MODES) {
      const has = (c: Cfg) => c?.responsive?.[m]?.view_layout?.order !== undefined;
      if (has(list[at])) list[at] = withOrder(list[at], m, "");
      const card = list[at];
      const others = list.filter((_, i) => i !== at);
      if (!others.some(has)) continue;
      const visual = this._inOrder(others, m);
      visual.splice(at ? visual.indexOf(list[at - 1]) + 1 : 0, 0, card);
      list.splice(0, list.length, ...list.map((c) => withOrder(c, m, String(visual.indexOf(c) + 1))));
    }
  }

  /** Moves the node at `from` into list `to` before index `i`. */
  private _move(from: Path, to: Path, i: number) {
    if (within(to, from)) return; // into itself
    const root = this._draft(from.slice(0, -1), to);
    const src = get(root, from.slice(0, -1)) as Cfg[];
    const dst = get(root, to) as Cfg[] | undefined;
    const fi = from[from.length - 1] as number;
    if (!Array.isArray(src) || !Array.isArray(dst)) return;
    if (src === dst) {
      if (i === fi || i === fi + 1) return;
      const next = move(src, fi, i > fi ? i - 1 : i);
      src.splice(0, src.length, ...next);
      this._set(root);
      this._sel = [...to, i > fi ? i - 1 : i];
      return;
    }
    const [node] = src.splice(fi, 1);
    // `to` may run through the list the node left, past its index
    const shifted = same(to.slice(0, from.length - 1), from.slice(0, -1)) && typeof to[from.length - 1] === "number" && (to[from.length - 1] as number) > fi;
    dst.splice(i, 0, node);
    this._settleIn(dst, i);
    this._set(root);
    const toPath = shifted ? [...to.slice(0, from.length - 1), (to[from.length - 1] as number) - 1, ...to.slice(from.length)] : to;
    this._sel = [...toPath, i];
  }

  private _insert(list: Path, card: Cfg, i?: number) {
    const root = this._draft(list);
    let arr = get(root, list) as Cfg[] | undefined;
    if (!Array.isArray(arr)) {
      // an area without cards yet (creating `areas:` on the way)
      let parent: any = root;
      for (const k of list.slice(0, -1)) parent = parent[k] ??= {};
      arr = parent[list[list.length - 1]] = [];
    }
    const at = i ?? arr!.length;
    arr!.splice(at, 0, card);
    this._settleIn(arr!, at);
    this._set(root);
    this._sel = [...list, at];
    this._checkPage(list, card, at);
  }

  /** The preview's paged panel that shows `list`. */
  private _pagedPanel(list: Cfg[]): any {
    const root = this._dash?.shadowRoot;
    if (!root) return undefined;
    let hit: any;
    const json = JSON.stringify(list);
    const walk = (r: ShadowRoot | Element, d: number) => {
      for (const el of r.querySelectorAll<HTMLElement>("*")) {
        if (hit) return;
        if (el.localName === "glass-panel" && (el as any)._paged && ((el as any)._config?.cards === list || JSON.stringify((el as any)._config?.cards) === json)) hit = el;
        if (el.shadowRoot && d < 8) walk(el.shadowRoot, d + 1);
      }
    };
    walk(root, 0);
    return hit;
  }

  /**
   * A card added to a paged panel: on the page of the card before it? If it went on to the next
   * page, ask – fit it on that page (its rows a little lower) or leave it on the next one.
   */
  private _checkPage(list: Path, card: Cfg, at: number) {
    this._pageAsk = undefined;
    setTimeout(() => {
      const cards = get(this._config, list) as Cfg[] | undefined;
      if (!Array.isArray(cards) || !cards.includes(card)) return;
      const p = this._pagedPanel(cards);
      const starts: number[] | undefined = p?._starts;
      if (!p || !starts) return;
      const pageOf = (top: number) => {
        let pg = 0;
        while (pg + 1 < starts.length && top >= starts[pg + 1]) pg++;
        return pg;
      };
      const elOf = (c: Cfg) => (p._children as HTMLElement[]).find((el) => cardSource.get(el) === c && el.isConnected && el.offsetHeight);
      const mine = elOf(card);
      // the card before it in the same room (shown now): where the user put it
      const before = cards
        .slice(0, cards.indexOf(card))
        .reverse()
        .map(elOf)
        .find(Boolean);
      if (!mine || !before) return;
      const want = pageOf(before.offsetTop);
      const got = pageOf(mine.offsetTop);
      if (got <= want) return;
      this._pageAsk = { list, card, page: want, rows: this._fitRows(p, want, mine), text: `${t("The card didn't fit on page")} ${want + 1} – ${t("it is on page")} ${got + 1}.` };
    }, 700);
  }

  /** Row heights that fit the page's rows and the card's row on the page (px rows scaled down, at most by 40 %). */
  private _fitRows(p: any, page: number, card: HTMLElement): string | undefined {
    const body = p.shadowRoot?.querySelector(".body") as HTMLElement | null;
    if (!body) return undefined;
    const tracks = getComputedStyle(body).gridTemplateRows.split(/\s+/).map((v) => parseFloat(v) || 0);
    const gap = p._config?.gap ?? 16;
    const tops: number[] = [];
    let y = 0;
    for (const h of tracks) {
      tops.push(y);
      y += h + gap;
    }
    const rowAt = (top: number) => tops.findIndex((t0, i) => top >= t0 - 1 && top < (tops[i + 1] ?? Infinity) - 1);
    const from = rowAt(p._starts[page]);
    const to = rowAt(card.offsetTop + card.offsetHeight - 1);
    if (from < 0 || to < from) return undefined;
    const own = trackList(p._config?.row_heights).map(String);
    const isPx = (i: number) => /^\d*\.?\d+px$/.test(own[i] ?? "");
    let px = 0;
    let fixed = 0;
    for (let i = from; i <= to; i++) (isPx(i) ? (px += tracks[i]) : (fixed += tracks[i]));
    const room = p._pageH - fixed - (to - from) * gap;
    const f = room / px;
    if (!px || f >= 1 || f < 0.6) return undefined;
    const next = tracks.map((h, i) => own[i] ?? `${Math.round(h)}px`);
    for (let i = from; i <= to; i++) if (isPx(i)) next[i] = `${Math.floor(tracks[i] * f)}px`;
    // only as many tracks as were set (the rest stay automatic)
    return next.slice(0, Math.max(own.length, to + 1)).join(" ");
  }

  /** Fits the added card on its page: the panel's rows there a little lower. */
  private _fitPage() {
    const a = this._pageAsk;
    this._pageAsk = undefined;
    if (!a?.rows) return;
    const path = a.list.slice(0, -1);
    const panel = get(this._config, path) as Cfg | undefined;
    if (!panel) return;
    this._writeCard(path, { ...this._viewOf(path, panel), row_heights: a.rows });
  }

  /* ── preview ───────────────────────────────────────────────────────────── */

  /** Cards under the pointer, innermost first, each with where its config sits. */
  private _cards(e: Event): { el: Element; path: Path }[] {
    // over a card's sidebar (open over the preview): its rows and groups, picked and moved the same way
    if (this._sideOpen && e.composedPath().some((n) => (n as Element).classList?.contains("glass-studio-side"))) return this._sbHits(e);
    const out: { el: Element; path: Path }[] = [];
    for (const n of e.composedPath()) {
      if (n === this._dash) break;
      if (n instanceof Element && cardSource.has(n)) {
        const path = this._find(cardSource.get(n) as Cfg, n);
        if (path) out.push({ el: n, path });
      }
    }
    return out;
  }

  /** Tabs shown at a dock, under the pointer: their capsule there stands for their own card, which draws nothing in its place. */
  private _dockTabsAt(e: Event): { el: Element; path: Path } | undefined {
    const el = e.composedPath().find((n) => n instanceof Element && n.matches("nav.dock.tabs")) as (Element & { lentBy?: Element }) | undefined;
    const card = el?.lentBy;
    const path = card && cardSource.has(card) ? this._find(cardSource.get(card) as Cfg, card) : undefined;
    return el && path ? { el, path } : undefined;
  }

  /** What a click picks: the innermost card under the pointer – none on the background seen through the cards. */
  private _hit(e: Event) {
    return this._dockTabsAt(e) ?? this._cards(e).find(({ el }) => !this._seenThrough(el, e));
  }

  /**
   * The dashboard's background under the pointer, though a card lies over it: an empty place of a panel
   * without glass, of a clock without a background, beside a dock's capsules. In the gap between two
   * cards of a panel it is still the panel.
   */
  private _seenThrough(el: Element, e: Event): boolean {
    const boxes = this._drawn(el);
    if (!boxes?.length) return false;
    const { clientX: x, clientY: y } = e as MouseEvent;
    const inside = (by: number) => boxes.some((r) => x >= r.left - by && x <= r.right + by && y >= r.top - by && y <= r.bottom + by);
    if (el.localName !== "glass-panel") return !inside(6);
    // its title, a line to drag: the panel's own
    const first = e.composedPath()[0];
    if (first instanceof Element && first.getRootNode() === el.shadowRoot && !first.matches(".body, .panel")) return false;
    if (inside(0)) return false;
    const GAP = 30;
    const row = boxes.filter((r) => y > r.top - GAP && y < r.bottom + GAP);
    const col = boxes.filter((r) => x > r.left - GAP && x < r.right + GAP);
    const between =
      (row.some((r) => r.right <= x && x - r.right < GAP) && row.some((r) => r.left >= x && r.left - x < GAP)) ||
      (col.some((r) => r.bottom <= y && y - r.bottom < GAP) && col.some((r) => r.top >= y && r.top - y < GAP));
    return !between;
  }

  /** What a see-through card draws (viewport boxes); undefined: a card with a surface, all of it its own. */
  private _drawn(el: Element): DOMRect[] | undefined {
    const shown = (r: DOMRect) => r.width > 0 && r.height > 0;
    if (el.localName === "glass-panel" && (el as any)._bare && !(el as any)._config?.card_background)
      return ((el as any)._children as Element[]).flatMap((c) => this._drawn(c) ?? [this._rect(c)]).filter(shown);
    if (el.localName === "glass-dock") return [...(el.shadowRoot?.children ?? [])].filter((n) => !n.matches("style, svg, .fade")).map((n) => n.getBoundingClientRect()).filter(shown);
    if (el.localName === "glass-screensaver" && (el as any)._bgKind() === "none")
      return [...el.shadowRoot!.querySelectorAll(".clock, .pick, .player:not(.over-clock), .player.shown, .sensors-at, .full-btn")].map((n) => n.getBoundingClientRect()).filter(shown);
    return undefined;
  }

  /** A click that hit no card: the shown pop-up on its own background, else the dashboard itself. */
  private _pickBehind(e: Event) {
    const at = (c: string) => e.composedPath().some((n) => (n as Element).classList?.contains(c));
    const me = e as MouseEvent;
    if (at("glass-studio-pop")) {
      if (this._popAt) this._sel = this._popAt;
    } else if (!at("glass-studio-side") && !this._marking && !me.metaKey && !me.ctrlKey && !me.shiftKey) {
      // beside the shown pop-up: it closes, as on the device
      if (this._popOpen) this._closePopup();
      this._sel = [];
    }
  }

  /** The dashboard area under the pointer (its `section.area`), if any. */
  private _areaAt(e: Event): { el: Element; path: Path } | undefined {
    for (const n of e.composedPath()) {
      if (n === this._dash) break;
      if (n instanceof Element && n.localName === "section" && n.classList.contains("area")) {
        const name = (n.getAttribute("style") ?? "").match(/grid-area:\s*([\w-]+)/)?.[1];
        const a = this._areas().find((x) => x.name === name || x.name === `areas.${name}`);
        if (a) return { el: n, path: a.path };
      }
    }
    return undefined;
  }

  private _rect(el: Element) {
    if (el.matches("nav.dock")) return el.getBoundingClientRect();
    // tabs shown at a dock: their capsule there; the dock itself: its own capsules, without them
    if (el.localName === "glass-tabs" && el.hasAttribute("docked")) {
      const nav = this._docks().flatMap((d) => [...d.shadowRoot!.querySelectorAll<HTMLElement & { lentBy?: Element }>("nav.dock.tabs")]).find((n) => n.lentBy === el);
      if (nav) return nav.getBoundingClientRect();
    }
    if (el.localName === "glass-dock") {
      const own = this._ownCaps(el);
      if (own) return own;
    }
    // third-party cards sit in a display:contents holder
    const own = (el as HTMLElement).dataset?.row !== undefined || (el as HTMLElement).dataset?.group !== undefined || el.classList.contains("sheet");
    const box = !own && el.firstElementChild && !(el as HTMLElement).shadowRoot ? el.firstElementChild : el;
    return box.getBoundingClientRect();
  }

  /** The box around a dock's own capsules (one more after each break), without the tabs shown at it. */
  private _ownCaps(dock: Element): DOMRect | undefined {
    const caps = [...(dock.shadowRoot?.querySelectorAll("nav.dock:not(.tabs)") ?? [])].map((n) => n.getBoundingClientRect()).filter((x) => x.width && x.height);
    if (!caps.length) return undefined;
    const x = Math.min(...caps.map((r) => r.left));
    const y = Math.min(...caps.map((r) => r.top));
    return new DOMRect(x, y, Math.max(...caps.map((r) => r.right)) - x, Math.max(...caps.map((r) => r.bottom)) - y);
  }

  /** A viewport rect in the stage's (scrolling) coordinates. */
  private _box(r: DOMRect | undefined) {
    if (!r) return undefined;
    const stage = this.renderRoot.querySelector(".stage") as HTMLElement;
    const w = stage.getBoundingClientRect();
    return { x: r.left - w.left + stage.scrollLeft, y: r.top - w.top + stage.scrollTop, w: r.width, h: r.height };
  }

  /**
   * An outline's box: only the part of it the previewed device shows. A panel longer than the phone goes on
   * below it – outlined whole it would overflow the stage, whose scrollbar then moves the preview aside from
   * under the pointer, which ends the hover, and back again, over and over.
   */
  private _seenBox(r: DOMRect | undefined) {
    const f = this._dash?.shadowRoot?.querySelector(".pv-frame")?.getBoundingClientRect();
    if (!r || !f?.width) return this._box(r);
    const x = Math.max(r.left, f.left);
    const y = Math.max(r.top, f.top);
    const w = Math.min(r.right, f.right) - x;
    const h = Math.min(r.bottom, f.bottom) - y;
    return w > 0 && h > 0 ? this._box(new DOMRect(x, y, w, h)) : undefined;
  }

  /* drag in the preview: the card under the pointer moves like a card in HA's sections editor */
  private _press?: { path: Path; x: number; y: number; w: number; h: number; dx: number; dy: number; button?: { i: number; docks?: DockEl[] } };
  declare _pdrag?: { x: number; y: number; w: number; h: number };
  declare _target?: {
    list: Path;
    i: number;
    line?: { x: number; y: number; w: number; h: number };
    into?: { x: number; y: number; w: number; h: number };
    label: string;
    /** next to this card (its config): for the per-device order */
    anchor?: Cfg;
    after?: boolean;
    /** a new row / column made of this card and the dragged one */
    group?: { anchor: Path; layout: "row" | "column"; after: boolean };
    /** a dock's button: at the start of the capsule its next one begins; `no`: it can't go there */
    ahead?: boolean;
    no?: boolean;
  };
  private _dragged = false;

  /** Where a drop at the pointer would go. */
  private _targetAt(e: PointerEvent): typeof this._target {
    const from = this._press!.path;
    const name = (p: Path) => describeCard(get(this._config, p) as Cfg);
    const title = (p: Path) => {
      if (this._sbCardOf(p)) return this._sbLabel(p);
      const d = name(p);
      return d.sub && d.title === t("Room") ? d.sub : d.sub ? `${d.title} ${d.sub}` : d.title;
    };
    const EDGE = 16;
    for (const { el, path } of this._cards(e)) {
      // over the dragged card itself (or inside it): it stays where it is
      if (this._inDrag(from, path)) return undefined;
      // a sidebar's row: only among the rows of its own list
      if (this._sbCardOf(from)) return this._sbTargetAt(e, from, el, path) ?? undefined;
      const r = this._rect(el);
      const node = get(this._config, path) as Cfg;
      const k = kids(node);
      const inner = e.clientX > r.left + EDGE && e.clientX < r.right - EDGE && e.clientY > r.top + EDGE && e.clientY < r.bottom - EDGE;
      // a panel's inside (between its cards): into the panel, at the end
      if (k && inner) return { list: [...path, ...k.at], i: k.list.length, into: this._seenBox(r), label: `${t("Into")} ${title(path)}` };
      // next to this card, in its own list: the axis its container lays cards out on
      const list = path.slice(0, -1);
      const i = path[path.length - 1] as number;
      const layout = this._parentLayout(path);
      const across = layout === "row" || layout === "grid";
      const fx = (e.clientX - r.left) / r.width;
      const fy = (e.clientY - r.top) / r.height;
      // the other axis' outer quarter of a card (not in a grid, which wraps by itself):
      // a new row / column with the two cards
      if (!k && layout !== "grid" && !this._sbCardOf(path)) {
        const side = across ? (fy < 0.25 ? "before" : fy > 0.75 ? "after" : "") : fx < 0.25 ? "before" : fx > 0.75 ? "after" : "";
        if (side) {
          const after = side === "after";
          const line = across
            ? this._seenBox(new DOMRect(r.left, (after ? r.bottom : r.top) - 2, r.width, 4))
            : this._seenBox(new DOMRect((after ? r.right : r.left) - 2, r.top, 4, r.height));
          return {
            list,
            i,
            line,
            group: { anchor: path, layout: across ? "column" : "row", after },
            label: `${t(across ? (after ? "Below" : "Above") : after ? "Right of" : "Left of")} ${title(path)} (${t(across ? "new column" : "new row")})`,
          };
        }
      }
      const after = across ? fx > 0.5 : fy > 0.5;
      const line = across
        ? this._seenBox(new DOMRect((after ? r.right : r.left) - 2, r.top, 4, r.height))
        : this._seenBox(new DOMRect(r.left, (after ? r.bottom : r.top) - 2, r.width, 4));
      return { list, i: after ? i + 1 : i, line, anchor: node, after, label: `${t(after ? "After" : "Before")} ${title(path)}` };
    }
    if (this._sbCardOf(from)) return undefined;
    // the empty part of an area: at its end
    const a = this._areaAt(e);
    if (a) {
      const list = (get(this._config, a.path) ?? []) as Cfg[];
      return { list: a.path, i: list.length, into: this._seenBox(this._rect(a.el)), label: `${t("At the end of")} ${t(AREA_TITLES[a.path[a.path.length - 1] as string]?.[0] ?? String(a.path[a.path.length - 1]))}` };
    }
    return undefined;
  }

  /* ── moving the preview around when it doesn't fit: Space + drag (anywhere), a drag on the empty
     area around the dashboard, or the middle mouse button ── */
  private _overStage = false;
  private _space = false;
  private _panning?: { id: number; x: number; y: number; sl: number; st: number; moved: boolean };
  private _panned = false;

  /** The preview scrolls (more than fits the window): the empty area offers to move it. */
  private _panCheck() {
    const st = this.renderRoot.querySelector<HTMLElement>("main.stage");
    if (!st) return;
    st.classList.toggle("can-pan", st.scrollWidth > st.clientWidth + 1 || st.scrollHeight > st.clientHeight + 1);
  }

  /** Space held over the preview: every drag in it moves it (no card is picked or moved). */
  private _onSpace = (e: KeyboardEvent) => {
    if (e.code !== "Space" && e.key !== " ") return;
    const typing = (e.composedPath()[0] as HTMLElement)?.matches?.("input, textarea, select, [contenteditable], ha-code-editor, .cm-content");
    if (typing || !this.isConnected) return;
    const st = this.renderRoot.querySelector<HTMLElement>("main.stage");
    if (document.querySelector("glass-house-editor")) return;
    if (e.type === "keydown") {
      if (!this._overStage && !this._space) return;
      // not a click on a focused button, not the page scrolling
      e.preventDefault();
      this._space = true;
      st?.classList.add("space");
    } else if (this._space) {
      e.preventDefault();
      this._space = false;
      st?.classList.remove("space");
    }
  };
  private _onBlur = () => {
    this._space = false;
    this.renderRoot.querySelector("main.stage")?.classList.remove("space");
  };

  /** The empty area: the stage itself, around the dashboard (not the dashboard, its bar or a "+"). */
  private _emptyAt(e: Event) {
    const first = e.composedPath()[0] as Element;
    return first instanceof HTMLElement && (first.matches("main.stage") || first.matches(".stage-inner"));
  }

  private _pan = {
    // capture: before the preview picks or moves a card
    capture: true,
    handleEvent: (e: Event) => {
      const st = e.currentTarget as HTMLElement;
      if (e.type === "click") {
        // the click that ends a move is not a pick
        if (this._panned) {
          e.stopPropagation();
          e.preventDefault();
          this._panned = false;
        } else if ((e.composedPath()[0] as Element).matches?.("main.stage") && !this._addAt && !this._del) this._pickBehind(e);
        return;
      }
      if (e.type === "mousedown") {
        // the middle button: no browser autoscroll (its own round cursor)
        if ((e as MouseEvent).button === 1) e.preventDefault();
        return;
      }
      const pe = e as PointerEvent;
      if (e.type === "pointerdown") {
        if (pe.pointerType === "touch") return;
        const scrolls = st.scrollWidth > st.clientWidth + 1 || st.scrollHeight > st.clientHeight + 1;
        const want = pe.button === 1 || (pe.button === 0 && (this._space || (scrolls && this._emptyAt(e))));
        if (!want || !scrolls) return;
        e.stopPropagation();
        e.preventDefault();
        this._panning = { id: pe.pointerId, x: pe.clientX, y: pe.clientY, sl: st.scrollLeft, st: st.scrollTop, moved: false };
        st.setPointerCapture?.(pe.pointerId);
        st.classList.add("panning");
        return;
      }
      const p = this._panning;
      if (!p || pe.pointerId !== p.id) return;
      e.stopPropagation();
      if (e.type === "pointermove") {
        const dx = pe.clientX - p.x;
        const dy = pe.clientY - p.y;
        if (Math.abs(dx) + Math.abs(dy) > 3) p.moved = true;
        st.scrollLeft = p.sl - dx;
        st.scrollTop = p.st - dy;
        return;
      }
      // up / cancel
      this._panned = p.moved;
      this._panning = undefined;
      st.releasePointerCapture?.(pe.pointerId);
      st.classList.remove("panning");
    },
  };

  private _onPreviewClick = (e: Event) => {
    // a card's sidebar open over the preview: a click picks its row (its close, its add)
    const cp = e.composedPath() as HTMLElement[];
    // the shown pop-up's own ×: closes it here too (the card would change Home Assistant's address)
    if (e.type === "click" && !this._dragged && cp.some((n) => n.matches?.("button.close")) && cp.some((n) => n.localName === "glass-popup-header") && cp.some((n) => n.classList?.contains("glass-studio-pop"))) {
      e.stopPropagation();
      e.preventDefault();
      this._closePopup();
      return;
    }
    const card = this._sideOpen;
    if (card && cp.some((n) => n.classList?.contains("glass-studio-side")) && !this._sbHits(e).length) {
      e.stopPropagation();
      e.preventDefault();
      if (e.type !== "click" || this._dragged) return;
      if (this._addAt || this._del) {
        this._addAt = undefined;
        this._del = undefined;
        return;
      }
      // its "+ Add to the sidebar": the add modal, as a "+" opens it
      const add = cp.find((n) => n.classList?.contains("side-add"));
      if (add) {
        const b = this._box(add.getBoundingClientRect())!;
        this._addAt = { list: [...card, "pills"], i: -1, x: b.x + b.w / 2, y: b.y + b.h };
        return;
      }
      this._sel = cp.some((n) => n.localName === "button" && n.classList?.contains("x")) ? this._sbOwner(card) : [...card, "__sidebar"];
      return;
    }
    // the lines between the layout's columns / rows: the dashboard drags them itself
    if (e.composedPath().some((n) => (n as Element).classList?.contains("grid-grip") || (n as Element).classList?.contains("flex-grip"))) return;
    // a card's own control meant for the editor (data-studio-live, e.g. Alarm ringing's Try it): it works here
    if (e.composedPath().some((n) => (n as Element).hasAttribute?.("data-studio-live"))) return;
    // a card's view switch (its tabs – a sidebar's, an appliance's pages): it switches here too, the card picked as well
    // unlocked: every control of the cards works, the card still picked
    const passes = !this._lock || viewSwitch(e.composedPath());
    if (passes) {
      if (e.type === "pointerdown") this._dragged = false;
      if (e.type === "click" && !this._dragged) {
        const hit = this._hit(e);
        if (hit) this._sel = hit.path;
        else this._pickBehind(e);
        // (one button opens into all the tabs, a tab picked folds them again)
        if (this._dockTabsAt(e)) this._settleBox();
      }
      return;
    }
    // a dock with more buttons than fit: dragged and swiped here too (the click still picks its button – not the one a drag ends with)
    const strip = this._dragged && this._press ? undefined : scrollingStrip(e.composedPath());
    if (strip && e.type !== "click" && e.type !== "contextmenu") return;
    // design mode: a click picks the card instead of switching a light
    e.stopPropagation();
    e.preventDefault();
    if (strip?.hasAttribute("data-dragged")) return;
    // a dock's button: its own menu on a right click
    const button = e.type === "contextmenu" || e.type === "pointerdown" ? this._buttonAt(e) : undefined;
    if (e.type === "contextmenu" && button) {
      const me = e as MouseEvent;
      this._menu = { path: button.path, x: me.clientX, y: me.clientY + 4, button: button.i };
      return;
    }
    if (e.type === "pointerdown") {
      const pe = e as PointerEvent;
      if (pe.button !== 0) return;
      // …and it is dragged alone, within its dock or to another one
      if (button) {
        const b = button.el.getBoundingClientRect();
        this._press = { path: button.path, x: pe.clientX, y: pe.clientY, w: b.width, h: b.height, dx: pe.clientX - b.left, dy: pe.clientY - b.top, button: { i: button.i } };
        this._dragged = false;
        return;
      }
      // tabs shown at a dock: picked there, not dragged (their card's place is in the page)
      if (this._dockTabsAt(e)) {
        this._press = undefined;
        this._dragged = false;
        return;
      }
      const hit = this._hit(e);
      // (nothing to drag: the click that follows picks the dashboard)
      this._press = undefined;
      this._dragged = false;
      if (!hit) return;
      const r = this._rect(hit.el);
      this._press = { path: hit.path, x: pe.clientX, y: pe.clientY, w: r.width, h: r.height, dx: pe.clientX - r.left, dy: pe.clientY - r.top };
      this._dragged = false;
      return;
    }
    if (e.type === "pointerup") {
      if (this._dragged && this._press && this._target) {
        if (this._press.button) this._dropButton(this._press.path, this._press.button.i, this._target);
        else this._dropAt(this._press.path, this._target);
      }
      this._autoScroll(undefined);
      this._press = undefined;
      this._pdrag = undefined;
      this._target = undefined;
      return;
    }
    if (e.type !== "click" || this._dragged) return;
    if (this._addAt || this._del) {
      this._addAt = undefined;
      this._del = undefined;
      return;
    }
    // the preview's dock lent to the shown pop-up: a page picked there, and the pop-up picked with its
    // own "Bottom menu" first and open – what the dock shows in it is set there, not in the dashboard's dock
    const lp = e.composedPath() as (HTMLElement & { _loan?: unknown })[];
    if (lp.some((n) => n.localName === "glass-dock" && n._loan)) {
      this._dockNav(e);
      if (this._popAt) {
        // the pop-up card itself (a glass-popup in a section: that one, not the section around it)
        const node = get(this._config, this._popAt) as Cfg | undefined;
        const i = node?.type === "custom:glass-popup" ? -1 : ((node?.cards ?? []) as Cfg[]).findIndex((c) => c.type === "custom:glass-popup");
        const at: Path = i < 0 ? this._popAt : [...this._popAt, "cards", i];
        const pc = get(this._config, at) as Cfg | undefined;
        this._keepPop = true;
        this._sel = at;
        // its pages in the dock: they are edited under Pages – both first
        if (pc?.type === "custom:glass-popup") focusSections("glass-popup", ["pages", "dots"].includes(popupMenu(pc as never).kind) ? ["bottom_menu", "pages"] : ["bottom_menu"]);
      }
      return;
    }
    // a card's control lent to the pop-up's header (a schedule's tabs): the card that lent it
    const lentBy = (cp.find((n) => (n as { lentBy?: Element }).lentBy) as { lentBy?: Element } | undefined)?.lentBy;
    if (lentBy && cardSource.has(lentBy)) {
      const at = this._find(cardSource.get(lentBy) as Cfg, lentBy);
      if (at) {
        this._sel = at;
        return;
      }
    }
    const hit = this._hit(e);
    const me = e as MouseEvent;
    if (hit && (this._marking || me.metaKey || me.ctrlKey || me.shiftKey) && isCard(hit.path) && !this._sbCardOf(hit.path)) {
      if (me.shiftKey) this._markTo(hit.path);
      else this._mark(hit.path);
      return;
    }
    if (hit) this._sel = hit.path;
    else this._pickBehind(e);
    // a button of a dock (the left one, the bottom bar): picked, and where it leads shown too
    this._dockNav(e);
  };

  /** The studio's own light / dark: as Home Assistant → light → dark (kept in this browser). */
  declare studioTheme: string;
  private _cycleTheme() {
    this.studioTheme = this.studioTheme === "" ? "light" : this.studioTheme === "light" ? "dark" : "";
    localStorage.setItem("glass-studio-theme", this.studioTheme);
  }

  /**
   * A click on a dock's button in the preview: the studio shows where it leads – the pop-up it opens
   * (drawn by the studio), the dashboard itself (home), a room / page of a grouped dock – without
   * leaving the studio (a link to another dashboard is not followed: the edits would be lost).
   */
  private _dockNav(e: Event) {
    const cp = e.composedPath() as HTMLElement[];
    const btn = cp.find((n) => n.dataset?.i !== undefined && n.localName === "button");
    const dock = btn && (cp.find((n) => n.localName === "glass-dock") as (HTMLElement & { _config?: Cfg; _tap?: (it: Cfg, ev: Event) => void; _hash?: string }) | undefined);
    if (!btn || !dock?._config) return;
    // lent to the shown pop-up: its page (or another pop-up of its theme)
    const loan = (dock as unknown as { _loan?: { items: { id: string }[]; pick(id: string): void } })._loan;
    if (loan) {
      const li = loan.items[Number(btn.dataset.i)];
      if (li) loan.pick(li.id);
      return;
    }
    const it = (dock._config.items as Cfg[] | undefined)?.[Number(btn.dataset.i)];
    if (!it) return;
    const c = dock._config;
    // a grouped dock (rooms): its own pick – nothing leaves the page
    if (c.group && it.id && !it.tap_action) {
      // a page that is a pop-up: picked as any other pop-up, its page shown
      const at = this._pagePlace(`#${it.id}`)?.group === String(c.group) ? this._popPath(`#${it.id}`) : undefined;
      if (at) {
        this._sel = at;
        this._showPopup(`#${it.id}`);
        return this._flashRow(`.left .node[data-path="${CSS.escape(JSON.stringify(at))}"]`);
      }
      dock._tap?.(it, e);
      // the room's branch in the tree: opened and scrolled to
      return this._revealRoom(String(c.group), String(it.id));
    }
    const link = String(it.link ?? (it.tap_action?.action === "navigate" ? it.tap_action.navigation_path : "") ?? "");
    // the shown pop-up's pages as dots on its button: the next one
    const dots = (dock as unknown as { _dots?: DockLoan })._dots;
    if (dots && link === dots.dots) return pickNext(dots);
    const shown = (h: string | undefined) => {
      dock._hash = h ?? "";
      (dock as unknown as { requestUpdate: () => void }).requestUpdate();
    };
    if (it.home || link === "#" || (!link && !it.tap_action)) {
      this._closePopup();
      if (this._dash) goPage(pageScope(this._dash), 0);
      return shown("");
    }
    if (link.startsWith("#") && (this._popPath(link) || this._srcPops?.some((s) => s.items.some((p) => p.hash === link)))) {
      // the pop-up picked (its settings on the right), shown over the preview; one only shown (from a
      // dashboard not edited here): the dock stays picked, the pop-up open
      const at = this._popPath(link);
      if (at) this._sel = at;
      else this._selShown = this._sel;
      this._showPopup(link);
      shown(link);
      // its row in the tree lit too (scrolled to with the pick)
      if (at) this._flashRow(`.left .node[data-path="${CSS.escape(JSON.stringify(at))}"]`);
    }
  }

  /** While dragging near the edge of something that scrolls (the phone's room strip, the stage): scroll it. */
  private _scroll?: { el: Element; dx: number; dy: number; raf: number };
  private _autoScroll(e: PointerEvent | undefined) {
    if (this._scroll) cancelAnimationFrame(this._scroll.raf);
    this._scroll = undefined;
    if (!e) return;
    const ZONE = 48;
    for (const n of e.composedPath()) {
      if (!(n instanceof Element)) continue;
      const cs = getComputedStyle(n);
      const sx = n.scrollWidth > n.clientWidth + 1 && /(auto|scroll)/.test(cs.overflowX);
      const sy = n.scrollHeight > n.clientHeight + 1 && /(auto|scroll)/.test(cs.overflowY);
      if (!sx && !sy) {
        if (n === this.renderRoot.querySelector(".stage")) break;
        continue;
      }
      const r = n.getBoundingClientRect();
      const dx = sx ? (e.clientX < r.left + ZONE ? -1 : e.clientX > r.right - ZONE ? 1 : 0) : 0;
      const dy = sy ? (e.clientY < r.top + ZONE ? -1 : e.clientY > r.bottom - ZONE ? 1 : 0) : 0;
      if (!dx && !dy) continue;
      const step = () => {
        n.scrollBy(dx * 12, dy * 12);
        this._scroll = { el: n, dx, dy, raf: requestAnimationFrame(step) };
      };
      step();
      return;
    }
  }

  /* "+" in the gaps: hovering the free space of a panel or area offers a new card right there */
  declare _plus?: { list: Path; i: number; x: number; y: number; below?: boolean; group?: { anchor: Path; layout: "row" | "column"; after: boolean }; dock?: Path };
  /** HA's card editor of the picked card: showing YAML, and whether it has a visual editor at all */
  declare _yaml: boolean;
  declare _guiAvail: boolean;
  /** the hovered card (for its trash button) and a delete waiting for confirmation */
  private _hoverPath?: Path;
  declare _del?: { path: Path; x: number; y: number; label: string };
  declare _addAt?: GlassStudio["_plus"];

  /** The cards of a list as they sit in the preview: their elements, by index. */
  private _childEls(list: Path, within: Element | ShadowRoot): Map<number, Element> {
    const out = new Map<number, Element>();
    const walk = (n: Element | ShadowRoot, depth: number) => {
      for (const el of n.querySelectorAll("*")) {
        if (cardSource.has(el)) {
          const p = this._find(cardSource.get(el) as Cfg, el);
          if (p && p.length === list.length + 1 && same(p.slice(0, -1), list)) out.set(p[p.length - 1] as number, el);
          continue; // not into a child's own children
        }
        if (el.shadowRoot && depth < 8) walk(el.shadowRoot, depth + 1);
      }
    };
    walk(within, 0);
    return out;
  }

  /** Where a "+" goes for the pointer in the free space of a container (panel or area). */
  private _gapAt(e: PointerEvent): typeof this._plus {
    if (this._dockTabsAt(e)) return undefined;
    const cards = this._cards(e);
    let list: Path | undefined;
    let root: Element | ShadowRoot | undefined;
    let layout = "column";
    const top = cards[0];
    if (top && this._sbCardOf(top.path)) return this._sbGapAt(e, top);
    // a dock: no cards around it – one "+" at its end, a new page (a pop-up and its button)
    if (top && (get(this._config, top.path) as Cfg)?.type === "custom:glass-dock") return this._dockPlus(top);
    if (top) {
      const node = get(this._config, top.path) as Cfg;
      const k = kids(node);
      if (!k) {
        // over a card: a "+" only at its edges (under it in a grid: by where the others sit)
        const parent = cards.slice(1).find((c) => kids(get(this._config, c.path) as Cfg)) ?? this._areaAt(e);
        const sibs = () => {
          if (!parent) return [];
          const list = top.path.slice(0, -1);
          const els = this._childEls(list, (parent.el as HTMLElement).shadowRoot ?? parent.el);
          const n = ((get(this._config, list) as Cfg[] | undefined) ?? []).length;
          return [...Array(n).keys()].map((j) => (els.get(j) ? this._rect(els.get(j)!) : undefined));
        };
        return this._edgeAt(e, top, undefined, sibs);
      }
      list = [...top.path, ...k.at];
      root = (top.el as HTMLElement).shadowRoot ?? top.el;
      layout = node.layout === "grid" && node.masonry ? "masonry" : (node.layout ?? "column");
    } else {
      const a = this._areaAt(e);
      if (!a) return undefined;
      list = a.path;
      root = a.el;
    }
    const els = this._childEls(list, root);
    const n = ((get(this._config, list) as Cfg[] | undefined) ?? []).length;
    const rects = [...Array(n).keys()].map((i) => (els.get(i) ? this._rect(els.get(i)!) : undefined));
    return this._gapPlus(e, list, rects, layout, () => this._rect(top ? top.el : (root as Element)));
  }

  /**
   * A dock's "+": after its last button – under it in a dock at the side, right of it at the bottom.
   * Not on a dock lent to a pop-up (its items are the pop-up's) nor on one inside a panel (a card there).
   */
  private _dockPlus(top: { el: Element; path: Path }): typeof this._plus {
    const el = top.el as HTMLElement & { _loan?: unknown };
    const c = get(this._config, top.path) as Cfg;
    if (el._loan || c.side === "inline") return undefined;
    // its capsules, not the dock's whole strip; before the tabs shown at it: in the gap to them
    const r = this._ownCaps(el) ?? this._rect(el);
    const off = el.shadowRoot?.querySelector("nav.dock.tabs") ? 6 : 14;
    const side = c.side === "left" || c.side === "right";
    const b = this._box(new DOMRect(side ? r.left + r.width / 2 : r.right + off, side ? r.bottom + off : r.top + r.height / 2, 0, 0))!;
    const items = ((c.items ?? []) as Cfg[]).length;
    return { list: [...top.path, "items"], i: items, x: b.x, y: b.y, dock: top.path };
  }

  /* ── a dock's buttons moved: dragged in the preview, copied, cut and pasted ── */

  /** The dock's button under the pointer (not one lent to a pop-up). */
  private _buttonAt(e: Event): { el: HTMLElement; path: Path; i: number } | undefined {
    const cp = e.composedPath() as HTMLElement[];
    const dock = cp.find((n) => n.localName === "glass-dock") as DockEl | undefined;
    // the gap between two buttons belongs to the nearest one
    const { clientX: x, clientY: y } = e as MouseEvent;
    const gap = (r: DOMRect) => Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
    const el =
      cp.find((n) => n.localName === "button" && n.dataset?.i !== undefined) ??
      [...(dock?.shadowRoot?.querySelectorAll<HTMLElement>("nav.dock:not(.lent) button[data-i]") ?? [])]
        .map((b) => ({ b, d: gap(b.getBoundingClientRect()) }))
        .filter(({ d }) => d <= 8)
        .sort((a, b) => a.d - b.d)[0]?.b;
    if (!el || !dock || dock._loan || !cardSource.has(dock)) return undefined;
    const path = this._find(cardSource.get(dock) as Cfg, dock);
    return path && (get(this._config, path) as Cfg)?.type === "custom:glass-dock" ? { el, path, i: Number(el.dataset.i) } : undefined;
  }

  /** The dock at `path` as the preview shows it. */
  private _dockCfg(path: Path): Cfg {
    return dockShown(bareCard(get(this._config, path) as Cfg), preview.mode);
  }

  /** The docks shown in the preview, wherever they stand. */
  private _docks(): DockEl[] {
    return this._allDocks().filter((d) => !d._loan && cardSource.has(d));
  }
  /** …the ones lent to a pop-up too. */
  private _allDocks(): DockEl[] {
    const out: DockEl[] = [];
    const walk = (root: ShadowRoot | Element) => {
      for (const n of root.querySelectorAll("*")) {
        if (n.localName === "glass-dock") out.push(n as DockEl);
        else if (n.shadowRoot) walk(n.shadowRoot);
      }
    };
    if (this._dash?.shadowRoot) walk(this._dash.shadowRoot);
    return out;
  }

  /** Where a dragged button would go: between the buttons of the dock at the pointer. */
  private _buttonTarget(e: PointerEvent): typeof this._target {
    const press = this._press!;
    const drag = press.button!;
    const NEAR = 28;
    for (const dock of (drag.docks ??= this._docks())) {
      const caps = [...(dock.shadowRoot?.querySelectorAll("nav.dock:not(.lent)") ?? [])].map((n) => n.getBoundingClientRect()).filter((r) => r.width && r.height);
      if (!caps.some((r) => e.clientX > r.left - NEAR && e.clientX < r.right + NEAR && e.clientY > r.top - NEAR && e.clientY < r.bottom + NEAR)) continue;
      const path = this._find(cardSource.get(dock) as Cfg, dock);
      if (!path) continue;
      const to = this._dockCfg(path);
      const from = this._dockCfg(press.path);
      const item = from.items?.[drag.i] as Cfg | undefined;
      if (!item) return undefined;
      if (!buttonFits(to, item, from.group)) return { list: [...path, "items"], i: 0, no: true, label: t("This button switches the pages of its own dock – it works only there.") };
      const buttons = [...dock.shadowRoot!.querySelectorAll<HTMLElement>("nav.dock:not(.lent) button[data-i]")]
        .map((b) => ({ i: Number(b.dataset.i), r: b.getBoundingClientRect() }))
        .filter((b) => b.r.width && b.r.height);
      // a dock can't be left without buttons
      if (from.items.length < 2 && !same(path, press.path)) return { list: [...path, "items"], i: 0, no: true, label: t("A dock needs at least one button.") };
      if (!buttons.length) return { list: [...path, "items"], i: 0, label: t("Into") + " " + describeCard(to).title };
      const far = (r: DOMRect) => Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
      const near = buttons.reduce((a, b) => (far(b.r) < far(a.r) ? b : a));
      const column = to.side === "left" || to.side === "right";
      const { r } = near;
      const after = column ? e.clientY > r.top + r.height / 2 : e.clientX > r.left + r.width / 2;
      const i = near.i + (after ? 1 : 0);
      // beside itself: it stays
      if (same(path, press.path) && (near.i === drag.i || ((i === drag.i || i === drag.i + 1) && !(to.items[near.i]?.break && !after) && !item.break))) return undefined;
      const line = column
        ? new DOMRect(r.left, (after ? r.bottom : r.top) - 1.5, r.width, 3)
        : new DOMRect((after ? r.right : r.left) - 1.5, r.top, 3, r.height);
      return { list: [...path, "items"], i, ahead: !after, line: this._box(line), label: `${t(after ? "After" : "Before")} ${buttonName(to.items[near.i])}` };
    }
    return undefined;
  }

  /** The dock at `path` with its buttons changed, in the draft `root`. */
  private _editDock(root: Cfg, path: Path, op: ButtonOp) {
    const raw = get(root, path) as Cfg;
    const next = withStudioName(editButtons(bareCard(raw), preview.mode, this._phoneAt(path), op), raw.studio_name);
    (get(root, path.slice(0, -1)) as Cfg[])[path[path.length - 1] as number] = next;
  }

  /** The pop-up a button opens: its name and icon. */
  private _popOfButton(it: Cfg) {
    const link = it.link ?? it.tap_action?.navigation_path;
    return link ? this._allPops().find((p) => p.hash === link) : undefined;
  }

  private _dropButton(from: Path, i: number, tg: NonNullable<GlassStudio["_target"]>) {
    if (tg.no) return this._say(tg.label);
    const to = tg.list.slice(0, -1);
    const src = this._dockCfg(from);
    const item = src.items[i] as Cfg;
    const root = this._draft(from, to);
    this._editDock(root, from, { take: i });
    this._editDock(root, to, { put: item, i: same(from, to) && tg.i > i ? tg.i - 1 : tg.i, from: src.group, ahead: tg.ahead, pop: this._popOfButton(item) });
    this._set(root);
    this._sel = to;
  }

  /** A button's own menu (a right click on it in the preview). */
  private _buttonActions(path: Path, i: number): ReturnType<GlassStudio["_actions"]> {
    const dock = this._dockCfg(path);
    const item = dock.items?.[i] as Cfg | undefined;
    if (!item) return [];
    const last = dock.items.length < 2;
    const take = () => {
      const root = this._draft(path);
      this._editDock(root, path, { take: i });
      this._set(root);
      this._sel = path;
    };
    const c = getButtonClip();
    return [
      { icon: "mdi:content-copy", label: "Copy", run: () => setButtonClip(item, dock.group) },
      { icon: "mdi:content-cut", label: "Cut", disabled: last, run: () => (setButtonClip(item, dock.group, true), take()) },
      ...(c ? [{ icon: "mdi:content-paste", label: "Paste after", disabled: !buttonFits(dock, c.item, c.group), run: () => this._pasteDock(path, i + 1) }] : []),
      { icon: "mdi:delete-outline", label: "Remove", disabled: last, run: take },
    ];
  }

  /** The copied or cut button into the dock, before its button `i` (none: at the end). */
  private _pasteDock(path: Path, i?: number) {
    const c = getButtonClip();
    if (!c) return;
    const root = this._draft(path);
    this._editDock(root, path, { put: c.item, i: i ?? (this._dockCfg(path).items ?? []).length, from: c.group, pop: this._popOfButton(c.item) });
    this._addAt = undefined;
    this._plus = undefined;
    this._set(root);
    this._sel = path;
    if (c.cut) setButtonClip();
  }

  /** The pop-ups a dock button can open: this dashboard's and those from another one. */
  private _allPops(): { hash: string; name?: string; icon?: string }[] {
    const ov = this._areas().find((a) => a.name === "overlay");
    const own = ((ov ? get(this._config, ov.path) : []) ?? []) as Cfg[];
    const out = own.map((c) => popupOf(c)).filter(Boolean) as { hash: string; name?: string; icon?: string }[];
    for (const s of this._srcPops ?? []) for (const x of s.items) if (!out.some((o) => o.hash === x.hash)) out.push(x);
    return out;
  }

  /** The dock's "+": a button for a pop-up – a new one (named here, made in the dashboard's pop-ups) or one there is. */
  private _dockAdd(dock: Path, pop?: { hash: string; name?: string; icon?: string }) {
    const ov = this._areas().find((a) => a.name === "overlay");
    let hash = pop?.hash;
    let name = pop?.name;
    let icon = pop?.icon;
    const root = this._draft(dock, ...(ov ? [ov.path] : []));
    const d = get(root, dock) as Cfg;
    // a dock of rooms (its group): a new room – its id what the cards' visibility asks for
    if (d.group && !pop) {
      const nm = this._newPop.trim();
      if (!nm) return;
      const base = nm.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || "room";
      const ids = new Set(((d.items ?? []) as Cfg[]).map((it) => String(it.id ?? "")));
      let id = base;
      for (let n = 2; ids.has(id); n++) id = `${base}_${n}`;
      d.items = [...((d.items ?? []) as Cfg[]), { id, name: nm, icon: "mdi:door" }];
      this._newPop = "";
      this._addAt = undefined;
      this._plus = undefined;
      this._set(root);
      this._sel = dock;
      return;
    }
    if (!pop) {
      name = this._newPop.trim();
      if (!name || !ov) return;
      const slug = name
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      const taken = new Set(this._allPops().map((p) => p.hash));
      hash = `#${slug || "page"}`;
      for (let n = 2; taken.has(hash); n++) hash = `#${slug || "page"}-${n}`;
      icon = "mdi:window-maximize";
      const base = { hash, name, icon, cards: [{ type: "custom:glass-panel", layout: "column", cards: [] }] };
      let arr = get(root, ov.path) as Cfg[] | undefined;
      if (!Array.isArray(arr)) {
        let parent: any = root;
        for (const k of ov.path.slice(0, -1)) parent = parent[k] ??= {};
        arr = parent[ov.path[ov.path.length - 1]] = [];
      }
      arr!.push({ type: "custom:glass-popup", ...base });
    }
    d.items = [...((d.items ?? []) as Cfg[]), { icon: icon ?? "mdi:window-maximize", name: name ?? hash, link: hash }];
    this._newPop = "";
    this._addAt = undefined;
    this._plus = undefined;
    this._set(root);
    this._sel = dock;
  }

  /** The "+" between the cards of a container: the insertion index before the pointer and its spot. */
  private _gapPlus(e: PointerEvent, list: Path, rects: (DOMRect | undefined)[], layout: string, box: () => DOMRect): typeof this._plus {
    if (layout === "masonry") {
      // masonry: columns packed independently – the pointer's column, under the card above it
      const col = rects.flatMap((r, k) => (r && e.clientX >= r.left && e.clientX <= r.right ? [{ r, k }] : [])).sort((a, b) => a.r.top - b.r.top);
      if (col.length) {
        const above = col.filter((c) => c.r.top + c.r.height / 2 < e.clientY);
        const prev = above[above.length - 1];
        const next = col[above.length];
        const ref = (prev ?? next)!.r;
        const y = prev && next ? (prev.r.bottom + next.r.top) / 2 : prev ? prev.r.bottom + 8 : next!.r.top - 8;
        const b = this._box(new DOMRect(ref.left + ref.width / 2, y, 0, 0))!;
        return { list, i: prev ? prev.k + 1 : this._before(list, next!.k), x: b.x, y: b.y };
      }
      layout = "grid";
    }
    const across = layout === "row";
    const grid = layout === "grid";
    // insertion index: the cards before the pointer (reading order in a grid)
    const seen = this._seenIdx(list);
    const shown = seen.length === rects.length ? seen.map((k) => rects[k]) : rects;
    let i = 0;
    shown.forEach((r, k) => {
      if (!r) return;
      const before = across
        ? e.clientX > r.left + r.width / 2
        : grid
          ? e.clientY > r.bottom || (e.clientY >= r.top && e.clientX > r.left + r.width / 2)
          : e.clientY > r.top + r.height / 2;
      if (before) i = k + 1;
    });
    const prev = shown[i - 1];
    const next = shown[i];
    let x: number;
    let y: number;
    if (!prev && !next) {
      const r = box();
      x = r.left + r.width / 2;
      y = r.top + r.height / 2;
    } else if (across || (grid && prev && next && Math.abs(prev.top - next.top) < 4) || (grid && prev && !next)) {
      // between two cards side by side / after the last one in its row
      const ref = (prev ?? next)!;
      x = prev && next ? (prev.right + next.left) / 2 : prev ? prev.right + 8 : next!.left - 8;
      y = ref.top + ref.height / 2;
    } else {
      const ref = (prev ?? next)!;
      x = ref.left + ref.width / 2;
      y = prev && next ? (prev.bottom + next.top) / 2 : prev ? prev.bottom + 8 : next!.top - 8;
    }
    const b = this._box(new DOMRect(x, y, 0, 0))!;
    return { list, i: shown === rects ? i : i ? seen[i - 1] + 1 : 0, x: b.x, y: b.y };
  }

  /**
   * Near the edge of a card along its container's axis (left / right in a row or
   * grid, top / bottom in a column): a "+" on that edge. The first and last card of
   * a row or column have no gap outside them, so this is the way to add there.
   */
  private _edgeAt(e: PointerEvent, top: { el: Element; path: Path }, rect?: DOMRect, siblings?: () => (DOMRect | undefined)[]): typeof this._plus {
    const EDGE = 16;
    const r = rect ?? this._rect(top.el);
    const list = top.path.slice(0, -1);
    const i = top.path[top.path.length - 1] as number;
    const layout = this._parentLayout(top.path);
    const across = layout === "row" || layout === "grid";
    const nearX = e.clientX < r.left + EDGE ? -1 : e.clientX > r.right - EDGE ? 1 : 0;
    const nearY = e.clientY < r.top + EDGE ? -1 : e.clientY > r.bottom - EDGE ? 1 : 0;
    const at = (side: "x" | "y", d: number) => {
      const b = this._box(new DOMRect(side === "x" ? (d > 0 ? r.right : r.left) : r.left + r.width / 2, side === "y" ? (d > 0 ? r.bottom : r.top) : r.top + r.height / 2, 0, 0))!;
      return { x: b.x, y: b.y };
    };
    // along the container's axis: a new card before / after this one
    const along = across ? nearX : nearY;
    if (along) return { list, i: along > 0 ? i + 1 : this._before(list, i), ...at(across ? "x" : "y", along) };
    // under a card in a grid: a new card in the same column of the next row – it takes the
    // place of the card below (which moves on by one); with no card below it goes last
    if (layout === "grid" && nearY > 0 && siblings) {
      const rects = siblings();
      const below = rects.flatMap((s, k) => (s && k !== i && s.top >= r.bottom - 1 ? [{ s, k }] : []));
      const rowTop = Math.min(...below.map((b) => b.s.top));
      const next = below.filter((b) => Math.abs(b.s.top - rowTop) < 4).sort((a, b) => a.s.left - b.s.left);
      const under = next.find((b) => b.s.right > r.left + 1);
      const at = under ? this._before(list, under.k) : next.length ? next[next.length - 1].k + 1 : rects.length;
      const b = this._box(new DOMRect(r.left + r.width / 2, r.bottom, 0, 0))!;
      return { list, i: at, x: b.x, y: b.y, below: true };
    }
    // across it (not in a grid, which wraps by itself): a new row / column with this card
    const cross = across ? nearY : nearX;
    if (cross && layout !== "grid")
      return { list, i, ...at(across ? "y" : "x", cross), group: { anchor: top.path, layout: across ? "column" : "row", after: cross > 0 } };
    return undefined;
  }

  private _onPreviewMove = (e: PointerEvent) => {
    const p = this._press;
    if (p && (e.buttons & 1) && (this._dragged || Math.hypot(e.clientX - p.x, e.clientY - p.y) > 6)) {
      this._dragged = true;
      this._hover = undefined;
      const b = this._box(new DOMRect(e.clientX - p.dx, e.clientY - p.dy, p.w, p.h))!;
      this._pdrag = b;
      this._target = p.button ? this._buttonTarget(e) : this._targetAt(e);
      this._autoScroll(e);
      return;
    }
    if (p && !(e.buttons & 1)) this._press = undefined;
    // on the way up to the buttons of a small thing (drawn above it): it stays the hovered one
    const hv = this._hover;
    if (hv && hv.h < 56 && this._hoverPath) {
      const at = this._box(new DOMRect(e.clientX, e.clientY, 0, 0))!;
      if (at.x >= Math.min(hv.x, hv.x + hv.w - 80) && at.x <= hv.x + hv.w + 4 && at.y >= this._toolsTop(hv) - 4 && at.y <= hv.y + 2) return;
    }
    // …and on the way to those beside a dock's column
    if (hv && this._toolsBeside(hv, this._hoverPath)) {
      const at = this._box(new DOMRect(e.clientX, e.clientY, 0, 0))!;
      const right = this._toolsRight(hv, this._hoverPath)!;
      const top = this._toolsTop(hv);
      if (at.x >= Math.min(right - 80, hv.x + hv.w) && at.x <= Math.max(right, hv.x) && at.y >= top - 4 && at.y <= top + 36) return;
    }
    const hit = this._hit(e);
    // the background: the whole screen outlined – a click picks the dashboard
    const back = !hit && !e.composedPath().some((n) => (n as Element).matches?.(".glass-studio-pop, .glass-studio-side"));
    this._hover = hit ? this._seenBox(this._rect(hit.el)) : back ? this._box(this._dash?.shadowRoot?.querySelector(".pv-frame")?.getBoundingClientRect()) : undefined;
    this._hoverPath = hit?.path ?? (back ? [] : undefined);
    // the "+": at most once a frame (it measures the cards around the pointer)
    // composedPath() is empty once the event is over: keep it for the frame
    const path = e.composedPath();
    this._gapEvent = { clientX: e.clientX, clientY: e.clientY, composedPath: () => path } as unknown as PointerEvent;
    if (!this._addAt && !this._gapRaf)
      this._gapRaf = requestAnimationFrame(() => {
        this._gapRaf = 0;
        const g = this._gapEvent && this._gapAt(this._gapEvent);
        if (!g) this._plus = undefined;
        else if (!this._plus || !same(g.list, this._plus.list) || g.i !== this._plus.i || Math.abs(g.x - this._plus.x) > 1 || Math.abs(g.y - this._plus.y) > 1) this._plus = g;
      });
  };
  private _gapEvent?: PointerEvent;
  private _gapRaf = 0;

  private _mountPreview() {
    const stage = this.renderRoot.querySelector(".stage-inner");
    if (!stage) return;
    if (!this._dash) {
      this._dash = document.createElement("glass-dashboard") as DashEl;
      stage.appendChild(this._dash!);
      this._dash!.preview = true;
      // its own layer: what it draws on top (an open pop-up) stays under the studio's outlines and "+"
      this._dash!.style.isolation = "isolate";
      (this._dash as any).gridGrips = true;
      if (!this._anim) this._applyAnim();
      this._dash!.addEventListener("glass-grid-resize", (e) => this._gridResize((e as CustomEvent).detail));
      this._dash!.addEventListener("glass-panel-resize", (e) => this._panelResize((e as CustomEvent).detail));
      this._dash!.addEventListener("glass-card-resize", (e) => this._cardResize((e as CustomEvent).detail));
      // the device's screen scrolled (a phone, a tall tablet layout): the outlines follow its cards
      this._dash!.addEventListener("glass-preview-scroll", () => {
        this._hover = undefined;
        this._plus = undefined;
        requestAnimationFrame(() => this._placeSelBox());
      });
      this._dash!.addEventListener("glass-preview-zoom", (e) => {
        const z = (e as CustomEvent).detail.zoom as number;
        if (Math.abs(z - this._pvZoom) > 0.001) this._pvZoom = z;
      });
      (this._dash as any).setPreviewZoom(this._zoomPick);
      for (const ev of ["click", "pointerdown", "pointerup", "mousedown", "mouseup", "touchstart", "touchend", "contextmenu"])
        stage.addEventListener(ev, this._onPreviewClick, { capture: true });
      stage.addEventListener("pointermove", this._onPreviewMove as EventListener);
      // locked: hovering, the wheel and keys stop before the cards (a chart's value under the pointer, a value
      // scrolled by accident) – the studio's own outlines still follow the pointer
      for (const ev of ["pointermove", "pointerover", "pointerenter", "mouseover", "mousemove", "mouseenter", "wheel", "keydown", "keyup", "input"])
        stage.addEventListener(
          ev,
          (e) => {
            // the layout's own grips (dragged columns, rows) and controls meant for the editor keep working
            const path = e.composedPath();
            if (!this._lock || viewSwitch(path) || ((ev === "wheel" || ev === "pointermove") && scrollingStrip(path)) || path.some((n) => n instanceof Element && (n.classList.contains("grid-grip") || n.classList.contains("flex-grip") || n.hasAttribute("data-studio-live")))) return;
            if (ev === "pointermove") this._onPreviewMove(e as PointerEvent);
            e.stopPropagation();
          },
          { capture: true },
        );
      stage.addEventListener("pointerleave", (e) => {
        // onto the card's own trash button: keep the card highlighted
        const to = (e as PointerEvent).relatedTarget as Element | null;
        if (to?.closest?.(".trash, .pvmenu")) return;
        this._hover = undefined;
      });
      window.addEventListener("keydown", (e) => {
        // the editor of one's own house lies over the studio: its keys are its own
        if (document.querySelector("glass-house-editor")) return;
        const typing = (e.composedPath()[0] as HTMLElement)?.matches?.("input, textarea, [contenteditable]");
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z" && !typing && this.isConnected) {
          e.preventDefault();
          e.stopPropagation();
          if (e.shiftKey) this._redo();
          else this._undo();
          return;
        }
        if (e.key === "Escape" && this._gallery) {
          e.preventDefault();
          e.stopPropagation();
          this._gallery = false;
          return;
        }
        if (e.key === "Escape" && (this._addAt || this._del || this._menu || this._opening)) {
          // only the pop-over closes: the dialog's own Escape (closing the editor) must not follow
          e.preventDefault();
          e.stopPropagation();
          this._addAt = undefined;
          this._del = undefined;
          this._menu = undefined;
          this._opening = false;
          return;
        }
        if (e.key === "Escape" && (this._marks?.length > 1 || this._marking) && !this._pdrag && !typing && this.isConnected) {
          e.preventDefault();
          e.stopPropagation();
          this._endMarks();
          return;
        }
        // the shown pop-up, not the studio around it
        if (e.key === "Escape" && this._popOpen && !this._sideOpen && !this._pdrag && !typing && this.isConnected) {
          e.preventDefault();
          e.stopPropagation();
          this._closePopup();
          return;
        }
        // several cards picked: the same keys for all of them
        if (!typing && this.isConnected && this._marks?.length > 1) {
          const mod = e.metaKey || e.ctrlKey;
          const key = e.key.toLowerCase();
          const act = this._markActions().find((a) => (mod ? a.k === key : a.danger && (e.key === "Delete" || e.key === "Backspace")));
          if (act) {
            e.preventDefault();
            e.stopPropagation();
            act.run();
            return;
          }
        }
        // the picked card: Del removes, ⌘D duplicates, ⌘C / ⌘X / ⌘V copy, cut and paste after it
        if (!typing && this.isConnected && this._sel.length && typeof this._sel[this._sel.length - 1] === "number") {
          const mod = e.metaKey || e.ctrlKey;
          const key = e.key.toLowerCase();
          const label = e.key === "Delete" || e.key === "Backspace" ? "Remove" : mod && key === "d" ? "Duplicate" : mod && key === "c" ? "Copy" : mod && key === "x" ? "Cut" : mod && key === "v" ? "Paste after" : e.key === "F2" ? "Rename…" : "";
          const act = label && this._actions(this._sel).find((a) => a.label === label && !a.disabled);
          if (act) {
            e.preventDefault();
            e.stopPropagation();
            act.run();
            return;
          }
        }
        if (e.key !== "Escape" || !this._pdrag) return;
        e.stopPropagation();
        this._press = undefined;
        this._pdrag = undefined;
        this._target = undefined;
      }, { capture: true });
    }
    const d = this._dash as any;
    if (d.previewBackground !== this._pvBg || d.previewDark !== this._pvDark || d.previewWeather !== this._pvWeather) {
      d.previewWeather = this._pvWeather;
      d.previewBackground = this._pvBg;
      d.previewDark = this._pvDark;
      d.requestUpdate();
    }
    const key = this._fast ? "fast" : "glass";
    if (this._shown === this._config && this._shownKey === key) return;
    const reopen = this._popOpen;
    const flipped = this._shownKey !== key;
    this._shown = this._config;
    this._shownKey = key;
    // the cards take a few frames to settle in their new places: the outlines follow them there
    this._settleBox();
    this._dash!.hass = this.hass;
    try {
      // fast: no blur anywhere in the preview – it is what makes big dashboards slow to redraw.
      // Every glass surface scales its blur by --glass-blur-scale, so the look stays the same.
      this._dash!.style.setProperty("--glass-blur-scale", this._fast ? "0" : "1");
      // the WebGL bars over room photos don't blur by CSS: they step back to their CSS glass
      this._dash!.toggleAttribute("glass-fast", this._fast);
      // only when fast mode flips: it re-renders every room card (photo bars), not just the changed one
      if (flipped) LiquidController.refreshPreview();
      this._applyGlass();
      this._dash!.setConfig(this._main());
      if (reopen) requestAnimationFrame(() => this._popOpen === reopen && this._showPopup(reopen));
      const side = this._sideOpen;
      if (side) requestAnimationFrame(() => this._sideOpen === side && this._showSidebar(side));
    } catch (err) {
      console.warn("glass-studio: preview", err);
    }
  }

  protected override updated() {
    this._noteHouse();
    this._fitBar();
    this._tipRenew();
    this._syncDemo();
    this._panCheck();
    if (!this._demoChecked && this.hass?.user?.is_admin && typeof (this.hass as any).callWS === "function") {
      this._demoChecked = true;
      void this._checkDemo();
      if (this.haDialog) void listDashboards(this.hass as any).then((l) => (this._dashList ??= l), () => undefined);
      void dropOldBackups(this.hass as any);
    }
    this._mountPreview();
    // a new pick (in the tree, the preview or the schematic): show it in the other two
    if (this._sel !== this._selShown) {
      this._selShown = this._sel;
      const pop = this._popOfSel(this._sel);
      const turned = this._pageOfSel(this._sel);
      if (pop && (pop !== this._popOpen || turned)) this._showPopup(pop);
      else if (!pop && this._popOpen && this._sel.length && !this._keepPop) this._closePopup();
      this._keepPop = false;
      // a card's sidebar or one of its rows: the sidebar open over the preview
      const side = this._sbCardOf(this._sel);
      if (side) this._showSidebar(side);
      else if (this._sideOpen) this._closeSidebar();
      this._showRoomOf(this._sel);
      this._revealSel();
      // the YAML open: on the picked card's
      if (this._wide && this._wide !== "card" && this._yamlScopes().card) this._wide = "card";
    } else requestAnimationFrame(() => this._placeSelBox());
    if (this._sideOpen) requestAnimationFrame(() => this._sbTheme());
    this._fitAddPop();
    void this._loadSources();
    if (this._dashEditor && (this._dashEditor as any)._studioCfg !== this._dashView()) {
      (this._dashEditor as any)._studioCfg = this._dashView();
      const saved = this._past[0] ?? this._main();
      (this._dashEditor as any).savedConfig = phoneScope() ? phoneView(saved, true) : saved;
      this._dashEditor.hass = this._cardHass;
      this._dashEditor.lovelace = this.lovelace;
      this._dashEditor.setConfig(this._dashView());
    }
  }

  /* ── several cards at once: ticked in the structure ─────────────────────── */

  /** The cards picked together (their paths); the last one is the picked card. */
  declare _marks: Path[];
  /** The structure's "Select": a click ticks a card instead of picking it. */
  declare _marking: boolean;
  private _markSel?: Path;
  private _markCfg?: Cfg;

  private _setMarks(marks: Path[]) {
    this._marks = marks;
    this._sel = marks[marks.length - 1] ?? [];
    this._markSel = this._sel;
    this._markCfg = this._config;
  }

  private _startMarks() {
    this._marking = true;
    this._setMarks(isCard(this._sel) && !this._sbCardOf(this._sel) ? [this._sel] : []);
  }

  private _endMarks() {
    this._marking = false;
    this._marks = [];
  }

  /** What is ticked so far – with nothing ticked, the picked card counts. */
  private _marked(): Path[] {
    if (this._marks?.length) return this._marks;
    return !this._marking && isCard(this._sel) && !this._sbCardOf(this._sel) ? [this._sel] : [];
  }

  private _mark(path: Path) {
    const now = this._marked();
    this._setMarks(now.some((p) => same(p, path)) ? now.filter((p) => !same(p, path)) : [...now, path]);
  }

  /** Shift + click: every card between the picked one and this one, as the structure shows them. */
  private _markTo(path: Path) {
    const now = this._marked();
    const rows = [...this.renderRoot.querySelectorAll<HTMLElement>(".tree .node[data-path]")].map((r) => JSON.parse(r.dataset.path!) as Path);
    const from = rows.findIndex((p) => now.length && same(p, now[now.length - 1]));
    const to = rows.findIndex((p) => same(p, path));
    if (from < 0 || to < 0) return this._mark(path);
    const span = rows.slice(Math.min(from, to), Math.max(from, to) + 1).filter((p) => isCard(p) && !same(p, path) && !now.some((m) => same(m, p)));
    this._setMarks([...now.filter((p) => !same(p, path)), ...span, path]);
  }

  /** The ticked cards in the dashboard's order; one inside another ticked card comes with it. */
  private _markPaths(): Path[] {
    const areas = this._areas().map((a) => a.path);
    const area = (p: Path) => {
      const i = areas.findIndex((a) => within(p, a));
      return i < 0 ? areas.length : i;
    };
    const order = (a: Path, b: Path) => {
      const d = area(a) - area(b);
      if (d) return d;
      for (let i = 0; i < Math.min(a.length, b.length); i++) {
        if (a[i] === b[i]) continue;
        return typeof a[i] === "number" && typeof b[i] === "number" ? (a[i] as number) - (b[i] as number) : String(a[i]).localeCompare(String(b[i]));
      }
      return a.length - b.length;
    };
    const all = this._marks ?? [];
    return all.filter((p) => get(this._config, p) && !all.some((q) => !same(p, q) && within(p, q))).sort(order);
  }

  /** What the ticked cards can do together – each one step for Undo. */
  private _markActions(): { icon: string; label: string; key: string; k?: string; run: () => void; danger?: boolean }[] {
    const paths = this._markPaths();
    const cards = () => paths.map((p) => get(this._config, p) as Cfg);
    // from the last one back: the places of the others stay true
    const each = (run: (list: Cfg[], i: number) => void) => {
      const root = this._draft(...paths.map((p) => p.slice(0, -1)));
      for (const p of [...paths].reverse()) run(get(root, p.slice(0, -1)) as Cfg[], p[p.length - 1] as number);
      this._set(root);
    };
    const remove = () => {
      each((list, i) => list.splice(i, 1));
      this._endMarks();
      this._sel = paths[0].slice(0, -1);
    };
    return [
      { icon: "mdi:content-copy", label: "Copy", key: "⌘C", k: "c", run: () => setClip(cards()) },
      {
        icon: "mdi:content-cut",
        label: "Cut",
        key: "⌘X",
        k: "x",
        run: () => {
          setClip(cards(), true);
          remove();
        },
      },
      {
        icon: "mdi:content-duplicate",
        label: "Duplicate",
        key: "⌘D",
        k: "d",
        run: () => {
          each((list, i) => list.splice(i + 1, 0, structuredClone(list[i])));
          this._endMarks();
          this._sel = paths[0];
        },
      },
      { icon: "mdi:delete-outline", label: "Remove", key: "Del", run: remove, danger: true },
    ];
  }

  /** The settings' place while several cards are picked: which ones, and what to do with them. */
  private _marksPane() {
    const paths = this._markPaths();
    return html`<div class="pane-title"><span class="pt-name">${t("Cards picked: {n}", { n: paths.length })}</span></div>
      <div class="marks">
        ${paths.map((p) => {
          const c = get(this._config, p) as Cfg;
          const d = describeCard(c);
          const [name, sub] = rowText(c, d);
          return html`<div><ha-icon .icon=${d.icon}></ha-icon><span class="label"><b>${name}</b>${sub ? html`<small>${sub}</small>` : nothing}</span></div>`;
        })}
      </div>
      <div class="mark-acts">
        ${this._markActions().map(
          (a) => html`<button class=${a.danger ? "warn" : ""} @click=${() => a.run()}><ha-icon .icon=${a.icon}></ha-icon><span>${t(a.label)}</span><kbd>${a.key}</kbd></button>`,
        )}
      </div>
      ${getClip() ? html`<div class="hint">${t("To paste, pick a card or an area – on another dashboard too.")}</div>` : nothing}
      <button class="link" @click=${() => this._endMarks()}>${t("Clear selection")}</button>`;
  }

  /* ── a card's name in the Studio (`studio_name`): the dashboard never shows it ── */

  declare _rename: boolean;
  private _renameOf?: Path;

  private _startRename(path: Path) {
    this._endMarks();
    this._wide = undefined;
    this._hideInspector = false;
    this._sel = this._renameOf = path;
    this._rename = true;
    void this.updateComplete.then(() => {
      const el = this.renderRoot.querySelector<HTMLInputElement>(".rename input");
      el?.focus();
      el?.select();
    });
  }

  private _renameBox(card: Cfg, sel: Path) {
    const save = (v: string) => {
      if (!this._rename) return;
      this._rename = false;
      if (v.trim() !== String(card.studio_name ?? "")) this._set(this._with(sel, withStudioName(card, v)));
    };
    return html`<div class="rename">
      <input
        maxlength="60"
        placeholder=${rowText(bareCard(card))[0]}
        aria-label=${t("Name in the Studio")}
        .value=${String(card.studio_name ?? "")}
        @keydown=${(e: KeyboardEvent) => {
          e.stopPropagation();
          if (e.key === "Enter") save((e.target as HTMLInputElement).value);
          else if (e.key === "Escape") {
            e.preventDefault();
            this._rename = false;
          }
        }}
        @blur=${(e: Event) => save((e.target as HTMLInputElement).value)}
      />
      <div class="hint">${t("A name for the Studio only, to find the card when copying. The dashboard doesn't show it; leave it empty for none.")}</div>
    </div>`;
  }

  /* ── card actions: one menu for the tree, the schematic and the preview ─── */

  /** The "⋮" menu of a card, at a viewport point (the button that opened it). */
  /** The list of dashboards under the folder is open. */
  declare _opening?: boolean;
  declare _menu?: { path: Path; x: number; y: number; button?: number };

  /** What one can do with the card at `path` (also the keyboard shortcuts). */
  private _actions(path: Path): { icon: string; label: string; key?: string; run: () => void; disabled?: boolean; danger?: boolean }[] {
    const side = this._sbCardOf(path);
    if (side && path[path.length - 1] === "__panel") {
      const add = { icon: "mdi:plus", label: "Add a row", run: () => this._sbAddBelowTop(side) };
      return [...this._sbPartMoves(side, path), ...this._actionsTop(side, add)];
    }
    if (side && path[path.length - 1] !== "__sidebar" && typeof path[path.length - 1] !== "number") {
      const list = String(path[path.length - 1]);
      return [
        ...this._sbPartMoves(side, path),
        { icon: "mdi:plus", label: "Add a row", run: () => this._sbAddAt(path, ((get(this._config, path) ?? []) as unknown[]).length) },
        { icon: "mdi:delete-outline", label: "Remove", key: "Del", danger: true, run: () => this._sbRemoveGroup(side, list) },
      ];
    }
    return this._actionsRest(path, side);
  }

  /** The menu of a sidebar's own part on top: a new row under it, removed / hidden where it can be. */
  private _actionsTop(side: Path, add: { icon: string; label: string; run: () => void }): { icon: string; label: string; key?: string; run: () => void; disabled?: boolean; danger?: boolean }[] {
    if ((get(this._config, side) as Cfg | undefined)?.panel) return [add, { icon: "mdi:delete-outline", label: "Remove", key: "Del", danger: true, run: () => this._sbRemoveGroup(side, "__panel") }];
    // a glass card's own part (Air's details, a light's settings): hidden, the rows under it stay
    if (this._sbOwnTop(side)) return [add, { icon: "mdi:delete-outline", label: "Remove", key: "Del", danger: true, run: () => this._sbSetOwn(side, false) }];
    return [add];
  }

  /** A sidebar's row or card (moved along its own list), else a card of the dashboard. */
  private _actionsRest(path: Path, side: Path | undefined) {
    if (side && path[path.length - 1] !== "__sidebar") {
      const keep = new Set(["Move up", "Move down", "Duplicate", "Remove"]);
      return this._cardActions(path).filter((a) => keep.has(a.label));
    }
    return this._cardActions(path);
  }

  private _cardActions(path: Path): { icon: string; label: string; key?: string; run: () => void; disabled?: boolean; danger?: boolean }[] {
    const card = get(this._config, path) as Cfg | undefined;
    if (!card || typeof path[path.length - 1] !== "number") return [];
    const list = path.slice(0, -1);
    const i = path[path.length - 1] as number;
    const n = ((get(this._config, list) as Cfg[] | undefined) ?? []).length;
    const clip = getClip();
    const lookClip = getLookClip();
    const look = lookSchemaFor(card, this._cardHass);
    const k = kids(card);
    // for the phone alone: its neighbours as they show there
    const seen = this._phoneOrder(path) ? this._inOrder((get(this._config, list) as Cfg[]).filter((c) => shownOn(c, "mobile"))) : undefined;
    const at = seen?.indexOf(card) ?? -1;
    const step = (d: 1 | -1) => {
      if (!seen || at < 0) return this._move(path, list, d < 0 ? i - 1 : i + 2);
      this._sel = path;
      this._reorder(list, seen[at + d], d > 0, true);
    };
    const remove = () => {
      this._set(this._with(path, undefined));
      if (within(this._sel, path)) this._sel = n > 1 ? [...list, Math.min(i, n - 2)] : list;
    };
    const paste = (into: Path, at?: number) => {
      if (clip) this._pasteClip(into, at);
    };
    return [
      { icon: "mdi:arrow-up", label: "Move up", run: () => step(-1), disabled: at < 0 ? i === 0 : at === 0 },
      { icon: "mdi:arrow-down", label: "Move down", run: () => step(1), disabled: at < 0 ? i >= n - 1 : at >= seen!.length - 1 },
      { icon: "mdi:rename-outline", label: "Rename…", key: "F2", run: () => this._startRename(path) },
      { icon: "mdi:content-duplicate", label: "Duplicate", key: "⌘D", run: () => this._insert(list, structuredClone(card), i + 1) },
      { icon: "mdi:content-copy", label: "Copy", key: "⌘C", run: () => setClip([card]) },
      {
        icon: "mdi:content-cut",
        label: "Cut",
        key: "⌘X",
        run: () => {
          setClip([card], true);
          remove();
        },
      },
      ...(clip ? [{ icon: "mdi:content-paste", label: "Paste after", key: "⌘V", run: () => paste(list, i + 1) }] : []),
      // its look: materials, colours, fonts and icons – no entities (see look-clip)
      ...(look ? [{ icon: "mdi:palette-swatch-outline", label: "Copy card look", run: () => setLookClip({ kind: "card", title: describeCard(card).title, items: copyLook(look, card) }) }] : []),
      ...(look && lookClip && JSON.stringify(pasteCardLook(card, look, lookClip)) !== JSON.stringify(card)
        ? [{ icon: "mdi:format-paint", label: lookClip.kind === "card" ? "Paste look" : "Paste look on every part", run: () => this._writeCard(path, pasteCardLook(this._viewOf(path, card), look, lookClip)) }]
        : []),
      ...(clip && k ? [{ icon: "mdi:tray-arrow-down", label: "Paste into", run: () => paste([...path, ...k.at]) }] : []),
      // in a paged panel: this card starts a page of its own (or not any more)
      ...((() => {
        const parent = get(this._config, list.slice(0, -1)) as Cfg | undefined;
        return parent && (configForMode(parent as any, preview.mode) as Cfg | null)?.pages;
      })()
        ? [
            {
              icon: "mdi:format-page-break",
              label: card.view_layout?.page_break ? "Don't start a new page here" : "Start a new page here",
              run: () => {
                const vl = { ...(card.view_layout ?? {}) };
                if (vl.page_break) delete vl.page_break;
                else vl.page_break = true;
                const next = { ...card };
                if (Object.keys(vl).length) next.view_layout = vl;
                else delete next.view_layout;
                this._set(this._with(path, next));
              },
            },
          ]
        : []),
      { icon: "mdi:delete-outline", label: "Remove", key: "Del", run: remove, danger: true },
    ];
  }

  /** The "⋮" button that opens the menu for `path`. */
  private _menuBtn(path: Path, cls = "") {
    return html`<button
      class="menubtn ${cls}"
      title=${t("More actions")}
      @pointerdown=${(e: Event) => e.stopPropagation()}
      @click=${(e: Event) => {
        e.stopPropagation();
        const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
        this._menu = this._menu && same(this._menu.path, path) ? undefined : { path, x: r.right, y: r.bottom + 4 };
      }}
    >
      <ha-icon .icon=${"mdi:dots-vertical"}></ha-icon>
    </button>`;
  }

  private _menuView() {
    const m = this._menu;
    if (!m) return nothing;
    const acts = m.button !== undefined ? this._buttonActions(m.path, m.button) : this._actions(m.path).filter((a) => !a.danger);
    if (!acts.length) return nothing;
    // inside the window: right-aligned to the button, above it when there is no room below
    const h = acts.length * 36 + 12;
    const top = m.y + h > window.innerHeight - 8 ? Math.max(8, m.y - h - 40) : m.y;
    return html`<div class="ctxmenu" style="left:${Math.max(200, m.x)}px;top:${top}px" @pointerdown=${(e: Event) => e.stopPropagation()}>
      ${acts.map(
        (a) => html`<button
          class=${a.danger ? "warn" : ""}
          ?disabled=${a.disabled}
          @click=${() => {
            this._menu = undefined;
            a.run();
          }}
        >
          <ha-icon .icon=${a.icon}></ha-icon><span>${t(a.label)}</span>${a.key ? html`<kbd>${a.key}</kbd>` : nothing}
        </button>`,
      )}
    </div>`;
  }

  /* ── the picked card everywhere ─────────────────────────────────────────── */

  private _selShown?: Path;
  /** The picked card's outline in the preview (stage coordinates). */
  declare _selBox?: { x: number; y: number; w: number; h: number };

  /** The picked card's element in the preview. */
  private _selEl(): Element | undefined {
    if (!this._sel.length || !this._dash?.shadowRoot) return undefined;
    if (this._sbCardOf(this._sel)) return this._sbEl(this._sel);
    return this._elOf(this._sel);
  }

  /** A card's element in the preview, by its path. */
  private _elOf(path: Path): Element | undefined {
    if (!path.length || !this._dash?.shadowRoot) return undefined;
    const walk = (root: ShadowRoot | Element): Element | undefined => {
      for (const el of root.querySelectorAll("*")) {
        if (cardSource.has(el)) {
          const p = this._find(cardSource.get(el) as Cfg, el);
          if (p && same(p, path)) return el;
        }
        if (el.shadowRoot) {
          const hit = walk(el.shadowRoot);
          if (hit) return hit;
        }
      }
      return undefined;
    };
    return walk(this._dash.shadowRoot);
  }

  /** Opens the tree down to the picked card and scrolls it into view in the tree, the preview and the schematic. */
  /** A room picked in a grouped dock: its branch of the tree (and the branches above it) opened, scrolled to and lit. */
  private _revealRoom(group: string, id: string) {
    const tail = `#${group}:${id}`;
    if (this._collapsed?.size) {
      const next = new Set(this._collapsed);
      // the branches down to the room's cards: found in the config (they may never have been drawn)
      const walk = (o: unknown, at: Path) => {
        if (!o || typeof o !== "object") return;
        if (Array.isArray(o)) return o.forEach((x, i) => walk(x, [...at, i]));
        const r = roomOf(o as Cfg);
        if (r && r.group === group && r.id === id) {
          for (let n = 1; n < at.length; n++) next.delete(JSON.stringify(at.slice(0, n)));
          next.delete(`${JSON.stringify(at.slice(0, -1))}${tail}`);
        }
        for (const [k, v] of Object.entries(o)) if (k !== "__sources" && v && typeof v === "object") walk(v, [...at, k]);
      };
      walk(this._config, []);
      for (const k of this._collapsed) {
        if (!k.endsWith(tail)) continue;
        next.delete(k);
        const path = JSON.parse(k.slice(0, -tail.length)) as Path;
        for (let n = 1; n <= path.length; n++) next.delete(JSON.stringify(path.slice(0, n)));
      }
      if (next.size !== this._collapsed.size) this._collapsed = next;
    }
    this._flashRow(`.left .node[data-room="${CSS.escape(`${group}:${id}`)}"]`);
  }

  /** The tree's row matched by `sel` brought into sight (when out of it) and lit for a moment. */
  private _flashRow(sel: string) {
    this.requestUpdate();
    void this.updateComplete.then(() =>
      requestAnimationFrame(() => {
        const node = this.renderRoot.querySelector<HTMLElement>(sel);
        const pane = node?.closest<HTMLElement>(".left");
        if (!node || !pane) return;
        const r = node.getBoundingClientRect();
        const v = pane.getBoundingClientRect();
        if (r.top < Math.max(v.top, 0) || r.bottom > Math.min(v.bottom, window.innerHeight)) node.scrollIntoView({ block: "center", inline: "nearest", behavior: "smooth" });
        node.classList.remove("flash");
        void node.offsetWidth;
        node.classList.add("flash");
      }),
    );
  }

  /** A pop-up's page picked in its dock: that page's branch of the tree opened and scrolled to. */
  private _revealPage() {
    // the branches down to the page open (the pop-up's, the page's own)
    const at = this._popAt;
    if (at && this._collapsed?.size) {
      const node = get(this._config, at) as Cfg | undefined;
      const i = node?.type === "custom:glass-popup" ? -1 : ((node?.cards ?? []) as Cfg[]).findIndex((c) => c.type === "custom:glass-popup");
      const pop: Path = i < 0 ? at : [...at, "cards", i];
      const next = new Set(this._collapsed);
      for (let n = 1; n <= pop.length; n++) next.delete(JSON.stringify(pop.slice(0, n)));
      const pc = get(this._config, pop) as Cfg | undefined;
      if (pc && hasPages(pc)) next.delete(JSON.stringify([...pop, "pages", pageOf(pc)]));
      ["bar", "pops"].forEach((k) => next.delete(k));
      if (next.size !== this._collapsed.size) this._collapsed = next;
    }
    this._flashRow(".left .branch.page > .node.shown");
  }

  private _revealSel() {
    const sel = this._sel;
    if (sel.length && this._collapsed?.size) {
      const next = new Set(this._collapsed);
      for (let i = 1; i < sel.length; i++) {
        next.delete(JSON.stringify(sel.slice(0, i)));
        // a card of a dock's room: the room's branch in the tree too
        if (typeof sel[i] === "number") {
          const r = roomOf(get(this._config, sel.slice(0, i + 1)) as Cfg | undefined);
          if (r) next.delete(`${JSON.stringify(sel.slice(0, i))}#${r.group}:${r.id}`);
        }
      }
      if (sel[0] === "overlay") ["bar", "pops"].forEach((k) => next.delete(k));
      if (next.size !== this._collapsed.size) this._collapsed = next;
    }
    requestAnimationFrame(() => {
      const key = JSON.stringify(sel);
      const near: ScrollIntoViewOptions = { block: "nearest", inline: "nearest" };
      // the tree: the pick in its middle when it is out of sight (at the very edge it is easy to miss)
      const node = [...this.renderRoot.querySelectorAll<HTMLElement>(".left .node[data-path], .left .node[data-sbpath]")].find((n) => (n.dataset.path ?? n.dataset.sbpath) === key);
      const pane = node?.closest<HTMLElement>(".left");
      if (node && pane) {
        // whichever box scrolls the tree (the pane, or the dialog around it on a small screen)
        const r = node.getBoundingClientRect();
        const v = pane.getBoundingClientRect();
        if (r.top < Math.max(v.top, 0) || r.bottom > Math.min(v.bottom, window.innerHeight)) node.scrollIntoView({ block: "center", inline: "nearest", behavior: "smooth" });
      }
      if (this._wire) [...this.renderRoot.querySelectorAll<HTMLElement>(".wire [data-path]")].find((n) => n.dataset.path === key)?.scrollIntoView(near);
      else this._selEl()?.scrollIntoView(near);
      this._placeSelBox();
    });
  }

  private _settle: number[] = [];
  private _settleBox = () => {
    this._settle.forEach(clearTimeout);
    // (tabs flow out of their dock and may fold into one button: the longest way)
    this._settle = [150, 450, 900, 1600, 2600].map((ms) => window.setTimeout(() => this.isConnected && this._placeSelBox(), ms));
  };
  /** The studio's × of the shown pop-up: beside its top right corner, over nothing of the pop-up or the docks. */
  private _placePopX() {
    const stage = this.renderRoot.querySelector<HTMLElement>("main.stage");
    const sheet = this._popOpen && !this._wire ? this._dash?.shadowRoot?.querySelector(".glass-studio-pop") : undefined;
    const b = sheet ? this._box(sheet.getBoundingClientRect()) : undefined;
    // (a pop-up as wide as the stage: on its edge, still in view)
    const at = b && stage && b.w ? { x: Math.round(Math.min(b.x + b.w + 8, stage.scrollLeft + stage.clientWidth - 32)), y: Math.round(b.y + 2) } : undefined;
    if (at?.x !== this._popX?.x || at?.y !== this._popX?.y) this._popX = at;
  }
  private _placeSelBox() {
    this._placePopX();
    const el = this._wire ? undefined : this._selEl();
    const b = el ? this._seenBox(this._rect(el)) : undefined;
    const cur = this._selBox;
    if (!b ? cur : !cur || Math.abs(b.x - cur.x) > 0.5 || Math.abs(b.y - cur.y) > 0.5 || Math.abs(b.w - cur.w) > 0.5 || Math.abs(b.h - cur.h) > 0.5) this._selBox = b;
    // the other cards picked with it
    const more = this._wire || !(this._marks?.length > 1) ? [] : this._marks.filter((p) => !same(p, this._sel)).flatMap((p) => this._seenBox(((x) => x && this._rect(x))(this._elOf(p))) ?? []);
    if (JSON.stringify(more) !== JSON.stringify(this._markBoxes ?? [])) this._markBoxes = more;
    this._placeCover();
  }
  declare _markBoxes?: { x: number; y: number; w: number; h: number }[];

  /** The open sidebar's surface (stage coordinates): the dashboard's outlines and "+" stay under it. */
  declare _cover?: { x: number; y: number; w: number; h: number };
  private _placeCover() {
    const el = this._sideOpen && !this._wire ? this._sbEl([...this._sideOpen, "__sidebar"]) : undefined;
    const b = el ? this._box(el.getBoundingClientRect()) : undefined;
    const cur = this._cover;
    if (!b ? cur : !cur || Math.abs(b.x - cur.x) > 0.5 || Math.abs(b.y - cur.y) > 0.5 || Math.abs(b.w - cur.w) > 0.5 || Math.abs(b.h - cur.h) > 0.5) this._cover = b;
  }

  /** A path in a sidebar (its rows, groups, cards – or the sidebar itself). */
  private _inSide(p: Path | undefined): boolean {
    return !!p && (!!this._sbCardOf(p) || !!this._sbCardOf([...p, 0]) || p.includes("sidebar") || p.includes("sidebar_cards"));
  }

  /** A dashboard point (the "+") under the open sidebar. */
  private _coverHides(x: number, y: number, path: Path): boolean {
    const c = this._cover;
    return !!c && !this._inSide(path) && x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h;
  }

  /** A dashboard outline at `b` with the open sidebar cut out of it. */
  private _underCover(b: { x: number; y: number; w: number; h: number }, path: Path | undefined): string {
    const c = this._cover;
    if (!c || this._inSide(path)) return "";
    const l = c.x - b.x, t = c.y - b.y, r = l + c.w, btm = t + c.h;
    if (r <= 0 || btm <= 0 || l >= b.w || t >= b.h) return "";
    return `clip-path:path(evenodd,"M-8 -8H${b.w + 8}V${b.h + 8}H-8Z M${l} ${t}H${r}V${btm}H${l}Z");`;
  }

  /* ── render ────────────────────────────────────────────────────────────── */

  /** Drag on a side panel's edge: the panel follows the pointer; the width is kept for next time. */
  private _resizePane(side: "tree" | "insp" | "yaml", e: PointerEvent) {
    if (e.button !== 0) return;
    e.preventDefault();
    const grip = e.currentTarget as HTMLElement;
    const body = grip.parentElement!;
    grip.setPointerCapture(e.pointerId);
    grip.classList.add("on");
    const x0 = e.clientX;
    const w0 = this._panes[side];
    // the preview keeps at least 360 px between the panels
    const other = side === "tree" ? (this._hideInspector ? 0 : this._panes[this._wide ? "yaml" : "insp"]) : this._hideTree ? 0 : this._panes.tree;
    const max = Math.max(PANE_MIN[side], body.clientWidth - other - 360);
    // the preview is only scaled meanwhile, and drawn anew once at the end; its outlines wait for that
    const dash = this._dash as any;
    dash?.holdPreview(true);
    body.classList.add("sizing");
    const move = (ev: PointerEvent) => {
      const dx = ev.clientX - x0;
      const w = Math.round(Math.min(max, Math.max(PANE_MIN[side], w0 + (side === "tree" ? dx : -dx))));
      this._panes[side] = w;
      // right on the columns and the edge: a variable on the body is inherited by every card in the
      // preview, and a new value restyles them all
      const tree = this._hideTree ? "" : `${this._panes.tree}px `;
      const insp = this._hideInspector ? "" : ` ${this._panes[this._wide ? "yaml" : "insp"]}px`;
      body.style.gridTemplateColumns = `${tree}minmax(0, 1fr)${insp}`;
      if (side === "tree") grip.style.left = `${w - 5}px`;
      else grip.style.right = `${w - 4}px`;
    };
    const up = () => {
      grip.removeEventListener("pointermove", move);
      grip.removeEventListener("pointerup", up);
      grip.removeEventListener("pointercancel", up);
      grip.classList.remove("on");
      body.classList.remove("sizing");
      body.style.setProperty(side === "tree" ? "--tree-w" : "--insp-w", `${this._panes[side]}px`);
      body.style.gridTemplateColumns = grip.style.left = grip.style.right = "";
      dash?.holdPreview(false);
      this._savePanes();
      this._settleBox();
      requestAnimationFrame(() => this._placeSelBox());
    };
    grip.addEventListener("pointermove", move);
    grip.addEventListener("pointerup", up);
    grip.addEventListener("pointercancel", up);
  }

  /** A line between the layout's columns / rows dragged in the preview: its own grid on a phone, else the main one. */
  private _gridResize(d: { key: "column_widths" | "row_heights"; value: string; mode: string }) {
    const c = this._config as Record<string, any>;
    if (d.mode === "mobile" && c.responsive?.mobile?.grid) {
      this._set({ ...c, responsive: { ...c.responsive, mobile: { ...c.responsive.mobile, [d.key]: d.value } } });
    } else this._set({ ...c, [d.key]: d.value });
    this.requestUpdate();
  }

  /** A line between a grid panel's columns / rows dragged in the preview: on a phone its own mobile sizes if it has them. */
  private _panelResize(d: { panel: Element; key: "column_widths" | "row_heights"; value: string; mode: string }) {
    const path = this._find(cardSource.get(d.panel) as Cfg, d.panel);
    if (!path) return;
    const card = get(this._config, path) as Cfg;
    const mob = d.mode === "mobile" ? card.responsive?.mobile : undefined;
    const own = this._phoneAt(path) || (mob && (d.key in mob || "layout" in mob || "columns" in mob || "rows" in mob));
    const next = own ? { ...card, responsive: { ...card.responsive, mobile: { ...mob, [d.key]: d.value } } } : { ...card, [d.key]: d.value };
    this._set(this._with(path, next));
    this._sel = path;
    this.requestUpdate();
  }

  /** A card's edge dragged in a line / column panel: its view_layout width / height (on a phone its own mobile one if it has it). */
  private _cardResize(d: { card: Element; key: "width" | "height"; value?: string; mode: string }) {
    const path = this._find(cardSource.get(d.card) as Cfg, d.card);
    if (!path) return;
    const card = get(this._config, path) as Cfg;
    const size = (vl: Cfg | undefined): Cfg | undefined => {
      const n = { ...(vl ?? {}) };
      if (d.value === undefined) delete n[d.key];
      else {
        n[d.key] = d.value;
        // a fixed size: no longer stretched to fill
        delete n.grow;
      }
      return Object.keys(n).length ? n : undefined;
    };
    const put = (c: Cfg, vl: Cfg | undefined): Cfg => {
      const { view_layout: _, ...rest } = c;
      return vl ? { ...rest, view_layout: vl } : rest;
    };
    const mob = d.mode === "mobile" ? card.responsive?.mobile : undefined;
    if (this._phoneAt(path)) {
      const view = this._viewOf(path, card);
      this._writeCard(path, put(view, size(view.view_layout)));
      this._sel = path;
      this.requestUpdate();
      return;
    }
    const next = mob?.view_layout ? { ...card, responsive: { ...card.responsive, mobile: put(mob, size(mob.view_layout)) } } : put(card, size(card.view_layout));
    this._set(this._with(path, next));
    this._sel = path;
    this.requestUpdate();
  }

  private _resetPane(side: "tree" | "insp" | "yaml") {
    this._panes[side] = PANE_DEFAULT[side];
    this._savePanes();
    this.requestUpdate();
  }

  private _savePanes() {
    try {
      localStorage.setItem(PANES_KEY, JSON.stringify(this._panes));
    } catch {
      /* private mode */
    }
  }

  private _device(m: (typeof DEVICE_MODES)[number]) {
    const pop = this._popOpen;
    const wasIn = pop && this._popAt && within(this._sel, this._popAt);
    setPreviewMode(m, savedSizes()[m]);
    if (pop) this._reopen(pop, !!wasIn);
    // the tree shows the device's own lists: a picked node may not exist there
    if (this._sel.length && get(this._config, this._sel) === undefined) this._sel = [];
    this.requestUpdate();
  }

  /** A screen size: mobile below the dashboard's mobile breakpoint, tablet / computer above. */
  private _setSize(w: number, h: number, name?: string) {
    w = Math.round(Math.min(3840, Math.max(240, w || 0)));
    h = Math.round(Math.min(2400, Math.max(240, h || 0)));
    const c = this._config as Record<string, any>;
    const m = w < (c.breakpoints?.mobile ?? c.breakpoint ?? 700) ? "mobile" : "tablet";
    try {
      localStorage.setItem(SIZE_KEY, JSON.stringify({ ...savedSizes(), [m]: { w, h, name } }));
    } catch {
      /* private mode */
    }
    if (m !== preview.mode) this._device(m);
    else {
      setPreviewMode(m, { w, h });
      this.requestUpdate();
    }
  }

  private _sizeBar() {
    const { w, h } = previewSize(preview.mode);
    // two devices may share a size: the one picked by name, else the first that fits
    const picked = savedSizes()[preview.mode as "mobile" | "tablet"]?.name;
    const fits = (d: (typeof DEVICES)[number]) => d.w === w && d.h === h;
    const named = DEVICES.findIndex((d) => fits(d) && d.name === picked);
    const win = windowSize();
    const isWin = picked === WINDOW && win.w === w && win.h === h;
    const hit = isWin ? -2 : named >= 0 ? named : DEVICES.findIndex(fits);
    const num = (v: number, set: (n: number) => void, title: string) =>
      html`<input type="number" title=${t(title)} .value=${String(v)} min="240" max="3840" @change=${(e: Event) => set(Number((e.target as HTMLInputElement).value))} />`;
    return html`<span class="size">
      <select
        title=${t("Device")}
        @change=${(e: Event) => {
          const v = Number((e.target as HTMLSelectElement).value);
          const d = v === -2 ? { ...windowSize(), name: WINDOW } : DEVICES[v];
          if (d) this._setSize(d.w, d.h, d.name);
        }}
      >
        <option value="-2" ?selected=${isWin}>${t(WINDOW)} (${win.w} × ${win.h})</option>
        ${DEVICES.map((d, i) => html`<option value=${i} ?selected=${i === hit}>${t(d.name)}</option>`)}
        <option value="-1" ?selected=${hit === -1} disabled>${t("Custom size")}</option>
      </select>
      ${num(w, (n) => this._setSize(n, h), "Width (px)")}<span class="x">×</span>${num(h, (n) => this._setSize(w, n), "Height (px)")}
      <button class="icon small" title=${t("Rotate")} @click=${() => this._setSize(h, w)}><ha-icon .icon=${"mdi:phone-rotate-landscape"}></ha-icon></button>
      <select
        class="zoom ${Math.abs(this._pvZoom - 1) > 0.005 ? "scaled" : ""}"
        title=${t("Preview scale – 100 % is the device's real size")}
        @change=${(e: Event) => this._setZoom((e.target as HTMLSelectElement).value)}
      >
        <option value="fit" ?selected=${this._zoomPick === undefined}>${t("Fit")} (${Math.round(this._pvZoom * 100)} %)</option>
        ${ZOOMS.map((z) => html`<option value=${z} ?selected=${this._zoomPick === z}>${Math.round(z * 100)} %</option>`)}
      </select>
    </span>`;
  }

  /** The preview's scale: a fixed one (larger than the stage scrolls), or "fit" to the width. */
  private _setZoom(v: string) {
    this._zoomPick = v === "fit" ? undefined : Number(v);
    try {
      if (this._zoomPick === undefined) localStorage.removeItem(ZOOM_KEY);
      else localStorage.setItem(ZOOM_KEY, String(this._zoomPick));
    } catch {
      /* private mode */
    }
    (this._dash as any)?.setPreviewZoom(this._zoomPick);
    this.requestUpdate();
  }

  /**
   * A glass pop-up with pages in the tree: its own cards (over every page), then each page as a branch
   * of its own with its cards – the one shown in the preview marked. A page's row shows that page.
   */
  private _pageNodes(c: Cfg, p: Path, depth: number, nodes: (list: Cfg[], path: Path, depth: number) => unknown[]) {
    const shown = pageOf(c);
    return html`${Array.isArray(c.cards) && c.cards.length ? nodes(c.cards, [...p, "cards"], depth) : nothing}
    ${(c.pages as Cfg[]).map((pg, i) => {
      const at = [...p, "pages", i];
      const key = JSON.stringify(at);
      const list = (pg.cards ?? []) as Cfg[];
      const on = i === shown;
      return html`<div class="branch page">
        <div class="node group ${on ? "shown" : ""}" style="--depth:${depth}" title=${t("Show it in the preview")} @click=${() => this._showPage(p, i)}>
          ${this._twisty(key)}
          <ha-icon .icon=${String(pg.icon ?? "mdi:book-open-page-variant-outline")}></ha-icon>
          <span class="label"><b>${String(pg.name ?? `${t("Page")} ${i + 1}`)}</b><small>${t("Page")} · ${list.length} ${t(list.length === 1 ? "card" : "cards")}</small></span>
          ${on ? html`<span class="badge">${t("Shown")}</span>` : nothing}
        </div>
        ${this._isOpen(key) ? nodes(list, [...at, "cards"], depth + 1) : nothing}
      </div>`;
    })}`;
  }

  /** A page of the glass pop-up at `p` shown in the preview: the pop-up picked (its Pages first), opened on it. */
  private _showPage(p: Path, i: number) {
    const c = get(this._config, p) as Cfg | undefined;
    if (!c || !hasPages(c)) return;
    popPage = i;
    this._index = undefined;
    focusSections("glass-popup", ["pages"]);
    const pop = this._popOfSel(p);
    if (pop && pop === this._popOpen) this._showPopup(pop);
    this._sel = p;
    this.requestUpdate();
  }

  /** A card on a pop-up's page picked (in the tree): that page shown in the preview. */
  private _pageOfSel(sel: Path) {
    for (let n = sel.length - 2; n > 0; n--) {
      if (sel[n] !== "pages" || typeof sel[n + 1] !== "number") continue;
      const c = get(this._config, sel.slice(0, n)) as Cfg | undefined;
      if (!hasPages(c as Cfg) || pageOf(c as Cfg) === sel[n + 1]) return false;
      popPage = sel[n + 1] as number;
      this._index = undefined;
      return true;
    }
    return false;
  }

  private _isOpen(key: string) {
    return !this._collapsed?.has(key);
  }

  /** Every branch the tree has drawn (its chevron's key): what "Collapse all" rolls up, the hidden ones too. */
  private _foldKeys = new Set<string>();

  /** All branches open, or all rolled up. */
  private _foldAll(close: boolean) {
    this._collapsed = close ? new Set(this._foldKeys) : new Set();
    try {
      localStorage.setItem("glass-studio-collapsed", JSON.stringify([...this._collapsed]));
    } catch {
      /* private mode: only for this session */
    }
  }

  private _toggle(key: string) {
    const next = new Set(this._collapsed ?? []);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    this._collapsed = next;
    try {
      localStorage.setItem("glass-studio-collapsed", JSON.stringify([...next]));
    } catch {
      /* private mode: only for this session */
    }
  }

  /** The chevron of a branch that can roll up; an empty slot keeps rows aligned. */
  private _twisty(key?: string) {
    if (!key) return html`<span class="tw"></span>`;
    this._foldKeys.add(key);
    const open = this._isOpen(key);
    return html`<button
      class="tw"
      title=${t(open ? "Collapse" : "Expand")}
      @pointerdown=${(e: Event) => e.stopPropagation()}
      @click=${(e: Event) => {
        e.stopPropagation();
        this._toggle(key);
      }}
    >
      ${glyph(open ? "mdi:chevron-down" : "mdi:chevron-right")}
    </button>`;
  }

  private _row(label: string, sub: string, icon: string, path: Path, depth: number, extra?: { badges?: string[]; draggable?: boolean; fold?: string }) {
    const on = same(path, this._sel);
    const isItem = typeof path[path.length - 1] === "number";
    const list = isItem ? path.slice(0, -1) : undefined;
    const i = isItem ? (path[path.length - 1] as number) : 0;
    const n = list ? ((get(this._config, list) as Cfg[] | undefined)?.length ?? 0) : 0;
    const mark = list && this._drop && same(this._drop.list, list) ? (this._drop.i === i ? "before" : this._drop.i === i + 1 && i === n - 1 ? "after" : "") : "";
    const card = isItem && !!extra?.draggable;
    const marked = card && !!this._marks?.some((p) => same(p, path));
    return html`<div
      class="node ${on || marked ? "on" : ""} ${mark} ${this._tdrag && this._inDrag(this._tdrag.path, path) ? "dragging" : ""}"
      style="--depth:${depth}"
      data-path=${JSON.stringify(path)}
      @click=${(e: MouseEvent) => {
        if (this._tclick) return;
        if (card && e.shiftKey) this._markTo(path);
        else if (card && (this._marking || e.metaKey || e.ctrlKey)) this._mark(path);
        else this._sel = path;
      }}
      @dblclick=${() => card && !this._marking && this._startRename(path)}
      @pointerdown=${(e: PointerEvent) => {
        if (!extra?.draggable || e.button !== 0) return;
        this._tpress = { path, label, x: e.clientX, y: e.clientY };
      }}
    >
      ${this._twisty(extra?.fold)}
      ${glyph(card && this._marking ? (marked ? "mdi:checkbox-marked" : "mdi:checkbox-blank-outline") : icon)}
      <span class="label"><b>${label}</b>${sub ? html`<small>${sub}</small>` : nothing}</span>
      ${(extra?.badges ?? []).map((b) => html`<span class="badge">${b}</span>`)}
      ${card && !this._marking && !(marked && this._marks.length > 1)
        ? html`<span class="rowtools">
            ${this._actions(path)
              .filter((a) => a.icon === "mdi:arrow-up" || a.icon === "mdi:arrow-down" || a.danger)
              .map(
                (a) => html`<button
                  class="menubtn ${a.danger ? "warn" : ""}"
                  title=${t(a.label)}
                  ?disabled=${a.disabled}
                  @pointerdown=${(e: Event) => e.stopPropagation()}
                  @click=${(e: Event) => {
                    e.stopPropagation();
                    a.run();
                  }}
                >
                  ${glyph(a.icon)}
                </button>`,
              )}
          </span>`
        : nothing}
    </div>`;
  }

  /* tree drag: by pointer (as in the preview), so it can show exactly where the card goes */
  private _tpress?: { path: Path; label: string; x: number; y: number };
  declare _tdrag?: { path: Path; label: string; x: number; y: number };
  private _tclick = false;

  /** The tree row under the pointer → where the dragged node would go. */
  private _treeTarget(e: PointerEvent): { list: Path; i: number; into?: boolean } | undefined {
    const from = this._tdrag!.path;
    const row = e
      .composedPath()
      .find((n) => n instanceof HTMLElement && n.classList.contains("node") && this.renderRoot.contains(n)) as HTMLElement | undefined;
    if (!row?.dataset.path) return undefined;
    const path = JSON.parse(row.dataset.path) as Path;
    const r = row.getBoundingClientRect();
    const y = (e.clientY - r.top) / r.height;
    const isItem = typeof path[path.length - 1] === "number";
    if (!path.length) return undefined; // the dashboard row
    if (!isItem) return { list: path, i: y < 0.5 ? 0 : ((get(this._config, path) as Cfg[] | undefined)?.length ?? 0) };
    if (this._inDrag(from, path)) return undefined;
    const k = kids(get(this._config, path) as Cfg);
    // the middle of a panel's row: into it, at the end
    if (k && y > 0.25 && y < 0.75) return { list: [...path, ...k.at], i: k.list.length, into: true };
    const i = path[path.length - 1] as number;
    return { list: path.slice(0, -1), i: y < 0.5 ? i : i + 1 };
  }

  private _onWinMove = (e: PointerEvent) => {
    // schematic
    const wp = this._wpress;
    if (wp && (e.buttons & 1) && (this._wdrag || Math.hypot(e.clientX - wp.x, e.clientY - wp.y) > 5)) {
      if (!this._wdrag) {
        this._wdrag = { path: wp.path, label: wp.label };
        // the copy sits next to the original, so the schematic's styles still apply to it
        const c = wp.el.cloneNode(true) as HTMLElement;
        c.classList.remove("on", "dragging");
        c.classList.add("wclone");
        c.style.width = `${wp.w}px`;
        c.style.height = `${wp.h}px`;
        // icons are set as a property (not copied by cloneNode)
        const icons = wp.el.querySelectorAll("ha-icon");
        c.querySelectorAll("ha-icon").forEach((ic, i) => ((ic as any).icon = (icons[i] as any)?.icon));
        wp.el.parentElement?.appendChild(c);
        this._wclone = c;
      }
      this._dragged = true;
      this._target = this._wireTarget(e);
      if (this._wclone) {
        this._wclone.style.left = `${e.clientX - wp.dx}px`;
        this._wclone.style.top = `${e.clientY - wp.dy}px`;
      }
      // the drop place under the copy
      const chip = this.renderRoot.querySelector<HTMLElement>(".chip");
      this._chipAt = { x: e.clientX - wp.dx - 14, y: e.clientY - wp.dy + wp.h - 2 };
      if (chip) {
        chip.style.left = `${this._chipAt.x + 14}px`;
        chip.style.top = `${this._chipAt.y + 10}px`;
      }
      this._autoScroll(e);
      return;
    }
    // tree
    const tp = this._tpress;
    if (tp && (e.buttons & 1) && (this._tdrag || Math.hypot(e.clientX - tp.x, e.clientY - tp.y) > 5)) {
      // the chip follows the pointer directly; state (a re-render) only to start the drag
      if (!this._tdrag) this._tdrag = { ...tp, x: e.clientX, y: e.clientY };
      // kept current for a re-render (a new drop place) without being a change itself
      this._tdrag.x = e.clientX;
      this._tdrag.y = e.clientY;
      const chip = this.renderRoot.querySelector<HTMLElement>(".chip");
      if (chip) {
        chip.style.left = `${e.clientX + 14}px`;
        chip.style.top = `${e.clientY + 10}px`;
      }
      // a new value only when the place changes: no re-render (flicker) on every move
      const d = this._treeTarget(e);
      const cur = this._drop;
      if (!d !== !cur || (d && cur && (!same(d.list, cur.list) || d.i !== cur.i || !!d.into !== !!cur.into))) this._drop = d;
      this._autoScroll(e);
      return;
    }
    // preview: a drag that left the preview goes on (the ghost follows), dropping there does nothing
    const p = this._press;
    if (p && this._dragged && (e.buttons & 1) && !e.composedPath().includes(this.renderRoot.querySelector(".stage")!)) {
      this._pdrag = this._box(new DOMRect(e.clientX - p.dx, e.clientY - p.dy, p.w, p.h));
      this._target = undefined;
      this._autoScroll(undefined);
    }
  };

  private _chipAt?: { x: number; y: number };

  private _onWinUp = () => {
    if (this._wdrag) {
      if (this._target) this._dropAt(this._wdrag.path, this._target);
      this._target = undefined;
      setTimeout(() => (this._dragged = false));
    }
    this._wpress = undefined;
    this._wdrag = undefined;
    this._wclone?.remove();
    this._wclone = undefined;
    if (this._tdrag) {
      if (this._drop) this._dropAt(this._tdrag.path, { list: this._drop.list, i: this._drop.i, label: "" });
      // the click that ends a drag doesn't pick the row
      this._tclick = true;
      setTimeout(() => (this._tclick = false));
    }
    this._tpress = undefined;
    this._tdrag = undefined;
    this._drop = undefined;
    // a preview drag let go outside the preview: no change
    if (this._press) {
      this._press = undefined;
      this._pdrag = undefined;
      this._target = undefined;
    }
    this._autoScroll(undefined);
  };

  /** The rooms a dock (or tabs) of the dashboard picks in `group`: their names and icons, in its order. */
  private _roomNames(group: string): { id: string; name: string; icon?: string }[] {
    const out: { id: string; name: string; icon?: string }[] = [];
    const walk = (o: any) => {
      if (!o || typeof o !== "object") return;
      if (Array.isArray(o)) return o.forEach(walk);
      if (o.group === group && Array.isArray(o.items))
        for (const it of o.items) if (it?.id !== undefined && !out.some((r) => r.id === String(it.id))) out.push({ id: String(it.id), name: it.name ?? String(it.id), icon: it.icon });
      Object.values(o).forEach(walk);
    };
    walk(this._config);
    return out;
  }

  /** The preview's paged panel showing `list` (its cards): which page each card is on – the room shown only. */
  private _pgCache = new WeakMap<Cfg[], Map<Cfg, number> | null>();
  private _pagesOf(list: Cfg[]): Map<Cfg, number> | undefined {
    const hit = this._pgCache.get(list);
    if (hit !== undefined) return hit ?? undefined;
    const res = this._pagesFound(list);
    this._pgCache.set(list, res ?? null);
    return res;
  }
  private _pagesFound(list: Cfg[]): Map<Cfg, number> | undefined {
    const root = this._dash?.shadowRoot;
    if (!root) return undefined;
    const panels: any[] = [];
    const walk = (r: ShadowRoot | Element, d: number) => {
      for (const el of r.querySelectorAll<HTMLElement>("*")) {
        if (el.localName === "glass-panel" && (el as any)._paged) panels.push(el);
        if (el.shadowRoot && d < 8) walk(el.shadowRoot, d + 1);
      }
    };
    walk(root, 0);
    const json = JSON.stringify(list);
    const p = panels.find((x) => x._config?.cards === list || JSON.stringify(x._config?.cards) === json);
    const starts: number[] | undefined = p?._starts;
    if (!p || !starts || starts.length < 2) return undefined;
    const out = new Map<Cfg, number>();
    const used = new Set<Cfg>();
    for (const el of p._children as HTMLElement[]) {
      if (!el.isConnected || !el.offsetHeight) continue;
      const raw = cardSource.get(el) as Cfg | undefined;
      const rj = raw && JSON.stringify(raw);
      const c = list.find((x) => !used.has(x) && (x === raw || JSON.stringify(x) === rj));
      if (!c) continue;
      used.add(c);
      let page = 0;
      while (page + 1 < starts.length && el.offsetTop >= starts[page + 1]) page++;
      out.set(c, page);
    }
    return out;
  }

  /** A picked card of another room (or page): the preview switches to it. */
  private _showRoomOf(path: Path) {
    const hash = this._popHashOf(path);
    const pg = hash ? this._pagePlace(hash) : undefined;
    if (pg && getSelected(pg.group) !== pg.id) setSelected(pg.group, pg.id);
    for (let i = path.length; i > 0; i--) {
      const r = roomOf(get(this._config, path.slice(0, i)) as Cfg | undefined);
      if (r && getSelected(r.group) !== r.id) setSelected(r.group, r.id);
    }
    // its page, once the room is laid out
    const card = get(this._config, path) as Cfg | undefined;
    const list = get(this._config, path.slice(0, -1)) as Cfg[] | undefined;
    if (!card || !Array.isArray(list)) return;
    setTimeout(() => {
      // laid out anew since (a card just added): not what was found before
      this._pgCache = new WeakMap();
      const page = this._pagesOf(list)?.get(card);
      if (page !== undefined && this._dash) goPage(pageScope(this._dash), page);
    }, 650);
  }

  private _tree() {
    const nodes = (list: Cfg[], path: Path, depth: number, only?: (c: Cfg) => boolean): unknown[] => {
      // cards shown by a dock's room (visibility: select): grouped by room – and by page in the room shown
      const rooms = list.map((c) => roomOf(c));
      const group = rooms.find(Boolean)?.group;
      if (!only && group && rooms.filter((r) => r?.group === group).length >= 2) {
        const names = this._roomNames(group);
        const ids = [...new Set(rooms.filter((r) => r?.group === group).map((r) => r!.id))].sort((a, b) => {
          const ia = names.findIndex((n) => n.id === a);
          const ib = names.findIndex((n) => n.id === b);
          return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib);
        });
        const shown = getSelected(group) ?? names[0]?.id;
        const pages = this._pagesOf(list);
        const rest = list.filter((_, i) => rooms[i]?.group !== group);
        return [
          ...ids.map((id) => {
            const meta = names.find((n) => n.id === id);
            const items = list.filter((_, i) => rooms[i]?.group === group && rooms[i]!.id === id);
            const key = `${JSON.stringify(path)}#${group}:${id}`;
            const on = id === shown;
            const byPage = on && pages ? [...new Set(items.map((c) => pages.get(c) ?? 0))].sort((a, b) => a - b) : [];
            return html`<div class="branch room">
              <div class="node group ${on ? "shown" : ""}" data-room=${`${group}:${id}`} style="--depth:${depth}" @click=${() => setSelected(group, id)} title=${t("Show it in the preview")}>
                ${this._twisty(key)}
                <ha-icon .icon=${meta?.icon ?? "mdi:door"}></ha-icon>
                <span class="label"><b>${meta?.name ?? id}</b><small>${items.length} ${t(items.length === 1 ? "card" : "cards")}</small></span>
                ${on ? html`<span class="badge">${t("Shown")}</span>` : nothing}
              </div>
              ${this._isOpen(key)
                ? byPage.length > 1
                  ? byPage.map(
                      (pg) => html`<div class="node group page" style="--depth:${depth + 1}" @click=${() => this._dash && goPage(pageScope(this._dash), pg)}>
                          <span class="tw"></span><ha-icon .icon=${"mdi:book-open-page-variant-outline"}></ha-icon>
                          <span class="label"><b>${t("Page")} ${pg + 1}</b></span>
                        </div>
                        ${nodes(list, path, depth + 2, (c) => items.includes(c) && (pages!.get(c) ?? 0) === pg)}`,
                    )
                  : nodes(list, path, depth + 1, (c) => items.includes(c))
                : nothing}
            </div>`;
          }),
          ...(rest.length ? nodes(list, path, depth, (c) => rest.includes(c)) : []),
        ];
      }
      return list.map((c, i) => {
        if (only && !only(c)) return nothing;
        const p = [...path, i];
        const d = describeCard(c);
        const k = kids(c);
        // the dashed frame only when dropping into the panel itself, not next to one of its cards
        const into = this._drop?.into && k && same(this._drop.list, [...p, ...k.at]) ? "into" : "";
        // its sidebar rolls up with it too: only the card in the tree, its sidebar under the chevron
        const sb = this._sbTree(c, p, depth + 1);
        const tabs = this._tabNodes(c, p, depth + 1);
        const fold = k || sb !== nothing || tabs.length ? JSON.stringify(p) : undefined;
        const open = !fold || this._isOpen(fold);
        return html`<div class="branch ${into}">
          ${this._row(...rowText(c, d), d.icon, p, depth, { badges: d.badges, draggable: true, fold })}
          ${k && open ? (hasPages(c) ? this._pageNodes(c, p, depth + 1, nodes) : nodes(k.list, [...p, ...k.at], depth + 1)) : nothing}
          ${open ? tabs : nothing} ${open ? sb : nothing}
        </div>`;
      });
    };
    return html`<div class="tree">
      <div class="tree-tools">
        <button
          class=${this._marking ? "on" : ""}
          title=${t("Pick several cards (also ⌘ / Ctrl or Shift + click)")}
          @click=${() => (this._marking ? this._endMarks() : this._startMarks())}
        >
          <ha-icon .icon=${"mdi:checkbox-multiple-marked-outline"}></ha-icon>${t("Select")}
        </button>
        <button title=${t("Expand all")} @click=${() => this._foldAll(false)}><ha-icon .icon=${"mdi:unfold-more-horizontal"}></ha-icon></button>
        <button title=${t("Collapse all")} @click=${() => this._foldAll(true)}><ha-icon .icon=${"mdi:unfold-less-horizontal"}></ha-icon></button>
      </div>
      ${this._row(t("Dashboard"), t("Layout, look, sizes"), "mdi:view-dashboard-outline", [], 0)}
      ${this._areas().map((a) => {
        if (a.name === "overlay") return nothing;
        const title = t(AREA_TITLES[a.name.replace(/^areas\./, "")]?.[0] ?? a.name.replace(/^areas\./, ""));
        const list = (get(this._config, a.path) ?? []) as Cfg[];
        return html`<div class="area">
          ${this._row(title, `${list.length} ${t(list.length === 1 ? "card" : "cards")}`, "mdi:view-grid-outline", a.path, 0, {
            badges: a.own ? [t(MODE_NAMES[preview.mode])] : [],
            fold: JSON.stringify(a.path),
          })}
          ${this._isOpen(JSON.stringify(a.path)) ? nodes(list, a.path, 1) : nothing}
        </div>`;
      })}
      ${this._overlayTree(nodes)}
    </div>`;
  }

  /** The preview's "+": cards added where it is. */
  private _addHere(cards: Cfg[]) {
    const at = this._addAt;
    if (!at || !cards.length) return;
    this._addAt = undefined;
    this._plus = undefined;
    if (at.group) this._groupAdd(at.group, cards[0]);
    else this._insert(at.list, cards[0], at.i);
    this._insertRest(cards.slice(1));
  }

  private _addPicker(list: Path) {
    const add = (cards: Cfg[]) => {
      this._picker = undefined;
      this._insert(list, cards[0]);
      this._insertRest(cards.slice(1));
    };
    return this._choices((card) => add([card]), add);
  }

  /* ── pop-ups (Bubble Card): from the overlay and from a pop-up dashboard ──── */

  /** Pop-ups of the overlay sources for the previewed device. */
  declare _srcPops: { label: string; url: string; dashboard: string; src: OverlaySource; editable: boolean; items: { hash: string; name?: string; icon?: string; card: Cfg }[] }[];
  /** The pop-up shown in the preview. */
  declare _popOpen?: string;
  /** The card whose sidebar is open over the preview (its path). */
  private _sideOpen?: Path;
  /** The sidebar's rows in the preview (glass-device-panel in studio mode). */
  private _sidePanel?: HTMLElement & { hass?: HomeAssistant; studio?: boolean; selected?: string; setConfig(c: Cfg): void };
  /** A sidebar row dragged in the tree: its card, list and index. */
  private _sbDrag?: { card: Path; list: string; i: number };
  /** The "add a row" choices shown in the sidebar's settings. */
  declare _sbAdd?: boolean;
  /** The "close the pop-up preview" button: just above the pop-up's top edge. */
  declare _popX?: { x: number; y: number };
  declare _newPop: string;
  private _srcKey?: string;

  private _sources(): (OverlaySource & { dashboard: string })[] {
    const c = this._config;
    const own = c.responsive?.[preview.mode]?.overlay_source;
    const src = own === null ? undefined : (own ?? c.overlay_source);
    // (another page of this dashboard: by its own address)
    return (src ? (Array.isArray(src) ? src : [src]) : []).flatMap((s: OverlaySource) => {
      const dashboard = s.dashboard ?? this._editedUrl();
      return dashboard ? [{ ...s, dashboard }] : [];
    });
  }

  private async _loadSources() {
    const srcs = this._sources();
    // (a page may have other pop-ups for a phone)
    const key = JSON.stringify([srcs, preview.mode]);
    if (key === this._srcKey || !this.hass) return;
    this._srcKey = key;
    const out: GlassStudio["_srcPops"] = [];
    // pop-up dashboards made in the UI open for editing here; YAML ones are only shown.
    // From HA's card dialog the dashboard it saves is left out: its Save would write its own old copy over ours.
    const here = this.standalone ? undefined : ((this.lovelace as any)?.urlPath ?? (this.haDialog && this._panel()?.lovelace?.urlPath));
    this._dashList ??= await listDashboards(this.hass as any).catch(() => []);
    const open: Record<string, Cfg> = {};
    for (const src of srcs) {
      const cards = (await overlayCards(this.hass as any, src, preview.mode).catch(() => undefined)) ?? [];
      const ui = this._dashList.find((d) => d.url === src.dashboard)?.mode === "storage" && src.dashboard !== here;
      if (ui && !this._config.__sources?.[src.dashboard]) {
        const full = await loadConfig(this.hass as any, src.dashboard).catch(() => undefined);
        if (full) {
          open[src.dashboard] = full;
          this._srcBase[src.dashboard] = JSON.stringify(full);
        }
      }
      out.push({
        label: src.dashboard === this._editedUrl() ? `${src.view ?? src.dashboard}` : `${this._titleOf(src.dashboard)}${src.view !== undefined ? ` / ${src.view}` : ""}`,
        url: `/${src.dashboard}/${src.view ?? ""}`,
        dashboard: src.dashboard,
        src,
        editable: ui && !!(open[src.dashboard] ?? this._config.__sources?.[src.dashboard]),
        items: cards.map((c) => (popupOf(c) ? { ...popupOf(c)!, card: c } : undefined)).filter(Boolean) as { hash: string; name?: string; icon?: string; card: Cfg }[],
      });
    }
    if (key !== this._srcKey) return;
    if (Object.keys(open).length) this._attachSources(open);
    this._srcPops = out;
  }

  /** Pop-up dashboards into the config (and its history, so undo keeps them) – not a change of its own. */
  private _attachSources(add: Record<string, Cfg>) {
    const put = (c: Cfg) => ({ ...c, __sources: { ...(c.__sources ?? {}), ...add } });
    this._config = put(this._config);
    this._past = this._past.map(put);
    this._future = this._future.map(put);
    this._sent = this._main();
  }

  /** The lists of the opened pop-up dashboards that hold pop-ups (only the views the source names). */
  private _srcLists(only?: OverlaySource): { url: string; list: Cfg[]; path: Path }[] {
    const out: { url: string; list: Cfg[]; path: Path }[] = [];
    for (const [url, cfg] of Object.entries((this._config.__sources ?? {}) as Record<string, Cfg>)) {
      if (only && only.dashboard !== url) continue;
      const wanted = only && (only.views ?? (only.view !== undefined ? [only.view] : undefined));
      (cfg.views ?? []).forEach((v: Cfg, vi: number) => {
        if (wanted && !wanted.some((w) => w === vi || w === v.path || w === v.title || String(w) === String(vi))) return;
        const at: Path = ["__sources", url, "views", vi, "cards"];
        if (Array.isArray(v.cards)) out.push({ url, list: v.cards, path: at });
        // a page with a glass dashboard: the pop-ups in its overlay
        (v.cards ?? []).forEach((c: Cfg, i: number) => {
          if (c?.type !== "custom:glass-dashboard") return;
          const own = Array.isArray(c.responsive?.[preview.mode]?.overlay);
          const list = overlayOf(c, preview.mode);
          if (list.length) out.push({ url, list, path: [...at, i, ...(own ? ["responsive", preview.mode] : []), "overlay"] });
        });
        if (Array.isArray(v.sections)) out.push({ url, list: v.sections, path: ["__sources", url, "views", vi, "sections"] });
      });
    }
    return out;
  }

  /** "#hash" links used anywhere but in the pop-ups themselves (dock, actions, menus). */
  private _usedLinks(): Set<string> {
    const strip = (o: any): any => {
      if (Array.isArray(o)) return o.map(strip);
      if (!o || typeof o !== "object") return o;
      if (popupOf(o)) return null;
      return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, strip(v)]));
    };
    return new Set(JSON.stringify(strip(this._main())).match(/#[A-Za-z0-9_-]+/g) ?? []);
  }

  /** What a pop-up shows: a standalone pop-up's own `cards`, or the cards after it in its stack. */
  private _popContent(card: Cfg): Cfg[] {
    // pages: its own cards on top of each, the shown page's under them
    if (hasPages(card)) return [...(card.cards ?? []), ...(card.pages[pageOf(card)]?.cards ?? [])];
    if ((card.type === "custom:bubble-card" || card.type === "custom:glass-popup") && Array.isArray(card.cards)) return card.cards;
    const list: Cfg[] = Array.isArray(card.cards) ? card.cards : [];
    const i = list.findIndex((c) => popupOf(c));
    if (i < 0) return [];
    const p = list[i];
    if (hasPages(p)) return this._popContent(p);
    return (p.type === "custom:bubble-card" || p.type === "custom:glass-popup") && Array.isArray(p.cards) ? p.cards : list.slice(i + 1);
  }

  private _popEls: ChildEl[] = [];

  /**
   * Shows a pop-up in the preview: its content drawn in a sheet over the dashboard
   * (inside it, so it gets the dashboard's look). Bubble Card opens its pop-ups from
   * the URL, which HA rewrites while editing – so the studio draws them itself.
   */
  private _showPopup(hash: string) {
    // a page of the dashboard: turned to, nothing over it
    const pg = this._pagePlace(hash);
    if (pg) {
      this._closePopup();
      return setSelected(pg.group, pg.id);
    }
    const at = this._popPath(hash);
    const card = (at ? get(this._config, at) : undefined) ?? this._srcPops?.flatMap((s) => s.items).find((p) => p.hash === hash)?.card;
    const phone = preview.mode === "mobile";
    // on a phone over its screen (the page scrolls under it), else over the dashboard
    const root = (this._dash as any)?.shadowRoot as ShadowRoot | undefined;
    const dash = (root?.querySelector(phone ? ".pv-frame.phone" : ".pv-screen") ?? root?.querySelector(".dash")) as HTMLElement | undefined;
    if (!card || !dash) return;
    const info = popupOf(card)!;
    const p = info.card;
    // the same one again (after a change): its cards are updated in place, unchanged ones kept
    let sheet = this._popOpen === hash ? dash.querySelector<HTMLElement>(":scope > .glass-studio-pop") : null;
    if (!sheet) {
      if (this._popOpen !== hash) popPage = 0;
      this._closePopup();
      sheet = document.createElement("div");
      sheet.className = "glass-studio-pop";
      // the cards in a box as tall as they are: Bubble Card stacks them, it does not stretch them
      const body = document.createElement("div");
      body.className = "pop-body";
      body.style.cssText = "display:flex;flex-direction:column;gap:14px";
      sheet.appendChild(body);
      if (getComputedStyle(dash).position === "static") dash.style.position = "relative";
      // the dashboard's (and its panels') column / row lines hidden under the pop-up, its own kept
      (this._dash as HTMLElement).style.setProperty("--glass-grips", "none");
      sheet.style.setProperty("--glass-grips", "block");
      dash.appendChild(sheet);
    }
    const body = sheet.querySelector<HTMLElement>(":scope > .pop-body")!;
    // drawn as Bubble Card draws it: from its top margin down to the bottom of the screen (a negative
    // margin only takes back the room of a hidden header – the pop-up still starts at the top),
    // width_desktop wide (540px by default; the whole screen on a phone), its own background
    // a glass-popup (cards/popup): its width and top, the window's own dark or light glass
    const glassPop = p.type === "custom:glass-popup";
    const px = (v: unknown, d: string) => (v === undefined || v === "" ? d : /^-?\d+(\.\d+)?$/.test(String(v)) ? `${v}px` : String(v));
    const top = glassPop ? px(p.top, "0px") : String((phone ? p.margin_top_mobile : p.margin_top_desktop) ?? "0px");
    const width = phone ? "100%" : `min(100%, ${glassPop ? px(p.width, "540px") : (p.width_desktop ?? "540px")})`;
    // a glass-popup's own glass: its colour's strength and its blur (background_opacity / _blur, as core/sheet)
    const ga = Math.min(100, Math.max(0, Number(p.background_opacity ?? (this._sbDark() ? 74 : 80)))) / 100;
    const bg = glassPop
      ? this._sbDark()
        ? `rgba(36, 36, 40, ${ga})`
        : `rgba(255, 255, 255, ${ga})`
      : `color-mix(in srgb, ${p.bg_color ?? "var(--card-background-color, #fff)"} ${p.bg_opacity ?? 88}%, transparent)`;
    // … and its colour (glass_tint), laid over it as the window has it: a glass of its own takes it twice (its fill and over it)
    const tc = glassPop ? tintRgb(p.glass_tint) : undefined;
    const coat = tc ? `linear-gradient(rgba(${tc.rgb}, ${tc.a}), rgba(${tc.rgb}, ${tc.a})), `.repeat(p.glass ? 2 : 1) : "";
    const blur = glassPop ? `${Number(p.background_blur ?? 30) || 0}px` : `${parseFloat(p.bg_blur ?? 10) || 0}px`;
    // fit: screen – the whole preview, over the dashboard's docks too
    const screenBox = glassPop && p.fit === "screen" && !phone ? { l: 0, t: dash.scrollTop, w: dash.offsetWidth, h: dash.clientHeight, radius: "0px", pad: undefined as string | undefined } : undefined;
    // its docks under it: the preview's bottom bar and side docks hidden while it is open
    this._dash?.toggleAttribute("pv-cover", !!screenBox);
    const fitBox = screenBox ?? (glassPop && p.fit === "dashboard" && !phone ? this._popFit(dash) : undefined);
    const r = glassPop ? px(p.radius, fitBox?.radius ?? "30px") : (p.border_radius ?? "32px");
    const place = fitBox
      ? `left:${fitBox.l}px;top:${fitBox.t}px;width:${fitBox.w}px;height:${fitBox.h}px;padding:${fitBox.pad ?? "18px"};border-radius:${r};`
      : `left:50%;top:max(0px, ${/^-?\d+$/.test(top) ? `${top}px` : top});bottom:0;transform:translateX(-50%);width:${width};padding:18px;border-radius:${r} ${r} 0 0;`;
    sheet.style.cssText =
      `position:absolute;z-index:50;${place}box-sizing:border-box;overflow:auto;scrollbar-width:none;` +
      `background:${coat}${bg};-webkit-backdrop-filter:blur(${blur});backdrop-filter:blur(${blur});` +
      `border:1px solid ${this._sbDark() ? "rgba(255,255,255,.16)" : "rgba(255,255,255,.7)"};box-shadow:0 -6px 40px rgba(0,0,0,.2);color:${glassPop ? (this._sbDark() ? "#fff" : "#1c1c1e") : "var(--primary-text-color)"}`;
    // a phone: its last card scrolls clear of the bottom dock over it
    const bar = phone && glassPop ? dash.querySelector<HTMLElement>(":scope > .pv-bar:not(.pv-top)") : null;
    if (bar) sheet.style.paddingBottom = `${18 + bar.offsetHeight}px`;
    const content = this._popContent(card);
    // a glass-popup: built as it opens on the dashboard (its column, its levels of glass – cards/popup popupBody)
    const fit = fitBox;
    const built = glassPop ? popupBody((hasPages(p) ? { ...p, cards: content } : p) as any, this._cardHass, { mode: preview.mode as any, fill: !!fit, reuse: this._popEls }) : undefined;
    const els = built?.els ?? buildChildren(content as any, this._cardHass, { nested: false, glass: "frosted", mode: preview.mode as any, reuse: this._popEls });
    if (built) {
      // its column's box takes the body's place (its style: gap, padding, align, the levels' colours)
      body.style.cssText = built.box.style.cssText;
      if (!fit) body.style.height = "";
    }
    // its header card stands above its scrolling cards on the dashboard (header_sticky), 6 px over them (core/sheet)
    if (glassPop && p.header_sticky !== false) {
      const first = (content as Cfg[])[0];
      const inPanel = first?.type !== "custom:glass-popup-header";
      const gap = parseFloat(inPanel ? String(first?.gap ?? 14) : body.style.gap) || 0;
      if (!inPanel && els[0]) els[0].style.marginBottom = "";
      sheet.style.setProperty("--glass-popup-header-gap", `${6 - gap}px`);
    }
    // its header's height and its ×'s size, as the window has them (core/sheet)
    for (const [name, v] of [["--glass-popup-header-h", p.header_height], ["--glass-popup-close", p.close_size]] as const)
      if (glassPop && v) sheet.style.setProperty(name, px(v, ""));
    // whose drawing this is: its header takes the menu lent to it, as on a phone
    (sheet as HTMLElement & { glassPopup?: object }).glassPopup = this;
    const keep = new Set<Element>(els);
    for (const n of [...body.children]) if (!keep.has(n)) n.remove();
    // Bubble's header as Bubble draws it: not when hidden (show_header: false), nor when the
    // pop-up has its own header card (name, close button) – also one nested in a panel
    if ((glassPop ? p.header !== false : p.show_header !== false) && !JSON.stringify(content).includes('"custom:glass-popup-header"')) {
      const head = document.createElement("div");
      head.className = "pop-head";
      head.style.cssText = "display:flex;align-items:center;gap:10px;font-size:20px;font-weight:600;min-height:var(--glass-popup-header-h, 0px)";
      // built from elements, not markup: the name and icon come from the dashboard's config
      const icon = document.createElement("ha-icon") as HTMLElement & { icon?: string };
      icon.icon = info.icon ?? "mdi:window-maximize";
      const name = document.createElement("span");
      name.textContent = info.name ?? hash;
      head.append(icon, name);
      body.appendChild(head);
    }
    for (const el of els) body.appendChild(el);
    if (!els.length) {
      const empty = document.createElement("div");
      empty.style.cssText = "opacity:.7;padding:30px;text-align:center;border:2px dashed rgba(127,127,127,.4);border-radius:16px";
      empty.textContent = t("This pop-up has no cards yet – add them in its settings.");
      body.appendChild(empty);
    }
    const cardHass = this._cardHass;
    if (cardHass) forward(els, cardHass);
    this._popEls = els;
    this._popOpen = hash;
    this._lendPop(hash, p);
    requestAnimationFrame(() => this._placePopX());
    this._popAt = at;
  }

  /**
   * After the device changed: the same pop-up again, as this device has it (its own view of the
   * source may still be loading – then once it is). A pick inside the old one moves to the new one.
   */
  private _reopen(hash: string, moveSel: boolean, tries = 0) {
    requestAnimationFrame(() => {
      const at = this._popPath(hash);
      const loading = this._srcKey !== JSON.stringify([this._sources(), preview.mode]) || this._sources().some((s) => !this._srcPops?.some((p) => p.dashboard === s.dashboard));
      if (!at && loading && tries < 40) return void setTimeout(() => this._reopen(hash, moveSel, tries + 1), 150);
      this._closePopup();
      if (!at && !this._srcPops?.some((s) => s.items.some((p) => p.hash === hash))) {
        if (moveSel) this._sel = [];
        return;
      }
      if (moveSel && at) this._sel = at;
      this._showPopup(hash);
    });
  }

  /**
   * A glass-popup over the dashboard (fit: dashboard) in the preview: the box of the dashboard's areas,
   * in the coordinates of the element it is drawn in, and its panel's corners and edge (as on the dashboard).
   */
  private _popFit(holder: HTMLElement): { l: number; t: number; w: number; h: number; radius?: string; pad?: string } | undefined {
    const dash = this._dash as any;
    const root = dash?.shadowRoot as ShadowRoot | undefined;
    const areas = [...(root?.querySelectorAll<HTMLElement>("section.area") ?? [])].filter((a) => !a.closest(".overlay")).map((a) => a.getBoundingClientRect()).filter((r) => r.width && r.height);
    if (!areas.length) return undefined;
    const hb = holder.getBoundingClientRect();
    const z = holder.offsetWidth ? hb.width / holder.offsetWidth : 1;
    const l = Math.min(...areas.map((r) => r.left));
    const tp = Math.min(...areas.map((r) => r.top));
    const rt = Math.max(...areas.map((r) => r.right));
    const bt = Math.min(hb.bottom, Math.max(...areas.map((r) => r.bottom)));
    const shell = dash?._areaShell?.() as { radius: string; pad: string } | undefined;
    return { l: (l - hb.left) / z, t: (tp - hb.top) / z + holder.scrollTop, w: (rt - l) / z, h: (bt - tp) / z, radius: shell?.radius, pad: shell?.pad };
  }

  /** The next pick keeps the shown pop-up open (the dock lent to it picked: its settings beside it). */
  private _keepPop = false;
  /** The gallery of dashboards to add, over the studio; its pictures by day or at night. */
  declare _gallery?: boolean;
  declare _galleryNight?: boolean;

  /** Where the open pop-up sits in the config (undefined: shown only, from a YAML dashboard). */
  declare _popAt?: Path;

  /** A pop-up's place: this dashboard's own overlay, else an opened pop-up dashboard. */
  private _popPath(hash: string): Path | undefined {
    const ov = this._areas().find((a) => a.name === "overlay");
    const local = (ov ? (get(this._config, ov.path) ?? []) : []) as Cfg[];
    const i = local.findIndex((c) => popupOf(c)?.hash === hash);
    if (ov && i >= 0) return [...ov.path, i];
    // the previewed device's sources only: a phone may take its pop-ups from another view
    for (const l of this._sources().flatMap((src) => this._srcLists(src))) {
      const j = l.list.findIndex((c) => popupOf(c)?.hash === hash);
      if (j >= 0) return [...l.path, j];
    }
    return undefined;
  }

  /** The list a pop-up's cards are in: a standalone pop-up's `cards`, else its stack's (after the pop-up card). */
  private _popList(at: Path): Path {
    const node = get(this._config, at) as Cfg;
    if (hasPages(node)) return [...at, "pages", pageOf(node), "cards"];
    if ((node?.type === "custom:bubble-card" || node?.type === "custom:glass-popup") && Array.isArray(node.cards)) return [...at, "cards"];
    const list: Cfg[] = Array.isArray(node?.cards) ? node.cards : [];
    const i = list.findIndex((c) => popupOf(c));
    const p = list[i];
    if (hasPages(p)) return [...at, "cards", i, "pages", pageOf(p), "cards"];
    return (p?.type === "custom:bubble-card" || p?.type === "custom:glass-popup") && Array.isArray(p.cards) ? [...at, "cards", i, "cards"] : [...at, "cards"];
  }

  /** The pop-up a picked node belongs to (the pop-up itself or anything in it). */
  private _popOfSel(sel: Path): string | undefined {
    const hash = this._popHashOf(sel);
    return hash && this._pagePlace(hash) ? undefined : hash;
  }
  /** The dashboard's pop-up drawn as a page of it (fit: page): what picks it. */
  private _pagePlace(hash: string): PagePlace | undefined {
    const c = this._main();
    if (this._placesOf?.c !== c || this._placesOf.mode !== preview.mode) this._placesOf = { c, mode: preview.mode, places: pagePlaces(configForMode(c as never, preview.mode) as Cfg) };
    return this._placesOf.places.get(hash);
  }
  private _placesOf?: { c: unknown; mode: string; places: Map<string, PagePlace> };
  private _popHashOf(sel: Path): string | undefined {
    const ov = this._areas().find((a) => a.name === "overlay");
    const inOverlay = ov && within(sel, ov.path) && sel.length > ov.path.length;
    const inSource = sel[0] === "__sources";
    if (!inOverlay && !inSource) return undefined;
    // the item in its list: one past the overlay, or a view's cards / sections entry
    const over = sel.indexOf("overlay");
    const n = inOverlay ? ov!.path.length + 1 : over === 6 || (over === 8 && sel[6] === "responsive") ? over + 2 : 6;
    if (sel.length < n) return undefined;
    return popupOf((get(this._config, sel.slice(0, n)) ?? {}) as Cfg)?.hash;
  }

  /** The preview's bottom dock lent to the shown pop-up, as on the dashboard: its pages (picked: that
   *  page shown and edited here), or the pop-ups of its theme (bottom_menu: popups – that one shown). */
  private _lendPop(hash: string, p: Cfg) {
    const glass = p.type === "custom:glass-popup";
    const m = glass ? popupMenu(p) : undefined;
    const own = m?.kind === "pages" || m?.kind === "dots";
    const theme = m?.kind === "popups";
    // its periods (an energy pop-up): picked here, its charts in the preview follow, as on the dashboard
    if (m?.kind === "periods") {
      const lang = language(this._cardHass as any);
      return lendDock({
        owner: this,
        studio: true,
        items: m.periods.map((k) => ({ id: k, name: kindName(k, lang) })),
        current: () => readPeriod(this._cardHass as any, m.source, m.periods).kind,
        pick: (k) => writePeriod(m.source, { kind: k as PeriodKind, offset: 0 }),
        subscribe: (cb) => onSelected(periodGroup(m.source), cb),
      });
    }
    const none = { current: () => undefined, pick: () => {}, subscribe: () => () => {} };
    if (m?.kind === "hidden") return lendDock({ owner: this, studio: true, hidden: true, items: [], ...none });
    // a group's choices (the rooms of its panels), offered by its cards in the preview
    if (m?.kind === "select") {
      const g = m.group;
      const lend = () => {
        if (this._popOpen !== hash) return;
        const items = (getOptions(g) ?? []).map((o) => ({ id: o.id, name: o.name ?? o.id }));
        const lit = () => {
          const cur = getSelected(g);
          return items.some((x) => x.id === cur) ? cur : items[0]?.id;
        };
        lendDock({
          owner: this,
          studio: true,
          hidden: items.length < 2,
          items,
          current: lit,
          pick: (v) => setSelected(g, v),
          subscribe: (f) => {
            const a = onSelected(g, f);
            const b = onOptions(g, () => lend());
            return () => (a(), b());
          },
        });
      };
      return lend();
    }
    // its own buttons (its cameras): shown, the one in force lit – a tap runs nothing in the studio
    if (m?.kind === "buttons") {
      const hass = () => this._cardHass as any;
      return lendDock({
        owner: this,
        studio: true,
        items: m.buttons.map((b, i) => ({ id: String(i), name: b.name })),
        current: () => {
          const i = hass() ? m.buttons.findIndex((b) => b.active !== undefined && evalCondition(b.active, hass())) : -1;
          return i < 0 ? undefined : String(i);
        },
        pick: () => {},
        subscribe: () => () => {},
      });
    }
    if (!own && !theme) return returnDock(this);
    const id = (h: string) => `#${String(h).replace(/^#/, "")}`;
    let cb: (() => void) | undefined;
    lendDock({
      owner: this,
      studio: true,
      dots: m?.kind === "dots" && preview.mode !== "mobile" ? id(hash) : undefined,
      items: own ? (p.pages as Cfg[]).map((pg, i) => ({ id: String(i), name: String(pg.name ?? i + 1) })) : (m!.popups as Cfg[]).map((pg) => ({ id: id(pg.hash), name: String(pg.name ?? pg.hash) })),
      current: () => (own ? String(pageOf(p)) : hash),
      pick: (v) => {
        if (own) {
          if (Number(v) === pageOf(p)) return;
          popPage = Number(v);
          // the page's cards in the tree and the preview; the pop-up itself stays picked
          this._index = undefined;
          this._showPopup(hash);
          this.requestUpdate();
          cb?.();
          this._revealPage();
        } else if (v !== hash && (this._popPath(v) || this._srcPops?.some((s) => s.items.some((x) => x.hash === v)))) {
          const at = this._popPath(v);
          if (at) this._sel = at;
          this._showPopup(v);
        }
      },
      subscribe: (f) => {
        cb = f;
        return () => (cb = undefined);
      },
    });
  }

  private _closePopup() {
    returnDock(this);
    // the dock's button that opened it: no longer lit, the page's tabs at the dock back
    if (this._popOpen)
      for (const d of this._allDocks())
        if (d._hash === this._popOpen) {
          d._hash = "";
          d.requestUpdate?.();
        }
    this._popOpen = undefined;
    this._popX = undefined;
    this._popAt = undefined;
    this._popEls = [];
    this._dash?.style.removeProperty("--glass-grips");
    this._dash?.removeAttribute("pv-cover");
    (this._dash as any)?.shadowRoot?.querySelectorAll(".glass-studio-pop").forEach((n: Element) => n.remove());
  }

  /* ── a card's sidebar (glass-appliance, glass-tile): its rows, edited over the preview ── */

  /** "Edit the sidebar" in a card's settings: its sidebar picked (open over the preview). */
  private _onEditSidebar = (e: Event) => {
    e.stopPropagation();
    const holder = this._sbCardOf(this._sel) ?? this._sbHolderOf(this._sel);
    if (holder) this._sel = [...holder, "__sidebar"];
  };

  /** The card a node belongs to when it is that card's sidebar ([…card, "__sidebar"]) or one of its rows ([…card, "pills", 2]). */
  /**
   * Where the node's sidebar rows live (its "holder") when it is a sidebar ([…holder, "__sidebar"]) or one of its rows
   * ([…holder, "pills", 2]): an appliance / a tile itself, another glass card's `sidebar` ([…card, "sidebar"]).
   */
  private _sbCardOf(sel: Path): Path | undefined {
    if (sel[sel.length - 1] === "__sidebar" || sel[sel.length - 1] === "__panel") return this._sbHolderOk(sel.slice(0, -1)) ? sel.slice(0, -1) : undefined;
    // a group of its rows (a panel of them in the sidebar): […card, "switches"]
    if (sel.length >= 2 && SB_LISTS.includes(String(sel[sel.length - 1]))) return this._sbHolderOk(sel.slice(0, -1)) ? sel.slice(0, -1) : undefined;
    if (sel.length < 3 || typeof sel[sel.length - 1] !== "number" || !SB_LISTS.includes(String(sel[sel.length - 2]))) return undefined;
    const card = sel.slice(0, -2);
    return this._sbHolderOk(card) ? card : undefined;
  }

  /** An appliance or a tile: the rows of its sidebar on the card itself. */
  private _sbCapable(c: Cfg | undefined): boolean {
    return !!c && !Array.isArray(c) && /glass-(appliance|tile)$/.test(String(c.type ?? ""));
  }

  /** A glass card that opens a sidebar of its own (`sidebar_opens`, its content in `sidebar`). */
  private _sbGeneric(c: Cfg | undefined): boolean {
    if (!c || Array.isArray(c) || this._sbCapable(c)) return false;
    const cls = customElements.get(String(c.type ?? "").replace(/^custom:/, "")) as unknown as { sidebarCapable?: boolean } | undefined;
    return !!cls?.sidebarCapable;
  }

  /** A path that holds a sidebar's rows. */
  private _sbHolderOk(h: Path): boolean {
    if (this._sbCapable(get(this._config, h) as Cfg | undefined)) return true;
    return h[h.length - 1] === "sidebar" && this._sbGeneric(get(this._config, h.slice(0, -1)) as Cfg | undefined);
  }

  /** Where a card's sidebar rows live (none: it has no sidebar). */
  /** The add modal over the sidebar, open on its cards (glass, Home Assistant, HACS – as on the dashboard). */
  private _sbAddCard(holder: Path) {
    this._showSidebar(holder);
    const sheet = this._sbEl([...holder, "__sidebar"]);
    const b = sheet ? this._box(sheet.getBoundingClientRect()) : undefined;
    this._addAt = { list: [...holder, this._sbCardsKey(holder)], i: -1, x: b ? b.x + b.w / 2 : 400, y: b ? b.y + 80 : 200 };
  }

  private _sbHolderOf(card: Path): Path | undefined {
    const c = get(this._config, card) as Cfg | undefined;
    if (this._sbCapable(c)) return card;
    return this._sbGeneric(c) ? [...card, "sidebar"] : undefined;
  }

  /** The card a sidebar's holder belongs to. */
  private _sbOwner(h: Path): Path {
    return h[h.length - 1] === "sidebar" && this._sbGeneric(get(this._config, h.slice(0, -1)) as Cfg | undefined) ? h.slice(0, -1) : h;
  }

  /** What its list of whole cards is called: a glass card's own sidebar "cards", an appliance's / a tile's "sidebar_cards". */
  private _sbCardsKey(h: Path): string {
    return same(this._sbOwner(h), h) ? "sidebar_cards" : "cards";
  }

  /** A row the template had and no entity was found for (whole cards never are). */
  private _sbMissing(list: string, row: Cfg): boolean {
    return !SB_CARDS.includes(list) && !row.entity && !row.action && !row.home_connect && !row.close && !row.open_sidebar;
  }

  /** A row's icon. */
  private _sbIcon(list: string, row: Cfg): string {
    if (SB_CARDS.includes(list)) return describeCard(row).icon;
    return row.icon ?? [...PANEL_LISTS, PROGRAMS_LIST].find((l) => l.name === list)?.icon ?? "mdi:circle-small";
  }

  /** Its rows: [list, index, row] in the order the sidebar shows them. */
  private _sbRows(c: Cfg): { list: string; i: number; row: Cfg }[] {
    const out: { list: string; i: number; row: Cfg }[] = [];
    for (const l of SB_LISTS) ((c[l] ?? []) as unknown[]).forEach((x, i) => out.push({ list: l, i, row: typeof x === "string" ? { entity: x } : (x as Cfg) }));
    return out;
  }

  /** The kind's template not laid out yet (a card written by hand): offered in its sidebar's settings. */
  private _sbTemplate(c: Cfg): boolean {
    return String(c.type).endsWith("glass-appliance") && c.sidebar !== "lists" && !!SIDEBAR_TEMPLATES[c.kind ?? ""];
  }

  /**
   * What the sidebar shows, as the dashboard shows it – and what its card on top is picked as: a card of its own or
   * the appliance's own sidebar ("__panel", one block), a Home Connect appliance's programs ("programs:0"); the rows
   * the card adds under it, each to pick.
   */
  private _sbConfig(c: Cfg): { config: Cfg; top: string } {
    const r = this._sbConfigBase(c);
    // laid out as the dashboard lays it out: its order, gap, padding, alignment
    return { ...r, config: withLayout(r.config as never, sidebarLayout(c, c.type ? "panel_" : "")) as Cfg };
  }
  private _sbConfigBase(c: Cfg): { config: Cfg; top: string } {
    const lists: Cfg = {};
    for (const l of SB_LISTS) if ((c[l] ?? []).length && l !== "programs" && !SB_CARDS.includes(l)) lists[l] = c[l];
    const kids = [...(c.cards ?? []), ...(c.sidebar_cards ?? [])];
    if (kids.length) lists.cards = kids;
    const dp = "custom:glass-device-panel";
    if (c.panel) return { config: { type: dp, card: c.panel, ...lists }, top: "__panel" };
    const appliance = String(c.type).endsWith("glass-appliance");
    if (appliance && c.sidebar === "lists") {
      const m = machineOf(this._cardHass, c as MachineConfig);
      if (m) return { config: { ...(sidebarOf(m, c) as Cfg), ...(kids.length ? { cards: kids } : {}) }, top: "programs:0" };
    }
    if (appliance) {
      // its own sidebar without the rows the card adds (those come under it, to pick)
      const own: Cfg = { ...c };
      for (const l of SB_LISTS) delete own[l];
      delete own.sidebar_cards;
      const m = machineOf(this._cardHass, own as MachineConfig);
      if (m) return { config: { type: dp, card: sidebarOf(m, own), ...lists }, top: "__panel" };
    }
    return { config: { type: dp, ...lists }, top: "programs:0" };
  }

  /** Where a sidebar's own keys sit: a glass card's in its `sidebar` (plain), an appliance's / a tile's on the card ("panel_"). */
  private _sbPre(holder: Path): string {
    return holder[holder.length - 1] === "sidebar" ? "" : "panel_";
  }

  /** Its parts top to bottom, as it shows them (its `order`, the rest after in their usual order). */
  private _sbOrder(holder: Path): string[] {
    const c = (get(this._config, holder) as Cfg | undefined) ?? {};
    const o = ((c[`${this._sbPre(holder)}order`] as string[] | undefined) ?? []).filter((k) => (SIDEBAR_PARTS as readonly string[]).includes(k));
    return [...new Set([...o, ...SIDEBAR_PARTS])];
  }

  /** The parts a sidebar shows, in its order: what the card shows by itself, each group of rows, its cards. */
  private _sbParts(holder: Path): { part: string; path: Path; label: string; sub: string; icon: string }[] {
    const c = (get(this._config, holder) as Cfg | undefined) ?? {};
    const out: { part: string; path: Path; label: string; sub: string; icon: string }[] = [];
    const n = (l: string) => ((c[l] ?? []) as unknown[]).length;
    const rows = (k: number) => `${k} ${t(k === 1 ? "row" : "rows")}`;
    for (const part of this._sbOrder(holder)) {
      if (part === "top") {
        if (this._sbHasTop(c) || this._sbOwnTop(holder))
          out.push({ part, path: [...holder, "__panel"], label: this._sbLabel([...holder, "__panel"]), sub: t(c.panel ? "A card of its own" : this._sbOwnTop(holder) ? "What the card shows by itself" : "What the appliance shows by itself"), icon: c.panel ? describeCard(c.panel).icon : "mdi:dock-right" });
        else if (this._sbConfigBase(c).top === "programs:0" && n("programs")) out.push({ part, path: [...holder, "programs", 0], label: this._sbLabel([...holder, "programs", 0]), sub: t(PROGRAMS_LIST.title), icon: PROGRAMS_LIST.icon ?? "mdi:play-box-outline" });
      } else if (part === "cards") {
        const key = this._sbCardsKey(holder);
        if (n(key)) out.push({ part, path: [...holder, key, 0], label: t("Cards"), sub: `${n(key)} ${t(n(key) === 1 ? "card" : "cards")}`, icon: "mdi:card-multiple-outline" });
      } else {
        const list = part === "selects" && !n("selects") ? "numbers" : part;
        const k = part === "selects" ? n("selects") + n("numbers") : n(list);
        const spec = PANEL_LISTS.find((l) => l.name === list);
        if (k) out.push({ part, path: [...holder, list], label: this._sbLabel([...holder, list]), sub: rows(k), icon: spec?.icon ?? "mdi:view-agenda-outline" });
      }
    }
    // the footer: always at the bottom (not in `order`)
    if (n("footer")) out.push({ part: "footer", path: [...holder, "footer"], label: this._sbLabel([...holder, "footer"]), sub: rows(n("footer")), icon: "mdi:dock-bottom" });
    return out;
  }

  /** A sidebar's own keys written (an empty value: the key removed; a glass card's `sidebar` left with nothing: gone). */
  private _sbSetKeys(holder: Path, patch: Cfg) {
    const sb: Cfg = { ...((get(this._config, holder) as Cfg | undefined) ?? {}) };
    for (const [k, v] of Object.entries(patch)) {
      if (v === undefined || v === "" || v === null || (Array.isArray(v) && !v.length)) delete sb[k];
      else sb[k] = v;
    }
    this._set(this._with(holder, Object.keys(sb).length || this._sbPre(holder) ? sb : undefined));
  }

  /** A part of the sidebar one place up / down (the parts it shows, in its `order`). */
  private _sbMovePart(holder: Path, part: string, by: number) {
    const shown = this._sbParts(holder)
      .map((x) => x.part)
      .filter((p) => p !== "footer");
    const i = shown.indexOf(part);
    const j = i + by;
    if (i < 0 || j < 0 || j >= shown.length) return;
    [shown[i], shown[j]] = [shown[j], shown[i]];
    this._sbSetKeys(holder, { [`${this._sbPre(holder)}order`]: shown });
  }

  /** The "Move up / down" of a sidebar's part (its own part, a group of rows) in the menus. */
  private _sbPartMoves(holder: Path, path: Path) {
    const parts = this._sbParts(holder);
    const i = parts.findIndex((x) => same(x.path, path) || (x.part === "selects" && same([...holder, "selects"], path)) || (x.part === "selects" && same([...holder, "numbers"], path)));
    if (i < 0 || parts.length < 2) return [];
    const part = parts[i].part;
    return [
      { icon: "mdi:arrow-up", label: "Move up", run: () => this._sbMovePart(holder, part, -1), disabled: i === 0 },
      { icon: "mdi:arrow-down", label: "Move down", run: () => this._sbMovePart(holder, part, 1), disabled: i === parts.length - 1 },
    ];
  }

  /** The appliance's own sidebar is shown on top (a card of its own, or its machine's). */
  /** A glass card with a sidebar of its own (Air's details, Lights' settings, Alarms' list): shown on top, the rows under it – as on the dashboard. */
  private _sbOwnTop(holder: Path | undefined): boolean {
    return this._sbOwnable(holder) && (get(this._config, holder!) as Cfg | undefined)?.own !== false;
  }

  /** The card has a sidebar of its own (shown, or hidden with `own: false`). */
  private _sbOwnable(holder: Path | undefined): boolean {
    if (!holder || holder[holder.length - 1] !== "sidebar") return false;
    const oc = get(this._config, holder.slice(0, -1)) as Cfg | undefined;
    const cls = oc && (customElements.get(String(oc.type ?? "").replace(/^custom:/, "")) as unknown as { hasOwnSidebar?: (c: Cfg) => boolean } | undefined);
    return !!cls?.hasOwnSidebar?.(oc!);
  }

  /** The card's own part of its sidebar shown or hidden (`own: false`); the rows under it stay. */
  private _sbSetOwn(holder: Path, show: boolean) {
    const sb: Cfg = { ...((get(this._config, holder) as Cfg | undefined) ?? {}) };
    if (show) delete sb.own;
    else sb.own = false;
    // nothing else in it: no sidebar key left behind
    this._set(this._with(holder, Object.keys(sb).length ? sb : undefined));
    this._sel = [...holder, "__sidebar"];
  }

  /** The add chooser for a new row under the part on top (as its "+"). */
  private _sbAddBelowTop(holder: Path) {
    const el = this._sbEl([...holder, "__panel"]);
    const r = el ? this._rect(el) : undefined;
    const b = r ? this._box(new DOMRect(r.left + r.width / 2, r.bottom + 4, 0, 0)) : undefined;
    this._addAt = { list: [...holder, "pills"], i: -1, x: b?.x ?? 400, y: b?.y ?? 200 };
  }

  /** What that sidebar shows by itself: made by the card in the preview (else by one made for it), kept while its config stays. */
  private _sideOwn?: { key: string; el?: HTMLElement; title?: string };
  private _sbOwnPart(owner: Path): { el?: HTMLElement; title?: string } {
    const oc = get(this._config, owner) as Cfg | undefined;
    const key = JSON.stringify([owner, oc]);
    if (this._sideOwn?.key === key) return this._sideOwn;
    type Own = { ownSidebar?: () => { title?: string; el: HTMLElement } | undefined };
    let card = this._elOf(owner) as (Element & Own) | undefined;
    if (!card?.ownSidebar && oc) {
      card = document.createElement(String(oc.type ?? "").replace(/^custom:/, "")) as unknown as Element & Own & { setConfig(c: Cfg): void; hass?: unknown };
      (card as unknown as { setConfig(c: Cfg): void }).setConfig(oc);
      (card as unknown as { hass?: unknown }).hass = this._cardHass;
    }
    const own = card?.ownSidebar?.();
    this._sideOwn = { key, el: own?.el, title: own?.title };
    return this._sideOwn;
  }

  private _sbHasTop(c: Cfg): boolean {
    return !!c.panel || (String(c.type).endsWith("glass-appliance") && c.sidebar !== "lists" && !!machineOf(this._cardHass, c as MachineConfig));
  }

  private _sbItemKey(sel: Path): string | undefined {
    return typeof sel[sel.length - 1] === "number" ? `${sel[sel.length - 2]}:${sel[sel.length - 1]}` : undefined;
  }

  /*
   * The open sidebar's rows and groups take part in the preview's editing like cards: _cards() returns them,
   * so the hover, the outline of the pick, the trash and "⋮" buttons, the "+" and dragging are the dashboard's own.
   */

  /** The open sidebar's rows / groups under the pointer, innermost first. */
  private _sbHits(e: Event): { el: Element; path: Path }[] {
    const side = this._sideOpen;
    const out: { el: Element; path: Path }[] = [];
    if (!side) return out;
    for (const n of e.composedPath()) {
      if (!(n instanceof HTMLElement)) continue;
      if (n.classList.contains("glass-studio-side")) break;
      if (n.dataset.row === "__panel") out.push({ el: n, path: [...side, "__panel"] });
      else if (n.dataset.row) {
        const [list, i] = n.dataset.row.split(":");
        out.push({ el: n, path: [...side, list, Number(i)] });
      } else if (n.dataset.group) out.push({ el: n, path: [...side, n.dataset.group] });
    }
    return out;
  }

  /** The element of a sidebar's row, group or the sidebar itself. */
  private _sbEl(sel: Path): Element | undefined {
    const sheet = (this._dash as any)?.shadowRoot?.querySelector("glass-sheet.glass-studio-side") as HTMLElement | undefined;
    const last = sel[sel.length - 1];
    if (!sheet || last === "__sidebar") return sheet?.shadowRoot?.querySelector(".sheet") ?? sheet;
    const root = this._sidePanel?.shadowRoot;
    if (!root) return undefined;
    if (last === "__panel") return root.querySelector(`[data-row="__panel"]`) ?? undefined;
    if (typeof last === "number") return root.querySelector(`[data-row="${sel[sel.length - 2]}:${last}"]`) ?? undefined;
    return root.querySelector(`[data-group="${last}"]`) ?? root.querySelector(`[data-row^="${last}:"]`)?.parentElement ?? undefined;
  }

  /** A row's / group's name, for labels. */
  private _sbLabel(path: Path): string {
    const last = path[path.length - 1];
    if (last === "__panel") {
      const c = get(this._config, path.slice(0, -1)) as Cfg | undefined;
      if (c?.panel) return describeCard(c.panel).title;
      // a glass card's own (Air's details, a light's settings): what it calls it
      return (this._sbOwnTop(path.slice(0, -1)) && this._sbOwnPart(path.slice(0, -2)).title) || t("Its own sidebar");
    }
    const listName = String(typeof last === "number" ? path[path.length - 2] : last);
    const spec = [...PANEL_LISTS, PROGRAMS_LIST].find((l) => l.name === listName);
    if (typeof last !== "number") return t(spec?.title ?? (SB_CARDS.includes(listName) ? "Cards" : listName));
    const raw = get(this._config, path) as Cfg | string | undefined;
    if (SB_CARDS.includes(listName) && raw && typeof raw === "object") return String(raw.name ?? raw.title ?? describeCard(raw).title);
    const row: Cfg = typeof raw === "string" ? { entity: raw } : (raw ?? {});
    return String(row.name ?? (row.entity ? this._cardHass?.states[row.entity]?.attributes.friendly_name ?? row.entity : t(spec?.title ?? listName)));
  }

  /** The rows of a sidebar's list as they show: their boxes, by index. */
  private _sbRects(list: Path): (DOMRect | undefined)[] {
    const root = this._sidePanel?.shadowRoot;
    const n = ((get(this._config, list) ?? []) as unknown[]).length;
    const name = String(list[list.length - 1]);
    return [...Array(n).keys()].map((i) => {
      const el = root?.querySelector(`[data-row="${name}:${i}"]`);
      return el ? el.getBoundingClientRect() : undefined;
    });
  }

  /** The "+" in a sidebar: at a row's edge along its list, or in the gaps of a group. */
  private _sbGapAt(e: PointerEvent, top: { el: Element; path: Path }): GlassStudio["_plus"] {
    const last = top.path[top.path.length - 1];
    // under the part on top: a new row (of any kind) – the way into a sidebar with no rows yet
    if (last === "__panel") {
      const r = this._rect(top.el);
      if (e.clientY < r.bottom - Math.min(16, r.height / 4)) return undefined;
      const b = this._box(new DOMRect(r.left + r.width / 2, r.bottom + 4, 0, 0))!;
      return { list: [...top.path.slice(0, -1), "pills"], i: -1, x: b.x, y: b.y };
    }
    if (typeof last !== "number") {
      const list = top.path;
      return this._gapPlus(e, list, this._sbRects(list), SB_ACROSS.includes(String(last)) ? "grid" : "column", () => this._rect(top.el));
    }
    const r = this._rect(top.el);
    const across = this._parentLayout(top.path) === "row";
    const EDGE = Math.min(16, (across ? r.width : r.height) / 3);
    const g = this._edgeAt(e, top, r);
    // across its list's axis there is no new row / column in a sidebar
    if (!g || g.group) return undefined;
    const near = across ? e.clientX < r.left + EDGE || e.clientX > r.right - EDGE : e.clientY < r.top + EDGE || e.clientY > r.bottom - EDGE;
    return near ? g : undefined;
  }

  /** Where a dragged sidebar row would go: before / after a row of its own list (null: not over the sidebar). */
  private _sbTargetAt(e: PointerEvent, from: Path, el: Element, path: Path): GlassStudio["_target"] | null {
    if (!this._sbCardOf(path)) return null;
    const list = from.slice(0, -1);
    const last = path[path.length - 1];
    // a group: between its rows (its own list only)
    if (typeof last !== "number") {
      if (!same(path, list)) return undefined;
      const g = this._gapPlus(e, list, this._sbRects(list), SB_ACROSS.includes(String(last)) ? "grid" : "column", () => this._rect(el));
      if (!g) return undefined;
      const r = this._rect(el);
      const b = this._box(r)!;
      const line = SB_ACROSS.includes(String(last)) ? { x: g.x - 2, y: g.y - 12, w: 4, h: 24 } : { x: b.x, y: g.y - 2, w: b.w, h: 4 };
      return { list, i: g.i, line, label: `${t("Into")} ${this._sbLabel(path)}` };
    }
    if (!same(path.slice(0, -1), list)) return undefined;
    const r = this._rect(el);
    const across = this._parentLayout(path) === "row";
    const after = across ? (e.clientX - r.left) / r.width > 0.5 : (e.clientY - r.top) / r.height > 0.5;
    const line = across ? this._seenBox(new DOMRect((after ? r.right : r.left) - 2, r.top, 4, r.height)) : this._seenBox(new DOMRect(r.left, (after ? r.bottom : r.top) - 2, r.width, 4));
    return { list, i: after ? last + 1 : last, line, label: `${t(after ? "After" : "Before")} ${this._sbLabel(path)}` };
  }

  /** A group of the sidebar removed: every list it shows. */
  private _sbRemoveGroup(card: Path, group: string) {
    const c = (get(this._config, card) as Cfg | undefined) ?? {};
    const next: Cfg = { ...c };
    // its own card: the appliance's own sidebar again
    if (group === "__panel") {
      delete next.panel;
      this._set(this._with(card, next));
      this._sel = [...card, "__sidebar"];
      return;
    }
    for (const l of sbGroupLists(group, c)) delete next[l];
    if (String(c.type).endsWith("glass-appliance")) next.sidebar = "lists";
    this._set(this._with(card, next));
    this._sel = [...card, "__sidebar"];
  }

  /** A new row of a sidebar's list at `i`, picked. */
  private _sbAddAt(list: Path, i: number) {
    const card = this._sbCardOf(list)!;
    const name = String(list[list.length - 1]);
    const spec = [...PANEL_LISTS, PROGRAMS_LIST].find((l) => l.name === name);
    const items = [...((get(this._config, list) ?? []) as Cfg[])];
    items.splice(i, 0, spec ? spec.create() : { entity: "" });
    this._plus = undefined;
    this._sbSet(card, name, items, [...list, i]);
  }

  /** The hover's buttons: inside its top edge, above it when it is too small to hold them. */
  private _toolsTop(b: { y: number; h: number }) {
    return b.h < 56 ? b.y - 34 : b.y + 8;
  }

  /** A dock's narrow column (its buttons, or the tabs shown at it): the "⋮" and trash stand beside it, not over its buttons. */
  private _toolsBeside(b: { w: number; h: number }, path: Path | undefined): boolean {
    if (b.w >= 80 || b.h < 56 || !path) return false;
    const c = get(this._config, path) as Cfg | undefined;
    return c?.type === "custom:glass-dock" || (c?.type === "custom:glass-tabs" && !!c.dock);
  }

  /** The right edge of a dashboard card's "⋮" and trash: left of the open sidebar when it covers them (none: no room left). */
  private _toolsRight(b: { x: number; y: number; w: number; h: number }, path: Path | undefined): number | undefined {
    if (this._toolsBeside(b, path)) {
      const stage = this.renderRoot.querySelector<HTMLElement>(".stage");
      const room = stage ? stage.scrollLeft + stage.clientWidth : Infinity;
      return b.x + b.w + 84 <= room ? b.x + b.w + 80 : b.x + 4;
    }
    const right = b.x + b.w;
    if (!this._coverHides(right - 40, this._toolsTop(b) + 16, path ?? []) && !this._coverHides(right - 76, this._toolsTop(b) + 16, path ?? [])) return right;
    const left = this._cover!.x - 4;
    return left - 80 >= b.x ? left : undefined;
  }

  /** The add modal in a sidebar: what kind of row – one of the list the "+" sits in goes right there, another at the end of its own. */
  /** The dock's "+" opened: a new page by name, or a button for a pop-up the dock has no button for yet. */
  private _dockChoices(dock: Path) {
    const d = get(this._config, dock) as Cfg;
    const linked = new Set(((d?.items ?? []) as Cfg[]).map((it) => String(it.link ?? it.tap_action?.navigation_path ?? "")));
    const clip = getButtonClip();
    const free = d?.group ? [] : this._allPops().filter((p) => !linked.has(p.hash));
    return html`<div class="hint">${t(d?.group ? "A new room in the dock: show cards in it with a condition on the dock's group (Visibility)." : "A new glass pop-up and its button in the dock.")}</div>
      <div class="newpop">
        <input
          placeholder=${t("Name, e.g. Kitchen")}
          .value=${this._newPop ?? ""}
          @input=${(e: Event) => (this._newPop = (e.target as HTMLInputElement).value)}
          @keydown=${(e: KeyboardEvent) => e.key === "Enter" && this._dockAdd(dock)}
        />
        <button class="done" ?disabled=${!(this._newPop ?? "").trim()} @click=${() => this._dockAdd(dock)}>${t("Create")}</button>
      </div>
      ${clip && buttonFits(this._dockCfg(dock), clip.item, clip.group)
        ? html`<span class="paste-row"
            ><button class="link paste" @click=${() => this._pasteDock(dock)}><ha-icon .icon=${"mdi:content-paste"}></ha-icon> ${t("Paste")}: ${buttonName(clip.item)}</button></span
          >`
        : nothing}
      ${free.length
        ? html`<div class="add-sub">${t("Or a button for a pop-up there is")}</div>
            <div class="add-list">
              ${free.map(
                (p) => html`<button class="add-item" @click=${() => this._dockAdd(dock, p)}>
                  <ha-icon .icon=${p.icon ?? "mdi:window-maximize"}></ha-icon><span>${p.name ?? p.hash}</span><code>${p.hash}</code>
                </button>`,
              )}
            </div>`
        : nothing}`;
  }

  private _sbChoices(at: NonNullable<GlassStudio["_addAt"]>) {
    const card = this._sbCardOf([...at.list, 0])!;
    const here = at.i >= 0 ? String(at.list[at.list.length - 1]) : "";
    const c = (get(this._config, card) as Cfg | undefined) ?? {};
    const key = this._sbCardsKey(card);
    const addCard = (cfg: Cfg) => {
      this._addAt = undefined;
      this._plus = undefined;
      const items = [...((c[key] ?? []) as Cfg[])];
      const i = here === key ? at.i : items.length;
      // beside tabs it belongs to the tab that is open (Placement changes it)
      const tabs = tabsAmong(items);
      const tab = tabs && (getSelected(tabsGroup(tabs), tabs.default) ?? tabs.tabs[0]?.id);
      items.splice(i, 0, tabs && tab && !cfg.visibility && cfg.type !== "custom:glass-tabs" ? withTab(cfg, tabs, String(tab)) : cfg);
      this._sbSet(card, key, items, [...card, key, i]);
    };
    if (SB_CARDS.includes(here)) return html`${this._choices((cfg) => addCard(cfg as Cfg))}`;
    const lists = [...PANEL_LISTS].sort((a, b) => (a.name === here ? -1 : b.name === here ? 1 : 0));
    return html`<div class="sbpicks">
      ${lists.map(
        (l) => html`<button
          class="sbpick"
          @click=${() => {
            this._addAt = undefined;
            this._plus = undefined;
            this._sbAddAt([...card, l.name], l.name === here ? at.i : ((c[l.name] ?? []) as unknown[]).length);
          }}
        >
          <ha-icon .icon=${l.icon ?? "mdi:plus"}></ha-icon><b>${t(l.title)}</b><small>${l.hint ? t(l.hint) : ""}</small>
        </button>`,
      )}
    </div>
    <div class="pane-title sub">${t("Or a card")}</div>
    ${this._choices((cfg) => addCard(cfg as Cfg))}`;
  }

  /**
   * The card's sidebar over the preview: the dashboard's own (glass-sheet, inline in the preview) – from the right,
   * on a phone from the bottom, by day or by night as the preview – its rows to pick, move and add as cards.
   */
  private _showSidebar(cardPath: Path) {
    const owner = this._sbOwner(cardPath);
    const oc = get(this._config, owner) as Cfg | undefined;
    const c = oc ? ((get(this._config, cardPath) as Cfg | undefined) ?? {}) : undefined;
    const phone = preview.mode === "mobile";
    const root = (this._dash as any)?.shadowRoot as ShadowRoot | undefined;
    const dash = (root?.querySelector(phone ? ".pv-frame.phone" : ".pv-screen") ?? root?.querySelector(".dash")) as HTMLElement | undefined;
    if (!c || !dash) return;
    if (this._popOpen) this._closePopup();
    const ownTop = this._sbOwnTop(cardPath);
    const own = ownTop ? this._sbOwnPart(owner) : undefined;
    const pre = this._sbPre(cardPath);
    const title = String(c[`${pre}title`] ?? (pre ? undefined : oc!.sidebar_title) ?? own?.title ?? oc!.name ?? oc!.title ?? this._cardHass?.states[oc!.entity]?.attributes.friendly_name ?? t("Sidebar"));
    const icon = c[`${pre}icon`] as string | undefined;
    let sheet = dash.querySelector<StudioSheet>(":scope > glass-sheet.glass-studio-side");
    if (!sheet || !same(this._sideOpen ?? [], cardPath)) {
      sheet?.remove();
      const panel = document.createElement("glass-device-panel") as NonNullable<GlassStudio["_sidePanel"]>;
      panel.studio = true;
      // as the card opens it: no glass of its own – the sheet is its glass – and the sheet's ink
      panel.setAttribute("glass-inherited", "");
      panel.setAttribute("glass", "none");
      panel.style.setProperty("--g-text", "inherit");
      panel.style.setProperty("--g-text-2", "inherit");
      this._sidePanel = panel;
      sheet = document.createElement("glass-sheet") as StudioSheet;
      sheet.className = "glass-studio-side";
      sheet.opts = {
        inline: true,
        side: true,
        // an empty sidebar: the one way in (with rows, a "+" at their edges adds)
        render: () => {
          const now = this._sideOpen && ((get(this._config, this._sideOpen) as Cfg | undefined) ?? {});
          const empty = !!now && !this._sbRows(now).length && !this._sbHasTop(now) && !this._sbOwnTop(this._sideOpen);
          return html`${panel}${empty
            ? html`<button
                class="side-add"
                style="width:100%;padding:12px;border-radius:18px;border:1.5px dashed color-mix(in srgb,currentColor 30%,transparent);background:none;color:inherit;font:inherit;font-size:14px;cursor:pointer"
              >
                ${t("+ Add to the sidebar")}
              </button>`
            : nothing}`;
        },
      };
      if (getComputedStyle(dash).position === "static") dash.style.position = "relative";
      dash.appendChild(sheet);
    }
    const fresh = !sheet.opts.title;
    Object.assign(sheet.opts, { title, icon, phone, dark: this._sbDark(), host: this._elOf(owner), ...SHEET_RESET, ...sidebarWindow(c, pre) });
    // the pick's outline once it has slid in
    if (fresh) setTimeout(() => this._placeSelBox(), 420);
    sheet.requestUpdate();
    const panel = this._sidePanel!;
    panel.hass = this._cardHass;
    panel.selected = this._sbItemKey(this._sel);
    const sb = this._sbConfig(c);
    (panel as unknown as { topKey?: string }).topKey = own?.el ? "__panel" : sb.top;
    (panel as unknown as { topEl?: HTMLElement }).topEl = own?.el;
    (panel as unknown as { cardsKey?: string }).cardsKey = this._sbCardsKey(cardPath);
    panel.setConfig(sb.config);
    (panel as unknown as { requestUpdate(): void }).requestUpdate();
    this._sideOpen = cardPath;
  }

  /** Night in the preview (its day / night switch, else the dashboard's own). */
  private _sbDark(): boolean {
    return this._pvDark ?? !!(this._dash as any)?.hasAttribute?.("dark");
  }

  /** The open sidebar follows the preview's day / night. */
  private _sbTheme() {
    const sheet = (this._dash as any)?.shadowRoot?.querySelector("glass-sheet.glass-studio-side") as StudioSheet | undefined;
    if (!sheet || sheet.opts.dark === this._sbDark()) return;
    sheet.opts.dark = this._sbDark();
    sheet.requestUpdate();
    (this._sidePanel as unknown as { requestUpdate?(): void })?.requestUpdate?.();
  }

  private _closeSidebar() {
    this._sideOpen = undefined;
    this._sidePanel = undefined;
    this._sideOwn = undefined;
    this._cover = undefined;
    (this._dash as any)?.shadowRoot?.querySelectorAll("glass-sheet.glass-studio-side").forEach((n: StudioSheet) => n.close());
  }

  /** Writes the card's row at `list`/`i` (undefined removes it); the pick follows. */
  private _sbSet(card: Path, list: string, rows: Cfg[], pick?: Path) {
    const c = (get(this._config, card) as Cfg | undefined) ?? {};
    const next: Cfg = { ...c, [list]: rows };
    if (!rows.length) delete next[list];
    // an appliance's rows are its whole sidebar from now on
    if (String(c.type).endsWith("glass-appliance")) next.sidebar = "lists";
    this._set(this._with(card, next));
    if (pick) this._sel = pick;
  }

  /** The tabs of a tabs card in the tree, as its editor lists them: its own – moved and removed here too – or the floors and
   *  rooms its group's panels offer. A click picks the tab in the preview and the card in the inspector. */
  private _tabNodes(card: Cfg, path: Path, depth: number): unknown[] {
    if (card.type !== "custom:glass-tabs") return [];
    const c = this._viewOf(path, card);
    const own = Array.isArray(c.tabs) && c.tabs.length > 0;
    const tabs: Cfg[] = own ? c.tabs : offeredTabs(c);
    const group = tabsGroup(c);
    const cur = getSelected(group) ?? c.default ?? tabs[0]?.id;
    const write = (next: Cfg[]) => {
      const { tabs: _was, ...rest } = c;
      this._writeCard(path, (next.length ? { ...c, tabs: next } : rest) as Cfg);
    };
    const move = (i: number, by: number) => {
      const next = [...tabs];
      next.splice(i + by, 0, ...next.splice(i, 1));
      write(next);
    };
    const tool = (icon: string, title: string, run: () => void, disabled = false, warn = false) =>
      html`<button class="menubtn ${warn ? "warn" : ""}" title=${t(title)} ?disabled=${disabled} @click=${(e: Event) => (e.stopPropagation(), run())}>${glyph(icon)}</button>`;
    return tabs.map(
      (x, i) => html`<div
        class="node sbrow tabrow"
        style="--depth:${depth}"
        title=${t("Show it in the preview")}
        @click=${() => {
          this._sel = path;
          if (x.id !== undefined) setSelected(group, String(x.id));
        }}
      >
        <span class="tw"></span>
        <ha-icon .icon=${x.icon || "mdi:tab"}></ha-icon>
        <span class="label"><b>${x.name || x.id || t("Tab")}</b></span>
        ${x.id !== undefined && x.id === cur ? html`<span class="badge">${t("Shown")}</span>` : nothing}
        ${own
          ? html`<span class="rowtools">
              ${tool("mdi:arrow-up", "Up", () => move(i, -1), i === 0)}${tool("mdi:arrow-down", "Down", () => move(i, 1), i === tabs.length - 1)}${tool("mdi:delete-outline", "Remove", () => write(tabs.filter((_, k) => k !== i)), false, true)}
            </span>`
          : nothing}
      </div>`,
    );
  }

  /** The tree's "Sidebar" branch under a card: its rows, picked, reordered by dragging, removed. */
  private _sbTree(card: Cfg, cardPath: Path, depth: number) {
    const p = this._sbHolderOf(cardPath);
    if (!p) return nothing;
    const c = (get(this._config, p) as Cfg | undefined) ?? {};
    const ownTop = this._sbOwnTop(p);
    if (!same(p, cardPath) && !card.sidebar_opens && !this._sbRows(c).length && !this._sbOwnable(p)) return nothing;
    const rows = this._sbRows(c);
    const appliance = String(c.type).endsWith("glass-appliance");
    const top = this._sbHasTop(c) || ownTop;
    if (same(p, cardPath) && !rows.length && !top && !(appliance && this._sbTemplate(c))) return nothing;
    const key = `sb:${JSON.stringify(p)}`;
    const inside = !!this._sbCardOf(this._sel) && within(this._sel, p);
    const open = inside || !!this._collapsed?.has(key);
    const missing = rows.filter((r) => this._sbMissing(r.list, r.row)).length;
    const sbPath = [...p, "__sidebar"];
    return html`<div class="branch sb">
      <div class="node ${same(this._sel, sbPath) ? "on" : ""}" style="--depth:${depth}" data-sbpath=${JSON.stringify(sbPath)} @click=${() => (this._sel = sbPath)}>
        <button
          class="tw"
          title=${t(open ? "Collapse" : "Expand")}
          @click=${(e: Event) => {
            e.stopPropagation();
            this._toggle(key);
          }}
        >
          ${glyph(open ? "mdi:chevron-down" : "mdi:chevron-right")}
        </button>
        ${glyph("mdi:dock-right")}
        <span class="label"><b>${t("Sidebar")}</b><small>${top && !rows.length ? this._sbLabel([...p, "__panel"]) : `${rows.length} ${t(rows.length === 1 ? "row" : "rows")}`}</small></span>
        ${missing ? html`<span class="badge warn">${missing} ${t("not found")}</span>` : nothing}
      </div>
      ${open
        ? this._sbTreeSeq(p, rows, top).map((x) => {
            if (x === "top")
              return html`<div class="node sbrow ${same(this._sel, [...p, "__panel"]) ? "on" : ""}" style="--depth:${depth + 1}" data-sbpath=${JSON.stringify([...p, "__panel"])} @click=${() => (this._sel = [...p, "__panel"])}>
                <span class="tw"></span>
                <ha-icon .icon=${c.panel ? describeCard(c.panel).icon : "mdi:dock-right"}></ha-icon>
                <span class="label"><b>${this._sbLabel([...p, "__panel"])}</b><small>${t(c.panel ? "A card of its own" : ownTop ? "What the card shows by itself" : "What the appliance shows by itself")}</small></span>
              </div>`;
            const { list, i, row } = x;
            const rp = [...p, list, i];
            const miss = this._sbMissing(list, row);
            const spec = [...PANEL_LISTS, PROGRAMS_LIST].find((l) => l.name === list);
            const drop = this._sbDrag && same(this._sbDrag.card, p) && this._sbDrag.list === list;
            return html`<div
              class="node sbrow ${same(this._sel, rp) ? "on" : ""}"
              style="--depth:${depth + 1}"
              data-sbpath=${JSON.stringify(rp)}
              draggable="true"
              @click=${() => (this._sel = rp)}
              @dragstart=${(e: DragEvent) => {
                this._sbDrag = { card: p, list, i };
                e.dataTransfer?.setData("text/plain", "");
              }}
              @dragend=${() => (this._sbDrag = undefined)}
              @dragover=${(e: DragEvent) => drop && e.preventDefault()}
              @drop=${(e: DragEvent) => {
                e.preventDefault();
                const d = this._sbDrag;
                this._sbDrag = undefined;
                if (!d || !drop || d.i === i) return;
                const items = [...((c[list] ?? []) as Cfg[])];
                const [moved] = items.splice(d.i, 1);
                items.splice(i, 0, moved);
                this._sbSet(p, list, items, [...p, list, i]);
              }}
            >
              <span class="tw"></span>
              <ha-icon .icon=${this._sbIcon(list, row)}></ha-icon>
              <span class="label"><b>${this._sbLabel(rp)}</b><small>${t(spec?.title ?? (SB_CARDS.includes(list) ? "Card" : list))}</small></span>
              ${miss ? html`<span class="badge warn">${t("Not found")}</span>` : nothing}
              <span class="rowtools">
                <button class="menubtn" title=${t("Up")} ?disabled=${i === 0} @click=${(e: Event) => (e.stopPropagation(), this._sbMove(p, list, i, -1))}>${glyph("mdi:arrow-up")}</button>
                <button class="menubtn" title=${t("Down")} ?disabled=${i === (c[list] ?? []).length - 1} @click=${(e: Event) => (e.stopPropagation(), this._sbMove(p, list, i, 1))}>${glyph("mdi:arrow-down")}</button>
                <button class="menubtn warn" title=${t("Remove")} @click=${(e: Event) => (e.stopPropagation(), this._sbRemove(p, list, i))}>${glyph("mdi:delete-outline")}</button>
              </span>
            </div>`;
          })
        : nothing}
    </div>`;
  }

  /** What can be added to a sidebar: a group of rows of each kind, or a card. */
  private _sbPicks(card: Path, c: Cfg) {
    return html`<div class="sbpicks">
      ${PANEL_LISTS.map(
        (l) => html`<button
          class="sbpick"
          @click=${() => {
            const items = [...((c[l.name] ?? []) as Cfg[]), l.create()];
            this._sbSet(card, l.name, items, [...card, l.name, items.length - 1]);
          }}
        >
          <ha-icon .icon=${l.icon ?? "mdi:plus"}></ha-icon><b>${t(l.title)}</b><small>${l.hint ? t(l.hint) : ""}</small>
        </button>`,
      )}
      <button class="sbpick" @click=${() => this._sbAddCard(card)}>
        <ha-icon .icon=${"mdi:card-plus-outline"}></ha-icon><b>${t("Card")}</b><small>${t("Any card – glass, Home Assistant or HACS")}</small>
      </button>
    </div>`;
  }

  /**
   * The sidebar as a panel, in sections as a panel's settings: what is in it (picked, moved, removed, added),
   * its window (title, icon, the edge it comes from), its layout (one column) and its appearance (the levels of
   * glass: the window, its cards and wells, its controls). `extra`: what goes on top of "Content" (a template).
   */
  private _sbPartsView(holder: Path, sel: Path, extra: unknown = nothing) {
    const parts = this._sbParts(holder);
    const movable = parts.filter((x) => x.part !== "footer").length;
    const pre = this._sbPre(holder);
    const c = (get(this._config, holder) as Cfg | undefined) ?? {};
    const removable = (x: { part: string; path: Path }) =>
      x.part === "top" ? this._actions(x.path).some((a) => a.danger) : x.part !== "cards";
    const remove = (x: { part: string; path: Path }) => {
      if (x.part === "top") this._actions(x.path).find((a) => a.danger)?.run();
      else this._sbRemoveGroup(holder, String(x.path[x.path.length - 1]));
    };
    const opt = (l: string[][]) => l.map(([value, label]) => ({ value, label: t(label) }));
    // one ha-form over some of the keys (prefixed for an appliance): what changed is written
    const form = (keys: string[], schema: unknown[], defaults: Cfg = {}) => {
      const data: Cfg = { ...defaults };
      for (const k of keys) if (c[pre + k] !== undefined) data[k] = c[pre + k];
      return html`<ha-form
        .hass=${this._cardHass}
        .data=${data}
        .schema=${tSchema(schema as never)}
        .computeLabel=${(x: Cfg) => (x.label ? t(String(x.label)) : "")}
        .computeHelper=${(x: Cfg) => (x.helper ? t(String(x.helper)) : "")}
        @value-changed=${(e: CustomEvent) => {
          e.stopPropagation();
          const v = e.detail.value as Cfg;
          const patch: Cfg = {};
          for (const k of keys) if (JSON.stringify(v[k]) !== JSON.stringify(data[k])) patch[pre + k] = v[k] === "" || v[k] === defaults[k] ? undefined : v[k];
          if (Object.keys(patch).length) this._sbSetKeys(holder, patch);
        }}
      ></ha-form>`;
    };
    const section = (title: string, icon: string, summary: string, body: unknown, open = false) =>
      html`<ha-expansion-panel outlined class="sbsec" .header=${t(title)} .secondary=${summary} ?expanded=${open}>
        <ha-icon slot="leading-icon" .icon=${icon}></ha-icon>
        <div class="sbsec-body">${body}</div>
      </ha-expansion-panel>`;
    // the glass of a level, as a panel's: a kind and a colour over it
    const GLASS = [
      ["liquid", "Liquid glass (WebGL)"],
      ["dark-liquid", "Dark liquid glass (WebGL, Apple Home sidebar)"],
      ["frosted", "Frosted glass"],
      ["light", "Light glass (no live blur)"],
      ["flat", "No blur"],
      ["solid", "Solid (fastest)"],
      ["home", "Home (Apple Home look)"],
      ["none", "None (no glass)"],
    ];
    const levels: [string, string, string, string, string][] = [
      ["glass", "glass_tint", "The window", "The sidebar's own glass, behind everything in it.", "Its own glass"],
      ["tile_glass", "tile_tint", "Cards and groups", "The cards in it and the boxes around groups of rows and graphs.", "On the window"],
      ["control_glass", "control_tint", "Buttons and chips", "Buttons, choices, values, switches and − / + – also in its cards.", "As they are"],
    ];
    const glassName = (v: unknown, none: string) => t(GLASS.find(([k]) => k === v)?.[1] ?? none);
    const level = ([gk, tk, title, hint, none]: [string, string, string, string, string]) => {
      const tint = c[pre + tk] as { color?: number[]; strength?: number } | undefined;
      const summary = [glassName(c[pre + gk], none), tint?.color ? `${t("color")} ${tint.strength ?? 30} %` : ""].filter(Boolean).join(" · ");
      const data: Cfg = { type: c[pre + gk] ?? "", color: tint?.color, strength: tint?.strength ?? 30 };
      // copy / paste its glass and colour – from or onto a card's part or a panel's level too
      const lvl: Cfg[] = [{ name: pre + gk, selector: { select: { options: [{ value: "" }, ...GLASS.map(([value]) => ({ value }))] } } }, { name: pre + tk, tint: true }];
      const pasteLvl = (items: LookItem[]) => {
        const next = pasteLook(c, lvl, items);
        this._sbSetKeys(holder, { [pre + gk]: next[pre + gk], [pre + tk]: next[pre + tk] });
      };
      return html`<ha-expansion-panel outlined class="sblevel" .header=${t(title)} .secondary=${summary}>
        ${lookButtons(t(title), lvl, c, pasteLvl)}
        <div class="hint">${t(hint)}</div>
        <ha-form
          .hass=${this._cardHass}
          .data=${data}
          .schema=${tSchema([
            { name: "type", label: "Glass", selector: { select: { mode: "dropdown", options: [{ value: "", label: t(none) }, ...opt(GLASS)] } } },
            {
              type: "grid",
              name: "",
              schema: [
                { name: "color", label: "Colour", selector: { color_rgb: {} } },
                { name: "strength", label: "Strength", selector: { number: { min: 0, max: 100, step: 5, mode: "slider", unit_of_measurement: "%" } } },
              ],
            },
          ] as never)}
          .computeLabel=${(x: Cfg) => (x.label ? t(String(x.label)) : "")}
          @value-changed=${(e: CustomEvent) => {
            e.stopPropagation();
            const v = e.detail.value as Cfg;
            this._sbSetKeys(holder, {
              [pre + gk]: v.type || undefined,
              [pre + tk]: (Array.isArray(v.color) || THEME_COLORS.includes(v.color)) && Number(v.strength) > 0 ? { color: v.color, strength: Number(v.strength) } : undefined,
            });
          }}
        ></ha-form>
        ${tint?.color ? html`<button class="link" @click=${() => this._sbSetKeys(holder, { [pre + tk]: undefined })}>${t("Remove color")}</button>` : nothing}
      </ha-expansion-panel>`;
    };
    const ALIGN = [["stretch", "Stretch"], ["start", "Start"], ["center", "Center"], ["end", "End"]];
    const JUSTIFY = [["start", "Start"], ["center", "Center"], ["end", "End"], ["space-between", "Space between"], ["space-evenly", "Space evenly"]];
    const gap = c[pre + "gap"];
    const side = c[pre + "side"] === "left" ? "left" : "right";
    const content = html`${extra}
      ${parts.length
        ? html`<div class="sbparts">
            ${parts.map(
              (x, i) => html`<div class="sbpart ${same(sel, x.path) ? "on" : ""}" @click=${() => (this._sel = x.path)}>
                <ha-icon .icon=${x.icon}></ha-icon>
                <span class="label"><b>${x.label}</b><small>${x.sub}</small></span>
                <button class="menubtn" title=${t("Up")} ?disabled=${i === 0 || x.part === "footer"} @click=${(e: Event) => (e.stopPropagation(), this._sbMovePart(holder, x.part, -1))}><ha-icon .icon=${"mdi:arrow-up"}></ha-icon></button>
                <button class="menubtn" title=${t("Down")} ?disabled=${i >= movable - 1 || x.part === "footer"} @click=${(e: Event) => (e.stopPropagation(), this._sbMovePart(holder, x.part, 1))}><ha-icon .icon=${"mdi:arrow-down"}></ha-icon></button>
                ${removable(x)
                  ? html`<button class="menubtn warn" title=${t("Remove")} @click=${(e: Event) => (e.stopPropagation(), remove(x))}><ha-icon .icon=${"mdi:delete-outline"}></ha-icon></button>`
                  : html`<span class="menubtn-sp"></span>`}
              </div>`,
            )}
          </div>`
        : html`<div class="hint">${t("Nothing in it yet.")}</div>`}
      ${this._sbOwnable(holder) && !this._sbOwnTop(holder)
        ? html`<button class="link" @click=${() => this._sbSetOwn(holder, true)}>
            <ha-icon .icon=${"mdi:eye-outline"}></ha-icon> ${t("Show what the card shows by itself")}
          </button>`
        : nothing}
      <div class="pane-title sub">${t("+ Add to the sidebar")}</div>
      ${this._sbPicks(holder, c)}`;
    // tabs as every card's editor: Settings (what is in it, its window, the gap), Appearance (the levels of glass),
    // Advanced (padding and alignment, rarely changed)
    const tabs: [string, string, () => unknown][] = [
      [
        "Settings",
        "mdi:tune-variant",
        () => html`${section("Content", "mdi:format-list-bulleted", `${parts.length} ${t(parts.length === 1 ? "part" : "parts")}`, content, true)}
          ${section(
            "Window",
            "mdi:dock-window",
            [c[pre + "title"] ? String(c[pre + "title"]) : "", t(side === "left" ? "From the left" : "From the right")].filter(Boolean).join(" · "),
            form(["title", "icon", "side", "header", "close_button", "header_sticky", "header_height", "close_size"], [
              { type: "grid", name: "", schema: [{ name: "title", label: "Title", helper: "Empty: the card's name", selector: { text: {} } }, { name: "icon", label: "Icon", selector: { icon: {} } }] },
              { name: "side", label: "Comes in from", selector: { select: { mode: "box", options: opt([["right", "The right edge"], ["left", "The left edge"]]) } } },
              { name: "header", label: "Title bar", helper: "Off: a header card of your own on top instead (its × or a button with “Then close the sidebar” closes it)", selector: { boolean: {} } },
              ...(c[pre + "header"] === false
                ? []
                : [{ type: "grid", name: "", schema: [{ name: "close_button", label: "Close button", selector: { boolean: {} } }, { name: "header_sticky", label: "Stays at the top", selector: { boolean: {} } }] }]),
              { type: "grid", name: "", schema: [
                { name: "header_height", label: "Header height", helper: "The title bar or the header card on top; empty: its usual one", selector: { number: { min: 24, max: 160, mode: "box", unit_of_measurement: "px" } } },
                { name: "close_size", label: "Close button size", helper: "Empty: its usual one", selector: { number: { min: 24, max: 96, mode: "box", unit_of_measurement: "px" } } },
              ] },
            ], { side: "right", header: true, close_button: true, header_sticky: true }),
          )}
          ${section(
            "Size",
            "mdi:arrow-expand-horizontal",
            [`${c[pre + "width"] ?? 400}${/^\d+$/.test(String(c[pre + "width"] ?? 400)) ? " px" : ""}`, t(c[pre + "height"] === "auto" ? "As tall as its content" : "The whole height")].join(" · "),
            form(["width", "height", "position"], [
              { name: "width", label: "Width", helper: "px, or e.g. 30vw", selector: { text: {} } },
              { name: "height", label: "Height", selector: { select: { mode: "box", options: opt([["full", "The whole height"], ["auto", "As tall as its content"]]) } } },
              ...(c[pre + "height"] === "auto"
                ? [{ name: "position", label: "Where", selector: { select: { mode: "box", options: opt([["top", "Top"], ["center", "Center"], ["bottom", "Bottom"]]) } } }]
                : []),
            ], { height: "full", position: "center" }),
          )}
          ${section(
            "Layout",
            "mdi:view-agenda-outline",
            `${t("One column")} · ${gap ?? 14} px`,
            html`<div class="hint">${t("A column: one part under another.")}</div>
              ${form(["gap"], [{ name: "gap", label: "Gap", selector: { number: { min: 0, max: 60, mode: "box", unit_of_measurement: "px" } } }])}`,
          )}
          ${section(
            "Behaviour",
            "mdi:gesture-tap",
            [
              t(c[pre + "scrim"] === "none" ? "The page stays usable" : c[pre + "scrim"] === "blur" ? "Blurs the page" : "Dims the page"),
              c[pre + "push"] ? t("Pushes the dashboard aside") : "",
              c[pre + "auto_close"] ? `${t("closes after")} ${c[pre + "auto_close"]} s` : "",
              c[pre + "id"] ? `#${c[pre + "id"]}` : "",
            ]
              .filter(Boolean)
              .join(" · "),
            form(["scrim", "close_outside", "push", "auto_close", "phone", "id"], [
              { name: "scrim", label: "Behind it", selector: { select: { mode: "dropdown", options: opt([["dim", "The page dimmed"], ["blur", "The page blurred"], ["none", "Nothing – the page stays usable"]]) } } },
              { type: "grid", name: "", schema: [
                { name: "close_outside", label: "A tap beside it closes it", selector: { boolean: {} } },
                { name: "push", label: "Pushes the dashboard aside", selector: { boolean: {} } },
              ] },
              { name: "auto_close", label: "Closes by itself after", helper: "Seconds untouched – e.g. on a wall tablet; empty: never", selector: { number: { min: 0, max: 3600, mode: "box", unit_of_measurement: "s" } } },
              { name: "phone", label: "On a phone", selector: { select: { mode: "dropdown", options: opt([["full", "The whole screen (default)"], ["side", "From the side, as here"], ["bottom", "A sheet from the bottom"]]) } } },
              { name: "id", label: "ID", helper: "Opens it from anywhere: a button's “Open the sidebar”, the action open-sidebar or a link to #id", selector: { text: {} } },
            ], { scrim: "dim", close_outside: true, push: false, phone: "full" }),
          )}`,
      ],
      ["Appearance", "mdi:palette-outline", () => html`${levels.map(level)}`],
      [
        "Advanced",
        "mdi:code-braces",
        () => html`<div class="hint">${t("How its parts sit in the column: the space around them, their width and where they gather.")}</div>
          ${form(["padding", "align", "justify", "inset", "radius"], [
            { name: "padding", label: "Padding", helper: "e.g. 0 4px", selector: { text: {} } },
            { type: "grid", name: "", schema: [
              { name: "inset", label: "From the screen's edges", helper: "px, default 12", selector: { number: { min: 0, max: 80, mode: "box", unit_of_measurement: "px" } } },
              { name: "radius", label: "Corners", helper: "px, default 30", selector: { number: { min: 0, max: 60, mode: "box", unit_of_measurement: "px" } } },
            ] },
            { type: "grid", name: "", schema: [{ name: "align", label: "Align", selector: { select: { mode: "dropdown", options: opt(ALIGN) } } }, { name: "justify", label: "Justify", selector: { select: { mode: "dropdown", options: opt(JUSTIFY) } } }] },
          ])}`,
      ],
    ];
    const at = Math.min(this._sbTab ?? 0, tabs.length - 1);
    return html`<div class="sbtabs" role="tablist">
        ${tabs.map(
          ([name, icon], i) => html`<button role="tab" class="sbtab ${i === at ? "on" : ""}" aria-selected=${i === at ? "true" : "false"} @click=${() => (this._sbTab = i)}>
            <ha-icon .icon=${icon}></ha-icon><span>${t(name)}</span>
          </button>`,
        )}
      </div>
      ${tabs[at][2]()}`;
  }

  /** The sidebar's tree in its order: its own part ("top") where it shows, each list's rows where their part does. */
  private _sbTreeSeq<R extends { list: string }>(holder: Path, rows: R[], top: boolean): ("top" | R)[] {
    const out: ("top" | R)[] = [];
    for (const part of this._sbOrder(holder)) {
      if (part === "top" && top) out.push("top");
      out.push(...rows.filter((r) => partOfList(r.list) === part));
    }
    out.push(...rows.filter((r) => r.list === "footer"));
    return out;
  }

  private _sbMove(card: Path, list: string, i: number, by: number) {
    const items = [...((get(this._config, [...card, list]) ?? []) as Cfg[])];
    const j = i + by;
    if (j < 0 || j >= items.length) return;
    [items[i], items[j]] = [items[j], items[i]];
    this._sbSet(card, list, items, [...card, list, j]);
  }

  private _sbRemove(card: Path, list: string, i: number) {
    const items = ((get(this._config, [...card, list]) ?? []) as Cfg[]).filter((_, k) => k !== i);
    this._sbSet(card, list, items, [...card, "__sidebar"]);
  }

  /** The settings of the sidebar (what it is, adding a row, the template) or of one of its rows. */
  private _sbInspector(sel: Path) {
    const card = this._sbCardOf(sel)!;
    const c = (get(this._config, card) as Cfg | undefined) ?? {};
    const kind = String(c.kind ?? "");
    const back = html`<button class="link" @click=${() => (this._sel = this._sbOwner(card))}><ha-icon .icon=${"mdi:arrow-left"}></ha-icon> ${t("Back to the card")}</button>`;
    if (sel[sel.length - 1] === "__sidebar") {
      const rows = this._sbRows(c);
      const missing = rows.filter((r) => !r.row.entity && !r.row.action && !r.row.home_connect && !r.row.close && !r.row.open_sidebar).length;
      const kindName = KIND_NAMES[kind];
      const left = c[this._sbPre(card) + "side"] === "left";
      return html`<div class="pane-title"><ha-icon .icon=${left ? "mdi:dock-left" : "mdi:dock-right"}></ha-icon><span>${t("Sidebar")}</span><span class="grow"></span></div>
        ${back}
        <div class="hint">
          ${kindName && c.sidebar === "lists"
            ? t("{0}: its sidebar from a template – what the device has is filled in. A row marked “not found”: pick its entity, or delete it.").replace("{0}", t(kindName))
            : t("A panel the card opens at the side. Click a part in the preview to change it.")}
        </div>
        ${this._sbPartsView(
          card,
          sel,
          html`${this._sbTemplate(c)
            ? html`<button class="done sbwide" @click=${() => this._set(this._with(card, { ...c, ...fillSidebar(this._cardHass, c as MachineConfig), sidebar: "lists" }))}>
                <ha-icon .icon=${"mdi:auto-fix"}></ha-icon> ${t("Lay it out from the template")}
              </button>`
            : nothing}
          ${missing && SIDEBAR_TEMPLATES[kind]
            ? html`<button class="link" @click=${() => this._set(this._with(card, refillSidebar(this._cardHass, c as MachineConfig)))}>
                <ha-icon .icon=${"mdi:auto-fix"}></ha-icon> ${t("Fill in again from the device")}
              </button>`
            : nothing}`,
        )}`;
    }
    // on top: a card of its own (changed in the code editor), or what the appliance shows by itself
    if (sel[sel.length - 1] === "__panel") {
      return html`<div class="pane-title">
          <ha-icon .icon=${c.panel ? describeCard(c.panel).icon : "mdi:dock-right"}></ha-icon><span>${this._sbLabel(sel)}</span>
          <span class="grow"></span>
          ${c.panel
            ? html`<button class="menubtn warn" title=${t("Remove")} @click=${() => this._sbRemoveGroup(card, "__panel")}><ha-icon .icon=${"mdi:delete-outline"}></ha-icon></button>`
            : this._sbOwnTop(card)
              ? html`<button class="menubtn warn" title=${t("Remove")} @click=${() => this._sbSetOwn(card, false)}><ha-icon .icon=${"mdi:delete-outline"}></ha-icon></button>`
              : nothing}
        </div>
        <button class="link" @click=${() => (this._sel = [...card, "__sidebar"])}><ha-icon .icon=${"mdi:arrow-left"}></ha-icon> ${t("Sidebar")}</button>
        <div class="hint">
          ${c.panel
            ? t("Shows a card of your own – its settings below.")
            : this._sbOwnTop(card)
              ? t("What the card shows by itself, as on the dashboard. Rows and cards you add come under it.")
              : t("What the appliance shows by itself, from its entities. Rows you add come under it.")}
        </div>
        ${!c.panel && this._sbTemplate(c)
          ? html`<div class="hint">${t("Laid out from the template instead, every row is yours to change, move or delete.")}</div>
              <button class="done sbwide" @click=${() => this._set(this._with(card, { ...c, ...fillSidebar(this._cardHass, c as MachineConfig), sidebar: "lists" }))}>
                <ha-icon .icon=${"mdi:auto-fix"}></ha-icon> ${t("Lay it out from the template")}
              </button>`
          : nothing}
        ${c.panel
          ? this._ownSidebarEditor([...card, "panel"])
          : this._sbOwnTop(card)
            ? this._ownSidebarEditor(card.slice(0, -1))
            : this._sbHasTop(c)
              ? this._ownSidebarEditor(card)
              : nothing}`;
    }
    // a group of rows (a panel of them): its rows to pick, a new one, all of it removed
    if (typeof sel[sel.length - 1] !== "number") {
      const group = String(sel[sel.length - 1]);
      const lists = sbGroupLists(group, c);
      const specOf = (l: string) => [...PANEL_LISTS, PROGRAMS_LIST].find((x) => x.name === l);
      const head = specOf(group);
      return html`<div class="pane-title">
          <ha-icon .icon=${head?.icon ?? "mdi:view-agenda-outline"}></ha-icon><span>${lists.map((l) => t(specOf(l)?.title ?? l)).join(" · ")}</span>
          <span class="grow"></span>
          <button class="menubtn warn" title=${t("Remove")} @click=${() => this._sbRemoveGroup(card, group)}><ha-icon .icon=${"mdi:delete-outline"}></ha-icon></button>
        </div>
        <button class="link" @click=${() => (this._sel = [...card, "__sidebar"])}><ha-icon .icon=${"mdi:arrow-left"}></ha-icon> ${t("Sidebar")}</button>
        ${lists.map((list) => {
          const spec = specOf(list);
          const rows = this._sbRows(c).filter((r) => r.list === list);
          return html`${lists.length > 1 ? html`<div class="pane-title sub">${t(spec?.title ?? list)}</div>` : nothing}
            ${spec?.hint ? html`<div class="hint">${t(spec.hint)}</div>` : nothing}
            <div class="sbgroup">
              ${rows.map(
                (r) => html`<button class="sbgrow" @click=${() => (this._sel = [...card, list, r.i])}>
                  <ha-icon .icon=${r.row.icon ?? spec?.icon ?? "mdi:circle-small"}></ha-icon><span>${this._sbLabel([...card, list, r.i])}</span>
                  ${!r.row.entity && !r.row.action && !r.row.home_connect && !r.row.close && !r.row.open_sidebar ? html`<span class="badge warn">${t("Not found")}</span>` : nothing}
                </button>`,
              )}
            </div>
            <button class="link" @click=${() => this._sbAddAt([...card, list], rows.length)}><ha-icon .icon=${"mdi:plus"}></ha-icon> ${t("Add a row")}</button>`;
        })}`;
    }
    const list = String(sel[sel.length - 2]);
    const i = sel[sel.length - 1] as number;
    const items = (c[list] ?? []) as unknown[];
    const raw = items[i];
    if (raw === undefined) return html`${back}`;
    const row: Cfg = typeof raw === "string" ? { entity: raw } : (raw as Cfg);
    const spec = [...PANEL_LISTS, PROGRAMS_LIST].find((l) => l.name === list);
    const schema = spec ? spec.item(row) : [];
    const domains = (schema.find((s) => s.name === "entity")?.selector?.entity?.domain as string[] | undefined) ?? undefined;
    const missing = !row.entity && !row.action && !row.home_connect && !row.close && !row.open_sidebar;
    // the device's entities that fit this row: one click to take one
    const hass = this._cardHass;
    const taken = new Set(this._sbRows(c).map((r) => r.row.entity).filter(Boolean));
    const near = list === "programs" ? [] : deviceEntities(hass, c.entity).filter((id) => (!domains || domains.includes(id.split(".")[0])) && id !== row.entity && !taken.has(id)).slice(0, 12);
    const setRow = (v: Cfg) => {
      const next = [...items] as Cfg[];
      next[i] = v;
      this._sbSet(card, list, next);
    };
    return html`<div class="pane-title">
        <ha-icon .icon=${row.icon ?? spec?.icon ?? "mdi:circle-small"}></ha-icon><span>${row.name ?? t(spec?.title ?? list)}</span>
        <span class="grow"></span>
        <button class="menubtn" title=${t("Up")} ?disabled=${i === 0} @click=${() => this._sbMove(card, list, i, -1)}><ha-icon .icon=${"mdi:arrow-up"}></ha-icon></button>
        <button class="menubtn" title=${t("Down")} ?disabled=${i === items.length - 1} @click=${() => this._sbMove(card, list, i, 1)}><ha-icon .icon=${"mdi:arrow-down"}></ha-icon></button>
        <button
          class="menubtn"
          title=${t("Duplicate")}
          @click=${() => {
            const next = [...items] as Cfg[];
            next.splice(i + 1, 0, structuredClone(row));
            this._sbSet(card, list, next, [...card, list, i + 1]);
          }}
        >
          <ha-icon .icon=${"mdi:content-copy"}></ha-icon>
        </button>
        <button class="menubtn warn" title=${t("Remove")} @click=${() => this._sbRemove(card, list, i)}><ha-icon .icon=${"mdi:delete-outline"}></ha-icon></button>
      </div>
      <button class="link" @click=${() => (this._sel = [...card, "__sidebar"])}><ha-icon .icon=${"mdi:arrow-left"}></ha-icon> ${t("Sidebar")} · ${t(spec?.title ?? list)}</button>
      ${missing ? html`<div class="hint warn">${t("Not found on the device – pick its entity, or delete the row.")}</div>` : nothing}
      ${near.length
        ? html`<div class="pane-title sub">${t("On this device")}</div>
            <div class="sbnear">
              ${near.map(
                (id) => html`<button class="sbchip" title=${id} @click=${() => setRow({ ...row, entity: id })}>
                  ${hass?.states[id]?.attributes.friendly_name ?? id}
                </button>`,
              )}
            </div>`
        : nothing}
      <ha-form
        .hass=${hass}
        .data=${row}
        .schema=${tSchema(schema)}
        .computeLabel=${(s: Cfg) => s.label ?? t(String(s.name).charAt(0).toUpperCase() + String(s.name).slice(1))}
        .computeHelper=${(s: Cfg) => s.helper}
        @value-changed=${(e: CustomEvent) => {
          e.stopPropagation();
          const v = { ...e.detail.value };
          for (const k of Object.keys(v)) if (v[k] === "" || v[k] === undefined) delete v[k];
          setRow(list === "programs" ? { ...v, home_connect: row.home_connect } : { entity: "", ...v });
        }}
      ></ha-form>`;
  }

  private _createPopup(list: Path) {
    const name = this._newPop.trim();
    if (!name) return;
    const slug = name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    this._newPop = "";
    const base = { hash: `#${slug || "popup"}`, name, icon: "mdi:window-maximize", cards: [{ type: "custom:glass-panel", layout: "column", cards: [] }] };
    this._insert(list, { type: "custom:glass-popup", ...base });
  }

  /**
   * The overlay split the way people think of it: the bottom bar (dock and anything else
   * floating) and one Pop-ups group – this dashboard's own and those loaded from another.
   */
  private _overlayTree(nodes: (list: Cfg[], path: Path, depth: number, only?: (c: Cfg) => boolean) => unknown[]) {
    const ov = this._areas().find((a) => a.name === "overlay");
    if (!ov) return nothing;
    const list = (get(this._config, ov.path) ?? []) as Cfg[];
    const bar = list.filter((c) => !popupOf(c));
    // named by where its docks are: all at the bottom, all at one side, or some here and some there
    const places = [...new Set(bar.filter((c) => c.type === "custom:glass-dock").map((c) => dockPlace(c)[1]))];
    const [barTitle, barIcon] =
      places.length > 1
        ? ["Bars", "mdi:dock-window"]
        : places[0] === "mdi:dock-left"
          ? ["Bar on the left", "mdi:dock-left"]
          : places[0] === "mdi:dock-right"
            ? ["Bar on the right", "mdi:dock-right"]
            : ["Bottom bar", "mdi:dock-bottom"];
    const own = list.filter((c) => popupOf(c));
    const srcs = this._srcPops ?? [];
    const used = this._usedLinks();
    const unused = (hash: string) => (used.has(hash) ? [] : [t("unused")]);
    const badges = ov.own ? [t(MODE_NAMES[preview.mode])] : [];
    return html`${bar.length
        ? html`<div class="area">
            <div class="node static" style="--depth:0">
              ${this._twisty("bar")}
              <ha-icon .icon=${barIcon}></ha-icon>
              <span class="label"><b>${t(barTitle)}</b><small>${t("Over the whole dashboard")}</small></span>
              ${badges.map((b) => html`<span class="badge">${b}</span>`)}
            </div>
            ${this._isOpen("bar") ? nodes(list, ov.path, 1, (c) => !popupOf(c)) : nothing}
          </div>`
        : nothing}
      ${html`<div class="area">
        ${this._row(t("Pop-ups"), `${own.length + srcs.reduce((n, s) => n + s.items.length, 0)} · ${t("opened by a #link")}`, "mdi:window-maximize", ov.path, 0, { badges, fold: "pops" })}
        ${customElements.get("bubble-card") || !own.some((c) => bubblePopupIn(c)) ? nothing : html`<div class="tree-notice">${bubbleNotice()}</div>`}
        ${this._isOpen("pops")
          ? html`${nodes(list, ov.path, 1, (c) => !!popupOf(c))}
        ${srcs.map((src) =>
          src.editable
            ? html`<div class="node static" style="--depth:1">
                  ${this._twisty()}
                  <ha-icon .icon=${"mdi:link-variant"}></ha-icon>
                  <span class="label"><b>${src.label}</b><small>${src.dashboard === this._editedUrl() ? t("Pop-ups from another page of this dashboard") : `${t("Pop-ups from another dashboard")} · ${t("saved there with Save")}`}</small></span>
                  ${src.dashboard !== this._editedUrl() && this._movable()
                    ? html`<button class="link" ?disabled=${this._busy || this._dirty} title=${t(this._dirty ? "Save first" : "Move the pop-ups into this dashboard: one dashboard instead of two")} @click=${() => void this._moveInside()}>${t("Move inside")}</button>`
                    : nothing}
                  <a class="ext" href=${`${src.url}?edit=1`} target="_blank" title=${t("Edit there")}><ha-icon .icon=${"mdi:open-in-new"}></ha-icon></a>
                </div>
                ${this._srcLists(src.src).map((l) => nodes(l.list, l.path, 2, (c) => !!popupOf(c)))}`
            : src.items.map(
            (p) => html`<div class="node ${this._popOpen === p.hash ? "on" : ""}" style="--depth:1" @click=${() => this._showPopup(p.hash)}>
              ${this._twisty()}
              <ha-icon .icon=${p.icon ?? "mdi:window-maximize"}></ha-icon>
              <span class="label"><b>${p.name ?? p.hash}</b><small>${p.hash} · ${t("edited in")} ${src.label}</small></span>
              ${unused(p.hash).map((b) => html`<span class="badge warn" title=${t("Nothing on this dashboard opens it")}>${b}</span>`)}
              <a class="ext" href=${`${src.url}?edit=1`} target="_blank" title=${t("Edit there")} @click=${(e: Event) => e.stopPropagation()}
                ><ha-icon .icon=${"mdi:open-in-new"}></ha-icon
              ></a>
            </div>`,
          ),
        )}
        <div class="node add" style="--depth:1" @click=${() => (this._sel = ov.path)}>
          ${this._twisty()}
          <ha-icon .icon=${"mdi:plus"}></ha-icon>
          <span class="label"><b>${t("New pop-up")}</b></span>
        </div>`
          : nothing}
      </div>`}`;
  }

  /* ── schematic view: the layout as labelled boxes, no real cards ─────────── */

  /** Schematic (wireframe) instead of the live preview. */
  declare _wire: boolean;
  private _wpress?: { path: Path; label: string; x: number; y: number; el: HTMLElement; dx: number; dy: number; w: number; h: number };
  /** Schematic drag: a 1:1 copy of the box under the pointer. */
  private _wclone?: HTMLElement;
  declare _wdrag?: { path: Path; label: string };

  /** The dashboard's grid for the previewed device, as the dashboard card builds it. */
  private _wireGrid() {
    const mode = preview.mode;
    const c = (configForMode(this._config as any, mode) ?? this._config) as Cfg;
    const preset = PRESETS[(c.preset ?? "classic") as Preset] ?? PRESETS.classic;
    const own = parseAreas(c.grid?.areas);
    let template = own.length ? own : parseAreas(preset.areas.map((r: string) => `"${r}"`));
    const shown = new Map(this._areas().map((a) => [a.name.replace(/^areas\./, ""), a]));
    const width = Math.max(1, ...template.map((r) => r.length));
    for (const n of shown.keys()) if (n !== "overlay" && !areaOrder(template).includes(n)) template = [...template, Array(width).fill(n)];
    // empty areas stay visible in the schematic: that is where new cards go
    template = template.filter((r) => r.some((n) => shown.has(n)));
    let columns = c.grid?.columns ?? (own.length ? `repeat(${width}, minmax(0, 1fr))` : preset.columns(c.left_width ?? "minmax(320px, 0.36fr)"));
    if (mode === "mobile" && !c.grid) {
      template = areaOrder(template).map((n) => [n]);
      columns = "minmax(0, 1fr)";
    }
    return { template, columns, shown };
  }

  /* spans in a grid panel: view_layout.span (columns) and row_span (rows) */
  declare _resizing?: { path: Path; span: number; rows: number };
  private _rz?: { path: Path; x: number; y: number; w: number; h: number; span: number; rows: number; cols: number };

  private _spanOf(card: Cfg): { span: number; rows: number } {
    const eff = (configForMode(card as any, preview.mode as any) ?? card) as Cfg;
    return { span: Number(eff.view_layout?.span) || 1, rows: Number(eff.view_layout?.row_span) || 1 };
  }

  /** The card at `path` with a new span (1 = no key): the phone's own, or the one of all screens – a phone's own then goes. */
  private _setSpan(path: Path, span: number, rows: number) {
    let card = get(this._config, path) as Cfg;
    const mob = card.responsive?.mobile;
    if (preview.mode === "mobile" && !this._phoneAt(path) && mob?.view_layout) {
      const { span: _s, row_span: _r, ...vl } = mob.view_layout;
      const { view_layout: _v, ...rest } = mob;
      const mobile = Object.keys(vl).length ? { ...rest, view_layout: vl } : rest;
      const { mobile: _m, ...others } = card.responsive;
      const responsive = Object.keys(mobile).length ? { ...others, mobile } : others;
      const { responsive: _, ...plain } = card;
      card = Object.keys(responsive).length ? { ...plain, responsive } : plain;
    }
    this._writeCard(path, this._withSpan(this._viewOf(path, card), span, rows));
  }
  private _withSpan(card: Cfg, span: number, rows: number): Cfg {
    const vl = { ...(card.view_layout ?? {}) };
    if (span > 1) vl.span = span;
    else delete vl.span;
    if (rows > 1) vl.row_span = rows;
    else delete vl.row_span;
    const { view_layout: _, ...rest } = card;
    return Object.keys(vl).length ? { ...rest, view_layout: vl } : rest;
  }

  /** Columns of the grid panel a card sits in (0: not in a grid). */
  private _gridCols(path: Path): number {
    const parent = get(this._config, path.slice(0, -2)) as Cfg | undefined;
    if (!parent || Array.isArray(parent) || parent.layout !== "grid") return 0;
    const eff = (configForMode(parent as any, preview.mode as any) ?? parent) as Cfg;
    return trackList(eff.column_widths).length || Number(eff.columns) || 3;
  }

  /** How the container of a card lays it out: "grid", "row" or "column" (an area is a column). */
  private _parentLayout(path: Path): "grid" | "row" | "column" {
    if (this._sbCardOf(path) && typeof path[path.length - 1] === "number") return SB_ACROSS.includes(String(path[path.length - 2])) ? "row" : "column";
    if (path[path.length - 2] !== "cards") return "column";
    const parent = get(this._config, path.slice(0, -2)) as Cfg | undefined;
    if (!parent || Array.isArray(parent)) return "column";
    const eff = (configForMode(parent as any, preview.mode as any) ?? parent) as Cfg;
    return eff.layout === "grid" ? "grid" : eff.layout === "row" ? "row" : "column";
  }

  /**
   * Width and height of a card in its container, as view_layout:
   *   row:    width as its content / fill (grow) / fixed (basis px or %); height as the row / fixed px
   *   column: height as its content / fill (grow) / fixed px; width full / fixed px or %
   *   grid:   the cells it spans, plus a fixed height
   */
  /**
   * Where the card shows: the devices it is on and, in a grid, the cells it takes – one
   * collapsible box with that on its second line (open or closed as left, per browser).
   */
  private _placement(sel: Path, card: Cfg) {
    const grid = this._parentLayout(sel) === "grid";
    const cols = grid ? this._gridCols(sel) : 0;
    const cur = this._spanOf(card);
    const setS = (span: number, rows: number) => this._setSpan(sel, span, rows);
    const on = DEVICE_MODES.filter((m) => shownOn(card, m));
    const tabs = card.type === "custom:glass-tabs" ? undefined : tabsAmong(get(this._config, sel.slice(0, -1)));
    const picks = tabs ? [card.visibility ?? []].flat().filter((v: any) => v?.condition === "select" && String(v.group) === tabsGroup(tabs)).flatMap((v: any) => [v.id].flat().map(String)) : [];
    const tabName = (x: Cfg) => String(x.name ?? x.id);
    const pickTab = (id: string | undefined) => {
      this._set(this._with(sel, withTab(card, tabs!, id)));
      if (id !== undefined) setSelected(tabsGroup(tabs!), id);
    };
    const summary = [
      tabs && picks.length ? (tabs.tabs as Cfg[]).filter((x) => picks.includes(String(x.id))).map(tabName).join(", ") : "",
      grid ? `${cur.span} × ${cur.rows}` : "",
      on.length === DEVICE_MODES.length ? t("everywhere") : on.length ? on.map((m) => t(MODE_NAMES[m])).join(", ") : t("hidden"),
    ]
      .filter(Boolean)
      .join(" · ");
    const step = (label: string, v: number, max: number, set: (n: number) => void) =>
      html`<span class="stepper"
        >${t(label)} <button ?disabled=${v <= 1} @click=${() => set(v - 1)}>−</button><b>${v}</b><button ?disabled=${v >= max} @click=${() => set(v + 1)}>+</button></span
      >`;
    return html`<ha-expansion-panel
      outlined
      class="place"
      .header=${t("Placement")}
      .secondary=${summary}
      .expanded=${this._placeOpen}
      @expanded-changed=${(e: CustomEvent) => {
        if (e.target !== e.currentTarget) return;
        this._placeOpen = !!e.detail?.expanded;
        try {
          localStorage.setItem(PLACE_KEY, this._placeOpen ? "1" : "0");
        } catch {
          /* private mode */
        }
      }}
    >
      <div class="place-grid">
        <span>${t("Shown on")}</span>
        <span class="chips">
          ${DEVICE_MODES.map(
            (m) => html`<button class=${shownOn(card, m) ? "on" : ""} @click=${() => this._set(this._with(sel, withShown(card, m, !shownOn(card, m))))}>
              ${t(MODE_NAMES[m])}
            </button>`,
          )}
        </span>
        ${tabs
          ? html`<span>${t("Shown in tab")}</span>
              <span class="chips">
                <button class=${picks.length ? "" : "on"} @click=${() => pickTab(undefined)}>${t("All")}</button>
                ${(tabs.tabs as Cfg[]).map((x) => html`<button class=${picks.includes(String(x.id)) ? "on" : ""} @click=${() => pickTab(String(x.id))}>${tabName(x)}</button>`)}
              </span>`
          : nothing}
        ${grid
          ? html`<span>${t("Size in the grid")}</span>
              <span class="steppers">${step("Width", cur.span, cols, (n) => setS(n, cur.rows))} ${step("Height", cur.rows, 6, (n) => setS(cur.span, n))}</span>`
          : nothing}
      </div>
    </ha-expansion-panel>`;
  }
  private _placeOpen = (() => {
    try {
      return localStorage.getItem(PLACE_KEY) === "1";
    } catch {
      return false;
    }
  })();

  private _onResizeMove = (e: PointerEvent) => {
    const r = this._rz;
    if (!r) return;
    const GAP = 8;
    const cw = (r.w - GAP * (r.span - 1)) / r.span;
    const ch = (r.h - GAP * (r.rows - 1)) / r.rows;
    const span = Math.max(1, Math.min(r.cols, Math.round((r.w + e.clientX - r.x + GAP) / (cw + GAP))));
    const rows = Math.max(1, Math.min(6, Math.round((r.h + e.clientY - r.y + GAP) / (ch + GAP))));
    if (span !== this._resizing?.span || rows !== this._resizing?.rows) this._resizing = { path: r.path, span, rows };
  };

  private _onResizeUp = () => {
    window.removeEventListener("pointermove", this._onResizeMove);
    window.removeEventListener("pointerup", this._onResizeUp);
    const r = this._rz;
    const z = this._resizing;
    this._rz = undefined;
    this._resizing = undefined;
    if (!r || !z || (z.span === r.span && z.rows === r.rows)) return;
    this._setSpan(r.path, z.span, z.rows);
    this._sel = r.path;
  };

  /** A list's boxes in the order the previewed device shows its cards. */
  private _wireList(cards: Cfg[], list: Path, layout: string) {
    return this._inOrder(cards).map((c) => this._wireBox(c, [...list, cards.indexOf(c)], layout));
  }

  private _wireBox(card: Cfg, path: Path, parentLayout: string): unknown {
    const mode = preview.mode;
    if (!shownOn(card, mode as any)) return nothing;
    const sp = this._resizing && same(this._resizing.path, path) ? this._resizing : this._spanOf(card);
    const place = parentLayout === "grid" ? `grid-column:span ${sp.span};grid-row:span ${sp.rows}` : "";
    const handle =
      parentLayout === "grid"
        ? html`<span
            class="wresize"
            title=${t("Drag to span more columns or rows")}
            @click=${(e: Event) => e.stopPropagation()}
            @pointerdown=${(e: PointerEvent) => {
              e.stopPropagation();
              e.preventDefault();
              const box = (e.currentTarget as HTMLElement).parentElement!.getBoundingClientRect();
              const cur = this._spanOf(card);
              this._rz = { path, x: e.clientX, y: e.clientY, w: box.width, h: box.height, span: cur.span, rows: cur.rows, cols: this._gridCols(path) || 3 };
              window.addEventListener("pointermove", this._onResizeMove);
              window.addEventListener("pointerup", this._onResizeUp);
            }}
          ></span>${sp.span > 1 || sp.rows > 1 ? html`<span class="wspan">${sp.span}×${sp.rows}</span>` : nothing}`
        : nothing;
    const d = describeCard(card);
    const k = kids(card);
    const on = same(path, this._sel) || !!this._marks?.some((p) => same(p, path));
    const [name, about] = rowText(card, d);
    const dragging = this._wdrag && this._inDrag(this._wdrag.path, path);
    const common = (cls: string) => `wbox ${cls} ${on ? "on" : ""} ${dragging ? "dragging" : ""}`;
    const press = (e: PointerEvent) => {
      if (e.button !== 0) return;
      e.stopPropagation();
      const el = e.currentTarget as HTMLElement;
      const r = el.getBoundingClientRect();
      // a drag in the preview before this one is over
      this._dragged = false;
      this._wpress = { path, label: name, x: e.clientX, y: e.clientY, el, dx: e.clientX - r.left, dy: e.clientY - r.top, w: r.width, h: r.height };
    };
    const click = (e: MouseEvent) => {
      e.stopPropagation();
      if (this._dragged) return;
      if (e.shiftKey) this._markTo(path);
      else if (this._marking || e.metaKey || e.ctrlKey) this._mark(path);
      else this._sel = path;
    };
    const tools = html`<span class="wtools">
      ${this._menuBtn(path, "plain")}
      <button title=${t("Remove")} @pointerdown=${(e: Event) => e.stopPropagation()} @click=${(e: Event) => {
        e.stopPropagation();
        const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
        const b = this._box(r)!;
        this._del = { path, x: b.x + 20, y: b.y + 30, label: name };
      }}><ha-icon .icon=${"mdi:delete-outline"}></ha-icon></button>
    </span>`;
    if (k) {
      // as the previewed device has it: a phone's own layout, columns and order
      const eff = (configForMode(card as any, mode as any) ?? card) as Cfg;
      const layout = eff.layout ?? "column";
      const cols = trackList(eff.column_widths).length || Number(eff.columns) || 3;
      const style =
        layout === "grid"
          ? `display:grid;grid-template-columns:repeat(${cols},minmax(0,1fr))`
          : `display:flex;flex-direction:${layout === "row" ? "row" : "column"}`;
      return html`<div class=${common("wpanel")} style=${place} data-path=${JSON.stringify(path)} data-layout=${layout} @pointerdown=${press} @click=${click}>
        <div class="whead"><ha-icon .icon=${"mdi:view-dashboard-outline"}></ha-icon>${name}<small>${t(layout === "grid" ? "Grid" : layout === "row" ? "Line" : "Column")}${layout === "grid" ? ` ${cols}` : ""}</small>${tools}</div>
        <div class="wbody" style=${style}>
          ${this._wireList(k.list, [...path, ...k.at], layout)}
          ${this._wireAdd([...path, ...k.at], k.list.length)}
        </div>
        ${handle}
      </div>`;
    }
    return html`<div class=${common("wcard")} style=${place} data-path=${JSON.stringify(path)} @pointerdown=${press} @click=${click}>
      <ha-icon .icon=${d.icon}></ha-icon>
      <span class="wname"><b>${name}</b>${about ? html`<small>${about}</small>` : nothing}</span>
      ${tools} ${handle}
    </div>`;
  }

  /** The always visible "+" at the end of a panel or area in the schematic. */
  private _wireAdd(list: Path, i: number) {
    // with a mouse the blue "+" follows the pointer: this one stays only where nothing is yet
    return html`<button
      class="wadd ${i > 0 ? "filled" : ""}"
      title=${t("Add a card here")}
      @pointerdown=${(e: Event) => e.stopPropagation()}
      @click=${(e: Event) => {
        e.stopPropagation();
        const b = this._box((e.currentTarget as HTMLElement).getBoundingClientRect())!;
        this._addAt = { list, i, x: b.x + b.w / 2, y: b.y + b.h / 2 };
      }}
    >
      <ha-icon .icon=${"mdi:plus"}></ha-icon>
    </button>`;
  }

  private _popClose(style = "") {
    return html`<button class="popclose" style=${style} title=${`${t("Close the pop-up preview")} (Esc)`} aria-label=${t("Close the pop-up preview")} @click=${() => this._closePopup()}>
      <ha-icon .icon=${"mdi:close"}></ha-icon>
    </button>`;
  }

  private _wireView() {
    // a card's sidebar picked (or one of its rows): its rows and groups, as a pop-up's cards are drawn
    const side = this._sbCardOf(this._sel);
    if (side) return this._sbWire(side);
    // an open pop-up: its cards, as the dashboard's areas are drawn
    if (this._popOpen) {
      const at = this._popAt;
      if (!at) return html`<div class="hint">${t("This pop-up is in a YAML dashboard – it can only be shown here, not edited.")} ${this._popClose()}</div>`;
      const list = this._popList(at);
      const cards = (get(this._config, list) ?? []) as Cfg[];
      const info = popupOf((get(this._config, at) ?? {}) as Cfg);
      return html`<div class="wire" style="grid-template-columns:minmax(0, 1fr)" @pointermove=${this._onWireMove} @pointerleave=${this._onWireLeave}>
        <section class="warea" data-path=${JSON.stringify(list)} data-layout="column">
          <div class="wlabel">${t("Pop-up")}: ${info?.name ?? this._popOpen} ${this._popClose()}</div>
          ${this._wireList(cards, list, "column")}
          ${this._wireAdd(list, cards.length)}
        </section>
      </div>`;
    }
    const { template, columns, shown } = this._wireGrid();
    const names = areaOrder(template);
    const overlay = shown.get("overlay");
    const area = (n: string) => {
      const a = shown.get(n);
      if (!a) return nothing;
      const list = (get(this._config, a.path) ?? []) as Cfg[];
      const title = t(AREA_TITLES[n]?.[0] ?? (n === "overlay" ? "Bottom bar and pop-ups" : n));
      return html`<section class="warea" style="grid-area:${n}" data-path=${JSON.stringify(a.path)} data-layout="column">
        <div class="wlabel">${title}</div>
        ${this._wireList(list, a.path, "column")}
        ${this._wireAdd(a.path, list.length)}
      </section>`;
    };
    return html`<div
        class="wire"
        style="grid-template-columns:${columns};grid-template-areas:${template.map((r) => `"${r.join(" ")}"`).join(" ")}"
        @pointermove=${this._onWireMove}
        @pointerleave=${this._onWireLeave}
      >
        ${names.map(area)}
      </div>
      ${overlay ? html`<div class="wire wire-overlay" @pointermove=${this._onWireMove} @pointerleave=${this._onWireLeave}>${area("overlay")}</div>` : nothing}`;
  }

  /**
   * Schematic of a card's sidebar: its groups (a panel of rows) and rows as boxes – picked, moved, removed
   * and added with the schematic's own tools, as cards are.
   */
  private _sbWire(card: Path) {
    const c = (get(this._config, card) as Cfg | undefined) ?? {};
    const oc = (get(this._config, this._sbOwner(card)) as Cfg | undefined) ?? {};
    const rows = this._sbRows(c);
    const box = (list: string, i: number, row: Cfg) => {
      const path = [...card, list, i];
      const spec = [...PANEL_LISTS, PROGRAMS_LIST].find((l) => l.name === list);
      const name = this._sbLabel(path);
      const miss = this._sbMissing(list, row);
      return html`<div
        class="wbox wcard ${same(path, this._sel) ? "on" : ""} ${this._wdrag && same(this._wdrag.path, path) ? "dragging" : ""}"
        data-path=${JSON.stringify(path)}
        @pointerdown=${(e: PointerEvent) => this._wirePress(e, path, name)}
        @click=${(e: Event) => (e.stopPropagation(), !this._dragged && (this._sel = path))}
      >
        <ha-icon .icon=${this._sbIcon(list, row)}></ha-icon>
        <span class="wname"><b>${name}</b><small>${t(spec?.title ?? (SB_CARDS.includes(list) ? "Card" : list))}</small></span>
        ${miss ? html`<span class="badge warn">${t("Not found")}</span>` : nothing}
        ${this._wireTools(path, name)}
      </div>`;
    };
    // as the sidebar shows them: a group per list (choices and numbers together), graphs on their own
    const groups: { group?: string; lists: string[] }[] = [];
    for (const l of SB_LISTS) {
      if (!(c[l] ?? []).length) continue;
      if (l === "numbers" && (c.selects ?? []).length) continue;
      groups.push(l === "charts" || l === "programs" || SB_CARDS.includes(l) ? { lists: [l] } : { group: l, lists: sbGroupLists(l, c) });
    }
    // in its order (its own part stays first here)
    const ord = this._sbOrder(card);
    groups.sort((a, b) => ord.indexOf(partOfList(a.lists[0])) - ord.indexOf(partOfList(b.lists[0])));
    const title = String(c[`${this._sbPre(card)}title`] ?? oc.name ?? oc.title ?? this._cardHass?.states[oc.entity]?.attributes.friendly_name ?? "");
    return html`<div class="wire" style="grid-template-columns:minmax(0, 1fr)" @pointermove=${this._onWireMove} @pointerleave=${this._onWireLeave}>
      <section class="warea" data-path=${JSON.stringify([...card, "__sidebar"])} data-layout="column">
        <div class="wlabel">${t("Sidebar")}${title ? `: ${title}` : ""}</div>
        ${this._sbHasTop(c) || this._sbOwnTop(card)
          ? html`<div
              class="wbox wcard ${same([...card, "__panel"], this._sel) ? "on" : ""}"
              data-path=${JSON.stringify([...card, "__panel"])}
              @click=${(e: Event) => (e.stopPropagation(), (this._sel = [...card, "__panel"]))}
            >
              <ha-icon .icon=${c.panel ? describeCard(c.panel).icon : "mdi:dock-right"}></ha-icon>
              <span class="wname"><b>${this._sbLabel([...card, "__panel"])}</b><small>${t(c.panel ? "A card of its own" : this._sbOwnTop(card) ? "What the card shows by itself" : "What the appliance shows by itself")}</small></span>
              ${c.panel ? this._wireTools([...card, "__panel"], this._sbLabel([...card, "__panel"])) : nothing}
            </div>`
          : nothing}
        ${groups.map(({ group, lists }) => {
          const items = rows.filter((r) => lists.includes(r.list));
          if (!group) return items.map((r) => box(r.list, r.i, r.row));
          const path = [...card, group];
          const across = SB_ACROSS.includes(group);
          const name = this._sbLabel(path);
          return html`<div
            class="wbox wpanel ${same(path, this._sel) ? "on" : ""}"
            data-path=${JSON.stringify(path)}
            data-layout=${across ? "grid" : "column"}
            @click=${(e: Event) => (e.stopPropagation(), !this._dragged && (this._sel = path))}
          >
            <div class="whead"><ha-icon .icon=${"mdi:view-agenda-outline"}></ha-icon>${lists.map((l) => this._sbLabel([...card, l])).join(" · ")}${this._wireTools(path, name)}</div>
            <div class="wbody" style=${across ? "display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr))" : "display:flex;flex-direction:column"}>
              ${items.map((r) => box(r.list, r.i, r.row))} ${this._wireAdd([...card, group], ((c[group] ?? []) as unknown[]).length)}
            </div>
          </div>`;
        })}
        ${this._wireAdd([...card, "pills"], -1)}
      </section>
    </div>`;
  }

  /** A schematic box pressed: dragging it may start. */
  private _wirePress(e: PointerEvent, path: Path, label: string) {
    if (e.button !== 0) return;
    e.stopPropagation();
    const el = e.currentTarget as HTMLElement;
    const r = el.getBoundingClientRect();
    this._dragged = false;
    this._wpress = { path, label, x: e.clientX, y: e.clientY, el, dx: e.clientX - r.left, dy: e.clientY - r.top, w: r.width, h: r.height };
  }

  /** A schematic box's "⋮" and trash. */
  private _wireTools(path: Path, label: string) {
    return html`<span class="wtools">
      ${this._menuBtn(path, "plain")}
      <button
        title=${t("Remove")}
        @pointerdown=${(e: Event) => e.stopPropagation()}
        @click=${(e: Event) => {
          e.stopPropagation();
          const b = this._box((e.currentTarget as HTMLElement).getBoundingClientRect())!;
          this._del = { path, x: b.x + 20, y: b.y + 30, label };
        }}
      >
        <ha-icon .icon=${"mdi:delete-outline"}></ha-icon>
      </button>
    </span>`;
  }

  /** Schematic: the "+" for the pointer – between the boxes of an area / panel, or on a card's edge. */
  private _wireGapAt(e: PointerEvent): typeof this._plus {
    const el = e
      .composedPath()
      .find((n) => n instanceof HTMLElement && n.dataset?.path && this.renderRoot.contains(n) && !n.classList.contains("wclone")) as HTMLElement | undefined;
    if (!el) return undefined;
    const path = JSON.parse(el.dataset.path!) as Path;
    // a sidebar's: between the rows of a group, at a row's edge along its list (no new row / column)
    if (this._sbCardOf(path) || path[path.length - 1] === "__sidebar") {
      const last = path[path.length - 1];
      if (last === "__sidebar" || last === "__panel") return undefined;
      if (typeof last !== "number") {
        const rects: (DOMRect | undefined)[] = [];
        for (const b of el.querySelectorAll<HTMLElement>("[data-path]")) {
          const p = JSON.parse(b.dataset.path!) as Path;
          if (p[p.length - 2] === last && !b.classList.contains("wclone")) rects[p[p.length - 1] as number] = b.getBoundingClientRect();
        }
        rects.length = ((get(this._config, path) ?? []) as unknown[]).length;
        return this._gapPlus(e, path, rects, SB_ACROSS.includes(String(last)) ? "grid" : "column", () => el.getBoundingClientRect());
      }
      const g = this._edgeAt(e, { el, path }, el.getBoundingClientRect());
      return g && !g.group ? g : undefined;
    }
    const isArea = el.classList.contains("warea");
    const node = isArea ? undefined : (get(this._config, path) as Cfg);
    const k = node && kids(node);
    if (!isArea && !k) {
      const sibs = () => {
        const list = path.slice(0, -1);
        const host = el.parentElement?.closest<HTMLElement>("[data-path]");
        const out: (DOMRect | undefined)[] = [];
        for (const c of host?.querySelectorAll<HTMLElement>("[data-path]") ?? []) {
          if (c.classList.contains("wclone")) continue;
          const p = JSON.parse(c.dataset.path!) as Path;
          if (p.length === list.length + 1 && same(p.slice(0, -1), list)) out[p[p.length - 1] as number] = c.getBoundingClientRect();
        }
        out.length = ((get(this._config, list) as Cfg[] | undefined) ?? []).length;
        return out;
      };
      return this._edgeAt(e, { el, path }, el.getBoundingClientRect(), sibs);
    }
    const list = isArea ? path : [...path, ...k!.at];
    const rects: (DOMRect | undefined)[] = [];
    for (const c of el.querySelectorAll<HTMLElement>("[data-path]")) {
      if (c.classList.contains("wclone")) continue;
      const p = JSON.parse(c.dataset.path!) as Path;
      if (p.length === list.length + 1 && same(p.slice(0, -1), list)) rects[p[p.length - 1] as number] = c.getBoundingClientRect();
    }
    const n = ((get(this._config, list) as Cfg[] | undefined) ?? []).length;
    rects.length = n;
    const eff = (node && ((configForMode(node as any, preview.mode as any) as Cfg | null) ?? node)) as Cfg | undefined;
    return this._gapPlus(e, list, rects, !eff ? "column" : eff.layout === "grid" && eff.masonry ? "masonry" : (eff.layout ?? "column"), () => el.getBoundingClientRect());
  }

  private _onWireMove = (e: PointerEvent) => {
    if (this._wpress || this._wdrag || this._addAt) return;
    const path = e.composedPath();
    if (path.some((n) => n instanceof Element && n.classList.contains("wtools"))) {
      if (this._plus) this._plus = undefined;
      return;
    }
    this._gapEvent = { clientX: e.clientX, clientY: e.clientY, composedPath: () => path } as unknown as PointerEvent;
    if (!this._gapRaf)
      this._gapRaf = requestAnimationFrame(() => {
        this._gapRaf = 0;
        const g = this._gapEvent && this._wireGapAt(this._gapEvent);
        if (!g) this._plus = undefined;
        else if (!this._plus || !same(g.list, this._plus.list) || g.i !== this._plus.i || Math.abs(g.x - this._plus.x) > 1 || Math.abs(g.y - this._plus.y) > 1) this._plus = g;
      });
  };

  private _onWireLeave = (e: PointerEvent) => {
    // onto the "+" itself: keep it
    if ((e.relatedTarget as Element | null)?.closest?.(".plus")) return;
    this._plus = undefined;
  };

  /** Where a schematic drop goes: before / after a box (its container's axis), into a panel's middle. */
  private _wireTarget(e: PointerEvent): GlassStudio["_target"] {
    const from = this._wdrag!.path;
    const el = e
      .composedPath()
      .find((n) => n instanceof HTMLElement && n.dataset?.path && this.renderRoot.contains(n) && !n.classList.contains("wclone")) as HTMLElement | undefined;
    // over its own place (or inside itself): stays where it is
    if (!el || this._inDrag(from, JSON.parse(el.dataset.path!))) return undefined;
    const path = JSON.parse(el.dataset.path!) as Path;
    const r = el.getBoundingClientRect();
    if (this._sbCardOf(from)) {
      const list = from.slice(0, -1);
      const last = path[path.length - 1];
      if (typeof last !== "number") {
        const card = list.slice(0, -1);
        const name = String(list[list.length - 1]);
        const group = name === "numbers" && ((get(this._config, [...card, "selects"]) ?? []) as unknown[]).length ? "selects" : name;
        if (!same(path, [...card, group])) return undefined;
        return { list, i: ((get(this._config, list) ?? []) as unknown[]).length, into: this._seenBox(r), label: `${t("Into")} ${this._sbLabel(path)}` };
      }
      if (!same(path.slice(0, -1), list)) return undefined;
      const across = this._parentLayout(path) === "row";
      const after = across ? e.clientX > r.left + r.width / 2 : e.clientY > r.top + r.height / 2;
      const line = across ? this._seenBox(new DOMRect((after ? r.right : r.left) - 2, r.top, 4, r.height)) : this._seenBox(new DOMRect(r.left, (after ? r.bottom : r.top) - 2, r.width, 4));
      return { list, i: after ? last + 1 : last, line, label: `${t(after ? "After" : "Before")} ${this._sbLabel(path)}` };
    }
    const isArea = el.classList.contains("warea");
    const node = isArea ? undefined : (get(this._config, path) as Cfg);
    const k = node && kids(node);
    const inner = e.clientX > r.left + 16 && e.clientX < r.right - 16 && e.clientY > r.top + 16 && e.clientY < r.bottom - 16;
    if (isArea || (k && inner)) {
      const list = isArea ? path : [...path, ...k!.at];
      const cards = (get(this._config, list) as Cfg[] | undefined) ?? [];
      const last = this._inOrder(cards.filter((c) => c !== get(this._config, from))).pop();
      return { list, i: cards.length, ...(last ? { anchor: last, after: true } : {}), into: this._seenBox(r), label: `${t("Into")} ${isArea ? t(AREA_TITLES[String(path[path.length - 1])]?.[0] ?? "") : rowText(node!)[0]}` };
    }
    const list = path.slice(0, -1);
    const i = path[path.length - 1] as number;
    const across = this._parentLayout(path) !== "column";
    const after = across ? e.clientX > r.left + r.width / 2 : e.clientY > r.top + r.height / 2;
    const line = across
      ? this._seenBox(new DOMRect((after ? r.right : r.left) - 2, r.top, 4, r.height))
      : this._seenBox(new DOMRect(r.left, (after ? r.bottom : r.top) - 2, r.width, 4));
    const nm = node ? rowText(node)[0] : "";
    return { list, i: after ? i + 1 : i, line, anchor: node, after, label: `${t(after ? "After" : "Before")} ${nm}` };
  }

  /** Text typed into the card search. */
  declare _q: string;
  /** Card picker, "From another dashboard": the dashboard chosen and its cards. */
  declare _impDash?: string;
  declare _impCards?: { card: Cfg; depth: number; where: string; up: number }[] | "loading" | "error";
  /** The cards ticked there (indexes into _impCards), to be added together. */
  declare _impSel?: Set<number>;

  /** Every card of a dashboard (also inside stacks, panels and areas), for importing one. */
  private async _loadImport(url: string) {
    this._impDash = url;
    this._impCards = "loading";
    this._impSel = undefined;
    try {
      const cfg = await loadConfig(this.hass as any, url === "" ? null : url);
      const out: { card: Cfg; depth: number; where: string; up: number }[] = [];
      // up: the card it is in (its index; -1: none)
      const walk = (c: any, depth: number, where: string, up = -1) => {
        if (!c || typeof c !== "object" || depth > 6) return;
        const me = typeof c.type === "string" ? out.push({ card: c, depth, where, up }) - 1 : up;
        for (const [k, v] of Object.entries(c)) {
          if (k === "type") continue;
          if (Array.isArray(v)) v.forEach((x) => x && typeof x === "object" && typeof x.type === "string" && walk(x, depth + 1, where, me));
          else if (v && typeof v === "object" && typeof (v as any).type === "string") walk(v, depth + 1, where, me);
          else if (v && typeof v === "object" && !Array.isArray(v) && k === "areas")
            for (const list of Object.values(v)) if (Array.isArray(list)) list.forEach((x) => walk(x, depth + 1, where, me));
        }
      };
      (cfg.views ?? []).forEach((v: any, vi: number) => {
        const where = String(v.title ?? v.path ?? vi + 1);
        (v.cards ?? []).forEach((c: any) => walk(c, 0, where));
        (v.sections ?? []).forEach((x: any) => (x.cards ?? []).forEach((c: any) => walk(c, 0, where)));
      });
      if (this._impDash === url) this._impCards = out;
    } catch {
      if (this._impDash === url) this._impCards = "error";
    }
  }

  /** The ticked cards in the dashboard's order; one inside another ticked card comes with it. */
  private _impPicked(): Cfg[] {
    const all = this._impCards;
    const sel = this._impSel;
    if (!Array.isArray(all) || !sel) return [];
    return [...sel]
      .sort((a, b) => a - b)
      .filter((i) => !this._impInside(i))
      .map((i) => structuredClone(all[i].card));
  }

  /** Is a card around this one ticked? */
  private _impInside(i: number): boolean {
    const all = this._impCards;
    if (!Array.isArray(all)) return false;
    for (let up = all[i]?.up ?? -1; up >= 0; up = all[up].up) if (this._impSel?.has(up)) return true;
    return false;
  }

  /** The rest of several cards added at once, after the first one (just added and picked) – one step for Undo. */
  private _insertRest(rest: Cfg[]) {
    const at = this._sel;
    const i = at?.[at.length - 1];
    if (!rest.length || !at || typeof i !== "number") return;
    const list = at.slice(0, -1);
    const root = this._draft(list);
    const arr = get(root, list) as Cfg[];
    rest.forEach((c, k) => {
      arr.splice(i + 1 + k, 0, c);
      this._settleIn(arr, i + 1 + k);
    });
    this._set(root, false);
  }

  /**
   * Cards from another dashboard shown for a room (a tab) picked there: where nothing here picks it
   * they would never show, so that condition goes. Cards inside a copied panel keep theirs (a panel of
   * rooms would show them all at once). How many lost one, and how many inside stay hidden.
   */
  private _freeRooms(cards: Cfg[]): { freed: number; hidden: number } {
    // group → the ids its pickers here offer (undefined: not known, any)
    const groups = new Map<string, Set<string> | undefined>();
    const walk = (o: any) => {
      if (Array.isArray(o)) return o.forEach(walk);
      if (!o || typeof o !== "object") return;
      if (o.group && typeof o.type === "string" && !o.condition) {
        const g = String(o.group);
        const list = [o.items, o.tabs].find(Array.isArray) as Cfg[] | undefined;
        const ids = list?.map((x) => x?.id).filter((x) => x !== undefined).map(String);
        if (!ids?.length) groups.set(g, undefined);
        else if (!groups.has(g)) groups.set(g, new Set(ids));
        else ids.forEach((id) => groups.get(g)?.add(id));
      }
      Object.values(o).forEach(walk);
    };
    walk(this._main());
    for (const s of this._srcPops ?? []) walk(s.items);
    walk(cards);
    const lost = (v: any) =>
      v?.condition === "select" && v.group && (!groups.has(String(v.group)) || (groups.get(String(v.group)) && ![v.id].flat().some((id) => groups.get(String(v.group))!.has(String(id)))));
    let n = 0;
    for (const c of cards) {
      const all = [c.visibility ?? []].flat();
      const keep = all.filter((v: any) => !lost(v));
      if (keep.length === all.length) continue;
      n++;
      if (keep.length) c.visibility = keep;
      else delete c.visibility;
    }
    let hidden = 0;
    const inner = (o: any) => {
      if (Array.isArray(o)) return o.forEach(inner);
      if (!o || typeof o !== "object") return;
      if (typeof o.type === "string" && !cards.includes(o) && [o.visibility ?? []].flat().some(lost)) hidden++;
      Object.values(o).forEach(inner);
    };
    inner(cards);
    return { freed: n, hidden };
  }

  /** Cards from another dashboard, made to work here and added; what the user should know about them is said. */
  private _import(cards: Cfg[], add: () => void) {
    const { freed, hidden } = this._freeRooms(cards);
    const pops = this._missingPops(cards);
    add();
    this._notice = undefined;
    const text = [
      freed ? t("Cards that showed only for one room there show always here: {n}.", { n: freed }) : "",
      hidden ? t("Cards inside that show only for a room picked in a dock or tabs: {n}. Copy that dock or tabs too, or they stay hidden.", { n: hidden }) : "",
      pops.length ? t("This dashboard has no pop-up for {list} – add the pop-up too, or change what a tap does.", { list: pops.join(", ") }) : "",
    ].filter(Boolean);
    if (text.length) this._notice = { kind: "warn", text: text.join(" ") };
  }

  /** The pop-ups cards from elsewhere open and this dashboard doesn't have (their links). */
  private _missingPops(cards: Cfg[]): string[] {
    const LINKS = ["link", "navigation_path", "url_path"];
    const links = new Set<string>();
    const have = new Set(this._allPops().map((p) => p.hash));
    const walk = (o: any, own: boolean) => {
      if (Array.isArray(o)) return o.forEach((x) => walk(x, own));
      if (!o || typeof o !== "object") return;
      for (const [k, v] of Object.entries(o)) {
        if (typeof v !== "string") walk(v, own);
        else if (k === "hash" && v.startsWith("#")) have.add(v);
        // a link this dashboard already has says nothing new
        else if (LINKS.includes(k) && /^#[\w-]+$/.test(v)) (own ? links : have).add(v);
      }
    };
    walk(this._main(), false);
    // pages of the pop-ups shared from another dashboard have links of their own
    for (const s of this._srcPops ?? []) walk(s.items, false);
    walk(cards, true);
    return [...links].filter((h) => !have.has(h));
  }

  /**
   * The picker's "From another dashboard": a dashboard, then any of its cards – a copy is added.
   * With `many`, cards can be ticked and added together.
   */
  private _importGroup(pick: (card: Cfg) => void, hit: (...s: (string | undefined)[]) => boolean, many?: (cards: Cfg[]) => void) {
    if (!this._dashList) listDashboards(this.hass as any).then((l) => (this._dashList = l)).catch(() => (this._dashList = []));
    const list = Array.isArray(this._impCards) ? this._impCards.map((c, i) => ({ ...c, i })).filter((c) => { const d = describeCard(c.card); return hit(d.title, d.sub, c.card.type, c.where); }) : [];
    return html`<select
        class="search"
        @change=${(e: Event) => {
          const v = (e.target as HTMLSelectElement).value;
          if (v !== "-") this._loadImport(v);
        }}
      >
        <option value="-" ?selected=${this._impDash === undefined}>${t("Choose a dashboard…")}</option>
        ${(this._dashList ?? []).map((d) => html`<option value=${d.url ?? ""} ?selected=${this._impDash === (d.url ?? "")}>${d.title}</option>`)}
      </select>
      ${this._impCards === "loading"
        ? html`<div class="hint">${t("Loading…")}</div>`
        : this._impCards === "error"
          ? html`<div class="hint">${t("The dashboard could not be loaded.")}</div>`
          : this._impCards && !list.length
            ? html`<div class="hint">${t("No cards")}</div>`
            : html`${many && list.length ? html`<div class="hint">${t("Click a card to add it, or tick several and add them together.")}</div>` : nothing}
              ${list.map(({ card, depth, where, i }) => {
                const d = describeCard(card);
                const inside = !!many && this._impInside(i);
                return html`<div class="imp" style=${depth ? `margin-left:${Math.min(depth, 4) * 14}px` : ""}>
                  ${many
                    ? html`<input
                        type="checkbox"
                        aria-label=${`${t("Select")}: ${d.title}`}
                        title=${inside ? t("Comes with the card it is in") : t("Select")}
                        .checked=${inside || !!this._impSel?.has(i)}
                        ?disabled=${inside}
                        @change=${(e: Event) => {
                          const next = new Set(this._impSel);
                          if ((e.target as HTMLInputElement).checked) next.add(i);
                          else next.delete(i);
                          this._impSel = next;
                        }}
                      />`
                    : nothing}
                  <button
                    class="pick"
                    @click=${() => {
                      const copy = structuredClone(card);
                      this._import([copy], () => pick(copy));
                    }}
                  >
                    <ha-icon .icon=${d.icon}></ha-icon>
                    <span><b>${d.title}</b><small>${[where, d.sub].filter(Boolean).join(" · ")}</small></span>
                  </button>
                </div>`;
              })}`}
      ${many && this._impPicked().length
        ? html`<div class="imp-bar">
            <button
              class="done"
              @click=${() => {
                const cards = this._impPicked();
                this._impSel = undefined;
                this._import(cards, () => many(cards));
              }}
            >
              ${t("Add selected cards ({n})", { n: this._impPicked().length })}
            </button>
            <button class="link" @click=${() => (this._impSel = undefined)}>${t("Clear selection")}</button>
          </div>`
        : nothing}`;
  }

  /**
   * Every card one can add: the glass cards first, then Home Assistant's own and all
   * custom cards installed (HACS) – the ones the user already has elsewhere.
   */
  private _choices(pick: (card: Cfg) => void, many?: (cards: Cfg[]) => void) {
    const q = (this._q ?? "").trim().toLowerCase();
    const hit = (...s: (string | undefined)[]) => !q || s.some((x) => x?.toLowerCase().includes(q));
    const glass = NEW_CARDS.filter(([type, name, , desc]) => type !== "markdown" && hit(type, t(name), t(desc), name));
    const firstOf = (d: string) => Object.keys(this._cardHass?.states ?? {}).find((e) => e.startsWith(`${d}.`)) ?? "";
    const all: [string, string, string, () => Cfg][] = [
      ["tile", "Tile", "mdi:card-outline", () => ({ type: "tile", entity: firstOf("light") || firstOf("switch") })],
      ["entities", "Entities", "mdi:format-list-bulleted", () => ({ type: "entities", entities: [firstOf("light") || firstOf("sensor")].filter(Boolean) })],
      ["button", "Button", "mdi:gesture-tap-button", () => ({ type: "button", entity: firstOf("light") || firstOf("switch") })],
      ["markdown", "Markdown", "mdi:language-markdown", () => ({ type: "markdown", content: "Text" })],
      ["weather-forecast", "Weather forecast", "mdi:weather-partly-cloudy", () => ({ type: "weather-forecast", entity: firstOf("weather") })],
      ["thermostat", "Thermostat", "mdi:thermostat", () => ({ type: "thermostat", entity: firstOf("climate") })],
      ["media-control", "Media control", "mdi:play-pause", () => ({ type: "media-control", entity: firstOf("media_player") })],
      ["history-graph", "History graph", "mdi:chart-line", () => ({ type: "history-graph", entities: [firstOf("sensor")].filter(Boolean) })],
      ["gauge", "Gauge", "mdi:gauge", () => ({ type: "gauge", entity: firstOf("sensor") })],
      ["picture-entity", "Picture entity", "mdi:image-outline", () => ({ type: "picture-entity", entity: firstOf("camera") || firstOf("light") })],
      ["map", "Map", "mdi:map-outline", () => ({ type: "map", entities: [firstOf("person")].filter(Boolean) })],
      ["area", "Area", "mdi:texture-box", () => ({ type: "area", area: Object.keys((this.hass as any)?.areas ?? {})[0] ?? "" })],
    ];
    const builtIn = all.filter(([type, name]) => hit(type, name, t(name)));
    const custom = ((window as any).customCards ?? [])
      .filter((c: any) => c?.type && !String(c.type).startsWith("glass-") && hit(c.type, c.name, c.description))
      .sort((a: any, b: any) => String(a.name ?? a.type).localeCompare(String(b.name ?? b.type)));
    const stubOf = (type: string): Cfg => {
      const cls = customElements.get(type) as unknown as { getStubConfig?: (h?: HomeAssistant) => Cfg } | undefined;
      try {
        return { type: `custom:${type}`, ...(cls?.getStubConfig?.(this._cardHass) ?? {}) };
      } catch {
        return { type: `custom:${type}` };
      }
    };
    // missing: what to install first – shown, not clickable
    const btn = (icon: string, name: string, desc: string, card: () => Cfg, missing?: string) => html`<button class="pick" ?disabled=${!!missing} @click=${() => pick(card())}>
      <ha-icon .icon=${icon}></ha-icon>
      <span><b>${name}</b>${missing ? html`<small class="missing">${missing}</small>` : desc ? html`<small>${desc}</small>` : nothing}</span>
    </button>`;
    // each kind of card folds away; a search opens the ones with hits
    const group = (key: string, title: string, n: number, body: unknown) =>
      n === 0
        ? nothing
        : html`<details class="pick-fold" ?open=${!!q && n > 0}>
            <summary class="pick-group">${title}${n > 0 ? html`<span class="count">${n}</span>` : nothing}</summary>
            <div class="picker">${body}</div>
          </details>`;
    return html`<div class="picker">
      <input
        class="search"
        type="search"
        placeholder=${t("Search cards (also HACS)…")}
        .value=${this._q ?? ""}
        @input=${(e: Event) => (this._q = (e.target as HTMLInputElement).value)}
      />
      ${group("glass", t("Glass cards"), glass.length, glass.map(([type, name, icon, desc]) => btn(icon, t(name), t(desc), () => stubFor(type, this._cardHass), missingFor(type))))}
      ${group("ha", t("Home Assistant cards"), builtIn.length, builtIn.map(([, name, icon, make]) => btn(icon, t(name), "", make)))}
      ${group("custom", t("Custom cards (HACS)"), custom.length, custom.map((c: any) => btn("mdi:puzzle-outline", c.name ?? c.type, c.description ?? "", () => stubOf(c.type))))}
      ${group("import", t("From another dashboard"), -1, this._importGroup(pick, hit, many))}
      ${group("other", t("Anything else"), -1, btn("mdi:code-braces", t("Other card (YAML)"), t("Any card by its YAML – switch the editor to code after adding"), () => ({ type: "markdown", content: "Change `type:` in this card's YAML to any card you like." })))}
    </div>`;
  }


  /** The wide YAML editor on / off: it opens on the picked card, else on the whole dashboard. */
  private _toggleWide() {
    this._wide = this._wide ? undefined : this._yamlScopes().card ? "card" : "dashboard";
    if (this._wide) this._hideInspector = false;
    this._yamlShown = undefined;
  }

  /** What the YAML editor can show for the picked node: the card itself and the panel it is in. */
  private _yamlScopes(): { card?: Path; panel?: Path } {
    let sel = this._sel;
    // in a sidebar: its card on top (an appliance's `panel`), a row as it is – the rest is its card's
    const side = this._sbCardOf(sel);
    if (side) {
      const last = sel[sel.length - 1];
      const hc = get(this._config, side) as Cfg | undefined;
      const row = typeof last === "number" ? get(this._config, sel) : undefined;
      sel = last === "__panel" && hc?.panel ? [...side, "panel"] : row && typeof row === "object" ? sel : this._sbOwner(side);
    }
    const node = sel.length ? get(this._config, sel) : undefined;
    const card = node && typeof node === "object" && !Array.isArray(node) ? sel : undefined;
    let panel: Path | undefined;
    for (let i = sel.length; i > 0 && !panel; i--) if ((get(this._config, sel.slice(0, i)) as Cfg)?.type === "custom:glass-panel") panel = sel.slice(0, i);
    return { card, panel };
  }

  /**
   * The wide YAML editor: the card, its panel or the whole dashboard as YAML, the preview
   * beside it following as you type. Text that doesn't parse is not applied.
   */
  private _yamlPane() {
    const scopes = this._yamlScopes();
    const scope = this._wide === "card" && !scopes.card ? (scopes.panel ? "panel" : "dashboard") : this._wide === "panel" && !scopes.panel ? "dashboard" : this._wide!;
    const path = scope === "card" ? scopes.card! : scope === "panel" ? scopes.panel! : [];
    const { __sources, ...dash } = this._config;
    const node = path.length ? get(this._config, path) : dash;
    // changed elsewhere (the tree, the preview, undo) or another node: fill the editor anew
    const json = JSON.stringify(node);
    const key = `${scope}|${JSON.stringify(path)}`;
    if (json !== this._yamlShown || key !== this._yamlKey) {
      this._yamlShown = json;
      this._yamlKey = key;
      this._yamlRev++;
      this._yamlErr = false;
    }
    const apply = (v: unknown) => {
      clearTimeout(this._yamlTimer);
      this._yamlTimer = window.setTimeout(() => {
        // a card keeps its type; a sidebar's row has none
        if (!v || typeof v !== "object" || Array.isArray(v) || (path.length && !(v as Cfg).type && (node as Cfg)?.type)) return void (this._yamlErr = true);
        this._yamlShown = JSON.stringify(v);
        this._set(path.length ? this._with(path, v as Cfg) : __sources ? { ...(v as Cfg), __sources } : (v as Cfg));
      }, 350);
    };
    const d = scopes.card ? describeCard(get(this._config, scopes.card) as Cfg) : undefined;
    const tab = (s: "card" | "panel" | "dashboard", label: string, on: boolean) =>
      html`<button class=${scope === s ? "on" : ""} ?disabled=${!on} @click=${() => ((this._wide = s), (this._yamlShown = undefined))}>${label}</button>`;
    return html`<div class="pane-title">
        <ha-icon .icon=${"mdi:code-json"}></ha-icon><span>${t("YAML")}</span>
        <span class="grow"></span>
        <span class="seg">
          ${tab("card", d?.title ?? t("Card"), !!scopes.card)} ${tab("panel", t("Panel"), !!scopes.panel)} ${tab("dashboard", t("Dashboard"), true)}
        </span>
        <button class="icon small" title=${t("Close")} @click=${() => this._toggleWide()}><ha-icon .icon=${"mdi:close"}></ha-icon></button>
      </div>
      <div class="hint">
        ${t(scope === "dashboard" ? "The whole dashboard." : scope === "panel" ? "The panel with all its cards." : "The picked card.")}
        ${t("The preview follows as you type; YAML that doesn't parse is not applied.")}
      </div>
      ${this._yamlErr ? html`<div class="yaml-err"><ha-icon .icon=${"mdi:alert-circle-outline"}></ha-icon>${t("Not valid YAML for this – the last valid version stays.")}</div>` : nothing}
      ${customElements.get("ha-yaml-editor")
        ? keyed(
            `${key}|${this._yamlRev}`,
            html`<ha-yaml-editor
              .hass=${this._cardHass}
              .defaultValue=${node}
              @value-changed=${(e: CustomEvent) => {
                e.stopPropagation();
                if (e.detail?.isValid === false) {
                  clearTimeout(this._yamlTimer);
                  this._yamlErr = true;
                } else {
                  this._yamlErr = false;
                  apply(e.detail?.value);
                }
              }}
            ></ha-yaml-editor>`,
          )
        : html`<div class="hint">${t("Home Assistant's YAML editor is not loaded yet – open a card's code editor once, then come back.")}</div>`}`;
  }
  private _yamlKey?: string;

  private _inspector() {
    const sel = this._sel;
    if (this._marks?.length > 1) return this._marksPane();
    if (!sel.length) {
      if (!this._dashEditor) {
        this._dashEditor = makeEditor(dashboardSpec) as EditorEl;
        this._dashEditor!.addEventListener("config-changed", (e: Event) => {
          e.stopPropagation();
          const edited = (e as CustomEvent).detail?.config;
          const c = edited && phoneScope() ? withPhone(this._main(), edited, true) : edited;
          if (c) this._set(this._config.__sources ? { ...c, __sources: this._config.__sources } : c);
        });
      }
      return html`<div class="pane-title">${t("Dashboard")}</div>
        ${phoneRow(this._main(), (c) => this._set(this._config.__sources ? { ...c, __sources: this._config.__sources } : c), true)} ${this._dashEditor}`;
    }
    this._dashEditor = undefined;
    // a whole card in a sidebar: its settings as any card's
    if (this._sbCardOf(sel) && !(typeof sel[sel.length - 1] === "number" && SB_CARDS.includes(String(sel[sel.length - 2])))) return html`${phoneSame()}${this._sbInspector(sel)}`;
    const node = get(this._config, sel);
    // an area: its cards and adding one
    if (Array.isArray(node) || node === undefined) {
      const isOverlay = sel[sel.length - 1] === "overlay";
      return html`${isOverlay
          ? html`<div class="pane-title">${t("New pop-up")}</div>
              <div class="hint">
                ${t("A glass pop-up opened by a #link – from the dock, a room or a radial menu.")}
              </div>
              <div class="newpop">
                <input
                  placeholder=${t("Name, e.g. Kitchen")}
                  .value=${this._newPop ?? ""}
                  @input=${(e: Event) => (this._newPop = (e.target as HTMLInputElement).value)}
                  @keydown=${(e: KeyboardEvent) => e.key === "Enter" && this._createPopup(sel)}
                />
                <button class="done" ?disabled=${!(this._newPop ?? "").trim()} @click=${() => this._createPopup(sel)}>${t("Create")}</button>
              </div>`
          : nothing}
        <div class="pane-title">${t("Cards in this area")}</div>
        <div class="hint">${t("Drag cards in the tree on the left to reorder them or move them to another area or panel.")}</div>
        ${this._paste(sel)} ${this._addPicker(sel)}`;
    }
    const card = node as Cfg;
    const d = describeCard(card);
    const k = kids(card);
    return html`<div class="pane-title">
        <ha-icon .icon=${d.icon}></ha-icon
        ><span class="pt-name"
          >${d.title}<small class="pane-kind" title=${String(card.type ?? "")}
            >${cardTypeName(card)}${card.layout ? html` · ${t(String(card.layout).charAt(0).toUpperCase() + String(card.layout).slice(1))}` : nothing}<code>${String(card.type ?? "")}</code></small
          ></span
        >
        <span class="grow"></span>
        <button class="menubtn" title=${`${t("Rename…")} (F2)`} @click=${() => this._startRename(sel)}><ha-icon .icon=${"mdi:rename-outline"}></ha-icon></button>
        ${customElements.get("hui-card-element-editor")
          ? html`<button
              class="menubtn ${this._yaml ? "on" : ""}"
              title=${t(this._yaml ? "Visual editor" : "Code editor (YAML)")}
              ?disabled=${!this._guiAvail && !this._yaml}
              @click=${() => (this.renderRoot.querySelector("hui-card-element-editor") as any)?.toggleMode?.()}
            >
              <ha-icon .icon=${this._yaml ? "mdi:form-select" : "mdi:code-braces"}></ha-icon>
            </button>`
          : nothing}
        ${this._menuBtn(sel)}
        <button
          class="menubtn warn"
          title=${t("Remove")}
          @click=${() => this._actions(sel).find((a) => a.danger)?.run()}
        >
          <ha-icon .icon=${"mdi:delete-outline"}></ha-icon>
        </button>
      </div>
      ${this._rename ? this._renameBox(card, sel) : nothing}
      ${popupOf(card) ? (bubblePopupIn(card) ? bubbleNotice() : nothing) : foreignNotice(card)}
      ${popupOf(card)
        ? html`<div class="popline">
            <ha-icon .icon=${"mdi:link-variant"}></ha-icon><code>${popupOf(card)!.hash}</code>
            <span class="grow"></span>
            <button class="link" @click=${() => this._showPopup(popupOf(card)!.hash)}><ha-icon .icon=${"mdi:eye-outline"}></ha-icon> ${t("Show in the preview")}</button>
          </div>`
        : nothing}
      ${this._phoneOk(sel) ? phoneRow(bareCard(card), (c) => this._set(this._with(sel, withStudioName(c, card.studio_name)))) : sel[0] === "responsive" ? nothing : phoneSame()}
      ${this._placement(sel, card)}
      ${k
        ? html`<div class="sub-add">
            ${this._paste([...sel, ...k.at])}
            ${this._picker && same(this._picker, [...sel, ...k.at])
              ? this._addPicker([...sel, ...k.at])
              : html`<button class="link" @click=${() => (this._picker = [...sel, ...k.at])}>${t("+ Add card into this panel")}</button>`}
          </div>`
        : nothing}
      ${customElements.get("hui-card-element-editor")
        ? html`${keyed(
              // a fresh editor per card: one without a visual editor leaves HA's editor in YAML for the next
              `${JSON.stringify(sel)}|${card.type}`,
              html`<hui-card-element-editor
                .hass=${this._cardHass}
                .lovelace=${this.lovelace}
                .value=${this._viewOf(sel, card)}
                .glassPlace=${this._placeOf(sel)}
                @GUImode-changed=${(e: CustomEvent) => {
                  e.stopPropagation();
                  this._yaml = !e.detail?.guiMode;
                  this._guiAvail = e.detail?.guiModeAvailable !== false;
                }}
                @config-changed=${(e: CustomEvent) => {
                  e.stopPropagation();
                  const c = e.detail?.config;
                  const was = get(this._config, sel) as Cfg | undefined;
                  // without its Studio name, which the editor never saw: the same card back is no change
                  if (c && JSON.stringify(c) !== JSON.stringify(was && this._viewOf(sel, was))) this._writeCard(sel, c);
                }}
              ></hui-card-element-editor>`,
            )}`
        : this._ownEditor(card, sel)}`;
  }

  /** "Paste: …" for the card on the clipboard (shared with the small editor and other dashboards). */
  private _paste(list: Path, at?: number) {
    const c = getClip();
    if (!c) return nothing;
    return html`<span class="paste-row"
      ><button
        class="link paste"
        title=${t(c.cut ? "Moves the cut card here" : "Adds a copy of the copied card here")}
        @click=${() => {
          this._addAt = undefined;
          this._pasteClip(list, at);
        }}
      >
        <ha-icon .icon=${"mdi:content-paste"}></ha-icon> ${t("Paste")}: ${clipTitle(c)}
      </button>
      ${c.cut
        ? nothing
        : html`<button class="menubtn" title=${t("Empty the clipboard")} @click=${() => setClip()}><ha-icon .icon=${"mdi:close"}></ha-icon></button>`}</span
    >`;
  }

  /** The clipboard's cards into `list`, made to work here (see _import); what was cut leaves the clipboard. */
  private _pasteClip(list: Path, at?: number) {
    const c = getClip();
    if (!c) return;
    const cards = structuredClone(c.cards) as Cfg[];
    this._import(cards, () => {
      this._insert(list, cards[0], at);
      this._insertRest(cards.slice(1));
    });
    if (c.cut) setClip();
  }

  private _setWire(on: boolean) {
    this._wire = on;
    this._hover = undefined;
    this._plus = undefined;
    try {
      localStorage.setItem("glass-studio-wire", on ? "1" : "0");
    } catch {
      /* private mode */
    }
  }

  private _close() {
    this.flush();
    this.onClose?.();
  }

  /** Unsaved changes made here. */
  private get _dirty() {
    return this._past.length > 0;
  }

  /** Is there anything to save? Also what waits from before: a view the save adds, a card changed in HA's own dialog. */
  private get _toSave() {
    if (this._dirty || this._host?.newView) return true;
    const d = this.haDialog;
    if (!d) return false;
    const was = d._params?.cardConfig;
    return !was || !equal(d._cardConfig ?? this._main(), was);
  }

  declare _confirmCancel: boolean;

  /** Pop-up dashboards changed here: what to write to each (merged with what was saved there meanwhile). */
  private _sourceTargets(): Map<string | null, Target> {
    const out = new Map<string | null, Target>();
    for (const [url, cfg] of Object.entries((this._config.__sources ?? {}) as Record<string, Cfg>))
      if (this._srcBase[url] !== undefined && JSON.stringify(cfg) !== this._srcBase[url]) out.set(url, { base: this._srcBase[url], next: cfg });
    return out;
  }

  /**
   * Writes dashboards straight to HA. Each is read again first: what someone saved there
   * meanwhile is merged in. Where both changed the same place nothing is written and the
   * user is asked (`again` saves with their version there). The version saved over is kept
   * in this browser (Undo the last save).
   */
  private async _write(targets: Map<string | null, Target>, again: () => void, force = false): Promise<Map<string | null, Written> | undefined> {
    const hass = this.hass as any;
    const out = new Map<string | null, Written & { now: Cfg }>();
    const places: string[] = [];
    for (const [url, tg] of targets) {
      const now = await loadConfig(hass, url);
      const base = JSON.parse(tg.base) as Cfg;
      const next = JSON.parse(JSON.stringify(tg.next)) as Cfg;
      if (equal(now, base)) {
        out.set(url, { now, cfg: next, path: tg.card, merged: false });
        continue;
      }
      // the edited card is marked: cards added before it may have moved it
      if (tg.card) (get(next, tg.card) as Cfg)[HERE] = true;
      const { value: cfg, conflicts } = merge(base, next, now);
      const path = tg.card && findGlass(cfg).find((x) => (get(cfg, x.path) as Cfg)[HERE])?.path;
      if (path) delete (get(cfg, path) as Cfg)[HERE];
      for (const c of conflicts) {
        const place = typeof c.type === "string" && c.type.startsWith("custom:") ? describeCard(c).title : String(c.title ?? c.path ?? url ?? t("Overview"));
        if (!places.includes(place)) places.push(place);
      }
      out.set(url, { now, cfg, path, merged: true });
    }
    if (places.length && !force) {
      this._askConflict(`${t("Someone else changed the same place meanwhile – nothing was saved yet:")} ${places.slice(0, 3).join(", ")}${places.length > 3 ? "…" : ""}.`, again);
      return undefined;
    }
    for (const [url, w] of out) {
      await backup(url, w.now, w.cfg);
      const save = targets.get(url)!.save;
      await (save ? save(w.cfg) : saveConfig(hass, url, w.cfg));
      if (url !== null && this._srcBase[url] !== undefined) {
        this._srcBase[url] = JSON.stringify(w.cfg);
        // edits made while it was saving stay on top
        const open = this._config.__sources?.[url];
        if (w.merged && open) this._attachSources({ [url]: merge(targets.get(url)!.next, open, w.cfg).value });
      }
    }
    return out;
  }

  /** Both sides changed the same place: whose version stays is the user's choice. */
  private _askConflict(text: string, again: () => void) {
    this._notice = undefined;
    this._conflict = { text, again };
  }

  /** Conflict: takes the version in HA; what was changed here goes. */
  private async _loadTheirs() {
    this._conflict = undefined;
    if (this.standalone && this._host) {
      this._past = [];
      await this.openDashboard(this._host.url, this._host.which);
    } else {
      this._cancel(true);
      await this._panel()?._fetchConfig?.(false);
    }
  }

  /** Standalone Save: the pop-up dashboards changed here and the dashboard with the edited card. */
  private async _saveDirect(force = false) {
    const h = this._host;
    if (!h || this._busy) return;
    if (h.mode === "yaml") {
      this._notice = { kind: "warn", text: t("This dashboard is kept in YAML files – the editor shows it but cannot save it.") };
      return;
    }
    this._busy = true;
    this._conflict = undefined;
    const again = () => void this._saveDirect(true);
    try {
      const targets = this._sourceTargets();
      const before = this._config;
      const main = this._main();
      const json = JSON.stringify(main);
      let done: Map<string | null, Written> | undefined;
      if (json !== h.card || h.newView) {
        // the dashboard may be a pop-up source of its own: one write with both changes
        const own = targets.get(h.url) ?? { base: h.base, next: h.full };
        let next: Cfg;
        let path = h.path;
        if (h.newView) {
          next = structuredClone(own.next);
          next.views = [...(next.views ?? []), { title: "Glass", path: "glass", type: "panel", cards: [main] }];
          path = ["views", next.views.length - 1, "cards", 0];
        } else next = putAt(own.next, h.path, main);
        targets.set(h.url, { base: own.base, next, card: path });
        if (!(done = await this._write(targets, again, force))) return;
        const w = done.get(h.url)!;
        const at = w.path ?? path;
        const saved = get(w.cfg, at) as Cfg;
        const hits = findGlass(w.cfg);
        this._host = { ...h, full: w.cfg, base: JSON.stringify(w.cfg), path: at, card: JSON.stringify(saved), newView: false, hits, which: Math.max(0, hits.findIndex((x) => same(x.path, at))) };
        if (w.merged) {
          // what others changed shows here too; edits made while it was saving stay on top
          const { __sources } = this._config;
          const card = merge(main, this._main(), saved).value;
          this._config = __sources ? { ...card, __sources } : card;
          this._sent = this._main();
          this._sel = [];
        }
        // a pop-up source that is this dashboard: its copy carries the saved card too
        if (h.url !== null && this._config.__sources?.[h.url]) {
          this._attachSources({ [h.url]: w.cfg });
          this._srcBase[h.url] = JSON.stringify(w.cfg);
        }
      } else {
        if (!targets.size) {
          this._notice = { kind: "ok", text: t("Everything is saved – nothing has changed since") };
          return;
        }
        if (!(done = await this._write(targets, again, force))) return;
        // pop-ups of this very dashboard: the next save starts from what is there now
        const w = done.get(h.url);
        if (w && !w.merged) this._host = { ...h, full: w.cfg, base: JSON.stringify(w.cfg) };
      }
      const merged = [...done.values()].some((w) => w.merged);
      if (merged || this._config === before) {
        this._past = [];
        this._future = [];
      }
      this._notice = { kind: "ok", text: t(merged ? "Saved – together with what was changed elsewhere meanwhile" : "Saved") };
    } catch (e: any) {
      this._notice = { kind: "error", text: `${t("Saving failed:")} ${e?.message ?? e}` };
    } finally {
      this._busy = false;
    }
  }

  /** Standalone: puts back the version of the dashboard this browser kept before the last save. */
  private async _restore() {
    const h = this._host;
    if (!h || h.mode === "yaml") return;
    const b = await lastBackup(h.url);
    if (!b) {
      this._notice = { kind: "warn", text: t("No earlier version of this dashboard is kept in this browser.") };
      return;
    }
    try {
      const now = await loadConfig(this.hass as any, h.url);
      const mine = untouchedSince(b, now);
      const newer = mine === false ? ` ${t("The dashboard was changed again after that save – those changes go too. The version in place now is kept, Undo the last save brings it back.")}` : "";
      if (!confirm(`${t("Put back the version saved over at")} ${new Date(b.time).toLocaleString()}?${newer} ${t("Changes not saved here are lost.")}`)) return;
      // not (surely) what was saved from here: keep it before it goes
      if (!mine) await backup(h.url, now, b.config);
      await saveConfig(this.hass as any, h.url, b.config);
      await dropBackup(b.id!);
      this._past = [];
      await this.openDashboard(h.url, h.which);
      this._notice = { kind: "ok", text: t("The earlier version is back") };
    } catch (e: any) {
      this._notice = { kind: "error", text: `${t("Saving failed:")} ${e?.message ?? e}` };
    }
  }

  /** Standalone: edits a dashboard's glass-dashboard card (the `which`-th); none yet – a new one on Save. */
  async openDashboard(url: string | null, which = 0) {
    if (this._dirty && !confirm(t("Discard the changes?"))) {
      this.requestUpdate();
      return;
    }
    this._busy = true;
    try {
      this._dashList ??= await listDashboards(this.hass as any);
      const info = this._dashList.find((d) => d.url === url) ?? { url, title: url ?? "Overview", mode: "storage" as const };
      forgetSources();
      const full = await loadConfig(this.hass as any, url);
      const hits = findGlass(full);
      // one there only for the pop-ups of another: they are edited with that one
      if (url !== null && !hits.length && JSON.stringify(full).match(/custom:glass-popup|"pop-up"/)) {
        if (!this._popHomes) await this._findPops();
        const by = this._popHomes?.only[url];
        const list = this._dashList ?? [];
        // (a demo's: the demo they are of, else the first one in the sidebar)
        const to = by?.find((u) => popupsOf(u) === url) ?? by?.find((u) => !list.find((d) => d.url === u)?.hidden) ?? by?.[0];
        if (to) {
          const open = new Set(this._collapsed ?? []);
          open.delete("pops");
          this._collapsed = open;
          this._busy = false;
          await this.openDashboard(to);
          // (its row in the structure picked, so it scrolls there)
          const pops = this._areas().find((a) => a.name === "overlay");
          if (pops) this._sel = pops.path;
          this._notice = { kind: "ok", text: t("“{pops}” holds only the pop-ups of “{name}”. You edit them here, under Pop-ups in the structure – Save keeps them there.", { pops: this._titleOf(url), name: this._titleOf(to) }) };
          return;
        }
      }
      const hit = hits[which] ?? hits[0];
      const card = hit ? (get(full, hit.path) as Cfg) : { type: "custom:glass-dashboard", ...structuredClone(DEFAULT_WALLPAPER), time_tint: false };
      this._host = { url, mode: info.mode, full, base: JSON.stringify(full), path: hit?.path ?? [], card: hit ? JSON.stringify(card) : "", newView: !hit, hits, which: hit ? hits.indexOf(hit) : 0 };
      this.lovelace = { config: full, urlPath: url, mode: info.mode, editMode: true, locale: (this.hass as any)?.locale };
      setEditedDashboard(url);
      this._closePopup();
      this._conflict = undefined;
      this._srcKey = undefined;
      this._srcBase = {};
      this._srcPops = [];
      this._config = structuredClone(card);
      this._past = [];
      this._future = [];
      this._sel = [];
      this._notice =
        info.mode === "yaml"
          ? { kind: "warn", text: t("This dashboard is kept in YAML files – the editor shows it but cannot save it.") }
          : hit
            ? undefined
            : this._popHomes?.unused.includes(url ?? "")
              ? { kind: "warn", text: t("This dashboard holds only old pop-ups of a demo and nothing uses them. You don't need it.") }
              : { kind: "warn", text: t("This dashboard has no glass dashboard yet – Save adds a view “Glass” with one.") };
      try {
        localStorage.setItem(LAST_KEY, JSON.stringify(url));
      } catch {
        /* private mode */
      }
    } catch (e: any) {
      this._notice = { kind: "error", text: `${t("The dashboard could not be loaded:")} ${e?.message ?? e}` };
    } finally {
      this._busy = false;
      this._noteHouse();
      this._offerHouse();
    }
  }

  /** Standalone: which dashboard (and which of its glass dashboards) is edited. */
  private _hostBar() {
    const h = this._host;
    const list = this._pickable(h?.url);
    return html`<span class="host">
      ${this._galleryButton()}
      ${this._openMenu(list, h?.url, (url) => void this.openDashboard(url))}
      ${h?.url && h.mode === "storage" && (this.hass as any)?.user?.is_admin
        ? html`<button class="icon" title=${t("Rename the dashboard")} aria-label=${t("Rename the dashboard")} ?disabled=${this._busy} @click=${() => void this._renameDash()}><ha-icon .icon=${"mdi:rename-outline"}></ha-icon></button>`
        : nothing}
      ${h && h.hits.length > 1
        ? html`<select title=${t("Glass dashboard in it")} @change=${(e: Event) => void this.openDashboard(h.url, Number((e.target as HTMLSelectElement).value))}>
            ${h.hits.map((x, i) => html`<option value=${i} ?selected=${i === h.which}>${x.label}</option>`)}
          </select>`
        : nothing}
    </span>`;
  }

  /** The dashboard's name in the sidebar; for the newest demo, which the cards write over, a copy under that name. */
  private async _renameDash() {
    const url = this._host?.url;
    if (!url) return;
    const kind = (await demoWritten(this.hass as any, url).catch(() => undefined)) ?? "plain";
    if (kind === "newest" && this._dirty) {
      this._notice = { kind: "warn", text: t("Save first") };
      return;
    }
    askName({
      now: this._titleOf(url),
      // (changed here and not saved yet: theirs with the save anyway)
      kind: kind === "demo" && this._dirty ? "plain" : kind,
      ready: (name) => void this._renameTo(url, name, kind === "newest"),
    });
  }
  private async _renameTo(url: string, name: string, copy: boolean) {
    if (this._busy) return;
    this._busy = true;
    try {
      if (copy) {
        const mine = await keepDemoAsOwn(this.hass as any, url, name);
        this._busy = false;
        await this._showDemo(mine.url, t("“{name}” is in the sidebar. This one is yours, the cards never write over it.", { name }));
        return;
      }
      const cfg = await renameDashboard(this.hass as any, url, name);
      const h = this._host;
      // the demo's mark changed with it: the next save starts from there
      if (cfg && h?.url === url) {
        const { glass_demo: a, ...now } = cfg;
        const { glass_demo: b, ...was } = JSON.parse(h.base) as Cfg;
        if (equal(now, was)) this._host = { ...h, full: { ...h.full, glass_demo: a }, base: JSON.stringify(cfg) };
      }
      this._dashList = await listDashboards(this.hass as any).catch(() => this._dashList);
      this._notice = { kind: "ok", text: t("The dashboard is called “{name}” now.", { name }) };
    } catch (e: any) {
      this._notice = { kind: "error", text: `${t("The dashboard could not be renamed:")} ${e?.message ?? e}` };
    } finally {
      this._busy = false;
    }
  }

  /** Over HA's card dialog: the same picker of dashboards; another one opens at its own address, in the studio. */
  private _dialogBar() {
    const here = (this.lovelace as any)?.urlPath ?? this._panel()?.lovelace?.urlPath ?? null;
    // the Overview only when it is the one edited: its address differs between versions of HA
    const list = this._pickable(here).filter((d) => d.url === here || d.url !== null);
    return html`<span class="host">
      ${this._galleryButton()}
      ${list.some((d) => d.url === here)
        ? this._openMenu(list, here, (url) => this._mayLeave() && this._goTo(url ?? ""))
        : html`<span class="title">Dashboard Studio</span>`}
    </span>`;
  }

  /** Open, as in any program: the folder opens the list of dashboards; beside it the name of the one open now. */
  private _openMenu(list: DashInfo[], here: string | null | undefined, pick: (url: string | null) => void) {
    const name = (d: DashInfo) => `${d.url === null ? t("Overview") : d.title}${d.mode === "yaml" ? " (YAML)" : ""}`;
    const now = list.find((d) => d.url === here);
    const toggle = async () => {
      this._opening = !this._opening;
      await this.updateComplete;
      if (this._opening) (this.renderRoot.querySelector(".openmenu .on") ?? this.renderRoot.querySelector(".openmenu button"))?.scrollIntoView({ block: "nearest" });
      (this.renderRoot.querySelector(".openmenu .on") as HTMLElement | null)?.focus();
    };
    const keys = (e: KeyboardEvent) => {
      const by = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
      if (!by) return;
      e.preventDefault();
      e.stopPropagation();
      const all = [...(e.currentTarget as HTMLElement).querySelectorAll("button")];
      all[(all.indexOf(e.target as HTMLButtonElement) + by + all.length) % all.length]?.focus();
    };
    return html`<span class="opener">
        <button class="icon ${this._opening ? "on" : ""}" title=${t("Open a dashboard")} aria-label=${t("Open a dashboard")} aria-haspopup="menu" aria-expanded=${this._opening ? "true" : "false"} ?disabled=${this._busy} @click=${toggle}>
          <ha-icon .icon=${"mdi:folder-open-outline"}></ha-icon>
        </button>
        ${this._opening
          ? html`<div class="openmenu" role="menu" aria-label=${t("Open a dashboard")} @keydown=${keys}>
              ${list.map(
                (d) => html`<button
                  role="menuitemradio"
                  class=${d.url === here ? "on" : ""}
                  aria-checked=${d.url === here ? "true" : "false"}
                  @click=${() => {
                    this._opening = false;
                    if (d.url !== here) pick(d.url);
                  }}
                >
                  <ha-icon .icon=${d.url === here ? "mdi:check" : "mdi:view-dashboard-outline"}></ha-icon><span>${name(d)}</span>
                </button>`,
              )}
            </div>`
          : nothing}
      </span>
      ${now ? html`<b class="dashname" title=${`${t("Dashboard to edit")}: ${name(now)}`}>${name(now)}</b>` : nothing}`;
  }

  /* The labels of the bar and of the row over the preview: what a button does, at once under it – the browser's `title` comes late and small. */
  private _tipOf?: HTMLElement;
  private _tipText = "";
  private _tipTimer = 0;
  private _tipOver = (e: Event) => {
    if ((e as PointerEvent).pointerType === "touch") return;
    const el = (e.target as Element).closest<HTMLElement>("[title], [data-tipped]");
    if (el === this._tipOf) return;
    // from one icon to the next: no wait
    const shown = !!this.renderRoot.querySelector(".bartip.on");
    this._tipEnd();
    if (!el) return;
    this._tipOf = el;
    this._tipText = el.title;
    el.dataset.tipped = "";
    el.removeAttribute("title");
    this._tipTimer = window.setTimeout(() => this._tipShow(), shown ? 0 : 250);
  };
  private _tipFocus = (e: Event) => void ((e.target as Element).matches(":focus-visible") && this._tipOver(e));
  private _tipShow() {
    const el = this._tipOf;
    const tip = this.renderRoot.querySelector<HTMLElement>(".bartip");
    if (!el || !tip || !this._tipText) return;
    // its word is on the button already, or its list is open
    const word = el.querySelector<HTMLElement>(".lbl");
    if ((word?.offsetWidth && word.textContent === this._tipText) || el.getAttribute("aria-expanded") === "true") return;
    tip.textContent = this._tipText;
    const at = el.getBoundingClientRect();
    const half = tip.offsetWidth / 2;
    tip.style.left = `${Math.max(8, Math.min(window.innerWidth - 2 * half - 8, at.x + at.width / 2 - half))}px`;
    tip.style.top = `${at.bottom + 6}px`;
    tip.classList.add("on");
  }
  private _tipEnd = () => {
    clearTimeout(this._tipTimer);
    this.renderRoot.querySelector(".bartip")?.classList.remove("on");
    const el = this._tipOf;
    this._tipOf = undefined;
    if (!el) return;
    delete el.dataset.tipped;
    // (a title drawn meanwhile is the newer one)
    if (!el.title) el.title = this._tipText;
  };
  /** The icon under the pointer got another label (a click changed what it does). */
  private _tipRenew() {
    if (!this._tipOf?.title) return;
    this._tipText = this._tipOf.title;
    this._tipOf.removeAttribute("title");
    if (this.renderRoot.querySelector(".bartip.on")) this._tipShow();
  }

  /** New dashboard, in the bar: an administrator's, in the studio on its own and over HA's card dialog. */
  private _galleryButton() {
    if (!this.hass?.user?.is_admin) return nothing;
    return html`<button class="icon" title=${t("New dashboard")} aria-label=${t("New dashboard")} ?disabled=${this._busy} @click=${() => void this._openGallery()}>
      <ha-icon .icon=${"mdi:file-plus-outline"}></ha-icon>
    </button>`;
  }

  private async _openGallery() {
    // over HA's card dialog nothing listed the dashboards yet: which ones are here already
    this._dashList ??= await listDashboards(this.hass as any).catch(() => undefined);
    this._gallery = true;
  }

  /** The dashboards to add, by their pictures: the demos, and one built from the user's own rooms. */
  private _galleryView() {
    const night = !!this._galleryNight;
    const have = (url: string) => this._dashList?.find((x) => x.url === url);
    const time = (on: boolean, icon: string, name: string) => html`<button class=${night === on ? "on" : ""} aria-pressed=${night === on} @click=${() => (this._galleryNight = on)}>
      <ha-icon .icon=${icon}></ha-icon><span>${t(name)}</span>
    </button>`;
    return html`<div class="gallery" role="dialog" aria-modal="true" aria-label=${t("New dashboard")}>
      <div class="gallery-in">
        <header>
          <div>
            <h2>${t("New dashboard")}</h2>
            <p>${t("Each runs on a made-up home – nothing it does reaches your devices. It opens beside your dashboards.")}</p>
          </div>
          <span class="seg">${time(false, "mdi:white-balance-sunny", "Day")}${time(true, "mdi:weather-night", "Night")}</span>
          <button class="icon" title=${t("Close")} @click=${() => (this._gallery = false)}><ha-icon .icon=${"mdi:close"}></ha-icon></button>
        </header>
        <div class="gallery-grid">
          ${Object.values(DEMOS).map((d) => {
            const mine = have(d.url);
            const pic = (n: boolean) => html`<img class=${n === night ? "on" : ""} src=${assetUrl(`glass:demo/preview-${d.kind}${n ? "-night" : ""}.webp`)!} alt="" draggable="false" />`;
            return html`<article>
              <button class="shot" aria-label=${`${t(mine ? "Open it" : "Add")}: ${d.name}`} ?disabled=${this._busy} @click=${() => void this._addDemo(d.kind)}>${pic(false)}${pic(true)}</button>
              <div class="about">
                <div><h3>${d.name}</h3><p>${t(d.text)}</p></div>
                <button class="done" ?disabled=${this._busy} @click=${() => void this._addDemo(d.kind)}>${t(mine ? "Open it" : "Add")}</button>
              </div>
              ${mine?.hidden ? html`<button class="quiet" ?disabled=${this._busy} @click=${() => void this._showHidden(d.url)}>${t("Show in the sidebar")}</button>` : nothing}
            </article>`;
          })}
        </div>
        <section class="own">
          <ha-icon .icon=${"mdi:home-variant-outline"}></ha-icon>
          <div><h3>${STARTER_TITLE}</h3><p>${t("A Glass dashboard from your own areas: their lights, blinds and temperatures")}</p></div>
          <button class="quiet" ?disabled=${this._busy} @click=${() => void this._addStarter()}>${t(have(STARTER_URL) ? "Open it" : "Add")}</button>
        </section>
      </div>
    </div>`;
  }

  /** Over HA's card dialog another dashboard can't open in place of the card edited: its changes go, once asked. */
  private _mayLeave(): boolean {
    return this.standalone || !this._dirty || confirm(t("Discard the changes?"));
  }

  /** The dialog closed, the added dashboard opened at its own address, in the studio. */
  private _goTo(url: string) {
    this._cancel(true);
    history.pushState(null, "", `/${url}/0?glass-studio=${url}`);
    window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
  }

  /** Adds the dashboard built from the user's areas (once) and opens it here. */
  private async _addStarter() {
    if (!this._mayLeave()) return;
    this._gallery = false;
    this._busy = true;
    try {
      const url = await addStarterDashboard(this.hass as any);
      if (!this.standalone) return this._goTo(url);
      this._dashList = await listDashboards(this.hass as any).catch(() => this._dashList);
      this._busy = false;
      await this.openDashboard(url);
      this._notice = { kind: "ok", text: t("The dashboard is in the sidebar as “{name}”. Rooms without lights, blinds or a temperature were left out.", { name: this._titleOf(url) }) };
    } catch (e: any) {
      this._busy = false;
      this._notice = { kind: "error", text: `${t("The dashboard could not be created:")} ${e?.message ?? e}` };
    }
  }

  /* ── the demo: the newest one beside a changed one ── */

  /** The dashboard being edited: its url (HA's dialog: the dashboard on screen). */
  private _editedUrl(): string | null | undefined {
    return this.standalone ? this._host?.url : (this.lovelace as any)?.urlPath;
  }

  /** Demos older than the cards': unchanged ones brought up to date, changed ones offered the newest. */
  private async _checkDemo() {
    const res = await checkDemos(this.hass as any, this._editedUrl()).catch(() => undefined);
    if (!res) return;
    // the first time here: a welcome (kept in HA's user data – once per person, not per device)
    await this.hass
      ?.callWS<{ value?: unknown }>({ type: "frontend/get_user_data", key: WELCOME_KEY })
      .then((r) => (this._welcome = !r?.value))
      .catch(() => undefined);
    this._roomsOffer = await offerRooms(this.hass as any).catch(() => false);
    if (res.updated.length) {
      this._dashList = await listDashboards(this.hass as any).catch(() => this._dashList);
      if (this.standalone && res.updated.includes(this._host?.url ?? "") && !this._dirty) await this.openDashboard(this._host!.url);
      // (after what the opening has to say, e.g. that the pop-ups are edited here)
      const said = this._notice?.kind === "ok" ? `${this._notice.text} ` : "";
      this._notice = { kind: "ok", text: said + t("The demo dashboard was brought up to the newest demo.") };
    }
    this._demoOffer = res.outdated.filter((d) => {
      try {
        return localStorage.getItem(`glass-demo-skip:${d.url}`) !== demoOf(d.url)?.version;
      } catch {
        return true;
      }
    });
    await this._findPops();
    this._demoTold = true;
    await this.hass
      ?.callWS<{ value?: { at?: string; tried?: boolean } | null }>({ type: "frontend/get_user_data", key: HOUSE_KEY })
      .then((r) => (this._houseTold = r?.value ?? {}))
      .catch(() => undefined);
    this._noteHouse();
    this._offerHouse();
  }

  /* ── dashboards that hold only pop-ups ── */

  /** A dashboard's title as the sidebar has it. */
  private _titleOf(url: string): string {
    return this._dashList?.find((d) => d.url === url)?.title ?? demoTitle(url);
  }

  /** Looks for them in every dashboard: once the studio is up, and after something changed in them. */
  private async _findPops() {
    const list = await listDashboards(this.hass as any).catch(() => undefined);
    if (!list) return;
    this._dashList = list;
    this._popHomes = await popupHomes(this.hass as any, list).catch(() => this._popHomes);
  }

  /** The dashboards to pick from: not those there only for the pop-ups of another (edited with it), but for the one open. */
  private _pickable(here: string | null | undefined): DashInfo[] {
    return (this._dashList ?? []).filter((d) => d.url === here || d.url === null || !(this._popHomes ? d.url in this._popHomes.only || this._popHomes.unused.includes(d.url) : isDemoPopups(d.url)));
  }

  /** "Not now", "Keep it": not asked about again in this browser. */
  private _kept(url: string): boolean {
    try {
      return localStorage.getItem(`glass-pops-kept:${url}`) === "1";
    } catch {
      return false;
    }
  }
  private _keep(url: string) {
    try {
      localStorage.setItem(`glass-pops-kept:${url}`, "1");
    } catch {
      /* private mode */
    }
    this.requestUpdate();
  }

  /** The dashboards this one takes pop-ups from, if they can be moved in: none of them shared with another. */
  private _movable(): boolean {
    const url = this._host?.url;
    if (!this.standalone || !url || this._host?.mode !== "storage" || !this._popHomes) return false;
    const from = this._sources().filter((s) => s.dashboard && s.dashboard !== url);
    // (pop-ups kept in YAML files stay there: a copy wouldn't follow them)
    const yaml = (u: string) => this._dashList?.find((d) => d.url === u)?.mode === "yaml";
    return from.length > 0 && !from.some((s) => yaml(s.dashboard)) && from.every((s) => this._popHomes!.only[s.dashboard!]?.every((u) => u === url));
  }
  /** Offered above the preview for a demo (its owner didn't choose two dashboards); any other has the button in the tree. */
  private _offerMove(): boolean {
    const url = this._host?.url;
    return !!url && !this._demoOffer?.length && this._movable() && !this._kept(url) && this._sources().some((s) => isDemoPopups(s.dashboard));
  }

  private async _moveInside() {
    const url = this._host?.url;
    if (!url || this._busy || this._dirty) return;
    this._busy = true;
    try {
      const moved = await movePopupsInside(this.hass as any, url);
      this._busy = false;
      const which = this._host?.which ?? 0;
      await this.openDashboard(url, which);
      await this._findPops();
      if (moved) this._notice = { kind: "ok", text: t("The pop-ups are inside this dashboard now – under Pop-ups in the structure.") };
    } catch (e: any) {
      this._busy = false;
      this._notice = { kind: "error", text: `${t("The pop-ups could not be moved:")} ${e?.message ?? e}` };
    }
  }

  private async _deletePops(url: string) {
    const name = this._titleOf(url);
    if (!confirm(t("Delete “{name}” from Home Assistant?", { name }))) return;
    this._busy = true;
    try {
      // something may use it since it was looked for
      await this._findPops();
      if (this._popHomes?.unused.includes(url)) {
        await deletePopups(this.hass as any, url);
        await this._findPops();
        this._notice = { kind: "ok", text: t("“{name}” was removed. Your own dashboards weren't touched.", { name }) };
      }
    } catch (e: any) {
      this._notice = { kind: "error", text: `${e?.message ?? e}` };
    } finally {
      this._busy = false;
    }
  }

  /** the demos are checked: what there is to say about them is known */
  private _demoTold = false;

  /** The background is the photo of a ready house, its live weather off. */
  private _houseStill(): boolean {
    const c = this._main() as { house?: HouseConfig; wallpaper?: string };
    const h = houseOf(c.house);
    return h ? !!h.still : /^glass:house-/.test(String(c.wallpaper ?? ""));
  }

  /**
   * Live weather offered over such a photo: one message, once per person – and only when there is no other.
   * Whatever they do with it, it does not come back; a button above the preview stays until they have tried the weather (_noteHouse).
   */
  private _offerHouse() {
    const quiet = () => this._demoTold && !this._notice && !this._welcome && !this._demoOffer?.length && !this._roomsOffer && !this._offerMove() && !this._popHomes?.unused.some((u) => !this._kept(u)) && this._houseStill() && !phoneScope();
    const told = this._houseTold;
    if (!told || told.at || told.tried || !quiet()) return;
    this._houseOffer = true;
    this._tellHouse({ at: new Date().toISOString() });
  }
  private _tellHouse(more: { at?: string; tried?: boolean }) {
    this._houseTold = { ...this._houseTold, ...more };
    void this.hass?.callWS({ type: "frontend/set_user_data", key: HOUSE_KEY, value: this._houseTold }).catch(() => undefined);
  }
  /** Whoever has had a house with weather knows of it: back on a picture, neither the message nor the button comes again. */
  private _noteHouse() {
    if (!this._houseTold || this._houseTold.tried) return;
    const cfg = (this._main() as { house?: HouseConfig }).house;
    const h = houseOf(cfg);
    if (!cfg?.own && (!h || h.still)) return;
    this._houseOffer = false;
    this._tellHouse({ tried: true });
  }

  /** Appearance → Background of the dashboard, the houses to pick from. */
  private async _showHouses() {
    this._houseOffer = false;
    this._sel = [];
    // from a card's settings, or the whole dashboard's code: its own settings come with the next drawing
    this._wide = undefined;
    this._hideInspector = false;
    for (let i = 0; i < 10; i++) {
      await this.updateComplete;
      const ed = this._dashEditor as (EditorEl & { showHouses?(): Promise<void> }) | undefined;
      if (ed?.isConnected) return void ed.showHouses?.();
      await new Promise((r) => setTimeout(r, 50));
    }
  }

  /** A demo dashboard written or kept: opened here (in HA's dialog: where it is told). */
  private async _showDemo(url: string, text: string) {
    await this._findPops();
    if (this.standalone) await this.openDashboard(url);
    this._notice = { kind: "ok", text };
  }

  private async _demoAct(d: DemoState, act: "newest" | "replace" | "keep" | "later") {
    if (act === "later") {
      try {
        localStorage.setItem(`glass-demo-skip:${d.url}`, demoOf(d.url)?.version ?? "");
      } catch {
        /* private mode */
      }
    }
    if (act === "replace" && !confirm(t("Replace it with the newest demo? What you changed is kept in this browser – Undo the last save puts it back."))) return;
    this._demoOffer = this._demoOffer?.filter((x) => x !== d);
    if (act === "later") return;
    this._busy = true;
    try {
      if (act === "newest") {
        const url = await writeLatestDemo(this.hass as any, d.url);
        this._busy = false;
        await this._showDemo(url, t("The newest demo is in the sidebar as “{name}”. Yours stays as it is.", { name: this._titleOf(url) }));
      } else if (act === "replace") {
        const url = await replaceDemo(this.hass as any, d.url);
        this._busy = false;
        await this._showDemo(url, t("The demo is the newest one now."));
      } else {
        const mine = await keepDemoAsOwn(this.hass as any, d.url);
        this._busy = false;
        await this._showDemo(d.url, t("Yours is kept as “{name}” in the sidebar; this is the newest demo now.", { name: mine.title }));
      }
    } catch (e: any) {
      this._busy = false;
      this._notice = { kind: "error", text: `${t("The demo dashboard could not be added:")} ${e?.message ?? e}` };
    }
  }

  /** The newest demo removed (with its pop-ups); the user's demo opened, if any. */
  private async _deleteLatest() {
    const d = demoOf(this._editedUrl());
    if (!d) return;
    const name = this._titleOf(d.latest);
    if (!confirm(t("Delete “{name}” from Home Assistant?", { name }))) return;
    this._busy = true;
    try {
      await deleteDemo(this.hass as any, d.latest);
      await this._findPops();
      this._busy = false;
      await this.openDashboard(this._dashList?.some((x) => x.url === d.url) ? d.url : null);
      this._notice = { kind: "ok", text: t("“{name}” was removed. Your own dashboards weren't touched.", { name }) };
    } catch (e: any) {
      this._busy = false;
      this._notice = { kind: "error", text: `${e?.message ?? e}` };
    }
  }

  /** The welcome read: not shown again. */
  private _welcomeSeen() {
    this._welcome = false;
    void this.hass?.callWS({ type: "frontend/set_user_data", key: WELCOME_KEY, value: { at: new Date().toISOString() } }).catch(() => undefined);
  }

  /** "Not now" to the rooms demo: asked again with a newer one. */
  private _roomsNotNow() {
    this._roomsOffer = false;
    void roomsLater(this.hass as any);
  }

  /** A hidden demo shown in the sidebar too. */
  private async _showHidden(url: string) {
    this._busy = true;
    try {
      await showInSidebar(this.hass as any, url);
      this._dashList = await listDashboards(this.hass as any).catch(() => this._dashList);
      this._notice = { kind: "ok", text: t("“{name}” is in the sidebar now.", { name: this._titleOf(url) }) };
    } catch (e: any) {
      this._notice = { kind: "error", text: `${e?.message ?? e}` };
    } finally {
      this._busy = false;
    }
  }

  /** Under the bar: a newer demo for a changed one; on the newest demo, what it is. */
  private _demoBars() {
    const offers = (this._demoOffer ?? []).map((d) => {
      const latest = d.url === demoOf(d.url)?.latest;
      const news = d.news.map((n) => t(n)).join(" · ");
      return html`<div class="notice demo">
        <ha-icon .icon=${"mdi:creation-outline"}></ha-icon>
        <span
          >${latest
            ? t("A new demo dashboard is available. “{name}” has changes of yours – keep them as your own dashboard, or replace them.", { name: this._titleOf(d.url) })
            : t("A new demo dashboard is available. Your “{name}” stays as you changed it – the new one opens beside it.", { name: this._titleOf(d.url) })}${news ? html`<small>${t("New:")} ${news}</small>` : nothing}</span
        >
        ${latest
          ? html`<button class="quiet" ?disabled=${this._busy} @click=${() => void this._demoAct(d, "keep")}>${t("Keep mine as my own")}</button>
              <button class="quiet" ?disabled=${this._busy} @click=${() => void this._demoAct(d, "replace")}>${t("Replace with the newest")}</button>`
          : html`<button class="done" ?disabled=${this._busy} @click=${() => void this._demoAct(d, "newest")}>${t("Open the newest demo")}</button>
              <button class="quiet" ?disabled=${this._busy} @click=${() => void this._demoAct(d, "replace")}>${t("Replace mine")}</button>`}
        <button class="quiet" @click=${() => void this._demoAct(d, "later")}>${t("Not now")}</button>
      </div>`;
    });
    const edited = this._editedUrl();
    const latestUrl = demoOf(edited)?.latest;
    const onLatest =
      latestUrl && edited === latestUrl && !this._demoOffer?.some((d) => d.url === latestUrl)
        ? html`<div class="notice warn">
            <ha-icon .icon=${"mdi:information-outline"}></ha-icon>
            <span>${t("The newest demo: the next version of the cards writes over it. Keep your changes with Keep as my own.")}</span>
            <button class="quiet" ?disabled=${this._busy || this._dirty} title=${this._dirty ? t("Save first") : ""} @click=${() => void this._demoAct({ url: latestUrl, outdated: false, changed: true, news: [] }, "keep")}>
              ${t("Keep as my own")}
            </button>
            ${this.standalone ? html`<button class="quiet" ?disabled=${this._busy} @click=${() => void this._deleteLatest()}>${t("Delete this demo")}</button>` : nothing}
          </div>`
        : nothing;
    const rooms =
      this._roomsOffer && !this._demoOffer?.length
        ? html`<div class="notice demo">
            <ha-icon .icon=${"mdi:view-dashboard-variant-outline"}></ha-icon>
            <span
              >${t("New: the demo home in a rooms layout.")}<small>${t("A dock at the side opens the pop-ups, the dock at the bottom picks the room. It opens beside your dashboards.")}</small></span
            >
            <button class="done" ?disabled=${this._busy} @click=${() => ((this._roomsOffer = false), void this._addDemo("rooms"))}>${t("Show it")}</button>
            <button class="quiet" @click=${() => this._roomsNotNow()}>${t("Not now")}</button>
          </div>`
        : nothing;
    // one thing at a time: the move first, what it leaves behind after it
    const old = this._offerMove() ? undefined : this._popHomes?.unused.find((u) => !this._kept(u));
    const pops = this._offerMove()
      ? html`<div class="notice demo">
          <ha-icon .icon=${"mdi:window-restore"}></ha-icon>
          <span
            >${t("The pop-ups of “{name}” are in another dashboard, hidden from the sidebar.", { name: this._titleOf(edited ?? "") })}<small
              >${t("Move them inside and it's all one dashboard. Nothing changes in how they look or work.")}</small
            ></span
          >
          <button class="done" ?disabled=${this._busy || this._dirty} title=${this._dirty ? t("Save first") : ""} @click=${() => void this._moveInside()}>${t("Move them inside")}</button>
          <button class="quiet" @click=${() => this._keep(edited!)}>${t("Not now")}</button>
        </div>`
      : old
        ? html`<div class="notice demo">
            <ha-icon .icon=${"mdi:window-restore"}></ha-icon>
            <span
              >${t("No dashboard uses “{name}” any more.", { name: this._titleOf(old) })}<small>${t("The demo's pop-ups are inside the demo now, so you can delete the old dashboard with them.")}</small></span
            >
            <button class="done" ?disabled=${this._busy} @click=${() => void this._deletePops(old)}>${t("Delete it")}</button>
            <button class="quiet" @click=${() => this._keep(old)}>${t("Keep it")}</button>
          </div>`
        : nothing;
    const welcome = this._welcome
      ? html`<div class="notice demo">
          <ha-icon .icon=${"mdi:hand-wave-outline"}></ha-icon>
          <span
            >${t("Welcome to Dashboard Studio – a complete dashboard editor. Create or edit dashboards without knowing YAML.")}<small
              >${t("Guides, training and videos are on the Glass Cards website.")}</small
            ></span
          >
          <a class="quiet" href=${VIDEOS} target="_blank" rel="noopener">${t("Videos")}</a>
          <a class="quiet" href=${STUDIO_DOCS} target="_blank" rel="noopener" @click=${() => this._welcomeSeen()}>${t("Learn more")}</a>
          <button class="done" @click=${() => this._welcomeSeen()}>${t("OK")}</button>
        </div>`
      : nothing;
    const house =
      this._houseOffer && this._houseStill()
        ? html`<div class="notice demo">
            <ha-icon .icon=${"mdi:weather-partly-rainy"}></ha-icon>
            <span
              >${t("The house in the picture can change with the season and the weather outside.")}<small>${t("Its garden turns yellow in autumn and white when it snows, and when it rains outside, it rains here too. It works with a photo of your own house as well.")}</small></span
            >
            <button class="done" @click=${() => void this._showHouses()}>${t("Try it")}</button>
            ${guideLink("ownHouse", "", "With your own house")}
            <button class="quiet" @click=${() => (this._houseOffer = false)}>${t("Not now")}</button>
          </div>`
        : nothing;
    return html`${welcome}${offers}${rooms}${pops}${onLatest}${house}`;
  }

  /** Adds the demo dashboard to HA (once) and opens it here. */
  private async _addDemo(kind: DemoKind) {
    if (!this._mayLeave()) return;
    this._gallery = false;
    this._busy = true;
    try {
      const url = await addDemoDashboard(this.hass as any, kind);
      if (!this.standalone) return this._goTo(url);
      this._dashList = await listDashboards(this.hass as any).catch(() => this._dashList);
      this._busy = false;
      await this.openDashboard(url);
      this._roomsOffer = false;
      this._notice = {
        kind: "ok",
        text: t("The demo dashboard is in the sidebar as “{name}”. Change anything – it runs on a made-up home.", { name: this._titleOf(url) }),
      };
    } catch (e: any) {
      this._busy = false;
      this._notice = { kind: "error", text: `${t("The demo dashboard could not be added:")} ${e?.message ?? e}` };
    }
  }

  /** HA's dashboard panel behind its card dialog. */
  private _panel(): (HTMLElement & Record<string, any>) | undefined {
    const main = document.querySelector("home-assistant")?.shadowRoot?.querySelector("home-assistant-main");
    return (main?.shadowRoot?.querySelector("ha-panel-lovelace") as (HTMLElement & Record<string, any>) | null) ?? undefined;
  }

  /**
   * Save: the change goes to HA's dialog, which saves the dashboard as its own Save button does.
   * That writes the whole dashboard as this page once loaded it, over anything saved since – so
   * when HA has another version by now, the change is merged into that one and written here.
   */
  private async _save(force = false) {
    if (this._busy) return;
    this._busy = true;
    this._conflict = undefined;
    const d = this.haDialog;
    let own = false;
    try {
      this.flush();
      // let the dialog take the last change before saving
      await new Promise((r) => setTimeout(r, 50));
      const again = () => void this._save(true);
      const targets = this._sourceTargets();
      const ll = d && this._panel()?.lovelace;
      const raw = ll?.rawConfig as Cfg | undefined;
      let keep: { url: string | null; now: Cfg; next?: Cfg } | undefined;
      if (ll && raw && ll.mode === "storage" && !raw.strategy) {
        const url = (ll.urlPath ?? null) as string | null;
        const now = await loadConfig(this.hass as any, url);
        const orig = d._params?.cardConfig;
        const hits = findGlass(raw);
        const twins = hits.filter((x) => equal(get(raw, x.path), orig));
        const path = (hits.find((x) => get(raw, x.path) === orig) ?? (twins.length === 1 ? twins[0] : undefined))?.path;
        const next = path && putAt(raw, path, d._cardConfig ?? this._main());
        if (equal(now, raw)) keep = { url, now, next };
        else if (next) {
          own = true;
          targets.set(url, { base: JSON.stringify(raw), next, card: path, save: (cfg) => ll.saveConfig(cfg) });
        } else if (force) keep = { url, now };
        else {
          this._askConflict(t("The dashboard was changed elsewhere meanwhile and the two versions can't be put together – nothing was saved yet."), again);
          return;
        }
      }
      if (targets.size && !(await this._write(targets, again, force))) return;
      if (keep) await backup(keep.url, keep.now, keep.next);
      if (own) ll.showToast?.({ message: t("Saved – together with what was changed elsewhere meanwhile") });
    } catch (e: any) {
      this._notice = { kind: "error", text: `${t("Saving failed:")} ${e?.message ?? e}` };
      return;
    } finally {
      this._busy = false;
    }
    if (own) {
      this._cancel(true);
      return;
    }
    const save = d && (typeof d._save === "function" ? d._save : undefined);
    this.onClose?.();
    if (!save) return; // not in HA's dialog (or HA changed it): the change waits there for its Save
    try {
      await save.call(d);
    } catch (e) {
      console.warn("glass-studio: save", e);
    }
  }

  /** Cancel: closes HA's dialog too, without saving. */
  private _cancel(force = false) {
    if (this._dirty && !force) {
      this._confirmCancel = true;
      return;
    }
    clearTimeout(this._emitTimer);
    this.onClose?.();
    const d = this.haDialog;
    try {
      d?._discardDirtyStateChanges?.();
      d?.closeDialog?.();
    } catch (e) {
      console.warn("glass-studio: close", e);
    }
  }

  /** The small editor (HA's dialog behind): for YAML or a quick change. */
  private _quick() {
    this._close();
  }

  /** The first drawing waits a moment for the language's texts (i18n langReady). */
  protected override scheduleUpdate(): void | Promise<unknown> {
    const wait = langReady(editorLang());
    return wait ? wait.then(() => super.scheduleUpdate()) : super.scheduleUpdate();
  }

  private _onLang = () => this.requestUpdate();

  private _barSize?: ResizeObserver;
  private _barKey = "";
  /** The top bar's words given up one step after another (.bar.f1 … f8) until it fits its width. */
  private _fitBar = () => {
    const bar = this.renderRoot.querySelector<HTMLElement>(".bar");
    if (!bar?.clientWidth) return;
    if (!this._barSize) (this._barSize = new ResizeObserver(this._fitBar)).observe(bar);
    // its width or its words changed: measured again
    const key = `${bar.clientWidth}|${bar.childElementCount}|${bar.textContent}|${editorLang()}|${bar.querySelectorAll("select").length}`;
    if (key === this._barKey) return;
    const steps = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `f${n}`);
    const last = [...bar.children].filter((n) => !n.classList.contains("bar-confirm")).pop()!;
    bar.classList.remove(...steps);
    for (const step of steps) {
      // where the last button ends (scrollWidth leaves out the padding after it)
      if (last.getBoundingClientRect().right <= bar.getBoundingClientRect().right - 11) break;
      bar.classList.add(step);
    }
    this._barKey = key;
  };

  override connectedCallback() {
    super.connectedCallback();
    window.addEventListener("glass-clipboard", this._onClip);
    window.addEventListener("glass-look-clipboard", this._onClip);
    this.addEventListener("glass-edit-sidebar", this._onEditSidebar);
    window.addEventListener("glass-lang", this._onLang);
    window.addEventListener("glass-phone-scope", this._onLang);
    window.addEventListener("pointermove", this._onWinMove);
    window.addEventListener("pointerup", this._onWinUp);
    window.addEventListener("pointerdown", this._onWinDown, true);
    window.addEventListener("keydown", this._onSpace, true);
    window.addEventListener("keyup", this._onSpace, true);
    window.addEventListener("blur", this._onBlur);
    window.addEventListener("glass-preview-dark", this._onPreviewDark);
    // the rooms and pages in the tree follow what the preview shows
    const again = () => ((this._pgCache = new WeakMap()), this.requestUpdate());
    this._unRooms = onAnySelected(again);
    // a tabs card's floors or rooms, known once the preview has drawn its panels
    this._unOffers = onAnyOptions(again);
    this._unDockTabs = onDockTabs(this._settleBox);
    this._unPages = onPages(again);
    this._syncDemo();
  }
  private _unRooms?: () => void;
  private _unOffers?: () => void;
  private _unDockTabs?: () => void;
  private _unPages?: () => void;

  /** Shift + the wheel: the stage scrolls sideways (a preview wider than the stage), whatever is under the pointer. */
  private _wheelSideways = {
    handleEvent: (e: WheelEvent) => {
      if (!e.shiftKey || e.ctrlKey || e.metaKey) return;
      const stage = e.currentTarget as HTMLElement;
      if (stage.scrollWidth <= stage.clientWidth) return;
      // a mouse wheel gives deltaY (macOS may already turn it into deltaX)
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (!d) return;
      e.preventDefault();
      stage.scrollLeft += e.deltaMode === 1 ? d * 16 : d;
    },
    passive: false,
  };

  /**
   * Animations on or off in the preview: off holds code-driven motion (entrances, visualizer,
   * dock…) and stops CSS animations and transitions in every shadow root of the preview –
   * swept again every second for cards rendered since.
   */
  private _applyAnim() {
    const off = this.isConnected && !this._anim;
    setStill(off);
    clearInterval(this._stillTimer);
    this._stillTimer = undefined;
    const root = this._dash;
    if (root) stillTree(root, off);
    if (off) this._stillTimer = window.setInterval(() => this._dash && stillTree(this._dash, true), 1000);
  }

  private _clearTimer?: number;
  /** Glass off in the preview: no backdrop filter anywhere in it – swept again every second for cards drawn since. */
  private _applyGlass() {
    const off = this.isConnected && this._fast;
    clearInterval(this._clearTimer);
    this._clearTimer = undefined;
    if (!this._dash) return;
    unblurTree(this._dash, off);
    if (off) this._clearTimer = window.setInterval(() => this._dash && unblurTree(this._dash, true), 1000);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    clearInterval(this._clearTimer);
    this._clearTimer = undefined;
    setEditedDashboard(undefined);
    this._barSize?.disconnect();
    this._barSize = undefined;
    this._applyAnim();
    window.removeEventListener("glass-clipboard", this._onClip);
    window.removeEventListener("glass-look-clipboard", this._onClip);
    window.removeEventListener("glass-lang", this._onLang);
    window.removeEventListener("glass-phone-scope", this._onLang);
    window.removeEventListener("pointermove", this._onWinMove);
    if (this._popOpen) this._closePopup();
    window.removeEventListener("pointerup", this._onWinUp);
    window.removeEventListener("pointerdown", this._onWinDown, true);
    window.removeEventListener("keydown", this._onSpace, true);
    window.removeEventListener("keyup", this._onSpace, true);
    window.removeEventListener("blur", this._onBlur);
    window.removeEventListener("glass-preview-dark", this._onPreviewDark);
    this._unOffers?.();
    this._unDockTabs?.();
    this._unRooms?.();
    this._unPages?.();
    this._autoScroll(undefined);
    this._syncDemo();
  }

  /** Something copied: said at the bottom for a moment – nothing else on the screen shows it. */
  private _onClip = (e: Event) => {
    // a moment later: a cut or a paste in a card's editor reaches the Studio through HA's editor, which takes a
    // while. Drawn before that, the Studio would give the editor the card from before the change – and it would be lost
    setTimeout(() => this._clipSays(e), 80);
  };
  private _clipSays(e: Event) {
    const d = (e as CustomEvent).detail as { copied?: string; cut?: boolean; look?: string } | null | undefined;
    if (d?.copied) this._say(d.cut ? t("Cut: {what}. Paste it where it belongs.", { what: d.copied }) : t("Copied: {what}. Paste it here or on another dashboard.", { what: d.copied }));
    else if (d?.look) this._say(t("Look copied: {what}.", { what: d.look }));
    this.requestUpdate();
  }

  /** A message that goes by itself. */
  declare _toast?: string;
  private _toastTimer?: number;
  private _say(text: string) {
    clearTimeout(this._toastTimer);
    this._toast = text;
    this._toastTimer = window.setTimeout(() => (this._toast = undefined), 4000);
  }
  /** The settings' day / night switch shows that time in the preview. */
  private _onPreviewDark = (e: Event) => (this._pvDark = !!(e as CustomEvent).detail);

  /** "Add a card here" closes on any press outside it (tree, inspector, top bar too). */
  private _onWinDown = (e: PointerEvent) => {
    if (this._opening && !e.composedPath().some((n) => n instanceof Element && n.classList.contains("opener"))) this._opening = false;
    if (this._menu && !e.composedPath().some((n) => n instanceof Element && (n.classList.contains("ctxmenu") || n.classList.contains("menubtn")))) this._menu = undefined;
    if (!this._addAt) return;
    const path = e.composedPath();
    if (path.some((n) => n instanceof Element && (n.classList.contains("add-pop") || n.classList.contains("plus")))) return;
    this._addAt = undefined;
  };

  /** Keeps "Add a card here" inside the preview: shifted from the edges, above the + when there is no room below. */
  private _fitAddPop() {
    const pop = this.shadowRoot?.querySelector(".add-pop") as HTMLElement | null;
    const box = pop?.offsetParent as HTMLElement | null;
    if (!pop || !box || !this._addAt) return;
    const w = pop.offsetWidth;
    const h = pop.offsetHeight;
    const left = Math.min(Math.max(this._addAt.x, box.scrollLeft + w / 2 + 8), box.scrollLeft + box.clientWidth - w / 2 - 8);
    const below = this._addAt.y + 22;
    const bottom = box.scrollTop + box.clientHeight - 8;
    const top = below + h <= bottom ? below : this._addAt.y - 22 - h >= box.scrollTop + 8 ? this._addAt.y - 22 - h : Math.max(box.scrollTop + 8, bottom - h);
    pop.style.left = `${left}px`;
    pop.style.top = `${top}px`;
  }

  /** Outside HA's card dialog its card editor isn't loaded: a glass card's own editor instead. */
  private _own?: { type: string; el: EditorEl };

  /** The settings of a glass card that shape its own sidebar (Air's sensors, a light's scenes), for that part of it. */
  private _ownSb?: { type: string; el: EditorEl; owner: Path };
  private _ownSidebarEditor(owner: Path) {
    const card = get(this._config, owner) as Cfg | undefined;
    const tag = String(card?.type ?? "").replace(/^custom:/, "");
    const cls = customElements.get(tag) as unknown as { getConfigElement?: () => EditorEl } | undefined;
    if (!card || !cls?.getConfigElement) return nothing;
    if (this._ownSb?.type !== tag) {
      const el = cls.getConfigElement();
      el.addEventListener("config-changed", (e: Event) => {
        e.stopPropagation();
        const c = (e as CustomEvent).detail?.config;
        const at = this._ownSb!.owner;
        const cur = get(this._config, at) as Cfg | undefined;
        if (c && cur && JSON.stringify(c) !== JSON.stringify(cur)) this._set(this._with(at, { type: cur.type, ...c }));
      });
      this._ownSb = { type: tag, el, owner };
    }
    this._ownSb.owner = owner;
    // the card's whole editor, as on the dashboard – what shapes this part of its sidebar first and open
    const el = this._ownSb.el as EditorEl & { spec?: { sidebarSections?: string[] }; firstSections?: string[]; cardPlace?: CardPlace; requestUpdate?: () => void };
    const first = el.spec?.sidebarSections ?? [];
    if (el.firstSections !== first) el.firstSections = first;
    // a card of its own in the sidebar (an appliance's `panel`): no sidebar of its own to offer
    const place = this._placeOf(owner);
    if (el.cardPlace !== place) {
      el.cardPlace = place;
      el.requestUpdate?.();
    }
    el.hass = this._cardHass;
    el.lovelace = this.lovelace;
    if ((el as any)._studioCfg !== card) {
      (el as any)._studioCfg = card;
      el.setConfig(card);
    }
    return html`<div class="pane-title sub">${t("The card's settings")}</div>${el}`;
  }
  /** The card picked stands beside the panels that fold away (`fold_panels`): it may have a place for when they are
   *  gone. Not one in such a panel, in a pop-up or a sidebar; on a phone nothing folds. */
  standsByFold(): boolean {
    const p = this._sel;
    if (!this._config?.fold_panels || phoneScope() || p.includes("overlay") || this._placeOf(p) || p.length < 2) return false;
    for (let i = 2; i <= p.length; i++) {
      const c = get(this._config, p.slice(0, i)) as Cfg | undefined;
      if (typeof p[i - 1] === "number" && c?.type === "custom:glass-panel" && foldsAway(c)) return false;
    }
    return true;
  }
  /** Where a card sits for its editor: right on a sidebar's window, deeper in one, or not in one (undefined). */
  private _placeOf(p: Path): CardPlace {
    const n = p.length;
    const top = p[n - 1] === "panel";
    const row = typeof p[n - 1] === "number" && (p[n - 2] === "sidebar_cards" || (p[n - 2] === "cards" && p[n - 3] === "sidebar"));
    if (top || row) {
      const holder = p.slice(0, top ? -1 : -2);
      const h = (get(this._config, holder) as Cfg | undefined) ?? {};
      // on a glass of its own there (the sidebar's tile_glass, a row's own glass) it is a tile, as in a panel
      return h[`${this._sbPre(holder)}tile_glass`] || (row && (get(this._config, p) as Cfg | undefined)?.glass) ? "inner" : "sidebar";
    }
    return p.includes("sidebar_cards") || p.some((x, i) => (x === "sidebar" && p[i + 1] === "cards") || (x === "panel" && i < n - 1)) ? "inner" : undefined;
  }
  private _ownEditor(card: Cfg, sel: Path) {
    const tag = String(card.type ?? "").replace(/^custom:/, "");
    const cls = customElements.get(tag) as unknown as { getConfigElement?: () => EditorEl } | undefined;
    if (!cls?.getConfigElement) return html`<div class="hint">${t("Open the editor from the dashboard card's settings to edit this card.")}</div>`;
    if (this._own?.type !== tag) {
      const el = cls.getConfigElement();
      el.addEventListener("config-changed", (e: Event) => {
        e.stopPropagation();
        const at = this._sel;
        const c = (e as CustomEvent).detail?.config;
        const was = get(this._config, at) as Cfg | undefined;
        if (c && JSON.stringify(c) !== JSON.stringify(was && this._viewOf(at, was))) this._writeCard(at, { type: was?.type ?? card.type, ...c });
      });
      this._own = { type: tag, el };
    }
    const el = this._own.el;
    el.hass = this._cardHass;
    el.lovelace = this.lovelace;
    // a card inside a sidebar opens no sidebar of its own
    const place = this._placeOf(sel);
    if ((el as any).cardPlace !== place) {
      (el as any).cardPlace = place;
      (el as any).requestUpdate?.();
    }
    const view = this._viewOf(sel, card);
    if ((el as any)._studioCfg !== view) {
      (el as any)._studioCfg = view;
      el.setConfig(view);
    }
    return el;
  }

  protected override render() {
    const modes = [
      ["mobile", "mdi:cellphone"],
      ["tablet", "mdi:tablet"],
    ] as const;
    return html`<div class="bar" @pointerover=${this._tipOver} @pointerleave=${this._tipEnd} @pointerdown=${this._tipEnd} @focusin=${this._tipFocus} @focusout=${this._tipEnd}>
        ${this.standalone ? this._hostBar() : this.haDialog && this.hass?.user?.is_admin ? this._dialogBar() : html`<span class="title">Dashboard Studio</span>`}
        <span class="grp views">
        <span class="seg">
          ${modes.map(
            ([m, icon]) => html`<button class=${preview.mode === m ? "on" : ""} title=${t(MODE_NAMES[m])} @click=${() => this._device(m)}>
              <ha-icon .icon=${icon}></ha-icon><span class="lbl">${t(MODE_NAMES[m])}</span>
            </button>`,
          )}
        </span>
        <span class="seg">
          <button class=${this._wire ? "" : "on"} title=${t("Preview")} @click=${() => this._setWire(false)}><ha-icon .icon=${"mdi:eye-outline"}></ha-icon><span class="lbl">${t("Preview")}</span></button>
          <button class=${this._wire ? "on" : ""} title=${t("Schematic")} @click=${() => this._setWire(true)}><ha-icon .icon=${"mdi:view-quilt-outline"}></ha-icon><span class="lbl">${t("Schematic")}</span></button>
        </span>
        </span>
        ${(this.hass as any)?.demo
          ? nothing
          : html`<a class="coffee" href=${SUPPORT_URL} target="_blank" rel="noreferrer" title=${t("Support glass cards")}>
              <img src=${SUPPORT_BUTTON} alt="Buy Me a Coffee" />
            </a>`}
        <span class="grp">
        <button class="icon" title=${t("Undo")} ?disabled=${!this._past.length} @click=${() => this._undo()}><ha-icon .icon=${"mdi:undo"}></ha-icon></button>
        <button class="icon" title=${t("Redo")} ?disabled=${!this._future.length} @click=${() => this._redo()}><ha-icon .icon=${"mdi:redo"}></ha-icon></button>
        ${this.standalone
          ? html`<button class="icon" title=${t("Undo the last save (the version kept in this browser)")} ?disabled=${this._busy || this._host?.mode !== "storage"} @click=${() => this._restore()}>
                  <ha-icon .icon=${"mdi:backup-restore"}></ha-icon>
                </button>`
          : nothing}
        </span>
        <span class="grp">
        <button class="icon ${this._hideTree ? "" : "on"}" title=${t("Structure panel")} @click=${() => (this._hideTree = !this._hideTree)}>
          <ha-icon .icon=${"mdi:file-tree-outline"}></ha-icon>
        </button>
        <button class="icon ${this._hideInspector ? "" : "on"}" title=${t("Settings panel")} @click=${() => (this._hideInspector = !this._hideInspector)}>
          <ha-icon .icon=${"mdi:tune-vertical"}></ha-icon>
        </button>
        <button class="icon ${this._wide ? "on" : ""}" title=${t("Wide YAML editor, the preview next to it")} @click=${() => this._toggleWide()}>
          <ha-icon .icon=${"mdi:code-json"}></ha-icon>
        </button>
        </span>
        <span class="grp">
        <button
          class="icon"
          title=${t(this.studioTheme === "dark" ? "Studio: dark" : this.studioTheme === "light" ? "Studio: light" : "Studio: as Home Assistant")}
          @click=${() => this._cycleTheme()}
        >
          <ha-icon .icon=${this.studioTheme === "dark" ? "mdi:weather-night" : this.studioTheme === "light" ? "mdi:white-balance-sunny" : "mdi:theme-light-dark"}></ha-icon>
        </button>
        <label class="lang" title=${t("Language of the studio – the cards follow your HA profile")}>
          <ha-icon .icon=${"mdi:translate"}></ha-icon>
          <select @change=${(e: Event) => setEditorLang((e.target as HTMLSelectElement).value)}>
            <option value="auto" ?selected=${editorLangPref() === "auto"}>${t("As Home Assistant")}</option>
            ${LANGS.map(([v, l]) => html`<option value=${v} ?selected=${editorLangPref() === v}>${l}</option>`)}
          </select>
        </label>
        </span>
        <span class="grp end">
        ${this.haDialog
          ? html`<button class="quiet classic" title=${`${t("Classic editor")} – ${t("The small editor of Home Assistant (YAML of the whole card)")}`} @click=${() => this._quick()}>
                <ha-icon .icon=${"mdi:dock-window"}></ha-icon><span class="lbl">${t("Classic editor")}</span>
              </button>
              <button class="done ${this._toSave || this._busy ? "" : "idle"}" ?disabled=${this._busy} @click=${() => this._save()}>${t(this._busy ? "Saving…" : "Save")}</button>`
          : this.standalone
            ? html`<button class="done ${this._toSave || this._busy ? "" : "idle"}" ?disabled=${this._busy || this._host?.mode !== "storage"} @click=${() => this._saveDirect()}>${t(this._busy ? "Saving…" : "Save")}</button>`
            : html`<button class="done" @click=${() => this._close()}>${t("Done")}</button>`}
        <button class="icon" title=${t("Close")} aria-label=${t("Close")} @click=${() => (this.haDialog || this.standalone ? this._cancel() : this._close())}>
          <ha-icon .icon=${"mdi:close"}></ha-icon>
        </button>
        </span>
        ${this._confirmCancel
          ? html`<div class="bar-confirm">
              ${t("Discard the changes?")}
              <button class="quiet" @click=${() => (this._confirmCancel = false)}>${t("Keep editing")}</button>
              <button class="danger" @click=${() => this._cancel(true)}>${t("Discard")}</button>
            </div>`
          : nothing}
      </div>
      <div class="bartip" role="tooltip"></div>
      ${this._notice
        ? html`<div class="notice ${this._notice.kind}">
            <ha-icon .icon=${this._notice.kind === "ok" ? "mdi:check-circle-outline" : this._notice.kind === "warn" ? "mdi:information-outline" : "mdi:alert-circle-outline"}></ha-icon>
            <span>${this._notice.text}</span>
            <button class="icon small" title=${t("Close")} @click=${() => (this._notice = undefined)}><ha-icon .icon=${"mdi:close"}></ha-icon></button>
          </div>`
        : nothing}
      ${this._conflict
        ? html`<div class="notice warn conflict">
            <ha-icon .icon=${"mdi:source-merge"}></ha-icon>
            <span
              >${this._conflict.text}<small
                >${t("Save mine: your version stays there, the other one is kept in this browser. Load theirs: your unsaved changes are lost.")}</small
              ></span
            >
            <button class="done" ?disabled=${this._busy} @click=${() => this._conflict?.again()}>${t("Save mine")}</button>
            <button class="quiet" ?disabled=${this._busy} @click=${() => void this._loadTheirs()}>${t("Load theirs")}</button>
            <button class="icon small" title=${t("Keep editing")} @click=${() => (this._conflict = undefined)}><ha-icon .icon=${"mdi:close"}></ha-icon></button>
          </div>`
        : nothing}
      ${this._pageAsk
        ? html`<div class="notice warn">
            <ha-icon .icon=${"mdi:book-open-page-variant-outline"}></ha-icon>
            <span
              >${this._pageAsk.text}<small
                >${this._pageAsk.rows
                  ? `${t("Fitting it makes the panel's rows lower")} (${this._pageAsk.rows}) – ${t("in every room of the panel.")}`
                  : t("Lower rows wouldn't make room for it on that page.")}</small
              ></span
            >
            ${this._pageAsk.rows
              ? html`<button class="done" @click=${() => this._fitPage()}>${t("Fit it on page")} ${this._pageAsk.page + 1}</button>`
              : nothing}
            <button class="quiet" @click=${() => (this._pageAsk = undefined)}>${t("Leave it on the next page")}</button>
          </div>`
        : nothing}
      ${this._demoBars()}${this._gallery ? this._galleryView() : nothing}
      <div
        class="body ${this._hideTree ? "no-tree" : ""} ${this._hideInspector ? "no-inspector" : ""}"
        style="--tree-w:${this._panes.tree}px;--insp-w:${this._wide ? this._panes.yaml : this._panes.insp}px"
      >
        ${this._hideTree
          ? nothing
          : html`<div
              class="grip grip-tree"
              title=${t("Drag to change the width, double-click for the default")}
              @pointerdown=${(e: PointerEvent) => this._resizePane("tree", e)}
              @dblclick=${() => this._resetPane("tree")}
            ></div>`}
        ${this._hideInspector
          ? nothing
          : html`<div
              class="grip grip-insp"
              title=${t("Drag to change the width, double-click for the default")}
              @pointerdown=${(e: PointerEvent) => this._resizePane(this._wide ? "yaml" : "insp", e)}
              @dblclick=${() => this._resetPane(this._wide ? "yaml" : "insp")}
            ></div>`}
        ${this._hideTree ? nothing : html`<aside class="left">${this._tree()}</aside>`}
        <main
          class="stage ${this._wire ? "wired" : ""}"
          @pointerdown=${this._pan}
          @pointermove=${this._pan}
          @pointerup=${this._pan}
          @pointercancel=${this._pan}
          @mousedown=${this._pan}
          @click=${this._pan}
          @pointerenter=${() => ((this._overStage = true), this._panCheck())}
          @pointerleave=${() => (this._overStage = false)}
          @scroll=${() => this._panCheck()}
          @wheel=${this._wheelSideways}
        >
          ${this._wire ? nothing : html`<div class="stage-bar" @pointerover=${this._tipOver} @pointerleave=${this._tipEnd} @pointerdown=${this._tipEnd} @focusin=${this._tipFocus} @focusout=${this._tipEnd}>
          ${this._sizeBar()}
                <label class="fast" title=${t("On: the preview with glass as on the device – slower to redraw")}>
              <input
                type="checkbox"
                .checked=${!this._fast}
                @change=${(e: Event) => {
                  this._fast = !(e.target as HTMLInputElement).checked;
                  try {
                    localStorage.setItem("glass-studio-fast", this._fast ? "1" : "0");
                  } catch {
                    /* private mode */
                  }
                }}
              />${t("Glass")}
            </label>
            <label class="fast" title=${t("The wallpaper behind the preview, as on the device")}>
              <input
                type="checkbox"
                .checked=${this._pvBg}
                @change=${(e: Event) => {
                  this._pvBg = (e.target as HTMLInputElement).checked;
                  try {
                    localStorage.setItem("glass-studio-bg", this._pvBg ? "1" : "0");
                  } catch {
                    /* private mode */
                  }
                }}
              />${t("Background")}
            </label>
            <label class="fast" title=${t("Off: the preview holds still – no animations or transitions")}>
              <input
                type="checkbox"
                .checked=${this._anim}
                @change=${(e: Event) => {
                  this._anim = (e.target as HTMLInputElement).checked;
                  try {
                    localStorage.setItem("glass-studio-anim", this._anim ? "1" : "0");
                  } catch {
                    /* private mode */
                  }
                  this._applyAnim();
                }}
              />${t("Animations")}
            </label>
            <label class="fast" title=${t("On: the cards in the preview can't be operated – no hover, wheel or typing changes them; only the docks' buttons and the view switches react")}>
              <input
                type="checkbox"
                .checked=${this._lock}
                @change=${(e: Event) => {
                  this._lock = (e.target as HTMLInputElement).checked;
                  try {
                    localStorage.setItem("glass-studio-lock", this._lock ? "1" : "0");
                  } catch {
                    /* private mode */
                  }
                }}
              />${t("Lock cards")}
            </label>
            <button
              class="icon ${this._pvDark === undefined ? "" : "on"}"
              title=${t(this._pvDark === undefined ? "Day / night: by the appearance setting" : this._pvDark ? "Preview at night" : "Preview by day")}
              @click=${() => (this._pvDark = this._pvDark === undefined ? false : this._pvDark === false ? true : undefined)}
            >
              <ha-icon .icon=${this._pvDark === undefined ? "mdi:theme-light-dark" : this._pvDark ? "mdi:weather-night" : "mdi:weather-sunny"}></ha-icon>
            </button>
            ${this._pvBg && preview.mode !== "mobile" && houseOf((this._main() as { house?: HouseConfig } | undefined)?.house)?.still !== true && houseOf((this._main() as { house?: HouseConfig } | undefined)?.house)
              ? html`<label
                  class="icon weather ${this._pvWeather ? "on" : ""}"
                  title=${this._pvWeather ? `${t("Weather in the preview")}: ${t(WEATHERS[this._pvWeather].label)}` : t("Try the house in any weather – only here, in the preview")}
                >
                  <ha-icon .icon=${WEATHER_ICONS[this._pvWeather ?? ""] ?? "mdi:weather-partly-cloudy"}></ha-icon>
                  <select aria-label=${t("Weather in the preview")} @change=${(e: Event) => (this._pvWeather = (e.target as HTMLSelectElement).value || undefined)}>
                    <option value="" ?selected=${!this._pvWeather}>${t("Weather as now")}</option>
                    ${Object.entries(WEATHERS).map(([k, w]) => html`<option value=${k} ?selected=${this._pvWeather === k}>${t(w.label)}</option>`)}
                  </select>
                </label>`
              : this._pvBg && preview.mode !== "mobile" && this._houseTold && !this._houseTold.tried && this._houseStill()
                ? html`<button class="icon house-weather" title=${t("Live weather over the house: clouds, rain, snow and the seasons")} @click=${() => void this._showHouses()}>
                    <ha-icon .icon=${"mdi:weather-partly-rainy"}></ha-icon>
                  </button>`
                : nothing}
          </div>`}
          <div class="stage-inner"></div>
          ${this._wire ? this._wireView() : nothing}
          ${(this._wire ? [] : (this._markBoxes ?? [])).map((b) => html`<div class="selbox" style="left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px"></div>`)}
          ${this._selBox && !this._wire
            ? html`<div class="selbox" style="left:${this._selBox.x}px;top:${this._selBox.y}px;width:${this._selBox.w}px;height:${this._selBox.h}px;${this._underCover(this._selBox, this._sel)}"></div>`
            : nothing}
          ${this._hover ? html`<div class="hover ${this._hoverPath?.length ? "" : "all"}" style="left:${this._hover.x}px;top:${this._hover.y}px;width:${this._hover.w}px;height:${this._hover.h}px;${this._underCover(this._hover, this._hoverPath)}"></div>` : nothing}
          ${this._popX && !this._wire ? this._popClose(`left:${this._popX.x}px;top:${this._popX.y}px`) : nothing}
          ${this._target?.into ? html`<div class="into" style="left:${this._target.into.x}px;top:${this._target.into.y}px;width:${this._target.into.w}px;height:${this._target.into.h}px"></div>` : nothing}
          ${this._target?.line ? html`<div class="line" style="left:${this._target.line.x}px;top:${this._target.line.y}px;width:${this._target.line.w}px;height:${this._target.line.h}px"></div>` : nothing}
          ${this._hover && this._hoverPath && !this._pdrag && !this._del && this._toolsRight(this._hover, this._hoverPath) !== undefined && this._actions(this._hoverPath).some((a) => a.danger)
            ? html`<button
                class="trash"
                style="left:${this._toolsRight(this._hover, this._hoverPath)! - 40}px;top:${this._toolsTop(this._hover)}px"
                title=${t("Remove")}
                @click=${() => {
                  const path = this._hoverPath!;
                  const c = get(this._config, path) as Cfg;
                  const label = this._sbCardOf(path) ? this._sbLabel(path) : rowText(c)[0];
                  this._del = { path, x: this._toolsRight(this._hover!, path)! - 20, y: this._toolsTop(this._hover!) + 36, label };
                }}
              >
                <ha-icon .icon=${"mdi:delete-outline"}></ha-icon>
              </button>
              <span class="pvmenu" style="left:${this._toolsRight(this._hover, this._hoverPath)! - 76}px;top:${this._toolsTop(this._hover)}px">${this._menuBtn(this._hoverPath)}</span>`
            : nothing}
          ${this._del
            ? html`<div class="confirm" style="left:${Math.max(this._del.x, ((this.renderRoot.querySelector(".stage") as HTMLElement | null)?.scrollLeft ?? 0) + 276)}px;top:${this._del.y}px">
                <div>${t(this._sbCardOf(this._del.path) ? (typeof this._del.path[this._del.path.length - 1] === "number" ? "Remove the row" : "Remove the group") : "Remove the card")} <b>${this._del.label}</b>?</div>
                <div class="confirm-row">
                  <button class="link" @click=${() => (this._del = undefined)}>${t("Cancel")}</button>
                  <button
                    class="danger"
                    @click=${() => {
                      const path = this._del!.path;
                      this._del = undefined;
                      this._hover = undefined;
                      this._hoverPath = undefined;
                      const side = this._sbCardOf(path);
                      if (side && typeof path[path.length - 1] !== "number") this._sbRemoveGroup(side, String(path[path.length - 1]));
                      else this._set(this._with(path, undefined));
                      if (within(this._sel, path)) this._sel = side && typeof path[path.length - 1] !== "number" ? [...side, "__sidebar"] : path.slice(0, -1);
                    }}
                  >
                    ${t("Remove")}
                  </button>
                </div>
              </div>`
            : nothing}
          ${this._plus && !this._pdrag && !this._coverHides(this._plus.x, this._plus.y, this._plus.list)
            ? html`<button
                class="plus"
                style="left:${this._plus.x}px;top:${this._plus.y}px"
                title=${t(this._plus.dock ? ((get(this._config, this._plus.dock) as Cfg)?.group ? "Add a room" : "Add a page (a pop-up and its button)") : this._sbCardOf([...this._plus.list, 0]) ? "Add a row here" : this._plus.group ? (this._plus.group.layout === "row" ? "Add a card beside (new row)" : "Add a card above / below (new column)") : this._plus.below ? "Add a card below" : "Add a card here")}
                @click=${() => (this._addAt = this._plus)}
              >
                <ha-icon .icon=${"mdi:plus"}></ha-icon>
              </button>`
            : nothing}
          ${this._addAt
            ? html`<div class="add-pop" style="left:${this._addAt.x}px;top:${this._addAt.y + 22}px" @pointerdown=${(e: Event) => e.stopPropagation()}>
                <div class="add-head">
                  <b>${t(this._addAt.dock ? ((get(this._config, this._addAt.dock) as Cfg)?.group ? "Add a room" : "Add a page") : this._sbCardOf([...this._addAt.list, 0]) ? (this._addAt.i < 0 ? "+ Add to the sidebar" : "Add a row here") : "Add a card here")}</b>
                  <button class="icon" title=${t("Close")} @click=${() => (this._addAt = undefined)}><ha-icon .icon=${"mdi:close"}></ha-icon></button>
                </div>
                ${this._addAt.dock
                  ? this._dockChoices(this._addAt.dock)
                  : this._sbCardOf([...this._addAt.list, 0])
                  ? this._sbChoices(this._addAt)
                  : html`${this._paste(this._addAt.list, this._addAt.i)}
                ${this._choices((card) => this._addHere([card]), (cards) => this._addHere(cards))}`}
              </div>`
            : nothing}
          ${this._pdrag ? html`<div class="ghost" style="left:${this._pdrag.x}px;top:${this._pdrag.y}px;width:${this._pdrag.w}px;height:${this._pdrag.h}px"></div>` : nothing}
          ${this._pdrag && this._target
            ? html`<div class="tip" style="left:${this._pdrag.x + this._pdrag.w / 2}px;top:${this._pdrag.y + this._pdrag.h + 8}px">${this._press?.button ? "" : this._dragCount(this._press?.path)}${this._target.label}</div>`
            : nothing}
        </main>
        ${this._hideInspector ? nothing : html`<aside class="right ${this._wide ? "yaml" : ""}">${this._wide ? this._yamlPane() : this._inspector()}</aside>`}
      </div>
      ${this._menuView()}
      <div class="toast ${this._toast ? "on" : ""}" role="status">${this._toast ? html`<ha-icon .icon=${"mdi:check"}></ha-icon><span>${this._toast}</span>` : nothing}</div>
      ${this._wdrag
        ? html`<div class="chip" style="left:${(this._chipAt?.x ?? 0) + 14}px;top:${(this._chipAt?.y ?? 0) + 10}px">
            <ha-icon .icon=${"mdi:drag"}></ha-icon>${this._dragCount(this._wdrag.path)}${this._target?.label ?? `${this._wdrag.label} – ${t("no change")}`}
          </div>`
        : nothing}
      ${this._tdrag
        ? html`<div class="chip" style="left:${this._tdrag.x + 14}px;top:${this._tdrag.y + 10}px">
            <ha-icon .icon=${"mdi:drag"}></ha-icon>${this._dragCount(this._tdrag.path) ? t("{n} cards", { n: this._dragSet(this._tdrag.path).length }) : this._tdrag.label}${this._drop ? nothing : html` – ${t("no change")}`}
          </div>`
        : nothing}
      ${this.haDialog || this.standalone || this.footer === "" ? nothing : html`<div class="foot">${this.footer ?? t("Changes go to the card editor behind this window – save them there with Save.")}</div>`}`;
  }

  static override styles = [
    phoneRowStyles,
    guideStyles,
    css`
    /* the studio's own light / dark (studioTheme): Home Assistant's colours set anew for all inside it –
       its panes, the card editors, HA's fields. The dashboard previewed keeps its own day / night. */
    :host([studio-theme="dark"]) {
      color-scheme: dark;
      --primary-background-color: #111318;
      --secondary-background-color: #1b1e25;
      --card-background-color: #1c1f26;
      --ha-card-background: #1c1f26;
      --app-header-background-color: #181b21;
      --app-header-text-color: #e6e8ec;
      --sidebar-background-color: #181b21;
      --primary-text-color: #e6e8ec;
      --secondary-text-color: #9aa1ad;
      --disabled-text-color: #6b717c;
      --text-primary-color: #fff;
      --divider-color: rgba(255, 255, 255, 0.12);
      --outline-color: rgba(255, 255, 255, 0.18);
      --clear-background-color: #111318;
      --input-fill-color: #23272f;
      --input-ink-color: #e6e8ec;
      --input-label-ink-color: #9aa1ad;
      --input-idle-line-color: rgba(255, 255, 255, 0.3);
      --input-hover-line-color: rgba(255, 255, 255, 0.5);
      --input-disabled-fill-color: #1b1e25;
      --input-dropdown-icon-color: #9aa1ad;
      --code-editor-background-color: #15171c;
      --codemirror-keyword: #c792ea;
      --codemirror-string: #c3e88d;
      --codemirror-number: #f78c6c;
      --codemirror-property: #82aaff;
      --codemirror-comment: #6b717c;
      --mdc-theme-surface: #1c1f26;
      --mdc-theme-background: #111318;
      --mdc-theme-on-surface: #e6e8ec;
      --mdc-theme-text-primary-on-background: #e6e8ec;
      --mdc-theme-text-secondary-on-background: #9aa1ad;
      --mdc-text-field-fill-color: #23272f;
      --mdc-text-field-ink-color: #e6e8ec;
      --mdc-text-field-label-ink-color: #9aa1ad;
      --mdc-text-field-idle-line-color: rgba(255, 255, 255, 0.3);
      --mdc-text-field-hover-line-color: rgba(255, 255, 255, 0.5);
      --mdc-text-field-disabled-fill-color: #1b1e25;
      --mdc-select-fill-color: #23272f;
      --mdc-select-ink-color: #e6e8ec;
      --mdc-select-label-ink-color: #9aa1ad;
      --mdc-select-idle-line-color: rgba(255, 255, 255, 0.3);
      --mdc-select-dropdown-icon-color: #9aa1ad;
      --mdc-checkbox-unchecked-color: #9aa1ad;
      --mdc-radio-unchecked-color: #9aa1ad;
      --mdc-ripple-color: #fff;
      --mdc-dialog-content-ink-color: #e6e8ec;
      --ha-color-fill-neutral-quiet-resting: #23272f;
      --ha-color-border-neutral-quiet: rgba(255, 255, 255, 0.18);
      --ha-color-text-primary: #e6e8ec;
      --ha-color-text-secondary: #9aa1ad;
      --ha-color-surface-default: #1c1f26;
      --ha-color-surface-low: #15171c;
      --switch-unchecked-button-color: #9aa1ad;
      --switch-unchecked-track-color: #6b717c;
      --ha-color-form-background: #23272f;
      --ha-color-form-background-hover: #2a2f38;
      --ha-color-form-background-disabled: #1b1e25;
      --ha-color-fill-neutral-quiet-hover: #2a2f38;
      --ha-color-fill-neutral-quiet-active: #23272f;
      --ha-color-fill-neutral-normal-resting: #2a2f38;
      --ha-color-fill-neutral-normal-hover: #343a45;
      --ha-color-fill-neutral-normal-active: #2a2f38;
      --ha-color-border-neutral-normal: rgba(255, 255, 255, 0.3);
      --ha-color-on-neutral-quiet: #9aa1ad;
      --ha-color-on-neutral-normal: #c0c5cd;
      --ha-color-surface-lower: #111318;
      --ha-color-on-surface-default: #e6e8ec;
      /* HA's warning / error / success boxes (an unknown entity in a picker): dark fills, light ink */
      --ha-color-fill-warning-quiet-resting: #3a2a14;
      --ha-color-fill-warning-quiet-hover: #45321a;
      --ha-color-fill-warning-normal-resting: #4a3418;
      --ha-color-on-warning-quiet: #ffb15c;
      --ha-color-on-warning-normal: #ffc285;
      --ha-color-fill-danger-quiet-resting: #3b1d20;
      --ha-color-fill-danger-quiet-hover: #472328;
      --ha-color-fill-danger-normal-resting: #4a2226;
      --ha-color-on-danger-quiet: #ff8a94;
      --ha-color-on-danger-normal: #ffa3ab;
      --ha-color-fill-success-quiet-resting: #16301f;
      --ha-color-on-success-quiet: #6fd68e;
      --ha-color-on-success-normal: #8fe3a7;
      --ha-color-fill-primary-quiet-resting: #1a2a3f;
      --ha-color-on-primary-quiet: #8ab8ff;
      --wa-color-brand-fill-quiet: #1d3a4a;
      --wa-color-neutral-fill-quiet: #2a2f38;
      --wa-color-neutral-fill-normal: #343a45;
      --wa-color-neutral-border-quiet: rgba(255, 255, 255, 0.12);
      --wa-color-neutral-border-normal: rgba(255, 255, 255, 0.3);
      --wa-color-neutral-on-quiet: #9aa1ad;
      --wa-color-neutral-on-normal: #c0c5cd;
      --wa-color-text-quiet: #9aa1ad;
      --wa-color-text-normal: #e6e8ec;
      --wa-color-surface-default: #1c1f26;
      --wa-color-surface-raised: #23272f;
      --wa-color-surface-border: rgba(255, 255, 255, 0.12);
      --wa-form-control-background-color: #1c1f26;
      --wa-form-control-border-color: rgba(255, 255, 255, 0.15);
      --wa-form-control-value-color: #e6e8ec;
      --wa-form-control-placeholder-color: #9aa1ad;
      --state-icon-color: #9aa1ad;
    }
    :host([studio-theme="light"]) {
      /* HA's warning / error boxes as by day, with HA itself at night too */
      --ha-color-fill-warning-quiet-resting: #fff0e4;
      --ha-color-fill-warning-normal-resting: #ffe0c8;
      --ha-color-on-warning-quiet: #c94e00;
      --ha-color-on-warning-normal: #9d3800;
      --ha-color-fill-danger-quiet-resting: #fff0ef;
      --ha-color-on-danger-quiet: #dc3146;
      color-scheme: light;
      --primary-background-color: #f5f5f5;
      --secondary-background-color: #e5e5e5;
      --card-background-color: #fff;
      --ha-card-background: #fff;
      --app-header-background-color: #fff;
      --app-header-text-color: #212121;
      --sidebar-background-color: #fff;
      --primary-text-color: #212121;
      --secondary-text-color: #727272;
      --disabled-text-color: #bdbdbd;
      --divider-color: rgba(0, 0, 0, 0.12);
      --outline-color: rgba(0, 0, 0, 0.18);
      --clear-background-color: #fff;
      --input-fill-color: #f5f5f5;
      --input-ink-color: #212121;
      --input-label-ink-color: #727272;
      --code-editor-background-color: #fafafa;
      --mdc-theme-surface: #fff;
      --mdc-theme-background: #f5f5f5;
      --mdc-theme-on-surface: #212121;
      --mdc-theme-text-primary-on-background: #212121;
      --mdc-text-field-fill-color: #f5f5f5;
      --mdc-text-field-ink-color: #212121;
      --mdc-text-field-label-ink-color: #727272;
      --mdc-select-fill-color: #f5f5f5;
      --mdc-select-ink-color: #212121;
      --mdc-select-label-ink-color: #727272;
      --ha-color-text-primary: #212121;
      --ha-color-text-secondary: #727272;
      --ha-color-surface-default: #fff;
      --ha-color-form-background: #f3f3f3;
      --ha-color-form-background-hover: #e6e6e6;
      --ha-color-form-background-disabled: #ccc;
      --ha-color-fill-neutral-quiet-resting: #f3f3f3;
      --ha-color-fill-neutral-quiet-hover: #e6e6e6;
      --ha-color-fill-neutral-normal-resting: #e6e6e6;
      --ha-color-border-neutral-quiet: #e6e6e6;
      --ha-color-on-neutral-quiet: #7a7a7a;
      --ha-color-on-neutral-normal: #5e5e5e;
      --ha-color-surface-low: #f3f3f3;
      --ha-color-surface-lower: #e6e6e6;
      --ha-color-on-surface-default: #141414;
      --wa-color-brand-fill-quiet: #dff3fc;
      --wa-color-neutral-fill-quiet: #e6e6e6;
      --wa-color-neutral-fill-normal: #e6e6e6;
      --wa-color-neutral-border-quiet: #e6e6e6;
      --wa-color-neutral-on-quiet: #7a7a7a;
      --wa-color-neutral-on-normal: #5e5e5e;
      --wa-color-text-quiet: #5e5e5e;
      --wa-color-text-normal: #141414;
      --wa-color-surface-default: #fff;
      --wa-color-surface-raised: #fff;
      --wa-color-surface-border: #e6e6e6;
      --wa-form-control-background-color: #fff;
      --wa-form-control-border-color: #e6e6e6;
      --wa-form-control-value-color: #141414;
      --wa-form-control-placeholder-color: #5e5e5e;
    }
    :host {
      position: fixed;
      inset: 0;
      display: flex;
      flex-direction: column;
      background: var(--primary-background-color, #f5f5f5);
      color: var(--primary-text-color);
      font-family: var(--ha-font-family-body, Roboto, sans-serif);
      z-index: 10;
    }
    button {
      font: inherit;
      color: inherit;
      background: none;
      border: none;
      cursor: pointer;
      border-radius: 8px;
    }
    button:disabled {
      opacity: 0.35;
      cursor: default;
    }
    .bar {
      display: flex;
      align-items: center;
      /* between its groups; inside one the buttons stand close */
      gap: 24px;
      height: 56px;
      padding: 0 12px;
      background: var(--app-header-background-color, var(--card-background-color, #fff));
      color: var(--app-header-text-color, var(--primary-text-color));
      border-bottom: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      flex: none;
    }
    .bar .grp {
      display: flex;
      align-items: center;
      gap: 2px;
    }
    .bar .grp.views,
    .bar .grp.end {
      gap: 8px;
    }
    /* in the middle of the room between the dashboard's name and the buttons */
    .bar .grp.views {
      margin: 0 auto;
    }
    .bar .title {
      font-size: 20px;
      margin: 0 16px 0 4px;
    }
    /* support: a yellow pill that hops now and then (once 20 s after opening, then every 2 min);
       in Home Assistant only – the web demo has its own on the page */
    .coffee {
      display: inline-flex;
      animation: coffee-hop 120s ease-in-out 20s infinite;
      transform-origin: 50% 100%;
    }
    .coffee img {
      display: block;
      width: 114px;
      height: 32px;
    }
    .coffee:hover {
      animation-play-state: paused;
      filter: brightness(1.05);
    }
    @keyframes coffee-hop {
      0%, 2.5%, 100% { transform: none; }
      0.5% { transform: translateY(-6px) rotate(-6deg); }
      1% { transform: translateY(0) rotate(0); }
      1.5% { transform: translateY(-3px) rotate(5deg); }
      2% { transform: translateY(0) rotate(0); }
    }
    @media (prefers-reduced-motion: reduce) {
      .coffee { animation: none; }
    }
    .icon {
      width: 40px;
      height: 40px;
      display: grid;
      place-items: center;
      border-radius: 50%;
    }
    .icon:hover:not(:disabled) {
      background: rgba(127, 127, 127, 0.14);
    }
    .seg {
      display: inline-flex;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.2));
      border-radius: 999px;
      overflow: hidden;
    }
    .seg button {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 14px;
      border-radius: 0;
      --mdc-icon-size: 18px;
    }
    .lang {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      margin: 0 4px 0 8px;
      color: var(--secondary-text-color);
      --mdc-icon-size: 18px;
    }
    .lang select {
      border: 0;
      background: none;
      color: inherit;
      font: inherit;
      font-size: 14px;
      cursor: pointer;
    }
    /* a bar too narrow for all its words gives up the least important first, only as many as it
       must (_fitBar measures; each step keeps the ones before) – what loses its word keeps its title */
    .bar > * {
      flex: none;
      white-space: nowrap;
    }
    .bar.f1 .lang {
      position: relative;
      margin: 0;
      padding: 8px;
    }
    .bar.f1 .lang select {
      position: absolute;
      inset: 0;
      width: 100%;
      opacity: 0;
    }
    .bar.f2 .classic .lbl,
    .bar.f3 .seg .lbl,
    .bar.f4 .coffee {
      display: none;
    }
    .bar.f2 .classic {
      padding: 8px;
    }
    .bar.f3 .seg button {
      padding: 6px 10px;
    }
    .bar.f5 {
      gap: 12px;
    }
    .bar.f5 .dashname {
      margin-left: 8px;
    }
    .bar.f7 {
      gap: 4px;
    }
    .bar.f7 .grp {
      gap: 0;
    }
    .bar.f7 .host select,
    .bar.f7 .dashname {
      min-width: 0;
      max-width: 120px;
    }
    /* not even so (a phone): two rows */
    .bar.f8 {
      height: auto;
      flex-wrap: wrap;
      padding: 6px 12px;
    }
    .size {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .size select,
    .size input {
      font: inherit;
      font-size: 13px;
      color: inherit;
      background: transparent;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.2));
      border-radius: 8px;
      padding: 5px 6px;
    }
    .size select {
      max-width: 190px;
      min-width: 70px;
      flex: 0 1 auto;
    }
    /* a full bar: the device picker narrows first, the buttons keep their text */
    .bar > .seg,
    .bar > .icon,
    .bar > button,
    .bar > .fast {
      flex: none;
    }
    .size {
      flex: 0 1 auto;
      min-width: 0;
    }
    .size input {
      width: 58px;
    }
    .size .x {
      opacity: 0.6;
    }
    .icon.small {
      width: 32px;
      height: 32px;
      --mdc-icon-size: 18px;
    }
    .seg button.on {
      background: var(--primary-color);
      color: var(--text-primary-color, #fff);
    }
    .quiet {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 8px 14px;
      border-radius: 999px;
      font-weight: 500;
      --mdc-icon-size: 18px;
    }
    a.quiet {
      color: inherit;
      text-decoration: none;
    }
    .quiet:hover {
      background: rgba(127, 127, 127, 0.14);
    }
    .bar {
      position: relative;
    }
    .bar-confirm {
      position: absolute;
      right: 12px;
      top: 60px;
      z-index: 30;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 12px 10px 16px;
      border-radius: 14px;
      background: var(--card-background-color, #fff);
      box-shadow: 0 12px 40px rgba(0, 0, 0, 0.3);
    }
    .done {
      background: var(--primary-color);
      color: var(--text-primary-color, #fff);
      padding: 8px 20px;
      border-radius: 999px;
      font-weight: 500;
    }
    /* nothing to save yet */
    .done.idle {
      background: var(--secondary-background-color);
      color: var(--secondary-text-color);
    }
    .grow {
      flex: 1;
    }
    .icon.on {
      color: var(--primary-color);
    }
    .fast {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      margin: 0 8px;
      font-size: 14px;
      cursor: pointer;
      white-space: nowrap;
    }
    .bar .seg button,
    .bar .title {
      white-space: nowrap;
    }
    /* checkboxes drawn by hand: the browser's own one comes out as a dark filled box in HA */
    .fast input,
    .imp > input {
      appearance: none;
      -webkit-appearance: none;
      width: 16px;
      height: 16px;
      margin: 0 6px 0 0;
      border: 2px solid var(--secondary-text-color, #727272);
      border-radius: 3px;
      background: transparent center / 12px no-repeat;
      cursor: pointer;
      flex: none;
    }
    .fast input:checked,
    .imp > input:checked {
      border-color: var(--primary-color);
      background-color: var(--primary-color);
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='none' stroke='white' stroke-width='3.2' d='M5 12.5l4.5 4.5L19 7.5'/%3E%3C/svg%3E");
    }
    .fast input:focus-visible,
    .imp > input:focus-visible {
      outline: 2px solid var(--primary-color);
      outline-offset: 2px;
    }
    .paste {
      display: flex;
      align-items: center;
      gap: 6px;
      --mdc-icon-size: 18px;
    }
    .body.no-tree {
      grid-template-columns: minmax(0, 1fr) var(--insp-w, 420px);
    }
    .body.no-inspector {
      grid-template-columns: var(--tree-w, 280px) minmax(0, 1fr);
    }
    .body.no-tree.no-inspector {
      grid-template-columns: minmax(0, 1fr);
    }
    .body {
      position: relative;
      flex: 1;
      min-height: 0;
      display: grid;
      grid-template-columns: var(--tree-w, 280px) minmax(0, 1fr) var(--insp-w, 420px);
    }
    /* the side panels' edges: drag to resize (a line shows on hover) */
    /* standalone: the dashboard picker in the bar */
    .host {
      display: flex;
      align-items: center;
      gap: 2px;
      /* its own width: squeezed, its buttons would slide under the ones beside it */
      flex: none;
      --mdc-icon-size: 20px;
    }
    /* its buttons never wrap onto the next ones: on a narrow bar just their icons (the title says what) */
    .host .quiet {
      flex: none;
      white-space: nowrap;
    }
    .opener {
      position: relative;
      display: inline-flex;
    }
    .opener .icon.on {
      background: rgba(127, 127, 127, 0.14);
    }
    .dashname {
      margin-left: 22px;
      max-width: 200px;
      overflow: hidden;
      text-overflow: ellipsis;
      font-weight: 600;
    }
    .openmenu {
      position: absolute;
      left: 0;
      top: calc(100% + 6px);
      z-index: 40;
      min-width: 240px;
      max-width: 360px;
      max-height: min(60vh, 480px);
      overflow-y: auto;
      box-sizing: border-box;
      padding: 6px;
      border-radius: 12px;
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color);
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.28);
    }
    .openmenu button {
      display: flex;
      align-items: center;
      gap: 10px;
      width: 100%;
      height: 36px;
      padding: 0 10px;
      border-radius: 8px;
      text-align: left;
      font: inherit;
      font-size: 14px;
      --mdc-icon-size: 18px;
    }
    .openmenu button span {
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .openmenu button:hover,
    .openmenu button:focus-visible {
      background: rgba(127, 127, 127, 0.14);
    }
    .openmenu button.on {
      font-weight: 600;
      color: var(--primary-color);
    }
    /* what a button of the bar does, under it */
    .bartip {
      position: fixed;
      left: 0;
      top: 0;
      z-index: 50;
      width: max-content;
      max-width: 280px;
      box-sizing: border-box;
      padding: 6px 10px;
      border-radius: 8px;
      background: var(--primary-text-color, #212121);
      color: var(--card-background-color, #fff);
      font-size: 13px;
      line-height: 1.35;
      pointer-events: none;
      opacity: 0;
      visibility: hidden;
    }
    .bartip.on {
      opacity: 1;
      visibility: visible;
      transition: opacity 0.12s;
    }
    .host select {
      min-width: 120px;
      max-width: 200px;
      font: inherit;
      font-weight: 600;
      padding: 4px 6px;
      border-radius: 8px;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color);
    }
    /* saved / conflict / error, between the bar and the panels */
    .notice {
      flex: none;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 16px;
      font-size: 14px;
      --mdc-icon-size: 20px;
      border-bottom: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
    }
    .notice span {
      flex: 1;
    }
    .notice.ok {
      background: rgba(var(--rgb-success-color, 67, 160, 71), 0.14);
    }
    .notice.warn {
      background: rgba(var(--rgb-warning-color, 255, 166, 0), 0.16);
    }
    .notice.error {
      background: rgba(var(--rgb-error-color, 219, 68, 55), 0.16);
    }
    .notice.demo {
      background: rgba(var(--rgb-primary-color, 3, 169, 244), 0.12);
      flex-wrap: wrap;
    }
    .notice span small {
      display: block;
      opacity: 0.75;
      font-size: 12.5px;
    }
    /* the preview's scale: highlighted while it is not the device's real size */
    .size select.zoom.scaled {
      color: var(--warning-color, #ffa600);
      font-weight: 600;
    }
    .grip {
      position: absolute;
      top: 0;
      bottom: 0;
      z-index: 6;
      width: 9px;
      cursor: col-resize;
      touch-action: none;
    }
    .grip-tree {
      left: calc(var(--tree-w, 280px) - 5px);
    }
    .grip-insp {
      right: calc(var(--insp-w, 420px) - 4px);
    }
    .grip::after {
      content: "";
      position: absolute;
      top: 0;
      bottom: 0;
      left: 3px;
      width: 3px;
      border-radius: 2px;
      background: var(--primary-color);
      opacity: 0;
      transition: opacity 0.15s;
    }
    .grip:hover::after,
    .grip.on::after {
      opacity: 1;
    }
    aside {
      overflow: auto;
      background: var(--card-background-color, #fff);
    }
    .left {
      border-right: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      padding: 8px 0;
    }
    .right {
      border-left: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      padding: 16px;
    }
    /* the wide YAML editor: the text fills the panel's height */
    .right.yaml {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .right.yaml ha-yaml-editor {
      flex: 1;
      min-height: 0;
      overflow: auto;
      font-size: 13px;
    }
    .yaml-err {
      display: flex;
      align-items: center;
      gap: 6px;
      color: var(--error-color, #db4437);
      font-size: 13px;
      --mdc-icon-size: 18px;
    }
    .stage {
      position: relative;
      overflow: auto;
      padding: 24px;
    }
    /* the preview's own toolbar: what it shows and how (device, schematic, glass, day / night) */
    .stage-bar {
      position: sticky;
      top: -24px;
      z-index: 5;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      margin: -24px -24px 16px;
      padding: 8px 24px;
      background: var(--primary-background-color, #fafafa);
      border-bottom: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
    }
    .stage-bar .grow {
      flex: 1;
    }
    .stage-bar .fast {
      margin: 0 2px;
    }
    /* an icon like the ones beside it; the list itself lies over it, unseen */
    .stage-bar .weather {
      position: relative;
      cursor: pointer;
    }
    .stage-bar .weather select {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      opacity: 0;
      font: inherit;
      color: var(--primary-text-color);
      background: var(--card-background-color, #fff);
      cursor: pointer;
    }
    .stage-bar .weather:has(select:focus-visible) {
      outline: 2px solid var(--primary-color);
      outline-offset: -2px;
    }
    .stage-inner {
      max-width: 100%;
      margin: 0 auto;
    }
    /* the picked card in the preview */
    .selbox {
      position: absolute;
      pointer-events: none;
      border: 2px solid var(--primary-color);
      border-radius: 14px;
    }
    .hover {
      position: absolute;
      pointer-events: none;
      border: 2px solid var(--primary-color);
      border-radius: 14px;
      box-shadow: 0 0 0 4px rgba(3, 169, 244, 0.15);
    }
    /* the dashboard itself: round its screen, as round as that */
    .hover.all {
      margin: -2px;
      border-radius: 20px;
    }
    .stage {
      user-select: none;
    }
    /* a side panel being dragged: the outlines come back where the cards end up */
    .body.sizing :is(.selbox, .hover, .plus, .trash, .pvmenu, .popclose) {
      visibility: hidden;
    }
    /* it doesn't fit: the empty area around the dashboard moves it (a hand); Space – anywhere */
    .stage.can-pan {
      cursor: grab;
    }
    .stage.can-pan > .stage-bar,
    .stage.can-pan .stage-inner > * {
      cursor: auto;
    }
    .stage.space,
    .stage.space * {
      cursor: grab !important;
    }
    .stage.panning,
    .stage.panning * {
      cursor: grabbing !important;
    }
    .stage.wired .stage-inner {
      display: none;
    }
    .wire {
      display: grid;
      gap: 16px;
      align-items: start;
    }
    .wire-overlay {
      display: block;
      margin-top: 16px;
    }
    .warea {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding: 10px;
      border-radius: 16px;
      background: rgba(127, 127, 127, 0.06);
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.1));
      min-width: 0;
    }
    .wlabel {
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--secondary-text-color);
    }
    .wbox {
      position: relative;
      min-width: 0;
      cursor: grab;
      border-radius: 12px;
    }
    .wbox.on {
      outline: 2px solid var(--primary-color);
      outline-offset: 1px;
    }
    .wbox.dragging {
      opacity: 0.4;
    }
    .wpanel {
      border: 1.5px dashed rgba(127, 127, 127, 0.5);
      padding: 6px 8px 8px;
    }
    .whead {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      font-weight: 500;
      color: var(--secondary-text-color);
      margin-bottom: 6px;
      --mdc-icon-size: 16px;
    }
    .whead small {
      opacity: 0.8;
      font-weight: 400;
    }
    .wbody {
      gap: 8px;
      align-items: stretch;
    }
    .wcard {
      display: flex;
      align-items: center;
      gap: 10px;
      min-height: 48px;
      padding: 8px 10px;
      background: var(--card-background-color, #fff);
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      flex: 1 1 0;
      --mdc-icon-size: 20px;
    }
    .wcard:hover,
    .wpanel:hover {
      border-color: var(--primary-color);
    }
    .wname {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    .wname b {
      font-weight: 500;
      font-size: 13px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .wname small {
      font-size: 11px;
      color: var(--secondary-text-color);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    /* space kept even when hidden: showing the trash on hover must not change heights */
    .wtools {
      margin-left: auto;
      display: inline-flex;
      visibility: hidden;
    }
    .wbox:hover > .wtools,
    .wbox:hover > .whead > .wtools {
      visibility: visible;
    }
    .wtools button {
      width: 26px;
      height: 26px;
      display: grid;
      place-items: center;
      border-radius: 50%;
      color: var(--error-color, #db4437);
      --mdc-icon-size: 16px;
    }
    .wtools button:hover {
      background: rgba(219, 68, 55, 0.12);
    }
    .wresize {
      position: absolute;
      right: 2px;
      bottom: 2px;
      width: 14px;
      height: 14px;
      cursor: nwse-resize;
      border-right: 3px solid rgba(127, 127, 127, 0.6);
      border-bottom: 3px solid rgba(127, 127, 127, 0.6);
      border-bottom-right-radius: 8px;
      opacity: 0;
    }
    .wbox:hover > .wresize,
    .wbox.on > .wresize {
      opacity: 1;
    }
    .wresize:hover {
      border-color: var(--primary-color);
    }
    .wspan {
      position: absolute;
      right: 20px;
      bottom: 3px;
      font-size: 10px;
      color: var(--secondary-text-color);
    }
    .sizebox {
      display: grid;
      gap: 6px;
      margin: 4px 0 8px;
    }
    .sizeline {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
    }
    .sizeline > span {
      min-width: 64px;
      color: var(--secondary-text-color);
    }
    .sizeline select,
    .sizeline input {
      font: inherit;
      color: inherit;
      background: transparent;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.2));
      border-radius: 8px;
      padding: 4px 6px;
    }
    .sizeline input {
      width: 64px;
    }
    .sizeline small {
      color: var(--secondary-text-color);
    }
    /* the card's Placement box: labels left, controls right */
    .place {
      display: block;
      margin-bottom: 12px;
      border-radius: 12px;
      --expansion-panel-summary-padding: 0 12px;
      --ha-card-border-radius: 12px;
    }
    .place-grid {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      align-items: center;
      gap: 10px 14px;
      padding: 4px 0 8px;
      color: var(--secondary-text-color);
      font-size: 14px;
    }
    .chips,
    .steppers {
      display: flex;
      flex-wrap: wrap;
      gap: 6px 14px;
    }
    .chips {
      gap: 6px;
    }
    .chips button {
      padding: 4px 12px;
      border-radius: 16px;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.2));
      background: none;
      color: var(--primary-text-color);
      font: inherit;
      cursor: pointer;
    }
    .chips button.on {
      border-color: var(--primary-color);
      background: color-mix(in srgb, var(--primary-color) 12%, transparent);
      color: var(--primary-color);
    }
    .stepper {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      white-space: nowrap;
      color: var(--primary-text-color);
    }
    .stepper button {
      width: 26px;
      height: 26px;
      border-radius: 50%;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.2));
      background: none;
      color: inherit;
      cursor: pointer;
    }
    .stepper button:disabled {
      opacity: 0.4;
      cursor: default;
    }
    .wadd {
      align-self: center;
      justify-self: center;
      width: 28px;
      height: 28px;
      min-height: 28px;
      display: grid;
      place-items: center;
      border-radius: 50%;
      border: 1.5px dashed rgba(127, 127, 127, 0.6);
      color: var(--secondary-text-color);
      --mdc-icon-size: 16px;
    }
    .wadd:hover {
      border-color: var(--primary-color);
      color: var(--primary-color);
    }
    @media (hover: hover) and (pointer: fine) {
      .wadd.filled {
        display: none;
      }
    }
    .into,
    .line,
    .ghost,
    .tip {
      position: absolute;
      pointer-events: none;
    }
    .into {
      border: 2px dashed var(--primary-color);
      border-radius: 16px;
      background: rgba(3, 169, 244, 0.06);
    }
    .line {
      background: var(--primary-color);
      border-radius: 2px;
    }
    .ghost {
      border: 2px solid var(--primary-color);
      border-radius: 14px;
      background: rgba(3, 169, 244, 0.12);
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.25);
    }
    /* the "⋮" of a card: in the tree (on hover / when picked), the schematic and the preview */
    .menubtn {
      width: 26px;
      height: 26px;
      display: grid;
      place-items: center;
      border-radius: 50%;
      color: var(--secondary-text-color);
      --mdc-icon-size: 18px;
      flex: none;
    }
    .glyph {
      display: block;
      flex: none;
      width: var(--mdc-icon-size, 24px);
      height: var(--mdc-icon-size, 24px);
      fill: currentColor;
      pointer-events: none;
    }
    .menubtn:hover {
      background: rgba(127, 127, 127, 0.16);
      color: var(--primary-text-color);
    }
    /* a tree row's own buttons: up, down and "⋮" – shown on hover and on the picked row */
    /* over the row's right end, so they take no room from the label while hidden */
    .node {
      position: relative;
    }
    /* a dock's room (and its pages) in the tree: a heading, not a card */
    .node.group {
      cursor: pointer;
    }
    .node.group b {
      font-weight: 600;
    }
    .node.group.page {
      opacity: 0.75;
    }
    .node.group.page b {
      font-weight: 500;
    }
    /* a card's sidebar in the tree: its rows under it */
    .node .badge.warn {
      color: var(--warning-color, #c77700);
      background: color-mix(in srgb, var(--warning-color, #ffa600) 16%, transparent);
    }
    .node.sbrow:hover .rowtools {
      display: flex;
    }
    .hint.warn {
      color: var(--warning-color, #c77700);
    }
    .pane-title.sub {
      font-size: 13px;
      margin-top: 14px;
    }
    /* the sidebar's settings: sections as a panel's (what is in it, window, layout, appearance) */
    .sbsec {
      display: block;
      margin: 10px 0 0;
      --expansion-panel-summary-padding: 0 12px;
      --ha-card-border-radius: 12px;
    }
    .sbsec ha-icon[slot="leading-icon"] {
      --mdc-icon-size: 20px;
      color: var(--secondary-text-color);
    }
    .sbsec-body {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding: 4px 0 8px;
    }
    .sbsec-body > .pane-title.sub {
      margin-top: 8px;
    }
    .sblevel {
      display: block;
      margin: 0 0 10px;
      --expansion-panel-summary-padding: 0 12px;
    }
    /* the sidebar's tabs, as a card's editor's */
    .sbtabs {
      display: flex;
      gap: 4px;
      margin: 12px 0 14px;
      border-bottom: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      overflow-x: auto;
    }
    .sbtab {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 10px 12px;
      border: 0;
      border-bottom: 2px solid transparent;
      border-radius: 0;
      background: none;
      color: var(--secondary-text-color);
      font: inherit;
      font-weight: 500;
      cursor: pointer;
      white-space: nowrap;
    }
    .sbtab ha-icon {
      --mdc-icon-size: 18px;
    }
    .sbtab.on {
      color: var(--primary-color);
      border-bottom-color: var(--primary-color);
    }
    .sblevel .hint {
      margin: 4px 0 8px;
    }
    .sbwide {
      display: flex;
      align-items: center;
      gap: 6px;
      margin: 8px 0;
    }
    .sbgroup {
      display: flex;
      flex-direction: column;
      gap: 4px;
      margin: 8px 0;
    }
    .sbgrow {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 10px;
      border: 1px solid var(--divider-color);
      border-radius: 10px;
      background: none;
      color: var(--primary-text-color);
      font: inherit;
      font-size: 14px;
      cursor: pointer;
      text-align: left;
    }
    .sbgrow span:first-of-type {
      flex: 1;
    }
    .sbgrow:hover {
      background: color-mix(in srgb, var(--primary-color) 8%, transparent);
    }
    .sbpicks {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
      gap: 8px;
    }
    .sbpick {
      display: grid;
      grid-template-columns: auto 1fr;
      gap: 2px 8px;
      align-items: center;
      text-align: left;
      padding: 10px 12px;
      border-radius: 12px;
      border: 1px solid var(--divider-color);
      background: none;
      color: inherit;
      font: inherit;
      cursor: pointer;
    }
    .sbpick:hover {
      border-color: var(--primary-color);
    }
    .sbpick small {
      grid-column: 1 / -1;
      opacity: 0.65;
      font-size: 11.5px;
    }
    .sbnear {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-bottom: 12px;
    }
    .sbchip {
      border: 1px solid var(--divider-color);
      border-radius: 999px;
      padding: 5px 12px;
      background: none;
      color: inherit;
      font: inherit;
      font-size: 12.5px;
      cursor: pointer;
    }
    .sbchip:hover {
      border-color: var(--primary-color);
      color: var(--primary-color);
    }
    .node .rowtools {
      position: absolute;
      right: 4px;
      top: 50%;
      transform: translateY(-50%);
      display: none;
      border-radius: 999px;
      background: var(--card-background-color, #fff);
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.15);
    }
    .node:hover .rowtools,
    .node.on .rowtools {
      display: inline-flex;
    }
    .rowtools .menubtn {
      width: 24px;
      height: 24px;
      --mdc-icon-size: 16px;
    }
    .menubtn:disabled {
      opacity: 0.3;
    }
    .wtools .menubtn {
      color: var(--secondary-text-color);
    }
    .wtools .menubtn:hover {
      background: rgba(127, 127, 127, 0.16);
    }
    .menubtn.warn {
      color: var(--error-color, #db4437);
    }
    .menubtn.warn:hover {
      background: rgba(219, 68, 55, 0.12);
      color: var(--error-color, #db4437);
    }
    .sbparts {
      display: flex;
      flex-direction: column;
      gap: 4px;
      margin: 6px 0 4px;
    }
    .sbpart {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 6px 6px 10px;
      border-radius: 10px;
      border: 1px solid var(--outline-color);
      cursor: pointer;
    }
    .sbpart.on {
      border-color: var(--primary-color);
      background: color-mix(in srgb, var(--primary-color) 10%, transparent);
    }
    .sbpart .label {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
    }
    .sbpart .label small {
      opacity: 0.65;
    }
    .sbpart .menubtn-sp {
      width: 28px;
    }
    .pvmenu {
      position: absolute;
      z-index: 3;
    }
    .pvmenu .menubtn {
      width: 32px;
      height: 32px;
      background: var(--card-background-color, #fff);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
    }
    .ctxmenu {
      position: fixed;
      z-index: 30;
      transform: translateX(-100%);
      min-width: 200px;
      padding: 6px;
      border-radius: 12px;
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color);
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.28);
      display: grid;
    }
    .ctxmenu button {
      display: flex;
      align-items: center;
      gap: 10px;
      height: 36px;
      padding: 0 10px;
      border-radius: 8px;
      text-align: left;
      font: inherit;
      font-size: 14px;
      --mdc-icon-size: 18px;
    }
    .ctxmenu button:hover:not(:disabled) {
      background: rgba(127, 127, 127, 0.14);
    }
    .ctxmenu button span {
      flex: 1;
    }
    .ctxmenu kbd {
      font: inherit;
      font-size: 12px;
      color: var(--secondary-text-color);
    }
    .ctxmenu button.warn {
      color: var(--error-color, #db4437);
    }
    .trash {
      position: absolute;
      z-index: 3;
      width: 32px;
      height: 32px;
      display: grid;
      place-items: center;
      border-radius: 50%;
      background: var(--card-background-color, #fff);
      color: var(--error-color, #db4437);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
      --mdc-icon-size: 18px;
    }
    .trash:hover {
      background: var(--error-color, #db4437);
      color: #fff;
    }
    .confirm {
      position: absolute;
      z-index: 5;
      transform: translateX(-100%);
      margin-left: 20px;
      width: 260px;
      padding: 12px 14px;
      border-radius: 14px;
      background: var(--card-background-color, #fff);
      box-shadow: 0 12px 40px rgba(0, 0, 0, 0.3);
    }
    .confirm-row {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      margin-top: 10px;
    }
    .danger {
      background: var(--error-color, #db4437);
      color: #fff;
      padding: 6px 14px;
      border-radius: 999px;
      font-weight: 500;
    }
    .plus {
      position: absolute;
      z-index: 3;
      width: 28px;
      height: 28px;
      margin: -14px 0 0 -14px;
      display: grid;
      place-items: center;
      border-radius: 50%;
      background: var(--primary-color);
      color: var(--text-primary-color, #fff);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
      --mdc-icon-size: 18px;
      transition: transform 0.12s;
    }
    .plus:hover {
      transform: scale(1.15);
    }
    .add-pop {
      position: absolute;
      z-index: 4;
      width: 320px;
      max-height: 60vh;
      overflow: auto;
      transform: translateX(-50%);
      padding: 8px 12px 12px;
      border-radius: 14px;
      background: var(--card-background-color, #fff);
      box-shadow: 0 12px 40px rgba(0, 0, 0, 0.3);
    }
    .left .branch.page > .node.shown b {
      color: var(--primary-color, #03a9f4);
    }
    .left .node.flash {
      animation: tree-flash 1.2s ease-out;
    }
    @keyframes tree-flash {
      0%,
      30% {
        background: color-mix(in srgb, var(--primary-color, #03a9f4) 28%, transparent);
      }
    }
    /* the gallery of dashboards to add: over the whole studio */
    .gallery {
      position: absolute;
      inset: 0;
      z-index: 40;
      overflow: auto;
      overscroll-behavior: contain;
      background: var(--primary-background-color, #fafafa);
      color: var(--primary-text-color);
    }
    .gallery-in {
      box-sizing: border-box;
      max-width: 1240px;
      margin: 0 auto;
      padding: 32px 32px 40px;
    }
    .gallery header {
      display: flex;
      align-items: center;
      gap: 16px;
      margin-bottom: 24px;
    }
    .gallery header > div {
      flex: 1;
    }
    .gallery h2,
    .gallery h3,
    .gallery p {
      margin: 0;
    }
    .gallery h2 {
      font-size: 26px;
      font-weight: 600;
      line-height: 1.25;
    }
    .gallery h3 {
      font-size: 17px;
      font-weight: 600;
    }
    .gallery p {
      margin-top: 4px;
      font-size: 14px;
      line-height: 1.45;
      color: var(--secondary-text-color);
    }
    .gallery-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 420px), 1fr));
      gap: 32px 28px;
    }
    .gallery article > .quiet {
      margin: 4px 0 0 -14px;
    }
    .gallery .shot {
      position: relative;
      display: block;
      width: 100%;
      aspect-ratio: 16 / 10;
      padding: 0;
      border: 0;
      border-radius: 18px;
      overflow: hidden;
      background: rgba(127, 127, 127, 0.16);
      box-shadow: 0 6px 24px rgba(0, 0, 0, 0.14);
      cursor: pointer;
      transition: box-shadow 0.2s;
    }
    .gallery .shot:hover {
      box-shadow: 0 10px 34px rgba(0, 0, 0, 0.26);
    }
    .gallery .shot:focus-visible {
      outline: 3px solid var(--primary-color);
      outline-offset: 3px;
    }
    .gallery .shot img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      opacity: 0;
      transition: opacity 0.35s;
    }
    .gallery .shot img.on {
      opacity: 1;
    }
    .gallery .about {
      display: flex;
      align-items: flex-start;
      gap: 16px;
      margin-top: 14px;
    }
    .gallery .about > div,
    .gallery .own > div {
      flex: 1;
    }
    .gallery .about .done,
    .gallery .own .quiet {
      flex: none;
    }
    .gallery .own {
      display: flex;
      align-items: center;
      gap: 16px;
      margin-top: 36px;
      padding-top: 24px;
      border-top: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      --mdc-icon-size: 26px;
    }
    @media (max-width: 700px) {
      .gallery-in {
        padding: 18px 16px 28px;
      }
      .gallery header {
        flex-wrap: wrap;
      }
      .gallery header > div {
        flex-basis: calc(100% - 60px);
      }
      .gallery header .icon {
        order: -1;
        margin-left: auto;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .gallery .shot,
      .gallery .shot img {
        transition: none;
      }
    }
    .add-sub {
      margin: 4px 0 6px;
      font-size: 12px;
      color: var(--secondary-text-color);
    }
    .add-list {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .add-item {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 7px 8px;
      border: 0;
      border-radius: 8px;
      background: none;
      color: var(--primary-text-color);
      font: inherit;
      text-align: left;
      cursor: pointer;
    }
    .add-item:hover {
      background: rgba(127, 127, 127, 0.12);
    }
    .add-item span {
      flex: 1;
    }
    .add-item code {
      font-size: 11px;
      color: var(--secondary-text-color);
    }
    .add-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 6px;
    }
    .tip {
      transform: translateX(-50%);
      padding: 4px 10px;
      border-radius: 999px;
      background: var(--primary-color);
      color: var(--text-primary-color, #fff);
      font-size: 12px;
      white-space: nowrap;
    }
    .tree {
      user-select: none;
    }
    .area + .area {
      margin-top: 6px;
      border-top: 1px solid var(--divider-color, rgba(0, 0, 0, 0.08));
      padding-top: 6px;
    }
    .node {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 6px 12px 6px calc(12px + var(--depth) * 18px);
      cursor: pointer;
      --mdc-icon-size: 20px;
      border-left: 3px solid transparent;
    }
    .node[draggable="true"] {
      cursor: grab;
    }
    .node:hover {
      background: rgba(127, 127, 127, 0.08);
    }
    .node.static {
      cursor: default;
    }
    .tw {
      flex: none;
      width: 18px;
      height: 18px;
      margin-right: -6px;
      display: grid;
      place-items: center;
      padding: 0;
      border: none;
      background: none;
      color: var(--secondary-text-color);
      cursor: pointer;
      --mdc-icon-size: 18px;
    }
    span.tw {
      cursor: inherit;
    }
    .node.add {
      color: var(--primary-color);
    }
    .ext {
      color: var(--secondary-text-color);
      --mdc-icon-size: 18px;
    }
    .badge.warn {
      background: rgba(255, 152, 0, 0.18);
      color: var(--warning-color, #e65100);
    }
    .bubble-notice {
      display: flex;
      gap: 10px;
      align-items: flex-start;
      padding: 10px 12px;
      margin: 0 0 12px;
      border-radius: 12px;
      background: rgba(255, 152, 0, 0.12);
      font-size: 13px;
      --mdc-icon-size: 20px;
    }
    .bubble-notice ha-icon {
      color: var(--warning-color, #e65100);
      flex: none;
    }
    .bubble-notice a {
      color: var(--primary-color);
    }
    .tree-notice {
      padding: 6px 12px 0;
    }
    .newpop {
      display: flex;
      gap: 8px;
      margin-bottom: 18px;
    }
    .newpop input {
      flex: 1;
      padding: 8px 12px;
      border-radius: 10px;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.2));
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color);
      font: inherit;
    }
    .popline {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 10px;
      --mdc-icon-size: 18px;
    }
    .popline .link {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    /* the studio's own, as its "+": closes the shown pop-up */
    .popclose {
      width: 28px;
      height: 28px;
      display: inline-grid;
      place-items: center;
      vertical-align: middle;
      border-radius: 50%;
      background: var(--primary-color);
      color: var(--text-primary-color, #fff);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
      --mdc-icon-size: 18px;
    }
    .stage > .popclose {
      position: absolute;
      z-index: 3;
    }
    .node.dragging {
      opacity: 0.4;
    }
    .wclone {
      box-sizing: border-box;
      position: fixed !important;
      z-index: 19;
      margin: 0 !important;
      pointer-events: none;
      opacity: 0.92;
      box-shadow: 0 14px 34px rgba(0, 0, 0, 0.28);
    }
    .chip {
      position: fixed;
      z-index: 20;
      pointer-events: none;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      border-radius: 999px;
      background: var(--primary-color);
      color: var(--text-primary-color, #fff);
      font-size: 13px;
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.25);
      --mdc-icon-size: 16px;
    }
    .node.on {
      background: rgba(3, 169, 244, 0.12);
      border-left-color: var(--primary-color);
    }
    .node.before {
      box-shadow: inset 0 2px 0 var(--primary-color);
    }
    .node.after {
      box-shadow: inset 0 -2px 0 var(--primary-color);
    }
    .branch.into > .node {
      outline: 2px dashed var(--primary-color);
      outline-offset: -2px;
    }
    .label {
      display: flex;
      flex-direction: column;
      min-width: 0;
      flex: 1;
    }
    .label b {
      font-weight: 500;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .label small {
      color: var(--secondary-text-color);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .badge {
      font-size: 11px;
      padding: 1px 6px;
      border-radius: 999px;
      background: rgba(127, 127, 127, 0.16);
      color: var(--secondary-text-color);
    }
    .pane-title {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 18px;
      font-weight: 500;
      margin-bottom: 12px;
    }
    .tree-tools {
      display: flex;
      gap: 4px;
      justify-content: flex-end;
      padding: 0 4px 6px;
    }
    .tree-tools button {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 3px 8px;
      border: 0;
      border-radius: 999px;
      background: none;
      color: var(--secondary-text-color);
      font: inherit;
      font-size: 12px;
      cursor: pointer;
      --mdc-icon-size: 16px;
    }
    .toast {
      position: fixed;
      z-index: 40;
      left: 50%;
      bottom: 28px;
      transform: translate(-50%, 8px);
      display: flex;
      align-items: center;
      gap: 10px;
      box-sizing: border-box;
      max-width: calc(100vw - 32px);
      padding: 12px 18px;
      border-radius: 12px;
      background: var(--primary-text-color, #212121);
      color: var(--card-background-color, #fff);
      font-size: 14px;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.28);
      pointer-events: none;
      opacity: 0;
      transition: opacity 0.18s ease, transform 0.18s ease;
      --mdc-icon-size: 20px;
    }
    .toast.on {
      opacity: 1;
      transform: translate(-50%, 0);
    }
    /* empty: no box left while it fades */
    .toast:not(.on) {
      visibility: hidden;
    }
    @media (prefers-reduced-motion: reduce) {
      .toast {
        transition: none;
      }
    }
    .tree-tools button:first-child {
      margin-right: auto;
    }
    .tree-tools button.on {
      background: rgba(3, 169, 244, 0.12);
      color: var(--primary-color);
    }
    .marks {
      display: grid;
      gap: 10px;
      margin: 4px 0 16px;
      --mdc-icon-size: 20px;
    }
    .marks > div {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }
    .mark-acts {
      display: grid;
      margin-bottom: 12px;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      border-radius: 12px;
      padding: 6px;
    }
    .mark-acts button {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 10px;
      border: 0;
      border-radius: 8px;
      background: none;
      color: inherit;
      font: inherit;
      text-align: left;
      cursor: pointer;
      --mdc-icon-size: 18px;
    }
    .mark-acts button span {
      flex: 1;
    }
    .mark-acts button:hover {
      background: rgba(127, 127, 127, 0.12);
    }
    .mark-acts button.warn {
      color: var(--error-color, #db4437);
    }
    .mark-acts kbd {
      font: inherit;
      font-size: 12px;
      opacity: 0.6;
    }
    .rename input {
      box-sizing: border-box;
      width: 100%;
      padding: 10px 12px;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.2));
      border-radius: 8px;
      background: var(--card-background-color, #fff);
      color: inherit;
      font: inherit;
    }
    .rename {
      margin-bottom: 12px;
    }
    .paste-row {
      display: inline-flex;
      align-items: center;
      gap: 2px;
    }
    .tree-tools button:hover {
      background: color-mix(in srgb, var(--primary-text-color) 8%, transparent);
      color: var(--primary-text-color);
    }
    .pane-title .pt-name {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    .pane-kind {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 0 6px;
      font-size: 12px;
      font-weight: 500;
      color: var(--secondary-text-color);
    }
    .pane-kind code {
      font-size: 11px;
      opacity: 0.75;
    }
    .pane-title button {
      width: 36px;
      height: 36px;
      display: grid;
      place-items: center;
      border-radius: 50%;
      --mdc-icon-size: 20px;
    }
    .pane-title button:hover:not(:disabled) {
      background: rgba(127, 127, 127, 0.14);
    }
    .pane-title button.on {
      color: var(--primary-color);
    }
    .pane-title .del {
      color: var(--error-color, #db4437);
    }
    /* the YAML pane's card / panel / dashboard switch: text buttons, shortened when the pane is narrow */
    .pane-title .seg {
      flex: 0 1 auto;
      min-width: 0;
      font-size: 13px;
    }
    .pane-title .seg button {
      display: block;
      width: auto;
      height: auto;
      min-width: 0;
      max-width: 140px;
      padding: 5px 12px;
      border-radius: 0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .pane-title .seg button.on {
      background: var(--primary-color);
      color: var(--text-primary-color, #fff);
    }
    .pane-title .seg button:disabled {
      opacity: 0.4;
    }
    .hint {
      color: var(--secondary-text-color);
      margin-bottom: 12px;
    }
    .link {
      color: var(--primary-color);
      font-weight: 500;
      padding: 6px 0;
    }
    .sub-add {
      margin-bottom: 12px;
    }
    .picker {
      display: grid;
      gap: 6px;
    }
    .search {
      width: 100%;
      box-sizing: border-box;
      padding: 9px 12px;
      border-radius: 10px;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.2));
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color);
      font: inherit;
      margin-bottom: 4px;
    }
    .pick-fold > summary {
      cursor: pointer;
      list-style: none;
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 6px 0;
    }
    .pick-fold > summary::-webkit-details-marker {
      display: none;
    }
    .pick-fold > summary::before {
      content: "▸";
      transition: transform 0.15s;
    }
    .pick-fold[open] > summary::before {
      transform: rotate(90deg);
    }
    .pick-fold > summary .count {
      margin-left: auto;
      font-weight: 400;
    }
    .pick-fold > .picker {
      padding-bottom: 6px;
    }
    .pick-group {
      margin: 8px 0 2px;
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--secondary-text-color);
    }
    /* needs another card installed first: shown, not clickable */
    .pick:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
    .pick:disabled small {
      color: var(--warning-color, #e65100);
    }
    .pick {
      display: flex;
      align-items: center;
      gap: 12px;
      text-align: start;
      padding: 10px 12px;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      border-radius: 12px;
    }
    /* a card of another dashboard: a tick beside it, to add several together */
    .imp {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .imp > input {
      margin: 0;
    }
    .imp > input:disabled {
      opacity: 0.45;
      cursor: default;
    }
    .imp > .pick {
      flex: 1;
      min-width: 0;
    }
    /* a long entity id breaks, or the narrow "Add a card here" scrolls sideways */
    .imp,
    .imp > .pick > span {
      min-width: 0;
      overflow-wrap: anywhere;
    }
    .imp-bar {
      position: sticky;
      /* down over the pane's padding, or the next row shows under it */
      bottom: -16px;
      z-index: 1;
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 10px 0 20px;
      background: var(--card-background-color, #fff);
    }
    .pick:hover {
      background: rgba(127, 127, 127, 0.08);
    }
    .pick span {
      display: flex;
      flex-direction: column;
    }
    .pick small {
      color: var(--secondary-text-color);
    }
    .foot {
      flex: none;
      padding: 6px 16px;
      font-size: 12px;
      color: var(--secondary-text-color);
      border-top: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      background: var(--card-background-color, #fff);
    }
    @media (max-width: 1100px) {
      .grip {
        display: none;
      }
      .body {
        grid-template-columns: minmax(0, 1fr) minmax(320px, 400px);
        grid-template-rows: minmax(0, 1fr) minmax(0, 1fr);
      }
      .left {
        grid-column: 2;
        grid-row: 1;
      }
      .stage {
        grid-column: 1;
        grid-row: 1 / span 2;
      }
      .right {
        grid-column: 2;
        grid-row: 2;
        border-top: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      }
    }
  `,
    lookClipStyles,
  ];
}

if (!customElements.get("glass-studio")) customElements.define("glass-studio", GlassStudio);

/**
 * Opens the studio over everything (a modal <dialog> is in the top layer, above
 * HA's own card-editor dialog) on a copy of `config`.
 */
export function openStudio(opts: { config: Cfg; hass?: HomeAssistant; lovelace?: unknown; onChange: (c: Cfg) => void; dialog?: HTMLElement & Record<string, any>; standalone?: boolean; footer?: string; mode?: "mobile" | "tablet" }) {
  if (opts.mode) preview.mode = opts.mode;
  // the desktop is edited as the tablet
  if (preview.mode === "desktop") preview.mode = "tablet";
  // the size last picked for this mode
  const size = savedSizes()[preview.mode as "mobile" | "tablet"];
  preview.w = size?.w;
  preview.h = size?.h;
  const dlg = document.createElement("dialog");
  dlg.className = "glass-studio-dialog";
  dlg.style.cssText = "position:fixed;inset:0;width:100vw;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:none;background:transparent;overflow:hidden";
  const st = document.createElement("glass-studio") as GlassStudio;
  st.hass = opts.hass;
  st.lovelace = opts.lovelace;
  st.config = structuredClone(opts.config);
  st.onChange = opts.onChange;
  const close = () => {
    st.flush();
    dlg.close();
    dlg.remove();
    // previews that waited behind the editor (HA's card dialog) catch up with the device now
    window.dispatchEvent(new CustomEvent("glass-preview-mode", { detail: preview.mode }));
  };
  st.onClose = close;
  st.haDialog = opts.dialog;
  st.standalone = !!opts.standalone;
  st.footer = opts.footer;
  dlg.addEventListener("cancel", (e) => {
    e.preventDefault();
    close();
  });
  dlg.appendChild(st);
  // inside <home-assistant> as HA's own dialogs: its pickers (entity, area…) get hass
  // from a context that root provides – outside it the entity picker stays empty
  (document.querySelector("home-assistant")?.shadowRoot ?? document.body).appendChild(dlg);
  dlg.showModal();
  return st;
}

window.addEventListener("glass-open-studio", (e) => {
  const d = (e as CustomEvent).detail;
  d.studio = openStudio(d);
});

/**
 * The studio on its own, over any page with HA's frontend: pick a dashboard, edit its
 * glass dashboard (or add one), save straight to HA. Opened by `?glass-studio` in the
 * address (`?glass-studio=<dashboard>` for a given one) or `glassStudio()` in the console.
 */
/** A card's view switch in an event's path: a tab (role="tab") or a control marked data-view-switch – a sidebar's pages, an appliance's tabs. */
function viewSwitch(path: EventTarget[]): boolean {
  return path.some((n) => n instanceof Element && (n.getAttribute("role") === "tab" || n.hasAttribute("data-view-switch")));
}

export async function openStandaloneStudio(url?: string | null) {
  const ha = document.querySelector("home-assistant") as (HTMLElement & { hass?: HomeAssistant }) | null;
  if (!ha?.hass) return;
  if (document.querySelector("home-assistant")?.shadowRoot?.querySelector("dialog.glass-studio-dialog")) return;
  // HA's card editor (for cards that are not glass ones) loads with its stack card's editor
  void (async () => {
    if (customElements.get("hui-card-element-editor")) return;
    try {
      const helpers = await (window as any).loadCardHelpers?.();
      // a built-in card is created first as a placeholder, its class loads after
      helpers?.createCardElement({ type: "vertical-stack", cards: [] });
      const stack = await customElements.whenDefined("hui-vertical-stack-card");
      await (stack as any).getConfigElement?.();
    } catch {
      /* the glass cards' own editors still work */
    }
  })();
  let last: string | null | undefined;
  try {
    last = JSON.parse(localStorage.getItem(LAST_KEY) ?? "undefined");
  } catch {
    last = undefined;
  }
  // the dashboard on screen, else the one edited last
  const shown = location.pathname.split("/")[1];
  const want = url !== undefined ? url : shown && shown !== "lovelace" && !shown.startsWith("config") ? shown : (last ?? null);
  const st = openStudio({ config: {}, hass: ha.hass, onChange: () => {}, standalone: true });
  void customElements.whenDefined("hui-card-element-editor").then(() => st.requestUpdate());
  // no card dialog hands new states over: follow HA's own
  const tick = window.setInterval(() => {
    if (!st.isConnected) return window.clearInterval(tick);
    if (ha.hass && st.hass !== ha.hass) st.hass = ha.hass;
  }, 1000);
  await st.openDashboard(want);
  return st;
}
