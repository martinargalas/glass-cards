import { css, html, nothing } from "lit";
import { GlassElement } from "../core/glass-element";
import type { BaseCardConfig, GlassMode, HomeAssistant } from "../core/types";
import { registerCard } from "../core/registry";
import { cardEditor } from "../editor/lazy";
import { buildChildren, cardSource, configForMode, forward, type ChildEl, type Mode } from "../core/container";
import { resolveGlass, settings } from "../core/settings";
import { openSheet, type SheetHandle } from "../core/sheet";
import { setColumnStyle, type Tint } from "../core/card-sidebar";
import { dockHome, dockKept, dockStays, isDockPage, lendDock, returnDock } from "../core/dock-lend";
import type { PagePlace } from "../core/page-popups";
import { popupMenu, type MenuKind } from "../core/popup-menu";
export { popupMenu };
import { kindName, periodGroup, readPeriod, writePeriod, type PeriodKind, type PeriodSource } from "../core/period";
import { getOptions, getSelected, onOptions, onSelected, setSelected } from "../core/select";
import { language } from "../core/settings";
import { enter, inStudio, motionOn, movers, reducedMotion } from "../core/motion";
import { setPageHashes } from "../core/popup-hashes";
import { findNotesCard, setBadgeSource } from "../core/notes";
import { runAction } from "../core/actions";
import { evalCondition } from "../core/conditions";
import type { MenuButton } from "../core/popup-menu";

/**
 * A pop-up of its own – no Bubble Card needed. It waits, unseen, wherever it is (the dashboard's
 * pop-ups, another dashboard they come from) and opens over the page when the address gets its
 * `#hash`: a link, a dock's button, `navigate` to "#lights". Closing it takes the hash away.
 * The window is the one a card's sidebar opens in (core/sheet), coming up from the bottom edge.
 *
 *   type: custom:glass-popup
 *   hash: "#lights"
 *   name: Lights
 *   icon: mdi:lightbulb-group
 *   width: 1280px        # in the middle of a tablet or computer (default 540px); a phone's whole width
 *   top: 40px            # its distance from the screen's top (default 0)
 *   fit: dashboard       # over the glass dashboard's own box instead (beside its docks, within its edges)
 *   fit: page            # …or a page of the dashboard, not a window: beside the pages of the dock (its group) with a button for it
 *   header: false        # no title bar – e.g. with a glass-popup-header card as the first card
 *   header_height: 60    # the title bar's height, px (a glass-popup-header in it the same)
 *   close_size: 52       # its ×, px (default 44; a glass-popup-header's: as tall as its bar)
 *   header_sticky: false # the title bar (or that header card) scrolls away with the cards (default: it stays)
 *   glass: frosted       # its own glass (default: the window's dark / light glass)
 *   background_opacity: 0  # the window's own glass: its colour 0–100 (80 by day, 74 by night) –
 *   background_blur: 50    #   0 and a blur: only the page behind it, blurred (as Bubble's bg_opacity / bg_blur)
 *   scrim: none          # behind it: dim (default) | blur | frosted | none
 *   auto_close: 60       # closes after this many seconds untouched
 *   bottom_menu: periods # while open, the dashboard's dock at the bottom shows (instead of its rooms):
 *   periods: [day, week, month, year]   #   periods: these, for the cards of one glass-period-bar group
 *   period_group: energy
 *   bottom_menu: buttons # … or buttons of its own, each lit while its `active` holds (its cameras)
 *   menu_buttons:
 *     - { name: Entrance, tap_action: { … }, active: { entity: input_boolean.camera_1, state: "on" } }
 *   bottom_menu: popups  # … or other pop-ups (a theme: climate – rooms, schedule, air), this one lit
 *   menu_popups:
 *     - { name: Rooms, hash: "#heating" }
 *     - { name: Air, hash: "#air" }
 *                        # … or pages (its own, below; the default when it has some), or off
 *   cards: [ … ]
 *   pages:               # or its own pages in one window: `cards` on top of each, the dock switches them in place
 *     - { name: Rooms, cards: [ … ] }               #   (the first: its own hash)
 *     - { name: Air, hash: "#air", cards: [ … ] }   #   a page's hash opens the pop-up on that page
 *     - { name: Schedule, auto_close: 0, cards: [ … ] }   #   a page's own auto_close (0: stays open)
 *
 * Bubble Card's pop-ups keep working as they did: this is the one Dashboard Studio makes.
 */
