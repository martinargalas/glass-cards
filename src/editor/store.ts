/*
 * The large editor outside HA's card dialog: lists dashboards, finds their
 * glass-dashboard cards and saves straight to HA (lovelace/config/save) – with what
 * others changed meanwhile merged in (./merge) and the previous version kept in the
 * browser (IndexedDB), to put back with "Undo the last save".
 */

import { DEMO_DASHBOARD, DEMO_POPUPS, HOUSE_DASHBOARD, HOUSE_POPUPS, ROOMS_DASHBOARD, ROOMS_POPUPS } from "../demo/dashboard";
import { mergeConfig } from "../core/container";
import { cardKind, forgetSources, overlayCards, type OverlaySource } from "../core/layout";
import { DEMO_NEWS } from "../demo/news";
import { DEMO_URLS, popupsOf, stampState, sumOf, usesPopups, type DemoKind, type Stamp } from "../demo/stamp";
import { DEMO_VERSIONS } from "../demo/versions";

export { popupsOf, type DemoKind };

type WS = { callWS<T>(m: Record<string, unknown>): Promise<T> };
type Cfg = Record<string, any>;
type Path = (string | number)[];

export interface DashInfo {
  /** url_path; null = the default dashboard (Overview) */
  url: string | null;
  title: string;
  mode: "storage" | "yaml";
  /** not in the sidebar */
  hidden?: boolean;
}

export async function listDashboards(hass: WS): Promise<DashInfo[]> {
  const [list, info] = await Promise.all([
    hass.callWS<any[]>({ type: "lovelace/dashboards/list" }).catch(() => []),
    hass.callWS<{ mode?: string }>({ type: "lovelace/info" }).catch(() => ({ mode: "storage" })),
  ]);
  return [
    { url: null, title: "Overview", mode: info?.mode === "yaml" ? "yaml" : "storage" },
    ...list.map((d) => ({ url: String(d.url_path), title: String(d.title ?? d.url_path), mode: d.mode === "yaml" ? ("yaml" as const) : ("storage" as const), hidden: d.show_in_sidebar === false })),
  ];
}

/** A dashboard's stored config, fresh from HA; an empty one for a storage dashboard nobody saved yet. */
export async function loadConfig(hass: WS, url: string | null): Promise<Cfg> {
  try {
    return await hass.callWS<Cfg>({ type: "lovelace/config", url_path: url, force: true });
  } catch (e: any) {
    if (e?.code === "config_not_found") return { views: [] };
    throw e;
  }
}

export function saveConfig(hass: WS, url: string | null, config: Cfg) {
  return hass.callWS({ type: "lovelace/config/save", url_path: url, config });
}

/* ── the demo dashboards ────────────────────────────────────────────────────
 * The same made-up home laid out in different ways – each a dashboard of its own with its own pop-ups:
 *   classic  glass-demo        a dock at the bottom opens the pop-ups, room cards on the page
 *   rooms    glass-demo-rooms  a dock at the side opens the pop-ups, one at the bottom picks the room
 *   house    glass-demo-house  a photo of the house behind, its cards at the side
 * After an install the rooms one is offered, the others are in the gallery.
 * Of each, two at most:
 *   <url>         the user's: added once; once they change it, never touched again
 *   <url>-latest  the cards': the newest demo, written over by every newer one
 * each with its pop-ups inside. Up to version 1.12 they were beside it (<url>-popups, a hidden dashboard): one not
 * changed gets the new one, a changed one stays as it is until its owner moves them in (movePopupsInside), and the
 * dashboard left over is deleted only when they say so. A demo written here carries
 * a stamp (`glass_demo` at its root): which demo it is and a sum of what was written, so a later
 * version sees whether it is older and whether the user changed it. */

/** A demo the cards bring. */
export interface DemoDef {
  kind: DemoKind;
  /** the user's */
  url: string;
  /** the newest, beside a user's changed one */
  latest: string;
  title: string;
  icon: string;
  /** in the gallery: its name and what it is (translated there) */
  name: string;
  text: string;
  dash: Cfg;
  /** its pop-ups as a dashboard of their own: for a demo from before they were inside it */
  popups: Cfg;
  /** changes whenever its YAML does */
  version: string;
}

