import { tr } from "../i18n";
import { LitElement, css, html, nothing } from "lit";
import type { HassEntity, HomeAssistant } from "./types";
import { assetUrl } from "./liquid-gl";
import { haptic } from "./actions";
import { sideStyles } from "./side-styles";

/**
 * A light's whole settings, for a panel (core/sheet, `side`): everything at once, no modes to
 * switch – the light on / off, its brightness, its colour temperature (with warm / neutral /
 * daylight), its colour (a hue strip and a few colours), its scenes as cards with their names,
 * and its effects. Each part only where the light can do it.
 *
 *   const p = document.createElement("glass-light-panel");
 *   p.hass = hass; p.entity = "light.living_room"; p.scenes = [...];
 */
export interface PanelScene {
  entity: string;
  name?: string;
  icon?: string;
  image?: string;
}

type Slider = "bri" | "ct" | "hue";

const SWATCHES: [number, number, number][] = [
  [255, 147, 41],
  [255, 214, 120],
  [255, 255, 255],
  [120, 190, 255],
  [70, 110, 255],
  [170, 90, 255],
  [255, 80, 160],
  [255, 60, 50],
  [80, 220, 120],
];

const TEMPS: [string, number][] = [
  ["Warm", 2700],
  ["Neutral", 4000],
  ["Daylight", 5500],
];

/** A colour temperature as an RGB colour (Tanner Helland's fit), for the bar and the light's glow. */
function kelvinRgb(k: number): [number, number, number] {
  const t = k / 100;
  const r = t <= 66 ? 255 : 329.7 * (t - 60) ** -0.1332;
  const g = t <= 66 ? 99.47 * Math.log(t) - 161.12 : 288.12 * (t - 60) ** -0.0755;
  const b = t >= 66 ? 255 : t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04;
  const c = (x: number) => Math.round(Math.max(0, Math.min(255, x)));
  return [c(r), c(g), c(b)];
}

export class GlassLightPanel extends LitElement {
  static override properties = { hass: { attribute: false }, entity: {}, scenes: { attribute: false }, _drag: { state: true } };
  declare hass?: HomeAssistant;
  declare entity: string;
  declare scenes?: (PanelScene | string)[];
  /** a bar being dragged: its value shown at once, sent while dragged (now and then) and when let go */
  declare _drag?: { kind: Slider; f: number };
  private _sentAt = 0;

  private get _st(): HassEntity | undefined {
    return this.hass?.states[this.entity];
  }

  private _modes(st: HassEntity): string[] {
    return (st.attributes.supported_color_modes as string[] | undefined) ?? [];
  }
  private _canDim(st: HassEntity) {
    const m = this._modes(st);
    return m.some((x) => x !== "onoff") || st.attributes.brightness !== undefined;
  }
  private _canCt(st: HassEntity) {
    return this._modes(st).some((x) => x === "color_temp" || x === "rgbww");
  }
  private _canColor(st: HassEntity) {
    return this._modes(st).some((x) => ["hs", "xy", "rgb", "rgbw", "rgbww"].includes(x));
  }
  private _range(st: HassEntity): [number, number] {
    return [Number(st.attributes.min_color_temp_kelvin) || 2000, Number(st.attributes.max_color_temp_kelvin) || 6500];
  }

  /** The light's colour now (for its glow and the bar's fill). */
  private _rgb(st: HassEntity): [number, number, number] {
    const a = st.attributes;
    if (Array.isArray(a.rgb_color)) return a.rgb_color as [number, number, number];
    if (Array.isArray(a.hs_color)) return hsRgb(Number(a.hs_color[0]), Number(a.hs_color[1]));
    if (a.color_temp_kelvin) return kelvinRgb(Number(a.color_temp_kelvin));
    return [255, 196, 120];
  }

  private _value(st: HassEntity, kind: Slider): number {
    if (this._drag?.kind === kind) return this._drag.f;
    const on = st.state === "on";
    if (kind === "bri") return on ? (st.attributes.brightness === undefined ? 1 : Number(st.attributes.brightness) / 255) : 0;
    if (kind === "ct") {
      const [lo, hi] = this._range(st);
      const k = Number(st.attributes.color_temp_kelvin);
      return k ? (k - lo) / (hi - lo) : 0.3;
    }
    const hs = st.attributes.hs_color;
    return Array.isArray(hs) ? Number(hs[0]) / 360 : 0;
  }

