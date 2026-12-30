import { LitElement, css, html, nothing } from "lit";
import { GARDENS, HouseWeather, WEATHERS, ownHouse, type OwnGarden, type OwnHouse } from "../core/house";
import type { HomeAssistant } from "../core/types";
import { t } from "./i18n";

/**
 * The person's own house for the live weather (core/house): from one daytime photo, and as many pictures of
 * other light and seasons as they have made with an image generator from the prompts given here. Fills the
 * screen, opened from Appearance → Background.
 *
 * The work stays in this browser (IndexedDB) until "Use on the dashboard": then the finished layers are
 * uploaded to Home Assistant (its image store, /api/image) and `house-ready` gives their addresses. The
 * measuring runs in a worker (src/house-work) – the photo is sent nowhere for it.
 */
const W = 2560;
const H = 1780;
const w = W >> 1;
const h = H >> 1;
const N = w * h;
const FOCAL = 2000;

type Step = "photo" | "seasons" | "pictures" | "check" | "try";
const STEPS: [Step, string][] = [
  ["photo", "Photo"],
  ["seasons", "Seasons"],
  ["pictures", "Pictures"],
  ["check", "Check"],
  ["try", "Try it"],
];
/** as the image generators are told: always in English */
const SEASON_PROMPT: Record<string, string> = {
  summer: "summer, everything in full leaf",
  autumn: "the second half of October, leaves turned yellow and copper",
  bare: "mild winter without snow, broadleaf trees bare, lawn faded",
  snow: "winter with about 10 cm of fresh lying snow",
};
const LIGHTS: [string, string][] = [
  ["sun", "Sun"],
  ["grey", "Overcast"],
  ["night", "Night"],
];
/** what a frost-ridden garden does not have, unless the person says theirs does */
const GONE: [string, string, string][] = [
  ["furniture", "Garden furniture, parasols and hammocks", "garden furniture with its cushions, parasols, hammocks and swings"],
  ["olive", "Olive tree, palms and other tender plants", "every plant that would not survive frost outdoors, potted or planted: olive trees, palms, citrus, banana plants, oleanders, agaves, cacti and other Mediterranean, tropical or subtropical plants (plain ground stays in their place)"],
  ["pots", "Flower pots and summer flowers", "flower pots, window boxes and flowers in bloom"],
  ["water", "Paddling pool, hoses and sprinklers", "paddling pools, garden hoses, sprinklers and running fountains (a built-in pool stays, covered for the winter)"],
  ["loose", "Toys, barbecue and laundry", "toys, bicycles, barbecues, tools and drying laundry"],
];
/** from autumn on the house is shut */
const SHUT = "Every window, roof window, door, terrace door, garage door and gate is fully closed, awnings are rolled in. One that stands open in the picture is shown closed, in the same frame and place.";
/** a photo taken in the sun carries it into every picture made from it */
const NO_SUN =
  "There is no sun: remove every trace of direct sunlight – sunlit patches, rays, dappled light under trees, glare in the windows and all cast shadows – from the walls, roof, windows, terrace, steps, paving, paths, lawn, hedges and trees. What was in the sun and what was in the shade has the same even brightness and its own natural colour; only soft darkening under the eaves, balconies and shrubs stays.";
const label = (list: [string, string][], id: string) => t(list.find(([k]) => k === id)?.[1] ?? id);

/** −1 to 1 (rim 0 to 1), 0 = as measured */
interface Tune {
  gaps?: number;
  twigs?: number;
  rim?: number;
}
interface Shot {
  v: number;
  fits: boolean;
  shift: number;
}
interface Draft {
  step: Step;
  /** the light on the photo: sun | grey */
  light: string;
  /** which part of a photo of other proportions stays, 0 to 1 */
  at: number;
  photo: null | { name: string; v: number; width: number; height: number; used: number; over: string };
  roof: "flat" | "pitched";
  on: Record<string, boolean>;
  /** what winter takes away (GONE): all of it, but what is false here */
  gone: Record<string, boolean>;
  /** what should not be seen on any picture, in the person's own words */
  away: string;
  /** the cut-out of a season, set by hand */
  tune: Record<string, Tune>;
  pick: string;
  shots: Record<string, Shot>;
  horizon: number;
  /** when the sky of a season was mended by hand, and the paving painted */
  edits: Record<string, number>;
  wetV: number;
  /** what the layers of a season were made from */
  done: Record<string, string>;
  /** what is in Home Assistant already: by the picture's key, from what it was made */
  up: Record<string, { mark: string; url: string }>;
}
const fresh = (): Draft => ({ step: "photo", light: "sun", at: 0.5, photo: null, roof: "pitched", on: { summer: true }, gone: {}, away: "", tune: {}, pick: "", shots: {}, horizon: 1068, edits: {}, wetV: 0, done: {}, up: {} });

// ---- kept in this browser
let opened: Promise<IDBDatabase> | undefined;
const db = () =>
  (opened ??= new Promise((ok, no) => {
    const q = indexedDB.open("glass-own-house", 1);
    q.onupgradeneeded = () => q.result.createObjectStore("kv");
    q.onsuccess = () => ok(q.result);
    q.onerror = () => no(q.error);
  }));
async function store<T>(mode: IDBTransactionMode, f: (o: IDBObjectStore) => IDBRequest): Promise<T> {
  const d = await db();
  return new Promise((ok, no) => {
    const tr = d.transaction("kv", mode);
    const q = f(tr.objectStore("kv"));
    tr.oncomplete = () => ok(q.result as T);
    tr.onerror = tr.onabort = () => no(tr.error);
  });
}
const get = <T>(k: string) => store<T | undefined>("readonly", (o) => o.get(k));
const put = (k: string, v: unknown) => store("readwrite", (o) => o.put(v, k));
const drop = (k: string) => store("readwrite", (o) => o.delete(k));
const wipe = () => store("readwrite", (o) => o.clear());

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** The rows where the painted paving begins, evenly from left to right; columns without any take the nearest one's. */
function meets(v: Uint8Array): number[] {
  const n = 64;
  const rows: number[] = [];
  for (let k = 0; k < n; k++) {
    const x = Math.min(w - 1, Math.round(((k + 0.5) * w) / n));
    let y = 0;
    while (y < h && v[y * w + x] <= 128) y++;
    rows.push(y < h ? y * 2 : -1);
  }
  const has = rows.map((_, i) => i).filter((i) => rows[i] >= 0);
  if (!has.length) return [];
  const full = rows.map((_, i) => rows[has.reduce((a, b) => (Math.abs(b - i) < Math.abs(a - i) ? b : a))]);
  return full.map((_, k) => {
    const near = full.slice(Math.max(0, k - 1), k + 2);
    return Math.round(near.reduce((a, b) => a + b, 0) / near.length);
  });
}

interface Seen {
  id: string;
  sky: Uint8Array;
  far: Float32Array;
  /** the photo without its sky (r, g, b), fetched when the sky is shown as a storm's */
  cut?: Uint8ClampedArray;
}

class GlassHouseEditor extends LitElement {
  static override properties = { hass: { attribute: false }, _s: { state: true }, _busy: { state: true }, _note: { state: true } };
  declare hass?: HomeAssistant;
  declare _s: Draft;
  /** what is being done; "" = nothing */
  declare _busy: string;
  declare _note: string;

  private _loaded = false;
  private _show: "sky" | "far" | "wet" = "sky";
  /** the sky found, in pink or as a storm's: there what is left of the old one shines */
  private _veil: "pink" | "storm" = "pink";
  private _brush: "add" | "remove" = "add";
  private _size = 40;
  private _zoom = 1;
  private _season = "summer";
  private _weather = "partly";
  private _night = false;
  private _copied = false;
  private _metres = "";
  /** the last step that failed: not tried again by itself */
  private _stuck = "";

