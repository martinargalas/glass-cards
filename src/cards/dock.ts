import { css, html, nothing, type PropertyValues } from "lit";
import { cssColor } from "../core/colors";
import { GlassElement } from "../core/glass-element";
import type { ActionConfig, BaseCardConfig, HomeAssistant } from "../core/types";
import { buildChildren, cardSource, type ChildEl } from "../core/container";
import { preview, previewSize, settings } from "../core/settings";
import { dockSize } from "../core/dock-space";
import { registerCard } from "../core/registry";
import { cardEditor } from "../editor/lazy";
import { LiquidController } from "../core/liquid";
import { lightnessBehind, registerJob, setGlassFlow, wallpaperElement } from "../core/liquid-gl";
import { runAction } from "../core/actions";
import { DOCK_PARTS } from "../core/card-parts";
import { dropGone, getSelected, onAnySelected, setDefault, setSelected } from "../core/select";
import { claimIndicator, goPage, nextPage, onPages, pageScope, pages } from "../core/pages";
import { inIntro, inStudio, pageBack, reducedMotion } from "../core/motion";
import { dockClaimed, dockKept, dockLoan, dockPages, isDockPage, keepDock, onDockHome, onDockLoan, pickNext, stayDock, type DockLoan } from "../core/dock-lend";
import { onDockTabs, placeDock, tabsAt, type DockPlace, type DockTab, type DockTabs } from "../core/dock-tabs";
import { popupOfHash } from "../core/popup-hashes";
import { badgeCount, badgeSources, notesEntities, onBadgeSources, type NotesSource } from "../core/notes";
import { materials, matTint, type Material } from "../core/materials";
import { measureStrip, showInStrip, stripGestures } from "../core/dock-strip";

/**
 * Navigation dock: one liquid glass capsule floating at the bottom, the
 * buttons inside it (instead of Bubble Card's horizontal-buttons-stack).
 *
 *   type: custom:glass-dock
 *   items:
 *     - icon: mdi:lightbulb-group
 *       link: "#lights"          # a pop-up hash or a path
 *     - icon: mdi:radiator
 *       tap_action: { action: navigate, navigation_path: "#heating" }
 *
 * The button of the open pop-up (its hash) is highlighted. More buttons than fit scroll inside the capsule;
 * the highlight, held, can be dragged to another button (core/dock-strip).
 *
 *   inline: true     # in a panel (the side column) instead of floating at the bottom (or side: inline)
 *   columns: 5       # inline: buttons per row; more rows make one rounded panel
 *   align: main      # floating: centred under this dashboard area instead of the screen
 *   bare: true       # icons only, no glass capsule
 *   scroll: true     # the full width (phones)
 *   size: 80         # how thick: its height at the bottom or top, its width at a side (px; its buttons and icons with it)
 *   length: 60%      # how long: its width at the bottom or top, its height at a side (px or a CSS length; default its buttons)
 *   items: [{ icon: mdi:home, home: true }, …]   # home: closes any pop-up, lit while none is open
 *   fade: true       # what scrolls under the dock fades into the wallpaper above it (or the fade's height, px)
 *   indicator: dot   # the open pop-up: pill (dark segment, default), light (a white segment, dark icon)
 *                    #   or dot (a white dot below, as macOS's Dock)
 *   labels: true     # the buttons' names beside their icons (at the bottom; at the side they stay tips)
 *   show_icons: false  # with labels: the names alone, no icons
 *
 * Pages without pop-ups: with `group`, a button with an `id` picks it in that group
 * (as glass-tabs does) and is lit while picked; cards show for it with the visibility
 * condition `{ condition: select, group: page, id: lights }`.
 *
 *   group: page
 *   items:
 *     - { icon: mdi:home, id: home }       # the first one is picked until another is
 *     - { icon: mdi:lightbulb-group, id: lights }
 *
 * At the screen's top instead (a phone's rooms over its cards): `side: top` – a row as at the bottom.
 *
 *   compact: true    # the small variant (a phone's tab bar): smaller buttons, with labels their names
 *                    #   small under the icons; without, the icons alone; one capsule (no breaks)
 *
 * Tabs of the page at the dock: a glass-tabs card with `dock: left` (or right, top, bottom) shows its tabs here, in a
 * capsule after the buttons, in the dock's own look – as long as that card is on the page (core/dock-tabs).
 *
 * The dashboard's main menu, always there: `keep: true` – an open pop-up neither borrows the dock nor hides it
 * (its pages or periods show in its own header), and the pop-ups it opens are pages: no close button, no closing by
 * themselves – another button leaves them. `status_place: edge` – the status capsule at the screen's right edge.
 *
 * On a phone a floating dock's liquid glass bends the cards scrolling under it, live.
 * Per screen with `responsive: { mobile: { side: bottom, compact: true, labels: true } }`.
 *
 * At the screen's side instead of its bottom – a column of buttons, their names as tips:
 *
 *   side: left       # or right
 *   items:
 *     - { icon: mdi:home, name: Home, home: true }
 *     - { icon: mdi:flash, name: Energy, link: "#energy" }
 *     - { icon: mdi:shield-home, name: Security, link: "#security", break: true }   # a capsule of its own from here
 */
interface DockItem {
  /** the dashboard itself: no pop-up open */
  home?: boolean;
  /** with the dock's `group`: what this button picks in it */
  id?: string;
  icon: string;
  link?: string;
  name?: string;
  tap_action?: ActionConfig;
  /** a number on the button: the important messages waiting in this notifications sensor (sensor.glass_notifications) */
  badge?: string;
  /** a capsule of its own from this button on */
  break?: boolean;
}

interface DockConfig extends BaseCardConfig {
  items?: DockItem[];
  /** the select group the buttons' `id`s pick in (core/select) */
  group?: string;
  /** in a panel instead of floating */
  inline?: boolean;
  /** (set by a pop-up's header on a phone) the dock drawn in that header: it shows the pop-up's lent menu only */
  in_header?: boolean;
  /** in a header: the pop-up's icon at the start of the dock's glass, before its items (not a button) */
  lead_icon?: string;
  /** a card in a capsule of its own after the buttons (at the bottom or top) – e.g. a status bar with
   *  `layout: rotate` */
  status?: BaseCardConfig;
  /** where that capsule stands: beside the buttons (default) or at the screen's right edge */
  status_place?: "beside" | "edge";
  /** its buttons stay while a pop-up is open: the pop-up's own menu (its pages, periods) goes to its header instead.
   *  On a phone a dock at the top stays too, the pop-ups open below it; one at the bottom works as usual */
  keep?: boolean;
  /** the status capsule's material (default: the dock's own glass) */
  /** its material; none: the card alone, without a capsule */
  status_glass?: Material | "none";
  /** the status capsule's colour */
  status_color?: string;
  /** the open button's highlight: its material */
  pill_glass?: Material;
  /** the open button's highlight: its colour */
  pill_color?: string;
  columns?: number;
  /** the open button: a dark segment (pill, default), a white one (light), one in the accent colour (accent), or a dot */
  indicator?: "pill" | "light" | "dot" | "accent";
  /** the names beside the icons (at the bottom or inline; at the side they are tips) */
  labels?: boolean;
  /** with labels: false hides the icons – the names alone (`icons:` is their look, as on every card) */
  show_icons?: boolean;
  /** at the screen's bottom (default) or top, a column at its left or right edge, or `inline` (in a panel) */
  side?: "bottom" | "top" | "left" | "right" | "inline";
  /** how far from its edge of the screen, in px (default 10 at a side, 8 at the top, 6 at the bottom) */
  offset?: number;
  /** how thick it is, px: at the bottom or top its height, at a side its width (default 66, `compact` 54) – buttons, icons
   *  and names grow and shrink with it; 36 to 160 */
  size?: number;
  /** how long it is: at the bottom or top its width, at a side its height – px, or a CSS length ("60%" of the screen).
   *  The buttons spread over it; those that don't fit scroll. Empty: as long as its buttons. `stretch` and `scroll` win over it */
  length?: number | string;
  /** smaller buttons; with `labels` the names stand small under the icons */
  compact?: boolean;
  /** at the screen's top or bottom: as wide as the screen, 16 px from its sides, the buttons sharing the width */
  stretch?: boolean;
  align?: string;
  bare?: boolean;
  scroll?: boolean;
  fade?: boolean | number;
  /** at the bottom: after this many seconds untouched it shrinks to the picked button alone (its name, its pages) – a tap opens it again */
  collapse?: number;
}

class GlassDock extends GlassElement<DockConfig> {
  static override popupCapable = false;
  static override backgroundCapable = false;
  static override parts = DOCK_PARTS;
  static override properties = { ...GlassElement.properties, _hash: { state: true }, _picked: { state: true }, _mini: { state: true }, _loan: { state: true }, _dots: { state: true }, _tabsOpen: { state: true }, _tabsFold: { state: true } };
  /** lent to an open pop-up (core/dock-lend): its choices instead of the dock's own buttons */
  declare _loan?: DockLoan;
  /** tabs given to it: the capsule whose choices are open (one button until tapped), and whether they fit beside its own */
  declare _tabsOpen: boolean;
  declare _tabsFold: boolean;
  private _untabs?: () => void;
  private _liquid: LiquidController;
  /** the tabs last shown: drawn on while their capsule flows back into the dock */
  private _held?: DockTabs[];
  /** how far their capsule has come out of the dock (0–1), where it is going, and the run that takes it there */
  private _bud = { at: 0, v: 0, to: 0, run: 0, wait: 0 };
  /** the capsule's length before it opened or closed */
  private _tabsFrom?: number;
  private _tabsNeed = { key: "", need: 0 };
  /** a pop-up's pages as dots on its own button here (bottom_menu: dots) – the buttons stay */
  declare _dots?: DockLoan;
  private _unloan?: () => void;
  private _unlit?: () => void;
  /** the capsule's width before it was lent or given back – it springs from there */
  private _fromW?: number;
  declare _mini: boolean;
  private _miniTimer?: number;
  declare _hash: string;
  declare _picked?: string;
  private _unsel?: () => void;

  constructor() {
    super();
    this._hash = location.hash;
    this._mini = false;
    this._tabsOpen = false;
    this._tabsFold = false;
    this._liquid = new LiquidController(this, ".dock:not(.bare)", undefined, undefined, () => wallpaperElement(), undefined, () => this._live());
  }

  static getConfigElement() {
    return cardEditor("dockSpec");
  }

  static getStubConfig() {
    return { items: [{ icon: "mdi:lightbulb-group", link: "#lights" }] };
  }

  protected override validateConfig(c: DockConfig) {
    if (!Array.isArray(c.items) || !c.items.length) throw new Error("`items` must list at least one button");
    // `side: inline` is the editor's way of saying `inline: true`
    if (c.side === "inline") c = { ...c, side: undefined, inline: true };
    const ids = c.group ? c.items!.flatMap((it) => (it.id ? [it.id] : [])) : [];
    if (c.group && ids.length) {
      setDefault(c.group, ids[0]);
      dropGone(c.group, ids);
    }
    this._picked = c.group ? getSelected(c.group) : undefined;
    return c;
  }

  protected watchedEntities(c: DockConfig) {
    const own: string[] = [];
    // the pop-ups' notifications cards (or a button's own sensor): what their badges count
    const fromPopups = (c.items ?? []).flatMap((it) => {
      const src = this._badgeSrc(it);
      return src ? notesEntities(src) : [];
    });
    return [...own, ...fromPopups];
  }

  /** The notifications card of the pop-up a button opens (its badge), unless the button counts a sensor itself. */
  private _badgeSrc(it: DockItem): NotesSource | undefined {
    const link = it.link ?? it.tap_action?.navigation_path;
    const src = link?.startsWith("#") ? (badgeSources.get(popupOfHash(link)) ?? badgeSources.get(link)) : undefined;
    // the button's own sensor (badge:) counts its important messages – with the pop-up's card's alerts and look, when it has one
    if (it.badge) return { ...(src ?? {}), entity: it.badge, ...(src ? {} : { badge: "important" as const }) };
    return src;
  }
  private _offBadges?: () => void;

  /**
   * The dashboard's entrance: the capsules slide in from their edge (the side's from the side,
   * the bottom's from below) and the buttons pop up on them one after another.
   */
  protected override firstUpdated(changed: PropertyValues) {
    super.firstUpdated?.(changed);
    const c = this._config;
    if (!c || c.inline || !inIntro() || inStudio(this) || (this.parentNode as Element | null)?.classList?.contains("pv-bar")) return;
    const side = this._side();
    const from = side === "left" ? "translateX(-40px)" : side === "right" ? "translateX(40px)" : this._top() ? "translateY(-50px)" : "translateY(50px)";
    const at = side ? 200 : 500;
    const coming: Animation[] = [];
    this.shadowRoot?.querySelectorAll<HTMLElement>("nav.dock").forEach((nav, i) => {
      coming.push(nav.animate([{ transform: from }, { transform: "none" }], { duration: 850, delay: at + i * 100, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "backwards" }));
      // whole early on its way: half seen, glass shows the sharp picture under it
      coming.push(nav.animate([{ offset: 0, opacity: 0 }], { duration: 140, delay: at + i * 100, easing: "ease-out", fill: "backwards" }));
    });
    const btns = [...(this.shadowRoot?.querySelectorAll<HTMLElement>(".btn") ?? [])];
    const pop = (el: HTMLElement, i: number) =>
      coming.push(el.animate([{ opacity: 0, transform: "scale(0.5)" }, { opacity: 1, transform: "none" }], { duration: 500, delay: at + 150 + i * 40, easing: "cubic-bezier(0.34, 1.9, 0.64, 1)", fill: "backwards" }));
    btns.forEach((b, i) => pop(b, i));
    // the highlight pops up with its button – not there ahead of it while the buttons come
    this.shadowRoot?.querySelectorAll<HTMLElement>("nav.dock").forEach((nav) => {
      const pill = nav.querySelector<HTMLElement>(".pill");
      const on = btns.findIndex((b) => b.classList.contains("on") && nav.contains(b));
      if (pill && on >= 0) pop(pill, on);
    });
    // not before its glass is drawn (the wallpaper still loading, a slow device) – for a second at the most
    const navs = [...(this.shadowRoot?.querySelectorAll<HTMLElement>("nav.dock") ?? [])];
    const born = performance.now();
    const drawn = () => navs.every((n) => !n.querySelector(":scope > canvas.lg") || n.classList.contains("lg-on"));
    if (drawn()) return;
    coming.forEach((a) => a.pause());
    const wait = () => {
      const t = performance.now() - born;
      if (!drawn() && t < 1000 && this.isConnected) return void requestAnimationFrame(wait);
      // the time it waited counts into its delay
      for (const a of coming) {
        a.currentTime = Math.min(t, at);
        a.play();
      }
    };
    requestAnimationFrame(wait);
  }

