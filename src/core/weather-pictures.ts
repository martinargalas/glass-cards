/**
 * The pictures of the live weather – the two ready houses in every season and light, the demo's cameras
 * the same – are not part of the installation (they would double it). The person picks in the editor
 * (editor/house-pictures) where they come from: the project on GitHub, or their own Home Assistant, where
 * the editor saves them once. Until then a house is its still photo and nothing is asked of the internet.
 */
export type PictureSet = "modern" | "classic" | "cameras";
/** Saved in Home Assistant: each picture's id in its image store; `v` = which edition of them it was. */
export type SavedPictures = { v: string } & Record<string, string>;
export type PictureSource = "online" | SavedPictures;
export type HousePictures = "online" | Partial<Record<PictureSet, PictureSource>>;

/** the edition of each set: a hash of its pictures (vite.config.ts) */
declare const __WEATHER_EDITIONS__: Record<PictureSet, string> | undefined;
declare const __PICTURES__: string | undefined;
declare const __VERSION__: string;
/** the website's demo has them beside the bundle */
export const BESIDE = typeof __PICTURES__ !== "undefined";
export const editionOf = (set: PictureSet) => (typeof __WEATHER_EDITIONS__ === "undefined" ? "" : __WEATHER_EDITIONS__[set]);

/** Where a set comes from by `house.pictures`; undefined = not picked yet. */
export function sourceOf(pictures: HousePictures | undefined, set: PictureSet): PictureSource | undefined {
  const s = pictures === "online" ? pictures : pictures?.[set];
  return s === "online" || (s && typeof s === "object") ? s : undefined;
}
/** A saved picture's address ("" = not saved). */
export const savedUrl = (s: SavedPictures, name: string) => (s[name] ? `/api/image/serve/${s[name]}/original` : "");

/** A picture that did not come: no internet, or gone from Home Assistant. Worth another try later. */
export class PictureMissing extends Error {}

const ONLINE = "weather:";
/** A set's picture on GitHub as an address for pictureUrl(). */
export const onlineAddress = (set: PictureSet, name: string) => `${ONLINE}${set}/${name}`;

/* ---------- the browser's own store: GitHub lets a browser keep a picture five minutes only ---------- */

const STORE = "pictures";
let opened: Promise<IDBDatabase | undefined> | undefined;
const db = () =>
  (opened ??= new Promise((done) => {
    try {
      const r = indexedDB.open("glass-weather-pictures", 1);
      r.onupgradeneeded = () => r.result.createObjectStore(STORE);
      r.onsuccess = () => done(r.result);
      r.onerror = r.onblocked = () => done(undefined);
    } catch {
      // private mode: downloaded each time
      done(undefined);
    }
  }));
async function kept(key: string): Promise<Blob | undefined> {
  const d = await db();
  return d && new Promise((done) => {
    const r = d.transaction(STORE).objectStore(STORE).get(key);
    r.onsuccess = () => done(r.result as Blob | undefined);
    r.onerror = () => done(undefined);
  });
}
/** Keeps it; the same set's older edition goes. */
async function keep(set: PictureSet, key: string, blob: Blob) {
  const d = await db();
  if (!d) return;
  try {
    const s = d.transaction(STORE, "readwrite").objectStore(STORE);
    s.put(blob, key);
    const now = `${set}/${editionOf(set)}/`;
    const all = s.getAllKeys(IDBKeyRange.bound(`${set}/`, `${set}0`, false, true));
    all.onsuccess = () => all.result.forEach((k) => String(k).startsWith(now) || s.delete(k));
  } catch {
    /* no room: downloaded again next time */
  }
}

const REPO = "https://raw.githubusercontent.com/martinargalas/glass-cards";
/** One picture from GitHub, of this version of the cards; once per browser. */
export async function onlineBlob(set: PictureSet, name: string): Promise<Blob> {
  const key = `${set}/${editionOf(set)}/${name}`;
  const had = await kept(key);
  if (had) return had;
  const path = set === "cameras" ? `demo-assets/camera-${name}` : `houses/${set}-${name}.webp`;
  let why: unknown;
  // a version not released yet has no tag
  for (const ref of [`v${__VERSION__}`, "main"]) {
    try {
      const r = await fetch(`${REPO}/${ref}/${path}`, { signal: AbortSignal.timeout(45000), referrerPolicy: "no-referrer", credentials: "omit" });
      if (r.ok) {
        const blob = await r.blob();
        void keep(set, key, blob);
        return blob;
      }
      why = r.status;
    } catch (e) {
      why = e;
      break;
    }
  }
  throw new PictureMissing(`${path}: ${why}`);
}

const urls = new Map<string, Promise<string>>();
/** An address the page can load: one from GitHub becomes the browser's own copy, any other stays as it is. */
export function pictureUrl(address: string): string | Promise<string> {
  if (!address) throw new PictureMissing("a picture is not saved");
  if (!address.startsWith(ONLINE)) return address;
  let u = urls.get(address);
  if (!u) {
    const [set, name] = address.slice(ONLINE.length).split("/") as [PictureSet, string];
    u = onlineBlob(set, name).then((b) => URL.createObjectURL(b));
    urls.set(address, u);
    u.catch(() => urls.delete(address));
  }
  return u;
}

const ready = new Map<string, string>();
const asked = new Map<string, number>();
/** The same for a picture drawn at once: undefined while it is on its way (`then` is called when it is here) or cannot be had. */
export function pictureNow(address: string, then: () => void): string | undefined {
  if (!address) return undefined;
  if (!address.startsWith(ONLINE)) return address;
  const u = ready.get(address);
  if (u) return u;
  // after a failure not before a minute is over
  if (Date.now() - (asked.get(address) ?? 0) < 60000) {
    void (urls.get(address) as Promise<string> | undefined)?.then(then, () => undefined);
    return undefined;
  }
  asked.set(address, Date.now());
  void Promise.resolve(pictureUrl(address)).then(
    (url) => {
      ready.set(address, url);
      then();
    },
    () => undefined,
  );
  return undefined;
}
