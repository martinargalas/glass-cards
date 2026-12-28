import { LitElement, css, html, nothing } from "lit";
import { backgroundCss, centreOf, stopsCss, stopsOf, type BackgroundStop, type CardBackground } from "../core/card-background";
import { themeColor } from "../core/colors";
import { THEME_COLORS } from "../core/settings";
import { t } from "./i18n";

/**
 * A card's own background (`card_background`, core/card-background) in its editor: a colour, a linear
 * or a radial gradient. HA's form shows it for `selector: { glass_background: {} }`.
 *
 * The gradient is one bar: a click adds a colour there, a handle drags, the picked one shows its
 * colour, opacity and place under it. A radial's middle is picked on a small map of the card.
 */
type Kind = "none" | "color" | "linear" | "radial";
const KINDS: [Kind, string][] = [
  ["none", "No background"],
  ["color", "Colour"],
  ["linear", "Linear gradient"],
  ["radial", "Radial gradient"],
];
const SPOTS: [string, string][] = [
  ["top-left", "Top left"],
  ["top", "Top"],
  ["top-right", "Top right"],
  ["middle-left", "Middle left"],
  ["middle", "Center"],
  ["middle-right", "Middle right"],
  ["bottom-left", "Bottom left"],
  ["bottom", "Bottom"],
  ["bottom-right", "Bottom right"],
];

class GlassBackgroundSelector extends LitElement {
  static override properties = {
    hass: { attribute: false },
    value: { attribute: false },
    label: {},
    helper: {},
    disabled: { type: Boolean },
    _at: { state: true },
  };
  declare hass?: unknown;
  declare value?: CardBackground;
  declare label?: string;
  declare helper?: string;
  declare disabled?: boolean;
  /** the picked colour of the gradient */
  declare _at: number;
  private _drag?: { i: number; id: number };

  constructor() {
    super();
    this._at = 0;
  }

  private get _kind(): Kind {
    const k = this.value?.type;
    return KINDS.some(([x]) => x === k) ? (k as Kind) : "none";
  }

  /** The stops as edited: every one with a place, in the config's order (a drag past another keeps its handle). */
  private get _stops(): BackgroundStop[] {
    const l = this.value?.stops ?? [];
    return l.map((s, i) => ({ ...s, at: s.at ?? (l.length > 1 ? Math.round((i / (l.length - 1)) * 100) : 0) }));
  }

  private _set(value: CardBackground) {
    const v = Object.fromEntries(Object.entries(value).filter(([, x]) => x !== undefined && x !== "")) as CardBackground;
    this.value = v;
    this.dispatchEvent(new CustomEvent("value-changed", { detail: { value: v }, bubbles: true, composed: true }));
  }

  private _pickKind(type: Kind) {
    const v = this.value ?? {};
    // from a colour to a gradient of it, and back
    const c = v.color ?? v.stops?.[0]?.color ?? "accent";
    if (type === "color") return this._set({ ...v, type, color: c });
    if (type === "none") return this._set({ ...v, type });
    const stops = v.stops?.length
      ? v.stops
      : [
          { color: c, at: 0 },
          { color: c, at: 100, opacity: type === "radial" ? 0 : 35 },
        ];
    this._set({ ...v, type, stops });
  }

  private _setStop(i: number, patch: Partial<BackgroundStop>) {
    const stops = this._stops.map((s, k) => (k === i ? { ...s, ...patch } : s));
    if (stops[i].opacity === 100) delete stops[i].opacity;
    this._set({ ...this.value, stops });
  }

  private _removeStop(i: number) {
    if (this._stops.length <= 2) return;
    this._set({ ...this.value, stops: this._stops.filter((_, k) => k !== i) });
    this._at = Math.max(0, i - 1);
  }

  private _place(e: PointerEvent): number {
    const b = this.renderRoot.querySelector(".bar")!.getBoundingClientRect();
    return Math.round(Math.min(100, Math.max(0, ((e.clientX - b.left) / b.width) * 100)));
  }

  /** On the bar: a new colour there, taken from its nearest neighbour – and it drags on at once. */
  private _add(e: PointerEvent) {
    if (this.disabled || e.button) return;
    e.preventDefault();
    const at = this._place(e);
    const near = this._stops.reduce((a, b) => (Math.abs(b.at! - at) < Math.abs(a.at! - at) ? b : a), this._stops[0]);
    const stops = [...this._stops, { ...near, at }];
    this._set({ ...this.value, stops });
    this._at = stops.length - 1;
    this._grab(e, this._at);
  }