  /** In a header its width settles after it is drawn (the icon beside it, the window opening): the highlight follows. */
  private _sizeRo?: ResizeObserver;
  private _sizeSeen?: HTMLElement;
  private _sizeW = 0;
  private _watchSize() {
    const nav = this._config?.in_header ? this.shadowRoot?.querySelector<HTMLElement>("nav.dock") : undefined;
    if (nav === this._sizeSeen) return;
    this._sizeRo?.disconnect();
    this._sizeSeen = nav ?? undefined;
    if (!nav) return;
    this._sizeRo = new ResizeObserver(() => {
      const w = Math.round(nav.getBoundingClientRect().width);
      if (w === this._sizeW) return;
      this._sizeW = w;
      this._pillAt.clear();
      this.requestUpdate();
    });
    this._sizeRo.observe(nav);
  }

  /** Each capsule's strip of buttons (not inline, not at a side): it scrolls when they don't fit, its highlight can be dragged. */
  private _stripRo?: ResizeObserver;
  private _strips: HTMLElement[] = [];
  private _stripOff: (() => void)[] = [];
  /** the highlight is held: it stands where the pointer has it */
  private _grab = false;
  private _syncTimer?: number;
  /** the lit button last brought into view, by strip */
  private _shown = new WeakMap<HTMLElement, HTMLElement>();
  private _watchStrips() {
    const row = !this._config?.inline && !this._side();
    const strips = row ? [...(this.shadowRoot?.querySelectorAll<HTMLElement>("nav.dock > .strip") ?? [])] : [];
    if (strips.length !== this._strips.length || strips.some((x, i) => x !== this._strips[i])) {
      this._dropStrips();
      this._strips = strips;
      this._stripOff = strips.map((strip) =>
        stripGestures(strip, {
          off: () => this._mini,
          grab: () => this._grabPill(strip),
          drop: (to, moved) => this._dropPill(strip, to, moved),
        }),
      );
    }
    if (!strips.length) return;
    this._stripRo ??= new ResizeObserver(this._measureStrips);
    // (observing again what is observed changes nothing)
    for (const strip of strips) for (const el of [strip, ...strip.querySelectorAll(".btn")]) this._stripRo.observe(el);
    this._measureStrips();
  }
  private _measureStrips = () => {
    for (const strip of this._strips) {
      // springing to a new width (a loan): measured once it is there
      if (strip.parentElement?.style.width) continue;
      measureStrip(strip);
      const on = strip.querySelector<HTMLElement>(".btn.on");
      if (on) this._fitPill(strip, on);
      if (!on || this._grab || this._shown.get(strip) === on || !strip.classList.contains("over")) continue;
      showInStrip(strip, on, this._shown.has(strip) && !reducedMotion());
      this._shown.set(strip, on);
    }
  };
  /** The resting highlight on its button again: the button grew under it (its icon or font came late). */
  private _fitPill(strip: HTMLElement, on: HTMLElement) {
    const pill = strip.querySelector<HTMLElement>(".pill");
    if (!pill?.classList.contains("show") || this._grab || strip.parentElement?.classList.contains("dividing")) return;
    const at = { left: `${on.offsetLeft}px`, top: `${on.offsetTop}px`, width: `${on.offsetWidth}px`, height: `${on.offsetHeight}px` };
    if (pill.style.left === at.left && pill.style.width === at.width && pill.style.top === at.top && pill.style.height === at.height) return;
    // the button may be lit already with the highlight still to come over to it (_movePill): not before it
    const nav = [...this.shadowRoot!.querySelectorAll("nav.dock")].indexOf(strip.parentElement!);
    if (this._pillAt.get(nav) !== [...strip.querySelectorAll(".btn")].indexOf(on)) return;
    Object.assign(pill.style, at);
  }
  private _dropStrips() {
    this._stripOff.forEach((off) => off());
    this._stripRo?.disconnect();
    this._stripRo = undefined;
    this._strips = [];
    this._stripOff = [];
  }

  private _grabPill(strip: HTMLElement) {
    this._grab = true;
    clearTimeout(this._miniTimer);
    clearTimeout(this._syncTimer);
    const nav = strip.parentElement!;
    // a division still under way ends here
    const parts = [...strip.querySelectorAll<HTMLElement>(".pill, .drop")];
    for (const el of parts) {
      el.getAnimations().forEach((x) => x.cancel());
      el.style.removeProperty("background-color");
      el.style.removeProperty("box-shadow");
    }
    strip.querySelector<HTMLElement>(".goo")?.style.removeProperty("opacity");
    nav.classList.remove("dividing");
    nav.classList.add("held");
  }

  private _dropPill(strip: HTMLElement, to: HTMLElement | undefined, moved: boolean) {
    this._grab = false;
    strip.parentElement?.classList.remove("held");
    const btns = [...strip.querySelectorAll<HTMLElement>(".btn")];
    const lit = btns.find((b) => b.hasAttribute("data-on"));
    const at = moved ? (to ?? lit) : lit;
    const pill = strip.querySelector<HTMLElement>(".pill");
    if (pill && at) {
      const from = { left: pill.style.left, width: pill.style.width };
      Object.assign(pill.style, { left: `${at.offsetLeft}px`, top: `${at.offsetTop}px`, width: `${at.offsetWidth}px`, height: `${at.offsetHeight}px` });
      if (moved && !reducedMotion())
        pill.animate([from, { left: pill.style.left, width: pill.style.width }], { duration: 300, easing: "cubic-bezier(0.34, 1.3, 0.64, 1)" });
      this._pillAt.set([...this.shadowRoot!.querySelectorAll("nav.dock")].indexOf(strip.parentElement!), btns.indexOf(at));
    }
    for (const b of btns) b.classList.toggle("on", b === at);
    this._arm();
    if (!moved || !to || to === lit) return this._syncLit();
    to.click();
    // a button that opens nothing here (a service, a pop-up refused): the highlight goes back
    this._syncTimer = window.setTimeout(this._syncLit, 700);
  }