/** The pop-ups a demo comes with, by the url of its pop-ups dashboard. */
export const bundledPopups = (url: string): Cfg | undefined => Object.values(DEMOS).find((d) => popupsOf(d.url) === url)?.popups;

/** Any demo's pop-ups dashboard (the demo hass serves its pictures from the bundle). */
export const isDemoPopups = (url: unknown) => typeof url === "string" && /^glass-demo(-[\w-]+)?-popups$/.test(url);

/** The demos, in the order the gallery shows them; each one's pictures: demo-assets/preview-<kind>(-night).webp. */
export const DEMOS: Record<DemoKind, DemoDef> = {
  rooms: { kind: "rooms", ...DEMO_URLS.rooms, title: "Glass demo – Rooms", icon: "mdi:view-dashboard-variant-outline", name: "Rooms", text: "One room at a time, its devices in pictures. Pop-ups open from the side, rooms are picked at the bottom.", dash: ROOMS_DASHBOARD, popups: ROOMS_POPUPS, version: DEMO_VERSIONS.rooms },
  house: { kind: "house", ...DEMO_URLS.house, title: "Glass demo – House", icon: "mdi:home-outline", name: "House", text: "A photo of your house by day and at night, the home's most used cards beside it. On a phone the photo is at the top.", dash: HOUSE_DASHBOARD, popups: HOUSE_POPUPS, version: DEMO_VERSIONS.house },
  classic: { kind: "classic", ...DEMO_URLS.classic, title: "Glass demo – Classic", icon: "mdi:creation-outline", name: "Classic", text: "The whole home on one page: a photo of every room, the time and weather beside them, pop-ups at the bottom.", dash: DEMO_DASHBOARD, popups: DEMO_POPUPS, version: DEMO_VERSIONS.classic },
};

/** Where the classic demo lives once added. */
export const DEMO_URL = DEMOS.classic.url;
/** The newest classic demo, beside a user's changed one. */
export const DEMO_LATEST_URL = DEMOS.classic.latest;
/** The classic demo the cards bring: changes whenever examples/demo*.yaml does. */
export const DEMO_VERSION = DEMOS.classic.version;

/** The demo a dashboard is (the user's or the newest), by its url. */
export function demoOf(url: string | null | undefined): DemoDef | undefined {
  return Object.values(DEMOS).find((d) => d.url === url || d.latest === url);
}
/** What the demos were called up to version 1.12: such a title is the cards' own and becomes the new one with the demo. */
const OLD_TITLES: Record<DemoKind, string> = { classic: "Glass demo", rooms: "Glass demo – rooms", house: "Glass demo – house" };
/** Its title in the sidebar: "Glass demo – Rooms", "Glass demo – Rooms – newest"… */
export const demoTitle = (url: string) => {
  const d = demoOf(url);
  return !d ? url : url === d.latest ? `${d.title} – newest` : d.title;
};

/** Every string `from` in a config replaced by `to` (the pop-ups dashboard a demo points to). */
function renamed<T>(node: T, from: string, to: string): T {
  if (node === from) return to as T;
  if (Array.isArray(node)) return node.map((x) => renamed(x, from, to)) as T;
  if (node && typeof node === "object") return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, renamed(v, from, to)])) as T;
  return node;
}
const stamped = (cfg: Cfg, d: DemoDef): Cfg => ({ ...cfg, glass_demo: { v: d.version, k: d.kind, sum: sumOf(cfg), news: DEMO_NEWS.length } satisfies Stamp });

async function dashboards(hass: WS) {
  return hass.callWS<{ id: string; url_path: string; title?: string }[]>({ type: "lovelace/dashboards/list" });
}

