import type { HomeAssistant } from "./types";
import { forgetPicture, scheduleAll, wallpaperUrl } from "./liquid-gl";
import type { HouseScene } from "./house-scene";
import { BESIDE, PictureMissing, onlineAddress, pictureUrl, savedUrl, sourceOf, type HousePictures, type PictureSet, type PictureSource } from "./weather-pictures";

/**
 * A house behind the dashboard that follows the weather (`house:` of glass-dashboard): a photo in layers,
 * drawn with WebGL – clouds, rain, snow, fog, lightning – by day and at night, its garden by the time of year.
 * This file is what every dashboard needs to know; the drawing (house-scene) is downloaded only with a house.
 */
export interface HouseConfig {
  /** modern | classic | own (then `own` below) | none (a picture for now, `own` kept) */
  scene?: string;
  /** The person's own house, made by the editor (editor/house-editor); stays while another scene is shown. */
  own?: OwnHouse;
  /** Weather entity it follows; none = the first one of Home Assistant. */
  weather?: string;
  /** auto (by the date and the snow) or always one of GARDENS. */
  garden?: string;
  /** on while snow lies (binary_sensor, input_boolean); none = the garden is white only while it snows. */
  snow?: string;
  /** Where a ready house's weather pictures come from: `online` (GitHub) or saved in Home Assistant by the editor; none = not picked, only the photo. */
  pictures?: HousePictures;
}
/** One garden of an own house: addresses of its pictures. */
export interface OwnGarden {
  /** the photo, the same without its sky, the sky alone; `grey`: without the sky on an overcast day */
  photo: string;
  sun: string;
  grey?: string;
  sky: string;
  maps: string;
  night?: { photo: string; fg: string; sky: string };
}
export interface OwnHouse {
  horizon: number;
  focal: number;
  /** where the paving that shines in the rain meets the walls: rows of the photo, evenly from its left to its right */
  wet?: number[];
  gardens: Record<string, OwnGarden>;
}
/** The layers of one garden by day or at night, as addresses. No `photo`: drawn from the layers alone. */
export interface HouseFiles {
  night: boolean;
  photo?: string;
  sun: string;
  grey?: string;
  sky: string;
  maps: string;
}
export interface House {
  id: string;
  label: string;
  /** the photo's camera, in its own pixels */
  horizon: number;
  focal: number;
  gardens: string[];
  files(garden: string, dark: boolean): HouseFiles;
  /** the paving's line (OwnHouse.wet) */
  wet?: number[];
  day: string;
  night: string;
  /** a phone's own photo (tall) */
  phoneDay?: string;
  phoneNight?: string;
  /** where its pictures come from is not picked yet: only its photo is shown */
  still?: boolean;
}
/** A sample house's layers, from where `source` says; `photo`: the garden its photo shows, where a clear day is the photo as it is. */
const sample = (id: PictureSet, photo?: string, source?: PictureSource) => (garden: string, dark: boolean): HouseFiles => {
  const f = (name: string) => (BESIDE ? `glass:house/${id}-${name}.webp` : source && source !== "online" ? savedUrl(source, name) : onlineAddress(id, name));
  return {
    night: dark,
    photo: garden === photo ? `glass:house-${dark ? "night" : "day"}` : undefined,
    sun: f(`${garden}-${dark ? "night" : "sun"}`),
    grey: dark ? undefined : f(`${garden}-grey`),
    sky: f(dark ? "sky-night" : `${garden}-sky`),
    maps: f(`${garden}-maps`),
  };
};
export const HOUSES: House[] = [
  { id: "modern", label: "Modern house", horizon: 1065, focal: 2400, gardens: ["summer", "autumn", "bare", "snow"], files: sample("modern", "summer"), day: "glass:house-day", night: "glass:house-night", phoneDay: "glass:house-phone-day", phoneNight: "glass:house-phone-night" },
  { id: "classic", label: "Classic house", horizon: 1040, focal: 2000, gardens: ["summer", "autumn", "bare", "snow"], files: sample("classic"), day: "glass:house-classic-day", night: "glass:house-classic-night" },
];
export const GARDENS: [string, string][] = [
  ["summer", "Summer"],
  ["autumn", "Autumn"],
  ["bare", "Winter without snow"],
  ["snow", "Snow lying"],
];