  /** The lit button as the dock has it (data-on), after the highlight was moved by hand. */
  private _syncLit = () => {
    if (this._grab) return;
    for (const b of this.shadowRoot?.querySelectorAll<HTMLElement>(".btn") ?? []) b.classList.toggle("on", b.hasAttribute("data-on"));
    this._movePill();
  };

  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    this._watchSize();
    this.toggleAttribute("inline", !!this._config?.inline);
    this.toggleAttribute("in-header", !!this._config?.in_header);
    // the status card: built once per config, kept while it stays the same
    const sc = this._config?.in_header ? undefined : this._config?.status;
    const key = sc ? JSON.stringify(sc) : "";
    if (key !== this._statusKey) {
      this._statusKey = key;
      this._statusEl = sc ? buildChildren(sc, this._hass, { nested: true, mode: settings.mode, reuse: this._statusEl ? [this._statusEl] : [] })[0] : undefined;      this.requestUpdate();
    }
    // a highlight of its own material: drawn by its inner layer; a light one keeps the open item's ink dark
    const pm = this._config?.pill_glass;
    this.toggleAttribute("pill-mat", !!pm || !!this._config?.pill_color);
    this.toggleAttribute("pill-light", !!pm && !["dark", "dark-liquid", "dark-liquid-gl"].includes(pm));
    const side = this._side();
    if (side) this.setAttribute("side", side);
    else this.removeAttribute("side");
    this.toggleAttribute("top", this._top());
    placeDock(this, this._named(), this._place());
    const off = this._config?.offset;
    const far = Number.isFinite(off) && !this._config?.inline && !this._config?.in_header;
    for (const at of ["side", "top", "bottom"]) {
      const mine = far && at === (side ? "side" : this._top() ? "top" : "bottom");
      const name = `--glass-dock-${at}`;
      if (mine) this.style.setProperty(name, `${off}px`);
      else if (this._offset === name) this.style.removeProperty(name);
      if (mine) this._offset = name;
    }
    // at the top a pop-up's own header would lie under it: it steps aside while one is open
    // (unless the pop-up lends it its menu: its periods, cameras, pages – the pop-up then opens below it)
    this.toggleAttribute("away", this._top() && !this._keeps() && !this._stays() && !this._loan && !!this._hash && this._hash !== "#" && !!popupOfHash(this._hash));
    this.toggleAttribute("edge", this._config?.status_place === "edge" && !!this._statusEl && !this._config?.inline && !this._config?.in_header && !side);
    this.toggleAttribute("compact", !!this._config?.compact);
    this.toggleAttribute("stretch", !!this._config?.stretch && !this._config?.inline && !this._config?.in_header && !this._side());
    this._fitSize(side);
    this.toggleAttribute("live", this._live());
    this.toggleAttribute("stack", !!this._config?.compact && !!this._config?.labels && !side);
    this.toggleAttribute("dot", this._config?.indicator === "dot");
    this.toggleAttribute("light", this._config?.indicator === "light");
    this.toggleAttribute("accent", this._config?.indicator === "accent");
    // scroll and fade belong to a dock at the bottom: at a side (or in a panel) they would stretch it across the screen
    this.toggleAttribute("scroll", !!this._config?.scroll && !this._config?.inline && !side);
    this.toggleAttribute("fade", !!this._config?.fade && !this._config?.inline && !side && !this._top());
    if (changed.has("_config" as any)) {
      this._arm();
      this._onLoan();
    }
    if (changed.has("_mini" as any) && changed.get("_mini" as any) !== undefined) {
      this.toggleAttribute("mini", this._mini);
      // the highlight set again under the button where it now stands; the capsule eases into its new size
      this._pillAt.clear();
      this.shadowRoot
        ?.querySelectorAll<HTMLElement>("nav.dock")
        .forEach((nav) => nav.animate([{ opacity: 0.4, transform: "scale(0.92)" }, { opacity: 1, transform: "none" }], { duration: 320, easing: "cubic-bezier(0.34, 1.4, 0.64, 1)" }));
    }
    if (changed.has("_tabsOpen" as any) || changed.has("_tabsFold" as any)) this._pillAt.clear();
    this._fitTabs();
    this._flowTabs();
    if (changed.has("_tabsOpen" as any)) this._springTabs();
    this._copyWallpaper();
    if (changed.has("_loan" as any)) void this._springLoan();
    // more buttons than fit: they scroll, the open one in view
    this._watchStrips();
    if (changed.has("_config" as any) || !this._ro) this._align();
    this._movePill();
    this._inkAuto = !getComputedStyle(this).getPropertyValue("--glass-dock-icon").trim();
    this._ink();
  }

  private _sizeKey = "";
  /** `size` and `length` as the styles take them: --dock-size and how much larger its icons are (--dock-k), --dock-len. */
  private _fitSize(side: "left" | "right" | undefined) {
    const c = this._config;
    const free = !!c && !c.inline && !c.in_header;
    const size = free ? dockSize(c) : undefined;
    // the usual button and padding of its variant (the styles' own)
    const [btn, pad] = c?.compact ? [c.labels && !side ? 50 : 44, 5] : [52, 7];
    const k = size === undefined ? "" : ((size - 2 * pad) / btn).toFixed(3);
    const len = free && (side || (!c.stretch && !c.scroll)) ? this._length(c.length, !!side) : undefined;
    const key = [size, k, len].join("|");
    if (key === this._sizeKey) return;
    this._sizeKey = key;
    this.toggleAttribute("sized", size !== undefined);
    this.toggleAttribute("long", len !== undefined);
    for (const [name, v] of [["--dock-size", size === undefined ? "" : `${size}px`], ["--dock-k", k], ["--dock-len", len ?? ""]])
      if (v) this.style.setProperty(name, v);
      else this.style.removeProperty(name);
    // the highlight set again under its button, where that now stands
    this._pillAt.clear();
  }

  /** `length` as CSS, no longer than the screen leaves: a share (60%) is the dashboard's, in an editor's preview the drawn device's. */
  private _length(v: number | string | undefined, column: boolean): string | undefined {
    const s = String(v ?? "").trim();
    if (!s) return undefined;
    const box = (this.parentNode as Element | null)?.classList;
    const device = box?.contains("pv-bar") || box?.contains("pv-side") ? previewSize(preview.mode) : undefined;
    const whole = device ? `${column ? device.h : device.w}px` : column ? "100vh" : "(100vw - var(--glass-view-l, 0px) - var(--glass-view-r, 0px))";
    const share = /^([\d.]+)(%|vw|vh)$/.exec(s);
    const own = /^[\d.]+$/.test(s) ? `${s}px` : share && (share[2] === "%" || device) ? `calc(${whole} * ${Number(share[1]) / 100})` : s;
    if (!CSS.supports("width", own)) return undefined;
    const most = `calc(${whole} - 32px)`;
    return `min(${own}, ${column || device ? most : `var(--dock-max, ${most})`})`;
  }

  /** The edge it floats at – none in a panel or a pop-up's header. */
  private _place() {
    const c = this._config;
    if (!c || c.inline || c.in_header || !this.isConnected) return undefined;
    return this._side() ?? (this._top() ? "top" : "bottom");
  }

  /** The edge its own settings give it, whatever this device's say: what a card names it by. */
  private _named(): DockPlace | undefined {
    const now = this._place();
    const own = (cardSource.get(this) as DockConfig | undefined) ?? this._config;
    return now && (own?.inline ? now : own?.side === "left" || own?.side === "right" || own?.side === "top" ? own.side : own?.side === "inline" ? now : "bottom");
  }

  /** The tabs shown here now: none while a pop-up is open over the page they belong to. */
  private _tabs(): DockTabs[] {
    return this._hash.length > 1 ? [] : tabsAt(this);
  }

  /** Do the tabs fit after the dock's own buttons? Measured while all are drawn, remembered for when they aren't. */
  private _fitTabs() {
    const tabs = this._tabs();
    if (!tabs.length) {
      if (this._held) return;
      this._tabsOpen = false;
      this._tabsFold = false;
      return;
    }
    const c = this._config!;
    const column = !!this._side();
    const key = JSON.stringify([tabs.map((t) => [t.drop, t.items.map((i) => i.name)]), c.items!.map((i) => i.name), c.labels, c.size, c.compact, column]);
    if (key !== this._tabsNeed.key) {
      this._tabsNeed = { key, need: 0 };
      if (this._tabsFold) return void (this._tabsFold = false);
    }
    if (!this._tabsFold && !this._tabsOpen) {
      const navs = [...this.shadowRoot!.querySelectorAll<HTMLElement>("nav.dock")];
      let need = 12 * (navs.length - 1);
      for (const nav of navs) {
        const btns = [...nav.querySelectorAll<HTMLElement>(".btn")];
        const cs = getComputedStyle(nav);
        need += 2 * (parseFloat(cs.getPropertyValue("--dock-pad")) || 7) + (parseFloat(cs.gap) || 0) * (btns.length - 1);
        // (stretched buttons share the screen's width: what they need is less)
        const wide = !column && !!c.stretch;
        for (const b of btns) need += column || (wide && !b.classList.contains("lab")) ? b.offsetHeight : wide ? (b.querySelector<HTMLElement>(".name")?.offsetWidth ?? 0) + 24 : b.offsetWidth;
      }
      this._tabsNeed.need = need;
    }
    const box = (this.parentNode as Element | null)?.classList;
    const device = box?.contains("pv-bar") || box?.contains("pv-side") ? previewSize(preview.mode) : { w: window.innerWidth, h: window.innerHeight };
    const view = (n: string) => parseFloat(getComputedStyle(this).getPropertyValue(n)) || 0;
    const room = (column ? device.h : device.w - view("--glass-view-l") - view("--glass-view-r")) - 32;
    this._tabsFold = this._tabsNeed.need > room;
  }
  protected override willUpdate(changed: PropertyValues) {
    super.willUpdate(changed);
    if (!changed.has("_tabsOpen" as any) || !this.hasUpdated) return;
    const nav = this.shadowRoot?.querySelector<HTMLElement>("nav.tabs");
    this._tabsFrom = nav ? (this._side() ? nav.offsetHeight : nav.offsetWidth) : undefined;
  }

  /** The tabs came to the page or left it: their capsule flows out of the dock or back into it. */
  private _flowTabs() {
    const to = this._tabs().length ? 1 : 0;
    const b = this._bud;
    if (!this._held || to === b.to) return;
    b.to = to;
    const run = ++b.run;
    clearTimeout(b.wait);
    const end = () => {
      b.at = to;
      b.v = 0;
      this._endBud();
      if (to) return;
      this._held = undefined;
      this.requestUpdate();
    };
    if (reducedMotion()) return end();
    const go = () => {
      // waited for the entrance: measured again, the page has settled since
      if (b.wait) {
        b.wait = 0;
        this._clearBud();
        this._drawBud(b.at);
      }
      const from = performance.now();
      let last = from;
      let calm = 0;
      const step = (now: number) => {
        if (run !== b.run || !this.isConnected) return;
        // the new page is being built and its cards rise: off once the frames come evenly
        if (calm < 10 && now - from < 900) {
          calm = now - last < 22 ? calm + 1 : 0;
          last = now;
          requestAnimationFrame(step);
          return;
        }
        // a frame held up elsewhere (the page's cards drawn): the motion goes on from where it was, it never leaps
        const dt = Math.min(0.034, Math.max(0, (now - last) / 1000));
        last = now;
        // a spring that never swings past, kept in motion when turned back half way
        const w = to ? 7 : 9;
        const y = b.at - to;
        const c = b.v + w * y;
        const f = Math.exp(-w * dt);
        b.at = to + (y + c * dt) * f;
        b.v = (b.v - w * c * dt) * f;
        if (Math.abs(b.at - to) < 0.0004) return end();
        this._drawBud(b.at);
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    void (async () => {
      // laid out for good first (the tabs may fold to one button); all before the next paint
      while (!(await this.updateComplete));
      if (run !== b.run || !this.isConnected) return;
      this._drawBud(b.at);
      // the dashboard's entrance: after the dock itself has come in
      if (to && inIntro() && !inStudio(this)) b.wait = window.setTimeout(go, 1000);
      else go();
    })();
  }

  /** The dock's capsules measured with the tabs' one and without it, once for the whole way. */
  private _measureBud() {
    const navs = [...(this.shadowRoot?.querySelectorAll<HTMLElement>("nav.dock") ?? [])];
    const nav = navs.pop();
    if (!nav?.classList.contains("tabs")) return undefined;
    const col = !!this._side();
    // (in the dock's own px: the editor's preview is scaled)
    const box = (n: HTMLElement) => {
      const r = n.getBoundingClientRect();
      const k = (n.offsetWidth ? r.width / n.offsetWidth : 1) || 1;
      return col ? { at: r.top / k, len: n.offsetHeight } : { at: r.left / k, len: n.offsetWidth };
    };
    const last = navs.map(box);
    const full = box(nav).len;
    const btns = [...nav.querySelectorAll<HTMLElement>(".btn")].map((el) => {
      const size = col ? el.offsetHeight : el.offsetWidth;
      const r = el.getBoundingClientRect();
      const n = nav.getBoundingClientRect();
      const k = (nav.offsetWidth ? n.width / nav.offsetWidth : 1) || 1;
      return { el, mid: (col ? r.top - n.top : r.left - n.left) / k + size / 2, size };
    });
    nav.style.display = "none";
    const first = navs.map(box);
    nav.style.removeProperty("display");
    const lift = document.createElement("i");
    lift.className = "lift";
    return { navs, nav, col, last, first, full, btns, lift, shadow: getComputedStyle(nav).boxShadow, glass: false };
  }

  /**
   * The tabs' capsule `at` of its way out of the dock. The page's layout is the final one all the way: the capsules are
   * only moved, and the glass is drawn as it is by now. Liquid glass parts as drops do – the dock grows longer,
   * draws in at the waist, and the neck of glass between the two thins until it lets go (core/liquid-gl's necks); their two canvases meet
   * in the middle of the air between them. Other glass has no neck: the capsule grows out of the dock, fading in.
   */
  private _drawBud(at: number) {
    let g = this._budBox;
    if (g && (!g.nav.isConnected || g.navs.some((n) => !n.isConnected))) (this._clearBud(), (g = undefined));
    const fresh = !g;
    g ??= this._budBox = this._measureBud();
    if (!g) return;
    const { navs, nav, col, full } = g;
    const smooth = (x: number) => ((x = Math.min(1, Math.max(0, x))), x * x * (3 - 2 * x));
    const AIR = 12;
    // where the capsule begins and ends, from where it will begin: at first inside the dock's end
    const end = -18 + at * (full + 18);
    // …and stays there while the dock grows longer as one; then the two draw apart, as a cell dividing
    const start = -60 + 60 * smooth((at - 0.3) / 0.55);
    // the dock gives way as the capsule takes the room: the two stay centred together
    // (setting off and settling softly, not at once as the glass passes the dock's end)
    const soft = 6 / (full + AIR);
    const u = (end + AIR) / (full + AIR);
    const e = u <= -soft ? 0 : u < soft ? (u + soft) ** 2 / (4 * soft) : u;
    const move = (n: HTMLElement, by: number) => (n.style.translate = col ? `0 ${by.toFixed(3)}px` : `${by.toFixed(3)}px 0`);
    let push = 0;
    let len = 0;
    navs.forEach((n, i) => {
      const a = g!.first[i];
      const b = g!.last[i];
      const by = (a.at - b.at) * (1 - e);
      len = b.len;
      // a dock as wide as the screen makes room by growing narrower
      if (Math.abs(a.len - b.len) > 1) {
        len = b.len + (a.len - b.len) * (1 - e);
        const [size, margin] = col ? ["height", "margin-bottom"] : ["width", "margin-right"];
        n.style.flex = "none";
        n.style.boxSizing = "border-box";
        n.style.setProperty(size, `${len.toFixed(3)}px`);
        n.style.setProperty(margin, `${(b.len - len).toFixed(3)}px`);
      }
      push = by + len - b.len;
      move(n, by);
    });
    move(nav, push);
    for (const n of [...navs, nav]) n.style.willChange = "translate";
    nav.style.pointerEvents = this._bud.to ? "" : "none";
    const prev = navs[navs.length - 1];
    if (prev) {
      // half the air, and a px over: no hairline where the two canvases meet
      const HALF = AIR / 2 + 1;
      const melt = 60 * smooth((at - 0.15) / 0.25) * (1 - smooth((at - 0.6) / 0.36));
      const body = end - start;
      const axis = { shapeAxis: col ? 1 : 0 };
      const ext = (before: number, after: number): [number, number, number, number] => (col ? [before, 0, after, 0] : [0, after, 0, before]);
      // while joined the two are one piece of glass: the light bends about both, then about each
      const own = smooth((at - 0.68) / 0.27);
      const whole = len + e * (full + AIR);
      const across = col ? nav.offsetWidth : nav.offsetHeight;
      const frame = (one: [number, number], both: [number, number]): [number, number, number, number] => {
        const [x, l] = [0, 1].map((n) => both[n] + (one[n] - both[n]) * own);
        return col ? [0, x, across, l] : [x, 0, l, across];
      };
      setGlassFlow(prev, {
        ...axis,
        frame: frame([0, len], [0, whole]),
        peer: nav,
        join: 1 - own,
        share: e / 2,
        ext: ext(0, HALF),
        shapeRight: HALF,
        neckRight: (body + HALF) / (len + HALF),
        neckInRight: AIR - HALF + start,
        neckKRight: Math.max(0.01, melt),
      });
      setGlassFlow(nav, {
        ...axis,
        frame: frame([start, body], [-len - AIR, whole]),
        peer: prev,
        join: 1 - own,
        share: 1 - e / 2,
        ext: ext(HALF, 0),
        shapeLeft: HALF + start,
        shapeRight: full - end,
        neckLeft: (len + HALF + start + full - end) / (full + HALF),
        neckInLeft: AIR - HALF,
        neckK: Math.max(0.01, melt),
      });
    }
    this._liquid.refresh(!fresh);
    const lens = (n?: HTMLElement) => (n?.classList.contains("lg-on") ? n.querySelector<HTMLElement>(":scope > canvas.lg") : null);
    const a = lens(prev);
    const b = lens(nav);
    if (a && b) {
      // (on a fresh load the glass comes a few frames later than the capsule: what stood in for it is taken back)
      if (!g.glass) {
        g.glass = true;
        for (const k of ["opacity", "scale", "transform-origin", "transition"]) nav.style.removeProperty(k);
        a.style.cssText = `border-radius:0;${col ? "height:calc(100% + 7px);width:100%" : "width:calc(100% + 7px);height:100%"}`;
        b.style.cssText = `border-radius:0;${col ? "top:-7px;height:calc(100% + 7px);width:100%" : "left:-7px;width:calc(100% + 7px);height:100%"}`;
        // its shadow goes with the glass, not with its box
        nav.style.boxShadow = "none";
        g.lift.style.boxShadow = g.shadow;
        nav.append(g.lift);
      }
      const l = g.lift.style;
      const from = Math.max(-AIR, start);
      const size = Math.max(0, end - from);
      l.opacity = String(smooth((at - 0.1) / 0.4));
      l.inset = col ? `${from}px 0 auto 0` : `0 auto 0 ${from}px`;
      if (col) l.height = `${size}px`;
      else l.width = `${size}px`;
    } else {
      nav.style.transition = "none";
      nav.style.opacity = String(smooth(at / 0.7));
      nav.style.transformOrigin = col ? "50% 0" : "0 50%";
      nav.style.scale = String(0.6 + 0.4 * at);
    }
    // each button as the glass reaches it
    const pill = nav.querySelector<HTMLElement>(".goo");
    const reach = Math.min(...g.btns.map((x) => Math.min(x.size * 0.9, full - x.mid)));
    for (const { el, mid } of g.btns) {
      const k = smooth((end - mid + reach * 0.2) / (reach * 1.2));
      el.style.opacity = String(k);
      el.style.scale = String(0.7 + 0.3 * k);
      if (pill && el.classList.contains("on")) pill.style.opacity = String(k);
    }
  }
  private _budBox?: NonNullable<ReturnType<GlassDock["_measureBud"]>>;

  /** At rest: everything as the styles have it. */
  private _endBud() {
    this._clearBud();
    this._liquid.refresh();
  }
  private _clearBud() {
    const g = this._budBox;
    this._budBox = undefined;
    if (!g) return;
    for (const n of [...g.navs, g.nav]) {
      setGlassFlow(n, undefined);
      for (const k of ["translate", "will-change", "flex", "box-sizing", "width", "height", "margin-right", "margin-bottom", "pointer-events", "box-shadow", "opacity", "scale", "transform-origin", "transition"]) n.style.removeProperty(k);
      n.querySelector<HTMLElement>(":scope > canvas.lg")?.removeAttribute("style");
    }
    g.lift.remove();
    for (const el of [...g.btns.map((x) => x.el), g.nav.querySelector<HTMLElement>(".goo")]) (el?.style.removeProperty("opacity"), el?.style.removeProperty("scale"));
  }

  /** Opened or closed: the capsule springs from the length it had. */
  private _springTabs() {
    const nav = this.shadowRoot?.querySelector<HTMLElement>("nav.tabs");
    const from = this._tabsFrom;
    this._tabsFrom = undefined;
    if (!nav || !from || reducedMotion() || this._bud.to !== 1 || this._bud.at !== 1) return;
    const len = this._side() ? "height" : "width";
    const to = this._side() ? nav.offsetHeight : nav.offsetWidth;
    if (Math.abs(to - from) < 2) return;
    // (at the end of its row: it opens from where its button was)
    const still = { flex: "none", boxSizing: "border-box", ...(len === "width" ? { marginLeft: "auto" } : {}) };
    nav.animate([{ ...still, [len]: `${from}px` }, { ...still, [len]: `${to}px` }], { duration: 520, easing: "cubic-bezier(0.32, 1.18, 0.6, 1)" });
    const others = this._tabsOpen ? [...nav.querySelectorAll<HTMLElement>(".btn")] : [...this.shadowRoot!.querySelectorAll<HTMLElement>("nav.dock:not(.tabs) .btn")];
    if (this._tabsOpen || this._tabsFold)
      others.forEach((b, i) => b.animate([{ opacity: 0, transform: "scale(0.6)" }, { opacity: 1, transform: "none" }], { duration: 380, delay: 60 + i * 35, easing: "cubic-bezier(0.34, 1.5, 0.64, 1)", fill: "backwards" }));
  }

  private _onResize = () => {
    if (tabsAt(this).length) this.requestUpdate();
  };
  /** A tap anywhere else closes the choices opened. */
  private _onOutside = (e: Event) => {
    if (this._tabsOpen && !e.composedPath().includes(this)) this._tabsOpen = false;
  };

  /** Tabs given to the dock: buttons like its own. One button – the picked tab – when set so, or when they don't all fit. */
  private _tabsCap(t: DockTabs) {
    const c = this._config!;
    const side = this._side();
    const cur = t.items.find((i) => i.id === t.current) ?? t.items[0];
    const one = (t.drop || this._tabsFold) && !this._tabsOpen;
    const btn = (i: DockTab) => {
      // (small names under the icons: the picked tab alone goes without, a round button)
      const stack = !!c.labels && !side && !!c.compact;
      const lab = !!c.labels && !side && !(one && stack);
      const on = i === cur;
      return html`<button
        class="btn ${on ? "on" : ""} ${lab ? "lab" : ""}"
        title=${side || lab ? "" : i.name}
        data-tip=${side ? i.name : nothing}
        aria-label=${i.name}
        aria-pressed=${one ? nothing : on ? "true" : "false"}
        aria-expanded=${one ? "false" : nothing}
        ?data-on=${on}
        data-view-switch
        @click=${() => {
          this._arm();
          if (one) return void (this._tabsOpen = true);
          this._tabsOpen = false;
          t.pick(i.id);
        }}
      >
        ${i.icon && !(lab && c.show_icons === false) ? html`<ha-icon .icon=${i.icon}></ha-icon>` : lab && !stack ? nothing : html`<span class="mark">${i.mark}</span>`}
        ${lab ? html`<span class="name">${i.name}</span>` : nothing}
        ${i.count ? html`<span class="badge count" style=${t.count_color ? `background:${cssColor(t.count_color)};color:#fff` : ""}>${i.count}</span>` : nothing}
      </button>`;
    };
    return html`<nav class="dock tabs ${one ? "one" : ""} ${c.bare ? "bare" : ""} ${side ? "col" : ""}" style="--dock-gaps:0" .lentBy=${t.owner}><div class="strip">
        <div class="goo"><i class="pill">${this._pillMat()}</i><i class="drop">${this._pillMat()}</i></div>
        ${(one ? [cur] : t.items).map(btn)}
      </div></nav>`;
  }

  /** At the screen's top (a row, as at the bottom) – not in a panel. */
  private _top() {
    const c = this._config;
    return !!c && !c.inline && c.side === "top";
  }

  /**
   * Live glass: a floating dock on a phone's dashboard – the cards scroll under it, so its glass
   * bends them as they pass (the WebGL glass shows the wallpaper alone).
   */
  /** A dock at the top of the same dashboard (a phone's rooms): it takes the pop-ups' menus, not this one. */
  private _topDockBeside(): boolean {
    let dash: Element | undefined;
    for (let n: Node | null = this; n; n = n instanceof ShadowRoot ? n.host : n.parentNode) {
      if ((n as Element).localName === "glass-dashboard") {
        dash = n as Element;
        break;
      }
    }
    const find = (r: ParentNode | null | undefined, depth: number): boolean => {
      if (!r || depth > 4) return false;
      for (const el of r.querySelectorAll<HTMLElement>("*")) {
        if (el !== this && el.localName === "glass-dock" && el.hasAttribute("top")) return true;
        if (el.shadowRoot && el.localName !== "glass-dock" && find(el.shadowRoot, depth + 1)) return true;
      }
      return false;
    };
    return !!dash && find(dash.shadowRoot, 0);
  }

  private _live(): boolean {
    const c = this._config;
    if (!c || c.inline || (this.parentNode as Element | null)?.classList?.contains("pv-bar")) return false;
    for (let n: Node | null = this; n; n = n instanceof ShadowRoot ? n.host : n.parentNode) {
      if ((n as Element).localName === "glass-dashboard") return (n as Element).getAttribute("mode") === "mobile";
    }
    return false;
  }

  /** left / right: a column at that edge (never inline – a panel's dock stays a row) */
  private _side(): "left" | "right" | undefined {
    const c = this._config;
    return !c?.inline && (c?.side === "left" || c?.side === "right") ? c.side : undefined;
  }

  /** Where the highlight stood in each capsule: the button's index, -1 none. */
  private _pillAt = new Map<number, number>();

  /**
   * The highlight under the open button, in each capsule. Moving to another button it
   * divides like a cell: a drop of it swells out towards the new button, still joined
   * to it by a neck that thins as it travels, and the old one shrinks away once they part
   * (a gooey filter: the two blur into one while near). The dot only slides.
   */
  private _movePill() {
    const root = this.shadowRoot;
    if (!root || this._grab) return;
    const navs = [...root.querySelectorAll<HTMLElement>("nav.dock")];
    // a capsule gone (the tabs with their page): coming back it is a new one, its highlight not placed yet
    for (const n of [...this._pillAt.keys()]) if (n >= navs.length) this._pillAt.delete(n);
    // the open button moved from one capsule to another (side docks with a break): the highlight leaves
    // the one and flies over into the other – not just fading out there and in here
    const onIn = (nav: HTMLElement) => [...nav.querySelectorAll<HTMLElement>(".btn")].findIndex((b) => b.classList.contains("on"));
    const left = navs.findIndex((nav, n) => (this._pillAt.get(n) ?? -1) >= 0 && onIn(nav) < 0);
    const came = navs.findIndex((nav, n) => this._pillAt.get(n) === -1 && onIn(nav) >= 0);
    if (left >= 0 && came >= 0 && !reducedMotion() && this._config?.indicator !== "dot") {
      const from = navs[left].querySelectorAll<HTMLElement>(".btn")[this._pillAt.get(left)!];
      this._pillAt.set(left, -1);
      this._pillAt.set(came, onIn(navs[came]));
      this._flyPill(navs[left], from, navs[came], navs[came].querySelectorAll<HTMLElement>(".btn")[onIn(navs[came])]);
      return;
    }
    navs.forEach((nav, n) => {
      const pill = nav.querySelector<HTMLElement>(".pill");
      const drop = nav.querySelector<HTMLElement>(".drop");
      if (!pill) return;
      const btns = [...nav.querySelectorAll<HTMLElement>(".btn")];
      const i = btns.findIndex((b) => b.classList.contains("on"));
      let prev = this._pillAt.get(n);
      if (i === prev) return;
      this._pillAt.set(n, i);
      if (i < 0) {
        pill.classList.remove("show");
        return;
      }
      const to = btns[i];
      const place = (b: HTMLElement) => ({ left: `${b.offsetLeft}px`, top: `${b.offsetTop}px`, width: `${b.offsetWidth}px`, height: `${b.offsetHeight}px` });
      // a header's dock: remembered, so the next pop-up's header (another pop-up of the same menu) takes the
      // highlight over from here – it divides across, as in one dock, instead of just standing there
      const key = this._config?.in_header && this._loan ? this._loan.items.map((x) => x.id).join("\n") : undefined;
      let from0 = prev;
      if (key && prev === undefined && handoff && handoff.key === key && handoff.i !== i && Date.now() - handoff.t < 2500 && btns[handoff.i]) {
        from0 = handoff.i;
        pill.style.transition = "none";
        Object.assign(pill.style, place(btns[from0]));
        pill.classList.add("show");
        void pill.offsetWidth;
        pill.style.transition = "";
      }
      if (key) handoff = { key, i, t: Date.now() };
      prev = from0;
      const shown = pill.classList.contains("show");
      if (!shown || prev === undefined || prev < 0 || reducedMotion()) {
        // re-measured while it divides (a new header's dock, its first size): the division ends where it is going
        if (nav.classList.contains("dividing") && prev === undefined) return;
        Object.assign(pill.style, place(to));
        pill.classList.add("show");
        return;
      }
      const from = btns[prev];
      // the dot (and buttons on another row of an inline dock): a plain slide
      if (this._config?.indicator === "dot" || !drop || (from.offsetTop !== to.offsetTop && from.offsetLeft !== to.offsetLeft)) {
        const f = place(from);
        Object.assign(pill.style, place(to));
        pill.animate([{ left: f.left, top: f.top }, { left: pill.style.left, top: pill.style.top }], { duration: 420, easing: "cubic-bezier(0.34, 1.2, 0.64, 1)" });
        return;
      }
      // the cell divides: the drop leaves the old highlight and travels to the new button…
      const T = 640;
      const dx = to.offsetLeft - from.offsetLeft;
      const dy = to.offsetTop - from.offsetTop;
      Object.assign(drop.style, place(from));
      // the gooey filter keeps what is opaque enough: a see-through segment (the night's soft
      // glass) would vanish in it, neck and all – so both go opaque in its colour and the layer
      // takes the segment's see-through-ness instead
      const goo = nav.querySelector<HTMLElement>(".goo");
      // (a division still under way: its own colour first)
      for (const el of [pill, drop]) (el.style.removeProperty("background-color"), el.style.removeProperty("box-shadow"));
      // (a highlight of its own material: its colour is the inner layer's)
      const pm = this.hasAttribute("pill-mat") ? pill.querySelector<HTMLElement>(".pm") : null;
      const solid = opaque(getComputedStyle(pm ?? pill).backgroundColor);
      if (goo && solid) {
        goo.style.opacity = String(solid.a);
        for (const el of [pill, drop]) Object.assign(el.style, { backgroundColor: solid.rgb, boxShadow: "none" });
      }
      nav.classList.add("dividing");
      drop.getAnimations().forEach((x) => x.cancel());
      pill.getAnimations().forEach((x) => x.cancel());
      // buttons of different widths (names beside the icons): the drop takes the new one's width on the way
      const dw = to.offsetWidth - from.offsetWidth;
      const mid = (k: number) => `${from.offsetWidth + dw * k}px`;
      drop.animate(
        [
          { transform: "translate(0, 0) scale(0.9)", width: mid(0) },
          { transform: `translate(${dx * 0.55}px, ${dy * 0.55}px) scale(0.82)`, width: mid(0.55), offset: 0.4 },
          { transform: `translate(${dx}px, ${dy}px) scale(1)`, width: mid(1) },
        ],
        { duration: T, easing: "cubic-bezier(0.45, 0, 0.2, 1.25)", fill: "forwards" },
      );
      // …the old one holds on while they are joined, then lets go and shrinks away
      Object.assign(pill.style, place(from));
      const old = pill.animate(
        [
          { transform: "scale(1)", opacity: 1 },
          { transform: "scale(0.94)", opacity: 1, offset: 0.3 },
          { transform: "scale(0.25)", opacity: 0 },
        ],
        { duration: T * 0.85, easing: "cubic-bezier(0.5, 0, 0.75, 0)", fill: "forwards" },
      );
      old.finished
        .then(() => new Promise((r) => setTimeout(r, T * 0.15)))
        .then(() => {
          if (this._grab || this._pillAt.get(n) !== i || !nav.classList.contains("dividing")) return;
          Object.assign(pill.style, place(to));
          pill.getAnimations().forEach((x) => x.cancel());
          drop.getAnimations().forEach((x) => x.cancel());
          nav.classList.remove("dividing");
          goo?.style.removeProperty("opacity");
          for (const el of [pill, drop]) (el.style.removeProperty("background-color"), el.style.removeProperty("box-shadow"));
        })
        .catch(() => {});
    });
  }

  /**
   * The highlight from a button in one capsule to one in another: the old one shrinks away while a
   * drop of it travels across the gap to the new button and swells into the highlight there.
   */
  private _flyPill(fromNav: HTMLElement, from: HTMLElement, toNav: HTMLElement, to: HTMLElement) {
    const old = fromNav.querySelector<HTMLElement>(".pill");
    const pill = toNav.querySelector<HTMLElement>(".pill");
    if (!old || !pill) return;
    const T = 640;
    const place = (b: HTMLElement) => ({ left: `${b.offsetLeft}px`, top: `${b.offsetTop}px`, width: `${b.offsetWidth}px`, height: `${b.offsetHeight}px` });
    // where the old button lies, seen from the new capsule
    const a = from.getBoundingClientRect();
    const b = to.getBoundingClientRect();
    const dx = a.left - b.left;
    const dy = a.top - b.top;
    const dw = from.offsetWidth - to.offsetWidth;
    for (const p of [old, pill]) p.getAnimations().forEach((x) => x.cancel());
    // the old one lets go and shrinks away, a little towards where it goes
    old.animate(
      [
        { transform: "none", opacity: 1 },
        { transform: `translate(${-dx * 0.08}px, ${-dy * 0.08}px) scale(0.9)`, opacity: 1, offset: 0.25 },
        { transform: `translate(${-dx * 0.2}px, ${-dy * 0.2}px) scale(0.25)`, opacity: 0 },
      ],
      { duration: T * 0.7, easing: "cubic-bezier(0.5, 0, 0.75, 0)" },
    );
    old.classList.remove("show");
    // the new one travels over as a drop and swells into place
    Object.assign(pill.style, place(to));
    pill.classList.add("show");
    pill.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(0.9)`, width: `${to.offsetWidth + dw}px`, opacity: 0.9 },
        { transform: `translate(${dx * 0.45}px, ${dy * 0.45}px) scale(0.72)`, width: `${to.offsetWidth + dw * 0.45}px`, opacity: 1, offset: 0.45 },
        { transform: "none", width: `${to.offsetWidth}px`, opacity: 1 },
      ],
      { duration: T, easing: "cubic-bezier(0.45, 0, 0.2, 1.25)" },
    );
  }

  /** collapse: a bottom dock on the dashboard (not at the side, in a panel or an editor's preview). */
  private _collapses() {
    const c = this._config;
    const preview = (this.parentNode as Element | null)?.classList?.contains("pv-bar");
    return !!c && Number(c.collapse) > 0 && !c.inline && !this._side() && !this._top() && !preview && !inStudio(this);
  }

  /** Shrinks again after `collapse` seconds untouched. */
  private _arm() {
    clearTimeout(this._miniTimer);
    if (!this._collapses()) return void (this._mini = false);
    this._miniTimer = window.setTimeout(() => this.isConnected && (this._mini = true), Number(this._config.collapse) * 1000);
  }

  /** Where the dock's top lies at rest (shrunk, with collapse) – a paged panel keeps its cards above it. */
  restTop(): number | undefined {
    const nav = this.shadowRoot?.querySelector<HTMLElement>(".dock");
    const box = nav?.getBoundingClientRect();
    if (!nav || !box?.height) return undefined;
    // where it rests, not where an animation has it now (sliding in, a press's scale): its
    // centre less the move, its own height round it
    const m = new DOMMatrix(getComputedStyle(nav).transform === "none" ? undefined : getComputedStyle(nav).transform);
    const h = nav.offsetHeight || box.height;
    const top = box.top + box.height / 2 - m.m42 - h / 2;
    if (!this._collapses() || this._mini) return top;
    return top + h - Math.min(MINI_H, dockSize(this._config) ?? MINI_H);
  }

  private _onNav = () => {
    this._hash = location.hash;
  };

  /** Lent or given back: only a floating dock at the bottom takes a loan (not one at a side or in a panel). */
  private _undots?: () => void;
  /** The button opens the pop-up with this #hash. */
  private _opens(it: DockItem, hash: string) {
    return (it.link ?? (it.tap_action as { navigation_path?: string } | undefined)?.navigation_path) === hash;
  }

  private _offHome?: () => void;
  /** A tap beside a pop-up: the first page of the main menu – shown, or picked. */
  private _homeItem() {
    return this._config?.items?.find((i) => i.id && !i.link && !i.tap_action);
  }
  /** The main menu's other pages (the rooms), as its pop-ups: a tap beside their cards goes home. */
  private _beside = (e: MouseEvent) => {
    if (!this._keeps() || !this._config.group || location.hash.length > 1) return;
    const home = this._homeItem()?.id;
    if (!home || !this._picked || this._picked === home) return;
    const path = e.composedPath() as (HTMLElement & { _config?: { glass?: string } })[];
    const dash = path.findIndex((n) => n.localName === "glass-dashboard");
    // (not in this dashboard: Home Assistant's sidebar, a dialog)
    if (dash < 0 || !path[dash].shadowRoot?.contains(this.getRootNode() === path[dash].shadowRoot ? this : ((this.getRootNode() as ShadowRoot).host ?? this))) return;
    // on a card, or on a panel with a glass of its own; a bare panel only lays cards out
    const card = path.slice(0, dash).some((n) => !!n.localName && (n.localName === "ha-card" || (n.localName.includes("-card") && !n.localName.startsWith("hui-")) || (n.localName.startsWith("glass-") && !(n.localName === "glass-panel" && n._config?.glass === "none"))));
    if (!card) this._goHome();
  };
  private _goHome = () => {
    const c = this._config;
    const it = this._homeItem();
    if (!c?.group || !it?.id) return;
    if (this._picked === it.id) pageBack();
    else setSelected(c.group, it.id, c.items!.flatMap((i) => (i.id ? [i.id] : [])));
  };

  /** keep: its buttons stay while a pop-up is open (the pop-up's header shows its menu) */
  private _keeps(): boolean {
    const c = this._config;
    return !!c?.keep && !c.inline && !c.in_header && settings.mode !== "mobile";
  }

  /** keep on a phone's dock at the top: it stays, the pop-ups open below it. */
  private _stays(): boolean {
    const c = this._config;
    return !!c?.keep && this._top() && !c.in_header && settings.mode === "mobile" && this.isConnected && !inStudio(this);
  }

  /** The loan that has stood long enough to be shown. */
  private _ripe?: DockLoan;
  private _ripening?: DockLoan;
  private _ripen(l: DockLoan) {
    if (this._ripening === l) return;
    this._ripening = l;
    let frames = 3;
    const wait = () => {
      if (this._ripening !== l) return;
      if (frames--) return void requestAnimationFrame(wait);
      this._ripening = undefined;
      if (dockLoan() !== l) return;
      this._ripe = l;
      this._onLoan();
    };
    wait();
  }

  private _onLoan = () => {
    const c = this._config;
    stayDock(this, this._stays());
    const main = this.isConnected && !!c?.keep && !c.inline && !c.in_header && !this._side() && !inStudio(this);
    keepDock(this, main && this._keeps());
    const floats = this.isConnected && !!c && !c.inline && !c.in_header && !inStudio(this);
    // (a dock at the top steps aside for a pop-up (`away`): its pop-ups are windows over the page, with a close button)
    const covered = !main && this._top();
    dockPages(this, floats && !covered ? (c.items ?? []).flatMap((it) => (it.link?.startsWith("#") ? [popupOfHash(it.link)] : [])) : [], main);
    this._offHome?.();
    this._offHome = main ? onDockHome(this._goHome) : undefined;
    window.removeEventListener("click", this._beside);
    if (this._offHome && this._keeps()) window.addEventListener("click", this._beside);
    const preview = (this.parentNode as Element | null)?.classList?.contains("pv-bar");
    // the studio's preview takes only the studio's loans (a pop-up it shows), the dashboard only its own
    const l = dockLoan();
    // on a phone with a dock at the top, that one takes it: the tab bar at the bottom stays as it is
    // …unless the pop-up's own header shows it (a phone): then no dock at all at the top while it is open
    const mine = !dockClaimed() && (this._top() ? !l?.hidden : !this._topDockBeside());
    // (the main menu is never hidden by a pop-up, on a phone either: without it nothing leads away)
    const lent = c?.in_header
      ? l && !l.hidden
        ? l
        : undefined
      : c && !c.inline && !this._side() && !this._keeps() && !(c.keep && l?.hidden) && mine && (l?.studio ? inStudio(this) : !preview && !inStudio(this))
        ? l
        : undefined;
    // pages as dots on the pop-up's own button – if this dock has one
    const dots = lent?.dots && !c?.in_header && c?.items?.some((it) => this._opens(it, lent.dots!)) ? lent : undefined;
    const next = dots ? undefined : lent;
    if (dots !== this._dots) {
      this._undots?.();
      this._undots = dots?.subscribe(() => this.requestUpdate());
      this._dots = dots;
    }
    if (next === this._loan) return;
    // a pop-up opening lends its menu a few frames before its own header may claim it: taken only once that is settled,
    // or the dock's buttons would go and pop up again for nothing (one loan after another: at once)
    if (next && !next.hidden && !next.studio && !c?.in_header && next !== this._ripe && this.hasUpdated && !this.shadowRoot?.querySelector("nav.lent")) {
      this._ripen(next);
      return;
    }
    this._ripe = undefined;
    // (a header's dock comes with its pop-up: no capsule springing from the dashboard's dock's size)
    this._fromW = c?.in_header ? undefined : this.shadowRoot?.querySelector<HTMLElement>("nav.dock")?.getBoundingClientRect().width;
    this._unlit?.();
    this._unlit = next?.subscribe(() => this.requestUpdate());
    this._pillAt.clear();
    this._mini = false;
    this._loan = next;
  };

  /** The loan's capsule grows or shrinks into its new size, its buttons popping up one after another.
   *  Its width is held where it was until the new buttons are laid out (their icons come a frame or two
   *  later): measured before that, the spring would end a few px off and snap. */
  private _springRun = 0;
  private async _springLoan() {
    const nav = this.shadowRoot?.querySelector<HTMLElement>("nav.dock");
    const from = this._fromW;
    this._fromW = undefined;
    if (!nav || !from || reducedMotion()) return;
    const run = ++this._springRun;
    nav.getAnimations().forEach((a) => a.cancel());
    // (its widths are measured with the padding: held and sprung so too)
    nav.style.boxSizing = "border-box";
    nav.style.width = `${from}px`;
    nav.style.overflow = "hidden";
    const btns = [...nav.querySelectorAll<HTMLElement>(".btn")];
    btns.forEach((b) => (b.style.opacity = "0"));
    // the icons drawn and the names' font in
    await Promise.all([...nav.querySelectorAll<HTMLElement & { updateComplete?: Promise<unknown> }>("ha-icon")].map((i) => i.updateComplete));
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    if (run !== this._springRun || !nav.isConnected) return;
    // its own width now (in this one task: never painted so)
    nav.style.width = "";
    const to = nav.getBoundingClientRect().width;
    nav.style.width = `${from}px`;
    btns.forEach((b, i) => {
      b.style.opacity = "";
      b.animate([{ opacity: 0, transform: "scale(0.6)" }, { opacity: 1, transform: "none" }], { duration: 420, delay: 60 + i * 45, easing: "cubic-bezier(0.34, 1.5, 0.64, 1)", fill: "backwards" });
    });
    const done = () => {
      if (run !== this._springRun) return;
      nav.style.width = "";
      nav.style.overflow = "";
      nav.style.boxSizing = "";
      this._measureStrips();
    };
    if (Math.abs(to - from) <= 1) return done();
    const a = nav.animate([{ width: `${from}px` }, { width: `${to}px` }], { duration: 520, easing: "cubic-bezier(0.32, 1.18, 0.6, 1)" });
    a.finished.then(done, done);
  }

  private _onPick = () => {
    const g = this._config?.group;
    this._picked = g ? getSelected(g) : undefined;
  };

  /** The buttons' colour follows the wallpaper (no --glass-dock-icon of the dashboard's / theme's). */
  private _inkAuto = false;
  /** the property `offset` set last */
  private _offset?: string;
  private _offInk?: () => void;
  /**
   * The buttons that aren't open: dark over a light wallpaper, white over a dark one – all of a
   * capsule's together (by what lies behind the whole capsule), followed as the page scrolls,
   * the colour fading over (CSS).
   */
  private _ink = () => {
    const root = this.shadowRoot;
    if (!root) return;
    // by night the glass darkens what it bends: a lighter wallpaper still reads as dark
    const k = this.hasAttribute("dark") ? 0.55 : 1;
    // names are thin: white ones need a darker wallpaper than icons do
    const edge = this._config?.labels ? 0.5 : INK_DARK;
    root.querySelectorAll<HTMLElement>(".dock:not(.bare)").forEach((nav) => {
      if (!this._inkAuto) return nav.removeAttribute("data-ink");
      // live glass (a phone's): the cards under it, not the wallpaper – light ones by day, dark by night
      if (this._live()) {
        const ink = this.hasAttribute("dark") ? "light" : "dark";
        if (nav.dataset.ink !== ink) nav.dataset.ink = ink;
        return;
      }
      const raw = lightnessBehind(nav, undefined, 24);
      if (raw === undefined) return;
      const L = raw * k;
      // a step either side, so it doesn't flip to and fro while scrolling over the edge
      const ink = (nav.dataset.ink === "dark" ? L > edge - 0.04 : L > edge + 0.04) ? "dark" : "light";
      if (nav.dataset.ink !== ink) nav.dataset.ink = ink;
    });
  };

  override connectedCallback() {
    super.connectedCallback();
    this._offInk = registerJob(this._ink);
    // put elsewhere: its strips watched again
    if (this.hasUpdated) this.requestUpdate();
    // a pop-up with a notifications card came (or changed): its button's badge, its entities watched
    this._offBadges = onBadgeSources(() => this._rawConfig && this.setConfig(this._rawConfig));
    // it came between the dock's config and now: the listener missed it, its entities would go unwatched
    if (this._config && [...this.watchedEntities(this._config)].some((e) => !this._watched.includes(e))) this.setConfig(this._rawConfig!);
    window.addEventListener("location-changed", this._onNav);
    window.addEventListener("popstate", this._onNav);
    window.addEventListener("hashchange", this._onNav);
    this._unsel = onAnySelected(this._onPick);
    this._unloan = onDockLoan(this._onLoan);
    this._untabs = onDockTabs(() => this.requestUpdate());
    window.addEventListener("resize", this._onResize);
    document.addEventListener("pointerdown", this._onOutside, true);
    // (after its config: a pop-up opened before the dock came)
    queueMicrotask(this._onLoan);
    this._onPick();
    this._arm();
    // a dock that picks rooms shows a paged panel's pages at the room picked (and turns them)
    if (this._config?.group) {
      // after the dashboard placed it (a preview's bar): its dashboard's pages
      requestAnimationFrame(() => {
        if (!this.isConnected || this._unindicate) return;
        this._unindicate = claimIndicator(pageScope(this));
      });
      // the pages told are the room's picked then: another room picked, none until its panel tells its own
      // (else the last room's pages would show at the new one while it is laid out)
      this._pagesOf = this._picked;
      this._unpages = onPages((sc) => {
        if (sc !== pageScope(this)) return;
        this._pagesOf = this._picked;
        this.requestUpdate();
      });
    }
  }
  /** The room the pages last told are of. */
  private _pagesOf?: string;
  private _unindicate?: () => void;
  private _unpages?: () => void;

  private _ro?: ResizeObserver;
  private _fadeTimer?: number;

  /**
   * fade: a copy of the wallpaper laid over the page, shown only in a band above the
   * dock and fading in towards it – so whatever scrolls under the dock dissolves into
   * the wallpaper (a mask on the page itself would break the glass blur of its cards).
   */
  private _copyWallpaper() {
    const fade = this.shadowRoot?.querySelector<HTMLElement>(".fade");
    if (!fade) return;
    const wp = wallpaperElement() as HTMLElement | undefined;
    if (wp) {
      const cs = getComputedStyle(wp);
      for (const k of ["backgroundImage", "backgroundSize", "backgroundPosition", "backgroundRepeat", "backgroundColor"] as const)
        if (fade.style[k] !== cs[k]) fade.style[k] = cs[k];
    }
    // day / night swap the wallpaper: look again now and then
    clearTimeout(this._fadeTimer);
    this._fadeTimer = window.setTimeout(() => this.isConnected && this._copyWallpaper(), 15000);
  }

  /** Centre under a glass-dashboard area (its grid column), following its size. */
  private _align() {
    this._ro?.disconnect();
    const name = this._config?.align;
    if (!name || this._config?.inline) {
      this.style.removeProperty("left");
      this.style.removeProperty("top");
      this.style.removeProperty("--dock-max");
      return;
    }
    const root = this.getRootNode() as ShadowRoot;
    const area = root.host?.shadowRoot?.querySelector<HTMLElement>(`section.area[style*="grid-area:${name}"]`);
    if (!area) return void setTimeout(() => this.isConnected && this._align(), 500);
    const side = this._side();
    const place = () => {
      const r = area.getBoundingClientRect();
      if (side && r.height) this.style.top = `${r.top + r.height / 2}px`;
      else if (!side && r.width) {
        const mid = r.left + r.width / 2;
        this.style.left = `${mid}px`;
        // centred off the screen's middle: as wide as the nearer edge lets it
        this.style.setProperty("--dock-max", `${2 * Math.min(mid, window.innerWidth - mid) - 32}px`);
      }
    };
    this._ro = new ResizeObserver(place);
    this._ro.observe(area);
    place();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    placeDock(this, undefined);
    clearTimeout(this._bud.wait);
    this._clearBud();
    this._bud = { at: 0, v: 0, to: 0, run: this._bud.run + 1, wait: 0 };
    this._held = undefined;
    this._untabs?.();
    window.removeEventListener("resize", this._onResize);
    document.removeEventListener("pointerdown", this._onOutside, true);
    keepDock(this, false);
    stayDock(this, false);
    dockPages(this, []);
    this._offHome?.();
    this._offHome = undefined;
    this._offInk?.();
    this._offBadges?.();
    this._ro?.disconnect();
    clearTimeout(this._fadeTimer);
    window.removeEventListener("location-changed", this._onNav);
    window.removeEventListener("popstate", this._onNav);
    window.removeEventListener("hashchange", this._onNav);
    this._unsel?.();
    this._dropStrips();
    clearTimeout(this._syncTimer);
    this._sizeRo?.disconnect();
    this._sizeSeen = undefined;
    this._unloan?.();
    this._unlit?.();
    this._unloan = this._unlit = undefined;
    this._undots?.();
    this._undots = undefined;
    this._dots = undefined;
    this._loan = undefined;
    clearTimeout(this._miniTimer);
    this._unindicate?.();
    this._unpages?.();
    this._unindicate = this._unpages = undefined;
  }

  /** A header's choice tapped: the lit one remembered now, for the pop-up that may open in its place. */
  private _handOff(loan: DockLoan) {
    if (!this._config?.in_header) return;
    const cur = loan.current();
    const i = loan.items.findIndex((x) => x.id === cur);
    if (i >= 0) handoff = { key: loan.items.map((x) => x.id).join("\n"), i, t: Date.now() };
  }

  private _tap(it: DockItem, ev: Event) {
    // shrunk: the tap opens it (and nothing else)
    if (this._mini) {
      this._mini = false;
      this._arm();
      return;
    }
    this._arm();
    // the open pop-up's own button, its pages as dots on it: the next page
    if (this._dots && this._opens(it, this._dots.dots!)) return pickNext(this._dots);
    const page = !!this._config?.keep && (isDockPage(popupOfHash(this._hash)) || (dockKept() && this._hash.length > 1));
    // a floating dock's button: an open glass pop-up closes (cards/popup) – unless the button is its own
    // – its own button tapped again closes it: nothing more to do
    if (!this.hasAttribute("inline")) {
      const tap = new CustomEvent("glass-dock-tap", { cancelable: true, detail: { link: it.tap_action ? (it.tap_action as { navigation_path?: string }).navigation_path : it.link } });
      window.dispatchEvent(tap);
      if (tap.defaultPrevented) return void setTimeout(this._onNav, 50);
    }
    const g = this._config?.group;
    if (g && it.id && !it.tap_action) {
      // back from a pop-up that is a page of this dock, to the page still picked under it
      if (page && this._picked === it.id) return pageBack();
      // the main menu's page shown, tapped again: home
      if (this._keeps() && this._picked === it.id && this._homeItem()?.id !== it.id) return this._goHome();
      // the room picked, tapped again: its next page (a paged panel's)
      if (this._picked === it.id && this._pagesOf === it.id && pages(pageScope(this)).count > 1) return nextPage(pageScope(this));
      setSelected(g, it.id, this._config.items!.flatMap((i) => (i.id ? [i.id] : [])));
      return;
    }
    const tap_action = it.tap_action ?? { action: "navigate", navigation_path: it.home ? location.pathname : it.link };
    runAction(this, this._hass, { tap_action }, "tap", ev.currentTarget as HTMLElement);
    // pop-ups set the hash themselves; pick it up once they have
    setTimeout(this._onNav, 50);
  }

  private _statusKey = "";
  private _statusEl?: ChildEl;
  protected override forwardHass(hass: HomeAssistant) {
    if (this._statusEl) this._statusEl.hass = hass;
  }

  /** the status capsule after the buttons: the dock's glass, or its own material */
  private _status() {
    const c = this._config;
    if (!this._statusEl || !c || this._side()) return nothing;
    const own = c.status_glass;
    if (own === "none") return html`<div class="stat alone">${this._statusEl}</div>`;
    return html`<div class="stat ${own ? `mat mat-${own}` : `dock ${c.bare ? "bare" : ""}`}" style=${matTint(c.status_color)}>${this._statusEl}</div>`;
  }

  /** the highlight's material, an inner layer (the highlight itself is moved by hand: its own class and style stay) */
  private _pillMat() {
    const c = this._config;
    if (!c?.pill_glass && !c?.pill_color) return nothing;
    const m = c.pill_glass ?? "dark";
    return html`<i class="pm mat mat-${m}" style=${matTint(c.pill_color)}></i>`;
  }

  protected override render() {
    if (!this._config) return nothing;
    const c = this._config;
    const side = this._side();
    const cols = c.inline ? Math.min(c.columns ?? 5, c.items!.length) : 0;
    const fadeH = typeof c.fade === "number" ? c.fade : 110;
    // in an editor preview the fade (a full-screen copy of the wallpaper) would cover the editor
    const preview = (this.parentNode as Element | null)?.classList?.contains("pv-bar");
    // capsules: a new one from each button with break (inline: one panel)
    const caps: DockItem[][] = [];
    // compact (a phone's tab bar): one capsule, the breaks ignored
    c.items!.forEach((it, i) => (i && it.break && !c.inline && !c.compact ? caps.push([it]) : (caps[caps.length - 1] ?? caps[caps.push([]) - 1]).push(it)));
    // lent to an open pop-up: its choices, names only, in one capsule
    // lent to a pop-up that wants no dock: its own buttons, unseen and untouchable while it is open – still
    // laid out, so the dashboard's room for it (and a fitted pop-up's bottom edge) stays where it is
    this.toggleAttribute("lent-hidden", !!this._loan?.hidden);
    const loan = this._loan?.hidden ? undefined : this._loan;
    if (loan) {
      const cur = loan.current();
      // many choices (a home's rooms): one row that scrolls sideways
      const many = loan.items.length > 5;
      return html`${c.fade && !preview ? html`<div class="fade" style="--fade-h:${fadeH}px"></div>` : nothing}<nav class="dock lent ${c.bare ? "bare" : ""} ${many ? "many" : ""}"><div class="strip">
          <div class="goo"><i class="pill">${this._pillMat()}</i><i class="drop">${this._pillMat()}</i></div>
          ${c.in_header && c.lead_icon ? html`<span class="lead" aria-hidden="true"><ha-icon .icon=${c.lead_icon}></ha-icon></span>` : nothing}
          ${loan.items.map(
            (it, i) =>
              html`<button class="btn lab ${it.id === cur ? "on" : ""}" aria-pressed=${it.id === cur ? "true" : "false"} data-i=${i} ?data-on=${it.id === cur} @click=${() => (this._arm(), this._handOff(loan), loan.pick(it.id))}>
                <span class="name">${it.name}</span>
              </button>`,
          )}
        </div></nav><svg class="defs" aria-hidden="true">
          <filter id="dock-goo" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="b" />
            <feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" />
          </filter>
        </svg>`;
    }
    // keep: a pop-up of its own open is the page shown – the one under it isn't lit as well
    const open = popupOfHash(this._hash);
    const onPage = !!c.keep && !!open && (isDockPage(open) || c.items!.some((it) => !!it.link && it.link === open));
    const pg = pages(pageScope(this));
    const given = this._tabs();
    if (given.length) this._held = given;
    const tabs = this._held ?? [];
    // the tabs opened with no room beside the buttons: in their place until one is picked
    const own = this._tabsOpen && this._tabsFold ? [] : caps;
    // shrunk: the open button stays (none open: the first)
    const isOn = (it: DockItem) => {
      const link = it.link ?? it.tap_action?.navigation_path;
      return c.group && it.id ? !onPage && this._picked === it.id : it.home ? !this._hash || this._hash === "#" : !!link && link.startsWith("#") && (link === this._hash || link === popupOfHash(this._hash));
    };
    const keep = Math.max(0, c.items!.findIndex(isOn));
    const btn = (it: DockItem) => {
      const link = it.link ?? it.tap_action?.navigation_path;
      const on =
        c.group && it.id ? !onPage && this._picked === it.id
          : it.home
            ? !this._hash || this._hash === "#"
            : !!link && link.startsWith("#") && (link === this._hash || link === popupOfHash(this._hash));
      const src = this._badgeSrc(it);
      const badge = src && this._hass ? badgeCount(src, this._hass) : 0;
      const dot = src?.badge_style === "dot";
      const bm = src?.badge_glass ? `mat mat-${src.badge_glass}` : "";
      const bs = src?.badge_glass ? matTint(src.badge_color) : src?.badge_color ? `background:${cssColor(src.badge_color)}` : "";
      // at the side the name is a tip beside the button (the title would double it)
      const lab = !!c.labels && !side && !!it.name;
      return html`<button
        class="btn ${on ? "on" : ""} ${lab ? "lab" : ""} ${c.items!.indexOf(it) === keep ? "keep" : ""}"
        title=${side ? "" : (it.name ?? "")}
        data-tip=${side && it.name ? it.name : nothing}
        aria-label=${it.name ?? link ?? it.icon}
        data-i=${c.items!.indexOf(it)}
        ?data-on=${on}
        @click=${(ev: Event) => this._tap(it, ev)}
      >
        ${lab && c.show_icons === false ? nothing : html`<ha-icon .icon=${it.icon}></ha-icon>`}
        ${lab ? html`<span class="name">${it.name}</span>` : nothing}
        ${badge
          ? html`<span class="badge ${dot ? "dot" : ""} ${bm}" style=${bs} aria-label=${String(badge)}>${dot ? nothing : badge > 9 ? "9+" : badge}</span>`
          : nothing}
        ${on && c.group && it.id && pg.count > 1 && this._pagesOf === it.id
          ? html`<span class="pdots" aria-hidden="true"
              >${Array.from(
                { length: pg.count },
                (_, i) => html`<i class=${i === pg.current ? "on" : ""} @click=${(e: Event) => (e.stopPropagation(), goPage(pageScope(this), i))}></i>`,
              )}</span
            >`
          : nothing}
        ${on && this._dots && this._dots.items.length > 1 && this._opens(it, this._dots.dots!)
          ? html`<span class="pdots" aria-hidden="true"
              >${this._dots.items.map(
                (p) => html`<i class=${p.id === this._dots!.current() ? "on" : ""} @click=${(e: Event) => (e.stopPropagation(), this._dots!.pick(p.id))}></i>`,
              )}</span
            >`
          : nothing}
      </button>`;
    };
    return html`${c.fade && !c.inline && !side && !this._top() && !preview ? html`<div class="fade" style="--fade-h:${fadeH}px"></div>` : nothing}${own.map(
      (items) =>
        html`<nav class="dock ${cols && items.length > cols ? "rows" : ""} ${c.bare ? "bare" : ""} ${side ? "col" : ""}" style=${cols ? `grid-template-columns:repeat(${cols}, 1fr)` : `--dock-gaps:${caps.length - 1};--dock-share:${items.length / c.items!.length}`}><div class="strip">
          <div class="goo"><i class="pill">${this._pillMat()}</i><i class="drop">${this._pillMat()}</i></div>
          ${items.map(btn)}
        </div></nav>`,
    )}${tabs.map((t) => this._tabsCap(t))}${this._status()}<svg class="defs" aria-hidden="true">
        <filter id="dock-goo" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="b" />
          <feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" />
        </filter>
      </svg>`;
  }

  static override styles = [
    GlassElement.styles,
    materials,
    css`
      /* fixed to the screen, but within the dashboard's own box (--glass-view-l / -r: what HA's sidebar
         and anything else beside it take – set by glass-dashboard) */
      :host {
        position: fixed;
        left: calc(50% + (var(--glass-view-l, 0px) - var(--glass-view-r, 0px)) / 2);
        bottom: calc(var(--glass-dock-bottom, 6px) + env(safe-area-inset-bottom, 0px));
        transform: translateX(-50%);
        z-index: 5;
        display: block;
      }
      /* more capsules (break): side by side, or one under another at the side */
      :host {
        gap: 12px;
      }
      :host(:not([inline])) {
        display: flex;
        align-items: center;
      }
      :host([inline]) {
        position: static;
        transform: none;
        margin-top: auto;
      }
      /* in a pop-up's header (a phone): the header's row, as wide as it leaves beside the close button */
      :host([in-header]) {
        position: static;
        transform: none;
        flex: 1 1 auto;
        min-width: 0;
        padding: 0;
      }
      :host([in-header]) nav.dock {
        flex: 1 1 auto;
        width: 100%;
        max-width: none;
        margin: 0;
        box-sizing: border-box;
      }
      :host([in-header]) nav.dock .btn {
        flex: 1 1 0;
        min-width: 0;
        /* as tall as the header's bar (and its close button), its buttons as far in from each end */
        height: calc(var(--h, 56px) - 10px);
      }
      /* a narrow phone: the names share what is left – less room round them, smaller, cut short last */
      :host([in-header]) {
        container-type: inline-size;
      }
      :host([in-header]) nav.dock .btn.lab {
        padding: 0 6px;
        overflow: hidden;
        justify-content: center;
        text-align: center;
      }
      /* many choices (a home's rooms): their names whole, the row scrolls */
      :host([in-header]) nav.dock.many .btn.lab {
        flex: 1 0 auto;
        padding: 0 12px;
      }
      :host([in-header]) nav.dock .btn.lab .name {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      @container (max-width: 240px) {
        :host([in-header]) nav.dock .btn.lab {
          padding: 0 3px;
        }
        :host([in-header]) nav.dock .btn.lab .name {
          font-size: 12.5px;
        }
      }
      /* the status capsule: as tall as the buttons' capsule, its card's one item in it; it stays put
         while the buttons beside it scroll */
      .stat {
        flex: none;
        align-self: stretch;
        display: flex;
        align-items: center;
        box-sizing: border-box;
        padding: 0 var(--glass-dock-status-padding, 12px);
        border-radius: 999px;
        color: var(--glass-dock-ink-dark, rgba(28, 28, 30, 0.85));
        min-width: 0;
      }
      .stat.alone {
        padding: 0;
      }
      :host([dark]) .stat {
        color: #fff;
      }
      .stat > * {
        --g-text: currentColor;
      }
      /* a highlight of its own material: its inner layer paints it */
      :host([pill-mat]) .goo .pill,
      :host([pill-mat]) .goo .drop {
        background: none;
        box-shadow: none;
      }
      :host([pill-mat]:not([pill-light])) .btn.btn.on {
        color: #fff;
      }
      .pm {
        position: absolute;
        inset: 0;
        border-radius: inherit;
      }
      :host([pill-light]) .btn.btn.on {
        color: var(--glass-home-text, #1c1c1e);
      }
      :host([pill-light]) .btn.on ha-icon {
        filter: none;
      }
      /* in a header: on the header's own glass (its bar's material, on this element) – the items in its ink */
      :host([in-header]) {
        border-radius: 999px;
      }
      :host([in-header]) .btn:not(.on) {
        color: var(--glass-home-text, #1c1c1e);
      }
      :host([in-header]) .btn:not(.on) ha-icon {
        filter: none;
      }
      :host([in-header][dark]) .btn:not(.on) {
        color: #fff;
      }
      /* the pop-up's icon in the dock's glass: as wide as the buttons are tall, before them */
      :host([in-header]) .lead {
        flex: none;
        width: calc(var(--h, 56px) - 10px);
        height: calc(var(--h, 56px) - 10px);
        display: grid;
        place-items: center;
        color: var(--glass-home-text, #1c1c1e);
        --mdc-icon-size: 22px;
      }
      :host([dark][in-header]) .lead {
        color: #fff;
      }
      /* top: the same row at the screen's top edge (below HA's header, if it shows) */
      :host([top]) {
        bottom: auto;
        top: calc(var(--glass-dock-top, 8px) + var(--glass-view-t, 0px) + env(safe-area-inset-top, 0px));
      }
      :host([top]) nav.dock,
      :host([top]) .stat {
        transition:
          opacity 0.25s ease,
          transform 0.3s ease;
      }
      :host([away]) {
        pointer-events: none;
      }
      :host([away]) nav.dock,
      :host([away]) .stat,
      :host([lent-hidden]) .stat {
        opacity: 0;
        transform: translateY(-24px);
        pointer-events: none;
      }
      /* side: a column at the screen's left or right edge, centred on it */
      :host([side]) {
        bottom: auto;
        top: 50%;
        transform: translateY(-50%);
        flex-direction: column;
      }
      :host([side="left"]) {
        left: calc(var(--glass-view-l, 0px) + var(--glass-dock-side, 10px) + env(safe-area-inset-left, 0px));
      }
      :host([side="right"]) {
        left: auto;
        right: calc(var(--glass-view-r, 0px) + var(--glass-dock-side, 10px) + env(safe-area-inset-right, 0px));
      }
      .dock.col {
        flex-direction: column;
      }
      .defs {
        position: absolute;
        width: 0;
        height: 0;
        overflow: hidden;
      }
      .dock {
        position: relative;
        isolation: isolate;
        display: flex;
        --dock-btn: var(--glass-dock-button, 52px);
        gap: 6px;
        --dock-pad: var(--glass-dock-padding, 7px);
        padding: var(--dock-pad);
        border-radius: 999px;
        --glass-liquid-squircle: 0;
        /* more lens than the panels: it floats above everything */
        --glass-liquid-edge-intensity: 0.14;
        --glass-liquid-rim-intensity: 0.1;
        --glass-liquid-edge-distance: 0.2;
        /* a hint of colour at the rims, not a rainbow */
        --glass-liquid-dispersion: 0.15;
        /* clear glass: little milk, a quiet highlight and rim */
        --glass-liquid-tint: 0.1;
        --glass-liquid-specular: 0.15;
        --glass-liquid-rim-light: 0.3;
        background: var(--glass-dock-surface, linear-gradient(180deg, rgba(255, 255, 255, 0.5), rgba(255, 255, 255, 0.34)));
        -webkit-backdrop-filter: blur(calc(16px * var(--glass-blur-scale, 1))) saturate(170%);
        backdrop-filter: blur(calc(16px * var(--glass-blur-scale, 1))) saturate(170%);
        box-shadow:
          0 12px 32px rgba(0, 0, 0, 0.16),
          0 2px 6px rgba(0, 0, 0, 0.08);
      }
      /* the buttons' strip: in a column or a panel only its buttons count… */
      .strip {
        display: contents;
      }
      /* …in a row it fills the capsule, whose glass stays put while the strip scrolls in it, cut by its round ends */
      :host(:not([inline]):not([side])) nav.dock {
        padding: 0;
        min-width: 0;
      }
      :host(:not([inline]):not([side])) .strip {
        position: relative;
        display: flex;
        flex: 1 1 auto;
        min-width: 0;
        gap: inherit;
        padding: var(--dock-pad);
        border-radius: inherit;
        scrollbar-width: none;
        overscroll-behavior-x: contain;
        -webkit-user-select: none;
        user-select: none;
        -webkit-touch-callout: none;
      }
      .strip::-webkit-scrollbar {
        display: none;
      }
      .strip .btn {
        flex: none;
      }
      /* more buttons than fit: an end with more of them fades – the buttons only, not the glass */
      :host(:not([inline]):not([side])) .strip.over {
        overflow-x: auto;
        overflow-y: hidden;
        --strip-mask: linear-gradient(
          90deg,
          transparent calc(var(--fade-l, 0px) * 0.2),
          #000 var(--fade-l, 0px),
          #000 calc(100% - var(--fade-r, 0px)),
          transparent calc(100% - var(--fade-r, 0px) * 0.2)
        );
        -webkit-mask-image: var(--strip-mask);
        mask-image: var(--strip-mask);
      }
      .strip.over .goo {
        width: var(--strip-w, auto);
      }
      /* a floating row is never wider than the screen less 16 px a side */
      :host(:not([inline]):not([side]):not([in-header]):not([scroll]):not([fade]):not([stretch])) {
        width: max-content;
        max-width: var(--dock-max, calc(100vw - var(--glass-view-l, 0px) - var(--glass-view-r, 0px) - 32px));
      }
      :host([fade]:not([scroll]):not([stretch])) {
        padding: 0 16px;
        box-sizing: border-box;
      }
      /* the highlight held: a little larger, it lies under the pointer */
      .pill {
        scale: 1;
      }
      .dock.held .pill {
        scale: 1.07;
      }
      .dock.held .btn {
        cursor: grabbing;
        transform: none;
      }
      /* the highlight's layer: gooey while it divides (the drop and the old one blur into one) */
      .goo {
        position: absolute;
        inset: 0;
        z-index: 0;
        pointer-events: none;
      }
      .dock.dividing .goo {
        filter: url(#dock-goo);
      }
      .dock.dividing .goo .pm {
        visibility: hidden;
      }
      .pill,
      .drop {
        position: absolute;
        height: var(--dock-btn);
        border-radius: 999px;
        /* a dark selected segment, as the alarm's mode switch */
        background:
          linear-gradient(180deg, rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0) 60%),
          var(--glass-dock-active, rgba(40, 44, 52, 0.78));
        box-shadow:
          0 2px 8px rgba(0, 0, 0, 0.18),
          inset 0 0.5px 0 rgba(255, 255, 255, 0.25);
        opacity: 0;
        transform-origin: center;
        transition:
          opacity 0.25s,
          scale 0.2s ease;
        pointer-events: none;
      }
      .pill.show {
        opacity: 1;
      }
      .drop {
        opacity: 0;
        transition: none;
        box-shadow: none;
      }
      .dock.dividing .drop {
        opacity: 1;
      }
      /* the important messages waiting (a stuck mower): their number on the button */
      .badge {
        position: absolute;
        top: 2px;
        right: 2px;
        min-width: 18px;
        height: 18px;
        padding: 0 5px;
        box-sizing: border-box;
        border-radius: 999px;
        background: var(--glass-color-red, #ff453a);
        color: #fff;
        font-size: 11px;
        font-weight: 700;
        line-height: 18px;
        text-align: center;
        pointer-events: none;
        z-index: 2;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25);
      }
      /* only that something waits: a small mark, no number */
      .badge.dot {
        min-width: 10px;
        width: 10px;
        height: 10px;
        padding: 0;
        top: 5px;
        right: 5px;
      }
      /* how many are on behind a tab: not a warning */
      .badge.count {
        background: #f5a300;
        color: #1c1c1e;
      }
      /* a tab without an icon: its short word */
      .mark {
        max-width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: calc(17px * var(--dock-k, 1));
        font-weight: 600;
        line-height: 1.15;
      }
      /* a material picked for it: its glass, the colour tints it; the number readable on it */
      .badge.mat {
        color: var(--g-text);
      }
      /* side: the button's name in a small glass tip beside it, on hover (a mouse) or focus */
      .btn[data-tip]::after {
        content: attr(data-tip);
        position: absolute;
        top: 50%;
        left: calc(100% + 14px);
        transform: translate(-4px, -50%);
        padding: 6px 11px;
        border-radius: 10px;
        white-space: nowrap;
        font: 500 13px/1.2 var(--g-font, inherit);
        color: #fff;
        background: rgba(30, 32, 38, 0.72);
        -webkit-backdrop-filter: blur(12px) saturate(160%);
        backdrop-filter: blur(12px) saturate(160%);
        box-shadow: 0 6px 18px rgba(0, 0, 0, 0.2);
        opacity: 0;
        pointer-events: none;
        transition:
          opacity 0.18s,
          transform 0.18s;
      }
      :host([side="right"]) .btn[data-tip]::after {
        left: auto;
        right: calc(100% + 14px);
        transform: translate(4px, -50%);
      }
      @media (hover: hover) {
        .btn[data-tip]:hover::after {
          opacity: 1;
          transform: translate(0, -50%);
        }
      }
      .btn[data-tip]:focus-visible::after {
        opacity: 1;
        transform: translate(0, -50%);
      }
      :host([inline]) .dock {
        display: grid;
        justify-items: center;
        --glass-dock-icon: var(--glass-dock-inline-icon, #fff);
      }
      .dock.rows {
        border-radius: 26px;
        padding: 8px;
        row-gap: 6px;
      }
      /* scroll: across the whole width, swiped sideways; the ends fade out to show there is more */
      /* fade: no transform on the host (it would trap the fixed wallpaper copy); centred by flex instead */
      :host([fade]) {
        left: var(--glass-view-l, 0px);
        right: var(--glass-view-r, 0px);
        transform: none;
        display: flex;
        justify-content: center;
        pointer-events: none;
      }
      :host([fade]) .dock {
        pointer-events: auto;
      }
      .fade {
        position: fixed;
        inset: 0 var(--glass-view-r, 0px) 0 var(--glass-view-l, 0px);
        z-index: -1;
        pointer-events: none;
        background-size: cover;
        background-position: center;
        -webkit-mask-image: linear-gradient(to bottom, transparent calc(100% - var(--fade-h)), #000 calc(100% - var(--fade-h) * 0.35));
        mask-image: linear-gradient(to bottom, transparent calc(100% - var(--fade-h)), #000 calc(100% - var(--fade-h) * 0.35));
      }
      :host([scroll]) {
        left: var(--glass-view-l, 0px);
        right: var(--glass-view-r, 0px);
        transform: none;
        /* its capsule's round ends clear of the screen's edges – as far in as a phone's tab bar */
        padding: 0 var(--glass-dock-scroll-inset, 16px);
        box-sizing: border-box;
      }
      :host([scroll]) .dock {
        flex: 1;
        min-width: 0;
      }
      /* a scrolling dock holding a pop-up's few choices (its periods, cameras), or at a phone's top: a capsule
         as wide as its buttons, in the middle – scrolling only when they don't fit */
      :host([scroll][top]) .dock,
      :host([scroll]) .dock.lent:not(.many) {
        flex: 0 1 auto;
        margin: 0 auto;
      }
      :host nav.dock {
        transition:
          opacity 0.25s ease,
          transform 0.3s ease;
      }
      :host([lent-hidden]) nav.dock {
        opacity: 0;
        transform: translateY(16px);
        pointer-events: none;
      }
      :host([lent-hidden]) .fade {
        opacity: 0;
      }
      /* a pop-up's many choices: no wider than the screen, the rest scrolls */
      .dock.lent.many {
        max-width: calc(100vw - var(--glass-view-l, 0px) - var(--glass-view-r, 0px) - 48px);
      }
      .dock.bare {
        background: none;
        -webkit-backdrop-filter: none;
        backdrop-filter: none;
        box-shadow: none;
      }
      .dock.lg-on {
        background: none;
        -webkit-backdrop-filter: none !important;
        backdrop-filter: none !important;
      }
      canvas.lg {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        border-radius: inherit;
        z-index: -1;
        pointer-events: none;
      }
      /* the shadow of a capsule on its way out of the dock */
      .lift {
        position: absolute;
        z-index: -2;
        border-radius: 999px;
        pointer-events: none;
      }
      .btn {
        position: relative;
        z-index: 1;
        width: var(--dock-btn);
        height: var(--dock-btn);
        display: grid;
        place-items: center;
        padding: 0;
        border: 0;
        border-radius: 50%;
        background: none;
        color: var(--glass-dock-icon, #fff);
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        transition:
          transform 0.15s,
          color 0.4s ease;
      }
      /* no colour of its own (--glass-dock-icon): the buttons not open as the wallpaper behind the
         capsule – dark over a light one, white over a dark one, all fading over together */
      .dock[data-ink="dark"] .btn:not(.on) {
        color: var(--glass-dock-ink-dark, rgba(28, 28, 30, 0.78));
      }
      .dock[data-ink="dark"] .btn:not(.on) ha-icon {
        filter: none;
      }
      .dock[data-ink="light"] .btn:not(.on) {
        color: var(--glass-dock-ink-light, rgba(255, 255, 255, 0.94));
      }
      .btn ha-icon {
        --mdc-icon-size: calc(25px * var(--dock-k, 1));
        display: flex;
        /* white icons on light glass, as on the room tiles' capsules */
        filter: var(--g-icon-shadow, drop-shadow(0 1px 2px rgba(0, 0, 0, 0.35)));
      }
      /* dot: only a small white dot under the icon; it slides over like the pill */
      :host([dot]) .pill {
        background: none;
        box-shadow: none;
      }
      :host([dot]) .pill::after {
        content: "";
        position: absolute;
        left: 50%;
        bottom: -1px;
        width: 5px;
        height: 5px;
        margin-left: -2.5px;
        border-radius: 50%;
        background: #fff;
        box-shadow: 0 0 3px rgba(0, 0, 0, 0.25);
      }
      /* the open pop-up: a white icon on the dark segment */
      .btn.on {
        color: #fff;
      }
      /* at the side: the dashboard's accent under the open one, if it has one */
      :host([side]) .pill,
      :host([side]) .drop,
      :host([accent]) .pill,
      :host([accent]) .drop {
        background:
          linear-gradient(180deg, rgba(255, 255, 255, 0.14), rgba(255, 255, 255, 0) 60%),
          var(--glass-accent, var(--glass-dock-active, rgba(40, 44, 52, 0.78)));
      }
      /* light: a white segment, the open one's icon and name dark */
      :host([light]) .pill,
      :host([light]) .drop {
        background: var(--glass-dock-active-light, rgba(255, 255, 255, 0.94));
        box-shadow:
          0 2px 10px rgba(0, 0, 0, 0.12),
          inset 0 0.5px 0 rgba(255, 255, 255, 0.9);
      }
      :host([light]) .btn.on {
        color: var(--glass-dock-active-text, #1c1c1e);
      }
      :host([light]) .btn.on ha-icon {
        filter: none;
      }
      /* by night the white segment would glare: a soft lit glass, the open one white */
      :host([light][dark]) .pill,
      :host([light][dark]) .drop {
        background: var(--glass-dock-active-light-night, rgba(255, 255, 255, 0.2));
        box-shadow:
          0 2px 10px rgba(0, 0, 0, 0.2),
          inset 0 0.5px 0 rgba(255, 255, 255, 0.3);
      }
      :host([light][dark]) .btn.on {
        color: var(--glass-dock-active-text-night, #fff);
      }
      /* labels: the name beside the icon, the button as wide as both */
      /* the room picked, with a paged panel: its pages as dots under the name (beside the button at the side) */
      .pdots {
        position: absolute;
        left: 50%;
        bottom: 3px;
        transform: translateX(-50%);
        display: flex;
        gap: 3px;
        pointer-events: auto;
      }
      .pdots i {
        width: 4px;
        height: 4px;
        border-radius: 2px;
        background: currentColor;
        opacity: 0.35;
        transition:
          width 0.25s ease,
          opacity 0.25s ease;
      }
      .pdots i.on {
        width: 10px;
        opacity: 0.9;
      }
      :host([side]) .pdots {
        left: auto;
        right: 2px;
        bottom: auto;
        top: 50%;
        transform: translateY(-50%);
        flex-direction: column;
      }
      :host([side]) .pdots i.on {
        width: 4px;
        height: 10px;
      }
      .btn.lab {
        width: auto;
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 0 20px 0 16px;
        border-radius: 999px;
      }
      .btn.lab:not(:has(ha-icon)) {
        padding: 0 22px;
      }
      .btn.lab .name {
        font-size: max(11px, calc(15px * var(--dock-k, 1)));
        font-weight: 500;
        white-space: nowrap;
      }
      .btn:active {
        transform: scale(0.92);
      }
      /* live glass (a phone's, over the cards): the same clear liquid glass as the WebGL one – no milk,
         the lens bends what lies under it, a lit rim and a soft shadow round it */
      :host([live]) .dock:not(.bare) {
        background: var(--glass-dock-surface-live, linear-gradient(180deg, rgba(255, 255, 255, 0.16), rgba(255, 255, 255, 0.06)));
        --glass-liquid-blur: 2.5px;
        --glass-liquid-saturate: 170%;
        --glass-liquid-brightness: 1.04;
        box-shadow:
          inset 0 1px 0.5px rgba(255, 255, 255, 0.7),
          inset 0 -1px 1px rgba(255, 255, 255, 0.22),
          inset 0 0 0 0.5px rgba(255, 255, 255, 0.35),
          0 10px 28px rgba(0, 0, 0, 0.16),
          0 2px 6px rgba(0, 0, 0, 0.08);
      }
      :host([live][dark]) .dock:not(.bare) {
        background: var(--glass-dock-surface-live-night, linear-gradient(180deg, rgba(40, 42, 50, 0.34), rgba(24, 26, 32, 0.42)));
        box-shadow:
          inset 0 1px 0.5px rgba(255, 255, 255, 0.28),
          inset 0 0 0 0.5px rgba(255, 255, 255, 0.14),
          0 10px 28px rgba(0, 0, 0, 0.3);
      }
      /* stretch: the screen's width less 16 px a side, the buttons sharing it (more than fit: they scroll) */
      :host([stretch][stretch]) {
        left: calc(var(--glass-view-l, 0px) + var(--glass-dock-inset, 16px));
        right: calc(var(--glass-view-r, 0px) + var(--glass-dock-inset, 16px));
        transform: none;
        padding: 0;
      }
      :host([stretch][stretch]) nav.dock {
        flex: 1 1 auto;
        min-width: 0;
        max-width: none;
        margin: 0;
      }
      /* status_place: edge – the buttons in the middle, the status capsule at the right edge, as high as they are */
      :host([edge][edge]:not([stretch])) {
        left: calc(var(--glass-view-l, 0px) + var(--glass-dock-edge, 16px));
        right: calc(var(--glass-view-r, 0px) + var(--glass-dock-edge, 16px));
        /* against the dashboard's own rule for its bars (fit-content) */
        width: calc(100vw - var(--glass-view-l, 0px) - var(--glass-view-r, 0px) - 2 * var(--glass-dock-edge, 16px)) !important;
        max-width: none !important;
        transform: none;
        justify-content: center;
        pointer-events: none;
      }
      :host([edge]:not([stretch])) > *,
      :host([edge]:not([stretch])) nav.dock,
      :host([edge]:not([stretch])) .stat {
        pointer-events: auto;
      }
      :host([edge]:not([stretch])) .stat {
        position: absolute;
        top: 0;
        bottom: 0;
        right: 0;
      }
      :host([stretch]) nav.dock .btn {
        flex: 1 0 var(--dock-btn);
      }
      /* compact: the small variant – smaller buttons; with labels the name small under the icon */
      /* a phone's docks (its tab bar, its rooms): never wider than the screen less 16 px a side – the two alike */
      :host([compact]) nav.dock {
        max-width: calc(100vw - var(--glass-view-l, 0px) - var(--glass-view-r, 0px) - 32px);
        box-sizing: border-box;
      }
      :host([compact]) .dock {
        --dock-btn: var(--glass-dock-compact-button, 44px);
        gap: 2px;
        --dock-pad: var(--glass-dock-compact-padding, 5px);
      }
      :host([compact]) .btn ha-icon {
        --mdc-icon-size: calc(22px * var(--dock-k, 1));
      }
      :host([compact]) .btn.lab {
        padding: 0 14px 0 11px;
        gap: 6px;
      }
      :host([compact]) .btn.lab .name {
        font-size: max(11px, calc(13.5px * var(--dock-k, 1)));
      }
      :host([stack]) .dock {
        --dock-btn: var(--glass-dock-compact-button, 50px);
      }
      :host([stack]) .btn.lab {
        flex-direction: column;
        justify-content: center;
        gap: 2px;
        min-width: 56px;
        padding: 0 8px;
      }
      /* more of them than the screen's width holds at 56 px (six on a small phone): narrower, all of them in view */
      :host([stack]:not([scroll])) .btn.lab {
        flex: 0 1 auto;
        width: 56px;
        /* …down to a finger's width: more still scroll */
        min-width: 44px;
        padding: 0 3px;
      }
      :host([stack]:not([scroll])) .btn.lab .name {
        max-width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      :host([stack]) .btn.lab ha-icon {
        --mdc-icon-size: calc(21px * var(--dock-k, 1));
      }
      :host([stack]) .btn.lab .name {
        font-size: max(9px, calc(10.5px * var(--dock-k, 1)));
        font-weight: 600;
        line-height: 1.1;
      }
      /* size: the capsule that thick, its buttons what its padding leaves */
      :host([sized]) .dock {
        --dock-btn: calc(var(--dock-size) - 2 * var(--dock-pad));
      }
      /* length: the capsules (each by its number of buttons) that long together, the buttons spread over them –
         not lent to a pop-up, nor shrunk: then as wide as what they hold */
      :host([long]:not([side]):not([mini])) nav.dock:not(.lent, .tabs) {
        width: calc((var(--dock-len) - var(--dock-gaps, 0) * 12px) * var(--dock-share, 1));
      }
      :host([long]:not([side]):not([scroll]):not([mini])) nav.dock:not(.lent) .btn {
        flex-grow: 1;
        justify-content: center;
      }
      :host([long][side]) nav.dock:not(.tabs) {
        box-sizing: border-box;
        height: calc((var(--dock-len) - var(--dock-gaps, 0) * 12px) * var(--dock-share, 1));
        min-height: max-content;
        justify-content: space-around;
      }
      /* the small tab bar: the open one on the dashboard's accent, as the side dock it stands in for */
      :host([compact]:not([light]):not([dot])) .pill,
      :host([compact]:not([light]):not([dot])) .drop {
        background:
          linear-gradient(180deg, rgba(255, 255, 255, 0.14), rgba(255, 255, 255, 0) 60%),
          var(--glass-accent, var(--glass-dock-active, rgba(40, 44, 52, 0.78)));
      }
      /* collapse: shrunk to the open button – smaller, its name and pages still there */
      /* small names under short words: each tab as wide as its name */
      :host([stack]) nav.dock.tabs .btn.lab {
        width: auto;
        min-width: var(--dock-btn);
        padding: 0 10px;
      }
      :host([stack]) nav.dock.tabs .btn.lab .name {
        max-width: none;
      }
      /* the picked tab alone: a round button beside the dock, stretched or not */
      :host(:not([side])) nav.dock.tabs.one,
      :host(:not([side])) nav.dock.tabs.one .btn {
        flex: none;
      }
      :host(:not([side])) nav.dock.tabs.one {
        width: auto;
      }
      :host(:not([side])) nav.dock.tabs.one .btn:not(.lab) {
        width: var(--dock-btn);
        min-width: 0;
        padding: 0;
      }
      :host([mini]) nav.tabs {
        display: none;
      }
      :host([mini]) .btn:not(.keep) {
        display: none;
      }
      :host([mini]) .dock {
        --dock-btn: min(var(--glass-dock-mini-button, 38px), calc(var(--dock-size, 100px) - 2 * var(--glass-dock-mini-padding, 4px)));
        --dock-k: 1;
        --dock-pad: var(--glass-dock-mini-padding, 4px);
      }
      :host([mini]) .btn ha-icon {
        --mdc-icon-size: 20px;
      }
      :host([mini]) .btn.lab {
        padding: 0 16px 0 13px;
      }
      :host([mini]) .btn.lab:not(:has(ha-icon)) {
        padding: 0 18px;
      }
      :host([mini]) .btn.lab .name {
        font-size: 13.5px;
      }
      :host([mini]) .pdots {
        bottom: 2px;
      }
    `,
  ];
}

registerCard("glass-dock", GlassDock, {
  name: "Glass – dock",
  description: "Navigation buttons on one liquid glass capsule at the bottom.",
});

/** A shrunk dock's height (its button and padding). */
const MINI_H = 46;

/** Lightness of the wallpaper behind a capsule above which its buttons turn dark. */
const INK_DARK = 0.6;

/** A CSS rgb()/rgba() colour as its opaque rgb() and its alpha. */
/** The last header dock's lit choice (cards/popup-header): the next pop-up's header springs from it. */
let handoff: { key: string; i: number; t: number } | undefined;

function opaque(css: string): { rgb: string; a: number } | undefined {
  const n = css.match(/[\d.]+/g)?.map(Number);
  if (!n || n.length < 3) return undefined;
  return { rgb: `rgb(${n[0]}, ${n[1]}, ${n[2]})`, a: n[3] ?? 1 };
}
