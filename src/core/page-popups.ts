/**
 * A glass pop-up that is a page of the dashboard (`fit: page`): kept among the pop-ups and opened by its #hash or a dock's
 * button like any other, but drawn in the page itself – no window over it. It goes where the dock's other pages are: a dock
 * with a `group` has a button for it (`link: "#rooms"`), and the panel holding the cards shown for that group's picks takes
 * it as one more of them. The page scrolls, turns its pages and lies under other pop-ups as the rest of the dashboard.
 *
 * No such dock or panel: the pop-up stays a window over the dashboard (as `fit: dashboard`).
 */
export interface PagePlace {
  /** the select group of the dock's pages, and the page's id in it */
  group: string;
  id: string;
}

type Cfg = Record<string, any>;

/** What a config made here stands for in the dashboard's own (Glass Studio finds the card by it). */
const origins = new WeakMap<object, object>();
export function cardOrigin<T extends object>(c: T): T {
  let o: object = c;
  for (let n = origins.get(o); n; n = origins.get(o)) o = n;
  return o as T;
}
const from = <T extends object>(made: T, source: object): T => (origins.set(made, source), made);

const hashOf = (h: unknown) => `#${String(h ?? "").replace(/^#/, "")}`;
const linkOf = (it: Cfg | undefined) => it?.link ?? it?.tap_action?.navigation_path;
const isPagePopup = (c: Cfg | undefined) => c?.type === "custom:glass-popup" && c.fit === "page" && !!c.hash;
const isDock = (c: Cfg | undefined) => c?.type === "custom:glass-dock" && !!c.group;
const listsOf = (dock: Cfg): Cfg[][] => [dock.items, ...Object.values((dock.responsive ?? {}) as Cfg).map((r: any) => r?.items)].filter(Array.isArray);
/** Shown for a pick of the group. */
const shownFor = (c: Cfg | undefined, group: string) => [c?.visibility ?? []].flat().some((v: any) => v?.condition === "select" && String(v.group) === group);

/** The way to the panel whose cards are the group's pages: indexes down from `list` (undefined: none here). */
function hostIn(list: Cfg[], group: string): number[] | undefined {
  for (const [i, c] of list.entries()) {
    if (!Array.isArray(c?.cards)) continue;
    if (c.cards.some((x: Cfg) => shownFor(x, group))) return [i];
    const deeper = hostIn(c.cards, group);
    if (deeper) return [i, ...deeper];
  }
  return undefined;
}

const AREAS = ["header", "top", "left", "main", "right"];
/** The lists of cards of the dashboard's areas, each with how to put another in its place. */
const areasOf = (c: Cfg): { list: Cfg[]; put: (out: Cfg, list: Cfg[]) => void }[] => [
  ...AREAS.filter((k) => Array.isArray(c[k])).map((k) => ({ list: c[k] as Cfg[], put: (out: Cfg, l: Cfg[]) => void (out[k] = l) })),
  ...Object.keys(c.areas ?? {})
    .filter((k) => Array.isArray(c.areas[k]))
    .map((k) => ({ list: c.areas[k] as Cfg[], put: (out: Cfg, l: Cfg[]) => void (out.areas = { ...out.areas, [k]: l }) })),
];

/** The dashboard's pop-ups that are pages of it, by #hash. `c`: its config as this device has it. */
export function pagePlaces(c: Cfg | undefined): Map<string, PagePlace> {
  const out = new Map<string, PagePlace>();
  const overlay = (c?.overlay ?? []) as Cfg[];
  if (!Array.isArray(overlay)) return out;
  for (const p of overlay) {
    if (!isPagePopup(p)) continue;
    const hash = hashOf(p.hash);
    const dock = overlay.find((d) => isDock(d) && listsOf(d).some((l) => l.some((it) => linkOf(it) === hash)));
    const group = dock && String(dock.group);
    if (group && areasOf(c!).some((a) => hostIn(a.list, group))) out.set(hash, { group, id: hash.slice(1) });
  }
  return out;
}

/** The dashboard's config with those pop-ups' cards in the page, and the dock's buttons for them picking the page. */
export function placePages<T extends object>(config: T): T {
  const places = pagePlaces(config as Cfg);
  if (!places.size) return config;
  const c: Cfg = { ...(config as Cfg) };
  for (const p of (config as Cfg).overlay as Cfg[]) {
    const at = isPagePopup(p) ? places.get(hashOf(p.hash)) : undefined;
    if (!at) continue;
    const when = { condition: "select", group: at.group, id: at.id };
    const cards = (p.cards ?? []) as Cfg[];
    // one card (a panel): it is the page; more: one under another, as in a pop-up
    const page: Cfg =
      cards.length === 1
        ? from({ ...cards[0], visibility: [...[cards[0].visibility ?? []].flat(), when] }, cards[0])
        : from({ type: "custom:glass-panel", layout: "column", glass: "none", padding: 0, gap: p.gap ?? 14, cards, visibility: [when] }, p);
    for (const a of areasOf(c)) {
      const way = hostIn(a.list, at.group);
      if (!way) continue;
      const put = (list: Cfg[], [i, ...rest]: number[]): Cfg[] =>
        list.map((x, k) => (k === i ? from({ ...x, cards: rest.length ? put(x.cards, rest) : [...x.cards, page] }, x) : x));
      a.put(c, put(a.list, way));
      break;
    }
  }
  const items = (list: Cfg[], group: string) =>
    list.map((it) => {
      const at = places.get(String(linkOf(it)));
      if (!at || at.group !== group) return it;
      const { link: _link, tap_action: _tap, ...rest } = it;
      return { ...rest, id: at.id };
    });
  c.overlay = (c.overlay as Cfg[]).map((d) => {
    if (!isDock(d) || !listsOf(d).some((l) => l.some((it) => places.has(String(linkOf(it)))))) return d;
    const g = String(d.group);
    const made: Cfg = { ...d, ...(Array.isArray(d.items) ? { items: items(d.items, g) } : {}) };
    if (d.responsive) made.responsive = Object.fromEntries(Object.entries(d.responsive as Cfg).map(([m, r]: [string, any]) => [m, Array.isArray(r?.items) ? { ...r, items: items(r.items, g) } : r]));
    return from(made, d);
  });
  return c as T;
}