/** A demo written to `url`, its pop-ups inside – over what is there, kept first. */
async function writeDemo(hass: WS, d: DemoDef, url: string, title = demoTitle(url)) {
  const list = await dashboards(hass);
  const dash = { ...structuredClone(d.dash), title };
  const had = list.find((x) => x.url_path === url);
  let own = false;
  if (had) {
    // what it was: "Undo the last save" in the studio puts it back
    const old = await loadConfig(hass, url).catch(() => undefined);
    // (one with a name of theirs stays theirs)
    own = !!old?.glass_demo?.own;
    if (old?.views?.length) await backup(url, old);
  } else await hass.callWS({ type: "lovelace/dashboards/create", url_path: url, title, icon: d.icon, show_in_sidebar: true, require_admin: false, mode: "storage" });
  const cfg = stamped(dash, d);
  await saveConfig(hass, url, own ? { ...cfg, glass_demo: { ...cfg.glass_demo, own } } : cfg);
  // called as the cards once called it: by its new name; a name of the user's stays
  const was = url === d.latest ? `${OLD_TITLES[d.kind]} – newest` : OLD_TITLES[d.kind];
  if (had && had.title === was && was !== title) await hass.callWS({ type: "lovelace/dashboards/update", dashboard_id: had.id, title });
}

/**
 * A demo dashboard (src/demo) as a dashboard of its own: created once, then only
 * opened – what the user changed in it is never overwritten.
 */
export async function addDemoDashboard(hass: WS, kind: DemoKind = "classic"): Promise<string> {
  const d = DEMOS[kind];
  const list = await dashboards(hass);
  if (list.some((x) => x.url_path === d.url)) {
    // its pop-ups gone (deleted by hand): back
    const pops = popupsOf(d.url);
    const has = list.some((x) => x.url_path === pops) ? undefined : await loadConfig(hass, d.url).catch(() => undefined);
    // (one with its pop-ups inside needs none)
    if (has?.views?.length && usesPopups(has, d.url)) {
      await hass.callWS({ type: "lovelace/dashboards/create", url_path: pops, title: `${d.title} – pop-ups`, icon: "mdi:window-restore", show_in_sidebar: false, require_admin: false, mode: "storage" });
      await saveConfig(hass, pops, stamped({ ...structuredClone(d.popups), title: `${d.title} – pop-ups` }, d));
    }
    return d.url;
  }
  await writeDemo(hass, d, d.url, d.title);
  return d.url;
}

/* Someone without a demo is offered the rooms one; "Not now" is kept in their user data in HA (not in the
 * browser, so another device doesn't ask again) with the demo's version: a newer one is offered again. */
const ROOMS_KEY = "glass-rooms-demo";
type RoomsSeen = { later?: string };
async function roomsSeen(hass: WS): Promise<RoomsSeen> {
  const r = await hass.callWS<{ value?: RoomsSeen | null }>({ type: "frontend/get_user_data", key: ROOMS_KEY }).catch(() => undefined);
  return r?.value ?? {};
}
async function setRoomsSeen(hass: WS, v: RoomsSeen) {
  await hass.callWS({ type: "frontend/set_user_data", key: ROOMS_KEY, value: { ...(await roomsSeen(hass)), ...v } }).catch(() => undefined);
}

/** Offer the rooms demo? Only to someone with no demo at all who hasn't said "Not now" to this version. */
export async function offerRooms(hass: WS): Promise<boolean> {
  const list = await dashboards(hass);
  if (list.some((x) => x.url_path === DEMOS.classic.url || x.url_path === DEMOS.rooms.url)) return false;
  return (await roomsSeen(hass)).later !== DEMOS.rooms.version;
}
export const roomsLater = (hass: WS) => setRoomsSeen(hass, { later: DEMOS.rooms.version });

/** A dashboard shown in the sidebar (a hidden demo the user wants to see there). */
export async function showInSidebar(hass: WS, url: string) {
  const d = (await dashboards(hass)).find((x) => x.url_path === url);
  if (d) await hass.callWS({ type: "lovelace/dashboards/update", dashboard_id: d.id, show_in_sidebar: true });
}

/** A demo dashboard in HA: is it older than the cards' demo, did the user change it. */
export interface DemoState {
  url: string;
  outdated: boolean;
  /** changed since it was written (a demo from before the stamps counts as changed) */
  changed: boolean;
  /** what the cards' demo has that this one hasn't */
  news: string[];
}

async function demoState(hass: WS, url: string): Promise<DemoState | undefined> {
  const d = demoOf(url);
  if (!d) return undefined;
  const s = await stampState(hass, d.kind, url);
  return s && { url, outdated: s.outdated, changed: s.changed, news: DEMO_NEWS.slice(s.news) };
}