/** the ready houses met so far with a source of their pictures: the same one stays the same object */
const samples = new Map<string, House>();
/** The house of a dashboard's config; undefined = none (or one this version does not know). */
export function houseOf(cfg: HouseConfig | undefined): House | undefined {
  if (cfg?.scene === "own") return ownHouse(cfg.own);
  const h = cfg?.scene ? HOUSES.find((x) => x.id === cfg.scene) : undefined;
  if (!h || BESIDE) return h;
  const source = sourceOf(cfg!.pictures, h.id as PictureSet);
  const key = `${h.id} ${JSON.stringify(source)}`;
  let out = samples.get(key);
  if (!out && samples.size > 8) samples.clear();
  if (!out) samples.set(key, (out = { ...h, files: sample(h.id as PictureSet, h.id === "modern" ? "summer" : undefined, source), still: !source }));
  return out;
}

/** the own houses met so far, by what they are made of: the same one stays the same object */
const owns = new Map<string, House>();
export function ownHouse(own: OwnHouse | undefined): House | undefined {
  const gardens = GARDENS.map(([g]) => g).filter((g) => own?.gardens?.[g]);
  if (!own || !gardens.length) return undefined;
  const key = JSON.stringify(own);
  let h = owns.get(key);
  if (!h) {
    const first = own.gardens[gardens[0]];
    h = {
      id: "own",
      label: "Your house",
      horizon: Number(own.horizon) || 1068,
      focal: Number(own.focal) || 2000,
      wet: own.wet?.length ? own.wet : [1290],
      gardens,
      files: (garden, dark) => {
        const g = own.gardens[garden] ?? first;
        // no picture of the night: the day's stays
        return dark && g.night ? { night: true, photo: g.night.photo, sun: g.night.fg, sky: g.night.sky, maps: g.maps } : { night: false, photo: g.photo, sun: g.sun, grey: g.grey, sky: g.sky, maps: g.maps };
      },
      day: first.photo,
      night: first.night?.photo ?? first.photo,
    };
    if (owns.size > 8) owns.clear();
    owns.set(key, h);
  }
  return h;
}
/** Its photo as a wallpaper: until the weather is drawn, on a phone, and where WebGL is missing. */
export const housePhoto = (h: House, dark: boolean, phone: boolean) => (phone ? (dark ? h.phoneNight : h.phoneDay) : undefined) ?? (dark ? h.night : h.day);

/** How each weather looks: the clouds' cover, density, darkness, overcast, live sky, fog, rain, snow, wet ground, wind, lightning. */
export type Weather = Record<"cover" | "dens" | "dark" | "over" | "live" | "fog" | "rain" | "snow" | "wet" | "wind" | "bolts", number>;
const KEYS = ["cover", "dens", "dark", "over", "live", "fog", "rain", "snow", "wet", "wind", "bolts"] as const;
const look = (...v: number[]) => Object.fromEntries(KEYS.map((k, i) => [k, v[i]])) as Weather;
export const WEATHERS: Record<string, { label: string; look: Weather }> = {
  //                            cover dens dark over live fog  rain snow wet  wind bolts
  clear: { label: "Clear sky", look: look(0, 1, 0, 0, 0, 0, 0, 0, 0, 0.5, 0) },
  partly: { label: "Partly cloudy", look: look(0.5, 1, 0, 0, 1, 0, 0, 0, 0, 0.8, 0) },
  cloudy: { label: "Overcast", look: look(0.74, 0.9, 0.12, 1, 1, 0.02, 0, 0, 0, 1, 0) },
  rain: { label: "Rainy", look: look(0.8, 1, 0.5, 1, 1, 0.22, 0.42, 0, 1, 1.2, 0) },
  pouring: { label: "Pouring rain", look: look(0.86, 1, 0.8, 1, 1, 0.5, 1, 0, 1, 3, 0) },
  storm: { label: "Thunderstorm", look: look(0.82, 1.2, 1, 1, 1, 0.26, 0.75, 0, 1, 3.4, 1) },
  snow: { label: "Snowing", look: look(0.8, 0.8, 0.1, 1, 1, 0.42, 0, 1, 0, 0.9, 0) },
  sleet: { label: "Sleet", look: look(0.82, 0.9, 0.3, 1, 1, 0.4, 0.3, 0.5, 0.8, 1.2, 0) },
  fog: { label: "Foggy", look: look(0.7, 0.7, 0.05, 1, 1, 2.1, 0, 0, 0.25, 0.4, 0) },
};
const HA_WEATHER: Record<string, string> = {
  sunny: "clear", "clear-night": "clear", windy: "clear", partlycloudy: "partly", "windy-variant": "cloudy", cloudy: "cloudy", exceptional: "cloudy",
  rainy: "rain", pouring: "pouring", hail: "pouring", lightning: "storm", "lightning-rainy": "storm", snowy: "snow", "snowy-rainy": "sleet", fog: "fog",
};

