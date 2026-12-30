import { tr } from "../i18n";
import { LitElement, css, html, nothing, type TemplateResult } from "lit";
import { materials } from "./materials";
import { surface, tokens } from "./styles";
import { LiquidController, PART_GL } from "./liquid";
import { GLASS_DEFAULTS, wallpaperElement } from "./liquid-gl";
import type { GlassMode } from "./types";
import { tintRgb } from "./card-sidebar";
import { coverPage } from "./under-pause";
import { reducedMotion } from "./motion";

/**
 * A modal over the dashboard: on a phone a sheet from the bottom edge, on a tablet or a
 * desktop a dialog in the middle. Its content comes from the card (`render`), drawn anew
 * with `update()` – e.g. when the card's states change; the card's own handlers work in it.
 *
 *   const sheet = openSheet({ title: "Days", dark: true, accent: "#0a84ff", render: () => html`…` });
 *   sheet.update(); sheet.close();
 *
 * It lives in the page's body, in a modal <dialog> – the browser's top layer, over everything:
 * a dock or a tab bar at the bottom edge, a pop-up, whatever their z-index – so it brings its own look – dark or light glass, the card's accent – and the styles of the
 * controls the cards put in it: .chips / .chip, .days / .day, .row with .sw (a switch),
 * .field (a text box or a list), .list / .opt (choices), .primary, .secondary, .danger.
 */
export interface SheetOptions {
  title?: string;
  /** an icon by the title (a side panel's) */
  icon?: string;
  dark?: boolean;
  accent?: string;
  render: () => TemplateResult | typeof nothing;
  /** above the scrolling content, still (a pop-up's own header card): the content scrolls away below it */
  head?: () => TemplateResult | typeof nothing;
  /** the buttons at the bottom; none = one Done that closes it */
  actions?: () => TemplateResult | typeof nothing;
  onClose?: () => void;
  /** a tap beside it is about to close it */
  onOutside?: () => void;
  /** Enter (outside a text box): what it does – e.g. save */
  onEnter?: () => void;
  /** the card it opens from: its look's colours, materials and liquid glass settings carry over */
  host?: HTMLElement;
  /** its own glass, as a card's background (liquid – the WebGL glass, dark-liquid, frosted, light,
   *  flat, solid, home, none); empty = its own dark or light glass */
  glass?: GlassMode | "";
  /** its own glass (no glass picked): how much of its dark / light colour shows, 0–100 (74 / 80),
   *  and how much it blurs what is behind it, px (30) – 0 and a blur: only the page, blurred */
  opacity?: number;
  blur?: number;
  /** a colour over its glass: a CSS colour, or a panel's tint ({ color: [r, g, b] | "#rrggbb", strength 0–100 }) */
  tint?: string | { color?: number[] | string; strength?: number };
  /** side: from the left edge instead of the right */
  left?: boolean;
  /* a side panel's window (a card's sidebar – core/card-sidebar SidebarWindow) */
  /** false: no title bar (its title and ×) */
  header?: boolean;
  /** false: the title without its × */
  closeButton?: boolean;
  /** false: the title scrolls away with the content */
  headerSticky?: boolean;
  /** CSS lengths: its title bar's height (a pop-up header card in it the same) and its ×'s size (44px) */
  headerHeight?: string;
  closeSize?: string;
  /** CSS lengths: its width (400px), its distance from the screen's edges (12px), its corners (30px) */
  width?: string;
  inset?: string;
  radius?: string;
  /** a pop-up's cards' corners: "concentric" (its own corners less the room around them) or a CSS
   *  length; empty: each card's own (--glass-radius / --glass-radius-large as the dashboard has them) */
  cardRadius?: string;
  /** auto: as tall as its content, at `position` (top | center | bottom); default the whole height */
  height?: "full" | "auto";
  position?: "top" | "center" | "bottom";
  /** on a phone: full (the whole screen, default – its height never jumps) | side | bottom (the sheet from the bottom) */
  phoneMode?: "bottom" | "side" | "full";
  /** behind it: dim (default) | blur | none – none and push leave the page usable */
  scrim?: "dim" | "blur" | "frosted" | "none";
  /** false: a tap beside it doesn't close it (with scrim none / push only true closes it) */
  closeOutside?: boolean;
  /** the dashboard moves aside for it (glass-sheet-push on window) */
  push?: boolean;
  /** closes after this many seconds untouched (a function: asked each time – a pop-up's page may want none) */
  autoClose?: number | (() => number | undefined);
  /** a panel coming in from the right edge (full height) instead of the dialog in the middle –
   *  a device's own controls next to the dashboard; on a phone still the sheet from the bottom.
   *  No buttons at the bottom unless `actions`: a × by its title, a tap beside it or Escape closes it */
  side?: boolean;
  /** drawn inside its parent element (which it fills, with no scrim) instead of over the whole page –
   *  the dashboard's sidebar as Glass Studio shows it over its preview */
  inline?: boolean;
  /** a phone's sheet from the bottom (true) or not (false), whatever the window's width */
  phone?: boolean;
  /** a pop-up (glass-popup): a panel from the bottom edge, `width` wide in the middle (the whole width on a phone),
   *  from `top` down – its title bar as a side panel's */
  popup?: boolean;
  /** a pop-up's distance from the screen's top (a CSS length; 0 = from the top) */
  top?: string;
  /** drawn in this element (a dashboard's overlay) instead of the page's top layer: what is over it there – a dock –
   *  stays over it, and it takes the room the dashboard keeps for its docks (--glass-pop-l / -r / -b) */
  within?: HTMLElement;
  /** within a dashboard, a tablet's or a computer's: over the dashboard's own box (its areas – beside its
   *  docks, within its top and side edges), not the width and top distance it is given */
  fit?: boolean;
  /** within a dashboard: the whole screen, over its docks too (a full-screen pop-up: a camera, a keypad, an alarm) */
  cover?: boolean;
  /** a phone's pop-up within a dashboard: its content edge to edge below its header, down under the bottom dock */
  bleed?: boolean;
  /** a pop-up on a tablet or a computer comes in its place (a short fade) instead of sliding up */
  fade?: boolean;
}

/** The card's look the materials and texts draw from: copied onto the modal, which lives outside the card. */
/** (not the card's text colours: the window's own material and day / night decide those) */
const LOOK_VARS = [
  // the dashboard's liquid glass settings (the shader reads them from the element it draws)
  ...Object.keys(GLASS_DEFAULTS).map((k) => `--glass-liquid-${k.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase())}`),
  "--glass-corner-shape",
  // the dashboard's accent (the dock's active item): charts, rings and switches in the panel
  "--glass-accent",
  "--glass-control-bg", "--glass-control-shadow", "--mat-dark-text", "--mat-liquid-bg", "--mat-home-text", "--mat-home-bg", "--glass-blur-scale", "--glass-font"];