/**
 * The demos in HA against the cards' ones: an unchanged older demo is brought up to date here (the
 * old one kept for "Undo the last save"); a changed one is left as it is and returned, for the
 * studio to offer the newest beside it.
 */
export async function checkDemos(hass: WS, skip?: string | null): Promise<{ updated: string[]; outdated: DemoState[] }> {
  const list = await dashboards(hass).catch(() => []);
  const out = { updated: [] as string[], outdated: [] as DemoState[] };
  for (const d of Object.values(DEMOS)) {
    // with the newest demo in HA, news comes through it: the user's own demo is not asked again
    const hasLatest = list.some((x) => x.url_path === d.latest);
    for (const url of [d.url, d.latest]) {
      if (!list.some((x) => x.url_path === url)) continue;
      const s = await demoState(hass, url).catch(() => undefined);
      if (!s?.outdated) continue;
      if (s.changed) {
        if (url !== d.url || !hasLatest) out.outdated.push(s);
      }
      // one open in an editor right now is not written under it
      else if (url !== skip) {
        await writeDemo(hass, d, url);
        out.updated.push(url);
      }
    }
  }
  return out;
}

/** The newest demo beside the user's `url`: written (over an older newest one) and its url. */
export async function writeLatestDemo(hass: WS, url: string = DEMO_URL): Promise<string> {
  const d = demoOf(url) ?? DEMOS.classic;
  await writeDemo(hass, d, d.latest);
  return d.latest;
}

/** The user's demo replaced by the newest one (theirs kept in the browser for "Undo the last save"). */
export async function replaceDemo(hass: WS, url: string): Promise<string> {
  await writeDemo(hass, demoOf(url) ?? DEMOS.classic, url);
  return url;
}

/**
 * A demo the user changed, kept as a dashboard of their own (<demo>-mine-N, its pop-ups
 * beside it, no stamp: never offered an update) – then the newest demo written where it was.
 * `name`: what the kept one is called. Returns its url and title.
 */
export async function keepDemoAsOwn(hass: WS, url: string, name?: string): Promise<{ url: string; title: string }> {
  const d = demoOf(url) ?? DEMOS.classic;
  const list = await dashboards(hass);
  let n = 1;
  while (list.some((x) => x.url_path === `${d.url}-mine-${n}`)) n++;
  const mine = `${d.url}-mine-${n}`;
  const title = name ?? `${d.title} – mine${n > 1 ? ` ${n}` : ""}`;
  const dash = await loadConfig(hass, url);
  const pops = usesPopups(dash, url) ? await loadConfig(hass, popupsOf(url)).catch(() => undefined) : undefined;
  const strip = (c: Cfg) => {
    const { glass_demo: _, ...rest } = c;
    return rest;
  };
  if (pops?.views?.length) {
    await hass.callWS({ type: "lovelace/dashboards/create", url_path: popupsOf(mine), title: `${title} – pop-ups`, icon: "mdi:window-restore", show_in_sidebar: false, require_admin: false, mode: "storage" });
    await saveConfig(hass, popupsOf(mine), { ...strip(pops), title: `${title} – pop-ups` });
  }
  await hass.callWS({ type: "lovelace/dashboards/create", url_path: mine, title, icon: "mdi:creation-outline", show_in_sidebar: true, require_admin: false, mode: "storage" });
  await saveConfig(hass, mine, { ...renamed(strip(dash), popupsOf(url), popupsOf(mine)), title });
  await writeDemo(hass, d, url);
  return { url: mine, title };
}

/** Is it a demo the cards write over by themselves (the newest one, or the user's while nothing in it changed)? */
export async function demoWritten(hass: WS, url: string): Promise<"newest" | "demo" | undefined> {
  const d = demoOf(url);
  if (!d) return undefined;
  if (url === d.latest) return "newest";
  const s = await demoState(hass, url);
  return s && !s.changed ? "demo" : undefined;
}

/**
 * A dashboard's name in the sidebar. A demo the cards keep up to date is the user's from then on
 * (stamp.own). Returns its config when that was written.
 */