  private _send(kind: Slider, f: number) {
    const st = this._st;
    if (!st || !this.hass) return;
    const id = this.entity;
    if (kind === "bri") {
      if (f <= 0.005) this.hass.callService("light", "turn_off", { entity_id: id });
      else this.hass.callService("light", "turn_on", { entity_id: id, brightness_pct: Math.max(1, Math.round(f * 100)) });
    } else if (kind === "ct") {
      const [lo, hi] = this._range(st);
      this.hass.callService("light", "turn_on", { entity_id: id, color_temp_kelvin: Math.round(lo + f * (hi - lo)) });
    } else {
      const hs = st.attributes.hs_color;
      const sat = Array.isArray(hs) && Number(hs[1]) > 20 ? Number(hs[1]) : 100;
      this.hass.callService("light", "turn_on", { entity_id: id, hs_color: [Math.round(f * 360), sat] });
    }
  }

  /** A drag along a bar: shown at once, sent four times a second while dragged and when let go. */
  private _slide(kind: Slider) {
    return (e: PointerEvent) => {
      const el = e.currentTarget as HTMLElement;
      const r = el.getBoundingClientRect();
      const f = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      if (e.type === "pointerdown") {
        el.setPointerCapture(e.pointerId);
        haptic("selection");
        this._drag = { kind, f };
        return;
      }
      if (!this._drag || this._drag.kind !== kind) return;
      if (e.type === "pointermove") {
        this._drag = { kind, f };
        const now = performance.now();
        if (now - this._sentAt > 250) (this._sentAt = now), this._send(kind, f);
        return;
      }
      // up / cancel
      this._send(kind, this._drag.f);
      // the bar keeps the value it was let go at until the light reports it
      const kept = this._drag;
      setTimeout(() => this._drag === kept && (this._drag = undefined), 1200);
    };
  }

  private _bar(kind: Slider, f: number, track: string, label: unknown, icon: string, fill?: string) {
    return html`<div
      class="bar ${kind}"
      role="slider"
      aria-valuemin="0"
      aria-valuemax="100"
      aria-valuenow=${Math.round(f * 100)}
      style="--f:${f};--track:${track};${fill ? `--fill:${fill}` : ""}"
      @pointerdown=${this._slide(kind)}
      @pointermove=${this._slide(kind)}
      @pointerup=${this._slide(kind)}
      @pointercancel=${this._slide(kind)}
    >
      ${kind === "bri" ? html`<i class="fill"></i>` : html`<i class="knob"></i>`}
      <ha-icon class="bicon" .icon=${icon}></ha-icon>
      <span class="bval">${label}</span>
    </div>`;
  }