  private _seen?: Seen;
  private _edit: Record<string, Uint8Array> = {};
  private _wet?: Uint8Array;
  private _undo: { sky: boolean; a: string; was: Uint8Array }[] = [];
  private _stroke?: [number, number];

  private _urls = new Map<string, string>();
  private _asked = new Set<string>();
  private _slot = "";
  private _worker?: Worker;
  private _waits = new Map<number, [(v: any) => void, (e: Error) => void]>();
  private _count = 0;
  private _live?: HouseWeather;
  private _made?: { mark: string; own: OwnHouse };

  constructor() {
    super();
    this._s = fresh();
    this._busy = "";
    this._note = "";
  }

  override connectedCallback() {
    super.connectedCallback();
    void this._load();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this._live?.stop();
    this._worker?.terminate();
    this._worker = undefined;
    for (const u of this._urls.values()) URL.revokeObjectURL(u);
    this._urls.clear();
  }

  private async _load() {
    try {
      const kept = await get<Draft>("state");
      if (kept) this._s = { ...fresh(), ...kept };
    } catch {
      this._note = t("The browser has no room to keep the work: it is lost when this closes.");
    }
    this._loaded = true;
    this.requestUpdate();
  }

  protected override firstUpdated() {
    // over everything, Dashboard Studio and Home Assistant's dialogs too
    this.renderRoot.querySelector("dialog")!.showModal();
  }

  private _close() {
    this.remove();
    this.dispatchEvent(new CustomEvent("house-closed"));
  }

  private async _save(patch: Partial<Draft> = {}) {
    this._s = { ...this._s, ...patch };
    try {
      await put("state", this._s);
    } catch {
      this._note = t("The browser has no room to keep the work: it is lost when this closes.");
    }
  }

  // ---- pictures kept, as addresses

  private _url(k: string): string {
    const u = this._urls.get(k);
    if (u) return u;
    if (!this._asked.has(k)) {
      this._asked.add(k);
      void this._urlOf(k).then((x) => x && this.requestUpdate());
    }
    return "";
  }
  private async _urlOf(k: string): Promise<string> {
    if (!this._urls.has(k)) {
      const b = await get<Blob>(k);
      // not there: not asked for again until it is kept (_forget)
      if (!b || !this.isConnected) return "";
      this._asked.delete(k);
      if (!this._urls.has(k)) this._urls.set(k, URL.createObjectURL(b));
    }
    return this._urls.get(k)!;
  }
  private _forget(k: string) {
    const u = this._urls.get(k);
    if (u) URL.revokeObjectURL(u);
    this._urls.delete(k);
    this._asked.delete(k);
  }
  private async _keep(k: string, b: Blob) {
    await put(k, b);
    this._forget(k);
  }

  // ---- the worker

  private _work<T>(job: string, data: unknown): Promise<T> {
    if (!this._worker) {
      // the bundle's address in a variable: Vite would look for the file beside the source; its ?v= goes along
      const bundle = import.meta.url;
      const u = new URL("./glass-house-work.js", bundle);
      u.search = new URL(bundle).search;
      const work = (this._worker = new Worker(u, { type: "module" }));
      work.onmessage = ({ data: d }) => {
        if (d.say) {
          this._busy = `${t(d.say)}${d.percent === undefined ? "" : ` ${d.percent} %`}`;
          return;
        }
        const at = this._waits.get(d.n);
        this._waits.delete(d.n);
        if (d.bad) at?.[1](new Error(t(d.bad)));
        else at?.[0](d.ok);
      };
      work.onerror = () => {
        for (const [, no] of this._waits.values()) no(new Error(t("The measuring did not start in this browser.")));
        this._waits.clear();
        work.terminate();
        this._worker = undefined;
      };
    }
    return new Promise((ok, no) => {
      this._waits.set(++this._count, [ok, no]);
      this._worker!.postMessage({ n: this._count, job, with: data });
    });
  }

  /** A longer piece of work, one at a time: the controls wait, a failure is told. */
  private async _long(text: string, f: () => Promise<void>): Promise<boolean> {
    if (this._busy) return false;
    this._note = "";
    this._busy = t(text);
    try {
      await f();
      return true;
    } catch (e) {
      console.warn("glass-cards: house editor", e);
      this._note = (e as Error).message || t("Something went wrong.");
      return false;
    } finally {
      this._busy = "";
    }
  }

  // ---- what there is and what it takes