/** A phone: the sheet comes from the bottom edge. */
const PHONE = 600;

export class GlassSheet extends LitElement {
  static override properties = { _open: { state: true } };
  declare _open: boolean;
  opts!: SheetOptions;
  /** a pop-up opened in place of another: its scrim already there (no dimming out and in again) */
  swap = false;
  /** …and where that one's window stood, open: in the same place this one takes over its glass (_stand) */
  swapFrom?: DOMRect;

  /** the WebGL glass (liquid, dark-liquid) and the light glass, as on a card */
  private _liquid = new LiquidController(this, ".sheet.surface");
  /** its controls in a WebGL material (controls_glass: liquid-gl / dark-liquid-gl) */
  private _parts = new LiquidController(this, PART_GL, undefined, undefined, () => wallpaperElement());

  constructor() {
    super();
    this._open = false;
    // a card inside closes it (action close-sidebar, a pop-up header's ×): handled here, not further
    this.addEventListener("glass-sheet-close", (e) => {
      e.stopPropagation();
      e.preventDefault();
      this.close();
    });
    // auto_close: any touch inside starts the count again
    for (const t of ["pointerdown", "keydown", "wheel", "input"]) this.addEventListener(t, () => this._armAutoClose(), { passive: true });
  }

  /** The page stays usable beside it: no scrim to catch the taps, a non-modal dialog. */
  private get _free() {
    const o = this.opts;
    return !o.inline && !!o.side && (o.scrim === "none" || !!o.push);
  }

  private _autoTimer?: number;
  private _armAutoClose() {
    clearTimeout(this._autoTimer);
    const a = this.opts?.autoClose;
    const s = typeof a === "function" ? a() : a;
    // asked again when it's due: what's shown may have changed meanwhile (a pop-up's page that stays open)
    if (s && !this.opts.inline && this.isConnected) this._autoTimer = window.setTimeout(() => ((typeof a === "function" ? a() : a) ? this.close() : undefined), s * 1000);
  }

  /** With the page usable: a tap outside closes it only when asked to (close_outside: true). */
  private _onOutside = (e: PointerEvent) => {
    if (!this._free || this.opts.closeOutside !== true || performance.now() - this._bornAt < 400) return;
    const sheet = this.renderRoot.querySelector(".sheet");
    if (sheet && !e.composedPath().includes(sheet)) this.close();
  };

  /** push: tells the dashboard how much room to leave on which side (0: none). */
  private _push(on: boolean) {
    const o = this.opts;
    if (!o.push || o.inline || !o.side || window.innerWidth < PHONE) return;
    const sheet = this.renderRoot.querySelector<HTMLElement>(".sheet");
    // where it comes to rest (its layout, not where it slides from now): its width and the gap on both sides
    const inset = sheet ? parseFloat(getComputedStyle(sheet).getPropertyValue(o.left ? "left" : "right")) || 0 : 0;
    const size = on && sheet ? Math.round(sheet.offsetWidth + 2 * inset) : 0;
    window.dispatchEvent(new CustomEvent("glass-sheet-push", { detail: { side: o.left ? "left" : "right", size } }));
  }

  /** The host carries the glass as a card does: the surface styles and LiquidController read it. */
  protected override willUpdate() {
    const g = this.opts.glass;
    if (g) this.setAttribute("glass", g);
    else this.removeAttribute("glass");
    // not inside a dashboard: its own day / night colours
    this.setAttribute("standalone", "");
    this.toggleAttribute("dark", this.opts.dark !== false);
    this.toggleAttribute("inline", !!this.opts.inline);
    this.toggleAttribute("within", !!this.opts.within);
    this.toggleAttribute("fit", !!this.opts.within && !!this.opts.fit && !this.opts.cover);
    this.toggleAttribute("cover", !!this.opts.within && !!this.opts.cover);
    this.toggleAttribute("bleed", !!this.opts.within && !!this.opts.bleed);
    this.toggleAttribute("fade", !!this.opts.popup && !!this.opts.fade);
  }

  /** A colour as "r, g, b" (the shader's tint). */
  private _rgb(c: string): string | undefined {
    const el = document.createElement("i");
    el.style.color = c;
    document.body.appendChild(el);
    const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(getComputedStyle(el).color);
    el.remove();
    return m ? `${m[1]}, ${m[2]}, ${m[3]}` : undefined;
  }

  override connectedCallback() {
    super.connectedCallback();
    window.addEventListener("keydown", this._onKey);
    window.addEventListener("resize", this._onResize);
    window.addEventListener("pointerdown", this._onOutside, true);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    window.removeEventListener("keydown", this._onKey);
    window.removeEventListener("resize", this._onResize);
    window.removeEventListener("pointerdown", this._onOutside, true);
    clearTimeout(this._autoTimer);
  }

  private _onResize = () => this.requestUpdate();

  /** The card's look, as the card has it now. */
  private _look(): string {
    const h = this.opts.host;
    if (!h) return "";
    const cs = getComputedStyle(h);
    return LOOK_VARS.map((v) => [v, cs.getPropertyValue(v).trim()])
      .filter(([, x]) => x)
      .map(([v, x]) => `${v}:${x}`)
      .join(";");
  }

  /**
   * The WebGL glass drawn where the window will come to rest, before it moves: it then slides / grows
   * in with its glass ready, nothing drawn on the way (drawn each frame it stuttered; drawn once it
   * stopped, it caught up half a second late). The window is put there for that moment only, unseen.
   */
  private _glassAtRest() {
    const sheet = this.renderRoot.querySelector<HTMLElement>(".sheet");
    if (!sheet || !sheet.querySelector("canvas")) return;
    const was = sheet.style.transition;
    sheet.style.transition = "none";
    sheet.classList.add("open");
    try {
      this._liquid.refresh();
      this._parts.refresh();
    } finally {
      sheet.classList.remove("open");
      void sheet.offsetWidth;
      sheet.style.transition = was;
    }
  }