export async function renameDashboard(hass: WS, url: string, title: string): Promise<Cfg | undefined> {
  const d = (await dashboards(hass)).find((x) => x.url_path === url);
  if (!d) throw new Error(url);
  const written = await demoWritten(hass, url);
  if (written === "newest") throw new Error(url);
  let cfg: Cfg | undefined;
  if (written) {
    const now = await loadConfig(hass, url);
    cfg = { ...now, glass_demo: { ...now.glass_demo, own: true } };
    await saveConfig(hass, url, cfg);
  }
  await hass.callWS({ type: "lovelace/dashboards/update", dashboard_id: d.id, title });
  return cfg;
}

/** A demo dashboard removed from HA, and its old pop-ups dashboard – unless another one uses that. */
export async function deleteDemo(hass: WS, url: string) {
  const list = await dashboards(hass);
  const pops = popupsOf(url);
  const homes = list.some((x) => x.url_path === pops) ? await popupHomes(hass, await listDashboards(hass)) : undefined;
  const free = homes?.unused.includes(pops) || homes?.only[pops]?.every((u) => u === url);
  for (const u of [url, ...(free ? [pops] : [])]) {
    const d = list.find((x) => x.url_path === u);
    if (d) await hass.callWS({ type: "lovelace/dashboards/delete", dashboard_id: d.id });
  }
}

/* ── pop-ups in a dashboard of their own ──────────────────────────────────── */

const sourcesOf = (s: unknown): OverlaySource[] => (!s ? [] : Array.isArray(s) ? s : [s as OverlaySource]);
/** The dashboards a config takes pop-ups from. */
function usedBy(cfg: Cfg): Set<string> {
  const out = new Set<string>();
  const walk = (n: any) => {
    if (!n || typeof n !== "object") return;
    if (!Array.isArray(n)) for (const s of sourcesOf(n.overlay_source)) if (s?.dashboard) out.add(s.dashboard);
    Object.values(n).forEach(walk);
  };
  walk(cfg);
  return out;
}

export interface PopupHomes {
  /** dashboards that hold only pop-ups → those that show them */
  only: Record<string, string[]>;
  /** a demo's old pop-ups dashboards nothing uses any more */
  unused: string[];
}
/** Which dashboards are there only for the pop-ups of others (every dashboard's config is read: not before it is needed). */
export async function popupHomes(hass: WS, list: DashInfo[]): Promise<PopupHomes> {
  let sure = true;
  const all = await Promise.all(
    list.map(async (d) => {
      try {
        return { url: d.url, cfg: await hass.callWS<Cfg>({ type: "lovelace/config", url_path: d.url, force: false }) };
      } catch (e: any) {
        // one nobody saved yet uses nothing; one that can't be read may use anything
        if (e?.code !== "config_not_found") sure = false;
        return { url: d.url, cfg: {} as Cfg };
      }
    }),
  );
  const users = new Map<string, string[]>();
  for (const { url, cfg } of all) for (const u of usedBy(cfg)) if (url !== null && u !== url) users.set(u, [...(users.get(u) ?? []), url]);
  const overview = all.find((x) => x.url === null);
  const inOverview = overview ? usedBy(overview.cfg) : new Set<string>();
  const out: PopupHomes = { only: {}, unused: [] };
  for (const { url, cfg } of all) {
    if (url === null || findGlass(cfg).length) continue;
    const by = users.get(url);
    if (by) out.only[url] = by;
    else if (sure && isDemoPopups(url) && cfg.views?.length && !inOverview.has(url)) out.unused.push(url);
  }
  return out;
}

/** A demo's old pop-ups dashboard deleted; kept in this browser as every version saved over. */
export async function deletePopups(hass: WS, url: string) {
  const d = (await dashboards(hass)).find((x) => x.url_path === url);
  if (!d) return;
  const was = await loadConfig(hass, url).catch(() => undefined);
  if (was?.views?.length) await backup(url, was);
  await hass.callWS({ type: "lovelace/dashboards/delete", dashboard_id: d.id });
}

/**
 * The pop-ups a dashboard takes from other dashboards put inside it: in the overlay of each page with a glass
 * dashboard (a phone's own in the phone's overlay); a page with the same ones as an earlier page takes them from
 * there. What they came from stays as it is – others may use it. False: there was nothing to move.
 */
