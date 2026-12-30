import { rgbOf } from "./colors";
import type { BaseCardConfig, GlassMode } from "./types";
import type { Material } from "./materials";

/**
 * A glass card's own sidebar – opened by a gesture over the card (`sidebar_opens`), from the right edge
 * (a phone: from the bottom), as an appliance's or a tile's opens:
 *
 *   sidebar_opens: tap            # tap | double_tap | hold – none: no sidebar (the card as before)
 *   sidebar:
 *     title: Living room          # its title; none: the card's name
 *     pills: [sensor.co2]         # the simple rows (glass-device-panel's lists) …
 *     switches: [switch.fan]
 *     cards:                      # … and any cards under them – glass, HACS, Home Assistant's
 *       - type: custom:glass-thermostat
 *         entity: climate.living_room
 *     icon: mdi:sofa               # by its title
 *     order: [cards, top, pills]   # its parts top to bottom (SIDEBAR_PARTS); the rest after, in their usual order
 *     gap: 14                      # px between its parts
 *     padding: 0 4px
 *     align: stretch               # stretch | start | center | end
 *     justify: start               # start | center | end | space-between | space-evenly
 *     side: left                   # the edge it comes in from: right (default) | left
 *     glass: frosted               # as a panel's levels: its window's glass and colour …
 *     glass_tint: { color: [40, 60, 120], strength: 30 }
 *     tile_glass: liquid           # … its cards and wells (groups of rows, graphs) …
 *     tile_tint: { color: [255, 255, 255], strength: 20 }
 *     control_glass: frosted       # … its buttons, chips, pills, switches and ± (and the controls of its cards)
 *     control_tint: { color: [124, 140, 240], strength: 40 }
 *     id: living                   # open it from anywhere: action open-sidebar (sidebar: living) or the URL's #living
 *     header: false                # no title bar (its title and ×) – a header card of your own on top instead
 *     close_button: false          # the title without its ×
 *     header_height: 60            # px, the title bar's height; close_size: 52 – its × (44)
 *     header_sticky: false         # the title scrolls away with the content (default: it stays)
 *     width: 480                   # px (or any CSS length, e.g. 30vw); default 400
 *     height: auto                 # full (the whole height, default) | auto (as tall as its content)
 *     position: center             # with height auto: top | center | bottom
 *     inset: 16                    # its distance from the screen's edges (px, default 12)
 *     radius: 24                   # its corners (px, default 30)
 *     phone: full                  # on a phone: full (the whole screen, default) | side | bottom (a sheet from the bottom)
 *     scrim: blur                  # behind it: dim (default) | blur | none (the dashboard stays usable)
 *     close_outside: false         # a tap beside it doesn't close it
 *     push: true                   # the dashboard moves aside for it instead of lying under it
 *     auto_close: 30               # closes after this many seconds untouched (a wall tablet)
 *     footer:                      # buttons at the bottom that stay in view (as the buttons rows; an appliance's
 *       - entity: script.good_night  #   and a tile's `footer` at the card's top level)
 *         close: true                # pressed: the sidebar closes too
 *       - name: Kitchen
 *         icon: mdi:silverware-fork-knife
 *         open_sidebar: kitchen      # opens another sidebar (its id)
 *
 * It is a panel of one column: one part under another. An appliance's and a tile's keep the same at the card's
 * top level as panel_title, panel_icon, panel_order, panel_gap, panel_padding, panel_align, panel_justify,
 * panel_side, panel_glass, panel_glass_tint, panel_tile_glass, panel_tile_tint, panel_control_glass, panel_control_tint.
 */
/** A colour over a glass, as a panel's glass_tint: [r, g, b] or "#rrggbb", strength 0–100 (100 ≈ 60 % colour). */
export type Tint = { color?: number[] | string; strength?: number };

export type SidebarGesture = "tap" | "double_tap" | "hold";