  private _grab(e: PointerEvent, i: number) {
    if (this.disabled || e.button) return;
    e.stopPropagation();
    this._at = i;
    this._drag = { i, id: e.pointerId };
    (this.renderRoot.querySelector(".bar") as HTMLElement).setPointerCapture(e.pointerId);
  }

  private _move(e: PointerEvent) {
    if (this._drag?.id !== e.pointerId) return;
    const at = this._place(e);
    if (at !== this._stops[this._drag.i]?.at) this._setStop(this._drag.i, { at });
  }

  private _drop(e: PointerEvent) {
    if (this._drag?.id !== e.pointerId) return;
    this._drag = undefined;
    // let go: the colours in the config in the order they stand
    const now = this._stops;
    const stops = [...now].sort((a, b) => a.at! - b.at!);
    if (stops.every((s, i) => s === now[i])) return;
    this._at = stops.indexOf(now[this._at]);
    this._set({ ...this.value, stops });
  }

  private _key(e: KeyboardEvent, i: number) {
    const step = e.shiftKey ? 10 : 1;
    const by = e.key === "ArrowLeft" || e.key === "ArrowDown" ? -step : e.key === "ArrowRight" || e.key === "ArrowUp" ? step : 0;
    if (by) this._setStop(i, { at: Math.min(100, Math.max(0, this._stops[i].at! + by)) });
    else if (e.key === "Delete" || e.key === "Backspace") this._removeStop(i);
    else return;
    e.preventDefault();
    e.stopPropagation();
  }

  private _slider(label: string, value: number, min: number, max: number, unit: string, set: (v: number) => void, step = 1) {
    const put = (e: Event) => {
      e.stopPropagation();
      const v = Number((e.target as HTMLInputElement).value);
      if (Number.isFinite(v)) set(Math.min(max, Math.max(min, v)));
    };
    return html`<label class="row">
      <span>${t(label)}</span>
      <input type="range" min=${min} max=${max} step=${step} .value=${String(value)} ?disabled=${this.disabled} @input=${put} />
      <span class="num"><input type="number" min=${min} max=${max} .value=${String(value)} ?disabled=${this.disabled} @change=${put} />${unit}</span>
    </label>`;
  }

  private _color(label: string, value: string | undefined, set: (v: string | undefined) => void) {
    return html`<ha-selector-glass_color
      .label=${t(label)}
      .value=${value}
      .selector=${{ glass_color: {} }}
      .disabled=${!!this.disabled}
      @value-changed=${(e: CustomEvent) => {
        e.stopPropagation();
        set(e.detail.value);
      }}
    ></ha-selector-glass_color>`;
  }

  /** The colours of the gradient on their bar, and the picked one's settings. */
  private _bar(v: CardBackground, radial: boolean) {
    const stops = this._stops;
    const i = Math.min(this._at, stops.length - 1);
    const s = stops[i];
    return html`<div class="cap"><span>${t(radial ? "From the middle to the edge" : "Colours")}</span><small>${t("Click the bar to add a colour")}</small></div>
      <div class="bar" @pointerdown=${this._add} @pointermove=${this._move} @pointerup=${this._drop} @pointercancel=${this._drop}>
        <div class="track checks"><i style="background:linear-gradient(90deg, ${stopsCss(v)})"></i></div>
        ${stops.map(
          (x, k) => html`<button
            class="stop ${k === i ? "on" : ""}"
            role="slider"
            aria-label=${`${t("Colour")} ${k + 1}`}
            aria-valuemin="0"
            aria-valuemax="100"
            aria-valuenow=${x.at!}
            style="left:${x.at}%"
            @pointerdown=${(e: PointerEvent) => this._grab(e, k)}
            @focus=${() => (this._at = k)}
            @keydown=${(e: KeyboardEvent) => this._key(e, k)}
          >
            <i style="background:${backgroundCss({ type: "color", color: x.color })}"></i>
          </button>`,
        )}
      </div>
      ${s
        ? html`<div class="one">
            <div class="pickrow">
              ${this._color("Colour", s.color, (c) => this._setStop(i, { color: c ?? "accent" }))}
              <button class="del" title=${t("Remove colour")} aria-label=${t("Remove colour")} ?disabled=${stops.length <= 2 || this.disabled} @click=${() => this._removeStop(i)}>
                <ha-icon .icon=${"mdi:trash-can-outline"}></ha-icon>
              </button>
            </div>
            ${this._slider("Place on the bar", s.at!, 0, 100, "%", (at) => this._setStop(i, { at }))}
            ${this._slider("Opacity", s.opacity ?? 100, 0, 100, "%", (opacity) => this._setStop(i, { opacity }))}
          </div>`
        : nothing}`;
  }