  private get _photoKey() {
    return `summer-${this._s.light}`;
  }
  private _has(k: string) {
    return k === this._photoKey ? !!this._s.photo : !!this._s.shots[k];
  }
  private _key(k: string) {
    return k === this._photoKey ? "photo" : `shot:${k}`;
  }
  private _stamp(k: string) {
    return k === this._photoKey ? this._s.photo?.v : this._s.shots[k]?.v;
  }
  private get _seasons() {
    return GARDENS.map(([g]) => g).filter((g) => this._s.on[g]);
  }
  /** the picture a season is measured on */
  private _base(a: string) {
    return this._has(`${a}-grey`) ? `${a}-grey` : this._has(`${a}-sun`) ? `${a}-sun` : "";
  }
  private get _ready() {
    return this._seasons.filter((a) => this._base(a) && (a !== "snow" || this._base("bare")));
  }
  private get _list() {
    return this._seasons.flatMap((a) => LIGHTS.map(([l]) => `${a}-${l}`));
  }
  /** The picture another one is made from: the same trees, the same snow. */
  private _from(k: string) {
    const [a, l] = k.split("-");
    // a night from the overcast picture: no shadows of the sun to get rid of
    if (a === "summer") return l === "night" && this._has("summer-grey") ? "summer-grey" : this._photoKey;
    if (l !== "grey") return `${a}-grey`;
    return a === "snow" ? "bare-grey" : this._has("summer-grey") ? "summer-grey" : this._photoKey;
  }
  private _name(k: string) {
    const [a, l] = k.split("-");
    return k === this._photoKey ? t("Your photo") : `${label(GARDENS, a)} – ${label(LIGHTS, l)}`;
  }
  private _prompt(k: string) {
    const [a, l] = k.split("-");
    const cold = a === "bare" || a === "snow";
    const gone = GONE.filter(([id]) => this._s.gone[id] !== false).map(([, , x]) => x);
    // only a picture made from the photo still has on it what does not belong there
    const first = this._from(k) === this._photoKey;
    return [
      "Edit this real photograph of a house: the same place from the same tripod position. It must stay an ordinary, believable photograph.",
      l === "grey"
        ? `Season: ${SEASON_PROMPT[a]}. Light: fully overcast, soft and shadowless. Sky: plain, even pale grey without cloud shapes.`
        : l === "sun"
          ? `Change only the light and the sky: clear day in ${SEASON_PROMPT[a]}, sun from the side, outside the frame. Sky: plain clear blue without clouds.`
          : "Change only the light and the sky: night, about two hours after sunset. Warm lamps on in the rooms, light falling on the ground near the windows. The lit rooms are seen clearly through the glass; trees and branches appear in the panes at most as a faint reflection, never as if they stood inside. Sky: plain, very dark blue-grey, no stars or moon.",
      l === "sun" ? "" : NO_SUN,
      a === "autumn" && l === "grey" ? "Autumn garden: conifers and other evergreens stay green, summer flowers have faded. Remove parasols, cushions, hammocks, paddling pools, toys, sprinklers and drying laundry; bare tables and chairs may stay where they are." : "",
      a === "bare" && l === "grey" ? "Winter garden: no blossoms and no fresh green shoots, conifers and hardy evergreens stay green." : "",
      a === "bare" && l === "grey" && gone.length ? `Remove, wherever there are any: ${gone.join("; ")}. Fill their place naturally with what is behind them.` : "",
      a === "snow" && l === "grey"
        ? `Add only the snow; every tree and branch stays exactly where it is. ${this._s.roof === "flat" ? "Snow on the flat roof shows only as a thin white line along its edge." : "An even layer of snow on the pitched roof, the ridge and chimney keep their exact shape."} The snow is untouched: no footprints, no tyre tracks, no snowman.`
        : "",
      (cold || a === "autumn") && l === "grey" ? SHUT : "",
      first ? this._nobody : "",
      `Preserve exactly: framing, crop, perspective, every line of the house and roof, the place, size and frames of all windows and doors, every tree${cold || a === "autumn" ? " that is not named above" : ""} and the horizon. Do not shift, scale or redraw the building.`,
      "No people, no animals, no birds in the sky, no smoke from the chimney, no text, no holiday decorations, no extra objects, no HDR or render look.",
    ]
      .filter(Boolean)
      .join("\n\n");
  }
  /** what never belongs on a picture, with the person's own list */
  private get _nobody() {
    const own = this._s.away.replace(/\s+/g, " ").replace(/"/g, "'").trim();
    return [
      "Remove any people and animals, pets and birds included, with their shadows and reflections, and passing cars.",
      own ? `Remove this too (in the owner's words, in any language): "${own}".` : "",
      "Fill the empty places naturally with what is behind them.",
    ]
      .filter(Boolean)
      .join(" ");
  }
  /** the photo itself, only tidied up: it is shown on the dashboard too */
  private get _tidy() {
    return [
      "Edit this real photograph of a house: the same place from the same tripod position. It must stay an ordinary, believable photograph.",
      this._nobody,
      "Change nothing else: the same light, sky and season, framing, crop and perspective, every line of the house, every tree and the horizon. Do not shift, scale or redraw anything. No text, no HDR or render look.",
    ].join("\n\n");
  }

  // ---- measuring: kept until a picture, the horizon or a brush stroke changes it

  private _id(a: string) {
    return `${a}:${this._stamp(this._base(a))}${a === "snow" ? `:${this._stamp(this._base("bare"))}` : ""}`;
  }
  /** which picture serves for the day, an overcast day and the night */
  private _pics(a: string): { day: string; grey: string; night?: string } {
    const grey = `${a}-grey`;
    const day = this._has(`${a}-sun`) ? `${a}-sun` : grey;
    return { day, grey: this._has(grey) ? grey : day, ...(this._has(`${a}-night`) ? { night: `${a}-night` } : {}) };
  }
  /** a season without a sunny picture takes the blue sky of summer's */
  private _skyFrom(a: string) {
    return a !== "summer" && !this._has(`${a}-sun`) && this._has("summer-sun") ? "summer" : a;
  }
  /** the sliders of a season; undefined = all as measured */
  private _tuned(a: string): Tune | undefined {
    const x = this._s.tune[a];
    return x && (x.gaps || x.twigs || x.rim) ? x : undefined;
  }
  private _mark(a: string) {
    const s = this._s;
    return JSON.stringify([this._id(a), s.horizon, this._tuned(a) ?? 0, s.edits[a] ?? 0, s.wetV, Object.values(this._pics(a)).map((k) => this._stamp(k))]);
  }
  private async _source(a: string) {
    const blob = (k: string) => get<Blob>(this._key(k));
    return {
      id: this._id(a),
      base: await blob(this._base(a)),
      hz: this._s.horizon,
      foc: FOCAL,
      tune: this._tuned(a),
      ...(a === "snow" ? { bare: { id: this._id("bare"), blob: await blob(this._base("bare")) } } : {}),
    };
  }
  private async _mended(a: string) {
    return (this._edit[a] ??= (await get<Uint8Array>(`edit:${a}`)) ?? new Uint8Array(N).fill(128));
  }
  private async _paving() {
    return (this._wet ??= (await get<Uint8Array>("wet")) ?? new Uint8Array(N));
  }
  /** The layers of a season, made when something they come from has changed. */
  private async _prepare(a: string) {
    const mark = this._mark(a);
    if (this._s.done[a] === mark) return;
    const pics: Record<string, Blob | undefined> = {};
    const from = this._pics(a);
    pics.day = await get<Blob>(this._key(from.day));
    if (from.grey !== from.day) pics.grey = await get<Blob>(this._key(from.grey));
    if (from.night) pics.night = await get<Blob>(this._key(from.night));
    const out = await this._work<Record<string, Blob>>("layers", {
      ...(await this._source(a)),
      edit: this._s.edits[a] ? await this._mended(a) : null,
      wet: this._s.wetV && a !== "snow" ? await this._paving() : null,
      pics,
    });
    for (const [n, b] of Object.entries(out)) await this._keep(`out:${a}:${n}`, b);
    await this._save({ done: { ...this._s.done, [a]: mark } });
  }

  /** The house as the dashboard's config has it, its pictures at the addresses `at` gives them. */
  private async _house(seasons: string[], at: (key: string, mark: string, name: string) => Promise<string>): Promise<OwnHouse> {
    const gardens: Record<string, OwnGarden> = {};
    for (const a of seasons) {
      const sky = this._skyFrom(a);
      if (sky !== a) await this._prepare(sky);
      await this._prepare(a);
      const p = this._pics(a);
      const shot = (k: string) => at(this._key(k), String(this._stamp(k)), k);
      const out = (n: string, from = a) => at(`out:${from}:${n}`, this._s.done[from], `${from}-${n.split(".")[0]}`);
      gardens[a] = {
        photo: await shot(p.day),
        sun: await out("fg-day.jpg"),
        ...(p.grey !== p.day ? { grey: await out("fg-grey.jpg") } : {}),
        sky: await out("sky-day.png", sky),
        maps: await out("maps.png"),
        ...(p.night ? { night: { photo: await shot(p.night), fg: await out("fg-night.jpg"), sky: await out("sky-night.png") } } : {}),
      };
    }
    const wet = this._s.wetV ? meets(await this._paving()) : [];
    return { horizon: this._s.horizon, focal: FOCAL, ...(wet.length ? { wet } : {}), gardens };
  }

  /** The finished house to Home Assistant; what is there already and unchanged is not sent again. */
  private async _use() {
    const hass = this.hass as unknown as { fetchWithAuth?: (path: string, init: RequestInit) => Promise<Response>; callWS<T>(m: object): Promise<T> } | undefined;
    let own: OwnHouse | undefined;
    await this._long("Saving to Home Assistant", async () => {
      if (!hass?.fetchWithAuth) throw new Error(t("The pictures can be saved only in Home Assistant."));
      const there = new Set((await hass.callWS<{ id: string }[]>({ type: "image/list" }).catch(() => [])).map((x) => x.id));
      own = await this._house(this._ready, async (key, mark, name) => {
        const was = this._s.up[key];
        if (was?.mark === mark && there.has(was.url.split("/")[4])) return was.url;
        const blob = await get<Blob>(key);
        if (!blob) throw new Error(t("Something went wrong."));
        this._busy = `${t("Saving to Home Assistant")}: ${name}`;
        const form = new FormData();
        form.append("file", new File([blob], `glass-house-${name}.${blob.type === "image/png" ? "png" : "jpg"}`, { type: blob.type }));
        const r = await hass.fetchWithAuth!("/api/image/upload", { method: "POST", body: form });
        if (!r.ok) throw new Error(`${t(r.status === 413 ? "A picture is too large for Home Assistant (over 10 MB)." : "Home Assistant did not take a picture.")} (${r.status})`);
        const url = `/api/image/serve/${((await r.json()) as { id: string }).id}/original`;
        await this._save({ up: { ...this._s.up, [key]: { mark, url } } });
        return url;
      });
    });
    if (!own) return;
    this.dispatchEvent(new CustomEvent("house-ready", { detail: own }));
    this._close();
  }

  // ---- files

  private _ask(slot: string) {
    this._slot = slot;
    const f = this.renderRoot.querySelector<HTMLInputElement>("#file")!;
    f.value = "";
    f.click();
  }

  private async _take(k: string, file: File | undefined) {
    if (!file || this._busy) return;
    if (file.type && !file.type.startsWith("image/")) {
      this._note = t("This is not a picture.");
      return;
    }
    this._stuck = "";
    if (k === "photo") {
      if ((Object.keys(this._s.shots).length || this._s.wetV || Object.keys(this._s.edits).length) && !confirm(t("A new photo deletes the pictures added and the corrections. Continue?"))) return;
      await this._long("Preparing the photo", async () => {
        const o = await this._work<{ blob: Blob; width: number; height: number; used: number; over: string }>("photo", { blob: file, at: 0.5 });
        await wipe();
        for (const q of [...this._urls.keys()]) this._forget(q);
        this._seen = this._wet = undefined;
        this._edit = {};
        this._undo = [];
        this._season = "summer";
        await put("raw", file);
        await this._keep("photo", o.blob);
        const { light, on, gone, roof, away } = this._s;
        await this._save({ ...fresh(), light, on, gone, roof, away, photo: { name: file.name || t("Photo"), v: Date.now(), width: o.width, height: o.height, used: o.used, over: o.over } });
      });
    } else
      await this._long("Fitting it to the original", async () => {
        const o = await this._work<{ blob: Blob; fits: boolean; shift: number }>("align", { ref: await get(this._key(this._from(k))), blob: file });
        await this._keep(`shot:${k}`, o.blob);
        await this._save({ shots: { ...this._s.shots, [k]: { v: Date.now(), fits: o.fits, shift: o.shift } }, pick: k });
      });
  }

  private async _crop(at: number) {
    if (this._s.edits.summer || this._s.wetV) {
      if (!confirm(t("Another crop deletes the corrections. Continue?"))) return this.requestUpdate();
    }
    await this._long("Preparing the photo", async () => {
      const o = await this._work<{ blob: Blob }>("photo", { blob: await get("raw"), at });
      await this._keep("photo", o.blob);
      this._edit = {};
      this._wet = undefined;
      this._undo = [];
      await drop("wet");
      await drop("edit:summer");
      await this._save({ at, photo: { ...this._s.photo!, v: Date.now() }, edits: {}, wetV: 0 });
    });
  }

  private _onDrop = (e: DragEvent) => {
    e.preventDefault();
    const at = (e.target as Element).closest?.<HTMLElement>("[data-drop]");
    this._over(null);
    if (at) void this._take(at.dataset.drop!, e.dataTransfer?.files[0]);
  };
  private _onDrag = (e: DragEvent) => {
    e.preventDefault();
    this._over((e.target as Element).closest?.("[data-drop]") ?? null);
  };
  private _over(at: Element | null) {
    for (const x of this.renderRoot.querySelectorAll(".over")) if (x !== at) x.classList.remove("over");
    at?.classList.add("over");
  }

  private async _copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      this._copied = true;
    } catch {
      // Home Assistant on plain http has no clipboard: the older way, from a field inside the dialog
      const f = document.createElement("textarea");
      f.value = text;
      f.style.cssText = "position:fixed;opacity:0";
      this.renderRoot.querySelector("dialog")!.append(f);
      f.select();
      this._copied = document.execCommand("copy");
      f.remove();
      if (!this._copied) this._note = t("The browser did not allow copying. Select the prompt and copy it by hand.");
    }
    this.requestUpdate();
  }

  // ---- the brush

  private _spot(e: PointerEvent): [number, number] {
    const r = this.renderRoot.querySelector("#ov")!.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * w, ((e.clientY - r.top) / r.height) * h];
  }
  private _dab([x, y]: [number, number]) {
    const sky = this._show === "sky";
    const a = sky ? this._edit[this._season] : this._wet!;
    const r = this._size;
    const add = this._brush === "add";
    const x0 = Math.max(0, (x - r) | 0);
    const x1 = Math.min(w - 1, (x + r + 1) | 0);
    const y0 = Math.max(0, (y - r) | 0);
    const y1 = Math.min(h - 1, (y + r + 1) | 0);
    for (let j = y0; j <= y1; j++)
      for (let i = x0; i <= x1; i++) {
        const k = clamp((r - Math.hypot(i - x, j - y)) / Math.max(1.5, r * 0.15), 0, 1);
        if (!k) continue;
        const v = a[j * w + i];
        a[j * w + i] = add ? Math.max(v, Math.round((sky ? 128 : 0) + k * (sky ? 127 : 255))) : Math.min(v, Math.round((sky ? 128 : 255) * (1 - k)));
      }
    this._paint(x0, y0, x1 + 1, y1 + 1);
  }
  private _down = (e: PointerEvent) => {
    const sky = this._show === "sky";
    const a = this._season;
    if (this._busy || e.button || this._show === "far" || !this._edit[a] || !this._wet || !this._seen) return;
    this._undo.push({ sky, a, was: (sky ? this._edit[a] : this._wet).slice() });
    if (this._undo.length > 20) this._undo.shift();
    (e.target as Element).setPointerCapture(e.pointerId);
    this._stroke = this._spot(e);
    this._dab(this._stroke);
  };
  private _move = (e: PointerEvent) => {
    const p = this._spot(e);
    if (this._stroke) {
      const o = this._stroke;
      const n = Math.ceil(Math.hypot(p[0] - o[0], p[1] - o[1]) / Math.max(1, this._size * 0.3));
      for (let i = 1; i <= n; i++) this._dab([o[0] + ((p[0] - o[0]) * i) / n, o[1] + ((p[1] - o[1]) * i) / n]);
      this._stroke = p;
    } else if (this._show === "far" && this._seen) {
      const i = clamp(p[1] | 0, 0, h - 1) * w + clamp(p[0] | 0, 0, w - 1);
      const m = this._seen.far[i];
      const text = this._seen.sky[i] > 128 ? t("Sky") : m > 150 ? t("Very far") : `${m.toLocaleString(this.hass?.locale?.language, { maximumFractionDigits: m < 10 ? 1 : 0 })} m`;
      if (text !== this._metres) {
        this._metres = text;
        this.requestUpdate();
      }
    }
  };
  private _up = () => {
    if (!this._stroke) return;
    this._stroke = undefined;
    void this._painted(this._show === "sky", this._season);
  };
  private async _painted(sky: boolean, a: string) {
    if (sky) {
      const edits = { ...this._s.edits };
      if (this._edit[a].some((v) => v !== 128)) edits[a] = Date.now();
      else delete edits[a];
      await put(`edit:${a}`, this._edit[a]).catch(() => {});
      await this._save({ edits });
    } else {
      await put("wet", this._wet).catch(() => {});
      await this._save({ wetV: this._wet!.some((v) => v) ? Date.now() : 0 });
    }
  }
  private _undoOne() {
    const u = this._undo.pop();
    if (!u) return;
    if (u.sky) this._edit[u.a] = u.was;
    else this._wet = u.was;
    void this._painted(u.sky, u.a);
  }
  private _clear() {
    const sky = this._show === "sky";
    const a = this._season;
    const now = sky ? this._edit[a] : this._wet!;
    this._undo.push({ sky, a, was: now.slice() });
    now.fill(sky ? 128 : 0);
    void this._painted(sky, a);
  }

  /** The found sky (or the paving, or the distances) over the photo. */
  private _paint(x0 = 0, y0 = 0, x1 = w, y1 = h) {
    const c = this.renderRoot.querySelector<HTMLCanvasElement>("#ov");
    const seen = this._seen;
    const e = this._edit[this._season];
    if (!c || !seen || !e || !this._wet) return;
    const im = new ImageData(x1 - x0, y1 - y0);
    const d = im.data;
    let k = 0;
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++, k += 4) {
        const i = y * w + x;
        const m = e[i] - 128;
        const v = m > 0 ? Math.max(seen.sky[i], m * 2) : seen.sky[i] * (1 + m / 128);
        if (this._show === "far") {
          d[k] = d[k + 1] = d[k + 2] = Math.sqrt(Math.min(1, 4 / Math.max(1, seen.far[i]))) * 255 * (1 - v / 255);
          d[k + 3] = 255;
        } else if (this._show === "sky" && this._veil === "storm") {
          const c = seen.cut;
          const left = c && m > 0 ? 1 - m / 127 : 1;
          d[k] = (c ? c[i * 3] * left : 0) + (c ? v / 255 : 1) * 52;
          d[k + 1] = (c ? c[i * 3 + 1] * left : 0) + (c ? v / 255 : 1) * 57;
          d[k + 2] = (c ? c[i * 3 + 2] * left : 0) + (c ? v / 255 : 1) * 66;
          // where the brush took the sky away the photo itself stays
          d[k + 3] = c ? 255 * Math.min(1, 1 + m / 128) : v;
        } else {
          d[k] = 255;
          d[k + 1] = 40;
          d[k + 2] = 130;
          d[k + 3] = (this._show === "sky" ? v : this._wet[i] * (1 - v / 255)) * 0.58;
        }
      }
    c.getContext("2d")!.putImageData(im, x0, y0);
  }

  // ---- after every drawing of the page: measure what the check needs, show the house

  protected override updated() {
    if (!this._loaded || this._busy) return;
    if (this._s.step === "check") void this._inspect();
    if (this._s.step === "try") void this._try();
    else this._live?.stop();
  }

  private async _inspect() {
    const a = this._season;
    const id = `${this._id(a)}|${this._s.horizon}|${JSON.stringify(this._tuned(a) ?? 0)}`;
    if (this._seen?.id !== id) {
      if (this._stuck === id) return;
      const ok = await this._long("Measuring the photo", async () => {
        const o = await this._work<Omit<Seen, "id">>("measure", await this._source(a));
        this._seen = { id, ...o };
      });
      this._stuck = ok ? "" : id;
      return;
    }
    if (this._stroke) return;
    await this._mended(a);
    await this._paving();
    if (this._s.step === "check" && this._season === a) this._paint();
    const seen = this._seen;
    if (this._show === "sky" && this._veil === "storm" && !seen.cut && this._stuck !== `cut|${id}`) {
      const ok = await this._long("Adjusting the cut-out", async () => {
        seen.cut = await this._work<Uint8ClampedArray>("cut", await this._source(a));
      });
      this._stuck = ok ? "" : `cut|${id}`;
    }
  }

  private async _try() {
    const a = this._season;
    const sky = this._skyFrom(a);
    const mark = `${a}|${this._mark(a)}|${sky === a ? "" : this._mark(sky)}`;
    if (this._made?.mark !== mark) {
      if (this._stuck === mark) return;
      const ok = await this._long("Putting the house together", async () => {
        this._made = { mark, own: await this._house([a], (key) => this._urlOf(key)) };
      });
      this._stuck = ok ? "" : mark;
      return;
    }
    const host = this.renderRoot.querySelector(".live");
    const house = ownHouse(this._made.own);
    if (!host || !house) return;
    this._live ??= new HouseWeather(true, () => {});
    this._live.set(host, { house, weather: this._weather, garden: a, dark: this._night, calm: false });
  }

  // ---- the page

  private _go(step: Step) {
    this._note = this._stuck = "";
    this._copied = false;
    if (step === "check" || step === "try") {
      if (!this._ready.includes(this._season)) this._season = this._ready[0] ?? "summer";
      if (!this._has(`${this._season}-night`)) this._night = false;
    }
    void this._save({ step });
    this.renderRoot.querySelector(".stage")?.scrollTo(0, 0);
    this.renderRoot.querySelector(".side")?.scrollTo(0, 0);
  }

  private _seg<T extends string | number>(name: string, items: [T, string, boolean?][], on: T, pick: (v: T) => void) {
    return html`<div class="seg" role="group" aria-label=${name}>
      ${items.map(([v, text, off]) => html`<button aria-pressed=${v === on ? "true" : "false"} ?disabled=${!!off || !!this._busy} @click=${() => (pick(v), this.requestUpdate())}>${text}</button>`)}
    </div>`;
  }
  private _box(title: string, body: unknown, text?: string, warn?: "warn" | "ok" | "") {
    return html`<div class="box"><h3>${title}</h3>${text ? html`<p class=${warn ?? ""}>${text}</p>` : nothing}${body}</div>`;
  }
  private _btn(text: string, run: () => void, primary = false) {
    return html`<button class=${primary ? "pri" : "sec"} ?disabled=${!!this._busy} @click=${run}>${text}</button>`;
  }
  private _seasonPick() {
    const ok = this._ready;
    return ok.length > 1
      ? this._box(
          t("Season"),
          this._seg(
            t("Season"),
            ok.map((a) => [a, label(GARDENS, a)]),
            this._season,
            (a) => {
              this._season = a;
              this._undo = [];
              this._stuck = "";
              if (!this._has(`${a}-night`)) this._night = false;
            },
          ),
        )
      : nothing;
  }

  protected override render() {
    const s = this._s;
    const at = STEPS.findIndex(([k]) => k === s.step);
    const [stage, side] = !this._loaded ? [nothing, nothing] : s.photo ? { photo: () => this._photo(), seasons: () => this._seasonsStep(), pictures: () => this._pictures(), check: () => this._check(), try: () => this._tryStep() }[s.step]() : this._photo();
    return html`<dialog
      aria-label=${t("Your house")}
      @cancel=${(e: Event) => {
        e.preventDefault();
        if (!this._busy) this._close();
      }}
      @dragover=${this._onDrag}
      @drop=${this._onDrop}
      @keydown=${(e: KeyboardEvent) => e.stopPropagation()}
    >
      <header>
        <button class="sec" ?disabled=${!!this._busy} @click=${this._close}>${t("Close")}</button>
        <h1>${t("Your house")}</h1>
        <nav aria-label=${t("Steps")}>
          ${STEPS.map(([k, name], i) => html`<button aria-current=${i === at ? "step" : "false"} ?disabled=${!!this._busy || (!!i && !s.photo)} @click=${() => this._go(k)}>${t(name)}</button>`)}
        </nav>
        <div class="nav">
          ${at ? this._btn(t("Back"), () => this._go(STEPS[at - 1][0])) : nothing}
          ${s.step === "try" ? this._btn(t("Use on the dashboard"), () => void this._use(), true) : s.photo ? this._btn(t("Next"), () => this._go(STEPS[at + 1][0]), true) : nothing}
        </div>
      </header>
      <main>
        <section class="stage">${stage}</section>
        <aside class="side">${side}</aside>
        ${this._busy ? html`<div class="busy" role="status">${this._busy}</div>` : nothing}
      </main>
      <input type="file" id="file" accept="image/*" hidden @change=${(e: Event) => void this._take(this._slot, (e.target as HTMLInputElement).files?.[0])} />
    </dialog>`;
  }

  private _head(title: string, text: string) {
    return html`<h2>${title}</h2>
      <p>${text}</p>
      ${this._note
        ? html`<div class="box" role="alert"><p class="err">${this._note}</p>
            ${this._stuck ? this._btn(t("Try again"), () => ((this._stuck = this._note = ""), this.requestUpdate())) : nothing}</div>`
        : nothing}`;
  }

  private _photo(): [unknown, unknown] {
    const s = this._s;
    const p = s.photo;
    const tips = html`${this._box(
      t("Which photo works best"),
      html`<p>${t("Landscape, from eye level. A piece of open sky above the roof, best without clouds.")}</p>
        <p>${t("The house on the side the cards will not cover.")}</p>
        <p>${t("No people, animals or cars, windows and doors closed.")}</p>`,
    )}${this._box(
      t("Privacy"),
      html`<p>${t("The photo is measured in this browser and sent nowhere for it. The first measuring downloads a model of 42 MB from Hugging Face and jsDelivr.")}</p>
        <p>${t("With “Use on the dashboard” the pictures are saved in Home Assistant. Anyone who has their long random address can open them, also without signing in.")}</p>`,
    )}`;
    const head = this._head(t("Your photo"), t("One daytime photo, from which all the rest is made."));
    if (!p)
      return [
        html`<div class="drop" data-drop="photo">
          <b>${t("Add a photo of your house")}</b>
          <span>${t("Drag it here or choose it from this device.")}</span>
          ${this._btn(t("Choose a photo"), () => this._ask("photo"), true)}
        </div>`,
        html`${head}${tips}`,
      ];
    const small = p.used < 1600;
    const lone = !Object.keys(s.shots).length;
    const fixed = t("Cannot be changed while other pictures are added");
    return [
      html`<div class="pic" data-drop="photo"><img src=${this._url("photo") || nothing} alt=${t("Your photo")} /></div>`,
      html`${head}
      ${this._box(p.name, this._btn(t("Choose another"), () => this._ask("photo")), `${p.width} × ${p.height} – ${t(small ? "a little blurred on a large screen" : "enough for a tablet and a computer")}`, small ? "warn" : "")}
      ${this._box(
        t("Light on the photo"),
        this._seg(t("Light on the photo"), [["sun", t("Sun"), !lone], ["grey", t("Overcast"), !lone]], s.light, (light) => void this._save({ light })),
        lone ? t("It decides which pictures are still missing") : fixed,
      )}
      ${this._box(
        t("What should not be seen"),
        html`<textarea rows="3" maxlength="500" aria-label=${t("What should not be seen")} placeholder=${t("For example: dustbins, the neighbour's car, scaffolding")} .value=${s.away} ?disabled=${!!this._busy} @change=${(e: Event) => ((this._copied = false), void this._save({ away: (e.target as HTMLTextAreaElement).value }))}></textarea>
          <p>${t("This photo is shown on the dashboard too. If something on it bothers you, have it cleaned first and add the clean one instead:")}</p>
          <div class="tools">
            <a class="sec" href=${this._url("photo") || nothing} download="house.jpg">${t("Download the photo")}</a>
            ${this._btn(t(this._copied ? "Copied" : "Copy the prompt"), () => void this._copy(this._tidy))}
            ${this._btn(t("Add the clean photo"), () => this._ask("photo"))}
          </div>`,
        t("People, animals and passing cars are removed by themselves. Write what else, in your own words: it goes into the prompts."),
      )}
      ${p.over
        ? this._box(
            t("Crop"),
            html`<input type="range" aria-label=${t("Crop")} min="0" max="1" step="0.01" .value=${String(s.at)} ?disabled=${!lone || !!this._busy} @change=${(e: Event) => void this._crop(Number((e.target as HTMLInputElement).value))} />`,
            lone ? t(p.over === "x" ? "The photo is wider than the background: choose what stays" : "The photo is taller than the background: choose what stays") : fixed,
          )
        : nothing}
      ${tips}`,
    ];
  }

  private _check1(text: string, on: boolean, set: (v: boolean) => void, off = false) {
    return html`<label class="ck"><input type="checkbox" .checked=${on} ?disabled=${off || !!this._busy} @change=${(e: Event) => set((e.target as HTMLInputElement).checked)} />${text}</label>`;
  }

  private _seasonsStep(): [unknown, unknown] {
    const s = this._s;
    const list = this._list;
    return [
      html`<div class="pic"><img src=${this._url("photo") || nothing} alt=${t("Your photo")} /></div>`,
      html`${this._head(t("Seasons"), t("The prompts for the pictures are written by this."))}
      ${this._box(
        t("The garden over the year"),
        html`${GARDENS.map(([a, name]) =>
          this._check1(
            t(name),
            !!s.on[a],
            (v) => {
              const on = { ...s.on, [a]: v };
              if (on.snow) on.bare = true;
              void this._save({ on });
            },
            a === "summer" || (a === "bare" && !!s.on.snow),
          ),
        )}
        ${s.on.snow ? html`<p>${t("Snow is cut out by the winter without snow, so that one is on too.")}</p>` : nothing}`,
        t("The photo alone is enough. Each further season takes up to three more pictures."),
      )}
      ${s.on.snow
        ? this._box(t("Roof"), this._seg(t("Roof"), [["flat", t("Flat")], ["pitched", t("Pitched")]], s.roof, (roof) => void this._save({ roof: roof as Draft["roof"] })), t("For the snow on it"))
        : nothing}
      ${s.on.bare
        ? this._box(
            t("What is gone in winter"),
            GONE.map(([id, name]) => this._check1(t(name), s.gone[id] !== false, (v) => void this._save({ gone: { ...s.gone, [id]: v } }))),
            t("Put away, or it would not survive the frost. Untick what stays outside at your place."),
          )
        : nothing}
      ${this._box(t("Pictures ready"), html`<b class="count">${list.filter((k) => this._has(k)).length} / ${list.length}</b>`)}`,
    ];
  }

  private _pictures(): [unknown, unknown] {
    const s = this._s;
    const list = this._list;
    const k = list.includes(s.pick) ? s.pick : (list.find((x) => !this._has(x)) ?? list[0]);
    if (k !== s.pick) s.pick = k;
    const [a, l] = k.split("-");
    const src = this._from(k);
    const shot = s.shots[k];
    const pick = (q: string) => {
      this._copied = false;
      this._note = "";
      void this._save({ pick: q });
    };
    const state = (q: string): [string, string] => {
      const z = s.shots[q];
      const [season, light] = q.split("-");
      if (q === this._photoKey) return [t("Your photo"), ""];
      if (z) return z.fits ? [t("Fits the photo"), ""] : [t("Does not fit the photo"), "warn"];
      return [t(light === "grey" ? (season === "summer" ? "Recommended" : "Required") : "Optional"), ""];
    };
    const steps = () => html`
      ${this._box(
        `1. ${t("Give it this picture")}`,
        html`<a class="sec" href=${this._url(this._key(src)) || nothing} download=${`house-${src}.jpg`}>${t("Download the original")}</a>`,
        this._name(src),
      )}
      ${this._box(`2. ${t("Give it this prompt")}`, html`<pre tabindex="0">${this._prompt(k)}</pre>${this._btn(t(this._copied ? "Copied" : "Copy the prompt"), () => void this._copy(this._prompt(k)), true)}`)}
      ${this._box(
        `3. ${t("Add the result")}`,
        html`<div class="tools">${this._btn(t(shot ? "Add another" : "Add a picture"), () => this._ask(k))}${shot
          ? this._btn(t("Remove"), () => {
              const shots = { ...s.shots };
              delete shots[k];
              void drop(`shot:${k}`);
              this._forget(`shot:${k}`);
              void this._save({ shots });
            })
          : nothing}</div>`,
        shot ? t(shot.fits ? "Added and fitted to the original" : "It could not be fitted to the original. The generator has probably redrawn the house, try again.") : t("It is fitted to the original by itself"),
        shot ? (shot.fits ? "ok" : "warn") : "",
      )}`;
    return [
      this._seasons.map(
        (season) => html`<div class="season">
          <h3>${label(GARDENS, season)}</h3>
          <div class="slots">
            ${LIGHTS.map(([light, name]) => {
              const q = `${season}-${light}`;
              const [text, cls] = state(q);
              return html`<button class="slot" data-drop=${q !== this._photoKey && this._has(this._from(q)) ? q : nothing} aria-pressed=${q === k ? "true" : "false"} ?disabled=${!!this._busy} @click=${() => pick(q)}>
                ${this._has(q) ? html`<img src=${this._url(this._key(q)) || nothing} alt="" />` : html`<div class="no">${t("Missing")}</div>`}
                <div>${t(name)}<small class=${cls}>${text}</small></div>
              </button>`;
            })}
          </div>
        </div>`,
      ),
      html`${this._head(`${label(GARDENS, a)} – ${label(LIGHTS, l)}`, t(k === this._photoKey ? "This is your original photo." : "Three steps in the image generator you use."))}
      ${k === this._photoKey
        ? nothing
        : this._has(src)
          ? steps()
          : html`<div class="box"><p>${t("This one is made from another picture, so that the trees match. Add that one first:")} ${this._name(src)}</p>${this._btn(t("Go to it"), () => pick(src))}</div>`}`,
    ];
  }

  /** Sliders for the cut-out; a change is measured again when the slider is let go. */
  private _tuning(a: string) {
    const now = this._s.tune[a] ?? {};
    const set = (patch: Tune) => void this._save({ tune: { ...this._s.tune, [a]: { ...now, ...patch } } });
    const slide = (k: keyof Tune, name: string, text: string, min: number) => html`<label class="size"
      >${name}<input type="range" min=${min} max="1" step="0.1" .value=${String(now[k] ?? 0)} ?disabled=${!!this._busy} @change=${(e: Event) => set({ [k]: Number((e.target as HTMLInputElement).value) })} /><small>${text}</small></label
    >`;
    return this._box(
      t("Fine tuning"),
      html`${a === "snow" ? nothing : slide("gaps", t("Sky between leaves"), t("Right: when the old sky shines among the leaves. Left: when leaves are missing."), -1)}
        ${slide("twigs", t("Branches"), t("Right: when thin twigs disappear. Left: when they look too thick."), -1)}
        ${slide("rim", t("Light edges"), t("Right: when the roof or trees have a light line around them."), 0)}
        <div class="tools">${html`<button class="sec" ?disabled=${!this._tuned(a) || !!this._busy} @click=${() => set({ gaps: 0, twigs: 0, rim: 0 })}>${t("As measured")}</button>`}</div>`,
      t("Best seen with the sky as a storm and zoomed in. Mend single places with the brush."),
    );
  }

  private _check(): [unknown, unknown] {
    const s = this._s;
    const a = this._season;
    const sky = this._show === "sky";
    const far = this._show === "far";
    const set = (f: () => void) => () => {
      f();
      this.requestUpdate();
    };
    return [
      html`<div class="view">
        <div class="pic ${far ? "" : "paint"}" style="width:${this._zoom * 100}%">
          <img src=${this._url(this._key(this._base(a))) || nothing} alt=${t("What was measured")} draggable="false" />
          <canvas id="ov" width=${w} height=${h} @pointerdown=${this._down} @pointermove=${this._move} @pointerup=${this._up} @pointercancel=${this._up}></canvas>
          ${far ? html`<div class="hz" style="top:${(s.horizon / H) * 100}%"><span>${t("Horizon")}</span></div>` : nothing}
        </div>
      </div>`,
      html`${this._head(t("Check"), t("Measured by itself: correct only what is wrong."))} ${this._seasonPick()}
      ${this._box(
        t("Show"),
        html`${this._seg(t("Show"), [["sky", t("Sky")], ["far", t("Distance")], ["wet", t("Wet paving")]], this._show, (v) => (this._show = v as typeof this._show))}
        ${this._seg(t("Zoom"), [[1, t("Whole")], [2, "2×"], [4, "4×"]], this._zoom, (v) => (this._zoom = v))}`,
      )}
      ${far
        ? html`${this._box(
            t("Horizon"),
            html`<input
              type="range"
              aria-label=${t("Horizon")}
              min=${Math.round(H * 0.4)}
              max=${Math.round(H * 0.85)}
              step="2"
              .value=${String(s.horizon)}
              ?disabled=${!!this._busy}
              @input=${(e: Event) => (this.renderRoot.querySelector<HTMLElement>(".hz")!.style.top = `${(Number((e.target as HTMLInputElement).value) / H) * 100}%`)}
              @change=${(e: Event) => void this._save({ horizon: Number((e.target as HTMLInputElement).value) })}
            />`,
            t("Move the line to where the ground would meet the sky if nothing stood in the way. The distances for fog and rain are worked out from it."),
          )}
          ${this._box(t("Distance"), html`<p class="count">${this._metres || "–"}</p>`, t("Light is near, dark is far. Point at a place to see the metres."))}`
        : html`${sky ? this._tuning(a) : nothing}${this._box(
            t(sky ? (this._veil === "storm" ? "Dark is the sky" : "Pink is the sky") : "Pink shines in the rain"),
            html`${sky ? this._seg(t("Colour of the sky"), [["pink", t("Pink")], ["storm", t("Storm")]], this._veil, (v) => (this._veil = v as typeof this._veil)) : nothing}
              ${this._seg(t("Brush"), [["add", t("Add")], ["remove", t("Remove")]], this._brush, (v) => (this._brush = v as typeof this._brush))}
              <label class="size">${t("Brush size")}<input type="range" min="3" max="120" .value=${String(this._size)} @input=${(e: Event) => (this._size = Number((e.target as HTMLInputElement).value))} /></label>
              <div class="tools">
                <button class="sec" ?disabled=${!this._undo.length || !!this._busy} @click=${set(() => this._undoOne())}>${t("Undo the stroke")}</button>
                <button class="sec" ?disabled=${!(sky ? s.edits[a] : s.wetV) || !!this._busy} @click=${set(() => this._clear())}>${t(sky ? "Discard corrections" : "Clear all")}</button>
              </div>`,
            t(sky ? "Clouds will fly here. The house and the trees must stay without colour." : "Paint the paving, steps and path. Without it they stay dull in the rain."),
          )}`}`,
    ];
  }

  private _tryStep(): [unknown, unknown] {
    const a = this._season;
    const night = this._has(`${a}-night`);
    const missing = [
      !this._has(`${a}-grey`) && "Overcast: on a grey day the shadows of the sun stay on the house",
      !this._has(`${a}-sun`) && "Sun: on a clear day the house is without sun",
      !night && "Night: at night the house stays as by day",
    ].filter((x): x is string => !!x);
    return [
      html`<div class="pic live" style="background-image:url(${this._url(this._key(this._pics(a).day))})"></div>`,
      html`${this._head(t("Try it"), t("Your house, live."))}
      ${this._box(
        t("Weather"),
        this._seg(
          t("Weather"),
          Object.entries(WEATHERS).map(([k, x]) => [k, t(x.label)]),
          this._weather,
          (v) => (this._weather = v),
        ),
      )}
      ${this._seasonPick()}
      ${this._box(t("Time of day"), this._seg(t("Time of day"), [["day", t("Day")], ["night", t("Night"), !night]], this._night ? "night" : "day", (v) => (this._night = v === "night")))}
      ${missing.length ? this._box(t("Pictures still missing"), html`${missing.map((x) => html`<p>${t(x)}</p>`)}${this._btn(t("Add pictures"), () => this._go("pictures"))}`) : nothing}
      ${this._box(t("Saving"), html`<p>${t("The work is kept in this browser, you can come back to it. “Use on the dashboard” saves the pictures in Home Assistant.")}</p>`)}`,
    ];
  }

  static override styles = css`
    :host {
      --b: var(--primary-color, #03a9f4);
      --l: var(--divider-color, rgba(0, 0, 0, 0.12));
      --g: var(--secondary-text-color, #6b6b70);
      --c: var(--card-background-color, #fff);
    }
    * {
      box-sizing: border-box;
    }
    dialog {
      width: 100vw;
      height: 100vh;
      height: 100dvh;
      max-width: none;
      max-height: none;
      margin: 0;
      padding: 0;
      border: 0;
      flex-direction: column;
      font: 14px/1.45 var(--ha-font-family-body, Roboto, system-ui, sans-serif);
      color: var(--primary-text-color, #1c1c1e);
      background: var(--primary-background-color, #fafafa);
    }
    dialog[open] {
      display: flex;
    }
    button,
    input,
    .sec {
      font: inherit;
      color: inherit;
    }
    button {
      cursor: pointer;
      background: none;
      border: 0;
    }
    button:disabled {
      cursor: default;
      opacity: 0.45;
    }
    :focus-visible {
      outline: 2px solid var(--b);
      outline-offset: 2px;
    }
    header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px 16px;
      min-height: 56px;
      padding: 8px 16px;
      background: var(--c);
      border-bottom: 1px solid var(--l);
      flex: none;
    }
    h1 {
      font-size: 19px;
      font-weight: 400;
      margin: 0;
    }
    nav {
      display: flex;
      flex-wrap: wrap;
      margin: 0 auto;
      gap: 2px;
      padding: 2px;
      border: 1px solid var(--l);
      border-radius: 20px;
    }
    nav button {
      height: 32px;
      padding: 0 14px;
      border-radius: 16px;
    }
    nav button[aria-current="step"] {
      background: var(--b);
      color: var(--text-primary-color, #fff);
    }
    .nav,
    .tools {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .pri,
    .sec {
      display: inline-flex;
      align-items: center;
      min-height: 36px;
      padding: 0 16px;
      border-radius: 18px;
      text-decoration: none;
    }
    .pri {
      background: var(--b);
      color: var(--text-primary-color, #fff);
    }
    .sec {
      border: 1px solid var(--l);
      background: var(--c);
    }
    main {
      position: relative;
      flex: 1;
      min-height: 0;
      display: grid;
      grid-template-columns: minmax(0, 1fr) 360px;
    }
    .stage {
      overflow: auto;
      padding: 20px;
    }
    .side {
      overflow: auto;
      padding: 20px 16px;
      background: var(--c);
      border-left: 1px solid var(--l);
    }
    h2 {
      margin: 0;
      font-size: 18px;
      font-weight: 500;
    }
    h2 + p {
      margin: 2px 0 14px;
      color: var(--g);
    }
    h3 {
      margin: 0 0 4px;
      font-size: 14px;
      font-weight: 500;
      overflow-wrap: anywhere;
    }
    .box {
      padding: 12px 14px;
      margin-bottom: 12px;
      border: 1px solid var(--l);
      border-radius: 12px;
    }
    .box p {
      margin: 0 0 8px;
      color: var(--g);
    }
    .box p:last-child {
      margin-bottom: 0;
    }
    .box .count {
      font-weight: 500;
      color: inherit;
    }
    .box .warn,
    small.warn {
      color: var(--warning-color, #b26a00);
    }
    .box .err {
      color: var(--error-color, #c62828);
    }
    .box .ok {
      color: var(--success-color, #2e7d32);
    }
    .seg {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .seg + .seg {
      margin-top: 10px;
    }
    .seg button {
      min-height: 34px;
      padding: 0 13px;
      border: 1px solid var(--l);
      border-radius: 17px;
    }
    .seg button[aria-pressed="true"] {
      border-color: var(--b);
      box-shadow: inset 0 0 0 1px var(--b);
    }
    input[type="range"] {
      width: 100%;
      accent-color: var(--b);
    }
    .size {
      display: block;
      margin: 12px 0;
    }
    .size small {
      display: block;
      color: var(--g);
    }
    textarea {
      width: 100%;
      padding: 8px 10px;
      font: inherit;
      color: inherit;
      background: var(--secondary-background-color, #f0f0f2);
      border: 1px solid var(--l);
      border-radius: 8px;
      resize: vertical;
    }
    .box textarea + p {
      margin-top: 8px;
    }
    .ck {
      display: flex;
      align-items: center;
      gap: 10px;
      min-height: 34px;
      padding: 4px 0;
      line-height: 1.25;
    }
    .ck input {
      width: 18px;
      height: 18px;
      accent-color: var(--b);
    }
    pre {
      max-height: 180px;
      margin: 0 0 10px;
      padding: 10px;
      overflow: auto;
      white-space: pre-wrap;
      font: 12px/1.5 ui-monospace, Menlo, monospace;
      border-radius: 8px;
      background: var(--secondary-background-color, #f0f0f2);
      user-select: text;
    }
    .pic {
      position: relative;
      aspect-ratio: 2560 / 1780;
      max-width: calc((100vh - 110px) * 1.438);
      margin: 0 auto;
      border-radius: 12px;
      overflow: hidden;
      background: var(--secondary-background-color, #e6e6e9);
    }
    .live {
      background-size: cover;
    }
    .view .pic {
      max-width: none;
      margin: 0;
    }
    .view {
      overflow: auto;
      max-width: calc((100vh - 110px) * 1.438);
      max-height: calc(100vh - 100px);
      margin: 0 auto;
      border-radius: 12px;
    }
    .pic img,
    .pic canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      display: block;
    }
    .paint canvas {
      cursor: crosshair;
      touch-action: none;
    }
    .hz {
      position: absolute;
      left: 0;
      right: 0;
      height: 0;
      border-top: 2px solid #ff2882;
      pointer-events: none;
    }
    .hz span {
      position: absolute;
      left: 12px;
      bottom: 4px;
      padding: 2px 8px;
      border-radius: 10px;
      color: #fff;
      background: #c2185b;
    }
    .drop {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 10px;
      height: min(420px, calc(100vh - 160px));
      padding: 20px;
      text-align: center;
      border: 2px dashed var(--l);
      border-radius: 16px;
      color: var(--g);
    }
    .drop b {
      font-size: 18px;
      font-weight: 500;
      color: var(--primary-text-color, #1c1c1e);
    }
    .over {
      outline: 3px solid var(--b);
      outline-offset: 2px;
    }
    .season {
      margin-bottom: 20px;
    }
    .slots {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
      gap: 12px;
      max-width: 900px;
    }
    .slot {
      padding: 0;
      text-align: left;
      overflow: hidden;
      border: 1px solid var(--l);
      border-radius: 12px;
      background: var(--c);
    }
    .slot[aria-pressed="true"] {
      border-color: var(--b);
      box-shadow: 0 0 0 1px var(--b);
    }
    .slot img,
    .slot .no {
      width: 100%;
      aspect-ratio: 2560 / 1780;
      object-fit: cover;
      display: grid;
      place-items: center;
      color: var(--g);
      background: var(--secondary-background-color, #f0f0f2);
    }
    .slot > div:last-child {
      padding: 8px 12px;
    }
    .slot small {
      display: block;
      color: var(--g);
    }
    .busy {
      position: absolute;
      left: 50%;
      bottom: 24px;
      translate: -50% 0;
      z-index: 2;
      padding: 10px 20px;
      border-radius: 22px;
      color: #fff;
      background: rgba(28, 28, 30, 0.88);
      font-variant-numeric: tabular-nums;
    }
    @media (max-width: 900px) {
      main {
        display: block;
        overflow: auto;
      }
      .side {
        border-left: 0;
      }
      .stage {
        padding: 12px;
      }
      .busy {
        position: fixed;
      }
      nav {
        order: 3;
      }
    }
  `;
}

if (!customElements.get("glass-house-editor")) customElements.define("glass-house-editor", GlassHouseEditor);

/** Opens it over the page; `ready` gets the finished house once its pictures are in Home Assistant. */
export function editHouse(hass: HomeAssistant | undefined, ready: (own: OwnHouse) => void) {
  const el = document.createElement("glass-house-editor") as GlassHouseEditor;
  el.hass = hass;
  el.addEventListener("house-ready", (e) => ready((e as CustomEvent<OwnHouse>).detail));
  document.body.append(el);
}