  protected override render() {
    const st = this._st;
    if (!st || !this.hass) return nothing;
    const on = st.state === "on";
    const [r, g, b] = this._rgb(st);
    const glow = `rgb(${r}, ${g}, ${b})`;
    const bri = this._value(st, "bri");
    const scenes = (this.scenes ?? []).map((s) => (typeof s === "string" ? { entity: s } : s));
    const effects = (st.attributes.effect_list as string[] | undefined) ?? [];
    const [lo, hi] = this._range(st);
    const ctF = this._value(st, "ct");
    const hueF = this._value(st, "hue");
    const pct = Math.round(bri * 100);
    // the temperature it is at (a preset of it picked), when it is white rather than a colour
    const ctNow = on && st.attributes.color_mode === "color_temp" && !this._drag ? Number(st.attributes.color_temp_kelvin) || undefined : undefined;
    return html`
      <div class="hero ${on ? "on" : ""}" style="--glow:${glow}">
        <button class="bulb" aria-label=${on ? tr("Off") : tr("On")} @click=${() => (haptic("light"), this.hass!.callService("light", "toggle", { entity_id: this.entity }))}>
          <ha-state-icon .hass=${this.hass} .stateObj=${st}></ha-state-icon>
        </button>
        <div class="htxt">
          <b>${on ? (this._canDim(st) ? `${pct} %` : tr("On")) : tr("Off")}</b>
          <small>${on ? (st.attributes.color_temp_kelvin && !st.attributes.hs_color ? `${st.attributes.color_temp_kelvin} K` : tr("On")) : tr("Tap the bulb to switch it on")}</small>
        </div>
      </div>

      ${this._canDim(st)
        ? html`<section>
            <h4>${tr("Brightness")}</h4>
            ${this._bar("bri", bri, "transparent", `${pct} %`, "mdi:brightness-6", `color-mix(in srgb, ${glow} 55%, rgba(255,255,255,0.5))`)}
          </section>`
        : nothing}
      ${this._canCt(st)
        ? html`<section>
            <h4>${tr("Colour temperature")}</h4>
            ${this._bar(
              "ct",
              ctF,
              `linear-gradient(90deg, rgb(${kelvinRgb(lo).join(",")}), rgb(${kelvinRgb((lo + hi) / 2).join(",")}), rgb(${kelvinRgb(hi).join(",")}))`,
              `${Math.round(lo + ctF * (hi - lo))} K`,
              "mdi:thermometer",
            )}
            <div class="chips">
              ${TEMPS.filter(([, k]) => k >= lo && k <= hi).map(
                ([n, k]) =>
                  html`<button class="chip ${ctNow !== undefined && Math.abs(ctNow - k) < 150 ? "on" : ""}" @click=${() => (haptic("light"), this.hass!.callService("light", "turn_on", { entity_id: this.entity, color_temp_kelvin: k }))}>
                    <i style="background:rgb(${kelvinRgb(k).join(",")})"></i>${tr(n)}
                  </button>`,
              )}
            </div>
          </section>`
        : nothing}
      ${this._canColor(st)
        ? html`<section>
            <h4>${tr("Colour")}</h4>
            ${this._bar("hue", hueF, "linear-gradient(90deg, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)", "", "mdi:palette")}
            <div class="swatches">
              ${SWATCHES.map(
                (c) =>
                  html`<button
                    class="sw"
                    style="background:rgb(${c.join(",")})"
                    aria-label=${`rgb(${c.join(",")})`}
                    @click=${() => (haptic("light"), this.hass!.callService("light", "turn_on", { entity_id: this.entity, rgb_color: c }))}
                  ></button>`,
              )}
            </div>
          </section>`
        : nothing}
      ${scenes.length
        ? html`<section>
            <h4>${tr("Scenes")}</h4>
            <div class="scenes">
              ${scenes.map((s) => {
                const name = s.name ?? this.hass!.states[s.entity]?.attributes.friendly_name ?? s.entity;
                return html`<button class="scene" @click=${() => (haptic("light"), this.hass!.callService("scene", "turn_on", { entity_id: s.entity }))}>
                  ${s.image ? html`<i class="simg" style="background-image:url('${assetUrl(s.image)}')"></i>` : html`<span class="sicon"><ha-icon .icon=${s.icon ?? "mdi:palette"}></ha-icon></span>`}
                  <span class="sname">${name}</span>
                </button>`;
              })}
            </div>
          </section>`
        : nothing}
      ${effects.length
        ? html`<section>
            <h4>${tr("Effects")}</h4>
            <div class="chips">
              ${effects.map(
                (fx) =>
                  html`<button class="chip ${st.attributes.effect === fx ? "on" : ""}" @click=${() => (haptic("light"), this.hass!.callService("light", "turn_on", { entity_id: this.entity, effect: fx }))}>${fx}</button>`,
              )}
            </div>
          </section>`
        : nothing}
    `;
  }