export interface CardSidebar {
  title?: string;
  /** false: the card's own part (Air's details, a light's settings, the alarms) left out */
  own?: boolean;
  cards?: BaseCardConfig[];
  icon?: string;
  order?: string[];
  gap?: number;
  padding?: string;
  align?: string;
  justify?: string;
  side?: "left" | "right";
  glass?: GlassMode;
  glass_tint?: Tint;
  tile_glass?: GlassMode;
  tile_tint?: Tint;
  control_glass?: GlassMode;
  control_tint?: Tint;
  id?: string;
  header?: boolean;
  close_button?: boolean;
  header_sticky?: boolean;
  header_height?: number | string;
  close_size?: number | string;
  width?: number | string;
  height?: "full" | "auto";
  position?: "top" | "center" | "bottom";
  inset?: number | string;
  radius?: number;
  phone?: "bottom" | "side" | "full";
  scrim?: "dim" | "blur" | "none";
  close_outside?: boolean;
  push?: boolean;
  auto_close?: number;
  footer?: unknown[];
  [list: string]: unknown;
}

/** A sidebar's parts, in the order it shows them unless `order` says otherwise: what the card shows by itself on top
 *  ("top"), the groups of rows (choices and numbers are one: "selects"), the cards added. */
export const SIDEBAR_PARTS = ["top", "switches", "buttons", "pills", "selects", "counters", "charts", "meters", "cards"] as const;

/** How a sidebar lays out its parts (glass-device-panel's order / gap / padding / align / justify). */
export const SIDEBAR_LAYOUT = ["order", "gap", "padding", "align", "justify", "tile_glass", "tile_tint", "control_glass", "control_tint"] as const;

/** The window's own keys (of a card's `sidebar`; an appliance's and a tile's with panel_). */
export const SIDEBAR_WINDOW = [
  "side", "glass", "glass_tint", "id", "header", "close_button", "header_sticky", "header_height", "close_size", "width", "height", "position", "inset", "radius",
  "phone", "scrim", "close_outside", "push", "auto_close",
] as const;

/** How the sidebar's window is drawn and behaves (glass-sheet's options for a side panel). */
export interface SidebarWindow {
  left?: boolean;
  glass?: GlassMode;
  tint?: Tint;
  header?: boolean;
  closeButton?: boolean;
  headerSticky?: boolean;
  headerHeight?: string;
  closeSize?: string;
  width?: string;
  height?: "full" | "auto";
  position?: "top" | "center" | "bottom";
  inset?: string;
  radius?: string;
  phoneMode?: "bottom" | "side" | "full";
  scrim?: "dim" | "blur" | "none";
  closeOutside?: boolean;
  push?: boolean;
  autoClose?: number;
}

const len = (v: unknown) => (v === undefined || v === null || v === "" ? undefined : typeof v === "number" || /^\d*\.?\d+$/.test(String(v).trim()) ? `${String(v).trim()}px` : String(v));

/** A tint as CSS: "r, g, b" and the alpha (strength 100 ≈ 0.6). */
export function tintRgb(t: unknown): { rgb: string; a: number } | undefined {
  if (!t || typeof t !== "object") return undefined;
  const rgb = rgbOf((t as Tint).color);
  if (!rgb) return undefined;
  const strength = Math.min(100, Math.max(0, Number((t as Tint).strength ?? 30)));
  return { rgb: rgb.join(", "), a: (strength / 100) * 0.6 };
}

/** A panel level's glass as the material of a part (a button, a well): the nearest one. */
export function glassMaterial(g: GlassMode): Material {
  const map: Partial<Record<GlassMode, Material>> = { liquid: "liquid", "dark-liquid": "dark-liquid", frosted: "frosted", light: "frosted", flat: "flat", solid: "dark", home: "home", none: "none" };
  return map[g] ?? "liquid";
}

/** The sidebar's window: the edge it comes from, its glass and the colour over it (a card's `sidebar`, an appliance's panel_*). */
export function sidebarWindow(c: Record<string, unknown> | undefined, prefix = ""): SidebarWindow {
  const v = (k: string) => c?.[prefix + k];
  const g = v("glass") as GlassMode | undefined;
  const tint = v("glass_tint") as Tint | undefined;
  const out: SidebarWindow = {
    left: v("side") === "left" || undefined,
    glass: g || undefined,
    tint: tintRgb(tint) ? tint : undefined,
    header: v("header") === false ? false : undefined,
    closeButton: v("close_button") === false ? false : undefined,
    headerSticky: v("header_sticky") === false ? false : undefined,
    headerHeight: len(v("header_height")),
    closeSize: len(v("close_size")),
    width: len(v("width")),
    height: v("height") === "auto" ? "auto" : undefined,
    position: (["top", "center", "bottom"] as const).find((x) => x === v("position")),
    inset: len(v("inset")),
    radius: len(v("radius")),
    phoneMode: (["side", "full", "bottom"] as const).find((x) => x === v("phone")),
    scrim: (["blur", "none"] as const).find((x) => x === v("scrim")),
    closeOutside: v("close_outside") === false ? false : undefined,
    push: v("push") === true || undefined,
    autoClose: Number(v("auto_close")) > 0 ? Number(v("auto_close")) : undefined,
  };
  for (const k of Object.keys(out) as (keyof SidebarWindow)[]) if (out[k] === undefined) delete out[k];
  return out;
}