  /** In place of another pop-up, its window where that one's was (a fading one: wherever): the glass stands from the first
   *  frame – its blur doesn't come anew – and only what is in it fades in. */
  private _stand(): boolean {
    const from = this.swapFrom;
    const sheet = this.renderRoot.querySelector<HTMLElement>(".sheet");
    if (!from || !sheet) return false;
    const narrow = sheet.classList.contains("narrow");
    const was = sheet.style.transition;
    sheet.style.transition = "none";
    sheet.classList.add("open");
    const at = sheet.getBoundingClientRect();
    const same = (["left", "top", "width", "height"] as const).every((k) => Math.abs(at[k] - from[k]) < 2);
    const stays = same || (!!this.opts.fade && !narrow);
    if (!stays) sheet.classList.remove("open");
    void sheet.offsetWidth;
    sheet.style.transition = was;
    if (!stays) return false;
    // (a fading pop-up's cards rise in by themselves: cards/popup)
    if (!reducedMotion())
      for (const el of sheet.querySelectorAll<HTMLElement>(`:scope > .title, :scope > .head${this.opts.fade && !narrow ? "" : ", :scope > .body"}`))
        el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "ease-out" });
    return true;
  }

  protected override firstUpdated() {
    // the glass drawn where the window comes to rest (it slides / grows in)
    // the WebGL glass drawn once more where it came to rest (its size may have settled meanwhile)
    this.renderRoot.querySelector(".sheet")?.addEventListener("transitionend", () => (this._liquid.refresh(), this._parts.refresh()));
    // the top layer: nothing on the page – a dock at the bottom edge either – can cover it
    const d = this.renderRoot.querySelector("dialog");
    try {
      // the page usable beside it: a non-modal dialog (no top-layer trap)
      // within a dashboard: not in the top layer – its docks stay over it
      if (this.opts.within) d?.setAttribute("open", "");
      else if (!this.opts.inline) {
        if (this._free) d?.show();
        else d?.showModal();
      }
    } catch {
      d?.setAttribute("open", "");
    }
    // opened once it lies in the top layer, drawn closed: it slides / grows in from there
    // (opened sooner it would just appear in place)
    const go = () => {
      if (!this.renderRoot.querySelector(".sheet.open")) this._glassAtRest();
      this._open = true;
      this._push(true);
      this._armAutoClose();
    };
    if (this._stand()) return go();
    // in place of another pop-up: on its way in from the next frame (no empty moment between them)
    if (this.swap) requestAnimationFrame(go);
    else requestAnimationFrame(() => requestAnimationFrame(go));
  }

  private _onKey = (e: KeyboardEvent) => {
    // a non-modal one has no dialog cancel: Escape closes it here
    if (e.key === "Escape" && (this._free || this.opts.within)) return this.close();
    if (e.key === "Enter" && this.opts.onEnter && !(e.composedPath()[0] instanceof HTMLInputElement)) this.opts.onEnter();
  };


  /** When it opened: the click of the tap that opened it (a pointerup opens it, its click lands on the scrim a moment later) does not close it. */
  private _bornAt = performance.now();
  private _scrimClick = () => {
    if (this.opts.closeOutside === false || performance.now() - this._bornAt <= 400) return;
    this.opts.onOutside?.();
    this.close();
  };

  private _closing = false;
  /** Open, not on its way out. */
  get isStanding() {
    return this._open && !this._closing;
  }
  /** Closed: slides / fades out – or, `now` (another pop-up taking its place), gone at once. */
  close(now = false) {
    if (!this.isConnected) return;
    if (this._closing) {
      // already on its way out: another pop-up opens – gone now
      if (now) this.remove(), openSheets.delete(this);
      return;
    }
    this._closing = true;
    if (this._open) this._push(false);
    clearTimeout(this._autoTimer);
    // (one that came in place of another clears as any other)
    this.swap = false;
    this._open = false;
    this.opts.onClose?.();
    if (this.opts.popup && ![...openSheets].some((s) => s !== this && s.opts.popup && s._open)) lockPage(false);
    if (now) {
      this.remove();
      openSheets.delete(this);
      return;
    }
    setTimeout(() => (this.remove(), openSheets.delete(this)), 240);
  }

  /** a phone's docks' edges, measured once it opens (dockEdges) */
  private _docks?: { top: number; bottom: number; x: number };

  override render() {
    const o = this.opts;
    const narrow = o.phone ?? window.innerWidth < PHONE;
    const pop = !!o.popup;
    // a phone: a side panel takes the whole screen (one height, whatever it shows), or stays one (side), or is
    // the sheet from the bottom (bottom) – as any other sheet there
    const phone = !pop && narrow && !(o.side && o.phoneMode !== "bottom");
    const side = !!o.side && !phone && !pop;
    const full = side && narrow && o.phoneMode !== "side";
    const auto = side && !full && o.height === "auto";
    const cardR = o.cardRadius === "concentric" ? "max(12px, calc(var(--sb-r, var(--glass-area-radius, 30px)) - var(--pop-pad, 18px)))" : o.cardRadius;
    // the whole screen of a phone: from the top dock's top to the bottom dock's bottom, as far in as they are –
    // over them both, the same edges
    // (Glass Studio's preview: the drawn phone's own docks, measured anew – they may be edited under it)
    const db = full ? (o.inline && this.parentElement ? dockEdges(this.parentElement) : (this._docks ??= dockEdges())) : undefined;
    const geo = [db ? `--sb-top:${db.top}px;--sb-bottom:${db.bottom}px;--sb-x:${db.x}px;` : "", o.width ? `--sb-w:${o.width};` : "", o.inset ? `--sb-inset:${o.inset};` : "", o.radius ? `--sb-r:${o.radius};` : "", cardR ? `--glass-radius:${cardR};--glass-radius-large:${cardR};` : "", pop && o.top ? `--pop-top:${o.top};` : "", o.headerHeight ? `--sb-head-h:${o.headerHeight};--glass-popup-header-h:${o.headerHeight};` : "", o.closeSize ? `--sb-close:${o.closeSize};--glass-popup-close:${o.closeSize};` : "", o.opacity !== undefined ? `--sheet-a:${Math.min(100, Math.max(0, o.opacity)) / 100};` : "", o.blur !== undefined ? `--sheet-blur:${Math.max(0, o.blur)}px;` : ""].join("");
    const close = o.closeButton !== false ? html`<button class="x" aria-label=${tr("Close")} @click=${() => this.close()}>✕</button>` : nothing;
    const head = (side || pop) && o.header !== false ? html`<div class="title side-title"><i class="sp" aria-hidden="true"></i><span class="tt">${o.icon ? html`<ha-icon class="ti" .icon=${o.icon}></ha-icon>` : nothing}<span>${o.title ?? ""}</span></span>${close}</div>` : nothing;
    const sticky = o.headerSticky !== false;
    // Escape: the dialog's cancel – closed with the animation
    // its own glass (as a card's): see-through ones (no blur, none) get a deeper scrim
    const g = o.glass || "";
    const day = o.dark === false;
    const deep = g === "flat" || g === "none";
    const pt = o.tint && typeof o.tint === "object" ? tintRgb(o.tint) : undefined;
    const tint = pt ? pt.rgb : typeof o.tint === "string" ? this._rgb(o.tint) : undefined;
    const ta = pt ? pt.a : 0.35;
    const tintStyle = tint ? `--glass-panel-tint:${tint};--glass-panel-tint-a:${ta};--sheet-tint:rgba(${tint}, ${pt ? ta : 0.3});` : "";
    const sheet = html`<div
        class="sheet ${pop ? `pop${narrow ? " narrow" : ""}` : phone ? "phone" : side ? `side${o.left ? " left" : ""}${full ? " full" : ""}${auto ? ` auto at-${o.position ?? "center"}` : ""}` : "dialog"} ${this._open ? "open" : ""} ${g ? `surface glass-${g}` : day ? "light" : ""} ${tint ? "tinted" : ""}"
        style="${this._look()};${o.accent ? `--accent:${o.accent};` : ""}${tintStyle}${geo}"
        tabindex="-1"
        autofocus
      >
        ${phone ? html`<i class="grip"></i>` : nothing}
        ${side || pop
          ? sticky
            ? head
            : nothing
          : o.title && o.header !== false
            ? html`<div class="title">${o.title}</div>`
            : nothing}
        ${o.head ? html`<div class="head">${o.head()}</div>` : nothing}
        <div class="body ${o.head ? "under-head" : ""}" @scroll=${() => this._parts.refresh()}>${(side || pop) && !sticky ? head : nothing}${o.render()}</div>
        ${(o.side || pop) && !o.actions
          ? nothing
          : html`<div class="actions">${o.actions ? o.actions() : html`<button class="primary" @click=${() => this.close()}>${tr("Done")}</button>`}</div>`}
      </div>`;
    if (o.inline) return sheet;
    return html`<dialog class="top ${this._free ? "free" : ""}" aria-label=${o.title ?? ""} @cancel=${(e: Event) => (e.preventDefault(), this.close())}>
      ${this._free
        ? nothing
: html`<div class="scrim ${this._open || this.swap ? "open" : ""} ${this.swap ? "swap" : ""} ${deep ? "deep" : ""} ${g === "none" ? "none" : ""} ${o.scrim === "blur" ? "blur" : ""} ${o.scrim === "frosted" ? `frosted ${day ? "milky" : ""} ${narrow ? "bare" : ""}` : ""} ${o.scrim === "none" ? "clear" : ""}" @click=${this._scrimClick}></div>`}
      ${sheet}
    </dialog>`;
  }

  static override styles = [
    tokens,
    surface,
    css`
    :host {
      font-family: var(--glass-font, var(--paper-font-body1_-_font-family, Roboto, system-ui, sans-serif));
    }
    /* inline: inside its parent, which it fills; only the sheet takes the pointer */
    :host([inline]) {
      position: absolute;
      inset: 0;
      z-index: 50;
      display: block;
      overflow: hidden;
      pointer-events: none;
    }
    :host([inline]) .sheet {
      pointer-events: auto;
    }
    :host([inline]) .sheet.side {
      position: absolute;
      width: min(var(--sb-w, 400px), calc(100% - 2 * var(--sb-inset, 12px)));
    }
    :host([inline]) .sheet.side.full {
      width: auto;
    }
    /* the page usable beside it: only the window takes the pointer */
    dialog.top.free {
      pointer-events: none;
    }
    dialog.top.free .sheet {
      pointer-events: auto;
    }
    :host([inline]) .sheet.phone {
      max-height: 78%;
    }
    /* the whole screen, in the top layer; the scrim does the dimming */
    dialog.top {
      position: fixed;
      inset: 0;
      width: 100%;
      height: 100%;
      max-width: none;
      max-height: none;
      margin: 0;
      padding: 0;
      border: 0;
      background: transparent;
      overflow: hidden;
      display: grid;
      place-items: center;
      font: inherit;
      color: inherit;
    }
    dialog.top::backdrop {
      background: transparent;
    }
    .sheet:focus {
      outline: none;
    }
    .scrim {
      position: absolute;
      inset: 0;
      background: rgba(0, 0, 0, 0);
      transition: background 0.22s ease;
    }
    .scrim.open {
      background: rgba(0, 0, 0, 0.32);
    }
    /* in place of another pop-up: dimmed as it was, from the first frame */
    .scrim.swap {
      transition: none;
    }
    .sheet {
      --text: #fff;
      --text-2: rgba(255, 255, 255, 0.58);
      --band: rgba(255, 255, 255, 0.12);
      --line: rgba(255, 255, 255, 0.1);
      --accent: #0a84ff;
      position: relative;
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
      color: var(--text);
    }
    /* its own glass (no glass picked): dark, light by day */
    .sheet:not(.surface) {
      background: rgba(36, 36, 40, var(--sheet-a, 0.74));
      border: 1px solid rgba(255, 255, 255, 0.16);
      -webkit-backdrop-filter: blur(var(--sheet-blur, 30px)) saturate(170%);
      backdrop-filter: blur(var(--sheet-blur, 30px)) saturate(170%);
      box-shadow:
        0 24px 60px rgba(0, 0, 0, 0.35),
        inset 0 1px 1px rgba(255, 255, 255, 0.18);
    }
    .sheet.light {
      --text: #1c1c1e;
      --text-2: rgba(28, 28, 30, 0.55);
      --band: rgba(28, 28, 30, 0.07);
      --line: rgba(28, 28, 30, 0.08);
    }
    /* its own glass by day (no material picked): light */
    .sheet.light:not(.surface) {
      background: rgba(255, 255, 255, var(--sheet-a, 0.8));
      border-color: rgba(255, 255, 255, 0.7);
    }
    /* a tablet: a dialog in the middle */
    .sheet.dialog {
      width: min(440px, calc(100vw - 48px));
      max-height: calc(100vh - 64px);
      padding: 20px 20px 18px;
      border-radius: 30px;
      transform: scale(0.94);
      opacity: 0;
      transition:
        transform 0.28s cubic-bezier(0.2, 1.3, 0.4, 1),
        opacity 0.18s ease;
    }
    /* a phone: a sheet from the bottom edge */
    .sheet.phone {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      max-height: calc(100vh - 48px);
      padding: 8px 18px calc(18px + env(safe-area-inset-bottom));
      border-radius: 28px 28px 0 0;
      border-bottom: 0;
      transform: translateY(100%);
      transition: transform 0.3s cubic-bezier(0.2, 0.9, 0.3, 1);
    }
    /* side: a panel coming in from the right edge, the whole height */
    .sheet.side {
      /* fixed to the screen's right edge (absolute in the dialog's grid it first stood in the
         middle, so it seemed to come from there) */
      position: fixed;
      top: var(--sb-inset, 12px);
      right: var(--sb-inset, 12px);
      bottom: var(--sb-inset, 12px);
      left: auto;
      margin: 0;
      width: min(var(--sb-w, 400px), calc(100vw - 2 * var(--sb-inset, 12px)));
      padding: 18px 18px 18px;
      border-radius: var(--sb-r, 30px);
      transform: translateX(calc(100% + 2 * var(--sb-inset, 12px) + 12px));
      transition: transform 0.34s cubic-bezier(0.2, 0.9, 0.3, 1);
    }
    .sheet.side.left {
      right: auto;
      left: var(--sb-inset, 12px);
      transform: translateX(calc(-100% - 2 * var(--sb-inset, 12px) - 12px));
    }
    /* as tall as its content, at the top, in the middle or at the bottom of the screen */
    .sheet.side.auto {
      height: fit-content;
      max-height: calc(100% - 2 * var(--sb-inset, 12px));
    }
    .sheet.side.auto.at-top {
      margin: 0 0 auto;
    }
    .sheet.side.auto.at-center {
      margin: auto 0;
    }
    .sheet.side.auto.at-bottom {
      margin: auto 0 0;
    }
    /* a phone: the whole screen – as far in from its edges and as round as at the side of a tablet's */
    .sheet.side.full {
      top: var(--sb-top, calc(var(--sb-inset, 12px) + env(safe-area-inset-top)));
      bottom: var(--sb-bottom, calc(var(--sb-inset, 12px) + env(safe-area-inset-bottom)));
      left: var(--sb-x, var(--sb-inset, 12px));
      right: var(--sb-x, var(--sb-inset, 12px));
      width: auto;
    }
    .sheet.side.surface {
      border-radius: var(--sb-r, 30px);
    }
    /* scrim: blur – the page behind blurred as well as dimmed */
    .scrim.blur.open {
      background: rgba(0, 0, 0, 0.2);
      -webkit-backdrop-filter: blur(10px);
      backdrop-filter: blur(10px);
    }
    /* scrim: frosted – all behind it turns to milky glass (dark by night), clouding over as it opens;
       only its opacity moves, the blur itself is drawn once */
    .scrim.frosted {
      background: linear-gradient(180deg, rgba(22, 24, 30, 0.4), rgba(22, 24, 30, 0.5));
      -webkit-backdrop-filter: blur(32px) saturate(110%);
      backdrop-filter: blur(32px) saturate(110%);
      opacity: 0;
      transition: opacity 0.45s cubic-bezier(0.3, 0, 0.2, 1);
    }
    .scrim.frosted.milky {
      background: linear-gradient(180deg, rgba(244, 245, 247, 0.34), rgba(244, 245, 247, 0.44));
    }
    /* clear again by the time it is taken away (close) */
    .scrim.frosted:not(.open) {
      transition-duration: 0.22s;
    }
    .scrim.frosted.open {
      opacity: 1;
    }
    .scrim.frosted.swap {
      transition: none;
    }
    /* a phone's covers the screen: nothing to see behind it */
    .scrim.frosted.bare {
      background: none;
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
    }
    .sheet.side.left.open {
      transform: none;
    }
    /* scrim none on a modal one (a pop-up): nothing dims, a tap beside it still closes it */
    .scrim.clear.open {
      background: transparent;
    }
    /* a pop-up: from the bottom edge, in the middle, from its top distance down */
    .sheet.pop {
      position: fixed;
      left: 50%;
      bottom: 0;
      top: max(0px, var(--pop-top, 0px));
      width: min(var(--sb-w, 540px), 100vw);
      margin: 0;
      padding: 18px 18px calc(18px + env(safe-area-inset-bottom));
      border-radius: var(--sb-r, 30px) var(--sb-r, 30px) 0 0;
      border-bottom: 0;
      transform: translate(-50%, 100%);
      transition: transform 0.36s cubic-bezier(0.2, 0.9, 0.3, 1);
    }
    .sheet.pop.surface {
      border-radius: var(--sb-r, 30px) var(--sb-r, 30px) 0 0;
    }
    .sheet.pop.narrow {
      width: 100vw;
      top: max(env(safe-area-inset-top), var(--pop-top, 0px));
    }
    .sheet.pop.open {
      transform: translate(-50%, 0);
    }
    /* within a dashboard: under its docks (z-index 5), beside its side docks, its content clear of the bottom one */
    :host([within]) dialog.top {
      z-index: 4;
    }
    :host([within]) .sheet.pop:not(.narrow) {
      --pop-room: calc(100vw - var(--glass-pop-l, 0px) - var(--glass-pop-r, 0px));
      left: calc(var(--glass-pop-l, 0px) + var(--pop-room) / 2);
      width: min(var(--sb-w, 540px), var(--pop-room));
    }
    /* its bottom edge the dashboard's (--glass-pop-b: above the screen's), its lower corners rounded then too */
    :host([within]) .sheet.pop {
      /* a phone's top dock holding its menu stays over it: it starts below */
      top: max(env(safe-area-inset-top), var(--pop-top, 0px), var(--glass-pop-t, 0px));
      transition:
        transform 0.36s cubic-bezier(0.2, 0.9, 0.3, 1),
        top 0.3s ease;
      --pop-b: var(--glass-pop-b, 0px);
      bottom: var(--pop-b);
      border-bottom-left-radius: min(var(--sb-r, 30px), calc(var(--pop-b) * 100));
      border-bottom-right-radius: min(var(--sb-r, 30px), calc(var(--pop-b) * 100));
      transform: translate(-50%, calc(100% + var(--pop-b)));
    }
    /* a pop-up scrolls without a scroll bar (a phone's, a tablet's – as Bubble Card's) */
    .sheet.pop .body,
    .sheet.side .body {
      scrollbar-width: none;
    }
    .sheet.side .body::-webkit-scrollbar,
    .sheet.pop .body::-webkit-scrollbar {
      display: none;
    }
    :host([within]) .sheet.pop.open {
      transform: translate(-50%, 0);
    }
    /* fit: over the dashboard's box (--glass-area-t / -l / -r / -b: its distance from the screen's edges) */
    :host([fit]) .sheet.pop:not(.narrow) {
      top: var(--glass-area-t, 0px);
      left: var(--glass-area-l, 0px);
      bottom: var(--glass-area-b, 0px);
      width: auto;
      right: var(--glass-area-r, 0px);
      /* the dashboard's panel's corners and edge (its own radius still wins) */
      border-radius: var(--sb-r, var(--glass-area-radius, 30px));
      --pop-pad: var(--glass-area-pad, 18px);
      padding: var(--pop-pad);
      transform: translateY(calc(100% + var(--glass-area-b, 0px) + 20px));
    }
    :host([fit]) .sheet.pop:not(.narrow) .body {
      margin: 0 calc(-1 * var(--pop-pad));
      padding: 0 var(--pop-pad);
    }
    :host([fit]) .sheet.pop.open:not(.narrow) {
      transform: none;
    }
    /* cover: the whole screen, over the dashboard's docks too */
    :host([cover]) dialog.top {
      z-index: 30;
    }
    :host([cover]) .sheet.pop:not(.narrow) {
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      width: auto;
      border-radius: 0;
      --pop-pad: var(--glass-area-pad, 18px);
      padding: var(--pop-pad);
      transform: translateY(calc(100% + 20px));
    }
    :host([cover]) .sheet.pop:not(.narrow) .body {
      margin: 0 calc(-1 * var(--pop-pad));
      padding: 0 var(--pop-pad);
    }
    :host([cover]) .sheet.pop.open:not(.narrow) {
      transform: none;
    }
    /* fade: in its place, no way to travel */
    :host([fade]) .sheet.pop:not(.narrow) {
      opacity: 0;
      transform: translate(-50%, 0) scale(0.985);
      transition:
        transform 0.22s cubic-bezier(0.2, 0.9, 0.3, 1),
        opacity 0.16s ease;
    }
    :host([fade][fit]) .sheet.pop:not(.narrow),
    :host([fade][cover]) .sheet.pop:not(.narrow) {
      transform: scale(0.985);
    }
    :host([fade]) .sheet.pop.open:not(.narrow) {
      opacity: 1;
    }
    :host([fade][fit]) .sheet.pop.open:not(.narrow),
    :host([fade][cover]) .sheet.pop.open:not(.narrow) {
      transform: none;
    }
    /* a phone's: the whole screen, its content fading out over the bottom dock (and able to scroll above it) */
    :host([within]) .sheet.pop.narrow {
      padding-bottom: 0;
    }
    :host([within]) .sheet.pop.narrow .body {
      padding-bottom: calc(18px + env(safe-area-inset-bottom) + var(--glass-pop-fade, 0px));
      -webkit-mask-image: linear-gradient(to bottom, #000 calc(100% - var(--glass-pop-fade, 0px)), transparent calc(100% - var(--glass-pop-fade, 0px) * 0.35));
      mask-image: linear-gradient(to bottom, #000 calc(100% - var(--glass-pop-fade, 0px)), transparent calc(100% - var(--glass-pop-fade, 0px) * 0.35));
    }
    /* a header card above the content: the content scrolls away under its bottom edge, fading out there */
    .head {
      flex: none;
      position: relative;
      z-index: 2;
    }
    .sheet .body.under-head {
      /* (over the window's own paddings: those of fit / cover and a phone's) – the content starts below the fade */
      padding-top: 14px !important;
      -webkit-mask-image: linear-gradient(to bottom, transparent 0, #000 14px);
      mask-image: linear-gradient(to bottom, transparent 0, #000 14px);
    }
    :host([within]) .sheet.pop.narrow .body.under-head {
      -webkit-mask-image: linear-gradient(to bottom, transparent 0, #000 14px, #000 calc(100% - var(--glass-pop-fade, 0px)), transparent calc(100% - var(--glass-pop-fade, 0px) * 0.35));
      mask-image: linear-gradient(to bottom, transparent 0, #000 14px, #000 calc(100% - var(--glass-pop-fade, 0px)), transparent calc(100% - var(--glass-pop-fade, 0px) * 0.35));
    }
    /* bleed: one card to the screen's edges, on under the bottom dock (it keeps its own content above it) */
    :host([within][bleed]) .sheet.pop.narrow .body,
    :host([within][bleed]) .sheet.pop.narrow .body.under-head {
      padding: 0 !important;
      margin: 14px -18px 0;
      overflow: hidden;
      -webkit-mask-image: none;
      mask-image: none;
      --glass-bleed-b: calc(var(--glass-pop-fade, 0px) + env(safe-area-inset-bottom));
      --glass-bleed-radius: 28px 28px 0 0;
    }
    :host([inline]) .sheet.pop {
      position: absolute;
      width: min(var(--sb-w, 540px), 100%);
    }
    /* the title in the middle of the whole panel (not of the room left of the ✕): an empty column
       as wide as the ✕'s on its other side */
    .side-title {
      display: grid;
      grid-template-columns: minmax(calc(var(--sb-close, 44px) - 10px), 1fr) minmax(0, auto) minmax(calc(var(--sb-close, 44px) - 10px), 1fr);
      align-items: center;
      box-sizing: border-box;
      min-height: var(--sb-head-h, 0px);
      gap: 12px;
      text-align: center;
      font-size: 18px;
    }
    .side-title .tt {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      min-width: 0;
    }
    .side-title .tt > span {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .side-title .ti {
      --mdc-icon-size: 20px;
      flex: none;
    }
    /* a big ✕ in the corner, concentric with the panel's round (8 px in from both its edges): the row stays
       as tall as the title (its 44 px reach out into the panel's padding) */
    .side-title .x {
      justify-self: end;
      flex: none;
      width: var(--sb-close, 44px);
      height: var(--sb-close, 44px);
      margin: -10px -10px -10px 0;
      padding: 0;
      border: 0;
      border-radius: 50%;
      background: var(--band);
      cursor: pointer;
      font-size: calc(var(--sb-close, 44px) * 0.364);
      line-height: 1;
    }
    .sheet.side .body,
    .sheet.pop .body {
      flex: 1;
      min-height: 0;
      /* reaching to the panel's edges: a glow or a shadow inside isn't cut off at the content's */
      margin: 0 -18px;
      padding: 6px 18px 4px;
    }
    .sheet.open {
      transform: none;
      opacity: 1;
    }
    .grip {
      align-self: center;
      width: 38px;
      height: 5px;
      border-radius: 3px;
      background: var(--band);
      margin-bottom: 8px;
    }
    .title {
      text-align: center;
      font-size: 16px;
      font-weight: 600;
      margin-bottom: 14px;
    }
    .body {
      display: flex;
      flex-direction: column;
      gap: 14px;
      overflow-y: auto;
      overscroll-behavior: contain;
      margin: 0 -4px;
      padding: 0 4px 2px;
    }
    /* the content scrolls; its parts keep their height */
    .body > * {
      flex: none;
    }
    .actions {
      display: flex;
      gap: 10px;
      margin-top: 16px;
    }
    button {
      font: inherit;
      color: inherit;
      -webkit-tap-highlight-color: transparent;
    }
    .actions button,
    .body .primary,
    .body .secondary,
    .body .danger {
      min-height: 44px;
      padding: 0 16px;
      border: 0;
      border-radius: 999px;
      font-size: 15px;
      font-weight: 600;
      cursor: pointer;
      transition: transform 0.15s ease;
    }
    .actions button {
      flex: 1;
    }
    .actions button:active {
      transform: scale(0.96);
    }
    .primary {
      color: #fff;
      background: var(--accent);
    }
    .primary[disabled] {
      opacity: 0.5;
      cursor: default;
    }
    .secondary {
      background: var(--band);
    }
    .danger {
      color: #ff453a;
      background: var(--band);
    }
    .danger.sure {
      color: #fff;
      background: #ff453a;
      font-size: 13px;
    }
    .label {
      font-size: 12px;
      font-weight: 600;
      color: var(--text-2);
      text-transform: uppercase;
      letter-spacing: 0.4px;
      margin: 0 4px -6px;
    }
    /* quick choices: four in a row, two by two on a phone */
    .chips {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 6px;
    }
    .sheet.phone .chips {
      grid-template-columns: repeat(2, 1fr);
    }
    .chip {
      min-width: 0;
      height: 36px;
      padding: 0 8px;
      border: 0;
      border-radius: 999px;
      font-size: 13px;
      font-weight: 600;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      color: var(--text-2);
      background: var(--band);
      cursor: pointer;
    }
    .days {
      display: flex;
      justify-content: space-between;
      gap: 4px;
    }
    .day {
      flex: 0 1 42px;
      aspect-ratio: 1;
      max-width: 42px;
      padding: 0;
      border: 0;
      border-radius: 50%;
      font-size: 14px;
      font-weight: 700;
      color: var(--text-2);
      background: var(--band);
      cursor: pointer;
      transition: transform 0.15s ease;
    }
    .day:active,
    .chip:active {
      transform: scale(0.94);
    }
    .chip.cur,
    .day.cur {
      color: #fff;
      background: var(--accent);
    }
    /* a line with a switch, or a choice with a tick */
    .row,
    .opt {
      display: flex;
      align-items: center;
      gap: 12px;
      min-height: 48px;
      padding: 0 14px;
      border: 0;
      border-radius: 16px;
      background: var(--band);
      font-size: 14px;
      font-weight: 600;
      text-align: left;
      cursor: pointer;
    }
    .row ha-icon,
    .opt ha-icon {
      --mdc-icon-size: 20px;
      display: flex;
      color: var(--text-2);
    }
    .row span,
    .opt span {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .opt small,
    .row small {
      display: block;
      font-size: 12px;
      font-weight: 500;
      color: var(--text-2);
    }
    .list {
      display: flex;
      flex-direction: column;
      border-radius: 16px;
      overflow: hidden;
      background: var(--band);
    }
    .list .opt {
      border-radius: 0;
      background: none;
    }
    .list .opt + .opt {
      box-shadow: 0 -1px 0 var(--line);
    }
    .opt .tick {
      color: var(--accent);
      visibility: hidden;
    }
    .opt.cur .tick {
      visibility: visible;
    }
    .sw {
      position: relative;
      flex: none;
      width: 44px;
      height: 26px;
      border-radius: 999px;
      background: rgba(120, 120, 128, 0.36);
      transition: background 0.2s ease;
    }
    .sw::after {
      content: "";
      position: absolute;
      top: 2px;
      left: 2px;
      width: 22px;
      height: 22px;
      border-radius: 50%;
      background: #fff;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
      transition: transform 0.2s ease;
    }
    .sw.on {
      background: var(--accent);
    }
    .sw.on::after {
      transform: translateX(18px);
    }
    .field {
      box-sizing: border-box;
      width: 100%;
      height: 48px;
      padding: 0 14px;
      border: 0;
      border-radius: 16px;
      outline: none;
      font: inherit;
      font-size: 15px;
      color: var(--text);
      background: var(--band);
    }
    input.field:focus,
    .field.select:focus-visible {
      box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--accent) 70%, transparent);
    }
    .field::placeholder {
      color: var(--text-2);
    }
    /* a dropdown with a checklist: the picked ones in the field, the list opens under it */
    .field.select {
      display: flex;
      align-items: center;
      gap: 10px;
      border: 0;
      text-align: left;
      cursor: pointer;
    }
    .field.select ha-icon {
      --mdc-icon-size: 20px;
      display: flex;
      flex: none;
      color: var(--text-2);
    }
    .field.select span {
      flex: 1;
      min-width: 0;
      font-weight: 600;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .field.select .placeholder {
      color: var(--text-2);
      font-weight: 500;
    }
    .field.select .count {
      flex: none;
      min-width: 20px;
      height: 20px;
      padding: 0 6px;
      box-sizing: border-box;
      border-radius: 10px;
      font-size: 12px;
      line-height: 20px;
      text-align: center;
      color: #fff;
      background: var(--accent);
    }
    .field.select .chev {
      transition: transform 0.2s ease;
    }
    .dropdown.open .field.select {
      border-radius: 16px 16px 0 0;
    }
    .dropdown.open .chev {
      transform: rotate(180deg);
    }
    .dropdown .checklist {
      border-radius: 0 0 16px 16px;
      box-shadow: 0 -1px 0 var(--line);
      max-height: 240px;
      overflow-y: auto;
    }
    .opt.check .box {
      flex: none;
      width: 22px;
      height: 22px;
      box-sizing: border-box;
      border-radius: 7px;
      border: 2px solid var(--text-2);
      display: grid;
      place-items: center;
    }
    .opt.check.cur .box {
      border-color: var(--accent);
      background: var(--accent);
    }
    .opt.check .box ha-icon {
      --mdc-icon-size: 16px;
      color: #fff;
    }
    .note {
      font-size: 12px;
      color: var(--text-2);
      margin: -6px 4px 0;
    }
    @media (prefers-reduced-motion: reduce) {
      .sheet {
        transition: opacity 0.15s ease !important;
        transform: none !important;
      }
      /* a pop-up centred by left: 50% keeps its half-width shift – only the slide goes */
      .sheet.pop {
        transform: translateX(-50%) !important;
      }
      :host([fit]) .sheet.pop:not(.narrow),
      :host([cover]) .sheet.pop:not(.narrow) {
        transform: none !important;
      }
    }
    /* its own glass: the window, not a card – the texts its surface sets (--g-text), white on the see-through ones */
    .sheet:not(.surface) {
      --g-text: var(--text);
      --g-text-2: var(--text-2);
    }
    .sheet.surface {
      --text: var(--g-text, #fff);
      --text-2: var(--g-text-2, rgba(255, 255, 255, 0.6));
      --band: color-mix(in srgb, var(--text) 10%, transparent);
      --line: color-mix(in srgb, var(--text) 9%, transparent);
      color: var(--text);
      padding-left: 18px;
      padding-right: 18px;
    }
    .sheet.surface.glass-flat,
    .sheet.surface.glass-none {
      --g-text: #fff;
      --g-text-2: rgba(255, 255, 255, 0.62);
    }
    /* a colour over the CSS glass (the WebGL glass takes it in its shader) */
    .sheet.surface.tinted:not(.lg-on) {
      background-image: linear-gradient(var(--sheet-tint), var(--sheet-tint)) !important;
    }
    /* no blur / none: the page behind dimmed more, so the window reads */
    .scrim.deep.open {
      background: rgba(0, 0, 0, 0.6);
    }
    /* none: no window at all – the controls on the page, dimmed well */
    .scrim.deep.none.open {
      background: rgba(0, 0, 0, 0.74);
    }
    .sheet.dialog.surface {
      border-radius: 30px;
    }
    .sheet.phone.surface {
      border-radius: 28px 28px 0 0;
    }
    /* own materials on the controls: their shapes stay */
    .chip.mat,
    .field.mat {
      border-radius: 999px;
    }
    .field.mat,
    .row.mat,
    .list.mat {
      border-radius: 16px;
    }
    .day.mat {
      border-radius: 50%;
    }
    .dropdown.open .field.select.mat {
      border-radius: 16px 16px 0 0;
    }
    .dropdown .checklist.mat {
      border-radius: 0 0 16px 16px;
    }
  `,
    // last: an element's material wins over its rules above
    materials,
  ];
}

