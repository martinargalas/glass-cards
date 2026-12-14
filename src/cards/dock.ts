import { css, html, nothing, type PropertyValues } from "lit";
import { cssColor } from "../core/colors";
import { GlassElement } from "../core/glass-element";
import type { ActionConfig, BaseCardConfig } from "../core/types";
import { registerCard } from "../core/registry";
import { makeEditor } from "../editor/editor";
import { dockSpec } from "../editor/specs";
import { LiquidController } from "../core/liquid";
import { lightnessBehind, registerJob, wallpaperElement } from "../core/liquid-gl";
import { runAction } from "../core/actions";
import { DOCK_PARTS } from "../core/card-parts";
import { getSelected, onAnySelected, setDefault, setSelected } from "../core/select";
import { claimIndicator, goPage, nextPage, onPages, pageScope, pages } from "../core/pages";
import { inIntro, inStudio, reducedMotion } from "../core/motion";
import { dockLoan, onDockLoan, type DockLoan } from "../core/dock-lend";
import { popupOfHash } from "../core/popup-hashes";
import { badgeCount, badgeSources, notesEntities, onBadgeSources, type NotesSource } from "../core/notes";
import { materials, matTint } from "../core/materials";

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
 * The button of the open pop-up (its hash) is highlighted.
 *
 *   inline: true     # in a panel (the side column) instead of floating at the bottom (or side: inline)
 *   columns: 5       # inline: buttons per row; more rows make one rounded panel
 *   align: main      # floating: centred under this dashboard area instead of the screen
 *   bare: true       # icons only, no glass capsule
 *   scroll: true     # the full width, swiped sideways when the buttons don't fit (phones)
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
  inline?: boolean;
  columns?: number;
  indicator?: "pill" | "light" | "dot";
  /** the names beside the icons (at the bottom or inline; at the side they are tips) */
  labels?: boolean;
  /** with labels: false hides the icons – the names alone (`icons:` is their look, as on every card) */
  show_icons?: boolean;
  /** at the screen's bottom (default), a column at its left or right edge, or `inline` (in a panel) */
  side?: "bottom" | "left" | "right" | "inline";
  align?: string;
  bare?: boolean;
  scroll?: boolean;
  fade?: boolean | number;
  /** at the bottom: after this many seconds untouched it shrinks to the picked button alone (its name, its pages) – a tap opens it again */
  collapse?: number;
}

