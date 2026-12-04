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
  [list: string]: unknown;
}

/** A sidebar's parts, in the order it shows them unless `order` says otherwise: what the card shows by itself on top
 *  ("top"), the groups of rows (choices and numbers are one: "selects"), the cards added. */
export const SIDEBAR_PARTS = ["top", "switches", "buttons", "pills", "selects", "counters", "charts", "meters", "cards"] as const;

/** How a sidebar lays out its parts (glass-device-panel's order / gap / padding / align / justify). */
export const SIDEBAR_LAYOUT = ["order", "gap", "padding", "align", "justify", "tile_glass", "tile_tint", "control_glass", "control_tint"] as const;

/** A tint as CSS: "r, g, b" and the alpha (strength 100 ≈ 0.6). */
export function tintRgb(t: unknown): { rgb: string; a: number } | undefined {
  if (!t || typeof t !== "object") return undefined;
  const c = (t as Tint).color;
  let rgb: number[] | undefined;
  if (Array.isArray(c) && c.length === 3) rgb = c.map(Number);
  else if (typeof c === "string" && /^#?[0-9a-f]{6}$/i.test(c)) rgb = [0, 2, 4].map((i) => parseInt(c.replace("#", "").slice(i, i + 2), 16));
  if (!rgb || rgb.some((x) => Number.isNaN(x))) return undefined;
  const strength = Math.min(100, Math.max(0, Number((t as Tint).strength ?? 30)));
  return { rgb: rgb.join(", "), a: (strength / 100) * 0.6 };
}

/** A panel level's glass as the material of a part (a button, a well): the nearest one. */
export function glassMaterial(g: GlassMode): Material {
  const map: Partial<Record<GlassMode, Material>> = { liquid: "liquid", "dark-liquid": "dark-liquid", frosted: "frosted", light: "frosted", flat: "flat", solid: "dark", home: "home", none: "none" };
  return map[g] ?? "liquid";
}

/** The sidebar's window: the edge it comes from, its glass and the colour over it (a card's `sidebar`, an appliance's panel_*). */
export function sidebarWindow(c: Record<string, unknown> | undefined, prefix = ""): { left?: boolean; glass?: GlassMode; tint?: Tint } {
  const g = c?.[prefix + "glass"] as GlassMode | undefined;
  const tint = c?.[prefix + "glass_tint"] as Tint | undefined;
  return { left: c?.[prefix + "side"] === "left" || undefined, glass: g || undefined, tint: tintRgb(tint) ? tint : undefined };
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

/** A sidebar's panel with its layout: a glass-device-panel gets the keys, any other card goes on top of one. */
export function withLayout(panel: BaseCardConfig, lay: Record<string, unknown>): BaseCardConfig {
  if (!Object.keys(lay).length) return panel;
  if (panel.type === "custom:glass-device-panel") return { ...panel, ...lay };
  return { type: "custom:glass-device-panel", card: panel, ...lay } as BaseCardConfig;
}

/** the simple rows a sidebar holds (glass-device-panel's lists) */
export const SIDEBAR_ROWS = ["switches", "buttons", "pills", "selects", "numbers", "charts", "meters"] as const;

/** What a card's sidebar shows: a device panel of its rows, its cards under them (nothing in it: none). */
export function sidebarPanel(sb?: CardSidebar): BaseCardConfig | undefined {
  if (!sb || typeof sb !== "object") return undefined;
  const out: Record<string, unknown> = { type: "custom:glass-device-panel" };
  for (const k of SIDEBAR_ROWS) if (Array.isArray(sb[k]) && (sb[k] as unknown[]).length) out[k] = sb[k];
  if (Array.isArray(sb.cards) && sb.cards.length) out.cards = sb.cards;
  return Object.keys(out).length > 1 ? ({ ...out, ...sidebarLayout(sb) } as BaseCardConfig) : undefined;
}