if (!customElements.get("glass-sheet")) customElements.define("glass-sheet", GlassSheet);

export interface SheetHandle {
  update(): void;
  close(): void;
  readonly open: boolean;
}

/** The windows open now – in the page's body, or within a dashboard (its shadow root, out of document's reach). */
const openSheets = new Set<GlassSheet>();
export const anySheetOpen = () => [...openSheets].some((s) => s.isConnected);

/** A pop-up open: the page under it doesn't scroll (nor shows its scroll bar), as with Bubble Card's. */
let pageOverflow: string | undefined;
function lockPage(on: boolean) {
  coverPage(on);
  const root = document.documentElement;
  if (on && pageOverflow === undefined) {
    pageOverflow = root.style.overflow;
    root.style.overflow = "hidden";
  } else if (!on && pageOverflow !== undefined) {
    root.style.overflow = pageOverflow;
    pageOverflow = undefined;
  }
}

/** The sheets a card is in (a sidebar opened from a pop-up's card: the pop-up), through shadow roots. */
function sheetsAround(el?: HTMLElement): Set<Element> {
  const out = new Set<Element>();
  let n: Node | null | undefined = el;
  for (let i = 0; n && i < 60; i++) {
    if (n instanceof HTMLElement && n.localName === "glass-sheet") out.add(n);
    n = n.parentNode instanceof ShadowRoot ? n.parentNode.host : n.parentNode;
  }
  return out;
}

