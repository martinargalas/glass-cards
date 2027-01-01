import { LitElement, css, html, nothing } from "lit";
import type { HomeAssistant } from "../core/types";
import { editionOf, onlineBlob, type PictureSet, type PictureSource, type SavedPictures } from "../core/weather-pictures";
import { editorLang, t } from "./i18n";

/**
 * Where a ready house's weather pictures come from (core/weather-pictures): a window that says what
 * is in them and how large they are, and asks – saved in Home Assistant, or from GitHub.
 * Nothing is downloaded before the answer.
 */
declare const __WEATHER_SETS__: Record<PictureSet, { names: string[]; bytes: number }>;

const mb = (bytes: number) => `${(bytes / 1e6).toLocaleString(editorLang(), { minimumFractionDigits: 1, maximumFractionDigits: 1 })} MB`;
const count = (sets: PictureSet[]) => sets.reduce((n, s) => n + __WEATHER_SETS__[s].names.length, 0);
const bytes = (sets: PictureSet[]) => sets.reduce((n, s) => n + __WEATHER_SETS__[s].bytes, 0);
/** They were saved, but an update of the cards brought newer ones. */
export const picturesOld = (set: PictureSet, source: PictureSource | undefined) => typeof source === "object" && source.v !== editionOf(set);

type Hass = { fetchWithAuth?: (path: string, init: RequestInit) => Promise<Response>; callWS<T>(m: object): Promise<T> };

async function jpeg(blob: Blob, quality: number): Promise<Blob> {
  const img = await createImageBitmap(blob);
  const c = document.createElement("canvas");
  c.width = img.width;
  c.height = img.height;
  c.getContext("2d")!.drawImage(img, 0, 0);
  img.close();
  return new Promise((done, fail) => c.toBlob((b) => (b ? done(b) : fail(new Error(t("Something went wrong.")))), "image/jpeg", quality));
}

/** Saves the sets to Home Assistant's image store; what is there from before (by its name) is used again. */
async function save(hass: Hass, sets: PictureSet[], step: (done: number) => void, stopped: () => boolean): Promise<Partial<Record<PictureSet, SavedPictures>>> {
  const there = new Map((await hass.callWS<{ id: string; name: string }[]>({ type: "image/list" })).map((x) => [x.name, x.id]));
  const out: Partial<Record<PictureSet, SavedPictures>> = {};
  const jobs = sets.flatMap((set) => {
    out[set] = { v: editionOf(set) };
    return __WEATHER_SETS__[set].names.map((file) => ({ set, file, stem: file.replace(/\.\w+$/, "") }));
  });
  let done = 0;
  const work = async () => {
    for (let j = jobs.shift(); j && !stopped(); j = jobs.shift()) {
      const name = `glass-weather-${j.set}-${j.stem}-${editionOf(j.set)}.jpg`;
      let id = there.get(name);
      if (!id) {
        const blob = await onlineBlob(j.set, j.set === "cameras" ? j.file : j.stem).catch((e) => {
          console.warn("glass-cards:", e);
          throw new Error(t("A picture could not be downloaded. Check the internet connection and try again."));
        });
        // the distances and the wet paving are measures, not a photo: finer
        const pic = blob.type === "image/jpeg" ? blob : await jpeg(blob, j.stem.endsWith("maps") ? 0.92 : 0.86);
        const form = new FormData();
        form.append("file", new File([pic], name, { type: "image/jpeg" }));
        const r = await hass.fetchWithAuth!("/api/image/upload", { method: "POST", body: form });
        if (!r.ok) throw new Error(`${t("Home Assistant did not take a picture.")} (${r.status})`);
        id = ((await r.json()) as { id: string }).id;
      }
      out[j.set]![j.stem] = id;
      step(++done);
    }
  };
  // one that fails ends the others too
  const fail = (e: unknown) => {
    jobs.length = 0;
    throw e;
  };
  await Promise.all([work().catch(fail), work().catch(fail), work().catch(fail)]);
  return out;
}

export interface PicturesAnswer {
  source: Partial<Record<PictureSet, PictureSource>>;
}