  /** Where the radial gradient has its middle: nine places on a small card showing it, then the offset. */
  private _map(v: CardBackground) {
    const pos = v.position ?? "middle";
    const [x, y] = centreOf(v);
    return html`<div class="cap"><span>${t("Middle of the gradient")}</span></div>
      <div class="map checks">
        <i class="fill" style="background:${backgroundCss(v)}"></i>
        <i class="mid" style="left:${Math.min(100, Math.max(0, x))}%;top:${Math.min(100, Math.max(0, y))}%"></i>
        ${SPOTS.map(
          ([k, name]) => html`<button
            class=${k === pos ? "on" : ""}
            title=${t(name)}
            aria-label=${t(name)}
            aria-pressed=${k === pos ? "true" : "false"}
            ?disabled=${this.disabled}
            @click=${() => this._set({ ...v, position: k === "middle" ? undefined : k, x: undefined, y: undefined })}
          ></button>`,
        )}
      </div>
      ${this._slider("Offset X", v.x ?? 0, -100, 100, "%", (n) => this._set({ ...v, x: n || undefined }))}
      ${this._slider("Offset Y", v.y ?? 0, -100, 100, "%", (n) => this._set({ ...v, y: n || undefined }))}
      ${this._slider("Size", v.size ?? 100, 10, 200, "%", (n) => this._set({ ...v, size: n === 100 ? undefined : n }), 5)}`;
  }

  protected override render() {
    const v = this.value ?? {};
    const kind = this._kind;
    const sample = (k: Kind) => {
      const base = stopsOf(v).length ? v.stops : [{ color: v.color ?? "accent", at: 0 }, { color: v.color ?? "accent", at: 100, opacity: 10 }];
      if (k === "none") return "none";
      if (k === "color") return backgroundCss({ type: "color", color: v.color ?? stopsOf(v)[0]?.color ?? "accent" });
      return backgroundCss({ ...v, type: k, stops: base });
    };
    // the editor stands outside the dashboard: its accent for the samples
    return html`<div class="field ${this.disabled ? "off" : ""}" style=${THEME_COLORS.map((n) => `--glass-${n}:${themeColor(n)}`).join(";")}>
      <div class="lbl">${this.label ?? ""}</div>
      <div class="kinds" role="radiogroup" aria-label=${this.label ?? ""}>
        ${KINDS.map(
          ([k, name]) => html`<button role="radio" aria-checked=${k === kind ? "true" : "false"} class=${k === kind ? "on" : ""} ?disabled=${this.disabled} @click=${() => k !== kind && this._pickKind(k)}>
            <span class="sample ${k === "none" ? "empty" : "checks"}"><i style="background:${sample(k)}"></i></span>${t(name)}
          </button>`,
        )}
      </div>
      ${kind === "color"
        ? html`${this._color("Colour", v.color, (c) => this._set({ ...v, color: c ?? "accent" }))}
          ${this._slider("Opacity", v.opacity ?? 100, 0, 100, "%", (n) => this._set({ ...v, opacity: n === 100 ? undefined : n }))}`
        : nothing}
      ${kind === "linear"
        ? html`${this._bar(v, false)}
            <div class="angle">
              <span class="dir checks"><i style="background:${backgroundCss(v)}"></i></span>
              ${this._slider("Direction", v.angle ?? 180, 0, 360, "°", (n) => this._set({ ...v, angle: n === 180 ? undefined : n }), 5)}
            </div>`
        : nothing}
      ${kind === "radial" ? html`${this._map(v)} ${this._bar(v, true)}` : nothing}
      ${this.helper ? html`<div class="helper">${this.helper}</div>` : nothing}
    </div>`;
  }

