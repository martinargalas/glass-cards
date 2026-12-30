import { mergeConfig } from "./container";
import { mergeDeep, nightDiff } from "./night";

/**
 * A card's settings for the phone alone: `responsive: { mobile: … }`, edited as if they were the card's own.
 *
 *   phoneView(card)          – the card as the phone has it: its settings with the phone's over them
 *   withPhone(card, edited)  – the card with what `edited` changes on that view written for the phone only
 *
 * What a card holds (its cards, its sidebar) is one for all screens, as is what decides which layout a
 * dashboard has: those keys are read from and written to the card itself.
 */

type Cfg = Record<string, any>;
const isObj = (v: unknown): v is Cfg => !!v && typeof v === "object" && !Array.isArray(v);
const none = (v: unknown) => v === undefined || v === null || v === "";
const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);

const SHARED = new Set(["type", "cards", "card", "sidebar_cards", "visibility", "visible_on", "studio_name", "responsive"]);
const DASHBOARD = new Set([
  ...["header", "top", "left", "main", "areas", "overlay", "overlay_source", "preset", "grid"],
  ...["layout", "breakpoint", "breakpoints", "appearance", "demo", "motion", "animations"],
]);

/** One for all screens: the keys above, a sidebar's own object, a list of pages with cards. */
function shared(k: string, v: unknown, dashboard: boolean): boolean {
  if (SHARED.has(k) || (dashboard && DASHBOARD.has(k))) return true;
  if ((k === "sidebar" || k === "panel") && isObj(v)) return true;
  return Array.isArray(v) && v.some((x) => isObj(x) && Array.isArray(x.cards));
}

function split(o: Cfg | undefined, dashboard: boolean): { own: Cfg; rest: Cfg } {
  const own: Cfg = {};
  const rest: Cfg = {};
  for (const [k, v] of Object.entries(o ?? {})) (shared(k, v, dashboard) ? rest : own)[k] = v;
  return { own, rest };
}

/** What `next` changes on `base`, in mergeConfig's terms (null: taken away). What `prev` had set and is as it was stays set. */
function diff(base: Cfg, next: Cfg, prev?: Cfg): Cfg | undefined {
  const out: Cfg = {};
  for (const k of new Set([...Object.keys(base), ...Object.keys(next)])) {
    const a = base[k];
    const b = next[k];
    const p = prev?.[k];
    if (none(b)) {
      if (!none(a)) out[k] = p === "" ? "" : null;
    } else if (isObj(a) && isObj(b)) {
      const d = diff(a, b, isObj(p) ? p : undefined);
      if (d) out[k] = d;
    } else if (!same(a, b) || (!none(p) && same(p, b))) out[k] = b;
  }
  return Object.keys(out).length ? out : undefined;
}

const views = new WeakMap<object, Cfg>();

/** The card as the phone has it, without `responsive`. The same object back while the card is unchanged. */
export function phoneView(raw: Cfg, dashboard = false): Cfg {
  const hit = views.get(raw);
  if (hit) return hit;
  const { responsive, ...base } = raw;
  const { own } = split(responsive?.mobile, dashboard);
  let out: Cfg;
  if (!dashboard) out = mergeConfig(base, own);
  else {
    // the dashboard takes the night first and the phone over it: its phone's night is `dark: { responsive: … }`
    const { dark, ...day } = base;
    const { responsive: nr, ...night } = (dark ?? {}) as Cfg;
    delete own.dark;
    const dayView = mergeConfig(day, own);
    const d = nightDiff(dayView, mergeConfig(mergeDeep(day, night), mergeDeep(own, split(nr?.mobile, true).own)));
    out = d ? { ...dayView, dark: d } : dayView;
  }
  views.set(raw, out);
  return out;
}

/** `cfg` with `mobile` as its phone's block (empty: none). */
function putMobile(cfg: Cfg, responsive: Cfg | undefined, mobile: Cfg): Cfg {
  const { mobile: _, ...others } = responsive ?? {};
  const next = Object.keys(mobile).length ? { ...others, mobile } : others;
  return Object.keys(next).length ? { ...cfg, responsive: next } : cfg;
}

/** The card with what `next` (its phone view, edited) changes kept for the phone alone. */
export function withPhone(raw: Cfg, next: Cfg, dashboard = false): Cfg {
  const { responsive, ...base } = raw;
  const out: Cfg = { ...base };
  // what is one for all screens goes to the card itself
  for (const k of new Set([...Object.keys(base), ...Object.keys(next)])) {
    if (k === "responsive" || !shared(k, next[k] ?? base[k], dashboard)) continue;
    if (none(next[k])) delete out[k];
    else out[k] = next[k];
  }
  const prev = split(responsive?.mobile, dashboard);
  const mine = (c: Cfg) => split(c, dashboard).own;
  if (!dashboard) return putMobile(out, responsive, { ...prev.rest, ...diff(mine(base), mine(next), prev.own) });

  const { dark, ...day } = base;
  const { dark: nextDark, ...nextDay } = next;
  const { responsive: nr, ...night } = (dark ?? {}) as Cfg;
  const own = diff(mine(day), mine(nextDay), prev.own) ?? {};
  const prevNight = split(nr?.mobile, true);
  // by night the phone has its day's settings already: only what the night changes on them is kept
  const before = mergeConfig(mergeDeep(mine(day), mine(night)), own);
  const ownNight = diff(before, mergeDeep(mine(nextDay), mine(nextDark ?? {})), prevNight.own) ?? {};
  const nextNight = putMobile(night, nr, { ...prevNight.rest, ...ownNight });
  if (Object.keys(nextNight).length) out.dark = nextNight;
  else delete out.dark;
  return putMobile(out, responsive, { ...prev.rest, ...own });
}

/** The order among its siblings is arranged by dragging, not one of the settings. */
const settings = (own: Cfg): string[] =>
  Object.keys(own).filter((k) => k !== "view_layout" || !isObj(own[k]) || Object.keys(own[k]).some((x) => x !== "order"));

/** How many settings the phone has of its own. */
export function phoneCount(raw: Cfg, dashboard = false): number {
  const night = dashboard ? split(raw.dark?.responsive?.mobile, true).own : {};
  return new Set([...settings(split(raw.responsive?.mobile, dashboard).own), ...settings(night)]).size;
}

/** The card without the phone's own settings; its place among the others there stays. */
export function withoutPhone(raw: Cfg, dashboard = false): Cfg {
  const { responsive, ...out } = raw;
  const strip = (m: Cfg | undefined): Cfg => {
    const { own, rest } = split(m, dashboard);
    const order = own.view_layout?.order;
    return order === undefined ? rest : { ...rest, view_layout: { order } };
  };
  if (dashboard && out.dark?.responsive) {
    const { responsive: nr, ...night } = out.dark as Cfg;
    const dark = putMobile(night, nr, strip(nr.mobile));
    if (Object.keys(dark).length) out.dark = dark;
    else delete out.dark;
  }
  return putMobile(out, responsive, strip(responsive?.mobile));
}
