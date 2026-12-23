import type { PeriodKind, PeriodSource } from "./period";
import type { ActionConfig } from "./types";
import type { Condition } from "./conditions";

/** bottom_menu: buttons – a choice each (a camera to show, say): what a tap does, and when it is the lit one. */
export interface MenuButton {
  name: string;
  tap_action?: ActionConfig;
  active?: Condition;
}

/**
 * A glass-popup's bottom menu: what the dashboard's dock at the bottom shows while it is open – its
 * pages, the periods of a period group, other pop-ups (a theme's), buttons of its own (its cameras), the choices
 * of a select group as its card offers them (the rooms panels with a `room_group` offer: `menu_group: devices_room`), nothing of its
 * own (off: the dock as it is) or no dock at all (hidden).
 */
export type MenuKind = "off" | "hidden" | "pages" | "dots" | "periods" | "popups" | "buttons" | "select";

/** What a pop-up's bottom menu is (its `bottom_menu`, or the older `dock:` and `pages` worked out). */
export function popupMenu(c: Record<string, any>): {
  kind: MenuKind;
  periods: PeriodKind[];
  source: PeriodSource;
  popups: { name: string; hash: string }[];
  buttons: MenuButton[];
  group: string;
} {
  const buttons: MenuButton[] = Array.isArray(c.menu_buttons) ? c.menu_buttons.filter((b: unknown) => b && typeof b === "object") : [];
  const d = c.dock && typeof c.dock === "object" ? c.dock : undefined;
  const pages = Array.isArray(c.pages) && c.pages.length > 0;
  const popups = (Array.isArray(c.menu_popups) && c.menu_popups.length ? c.menu_popups : d?.pages) ?? [];
  const periods: PeriodKind[] = (Array.isArray(c.periods) && c.periods.length ? c.periods : d?.periods?.length ? d.periods : undefined) ?? ["day", "week", "month", "year"];
  const kind: MenuKind =
    c.bottom_menu ?? (pages && !d?.periods?.length ? "pages" : d?.pages?.length ? "popups" : d ? "periods" : Array.isArray(c.menu_popups) && c.menu_popups.length ? "popups" : c.period_group || c.periods ? "periods" : "off");
  const source: PeriodSource = { ...(d ?? {}), group: c.period_group || d?.group };
  delete (source as any).periods;
  delete (source as any).pages;
  const group = typeof c.menu_group === "string" ? c.menu_group : "";
  return {
    kind: (kind === "pages" || kind === "dots") && !pages ? "off" : kind === "popups" && !popups.length ? "off" : kind === "buttons" && !buttons.length ? "off" : kind === "select" && !group ? "off" : kind,
    periods,
    source,
    popups,
    buttons,
    group,
  };
}