export class GlassHousePictures extends LitElement {
  static override properties = { _done: { state: true }, _error: { state: true }, _sure: { state: true }, _stored: { state: true } };
  hass?: HomeAssistant;
  /** the house's name, its picture, the sets asked about and where they come from now */
  name = "";
  image = "";
  sets: PictureSet[] = [];
  now?: PictureSource;
  ready?: (a: PicturesAnswer) => void;
  declare _done: number | undefined;
  declare _error: string;
  declare _sure: boolean;
  /** some are saved in Home Assistant, whether this dashboard shows them or not */
  declare _stored: boolean;
  private _stop = false;

  constructor() {
    super();
    this._error = "";
    this._sure = false;
    this._stored = false;
  }

  override firstUpdated() {
    this.renderRoot.querySelector("dialog")!.showModal();
    void this._mine().then(
      (l) => (this._stored = l.length > 0),
      () => undefined,
    );
  }

  private _close() {
    this._stop = true;
    this.remove();
  }
  private _answer(source: PicturesAnswer["source"]) {
    this.ready?.({ source });
    this._close();
  }
  private _online() {
    this._answer(Object.fromEntries(this.sets.map((s) => [s, "online"])));
  }
  private get _hass() {
    return this.hass as unknown as Hass | undefined;
  }

  private async _save() {
    if (!this._hass?.fetchWithAuth) {
      this._error = t("The pictures can be saved only in Home Assistant.");
      return;
    }
    this._error = "";
    this._done = 0;
    try {
      const out = await save(this._hass, this.sets, (n) => (this._done = n), () => this._stop);
      if (!this._stop) this._answer(out);
    } catch (e) {
      this._error = e instanceof Error && e.message ? e.message : t("Something went wrong.");
      this._done = undefined;
    }
  }

  /** This house's pictures in Home Assistant's image store, every edition. */
  private async _mine() {
    const all = (await this._hass?.callWS<{ id: string; name: string }[]>({ type: "image/list" })) ?? [];
    return all.filter((x) => this.sets.some((s) => x.name?.startsWith(`glass-weather-${s}-`)));
  }

  /** Deletes the saved ones, every edition; the house goes on from GitHub. */
  private async _delete() {
    if (!this._sure) {
      this._sure = true;
      return;
    }
    this._error = "";
    this._done = 0;
    try {
      for (const x of await this._mine()) await this._hass!.callWS({ type: "image/delete", image_id: x.id });
      this._online();
    } catch (e) {
      console.warn("glass-cards:", e);
      this._error = t("Something went wrong.");
      this._done = undefined;
    }
  }

  override render() {
    const n = count(this.sets);
    const saved = typeof this.now === "object";
    const busy = this._done !== undefined;
    const used = (on: boolean) => (on ? html`<em>${t("Used now")}</em>` : nothing);
    return html`<dialog
      aria-labelledby="h"
      @cancel=${(e: Event) => (e.preventDefault(), this._close())}
      @keydown=${(e: KeyboardEvent) => e.stopPropagation()}
    >
      <img src=${this.image} alt="" />
      <div class="in">
        <h2 id="h">${this.name}</h2>
        <p class="size">${mb(bytes(this.sets))}</p>
        <p>${t("Summer, autumn, winter and snow, each in the sun, under clouds and at night.")}</p>
        <p>${t("They are not part of the installation, so that it stays small. How should the pictures be loaded?")}</p>
        ${busy
          ? html`<div class="busy" role="status">
              <progress max=${n} .value=${this._sure ? undefined : this._done}></progress>
              <span>${this._sure ? t("Deleting") : `${t("Saving to Home Assistant")}: ${this._done} / ${n}`}</span>
            </div>`
          : html`<button class="way ${saved ? "on" : ""}" @click=${() => void this._save()}>
                <ha-icon .icon=${"mdi:home-import-outline"}></ha-icon>
                <span><b>${t(saved ? "Save them again (local)" : "Save to Home Assistant (local)")}${used(saved)}</b><small>${t("Downloaded once, then they work without the internet.")}</small></span>
              </button>
              <button class="way ${this.now === "online" ? "on" : ""}" @click=${() => this._online()}>
                <ha-icon .icon=${"mdi:cloud-outline"}></ha-icon>
                <span><b>${t("Show from GitHub (online)")}${used(this.now === "online")}</b><small>${t("Nothing is saved in Home Assistant. Each device downloads the pictures it shows to its browser's cache and needs the internet.")}</small></span>
              </button>`}
        ${this._error ? html`<p class="error" role="alert">${this._error}</p>` : nothing}
        ${this._sure && !busy ? html`<p class="error" role="alert">${t("Other dashboards that use the saved pictures will show only the photo of the house. Delete them?")}</p>` : nothing}
        <div class="row">
          ${(saved || this._stored) && !busy ? html`<button class="plain del" @click=${() => void this._delete()}>${t("Delete from Home Assistant")}</button>` : nothing}
          <button class="plain" @click=${() => this._close()}>${t("Cancel")}</button>
        </div>
      </div>
    </dialog>`;
  }