interface PopupConfig extends BaseCardConfig {
  hash: string;
  name?: string;
  icon?: string;
  cards?: BaseCardConfig[];
  width?: number | string;
  top?: number | string;
  radius?: number;
  /** its cards' corners: concentric (its corners less the room around them) or px; empty: the cards' own */
  card_radius?: "concentric" | number | string;
  header?: boolean;
  close_button?: boolean;
  header_sticky?: boolean;
  /** its title bar's height, px – and its glass-popup-header card's */
  header_height?: number | string;
  /** its close button's size, px – and its glass-popup-header card's */
  close_size?: number | string;
  glass?: GlassMode;
  glass_tint?: Tint;
  /** its own glass (no `glass`): how much of its colour shows, 0–100, and its blur, px */
  background_opacity?: number;
  background_blur?: number;
  scrim?: "dim" | "blur" | "frosted" | "none";
  close_outside?: boolean;
  auto_close?: number;
  /** dashboard: over a glass dashboard's own box on a tablet or a computer (beside its docks, within its
   *  edges) instead of `width` and `top`; screen: the whole screen, over its docks too; a phone's is the whole screen either way;
   *  page: a page of the dashboard, drawn in it (core/page-popups) – on every device */
  fit?: "width" | "dashboard" | "screen" | "page";
  /** on a phone: its cards take the whole window below its header, edge to edge and down under the bottom dock – for one
   *  card with `height: 100%` (a calendar, a map) */
  phone_fill?: boolean;
  /** how it comes on a tablet or a computer: slide – up from the bottom edge (default); fade – in its place, sooner there */
  opening?: "slide" | "fade";
  /* its column, as a sidebar's (core/card-sidebar columnStyle) */
  /** between its cards, px (14) */
  gap?: number;
  padding?: string;
  align?: "stretch" | "start" | "center" | "end";
  justify?: "start" | "center" | "end" | "space-between" | "space-evenly";
  /* its levels of glass, as a sidebar's: its cards (and groups), its buttons and chips */
  tile_glass?: GlassMode;
  tile_tint?: Tint;
  control_glass?: GlassMode;
  control_tint?: Tint;
  /** while open, the floating dock at the bottom shows instead of its rooms: its `pages`, the `periods` of a
   *  period group, other pop-ups (`menu_popups`) or nothing of its own (off). Empty: its pages when it has some. */
  bottom_menu?: MenuKind;
  /** bottom_menu: periods – the kinds (day, week, month, year) and the glass-period-bar group they pick for */
  periods?: PeriodKind[];
  period_group?: string;
  /** bottom_menu: popups – the pop-ups the dock switches between (this one lit), e.g. a theme's: climate, air */
  menu_popups?: { name: string; hash: string }[];
  /** bottom_menu: buttons – its own choices in the dock (the cameras to show): each a tap action, lit while `active` holds */
  menu_buttons?: MenuButton[];
  /** bottom_menu: select – the select group whose choices the dock shows, as its cards offer them (the rooms of panels with room_group: devices_room) */
  menu_group?: string;
  /** the older form of the bottom menu: `{ group, periods }` or `{ pages: [{ name, hash }] }` – still read */
  dock?: PeriodSource & { periods?: PeriodKind[]; pages?: { name: string; hash: string }[] };
  /** its pages in one window: `cards` on top of each, the page's own below – the dock at the bottom switches them (no `dock` needed) */
  pages?: PopupPage[];
}