export async function movePopupsInside(hass: WS, url: string | null): Promise<boolean> {
  forgetSources();
  const was = await loadConfig(hass, url);
  const next = structuredClone(was);
  const first = new Map<string, string | number>();
  let moved = false;
  const load = async (srcs: OverlaySource[], mode: string) => {
    const lists = await Promise.all(srcs.map((s) => overlayCards(hass, s, mode)));
    if (lists.some((l) => !l)) throw new Error(srcs.map((s) => s.dashboard).join(", "));
    // (a section's pop-ups come in a stack, for those of Bubble Card: glass ones need none)
    const bare = (c: Cfg) => (c.type === "vertical-stack" && c.cards?.every((x: Cfg) => x?.type === "custom:glass-popup") ? c.cards : [c]);
    return structuredClone((lists.flat() as Cfg[]).flatMap(bare));
  };
  for (const { path } of findGlass(was)) {
    const card = path.reduce((o: any, k) => o[k], was) as Cfg;
    const { overlay_source: src, ...rest } = card;
    const devices = Object.entries((card.responsive ?? {}) as Record<string, Cfg>).filter(([, r]) => r && ("overlay_source" in r || (src && Array.isArray(r.overlay))));
    // what each device shows: its own source over the common one, as the dashboard reads it
    const isObj = (v: unknown) => !!v && typeof v === "object" && !Array.isArray(v);
    const device = (r: Cfg) => sourcesOf(!("overlay_source" in r) ? src : isObj(src) && isObj(r.overlay_source) ? mergeConfig(src, r.overlay_source) : r.overlay_source);
    const all = [...sourcesOf(src), ...devices.flatMap(([, r]) => device(r))];
    // (pages of this very dashboard are inside it already)
    if (!all.length || all.some((s) => !s.dashboard || s.dashboard === url)) continue;
    const view = path.length === 4 && path[2] === "cards" ? (was.views[path[1] as number].path ?? path[1]) : undefined;
    const key = JSON.stringify([src, devices.map(([m, r]) => [m, device(r)])]);
    const own = [...(card.overlay ?? []), ...devices.flatMap(([, r]) => r.overlay ?? [])].some((c: Cfg) => cardKind(c) === "popup");
    const responsive = { ...card.responsive };
    let out: Cfg;
    if (first.has(key)) {
      for (const [m, r] of devices) {
        const { overlay_source: _, ...own } = r;
        responsive[m] = own;
      }
      out = { ...rest, overlay_source: { view: first.get(key), nav: false } };
    } else {
      out = { ...rest, overlay: [...(await load(sourcesOf(src), "tablet")), ...(card.overlay ?? [])] };
      for (const [m, r] of devices) {
        const { overlay_source: _, ...own } = r;
        responsive[m] = { ...own, overlay: [...(await load(device(r), m)), ...((r.overlay ?? card.overlay ?? []) as Cfg[])] };
      }
      // (a page hands over only its pop-ups: with Bubble Card's navigation among them each page gets its own)
      const came = [...out.overlay, ...devices.flatMap(([m]) => responsive[m].overlay)].filter((c: Cfg) => !(card.overlay ?? []).includes(c) && !devices.some(([, r]) => r.overlay?.includes(c)));
      if (view !== undefined && !own && came.every((c: Cfg) => cardKind(c) === "popup")) first.set(key, view);
    }
    if (devices.length) out.responsive = responsive;
    (path.slice(0, -1).reduce((o: any, k) => o[k], next) as any)[path[path.length - 1]] = out;
    moved = true;
  }
  if (!moved) return false;
  // button-card's templates the pop-ups use
  for (const u of usedBy(was)) {
    const from = (await loadConfig(hass, u).catch(() => undefined))?.button_card_templates;
    if (from) next.button_card_templates = { ...from, ...next.button_card_templates };
  }
  await backup(url, was, next);
  await saveConfig(hass, url, next);
  forgetSources();
  return true;
}