  static override styles = css`
    dialog {
      width: min(440px, calc(100vw - 32px));
      max-height: calc(100dvh - 32px);
      box-sizing: border-box;
      padding: 0;
      border: 0;
      border-radius: 20px;
      overflow: auto;
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color, #1c1c1e);
      font: 400 14px/1.45 var(--ha-font-family-body, system-ui, sans-serif);
      box-shadow: 0 24px 70px rgba(0, 0, 0, 0.35);
    }
    dialog::backdrop {
      background: rgba(0, 0, 0, 0.45);
    }
    img {
      display: block;
      width: 100%;
      aspect-ratio: 21 / 9;
      object-fit: cover;
    }
    .in {
      padding: 18px 20px 14px;
    }
    h2 {
      margin: 0;
      font-size: 20px;
      font-weight: 600;
    }
    p {
      margin: 0 0 10px;
    }
    .size {
      color: var(--secondary-text-color);
    }
    .way {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      width: 100%;
      margin-top: 10px;
      padding: 12px 14px;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.15));
      border-radius: 12px;
      background: none;
      color: inherit;
      font: inherit;
      text-align: left;
      cursor: pointer;
    }
    .way:hover {
      border-color: var(--primary-color);
    }
    .way.on {
      border-color: var(--primary-color);
      box-shadow: 0 0 0 1px var(--primary-color);
    }
    .way em {
      margin-left: 8px;
      font-style: normal;
      font-weight: 500;
      font-size: 13px;
      color: var(--primary-color);
    }
    .way span {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .way b {
      font-weight: 600;
    }
    small {
      font-size: 13px;
      color: var(--secondary-text-color);
    }
    ha-icon {
      flex: none;
      color: var(--secondary-text-color);
    }
    button:focus-visible {
      outline: 2px solid var(--primary-color);
      outline-offset: 2px;
    }
    .busy {
      display: grid;
      gap: 8px;
      padding: 16px 0 6px;
      font-variant-numeric: tabular-nums;
    }
    progress {
      width: 100%;
      accent-color: var(--primary-color);
    }
    .error {
      margin: 12px 0 0;
      color: var(--error-color, #b3261e);
    }
    .row {
      display: flex;
      justify-content: flex-end;
      gap: 6px;
      margin-top: 12px;
    }
    .plain {
      padding: 10px 12px;
      border: 0;
      border-radius: 10px;
      background: none;
      color: var(--primary-text-color);
      font: inherit;
      font-weight: 600;
      cursor: pointer;
    }
    .plain:hover {
      background: var(--secondary-background-color);
    }
    .del {
      margin-right: auto;
      color: var(--error-color, #b3261e);
    }
  `;
}
if (!customElements.get("glass-house-pictures")) customElements.define("glass-house-pictures", GlassHousePictures);

/** Asks where the pictures come from; `ready` only with an answer. */
export function askPictures(o: Pick<GlassHousePictures, "hass" | "name" | "image" | "sets" | "now" | "ready">) {
  document.body.append(Object.assign(document.createElement("glass-house-pictures") as GlassHousePictures, o));
}