  static override styles = css`
    :host {
      display: block;
      margin: 8px 0;
    }
    .field {
      display: flex;
      flex-direction: column;
      gap: 10px;
      color: var(--primary-text-color);
      font-size: 14px;
    }
    .off {
      opacity: 0.5;
    }
    button {
      font: inherit;
      color: inherit;
      cursor: pointer;
    }
    button:focus-visible {
      outline: 2px solid var(--primary-color);
      outline-offset: 2px;
    }
    /* what is see-through shows on squares */
    .checks {
      --sq: rgba(127, 127, 127, 0.28);
      background: conic-gradient(var(--sq) 25%, transparent 0 50%, var(--sq) 0 75%, transparent 0) 0 0 / 12px 12px;
    }
    .kinds {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 8px;
    }
    .kinds button {
      display: flex;
      flex-direction: column;
      gap: 6px;
      align-items: stretch;
      padding: 6px 6px 8px;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      border-radius: 12px;
      background: none;
      font-size: 13px;
      text-align: center;
    }
    .kinds button.on {
      border-color: var(--primary-color);
      box-shadow: inset 0 0 0 1px var(--primary-color);
    }
    .sample {
      position: relative;
      height: 34px;
      border-radius: 8px;
      overflow: hidden;
    }
    .sample.empty {
      box-shadow: inset 0 0 0 1px var(--divider-color, rgba(0, 0, 0, 0.2));
    }
    .sample i,
    .dir i,
    .fill {
      position: absolute;
      inset: 0;
    }
    .cap {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 8px;
      margin-top: 4px;
    }
    .cap small,
    .helper {
      font-size: 12px;
      color: var(--secondary-text-color);
    }
    .bar {
      position: relative;
      height: 40px;
      margin: 0 12px;
      cursor: copy;
      touch-action: none;
    }
    .track {
      position: absolute;
      inset: 6px -12px;
      border-radius: 10px;
      overflow: hidden;
      box-shadow: inset 0 0 0 1px var(--divider-color, rgba(0, 0, 0, 0.15));
    }
    .track i {
      position: absolute;
      inset: 0 12px;
    }
    .stop {
      position: absolute;
      top: 50%;
      translate: -50% -50%;
      width: 22px;
      height: 40px;
      padding: 0;
      border: 0;
      border-radius: 11px;
      background: #fff;
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.35);
      cursor: grab;
      touch-action: none;
    }
    .stop:active {
      cursor: grabbing;
    }
    .stop i {
      position: absolute;
      inset: 3px;
      border-radius: 8px;
      box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.12);
    }
    .stop.on {
      z-index: 1;
      box-shadow:
        0 0 0 2px var(--primary-color),
        0 1px 4px rgba(0, 0, 0, 0.35);
    }
    .one {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .pickrow {
      display: flex;
      align-items: flex-start;
      gap: 8px;
    }
    ha-selector-glass_color {
      flex: 1;
      min-width: 0;
    }
    .del {
      width: 44px;
      height: 56px;
      border: 0;
      border-radius: 10px;
      background: none;
      color: var(--secondary-text-color);
    }
    .del:hover:not(:disabled) {
      color: var(--error-color, #db4437);
    }
    .del:disabled {
      opacity: 0.35;
      cursor: default;
    }
    .row {
      display: grid;
      grid-template-columns: minmax(90px, 0.45fr) minmax(0, 1fr) 74px;
      align-items: center;
      gap: 10px;
      min-height: 32px;
    }
    .row input[type="range"] {
      width: 100%;
      margin: 0;
      accent-color: var(--primary-color);
    }
    .num {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 4px;
      color: var(--secondary-text-color);
    }
    .num input {
      width: 48px;
      box-sizing: border-box;
      padding: 5px 4px;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.15));
      border-radius: 6px;
      background: none;
      color: var(--primary-text-color);
      font: inherit;
      text-align: right;
      appearance: textfield;
    }
    .num input::-webkit-inner-spin-button {
      display: none;
    }
    .angle {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      align-items: center;
      gap: 12px;
    }
    .dir {
      position: relative;
      width: 64px;
      height: 40px;
      border-radius: 10px;
      overflow: hidden;
    }
    .map {
      position: relative;
      display: grid;
      gap: 5px;
      padding: 5px;
      box-sizing: border-box;
      grid-template: repeat(3, 1fr) / repeat(3, 1fr);
      width: 100%;
      max-width: 260px;
      aspect-ratio: 8 / 5;
      align-self: center;
      border-radius: 14px;
      overflow: hidden;
      box-shadow: inset 0 0 0 1px var(--divider-color, rgba(0, 0, 0, 0.15));
    }
    .map button {
      position: relative;
      border: 1px dashed rgba(255, 255, 255, 0.75);
      outline: 1px dashed rgba(0, 0, 0, 0.18);
      outline-offset: -1px;
      border-radius: 6px;
      background: none;
      padding: 0;
    }
    .map button:hover {
      background: rgba(255, 255, 255, 0.18);
    }
    .map button.on {
      border: 2px solid #fff;
      outline: 2px solid var(--primary-color);
      outline-offset: 0;
    }
    /* the middle itself, where the offset moves it */
    .mid {
      position: absolute;
      z-index: 1;
      width: 14px;
      height: 14px;
      translate: -50% -50%;
      border-radius: 50%;
      border: 2px solid #fff;
      box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.45);
      box-sizing: border-box;
      pointer-events: none;
    }
  `;
}

if (!customElements.get("ha-selector-glass_background")) customElements.define("ha-selector-glass_background", GlassBackgroundSelector);
