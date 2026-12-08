import type { PeriodKind, PeriodSource } from "./period";

/**
 * A glass-popup's bottom menu: what the dashboard's dock at the bottom shows while it is open – its
 * pages, the periods of a period group, other pop-ups (a theme's) or nothing of its own.
 */
export type MenuKind = "off" | "pages" | "periods" | "popups";

/** What a pop-up's bottom menu is (its `bottom_menu`, or the older `dock:` and `pages` worked out). */
export function popupMenu(c: Record<string, any>): { kind: MenuKind; periods: PeriodKind[]; source: PeriodSource; popups: { name: string; hash: string }[] } {
  const d = c.dock && typeof c.dock === "object" ? c.dock : undefined;
  const pages = Array.isArray(c.pages) && c.pages.length > 0;
  const popups = (Array.isArray(c.menu_popups) && c.menu_popups.length ? c.menu_popups : d?.pages) ?? [];
  const periods: PeriodKind[] = (Array.isArray(c.periods) && c.periods.length ? c.periods : d?.periods?.length ? d.periods : undefined) ?? ["day", "week", "month", "year"];
  const kind: MenuKind =
    c.bottom_menu ?? (pages && !d?.periods?.length ? "pages" : d?.pages?.length ? "popups" : d ? "periods" : Array.isArray(c.menu_popups) && c.menu_popups.length ? "popups" : c.period_group || c.periods ? "periods" : "off");
  const source: PeriodSource = { ...(d ?? {}), group: c.period_group || d?.group };
  delete (source as any).periods;
  delete (source as any).pages;
  return { kind: kind === "pages" && !pages ? "off" : kind === "popups" && !popups.length ? "off" : kind, periods, source, popups };
}

