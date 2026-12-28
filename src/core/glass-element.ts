import { langReady, syncLang } from "../i18n";
import { stillTree } from "./motion";
import { LitElement, html, nothing, type CSSResultGroup, type PropertyValues } from "lit";
import type { BaseCardConfig, GlassMode, HassEntity, HomeAssistant } from "./types";
import { resolveGlass, isDark, language, settings } from "./settings";
import { surface, tokens } from "./styles";
import { LiquidController, PART_GL } from "./liquid";
import { runAction } from "./actions";
import { wallpaperElement } from "./liquid-gl";
import { fontVars, iconVars, type FontSpec, type IconSpec } from "./typography";
import { applyAutoContrast, autoParts, contrastText, partsCss, type PartDef, type RGB } from "./parts";
import { nightConfig } from "./night";
import { backgroundMean, hasBackground, placeBackground, type CardBackground } from "./card-background";
import { anySheetOpen, openSheet, type SheetHandle } from "./sheet";
import { sidebarId, sidebarLayout, sidebarPanel, sidebarWindow, type CardSidebar, type SidebarGesture } from "./card-sidebar";

/** { color: [r,g,b] | "#rrggbb", strength: 0–100 } → CSS values; strength 100 ≈ 60 % color. */
function tintVars(t: any): { rgb: string; a: string } | undefined {
  if (!t || typeof t !== "object") return undefined;
  let rgb: number[] | undefined;
  if (Array.isArray(t.color) && t.color.length === 3) rgb = t.color.map(Number);
  else if (typeof t.color === "string" && /^#?[0-9a-f]{6}$/i.test(t.color)) {
    const h = t.color.replace("#", "");
    rgb = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  }
  if (!rgb || rgb.some((x) => Number.isNaN(x))) return undefined;
  const strength = Math.min(100, Math.max(0, Number(t.strength ?? 30)));
  return { rgb: rgb.join(", "), a: String((strength / 100) * 0.6) };
}

/** The cards on the page that may open a sidebar: open-sidebar and the URL's #id find theirs here. */
const sidebarCards = new Set<GlassElement>();