/** The weather to show; undefined while the entity says nothing usable (the last one stays). */
export function weatherNow(cfg: HouseConfig, hass?: HomeAssistant): string | undefined {
  const id = cfg.weather || Object.keys(hass?.states ?? {}).find((e) => e.startsWith("weather."));
  return HA_WEATHER[(id && hass?.states[id]?.state) || ""];
}
/** The garden to show: the one picked, else white while it snows or snow lies, else by the month (half a year off in the south). */
export function gardenNow(h: House, cfg: HouseConfig, weather: string, hass?: HomeAssistant, date = new Date()): string {
  const has = (g: string) => (h.gardens.includes(g) ? g : h.gardens[0]);
  if (cfg.garden && cfg.garden !== "auto") return has(cfg.garden);
  if (weather === "snow" || (cfg.snow && hass?.states[cfg.snow]?.state === "on")) return has("snow");
  const south = Number((hass as { config?: { latitude?: number } } | undefined)?.config?.latitude) < 0;
  const month = (date.getMonth() + (south ? 6 : 0)) % 12;
  return has(month < 3 || month === 11 ? "bare" : month === 9 || month === 10 ? "autumn" : "summer");
}

export interface HouseView {
  house: House;
  weather: string;
  garden: string;
  dark: boolean;
  /** nothing moves: the sky and what falls stand still, as in a photo */
  calm: boolean;
}

/** The last still of a drawn house on this device: the page starts with it instead of the sunny photo, until the weather is drawn. */
export interface KeptStill {
  /** the view it was shown on, the photo (as in the config) it stands for, the weather in it */
  path: string;
  photo: string;
  weather: string;
  blob: Blob;
  /** its address while it is on the page and no HouseWeather has taken it over */
  url?: string;
}
const KEPT_KEY = "glass-house-still";
let kept: KeptStill | undefined | null;
/** The still kept for this view and photo; read from the device once. */
export function keptStill(photo: string | undefined): KeptStill | undefined {
  if (kept === undefined) {
    kept = null;
    try {
      const v = JSON.parse(localStorage.getItem(KEPT_KEY) ?? "null") as (Record<"path" | "photo" | "weather" | "jpeg", string>) | null;
      if (v && WEATHERS[v.weather]) kept = { path: v.path, photo: v.photo, weather: v.weather, blob: new Blob([Uint8Array.from(atob(v.jpeg), (c) => c.charCodeAt(0))], { type: "image/jpeg" }) };
    } catch {
      /* private mode, or not ours: the photo as before */
    }
  }
  return kept && kept.photo === photo && kept.path === location.pathname ? kept : undefined;
}
/** Its address, one for as long as it waits to be taken over. */
export const keptUrl = (k: KeptStill) => (k.url ??= URL.createObjectURL(k.blob));
/** `blob` undefined: the photo itself is what the weather looks like. */
function keep(path: string, photo: string, weather: string, blob: Blob | undefined) {
  kept = blob ? { path, photo, weather, blob } : null;
  const forget = () => {
    try {
      localStorage.removeItem(KEPT_KEY);
    } catch {
      /* private mode */
    }
  };
  if (!blob) return forget();
  const r = new FileReader();
  r.onload = () => {
    if (kept?.blob !== blob) return;
    try {
      localStorage.setItem(KEPT_KEY, JSON.stringify({ path, photo, weather, jpeg: String(r.result).split(",")[1] }));
    } catch {
      // no room: an older one would show another weather
      forget();
    }
  };
  r.readAsDataURL(blob);
}