export function openSheet(opts: SheetOptions): SheetHandle {
  // one at a time – but the one its card is in stays open under it (a sidebar from a pop-up's card)
  const keep = sheetsAround(opts.host);
  // a pop-up in place of another (open, or closing as the address changed): the other gone at once,
  // this one coming in over the same dimmed page – no shrinking away first
  const others = new Set<GlassSheet>([...(document.querySelectorAll("glass-sheet") as NodeListOf<GlassSheet>), ...openSheets]);
  const swap = !!opts.popup && [...others].some((s) => !keep.has(s) && s.isConnected && s.opts?.popup);
  const last = swap ? [...others].find((s) => !keep.has(s) && s.opts?.popup && s.isStanding) : undefined;
  const from = last?.renderRoot.querySelector(".sheet")?.getBoundingClientRect();
  for (const s of others) if (!keep.has(s)) s.close(swap && !!s.opts?.popup);
  const el = document.createElement("glass-sheet") as GlassSheet;
  el.opts = opts;
  el.swap = swap;
  el.swapFrom = from;
  openSheets.add(el);
  if (opts.popup) lockPage(true);
  (opts.within?.isConnected ? opts.within : document.body).appendChild(el);
  return {
    update: () => el.requestUpdate(),
    close: () => el.close(),
    get open() {
      return el.isConnected;
    },
  };
}