interface PopupPage {
  name: string;
  /** this page's own auto_close (0: it stays open – a page to work in, as a schedule) */
  auto_close?: number;
  /** opens the pop-up on this page (the first: the pop-up's own hash) */
  hash?: string;
  cards?: BaseCardConfig[];
}

const hashOf = (h: string | undefined) => (h ? `#${String(h).replace(/^#/, "")}` : undefined);

/**
 * A glass pop-up's content: its cards in one column (its gap, padding, align, justify), on its levels
 * of glass (tile_glass / control_glass and their colours, as a sidebar's). `fill`: as tall as the
 * pop-up, a card with `height: 100%` taking what the others leave (not on a phone: there its cards run
 * as long as they are and the pop-up scrolls). Glass Studio draws its preview with it.
 */
export function popupBody(c: PopupConfig, hass: HomeAssistant | undefined, o: { mode?: Mode; fill?: boolean; reuse?: ChildEl[]; liftHead?: boolean }) {
  // liftHead (header_sticky): its header card – on top, or the first in a panel on top – taken out, to stand
  // above the scrolling cards (the window's `head`): they scroll away under it, never over its ×
  let cards = c.cards ?? [];
  let head: ChildEl[] = [];
  if (o.liftHead && c.header_sticky !== false) {
    const first = cards[0] as { type?: string; cards?: BaseCardConfig[] } | undefined;
    const isHead = (x: unknown) => (x as { type?: string } | undefined)?.type === "custom:glass-popup-header";
    let hc: BaseCardConfig | undefined;
    if (isHead(first)) {
      hc = cards[0];
      cards = cards.slice(1);
    } else if (first?.type === "custom:glass-panel" && isHead(first.cards?.[0])) {
      hc = first.cards![0];
      cards = [{ ...(first as BaseCardConfig), cards: first.cards!.slice(1) } as BaseCardConfig, ...cards.slice(1)];
    }
    if (hc) {
      head = buildChildren([hc], hass, { nested: false, mode: o.mode });
      if (hass) forward(head, hass);
      // (none on this device: visible_on)
      if (head[0]) head[0].style.marginBottom = "0";
    }
  }
  const els = buildChildren(cards, hass, {
    nested: !!c.tile_glass,
    glass: c.tile_glass ? resolveGlass(c.tile_glass) : undefined,
    controlGlass: c.control_glass ? resolveGlass(c.control_glass) : undefined,
    mode: o.mode,
    reuse: o.reuse,
  });
  if (hass) forward(els, hass);
  const box = document.createElement("div");
  box.style.cssText = "display:flex;flex-direction:column;gap:14px";
  setColumnStyle(box, c as unknown as Record<string, unknown>);
  // its gap unset: 14 px, the one a glass dashboard has between its header and its cards
  if (!box.style.gap) box.style.gap = "14px";
  box.append(...els);
  // a glass-popup-header on top: the gap is all the room under it (its own 4 px are for Bubble Card's pop-up)
  if (els[0]?.localName === "glass-popup-header") {
    els[0].style.marginBottom = "0";
  }
  // header_sticky (default): its header card – on top or in a panel – stays at the window's top, its × always
  // at hand, while the cards scroll under it
  if (c.header_sticky !== false) box.style.setProperty("--glass-popup-header-pos", "sticky");
  if (o.fill) {
    box.style.height = "100%";
    box.style.boxSizing = "border-box";
    for (const el of els) {
      const h = (cardSource.get(el) as { height?: unknown } | undefined)?.height;
      if (String(h ?? "").trim() === "100%") el.style.cssText += ";flex:1 1 0;min-height:0";
      // the others are never lower than what is in them: longer than the pop-up, they scroll in it (a panel's last rows were cut)
      else el.style.minHeight = "max-content";
    }
  }
  return { box, els, head };
}

const len = (v: number | string | undefined) => (v === undefined || v === "" ? undefined : typeof v === "number" || /^-?\d+(\.\d+)?$/.test(String(v)) ? `${v}px` : String(v));

/** The pop-ups on the page: gone to another's hash, one stays until that one opens in its place. */
const livePopups = new Set<GlassPopup>();