/** previews with a house on: the dashboard behind the editor rests meanwhile */
let previews = 0;
/** houses that could not be drawn (no WebGL, a picture gone): their photos stay until the page is loaded again */
const broken = new WeakSet<House>();

/**
 * Keeps one house drawn in `host`: loads the drawing, starts it, hands it what changes. The cards' glass
 * refracts a still of the scene, which `onStill` puts where the wallpaper is (undefined = the photo again).
 */
export class HouseWeather {
  private _scene?: HouseScene;
  private _host?: Element;
  private _view?: HouseView;
  private _url?: string;
  private _turn = 0;
  private _again?: number;
  private _wait = 60000;

  constructor(
    private _preview: boolean,
    private _onStill: (url: string | undefined, old: string | undefined, on: HTMLElement) => void,
  ) {}

  /** The page already shows this kept still: it goes as a still of its own would. */
  adopt(k: KeptStill) {
    if (this._url || !k.url) return;
    this._url = k.url;
    k.url = undefined;
  }

  /** the still shown now, as an address */
  get still() {
    return this._url;
  }

  /** `host` undefined: no house (any more). */
  set(host: Element | undefined, view: HouseView | undefined) {
    if (!host || !view || broken.has(view.house)) return this.stop();
    if (this._host !== host || this._view?.house !== view.house) {
      this.stop();
      this._host = host;
      this._view = view;
      if (this._preview) previews++;
      void this._start(++this._turn);
      return;
    }
    this._view = view;
    this._scene?.set(view);
  }

  private async _start(turn: number) {
    try {
      const { HouseScene } = await import("./house-scene");
      if (turn !== this._turn || !this._host || !this._view) return;
      const scene = new HouseScene(this._host, this._view, {
        url: (address) => pictureUrl(wallpaperUrl(address) ?? ""),
        missing: (why) => new PictureMissing(why),
        look: (w) => WEATHERS[w].look,
        still: (url, blob, of) => {
          if (turn !== this._turn) return;
          this._put(url);
          if (!this._preview && of) keep(location.pathname, housePhoto(of.house, of.dark, false), of.weather, blob);
        },
        failed: (e) => this._fail(e, turn),
        resting: () => !this._preview && previews > 0,
        keepLevel: !this._preview,
      });
      this._scene = scene;
      await scene.start();
      this._wait = 60000;
    } catch (e) {
      this._fail(e, turn);
    }
  }

  private _fail(e: unknown, turn: number) {
    if (turn !== this._turn) return;
    // a picture did not come (no internet, Home Assistant starting): the photo for now, tried again later
    if (e instanceof PictureMissing) {
      console.info("glass-cards: the house's weather waits for its pictures", e.message);
      const next = ++this._turn;
      this._scene?.stop();
      this._scene = undefined;
      this._put(undefined);
      this._again = window.setTimeout(() => void this._start(next), this._wait);
      this._wait = Math.min(this._wait * 2, 900000);
      return;
    }
    console.warn("glass-cards: the house's weather cannot be drawn here, its photo stays", e);
    if (this._view) {
      broken.add(this._view.house);
      // the photo stays from now on: the next load starts with it too
      if (!this._preview) keep("", "", "", undefined);
    }
    this.stop();
  }

  private _put(url: string | undefined) {
    const old = this._url;
    if (!old && !url) return;
    this._url = url;
    this._onStill(url, old, this._host as HTMLElement);
    scheduleAll();
    // once more when the new picture is laid out
    setTimeout(scheduleAll, 60);
    if (old)
      setTimeout(() => {
        URL.revokeObjectURL(old);
        forgetPicture(old);
      }, 5000);
  }

  stop() {
    if (!this._host) return;
    this._turn++;
    clearTimeout(this._again);
    if (this._preview) previews--;
    this._scene?.stop();
    this._scene = undefined;
    // the photo again, on the same element – it may already have left the page
    this._put(undefined);
    this._host = this._view = undefined;
  }
}