  static override styles = [
    sideStyles,
    css`
    :host {
      color: var(--text, #fff);
      --glass: color-mix(in srgb, currentColor 9%, transparent);
      --rim: color-mix(in srgb, #fff 18%, transparent);
    }
    button {
      font: inherit;
      color: inherit;
      border: 0;
      cursor: pointer;
      -webkit-tap-highlight-color: transparent;
    }
    button:active {
      transform: scale(0.96);
    }
    /* the light: its bulb (a tap switches it) glowing in its colour, how bright it is */
    .hero {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 2px;
    }
    .bulb {
      flex: none;
      width: 60px;
      height: 60px;
      border-radius: 50%;
      display: grid;
      place-items: center;
      background: var(--glass);
      box-shadow: inset 0 0 0 1px var(--rim);
      --mdc-icon-size: 30px;
      transition:
        background 0.4s ease,
        box-shadow 0.4s ease;
    }
    .hero.on .bulb {
      color: #1c1c1e;
      background: radial-gradient(circle at 40% 35%, #fff, var(--glow) 75%);
      box-shadow:
        0 0 22px color-mix(in srgb, var(--glow) 55%, transparent),
        inset 0 0 0 1px rgba(255, 255, 255, 0.5);
    }
    .htxt {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }
    .htxt b {
      font-size: 28px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      line-height: 1.1;
    }
    .htxt small {
      font-size: 13px;
      color: var(--text-2, rgba(255, 255, 255, 0.6));
    }
    /* each part on its own panel, a shade of the text colour – as the other side panels' groups */
    section {
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding: 12px 14px 14px;
      border-radius: 22px;
      background: var(--well);
    }
    /* its name, as the other sidebars' rows name theirs */
    h4 {
      margin: 0 0 0 4px;
      font-size: 13px;
      font-weight: 600;
    }
    /* a bar to drag: brightness fills from the left; temperature and colour a track with a knob */
    .bar {
      position: relative;
      isolation: isolate;
      overflow: hidden;
      height: 46px;
      border-radius: 999px;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 0 18px;
      background: var(--track), var(--glass);
      box-shadow:
        inset 0 0 0 1px var(--rim),
        inset 0 1px 0 color-mix(in srgb, #fff 24%, transparent);
      touch-action: none;
      user-select: none;
      -webkit-user-select: none;
      cursor: ew-resize;
    }
    .bar .fill {
      position: absolute;
      inset: 0 auto 0 0;
      width: calc(var(--f) * 100%);
      z-index: -1;
      background: var(--fill, rgba(255, 255, 255, 0.5));
      transition: width 0.3s cubic-bezier(0.2, 0.8, 0.2, 1);
    }
    .bar .knob {
      position: absolute;
      top: 5px;
      bottom: 5px;
      left: calc(5px + var(--f) * (100% - 46px));
      width: 36px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.92);
      box-shadow:
        0 2px 8px rgba(0, 0, 0, 0.3),
        inset 0 0 0 2px rgba(255, 255, 255, 0.6);
      transition: left 0.3s cubic-bezier(0.2, 0.8, 0.2, 1);
      z-index: -1;
    }
    .bar:active .fill,
    .bar:active .knob {
      transition: none;
    }
    .bicon {
      --mdc-icon-size: 20px;
      display: flex;
      opacity: 1;
    }
    .sicon ha-icon {
      --mdc-icon-size: 20px;
      opacity: 1;
    }
    .bval {
      margin-left: auto;
      font-size: 15px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
    }
    /* on the coloured tracks the text stands on the colour: dark, with the knob over it */
    .bar.ct,
    .bar.hue {
      color: #1c1c1e;
    }
    .bar.hue .bicon {
      color: #fff;
      filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.4));
    }
    .chip i {
      width: 14px;
      height: 14px;
      border-radius: 50%;
      box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.15);
    }
    .swatches {
      display: grid;
      grid-template-columns: repeat(9, 1fr);
      gap: 8px;
    }
    .sw {
      aspect-ratio: 1;
      border-radius: 50%;
      box-shadow:
        inset 0 0 0 1px rgba(0, 0, 0, 0.12),
        0 1px 3px rgba(0, 0, 0, 0.2);
    }
    /* scenes: small cards, the picture over the name, three to a row */
    .scenes {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
    }
    .scene {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      padding: 10px 6px 8px;
      border-radius: 18px;
      background: var(--glass);
      box-shadow: inset 0 0 0 1px var(--rim);
      text-align: center;
      min-width: 0;
    }
    .simg,
    .sicon {
      flex: none;
      width: 38px;
      height: 38px;
      border-radius: 50%;
    }
    .simg {
      background-size: 125%;
      background-position: center;
    }
    .sicon {
      display: grid;
      place-items: center;
      background: color-mix(in srgb, currentColor 10%, transparent);
      --mdc-icon-size: 20px;
    }
    .sname {
      max-width: 100%;
      font-size: 13px;
      font-weight: 500;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  `,
  ];
}

/** HS (0–360, 0–100) as RGB. */
function hsRgb(h: number, s: number): [number, number, number] {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return Math.round(255 * (1 - (s / 100) * Math.max(0, Math.min(k, 4 - k, 1))));
  };
  return [f(5), f(3), f(1)];
}

if (!customElements.get("glass-light-panel")) customElements.define("glass-light-panel", GlassLightPanel);
