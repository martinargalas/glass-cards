import { css, html, nothing } from "lit";
import { GlassElement } from "../core/glass-element";
import type { BaseCardConfig, GlassMode, HomeAssistant } from "../core/types";
import { registerCard } from "../core/registry";
import { makeEditor } from "../editor/editor";
import { popupSpec } from "../editor/specs";
import { buildChildren, forward, type ChildEl } from "../core/container";
import { settings } from "../core/settings";
import { openSheet, type SheetHandle } from "../core/sheet";
import type { Tint } from "../core/card-sidebar";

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
 *   header: false        # no title bar – e.g. with a glass-popup-header card as the first card
 *   glass: frosted       # its own glass (default: the window's dark / light glass)
 *   background_opacity: 0  # the window's own glass: its colour 0–100 (80 by day, 74 by night) –
 *   background_blur: 50    #   0 and a blur: only the page behind it, blurred (as Bubble's bg_opacity / bg_blur)
 *   scrim: none          # behind it: dim (default) | blur | none
 *   auto_close: 60       # closes after this many seconds untouched
 *   cards: [ … ]
 *
 * Bubble Card's pop-ups keep working as they did: this is the one for a dashboard without it.
 */
interface PopupConfig extends BaseCardConfig {
  hash: string;
  name?: string;
  icon?: string;
  cards?: BaseCardConfig[];
  width?: number | string;
  top?: number | string;
  radius?: number;
  header?: boolean;
  close_button?: boolean;
  header_sticky?: boolean;
  glass?: GlassMode;
  glass_tint?: Tint;
  /** its own glass (no `glass`): how much of its colour shows, 0–100, and its blur, px */
  background_opacity?: number;
  background_blur?: number;
  scrim?: "dim" | "blur" | "none";
  close_outside?: boolean;
  auto_close?: number;
  /** dashboard: over a glass dashboard's own box on a tablet or a computer (beside its docks, within its
   *  edges) instead of `width` and `top`; a phone's is the whole screen either way */
  fit?: "width" | "dashboard";
  /** between its cards, px (14) */
  gap?: number;
}

const len = (v: number | string | undefined) => (v === undefined || v === "" ? undefined : typeof v === "number" || /^-?\d+(\.\d+)?$/.test(String(v)) ? `${v}px` : String(v));

class GlassPopup extends GlassElement<PopupConfig> {
  private _sheet?: SheetHandle;
  private _els: ChildEl[] = [];

  static getConfigElement() {
    return makeEditor(popupSpec);
  }

  static getStubConfig() {
    return { hash: "#popup", name: "Pop-up", icon: "mdi:window-maximize", cards: [] };
  }

  protected override validateConfig(c: PopupConfig) {
    if (!c.hash || !String(c.hash).replace(/^#/, "")) throw new Error("`hash` is required, e.g. \"#lights\"");
    return { ...c, hash: `#${String(c.hash).replace(/^#/, "")}` };
  }

  protected watchedEntities() {
    return [];
  }

  protected override forwardHass(hass: HomeAssistant) {
    if (this._sheet?.open) forward(this._els, hass);
  }

  override connectedCallback() {
    super.connectedCallback();
    window.addEventListener("glass-dock-tap", this._onDockTap);
    window.addEventListener("location-changed", this._onNav);
    window.addEventListener("popstate", this._onNav);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    window.removeEventListener("glass-dock-tap", this._onDockTap);
    window.removeEventListener("location-changed", this._onNav);
    window.removeEventListener("popstate", this._onNav);
  }

  /** A floating dock's button (home, another page, a room) closes it – not its own button. */
  private _onDockTap = (e: Event) => {
    const link = (e as CustomEvent<{ link?: string }>).detail?.link;
    if (this._sheet?.open && !(link && this._config && link.endsWith(this._config.hash))) this._sheet.close();
  };

  /** Gone somewhere else (another page, back): its hash isn't in the address any more. */
  private _onNav = () => {
    if (this._sheet?.open && decodeURIComponent(location.hash) !== this._config?.hash) this._sheet.close();
  };

  /** Opened by its #hash (core/glass-element: the URL's #id finds it), or from outside. */
  override showSidebar() {
    this.openSidebar();
  }

  /** Its cards, made when it opens and dropped when it closes: an unopened pop-up costs nothing. */
  override openSidebar() {
    const c = this._config;
    if (!c) return;
    this._sheet?.close();
    this._els = buildChildren(c.cards ?? [], this._hass, { nested: false, mode: settings.mode });
    if (this._hass) forward(this._els, this._hass);
    const box = document.createElement("div");
    box.style.cssText = `display:flex;flex-direction:column;gap:${c.gap ?? 14}px`;
    box.append(...this._els);
    // over the dashboard's box: as tall as the pop-up, a card with `height: 100%` taking what its others leave
    const within = this._overlay();
    if (c.fit === "dashboard" && within) {
      box.style.height = "100%";
      (c.cards ?? []).forEach((cc, i) => {
        const el = this._els[i];
        if (el && String((cc as { height?: unknown }).height ?? "").trim() === "100%") el.style.cssText += ";flex:1 1 0;min-height:0";
      });
    }
    this._sheet = openSheet({
      popup: true,
      title: c.name ?? "",
      icon: c.icon,
      header: c.header,
      closeButton: c.close_button,
      headerSticky: c.header_sticky,
      width: len(c.width),
      top: len(c.top),
      radius: len(c.radius),
      glass: c.glass,
      tint: c.glass_tint,
      opacity: c.background_opacity,
      blur: c.background_blur,
      scrim: c.scrim,
      closeOutside: c.close_outside,
      autoClose: c.auto_close,
      // in a glass dashboard's overlay: drawn there, under its docks and beside its side docks
      within,
      fit: c.fit === "dashboard",
      host: this,
      dark: this.nightNow(),
      render: () => html`${box}`,
      onClose: () => {
        this._els = [];
        this._sheet = undefined;
        this.sidebarClosed();
      },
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