class GlassPopup extends GlassElement<PopupConfig> {
  static override popupCapable = false;
  static override backgroundCapable = false;
  private _sheet?: SheetHandle;
  private _els: ChildEl[] = [];
  /** pages: the one shown, and the column it is drawn in (swapped in place) */
  private _page = 0;
  private _box?: HTMLElement;
  /** header_sticky: the window's still header, its header card in it */
  private _headBox?: HTMLElement;

  /** pages: each page's hash (the first: the pop-up's own) */
  private _pageHashes(): string[] {
    const c = this._config;
    return (c?.pages ?? []).map((p, i) => hashOf(p.hash) ?? (i === 0 ? c!.hash : `${c!.hash}-${i + 1}`));
  }

  /** The URL's #id of one of its pages opens it too (core/glass-element openSidebarById). */
  override sidebarAliases(): string[] {
    return this._pageHashes().map((h) => h.slice(1));
  }

  static getConfigElement() {
    return cardEditor("popupSpec");
  }

  static getStubConfig() {
    return { hash: "#popup", name: "Pop-up", icon: "mdi:window-maximize", cards: [] };
  }

  protected override validateConfig(c: PopupConfig) {
    if (!c.hash || !String(c.hash).replace(/^#/, "")) throw new Error("`hash` is required, e.g. \"#lights\"");
    const own = `#${String(c.hash).replace(/^#/, "")}`;
    // a dock's button for it stays lit on its pages' own addresses (core/popup-hashes)
    setPageHashes(own, (c.pages ?? []).map((p, i) => hashOf(p.hash) ?? (i === 0 ? own : `${own}-${i + 1}`)));
    // a notifications card in it: a dock's button for it shows its badge (core/notes)
    setBadgeSource(own, findNotesCard([c.cards, c.card, c.pages]));
    return { ...c, hash: own };
  }

  protected watchedEntities() {
    return [];
  }

  /** the dock's buttons (bottom_menu: buttons) told when what is lit may have changed */
  private _menuCb?: () => void;

  protected override forwardHass(hass: HomeAssistant) {
    if (this._sheet?.open) forward(this._els, hass);
    this._menuCb?.();
  }

  override connectedCallback() {
    super.connectedCallback();
    livePopups.add(this);
    window.addEventListener("glass-dock-tap", this._onDockTap);
    window.addEventListener("location-changed", this._onNav);
    window.addEventListener("popstate", this._onNav);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    livePopups.delete(this);
    window.removeEventListener("glass-dock-tap", this._onDockTap);
    window.removeEventListener("location-changed", this._onNav);
    window.removeEventListener("popstate", this._onNav);
    returnDock(this);
  }

  /** As tall as its window, a card with `height: 100%` taking what the others leave. */
  private _fills(c: PopupConfig, within: boolean): boolean {
    return within && (settings.mode === "mobile" ? !!c.phone_fill : c.fit === "dashboard" || c.fit === "page" || c.fit === "screen");
  }

  /** A dashboard with a main menu (a dock with keep: true) has a button for it: a page there, not a window over it. */
  isPage(): boolean {
    return isDockPage(this._config?.hash);
  }

  /** A floating dock's button (home, another page, a room) closes it – its own button too (tapped again), not another
   *  pop-up's: that one's #hash closes it as it comes (_onNav) – closed now, it would take its own hash
   *  away first, lighting the dock's home for a moment (its highlight setting out from there). */
  private _onDockTap = (e: Event) => {
    const link = (e as CustomEvent<{ link?: string }>).detail?.link;
    // its own button again (its hash, a page's): it closes – and the dock doesn't open it anew
    const own = !!link && !!this._config && [this._config.hash, ...this._pageHashes()].some((h) => !!h && (link === h || link.endsWith(h)));
    if (own && this._sheet?.open) {
      e.preventDefault();
      // beside a main menu: back to its first page (home); on a phone a page stays, as the tab bar's other pages do
      // (beside a phone's top dock that stays, too)
      const home = dockKept() || dockStays();
      if (home) dockHome();
      if (home || !this.isPage()) this._sheet.close();
      return;
    }
    if (link?.startsWith("#") || own) return;
    if (this._sheet?.open) this._sheet.close();
  };

  /** Gone somewhere else (another page, back): its hash isn't in the address any more. */
  private _onNav = () => {
    const h = decodeURIComponent(location.hash);
    if (!this._sheet?.open || h === this._config?.hash || this._pageHashes().includes(h)) return;
    // another pop-up's hash: this one stays until that one opens – it takes this one away at once
    // then (core/sheet), no sliding out first; closed here only if it doesn't come
    const other = !!h && [...livePopups].some((p) => p !== this && (p._config?.hash === h || p._pageHashes().includes(h)));
    if (!other) return this._sheet.close();
    const sheet = this._sheet;
    window.setTimeout(() => {
      const now = decodeURIComponent(location.hash);
      if (sheet.open && this._sheet === sheet && now !== this._config?.hash && !this._pageHashes().includes(now)) sheet.close();
    }, 800);
  };

  /** pages: closed on a page's hash – that hash goes away too. */
  protected override sidebarClosed(): void {
    const h = decodeURIComponent(location.hash);
    if (h !== this._config?.hash && this._pageHashes().includes(h)) {
      history.replaceState(history.state, "", location.pathname + location.search);
      window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: true } }));
      return;
    }
    super.sidebarClosed();
  }

  /** pages: its `cards` with the page's own under them. */
  private _pageConfig(): PopupConfig {
    const c = this._config!;
    const pg = c.pages?.[this._page];
    return pg ? { ...c, cards: [...(c.cards ?? []), ...(pg.cards ?? [])] } : c;
  }

  /** pages: another page drawn in the open window – its address (replaced, no new pop-up) and the dock follow. */
  private _toPage(i: number) {
    const c = this._config;
    if (!c?.pages?.[i] || !this._sheet?.open || !this._box) return;
    if (i === this._page) return;
    this._page = i;
    const { box, els, head } = popupBody(this._pageConfig(), this._hass, { mode: settings.mode, fill: this._fills(c, !!this._overlay()), liftHead: true });
    this._box.replaceChildren(...box.childNodes);
    // a page's own header (its tabs) in place of the last one's
    this._headBox?.replaceChildren(...head);
    this._els = [...head, ...els];
    if (c.opening === "fade") this._rise(els);
    else if (!reducedMotion()) this._box.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: "cubic-bezier(.2,.8,.2,1)" });
    const h = this._pageHashes()[i];
    if (decodeURIComponent(location.hash) !== h) {
      history.replaceState(history.state, "", location.pathname + location.search + h);
      window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: true } }));
    }
    this._sheet.update();
    this._pageCb?.();
  }
  private _pageCb?: () => void;

  /** Opened by its #hash (core/glass-element: the URL's #id finds it), or from outside. */
  override showSidebar() {
    this.openSidebar();
  }

  /** fit: page – its page of the dashboard picked instead of a window; its hash goes away, as with the dock's other pages. */
  private _toDashboardPage(): boolean {
    if (this._config?.fit !== "page") return false;
    const root = this._overlay()?.getRootNode();
    const dash = root instanceof ShadowRoot ? (root.host as HTMLElement & { pagePlace?(hash: string): PagePlace | undefined }) : undefined;
    const at = dash?.pagePlace?.(this._config.hash);
    if (!at) return false;
    setSelected(at.group, at.id);
    this.sidebarClosed();
    return true;
  }

  /** Its cards, made when it opens and dropped when it closes: an unopened pop-up costs nothing. */
  override openSidebar() {
    // its settings for this device (responsive.mobile: a lighter or clearer window, other corners…)
    const c = this._config ? ((configForMode(this._config, settings.mode) as typeof this._config | null) ?? this._config) : undefined;
    if (!c) return;
    if (this._toDashboardPage()) return;
    // pages: open already – a page's hash (its own address, as the dock switched it) turns to that page
    const at = this._pageHashes().indexOf(decodeURIComponent(location.hash));
    if (this._sheet?.open && c.pages?.length) {
      if (at >= 0) this._toPage(at);
      return;
    }
    this._sheet?.close();
    const within = this._overlay();
    // pages: the one its address names (the first otherwise)
    this._page = at > 0 ? at : 0;
    const { box, els, head } = popupBody(this._pageConfig(), this._hass, { mode: settings.mode, fill: this._fills(c, !!within), liftHead: true });
    this._els = [...head, ...els];
    this._box = box;
    // its header card above the scrolling cards (header_sticky)
    const headBox = document.createElement("div");
    headBox.style.cssText = "display:flex;flex-direction:column";
    headBox.append(...head);
    // whose cards these are (the window is drawn elsewhere: the dashboard's overlay) – a header in them knows its pop-up
    (headBox as HTMLElement & { glassPopup?: object }).glassPopup = this;
    (box as HTMLElement & { glassPopup?: object }).glassPopup = this;
    this._headBox = head.length ? headBox : undefined;
    this._sheet = openSheet({
      popup: true,
      title: c.name ?? "",
      icon: c.icon,
      header: c.header,
      closeButton: this.isPage() ? false : c.close_button,
      headerSticky: c.header_sticky,
      headerHeight: len(c.header_height),
      closeSize: len(c.close_size),
      width: len(c.width),
      top: len(c.top),
      radius: len(c.radius),
      // the cards' corners may differ by device (responsive.mobile: card_radius)
      cardRadius: c.card_radius === "concentric" ? "concentric" : len(c.card_radius as number | string | undefined),
      glass: c.glass,
      tint: c.glass_tint,
      opacity: c.background_opacity,
      blur: c.background_blur,
      scrim: c.scrim,
      closeOutside: c.close_outside,
      autoClose: () => (this.isPage() ? 0 : (c.pages?.[this._page]?.auto_close ?? c.auto_close)),
      // in a glass dashboard's overlay: drawn there, under its docks and beside its side docks
      within,
      fit: c.fit === "dashboard" || c.fit === "page",
      cover: c.fit === "screen",
      bleed: settings.mode === "mobile" && !!c.phone_fill,
      fade: c.opening === "fade",
      host: this,
      dark: this.nightNow(),
      render: () => html`${box}`,
      head: head.length ? () => html`${headBox}` : undefined,
      // over a dashboard with a main menu (a dock with keep: true): out of it is home
      onOutside: dockHome,
      onClose: () => {
        returnDock(this);
        this._els = [];
        this._box = undefined;
        this._sheet = undefined;
        this.sidebarClosed();
      },
    });
    if (c.opening === "fade") this._rise(els);
    this._lend();
  }

  /** opening: fade – the window stands in its place at once, its cards rise in one by one, as a dashboard page's. */
  private _rise(els: ChildEl[]) {
    if (!motionOn() || inStudio(this) || settings.mode === "mobile") return;
    const cards = () => movers(els).filter((el) => el.localName !== "glass-popup-header");
    // unseen from the start; what is in the window is known once its panels have drawn
    const held = cards();
    for (const el of held) el.style.opacity = "0";
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        for (const el of held) el.style.removeProperty("opacity");
        enter(cards());
      }),
    );
  }

  /** Its bottom menu lent to the dashboard's dock while it is open (core/dock-lend): its pages, periods or pop-ups. */
  private _lend() {
    const m = popupMenu(this._config ?? {});
    if (m.kind === "pages" || m.kind === "dots") {
      lendDock({
        owner: this,
        // a phone's dock has no room for dots: its pages by name there
        dots: m.kind === "dots" && settings.mode !== "mobile" ? this._config!.hash : undefined,
        items: this._config!.pages!.map((p, i) => ({ id: String(i), name: p.name })),
        current: () => String(this._page),
        pick: (i) => this._toPage(Number(i)),
        subscribe: (cb) => {
          this._pageCb = cb;
          return () => (this._pageCb = undefined);
        },
      });
      return;
    }
    // no dock while it is open
    if (m.kind === "hidden") {
      lendDock({ owner: this, hidden: true, items: [], current: () => undefined, pick: () => {}, subscribe: () => () => {} });
      return;
    }
    // a group's choices as its cards offer them (the rooms of panels with a room_group): lent anew when they change
    if (m.kind === "select") {
      const g = m.group;
      const lend = () => {
        if (!this._sheet) return;
        const items = (getOptions(g) ?? []).map((o) => ({ id: o.id, name: o.name ?? o.id }));
        lendDock({
          owner: this,
          hidden: items.length < 2,
          items,
          current: () => {
            const cur = getSelected(g);
            return items.some((x) => x.id === cur) ? cur : items[0]?.id;
          },
          pick: (id) => setSelected(g, id),
          subscribe: (cb) => {
            const a = onSelected(g, cb);
            const b = onOptions(g, () => lend());
            return () => (a(), b());
          },
        });
      };
      lend();
      return;
    }
    // other pop-ups: each a pop-up of its own, the dock opens the other (its #hash), this one lit
    if (m.kind === "popups") {
      const own = hashOf(this._config!.hash)!;
      lendDock({
        owner: this,
        items: m.popups.map((p) => ({ id: hashOf(p.hash)!, name: p.name })),
        current: () => own,
        pick: (h) => {
          if (h !== own) location.hash = h;
        },
        subscribe: () => () => {},
      });
      return;
    }
    // its own buttons (its cameras): a tap runs one, the one whose `active` holds is lit
    if (m.kind === "buttons") {
      const lit = () => {
        const hass = this._hass;
        const i = hass ? m.buttons.findIndex((b) => b.active !== undefined && evalCondition(b.active, hass)) : -1;
        return i < 0 ? undefined : String(i);
      };
      let last = lit();
      lendDock({
        owner: this,
        items: m.buttons.map((b, i) => ({ id: String(i), name: b.name })),
        current: lit,
        pick: (i) => {
          const b = m.buttons[Number(i)];
          if (b) runAction(this, this._hass, b, "tap");
        },
        subscribe: (cb) => {
          this._menuCb = () => {
            const now = lit();
            if (now !== last) ((last = now), cb());
          };
          return () => (this._menuCb = undefined);
        },
      });
      return;
    }
    if (m.kind !== "periods") return;
    const lang = language(this._hass);
    lendDock({
      owner: this,
      period: periodGroup(m.source),
      items: m.periods.map((k) => ({ id: k, name: kindName(k, lang) })),
      current: () => readPeriod(this._hass, m.source, m.periods).kind,
      pick: (k) => writePeriod(m.source, { kind: k as PeriodKind, offset: 0 }),
      subscribe: (cb) => onSelected(periodGroup(m.source), cb),
    });
  }

  /** The glass dashboard's overlay it waits in (through the wrappers around it), if it is in one. */
  private _overlay(): HTMLElement | undefined {
    // up through HA's hui-card and the stack a section of pop-ups becomes (their shadow roots too)
    let n: Node | null = this;
    for (let i = 0; n && i < 10; i++) {
      n = n.parentNode instanceof ShadowRoot ? n.parentNode.host : n.parentNode;
      if (n instanceof HTMLElement && n.localName === "glass-overlay-view") return n;
    }
    return undefined;
  }

  // nothing to see where it waits – only its hash opens it
  override render() {
    return nothing;
  }

  override getCardSize() {
    return 0;
  }

  static override styles = [
    GlassElement.styles,
    css`
      :host {
        display: block;
        height: 0;
        overflow: hidden;
      }
    `,
  ];
}

registerCard("glass-popup", GlassPopup, {
  name: "Glass – pop-up",
  description: "A pop-up opened by its #hash (a link, a dock's button) – no Bubble Card needed.",
});

export type { PopupConfig };