class GlassDock extends GlassElement<DockConfig> {
  static override parts = DOCK_PARTS;
  static override properties = { ...GlassElement.properties, _hash: { state: true }, _picked: { state: true }, _mini: { state: true }, _loan: { state: true } };
  /** lent to an open pop-up (core/dock-lend): its choices instead of the dock's own buttons */
  declare _loan?: DockLoan;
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
    new LiquidController(this, ".dock:not(.bare)", undefined, undefined, () => wallpaperElement());
  }

  static getConfigElement() {
    return makeEditor(dockSpec);
  }

  static getStubConfig() {
    return { items: [{ icon: "mdi:lightbulb-group", link: "#lights" }] };
  }

  protected override validateConfig(c: DockConfig) {
    if (!Array.isArray(c.items) || !c.items.length) throw new Error("`items` must list at least one button");
    // `side: inline` is the editor's way of saying `inline: true`
    if (c.side === "inline") c = { ...c, side: undefined, inline: true };
    const first = c.group ? c.items?.find((it) => it.id)?.id : undefined;
    if (c.group && first) setDefault(c.group, first);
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
    const from = side === "left" ? "translateX(-40px)" : side === "right" ? "translateX(40px)" : "translateY(50px)";
    const at = side ? 200 : 500;
    this.shadowRoot?.querySelectorAll<HTMLElement>("nav.dock").forEach((nav, i) =>
      nav.animate([{ opacity: 0, transform: from }, { opacity: 1, transform: "none" }], { duration: 850, delay: at + i * 100, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "backwards" }),
    );
    const btns = [...(this.shadowRoot?.querySelectorAll<HTMLElement>(".btn") ?? [])];
    const pop = (el: HTMLElement, i: number) =>
      el.animate([{ opacity: 0, transform: "scale(0.5)" }, { opacity: 1, transform: "none" }], { duration: 500, delay: at + 150 + i * 40, easing: "cubic-bezier(0.34, 1.9, 0.64, 1)", fill: "backwards" });
    btns.forEach((b, i) => pop(b, i));
    // the highlight pops up with its button – not there ahead of it while the buttons come
    this.shadowRoot?.querySelectorAll<HTMLElement>("nav.dock").forEach((nav) => {
      const pill = nav.querySelector<HTMLElement>(".pill");
      const on = btns.findIndex((b) => b.classList.contains("on") && nav.contains(b));
      if (pill && on >= 0) pop(pill, on);
    });
  }

  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    this.toggleAttribute("inline", !!this._config?.inline);
    const side = this._side();
    if (side) this.setAttribute("side", side);
    else this.removeAttribute("side");
    this.toggleAttribute("dot", this._config?.indicator === "dot");
    this.toggleAttribute("light", this._config?.indicator === "light");
    // scroll and fade belong to a dock at the bottom: at a side (or in a panel) they would stretch it across the screen
    this.toggleAttribute("scroll", !!this._config?.scroll && !this._config?.inline && !side);
    this.toggleAttribute("fade", !!this._config?.fade && !this._config?.inline && !side);
    if (changed.has("_config" as any)) this._arm();
    if (changed.has("_mini" as any) && changed.get("_mini" as any) !== undefined) {
      this.toggleAttribute("mini", this._mini);
      // the highlight set again under the button where it now stands; the capsule eases into its new size
      this._pillAt.clear();
      this.shadowRoot
        ?.querySelectorAll<HTMLElement>("nav.dock")
        .forEach((nav) => nav.animate([{ opacity: 0.4, transform: "scale(0.92)" }, { opacity: 1, transform: "none" }], { duration: 320, easing: "cubic-bezier(0.34, 1.4, 0.64, 1)" }));
    }
    this._copyWallpaper();
    if (changed.has("_loan" as any)) void this._springLoan();
    // the open one in view
    if ((changed.has("_hash" as any) || changed.has("_picked" as any)) && this._config?.scroll)
      this.shadowRoot?.querySelector<HTMLElement>(".btn.on")?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
    if (changed.has("_config" as any) || !this._ro) this._align();
    this._movePill();
    this._inkAuto = !getComputedStyle(this).getPropertyValue("--glass-dock-icon").trim();
    this._ink();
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
    if (!root) return;
    const navs = [...root.querySelectorAll<HTMLElement>("nav.dock")];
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
      const prev = this._pillAt.get(n);
      if (i === prev) return;
      this._pillAt.set(n, i);
      if (i < 0) {
        pill.classList.remove("show");
        return;
      }
      const to = btns[i];
      const place = (b: HTMLElement) => ({ left: `${b.offsetLeft}px`, top: `${b.offsetTop}px`, width: `${b.offsetWidth}px`, height: `${b.offsetHeight}px` });
      const shown = pill.classList.contains("show");
      if (!shown || prev === undefined || prev < 0 || reducedMotion()) {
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
      const solid = opaque(getComputedStyle(pill).backgroundColor);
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
          if (this._pillAt.get(n) !== i) return;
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
    return !!c && Number(c.collapse) > 0 && !c.inline && !this._side() && !preview && !inStudio(this);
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
    return top + h - MINI_H;
  }

  private _onNav = () => {
    this._hash = location.hash;
  };

  /** Lent or given back: only a floating dock at the bottom takes a loan (not one at a side or in a panel). */
  private _onLoan = () => {
    const c = this._config;
    const preview = (this.parentNode as Element | null)?.classList?.contains("pv-bar");
    // the studio's preview takes only the studio's loans (a pop-up it shows), the dashboard only its own
    const l = dockLoan();
    const next = c && !c.inline && !this._side() && (l?.studio ? inStudio(this) : !preview && !inStudio(this)) ? l : undefined;
    if (next === this._loan) return;
    this._fromW = this.shadowRoot?.querySelector<HTMLElement>("nav.dock")?.getBoundingClientRect().width;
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
    root.querySelectorAll<HTMLElement>(".dock:not(.bare)").forEach((nav) => {
      if (!this._inkAuto) return nav.removeAttribute("data-ink");
      const raw = lightnessBehind(nav, undefined, 24);
      if (raw === undefined) return;
      const L = raw * k;
      // a step either side, so it doesn't flip to and fro while scrolling over the edge
      const ink = (nav.dataset.ink === "dark" ? L > INK_DARK - 0.04 : L > INK_DARK + 0.04) ? "dark" : "light";
      if (nav.dataset.ink !== ink) nav.dataset.ink = ink;
    });
  };

  override connectedCallback() {
    super.connectedCallback();
    this._offInk = registerJob(this._ink);
    // a pop-up with a notifications card came (or changed): its button's badge, its entities watched
    this._offBadges = onBadgeSources(() => this._rawConfig && this.setConfig(this._rawConfig));
    window.addEventListener("location-changed", this._onNav);
    window.addEventListener("popstate", this._onNav);
    window.addEventListener("hashchange", this._onNav);
    this._unsel = onAnySelected(this._onPick);
    this._unloan = onDockLoan(this._onLoan);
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
      return;
    }
    const root = this.getRootNode() as ShadowRoot;
    const area = root.host?.shadowRoot?.querySelector<HTMLElement>(`section.area[style*="grid-area:${name}"]`);
    if (!area) return void setTimeout(() => this.isConnected && this._align(), 500);
    const side = this._side();
    const place = () => {
      const r = area.getBoundingClientRect();
      if (side && r.height) this.style.top = `${r.top + r.height / 2}px`;
      else if (!side && r.width) this.style.left = `${r.left + r.width / 2}px`;
    };
    this._ro = new ResizeObserver(place);
    this._ro.observe(area);
    place();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this._offInk?.();
    this._offBadges?.();
    this._ro?.disconnect();
    clearTimeout(this._fadeTimer);
    window.removeEventListener("location-changed", this._onNav);
    window.removeEventListener("popstate", this._onNav);
    window.removeEventListener("hashchange", this._onNav);
    this._unsel?.();
    this._unloan?.();
    this._unlit?.();
    this._unloan = this._unlit = undefined;
    this._loan = undefined;
    clearTimeout(this._miniTimer);
    this._unindicate?.();
    this._unpages?.();
    this._unindicate = this._unpages = undefined;
  }

  private _tap(it: DockItem, ev: Event) {
    // shrunk: the tap opens it (and nothing else)
    if (this._mini) {
      this._mini = false;
      this._arm();
      return;
    }
    this._arm();
    // a floating dock's button: an open glass pop-up closes (cards/popup) – unless the button is its own
    // – its own button tapped again closes it: nothing more to do
    if (!this.hasAttribute("inline")) {
      const tap = new CustomEvent("glass-dock-tap", { cancelable: true, detail: { link: it.tap_action ? (it.tap_action as { navigation_path?: string }).navigation_path : it.link } });
      window.dispatchEvent(tap);
      if (tap.defaultPrevented) return void setTimeout(this._onNav, 50);
    }
    const g = this._config?.group;
    if (g && it.id && !it.tap_action) {
      // the room picked, tapped again: its next page (a paged panel's)
      if (this._picked === it.id && this._pagesOf === it.id && pages(pageScope(this)).count > 1) return nextPage(pageScope(this));
      setSelected(g, it.id);
      return;
    }
    const tap_action = it.tap_action ?? { action: "navigate", navigation_path: it.home ? location.pathname : it.link };
    runAction(this, this._hass, { tap_action }, "tap", ev.currentTarget as HTMLElement);
    // pop-ups set the hash themselves; pick it up once they have
    setTimeout(this._onNav, 50);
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
    c.items!.forEach((it, i) => (i && it.break && !c.inline ? caps.push([it]) : (caps[caps.length - 1] ?? caps[caps.push([]) - 1]).push(it)));
    // lent to an open pop-up: its choices, names only, in one capsule
    // lent to a pop-up that wants no dock: its own buttons, unseen and untouchable while it is open – still
    // laid out, so the dashboard's room for it (and a fitted pop-up's bottom edge) stays where it is
    this.toggleAttribute("lent-hidden", !!this._loan?.hidden);
    const loan = this._loan?.hidden ? undefined : this._loan;
    if (loan) {
      const cur = loan.current();
      // many choices (a home's rooms): one row that scrolls sideways
      const many = loan.items.length > 5;
      return html`${c.fade && !preview ? html`<div class="fade" style="--fade-h:${fadeH}px"></div>` : nothing}<nav class="dock lent ${c.bare ? "bare" : ""} ${many ? "scroll many" : ""}">
          <div class="goo"><i class="pill"></i><i class="drop"></i></div>
          ${loan.items.map(
            (it, i) =>
              html`<button class="btn lab ${it.id === cur ? "on" : ""}" aria-pressed=${it.id === cur ? "true" : "false"} data-i=${i} @click=${() => (this._arm(), loan.pick(it.id))}>
                <span class="name">${it.name}</span>
              </button>`,
          )}
        </nav><svg class="defs" aria-hidden="true">
          <filter id="dock-goo" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="b" />
            <feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" />
          </filter>
        </svg>`;
    }
    const pg = pages(pageScope(this));
    // shrunk: the open button stays (none open: the first)
    const isOn = (it: DockItem) => {
      const link = it.link ?? it.tap_action?.navigation_path;
      return c.group && it.id ? this._picked === it.id : it.home ? !this._hash || this._hash === "#" : !!link && link.startsWith("#") && (link === this._hash || link === popupOfHash(this._hash));
    };
    const keep = Math.max(0, c.items!.findIndex(isOn));
    const btn = (it: DockItem) => {
      const link = it.link ?? it.tap_action?.navigation_path;
      const on =
        c.group && it.id
          ? this._picked === it.id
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
      </button>`;
    };
    return html`${c.fade && !c.inline && !side && !preview ? html`<div class="fade" style="--fade-h:${fadeH}px"></div>` : nothing}${caps.map(
      (items) =>
        html`<nav class="dock ${cols && items.length > cols ? "rows" : ""} ${c.bare ? "bare" : ""} ${c.scroll && !c.inline && !side ? "scroll" : ""} ${side ? "col" : ""}" style=${cols ? `grid-template-columns:repeat(${cols}, 1fr)` : ""}>
          <div class="goo"><i class="pill"></i><i class="drop"></i></div>
          ${items.map(btn)}
        </nav>`,
    )}<svg class="defs" aria-hidden="true">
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
        padding: var(--glass-dock-padding, 7px);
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
        transition: opacity 0.25s;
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
      }
      .dock.scroll {
        overflow-x: auto;
        scroll-snap-type: x proximity;
        scrollbar-width: none;
        overscroll-behavior-x: contain;
        padding-left: 14px;
        padding-right: 14px;
        /* the dot sits below the buttons; a scroller clips both ways */
        padding-bottom: 8px;
        margin-bottom: -8px;
        -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 22px, #000 calc(100% - 22px), transparent 100%);
        mask-image: linear-gradient(90deg, transparent 0, #000 22px, #000 calc(100% - 22px), transparent 100%);
      }
      :host([scroll]) .dock {
        flex: 1;
        min-width: 0;
      }
      .dock.scroll::-webkit-scrollbar {
        display: none;
      }
      .dock.scroll .btn {
        flex: none;
        scroll-snap-align: center;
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
        --mdc-icon-size: 25px;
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
      :host([side]) .drop {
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
        font-size: 15px;
        font-weight: 500;
        white-space: nowrap;
      }
      .btn:active {
        transform: scale(0.92);
      }
      /* collapse: shrunk to the open button – smaller, its name and pages still there */
      :host([mini]) .btn:not(.keep) {
        display: none;
      }
      :host([mini]) .dock {
        --dock-btn: var(--glass-dock-mini-button, 38px);
        padding: var(--glass-dock-mini-padding, 4px);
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
  requires: "Bubble Card",
  name: "Glass – dock",
  description: "Navigation buttons on one liquid glass capsule at the bottom.",
});

/** A shrunk dock's height (its button and padding). */
const MINI_H = 46;

/** Lightness of the wallpaper behind a capsule above which its buttons turn dark. */
const INK_DARK = 0.6;

/** A CSS rgb()/rgba() colour as its opaque rgb() and its alpha. */
function opaque(css: string): { rgb: string; a: number } | undefined {
  const n = css.match(/[\d.]+/g)?.map(Number);
  if (!n || n.length < 3) return undefined;
  return { rgb: `rgb(${n[0]}, ${n[1]}, ${n[2]})`, a: n[3] ?? 1 };
}