/** A phone's floating docks (the rooms at the top, the tab bar at the bottom): where a full-screen side panel
 *  starts and ends, and how far in from the sides they stand – each edge 12 px where there is no dock.
 *  `frame`: a phone drawn in the page (Glass Studio's preview) – its docks, from its edges, in its own (zoomed) px. */
function dockEdges(frame?: HTMLElement): { top: number; bottom: number; x: number } {
  const docks: Element[] = [];
  const walk = (r: ParentNode, depth: number) => {
    if (depth > 12) return;
    for (const el of r.querySelectorAll("*")) {
      if (el.localName === "glass-dock") docks.push(el);
      if (el.shadowRoot) walk(el.shadowRoot, depth + 1);
    }
  };
  walk(frame ?? document, 0);
  const f = frame?.getBoundingClientRect();
  const z = (f && frame!.offsetHeight && f.height / frame!.offsetHeight) || 1;
  const screen = f ? { top: f.top, bottom: f.bottom, left: f.left } : { top: 0, bottom: window.innerHeight, left: 0 };
  const box = (d: Element) => (d.shadowRoot?.querySelector("nav.dock") ?? d).getBoundingClientRect();
  // (one moved away – a pop-up open over it – stands off the screen: left out)
  const shown = docks.filter((d) => {
    if (d.hasAttribute("in-header") || d.hasAttribute("inline") || d.hasAttribute("side") || d.hasAttribute("away")) return false;
    const b = box(d);
    return b.width > 0 && b.top >= screen.top && b.bottom <= screen.bottom;
  });
  const tops = shown.filter((d) => d.hasAttribute("top")).map(box);
  const bottoms = shown.filter((d) => !d.hasAttribute("top")).map(box);
  const top = tops.length ? (Math.min(...tops.map((b) => b.top)) - screen.top) / z : 12;
  const bottom = bottoms.length ? (screen.bottom - Math.max(...bottoms.map((b) => b.bottom))) / z : 12;
  const all = [...tops, ...bottoms];
  // (at most 16: a narrow dock in the middle – under a pop-up often the only one – does not narrow the sidebar)
  const x = all.length ? Math.min(16, Math.max(0, (Math.min(...all.map((b) => b.left)) - screen.left) / z)) : 12;
  return { top: Math.max(0, Math.round(top)), bottom: Math.max(0, Math.round(bottom)), x: Math.round(x) };
}