/** Opens the sidebar with this id (a card's `sidebar.id`, an appliance's or a tile's panel_id): one in view first. */
export function openSidebarById(id: string): boolean {
  const want = String(id).replace(/^#/, "");
  const all = [...sidebarCards].filter((el) => el.isConnected && (sidebarId(el._config as Record<string, unknown>) === want || el.sidebarAliases().includes(want)));
  const el = all.find((e) => e.getClientRects().length) ?? all[0];
  if (!el) return false;
  el.showSidebar(true);
  return true;
}

if (typeof window !== "undefined") {
  // action: open-sidebar (core/actions)
  window.addEventListener("glass-open-sidebar", (e) => openSidebarById(String((e as CustomEvent<{ id: string }>).detail?.id ?? "")));
  // the URL's #id, as Bubble Card's pop-ups: a link, or HA's navigate (a dock's link: history, no hashchange)
  let last = "";
  const byHash = () => {
    const h = decodeURIComponent(location.hash.slice(1));
    if (h && h !== last) openSidebarById(h);
    last = h;
  };
  window.addEventListener("hashchange", byHash);
  window.addEventListener("location-changed", () => setTimeout(byHash, 0));
}

/**
 * Base for every glass card.
 *
 * Performance contract: HA hands every card a new `hass` object on *any* state
 * change in the house. We re-render only when an entity this card declared in
 * `watchedEntities()` changed (HA state objects are immutable, so a reference
 * check is enough), or when language / dark mode flipped.
 */
export abstract class GlassElement<C extends BaseCardConfig = BaseCardConfig> extends LitElement {
  static override properties = { _config: { state: true } };
  /** The config for the time of day: `dark:` merged in by night (core/night). */
  declare _config: C;
  /** The config as set, `dark:` included. */
  protected _rawConfig?: C;
  private _configNight?: boolean;

  protected _hass?: HomeAssistant;
  protected _watched: string[] = [];
  private _seen = new Map<string, HassEntity | undefined>();
  private _lang?: string;
  private _dark?: boolean;

  static override styles: CSSResultGroup = [tokens, surface];

  /** A card with no tile of its own (a header, a divider, a bar…): with its own `glass` set,
   *  its content goes on one – the field does what it says on every card. */
  static wrapTile = false;

  /*
   * Its own sidebar (core/card-sidebar): a card that can open one says so, with the gestures it takes and
   * where on it they count – anywhere (no zone), or only on its parts matching `sidebarZone` (a named one of
   * `sidebarZones`, picked by `sidebar_zone`); never on those matching `sidebarSkip` (its switches, say).
   */
  static sidebarCapable = false;
  static sidebarGestures: SidebarGesture[] = ["tap", "double_tap", "hold"];
  static sidebarZone?: string;
  static sidebarZones?: Record<string, string>;
  static sidebarSkip?: string;
  /** It can lead to a pop-up (`popup_link: "#security"`, on `popup_opens`: tap by default) – not the containers, docks and bars. */
  static popupCapable = true;
  /** It takes a background of its own (`card_background`, core/card-background), on this part of it. */
  static backgroundCapable = true;
  protected backgroundOn = ".surface";
  /** Its states with a colour (and ink) of their own over the background. */
  protected backgroundInked = "";

  constructor() {
    super();
    // parts in a WebGL material (liquid-gl, dark-liquid-gl) and controls with control_glass in one:
    // the real liquid glass, over a room's photo where they sit on one, else over the wallpaper
    const under = (el: HTMLElement) => this.glassUnder(el) ?? el.closest(".tile.full")?.querySelector(".pic") ?? wallpaperElement();
    this.partsGl = new LiquidController(this, PART_GL, undefined, undefined, under);
    new LiquidController(this, ".control:not(.active)", undefined, undefined, under, () => /^(dark-)?liquid-gl$/.test(this.getAttribute("control-glass") ?? ""));
    if (!(this.constructor as typeof GlassElement).wrapTile) return;
    const own = this.render;
    this.render = () => {
      const body = own.call(this);
      return body === nothing || !this.tile ? body : html`<div class="${this.tile} tile-wrap">${body}</div>`;
    };
    new LiquidController(this, ".tile-wrap");
  }

  /** The WebGL glass of the card's parts (re-rendered by a card whose picture moves, a video). */
  protected partsGl: LiquidController;

  /** What a part in a WebGL material lies over, when the card knows better (a camera's video). */
  protected glassUnder(_el: HTMLElement): Element | undefined {
    return undefined;
  }

  /** The texts and icons its Appearance offers (core/parts): `fonts` / `icons` style them. */
  static parts?: PartDef[];
  private _partsSheet?: CSSStyleSheet;
  private _partsCss = "";
  private _autoOn = false;
  private applyParts() {
    const parts = (this.constructor as typeof GlassElement).parts;
    const root = this.shadowRoot;
    if (!parts?.length || !root) return;
    const sc = this.styleConfig() as Record<string, any> | undefined;
    const css = partsCss(parts, sc?.fonts, sc?.icons);
    // auto colours: by each element's own backdrop, once it is drawn (its glass may come a frame later)
    const autos = autoParts(parts, sc?.fonts, sc?.icons);
    if (autos.length || this._autoOn) {
      this._autoOn = autos.length > 0;
      const run = () => this.shadowRoot && applyAutoContrast(this.shadowRoot, autos);
      requestAnimationFrame(run);
      setTimeout(run, 400);
    }
    if (css === this._partsCss) return;
    this._partsCss = css;
    if (!this._partsSheet) {
      this._partsSheet = new CSSStyleSheet();
      root.adoptedStyleSheets = [...root.adoptedStyleSheets, this._partsSheet];
    }
    this._partsSheet.replaceSync(css);
  }

  set hass(hass: HomeAssistant) {
    const first = !this._hass;
    syncLang(hass);
    this._hass = hass;
    if (this._sbCard) this._sbCard.hass = hass;
    this.forwardHass(hass);
    if (first || this._hassChanged(hass)) {
      this.requestUpdate();
      this.hassChanged(hass);
    }
  }

  get hass(): HomeAssistant | undefined {
    return this._hass;
  }

  setConfig(config: C) {
    if (!config) throw new Error("Invalid configuration");
    this._rawConfig = config;
    this._configNight = this.nightNow();
    this._config = this.validateConfig(nightConfig(config, this._configNight));
    this._watched = [...new Set([...this.watchedEntities(this._config)].filter(Boolean))];
    this._seen.clear();
    if (this._hass) for (const id of this._watched) this._seen.set(id, this._hass.states[id]);
    this.requestUpdate();
  }

  /** Whether the card is dark now – the dashboard's day / night. */
  protected nightNow(): boolean {
    return isDark(this._hass, this);
  }

  /** Normalise / validate config. Throw an Error with a readable message on bad input. */
  protected validateConfig(config: C): C {
    return config;
  }

  /** Entities whose changes trigger a re-render. */
  protected abstract watchedEntities(config: C): Iterable<string>;

  /** Hook for cards that need to react to hass beyond rendering (subscriptions…). */
  protected hassChanged(_hass: HomeAssistant): void {}

  /** Called on every hass update, before change detection. Containers pass hass to children here. */
  protected forwardHass(_hass: HomeAssistant): void {}

  private _hassChanged(hass: HomeAssistant): boolean {
    let changed = false;
    for (const id of this._watched) {
      const st = hass.states[id];
      if (this._seen.get(id) !== st) {
        this._seen.set(id, st);
        changed = true;
      }
    }
    const lang = language(hass);
    if (lang !== this._lang) {
      this._lang = lang;
      changed = true;
    }
    const dark = isDark(hass, this);
    if (dark !== this._dark) {
      this._dark = dark;
      changed = true;
    }
    return changed;
  }

  private cardBackground(): CardBackground | undefined {
    const bg = (this._config as BaseCardConfig | undefined)?.card_background;
    return (this.constructor as typeof GlassElement).backgroundCapable && hasBackground(bg) ? bg : undefined;
  }

  /** Whether what lies on the card stands on something dark: its own background's say, else the day / night. */
  protected get groundDark(): boolean {
    const ink = this.getAttribute("card-ink");
    return ink ? ink === "light" : this.hasAttribute("dark");
  }

  private _inked = false;
  /** The background on the drawn card, and its texts light or dark – whichever reads on it. */
  private applyBackground() {
    const bg = this.cardBackground();
    if (!bg && !this._inked) return;
    this._inked = !!bg;
    const surface = this.shadowRoot?.querySelector<HTMLElement>(this.backgroundOn) ?? null;
    if (placeBackground(surface, bg)) {
      // what the glass on the card bends is painted anew (core/under-canvas)
      const own = this as unknown as { _painted?: string };
      if (typeof own._painted === "string") own._painted = "";
    }
    const mean = bg && surface ? backgroundMean(surface) : undefined;
    // a thin colour leaves the text to the glass; so does a state's own colour (a tile that is on)
    const own = !mean || mean[3] < 0.5 || (!!this.backgroundInked && surface!.matches(this.backgroundInked)) || !!(this.styleConfig()?.styles as Record<string, string> | undefined)?.text;
    if (own) return this.removeAttribute("card-ink");
    const under = this.hasAttribute("dark") ? 34 : 236;
    const rgb = [0, 1, 2].map((i) => mean[i] * mean[3] + under * (1 - mean[3])) as RGB;
    this.setAttribute("card-ink", contrastText(rgb) === "#fff" ? "light" : "dark");
  }

  /** For a card without a tile of its own (a map, a list…): its own glass (`glass` set) gives
   *  its root a tile – the class to add there (core/styles surface). */
  protected get tile(): string {
    const g = this._config?.glass;
    const bg = this.backgroundOn === ".surface" && this.cardBackground();
    return (g && g !== "none") || bg ? "surface own-glass" : "";
  }

  /** The first drawing waits a moment for the language's texts (i18n langReady). */
  protected override scheduleUpdate(): void | Promise<unknown> {
    const wait = langReady();
    return wait ? wait.then(() => super.scheduleUpdate()) : super.scheduleUpdate();
  }

  /** The HA user switched the language: draw the texts anew (states alone would not). */
  private _onLang = () => this.requestUpdate();

  override connectedCallback() {
    super.connectedCallback();
    sidebarCards.add(this);
    // the page opened with its #id: its sidebar opens once the card is there
    const h = typeof location !== "undefined" ? decodeURIComponent(location.hash.slice(1)) : "";
    if (h)
      setTimeout(() => {
        const id = sidebarId(this._config as Record<string, unknown>);
        if ((id === h || this.sidebarAliases().includes(h)) && !document.querySelector("glass-sheet") && !anySheetOpen() && this.getClientRects().length) this.showSidebar(true);
      }, 300);
    for (const t of ["pointerdown", "pointermove", "pointerup", "pointercancel", "click", "contextmenu"]) this.addEventListener(t, this._sbGesture, { capture: true });
    // outside a glass dashboard / panel (HA's own dashboards, the card editor): the card
    // sets the dashboard's day / night look itself (core/styles dayVars, nightVars)
    this.toggleAttribute("standalone", !this._insideGlass());
    window.addEventListener("glass-lang", this._onLang);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    sidebarCards.delete(this);
    window.removeEventListener("glass-lang", this._onLang);
    for (const t of ["pointerdown", "pointermove", "pointerup", "pointercancel", "click", "contextmenu"]) this.removeEventListener(t, this._sbGesture, { capture: true });
    // gone for good (not just moved – a dashboard laying its cards out anew, a sidebar's push): its sidebar closes
    setTimeout(() => !this.isConnected && this._sbSheet?.close(), 1000);
  }

  /* ── its own sidebar, opened by a gesture over it ─────────────────────── */

  /** the gesture that opens its sidebar (`sidebar_opens`), if it takes it */
  protected sidebarGesture(): SidebarGesture | undefined {
    const cls = this.constructor as typeof GlassElement;
    const k = (this._config as { sidebar_opens?: SidebarGesture } | undefined)?.sidebar_opens;
    return cls.sidebarCapable && k && cls.sidebarGestures.includes(k) ? k : undefined;
  }

  /** The pointer is where the gesture counts: in its zone (if it has one), not on a part it skips. */
  private _sbWhere(e: Event): boolean {
    const cls = this.constructor as typeof GlassElement;
    const named = (this._config as { sidebar_zone?: string } | undefined)?.sidebar_zone;
    const zone = (named && cls.sidebarZones?.[named]) || cls.sidebarZone;
    const skip = ["input", "textarea", "select", "ha-textfield", cls.sidebarSkip].filter(Boolean).join(",");
    let inZone = !zone;
    for (const n of e.composedPath()) {
      if (n === this) break;
      if (!(n instanceof Element)) continue;
      if (n.matches(skip)) return false;
      if (zone && n.matches(zone)) inZone = true;
    }
    return inZone;
  }

  /** the pop-up it leads to (`popup_link`) and the gesture for it, if it can and has one */
  protected popupLink(): { path: string; on: SidebarGesture } | undefined {
    const c = this._config as { popup_link?: string; popup_opens?: SidebarGesture } | undefined;
    const link = String(c?.popup_link ?? "").trim();
    if (!link || link === "#" || !(this.constructor as typeof GlassElement).popupCapable) return undefined;
    const on = c?.popup_opens;
    return { path: /^[#/]/.test(link) ? link : `#${link}`, on: on === "double_tap" || on === "hold" ? on : "tap" };
  }

  /** Anywhere on the card but its own controls (a button, a switch, a slider): a control as big as the card is the card. */
  private _popWhere(e: Event): boolean {
    const skip = ["button", "a", "input", "textarea", "select", "ha-textfield", "ha-switch", '[role="button"]', '[role="switch"]', '[role="slider"]', (this.constructor as typeof GlassElement).sidebarSkip].filter(Boolean).join(",");
    const card = this.offsetWidth * this.offsetHeight;
    for (const n of e.composedPath()) {
      if (n === this) break;
      if (n instanceof HTMLElement && n.matches(skip) && n.offsetWidth * n.offsetHeight < card * 0.6) return false;
    }
    return true;
  }

  /** What each gesture does where it began: its sidebar, its pop-up (the sidebar first when both want the same one). */
  private _sbActs(e: Event): Partial<Record<SidebarGesture, () => void>> {
    const acts: Partial<Record<SidebarGesture, () => void>> = {};
    const link = this.popupLink();
    if (link && this._popWhere(e))
      acts[link.on] = () => runAction(this, this._hass, { tap_action: { action: "navigate", navigation_path: link.path } }, "tap");
    const kind = this.sidebarGesture();
    if (kind && this._sbWhere(e)) acts[kind] = () => this.openSidebar();
    return acts;
  }

  private _sbPress?: { x: number; y: number; t: number; target: EventTarget | null; acts: Partial<Record<SidebarGesture, () => void>>; timer?: number; fired?: boolean };
  private _sbTap?: { t: number; x: number; y: number; timer?: number };
  private _sbSwallow = false;

  /** What the card itself started on the press (its own hold, say) is called off: the sidebar has it. */
  private _sbCancelInner(target: EventTarget | null) {
    this.sidebarWillOpen();
    target?.dispatchEvent(new PointerEvent("pointercancel", { bubbles: true, composed: true }));
  }

  private _sbGesture = (e: Event) => {
    if (!this.sidebarGesture() && !this.popupLink()) return;
    const pe = e as PointerEvent;
    const stop = () => {
      e.stopImmediatePropagation();
      e.stopPropagation();
      e.preventDefault();
    };
    const far = (p: { x: number; y: number }) => Math.abs(pe.clientX - p.x) > 10 || Math.abs(pe.clientY - p.y) > 10;
    switch (e.type) {
      case "pointerdown": {
        this._sbSwallow = false;
        const acts = pe.button === 0 ? this._sbActs(e) : {};
        if (!acts.tap && !acts.double_tap && !acts.hold) {
          this._sbPress = undefined;
          return;
        }
        const p: NonNullable<typeof this._sbPress> = { x: pe.clientX, y: pe.clientY, t: performance.now(), target: e.composedPath()[0] ?? null, acts };
        this._sbPress = p;
        if (acts.hold)
          p.timer = window.setTimeout(() => {
            p.fired = true;
            this._sbCancelInner(p.target);
            acts.hold!();
          }, 450);
        return;
      }
      case "pointermove": {
        const p = this._sbPress;
        if (p && !p.fired && far(p)) {
          clearTimeout(p.timer);
          this._sbPress = undefined;
        }
        return;
      }
      case "pointercancel":
        if (this._sbPress && !this._sbPress.fired) clearTimeout(this._sbPress.timer);
        return;
      case "pointerup": {
        const p = this._sbPress;
        this._sbPress = undefined;
        if (!p) return;
        clearTimeout(p.timer);
        if (p.fired) {
          stop();
          this._sbSwallow = true;
          return;
        }
        if (far(p)) return;
        const now = performance.now();
        const { tap, double_tap } = p.acts;
        const take = () => {
          stop();
          this._sbSwallow = true;
          this._sbCancelInner(p.target);
        };
        if (double_tap) {
          const last = this._sbTap;
          if (last && now - last.t < 320 && Math.abs(pe.clientX - last.x) < 24 && Math.abs(pe.clientY - last.y) < 24) {
            clearTimeout(last.timer);
            this._sbTap = undefined;
            take();
            double_tap();
            return;
          }
          this._sbTap = { t: now, x: pe.clientX, y: pe.clientY };
        }
        if (tap && now - p.t < 450) {
          take();
          // a double tap does something else: the tap waits to see whether it is one
          if (double_tap) this._sbTap!.timer = window.setTimeout(tap, 320);
          else tap();
        }
        return;
      }
      case "click":
        if (this._sbSwallow) {
          this._sbSwallow = false;
          stop();
        }
        return;
      case "contextmenu":
        if (this._sbActs(e).hold) e.preventDefault();
        return;
    }
  };

  /** the card shown in its open sidebar (kept in step with the states) */
  private _sbCard?: HTMLElement & { hass?: HomeAssistant };

  /** The sidebar takes the gesture: what the card began on the press (a slider dragged, say) is dropped. */
  protected sidebarWillOpen(): void {}

  /** The card has a sidebar of its own with this config (its details, a light's settings, its alarms) – Glass Studio shows it. */
  static hasOwnSidebar(_c: Record<string, unknown>): boolean {
    return false;
  }

  /** What its own sidebar shows by itself (made anew each time); the rows / cards of `sidebar` come under it. */
  ownSidebar(_arg?: unknown): { title?: string; el: HTMLElement & { hass?: HomeAssistant }; sheet?: { opacity?: number; blur?: number } } | undefined {
    return undefined;
  }

  private _sbSheet?: SheetHandle;

  /** Closes its sidebar, if open (a speaker picked in it, say). */
  closeSidebar(): void {
    this._sbSheet?.close();
  }

  /** Other ids that open its sidebar too (a pop-up's pages: their #hash). */
  sidebarAliases(): string[] {
    return [];
  }

  /** Opens its sidebar from outside (open-sidebar, the URL's #id): an appliance's and a tile's open their panel. */
  showSidebar(_byId = false): void {
    this.openSidebar();
  }

  /** Opened by the URL's #id: closing it takes the #id away (it opens again with the same link). */
  protected sidebarClosed(): void {
    const id = sidebarId(this._config as Record<string, unknown>);
    if (id && decodeURIComponent(location.hash.slice(1)) === id) {
      history.replaceState(history.state, "", location.pathname + location.search);
      // what follows the address (a dock lighting the open pop-up's button) hears it, as from HA's navigate
      window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: true } }));
    }
  }

  /** Opens its sidebar: what it shows by itself (`own`), then its rows and cards (`sidebar`). An appliance, a tile: their own (they override it). */
  openSidebar(own = this.ownSidebar()): void {
    const c = this._config as BaseCardConfig & { sidebar?: CardSidebar; sidebar_title?: string; name?: string; title?: string };
    // its own part hidden (`sidebar: { own: false }`): only the rows and cards added
    if (c?.sidebar?.own === false) own = undefined;
    const panel = sidebarPanel(c?.sidebar) ?? (own ? ({ type: "custom:glass-device-panel", ...sidebarLayout(c?.sidebar) } as BaseCardConfig) : undefined);
    if (!panel) return;
    this._sbSheet?.close();
    const el = document.createElement("glass-device-panel") as HTMLElement & { hass?: HomeAssistant; setConfig(c: BaseCardConfig): void };
    el.setAttribute("glass-inherited", "");
    el.setAttribute("glass", "none");
    el.style.setProperty("--g-text", "inherit");
    el.style.setProperty("--g-text-2", "inherit");
    el.setConfig(panel);
    (el as unknown as { topEl?: HTMLElement }).topEl = own?.el;
    el.hass = this._hass;
    this._sbCard = el;
    const name = c.sidebar_title ?? c.sidebar?.title ?? own?.title ?? c.name ?? c.title ?? (c.entity ? this._hass?.states[c.entity]?.attributes.friendly_name : undefined) ?? "";
    this._sbSheet = openSheet({
      title: String(name),
      icon: c.sidebar?.icon,
      side: true,
      // (what it asks of its panel's glass)
      ...own?.sheet,
      ...sidebarWindow(c?.sidebar),
      host: this,
      dark: this.nightNow(),
      render: () => html`${el}`,
      onClose: () => ((this._sbCard = undefined), (this._sbSheet = undefined), this.sidebarClosed()),
    });
  }

  private _insideGlass(): boolean {
    let n: Node = this;
    for (;;) {
      const root = n.getRootNode();
      const host = root instanceof ShadowRoot ? root.host : undefined;
      if (!host) return false;
      if (host.tagName.startsWith("GLASS-")) return true;
      n = host;
    }
  }

  protected override willUpdate(changed: PropertyValues) {
    super.willUpdate(changed);
    // Containers set `glass` explicitly; standalone cards resolve their own.
    this.toggleAttribute("dark", isDark(this._hass, this));
    this.toggleAttribute("popup-link", this.popupLink()?.on === "tap");
    // day turned to night (or back): the config again, with or without its `dark:`
    const raw = this._rawConfig;
    if (raw?.dark && this.nightNow() !== this._configNight) queueMicrotask(() => this._rawConfig === raw && this.setConfig(raw));
    if (!this.hasAttribute("glass-inherited")) this.setAttribute("glass", resolveGlass(this._config?.glass));
    // Third level: buttons, chips, people inside this card. Own setting, else the
    // dashboard's control_glass, else whatever this card is.
    if (!this.hasAttribute("control-glass-inherited")) {
      const own = (this._config?.control_glass ?? settings.control_glass) as GlassMode | undefined;
      this.setAttribute("control-glass", own ? resolveGlass(own) : (this.getAttribute("glass") ?? resolveGlass(undefined)));
    }
  }

  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    this.applyStyleOverrides();
    this.applyBackground();
    // animations: false – the card holds still (CSS here, code through canMove())
    const still = this._config?.animations === false;
    if (still || this.hasAttribute("still")) {
      this.toggleAttribute("still", still);
      if (this.shadowRoot) stillTree(this.shadowRoot, still);
    }
    this.applyParts();
    // room bars inherit bar_glass / bar_tint from a panel or the dashboard: a change there
    // re-renders the cards below (they aren't rebuilt when only the container changed)
    const cfg = this.styleConfig() as Record<string, any> | undefined;
    const bar = JSON.stringify([cfg?.bar_glass, cfg?.bar_tint]);
    if (this._barKey !== undefined && bar !== this._barKey && this.shadowRoot) requestAll(this.shadowRoot);
    this._barKey = bar;
  }
  private _barKey?: string;

  /** Config whose `styles:` / `fonts:` apply (containers return their per-mode config). */
  protected styleConfig(): C | undefined {
    return this._config;
  }

  /** `styles:` in config → CSS custom properties on the host. Theming without card_mod. */
  private _appliedStyles: string[] = [];
  private applyStyleOverrides() {
    const styles = this.styleConfig()?.styles as Record<string, string> | undefined;
    for (const k of this._appliedStyles) this.style.removeProperty(k);
    this._appliedStyles = [];
    // `fonts:` → --gt-<part>-* (see core/typography.ts)
    const sc = this.styleConfig() as Record<string, any> | undefined;
    for (const decl of `${fontVars(sc?.fonts as Record<string, FontSpec> | undefined)}${iconVars(sc?.icons as Record<string, IconSpec> | undefined)}`.split(";")) {
      const i = decl.indexOf(":");
      if (i < 0) continue;
      const prop = decl.slice(0, i);
      this.style.setProperty(prop, decl.slice(i + 1));
      this._appliedStyles.push(prop);
    }
    // glass_tint / tile_tint / control_tint → --glass-<level>-tint (r, g, b) + -a (alpha)
    const cfg = this.styleConfig() as Record<string, any> | undefined;
    const nested = this.hasAttribute("nested");
    const tints: [string, string][] = [
      ["glass_tint", nested ? "tile" : "panel"],
      // a nested card's own liquid glass (a room's bar over its photo) reads the panel tint
      ...(nested && cfg?.glass_tint ? ([["glass_tint", "panel"]] as [string, string][]) : []),
      ["tile_tint", "tile"],
      ["control_tint", "control"],
      // a room's bar over its photo (image-full / compact)
      ["bar_tint", "bar"],
      // the card's own colour, not inherited by what is inside it (a panel in the bars' material)
      ["glass_tint", "own"],
    ];
    for (const [key, level] of tints) {
      const t = tintVars(cfg?.[key]);
      if (!t) continue;
      for (const [suffix, v] of [["", t.rgb], ["-a", t.a]] as const) {
        const prop = `--glass-${level}-tint${suffix}`;
        this.style.setProperty(prop, v);
        this._appliedStyles.push(prop);
      }
    }
    if (!styles || typeof styles !== "object") return;
    for (const [k, v] of Object.entries(styles)) {
      const prop = k.startsWith("--") ? k : `--glass-${k.replace(/_/g, "-")}`;
      this.style.setProperty(prop, String(v));
      this._appliedStyles.push(prop);
    }
  }

  stateOf(entity?: string): HassEntity | undefined {
    return entity ? this._hass?.states[entity] : undefined;
  }

  getCardSize(): number {
    return 3;
  }
}

/** requestUpdate() on every Lit element below, through shadow roots. */
function requestAll(root: ParentNode) {
  for (const el of root.querySelectorAll("*")) {
    (el as Partial<LitElement>).requestUpdate?.();
    if (el.shadowRoot) requestAll(el.shadowRoot);
  }
}
