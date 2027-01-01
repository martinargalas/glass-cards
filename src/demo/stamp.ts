/*
 * The demo dashboards in HA against the ones the cards bring, without the demos themselves (those
 * come with the editor, src/editor/store): a demo written to HA carries a stamp (`glass_demo` at its
 * root) – its version and a sum of what was written.
 */
import { DEMO_VERSIONS } from "./versions";
import { loadEditor } from "../editor/lazy";

export type WS = { callWS<T>(m: Record<string, unknown>): Promise<T> };
type Cfg = Record<string, any>;

export type DemoKind = keyof typeof DEMO_VERSIONS;

/** Where each demo lives: the user's, and the newest beside a changed one. */
export const DEMO_URLS: Record<DemoKind, { url: string; latest: string }> = {
  classic: { url: "glass-demo", latest: "glass-demo-latest" },
  rooms: { url: "glass-demo-rooms", latest: "glass-demo-rooms-latest" },
  house: { url: "glass-demo-house", latest: "glass-demo-house-latest" },
};
/** A demo's pop-ups up to version 1.12: a hidden dashboard beside it. Now they are inside; one from before may still point there. */
export const popupsOf = (url: string) => `${url}-popups`;
/** Does the dashboard `url` take its pop-ups from the one beside it? */
export const usesPopups = (cfg: Cfg | undefined, url: string) => !!cfg && JSON.stringify(cfg).includes(`"${popupsOf(url)}"`);

export interface Stamp {
  /** which demo (its version) */
  v: string;
  /** which of the demos (none: classic, from before there were two) */
  k?: DemoKind;
  /** what was written: its sum, without the stamp */
  sum: string;
  /** how many lines DEMO_NEWS had then */
  news: number;
  /** the user gave it a name of theirs: theirs, not written over though nothing in it changed */
  own?: boolean;
}

/** The same JSON whatever order its keys come back in. */
function stable(v: unknown): string {
  return JSON.stringify(v, (_k, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));
}
/** Also in scripts/demo-dashboard.mjs, which writes ./versions with it. */
function hash(text: string): string {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h * 33) ^ text.charCodeAt(i)) >>> 0;
  return h.toString(36);
}
export const sumOf = (cfg: Cfg) => {
  const { glass_demo: _, ...rest } = cfg;
  return hash(stable(rest));
};

/** A demo in HA: older than the cards' one, changed since it was written (one from before the stamps counts as changed). */
export async function stampState(hass: WS, kind: DemoKind, url: string): Promise<{ outdated: boolean; changed: boolean; news: number } | undefined> {
  const load = (u: string) => hass.callWS<Cfg>({ type: "lovelace/config", url_path: u, force: true }).catch(() => undefined);
  const [dash, pops] = await Promise.all([load(url), load(popupsOf(url))]);
  if (!dash?.views?.length) return undefined;
  const st = dash.glass_demo as Stamp | undefined;
  const pst = pops?.glass_demo as Stamp | undefined;
  return {
    outdated: st?.v !== DEMO_VERSIONS[kind],
    changed: !st || !!st.own || st.sum !== sumOf(dash) || (usesPopups(dash, url) && !!pops?.views?.length && (!pst || pst.sum !== sumOf(pops))),
    news: st?.news ?? 0,
  };
}

/** An unchanged demo older than the cards' one in HA? Only then is the editor's file worth its download. */
async function anyToUpdate(hass: WS): Promise<boolean> {
  const list = await hass.callWS<{ url_path: string }[]>({ type: "lovelace/dashboards/list" });
  for (const kind of Object.keys(DEMO_URLS) as DemoKind[])
    for (const url of Object.values(DEMO_URLS[kind])) {
      if (!list.some((x) => x.url_path === url)) continue;
      const s = await stampState(hass, kind, url);
      if (s?.outdated && !s.changed) return true;
    }
  return false;
}

/** Once per page: an administrator opening a demo brings an unchanged older one up to date. */
let checked: Promise<unknown> | undefined;
export function checkDemosOnce(hass: WS) {
  return (checked ??= anyToUpdate(hass)
    .then((old) => (old ? loadEditor().then((m) => m.checkDemos(hass)) : undefined))
    .catch(() => undefined));
}