/** Its id (`sidebar.id`, an appliance's or a tile's panel_id): open-sidebar and the URL's #id open it. */
export function sidebarId(c: Record<string, unknown> | undefined): string | undefined {
  const sb = c?.sidebar as Record<string, unknown> | undefined;
  // a glass-popup: its #hash
  const id = (sb && typeof sb === "object" ? sb.id : undefined) ?? c?.panel_id ?? (c?.type === "custom:glass-popup" ? c.hash : undefined);
  return id ? String(id).replace(/^#/, "") : undefined;
}

/** A sidebar's layout keys: of a card's `sidebar` (prefix ""), of an appliance or a tile (prefix "panel_"). */
export function sidebarLayout(c: Record<string, unknown> | undefined, prefix = ""): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const k of SIDEBAR_LAYOUT) {
    const v = c?.[prefix + k];
    if (v !== undefined && v !== "" && !(Array.isArray(v) && !v.length)) out[k] = v;
  }
  return out;
}

/**
 * A sidebar's (and a glass pop-up's) column as CSS: the gap between its parts, its padding, how they
 * align and gather, and the colours over its cards' and controls' glass (tile_tint / control_tint).
 * Empty values remove what was set before.
 */
export function columnStyle(c: Record<string, unknown>): Record<string, string | undefined> {
  const gap = c.gap;
  const align = c.align as string | undefined;
  const justify = c.justify as string | undefined;
  const out: Record<string, string | undefined> = {
    gap: typeof gap === "number" ? `${gap}px` : gap ? String(gap) : undefined,
    padding: c.padding ? String(c.padding) : undefined,
    "align-items": align && align !== "stretch" ? (align === "start" || align === "end" ? `flex-${align}` : align) : undefined,
    "justify-content": justify && justify !== "start" ? (justify === "end" ? "flex-end" : justify) : undefined,
  };
  for (const [key, level] of [["tile_tint", "tile"], ["control_tint", "control"]] as const) {
    const t = tintRgb(c[key]);
    out[`--glass-${level}-tint`] = t?.rgb;
    out[`--glass-${level}-tint-a`] = t ? String(t.a) : undefined;
  }
  return out;
}

/** columnStyle on an element: set, or removed when empty. */
export function setColumnStyle(el: HTMLElement, c: Record<string, unknown>) {
  for (const [k, v] of Object.entries(columnStyle(c))) v ? el.style.setProperty(k, v) : el.style.removeProperty(k);
}

/** A sidebar's panel with its layout: a glass-device-panel gets the keys, any other card goes on top of one. */
export function withLayout(panel: BaseCardConfig, lay: Record<string, unknown>): BaseCardConfig {
  if (!Object.keys(lay).length) return panel;
  if (panel.type === "custom:glass-device-panel") return { ...panel, ...lay };
  return { type: "custom:glass-device-panel", card: panel, ...lay } as BaseCardConfig;
}

/** the simple rows a sidebar holds (glass-device-panel's lists) */
export const SIDEBAR_ROWS = ["switches", "buttons", "pills", "selects", "numbers", "charts", "meters", "footer"] as const;

/** What a card's sidebar shows: a device panel of its rows, its cards under them (nothing in it: none). */
export function sidebarPanel(sb?: CardSidebar): BaseCardConfig | undefined {
  if (!sb || typeof sb !== "object") return undefined;
  const out: Record<string, unknown> = { type: "custom:glass-device-panel" };
  for (const k of SIDEBAR_ROWS) if (Array.isArray(sb[k]) && (sb[k] as unknown[]).length) out[k] = sb[k];
  if (Array.isArray(sb.cards) && sb.cards.length) out.cards = sb.cards;
  return Object.keys(out).length > 1 ? ({ ...out, ...sidebarLayout(sb) } as BaseCardConfig) : undefined;
}