/** Every glass-dashboard card of a dashboard: where it sits and which view it is in. */
export function findGlass(cfg: Cfg): { path: Path; label: string }[] {
  const out: { path: Path; label: string }[] = [];
  const walk = (c: any, path: Path, label: string) => {
    if (!c || typeof c !== "object") return;
    if (c.type === "custom:glass-dashboard") {
      out.push({ path, label });
      return;
    }
    if (Array.isArray(c.cards)) c.cards.forEach((x: any, i: number) => walk(x, [...path, "cards", i], label));
    if (c.card) walk(c.card, [...path, "card"], label);
  };
  (cfg.views ?? []).forEach((v: any, vi: number) => {
    const label = String(v.title ?? v.path ?? `${vi + 1}`);
    (v.cards ?? []).forEach((c: any, i: number) => walk(c, ["views", vi, "cards", i], label));
    (v.sections ?? []).forEach((s: any, si: number) => (s.cards ?? []).forEach((c: any, i: number) => walk(c, ["views", vi, "sections", si, "cards", i], label)));
  });
  return out;
}

/** `value` put at `path` of a copy of `root`. */
export function putAt(root: Cfg, path: Path, value: unknown): Cfg {
  const next = structuredClone(root);
  let o: any = next;
  for (const k of path.slice(0, -1)) o = o[k] ??= {};
  o[path[path.length - 1]] = value;
  return next;
}

/* ── backups: the last few saved-over versions per dashboard ────────────── */

const KEEP = 5;

function db(): Promise<IDBDatabase> {
  return new Promise((ok, fail) => {
    const r = indexedDB.open("glass-studio", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("backups", { keyPath: "id", autoIncrement: true }).createIndex("url", "url");
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fail(r.error);
  });
}

type Backup = {
  id?: number;
  url: string;
  time: number;
  config: Cfg;
  /** the sum of what was saved over it: anything else in HA was saved by someone after that */
  over?: string;
};

/** Whether the dashboard is still what was saved over the backup; undefined: a backup from before that was kept. */
export const untouchedSince = (b: Backup, now: Cfg): boolean | undefined => (b.over === undefined ? undefined : b.over === sumOf(now));

async function backups(url: string | null): Promise<Backup[]> {
  const d = await db();
  return new Promise((ok, fail) => {
    const r = d.transaction("backups").objectStore("backups").index("url").getAll(url ?? "");
    r.onsuccess = () => ok((r.result as Backup[]).sort((a, b) => b.time - a.time));
    r.onerror = () => fail(r.error);
  });
}

/** Keeps `config` (the version about to be saved over, by `next`); the oldest beyond KEEP go. */
export async function backup(url: string | null, config: Cfg, next?: Cfg) {
  try {
    const old = await backups(url);
    const d = await db();
    const st = d.transaction("backups", "readwrite").objectStore("backups");
    st.add({ url: url ?? "", time: Date.now(), config, ...(next ? { over: sumOf(next) } : {}) });
    for (const b of old.slice(KEEP - 1)) st.delete(b.id!);
  } catch (e) {
    console.warn("glass-studio: backup", e);
  }
}

/** The newest backup of a dashboard, if any. */
export async function lastBackup(url: string | null): Promise<Backup | undefined> {
  try {
    return (await backups(url))[0];
  } catch {
    return undefined;
  }
}

/** Versions kept of dashboards deleted over a month ago: nothing can bring them back into Home Assistant, so they go. */
export async function dropOldBackups(hass: WS) {
  try {
    // no answer is no reason to delete: only a list that really came
    const list = await hass.callWS<any[]>({ type: "lovelace/dashboards/list" });
    if (!Array.isArray(list)) return;
    const have = new Set(["", "lovelace", ...list.map((d) => String(d.url_path))]);
    const d = await db();
    const st = d.transaction("backups", "readwrite").objectStore("backups");
    const r = st.getAll();
    r.onsuccess = () => {
      for (const b of r.result as Backup[]) if (!have.has(b.url) && Date.now() - b.time > 30 * 24 * 3600 * 1000) st.delete(b.id!);
    };
  } catch {
    /* next time */
  }
}

export async function dropBackup(id: number) {
  const d = await db();
  d.transaction("backups", "readwrite").objectStore("backups").delete(id);
}
