import { tr } from "../i18n";
import { css, html, nothing, svg } from "lit";
import { GlassElement } from "../core/glass-element";
import type { BaseCardConfig, HassEntity, HomeAssistant } from "../core/types";
import { registerCard } from "../core/registry";
import { makeEditor } from "../editor/editor";
import { timerSpec } from "../editor/specs";
import { LiquidController } from "../core/liquid";
import { haptic } from "../core/actions";
import { cssColor } from "../core/colors";
import { withAccent, language } from "../core/settings";
import { materials, matTint, type Material } from "../core/materials";
import { TIMER_PARTS } from "../core/card-parts";

/**
 * Kitchen timers, a sibling of the thermostat's dial: Home Assistant's timer helpers on an
 * arc – drag the handle to the minutes and start, or tap a preset; while it runs the arc
 * runs down to 0, the time left large in the middle, pause / +1 min / cancel under it.
 * Several timers (the eggs and the oven): chips at the top pick the one on the dial, each
 * with its time left.
 *
 *   type: custom:glass-timer
 *   entity: timer.kitchen                 # a timer helper (Settings → Helpers → Timer)
 *   entities: [timer.kitchen, { entity: timer.eggs, name: Eggs }]   # or several
 *   max_minutes: 60                       # the arc's end (default 60)
 *   presets: [3, 5, 10, 15]               # minutes – a tap starts it at once
 *   color: orange                         # the arc (default the dashboard's accent)
 *
 * +1 min starts it again with a minute more (timer.change may not go past the length it started with).
 *
 * The ring when it ends is Home Assistant's: an automation on the `timer.finished` event
 * plays a sound on a speaker (see docs/cards/timer.md). The card shows "Done" meanwhile.
 *
 *   own materials (core/materials): buttons_glass / buttons_color – the buttons and the presets;
 *   chips_glass / chips_color – the picked timer's chip
 */
interface TimerItem {
  entity: string;
  name?: string;
}

interface TimerConfig extends BaseCardConfig {
  entity?: string;
  /** several timers: chips at the top pick the one on the dial */
  entities?: (string | TimerItem)[];
  name?: string;
  /** the arc's end, minutes (default 60) */
  max_minutes?: number;
  /** quick starts, minutes (default 1, 3, 5, 10) */
  presets?: number[];
  /** the arc and the start button (default the dashboard's accent) */
  color?: string;
  buttons_glass?: Material;
  buttons_color?: string;
  chips_glass?: Material;
  chips_color?: string;
}

/** The arc: 240°, open at the bottom – as the thermostat's dial. */
const ARC_FROM = 150;
const ARC_SPAN = 240;
const R = 78;
/** How long "Done" stays after a timer ran out (unless tapped away). */
const DONE_MS = 5 * 60000;

const has = (v?: string) => !!v && v !== "none";
/** A part's own material (a colour alone: frosted glass tinted by it), else the card's default look. */
function part(m: Material | undefined, color: string | undefined) {
  const use = m ?? (has(color) ? "frosted" : undefined);
  return use ? { cls: `mat mat-${use}`, style: matTint(color) } : { cls: "", style: "" };
}

/** "0:10:00" / "00:10:00" / "1:02:03" → seconds. */
function secs(v: unknown): number {
  if (typeof v === "number") return v;
  const p = String(v ?? "")
    .split(":")
    .map(Number);
  if (p.some((n) => !Number.isFinite(n))) return 0;
  return p.reduce((a, n) => a * 60 + n, 0);
}

/** Seconds → "HH:MM:SS" for the timer services. */
const hms = (s: number) => [Math.floor(s / 3600), Math.floor((s % 3600) / 60), Math.floor(s % 60)].map((n) => String(n).padStart(2, "0")).join(":");

/** Seconds as shown: 4:05, 1:02:03. */
function clock(s: number) {
  s = Math.max(0, Math.ceil(s));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

const at = (deg: number, r: number) => {
  const a = (deg * Math.PI) / 180;
  return [100 + r * Math.cos(a), 100 + r * Math.sin(a)];
};

class GlassTimer extends GlassElement<TimerConfig> {
  static override parts = TIMER_PARTS;
  static getConfigElement() {
    return makeEditor(timerSpec);
  }

  static getStubConfig(hass: HomeAssistant) {
    return { entity: Object.keys(hass.states).find((e) => e.startsWith("timer.")) ?? "" };
  }

  constructor() {
    super();
    new LiquidController(this, ".frame");
  }

  protected watchedEntities(c: TimerConfig) {
    return this._items(c).map((i) => i.entity);
  }

  private _items(c = this._config): TimerItem[] {
    const list = (c.entities?.length ? c.entities : c.entity ? [c.entity] : []).map((x) => (typeof x === "string" ? { entity: x } : x));
    return list.filter((i) => !!i.entity);
  }

  /** The picked timer (chips), the minutes being dragged, the one that just ran out. */
  private _sel = 0;
  private _drag?: number;
  private _done = new Map<string, number>();
  private _was = new Map<string, string>();
  private _tick = 0;

  override connectedCallback() {
    super.connectedCallback();
    // the time left runs down every second while one runs
    this._tick = window.setInterval(() => {
      if (this._items().some((i) => this._hass?.states[i.entity]?.state === "active") || this._done.size) this.requestUpdate();
    }, 1000);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    clearInterval(this._tick);
  }

  /** A timer that went from running to idle on its own (not cancelled early): it rang – "Done" for a while. */
  protected override hassChanged(hass: HomeAssistant) {
    for (const i of this._items()) {
      const st = hass.states[i.entity];
      const was = this._was.get(i.entity);
      if (st && was === "active" && st.state === "idle") {
        const end = Date.parse(this._ends.get(i.entity) ?? "");
        if (!end || end - Date.now() < 3000) this._done.set(i.entity, Date.now());
      }
      if (st?.state === "active" && st.attributes.finishes_at) this._ends.set(i.entity, st.attributes.finishes_at);
      if (st) this._was.set(i.entity, st.state);
    }
  }
  private _ends = new Map<string, string>();

  /** What a timer shows now: its state, seconds left, its whole length. */
  private _now(st: HassEntity | undefined) {
    const dur = secs(st?.attributes.duration);
    if (!st) return { state: "unavailable", left: 0, dur };
    if (st.state === "active") {
      const end = Date.parse(st.attributes.finishes_at ?? "");
      const left = Number.isFinite(end) ? (end - Date.now()) / 1000 : secs(st.attributes.remaining);
      return { state: "active", left: Math.max(0, left), dur };
    }
    if (st.state === "paused") return { state: "paused", left: secs(st.attributes.remaining), dur };
    return { state: st.state, left: 0, dur };
  }

  private _call(service: string, entity: string, data: Record<string, unknown> = {}) {
    haptic("light");
    this._done.delete(entity);
    this._hass?.callService("timer", service, { entity_id: entity, ...data });
  }

  private _start(entity: string, minutes: number) {
    if (minutes <= 0) return;
    this._call("start", entity, { duration: hms(Math.round(minutes * 60)) });
  }

  /** Dragging along the arc while it stands: the angle picks the minutes. */
  private _dialMove = (e: PointerEvent) => {
    const item = this._items()[this._sel];
    const st = item ? this._hass?.states[item.entity] : undefined;
    if (!item || !st || st.state === "active" || st.state === "paused") return;
    const el = e.currentTarget as SVGSVGElement;
    const r = el.getBoundingClientRect();
    if (e.type === "pointerdown") {
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        /* no such pointer (a synthetic one): the moves still come while over the dial */
      }
      haptic("selection");
    } else if (this._drag === undefined) return;
    if (e.type === "pointerup" || e.type === "pointercancel") {
      const v = this._drag;
      this._drag = undefined;
      // let go: it starts (as a kitchen timer's knob turned and released)
      if (e.type === "pointerup" && v) this._start(item.entity, v);
      this.requestUpdate();
      return;
    }
    let deg = (Math.atan2(e.clientY - (r.top + (r.height * 100) / 186), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI;
    deg = (deg - ARC_FROM + 720) % 360;
    if (deg > ARC_SPAN) deg = deg > ARC_SPAN + (360 - ARC_SPAN) / 2 ? 0 : ARC_SPAN;
    const max = this._config.max_minutes ?? 60;
    const v = Math.round((deg / ARC_SPAN) * max);
    if (v !== this._drag) {
      if (this._drag !== undefined) haptic("selection");
      this._drag = v;
      this.requestUpdate();
    }
  };

  protected override render() {
    const c = this._config;
    const hass = this._hass;
    if (!c || !hass) return nothing;
    const items = this._items();
    if (!items.length) return html`<div class="frame surface"><span class="name">${tr("Pick a timer helper")}</span></div>`;
    if (this._sel >= items.length) this._sel = 0;
    const item = items[this._sel];
    const st = hass.states[item.entity];
    const now = this._now(st);
    const max = Math.max(c.max_minutes ?? 60, Math.ceil(now.dur / 60));
    const doneAt = this._done.get(item.entity);
    if (doneAt && Date.now() - doneAt > DONE_MS) this._done.delete(item.entity);
    const done = this._done.has(item.entity) && now.state === "idle";
    const running = now.state === "active";
    const paused = now.state === "paused";
    const standing = !running && !paused;
    // on the arc: the minutes being dragged, the time left, or (standing) the length it had
    const minutes = this._drag ?? (standing ? (done ? 0 : now.dur / 60) : now.left / 60);
    const f = Math.min(1, Math.max(0, minutes / max));
    const color = cssColor(withAccent(c.color, "orange")) ?? "#ff9f0a";
    const [sx, sy] = at(ARC_FROM, R);
    const [ex, ey] = at(ARC_FROM + ARC_SPAN, R);
    const [vx, vy] = at(ARC_FROM + ARC_SPAN * f, R);
    const sweep = ARC_SPAN * f;
    const whole = `M ${sx} ${sy} A ${R} ${R} 0 1 1 ${ex} ${ey}`;
    const val = f > 0.001 ? `M ${sx} ${sy} A ${R} ${R} 0 ${sweep > 180 ? 1 : 0} 1 ${vx} ${vy}` : "";
    const [lx, ly] = at(ARC_FROM, R + 13);
    const [rx, ry] = at(ARC_FROM + ARC_SPAN, R + 13);
    const lang = language(hass);
    const endsAt = running && st?.attributes.finishes_at ? new Intl.DateTimeFormat(lang, { hour: "numeric", minute: "2-digit" }).format(new Date(st.attributes.finishes_at)) : "";
    const big = this._drag !== undefined ? clock(this._drag * 60) : running || paused ? clock(now.left) : done ? "0:00" : clock(now.dur);
    const cap = done ? tr("Done") : running ? tr("Left") : paused ? tr("Paused") : this._drag !== undefined ? tr("Set to") : tr("Timer");
    const btn = part(c.buttons_glass, c.buttons_color);
    const chip = part(c.chips_glass, c.chips_color);
    const name = c.name ?? item.name ?? st?.attributes.friendly_name ?? tr("Timer");
    const presets = c.presets ?? [1, 3, 5, 10];
    const b = (icon: string, label: string, act: () => void, cls = "") =>
      html`<button class="tb ${cls} ${cls.includes("go") ? "" : btn.cls}" style=${cls.includes("go") ? "" : btn.style} aria-label=${label} title=${label} @click=${act}>
        <ha-icon .icon=${icon}></ha-icon><span>${label}</span>
      </button>`;
    const controls = done
      ? [b("mdi:check", tr("OK"), () => (this._done.delete(item.entity), this.requestUpdate()), "go")]
      : running
        ? [b("mdi:pause", tr("Pause"), () => this._call("pause", item.entity)), b("mdi:plus", tr("1 min"), () => this._call("start", item.entity, { duration: hms(Math.round(this._now(hass.states[item.entity]).left) + 60) })), b("mdi:close", tr("Cancel"), () => this._call("cancel", item.entity))]
        : paused
          ? [b("mdi:play", tr("Resume"), () => this._call("start", item.entity), "go"), b("mdi:close", tr("Cancel"), () => this._call("cancel", item.entity))]
          : presets.map((m) =>
              html`<button class="tb pre ${btn.cls}" style=${btn.style} aria-label=${tr("{0} min").replace("{0}", String(m))} @click=${() => this._start(item.entity, m)}>
                <b>${m}</b><span>${tr("min")}</span>
              </button>`,
            );
    return html`<div class="frame surface ${done ? "done" : ""} ${running ? "running" : ""}" style="--tc:${color}">
      <div class="head">
        <span class="name">${items.length > 1 ? tr("Timers") : name}</span>
        ${items.length > 1
          ? html`<div class="chips">
              ${items.map((it, i) => {
                const s = this._now(hass.states[it.entity]);
                const on = i === this._sel;
                const label = it.name ?? hass.states[it.entity]?.attributes.friendly_name ?? it.entity;
                return html`<button
                  class="chip ${on ? `on ${chip.cls}` : ""} ${s.state === "active" ? "live" : ""} ${this._done.has(it.entity) ? "rang" : ""}"
                  style=${on ? chip.style : ""}
                  aria-pressed=${on ? "true" : "false"}
                  @click=${() => ((this._sel = i), (this._drag = undefined), haptic("selection"), this.requestUpdate())}
                >
                  <span>${label}</span>${s.state === "active" || s.state === "paused" ? html`<b>${clock(s.left)}</b>` : nothing}
                </button>`;
              })}
            </div>`
          : nothing}
      </div>
      <div class="body">
        <div class="dialbox">
          <svg
            class="dial ${standing ? "can" : ""} ${this._drag !== undefined ? "dragging" : ""}"
            viewBox="0 0 200 186"
            @pointerdown=${this._dialMove}
            @pointermove=${this._dialMove}
            @pointerup=${this._dialMove}
            @pointercancel=${this._dialMove}
          >
            <path class="track" d=${whole} />
            ${val ? svg`<path class="val" d=${val} />` : nothing}
            <circle class="inner" cx="100" cy="100" r="52" />
            <text class="tick" x=${lx} y=${ly + 12} text-anchor="middle">0</text>
            <text class="tick" x="100" y=${100 - R - 11} text-anchor="middle">${Math.round(max / 2)}</text>
            <text class="tick" x=${rx} y=${ry + 12} text-anchor="middle">${max}</text>
            <text class="cap" x="100" y="80" text-anchor="middle">${cap}</text>
            <text class="big ${big.length > 5 ? "long" : ""}" x="100" y="114" text-anchor="middle">${big}</text>
            ${endsAt ? svg`<text class="sub" x="100" y="132" text-anchor="middle">${tr("Ends {0}").replace("{0}", endsAt)}</text>` : nothing}
            ${standing && !done && this._drag === undefined ? svg`<text class="sub" x="100" y="132" text-anchor="middle">${tr("Drag to set")}</text>` : nothing}
            ${f > 0.001 || standing ? svg`<circle class="knob" cx=${vx} cy=${vy} r="8" /><circle class="knobdot" cx=${vx} cy=${vy} r="4" />` : nothing}
          </svg>
        </div>
        <div class="controls ${standing && !done ? "presets" : ""}">${controls}</div>
      </div>
    </div>`;
  }

  static override styles = [
    GlassElement.styles,
    materials,
    css`
      :host {
        display: block;
        height: 100%;
      }
      .frame {
        position: relative;
        height: 100%;
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 16px 18px;
        border-radius: var(--g-radius);
        overflow: hidden;
        isolation: isolate;
        color: var(--g-text);
        container: timer / inline-size;
      }
      .head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        min-height: 28px;
      }
      .name {
        font-size: 16px;
        font-weight: 600;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      /* a narrow card: the timers' own names say it – the heading would only be cut */
      @container timer (max-width: 220px) {
        .head:has(> .chips) .name {
          display: none;
        }
      }
      .chips {
        display: flex;
        gap: 6px;
        overflow-x: auto;
        scrollbar-width: none;
      }
      .chip {
        flex: none;
        display: flex;
        align-items: center;
        gap: 6px;
        height: 28px;
        padding: 0 11px;
        border: 0;
        border-radius: 999px;
        font: 500 12px/1 inherit;
        color: inherit;
        cursor: pointer;
        background: color-mix(in srgb, var(--g-text) 8%, transparent);
        -webkit-tap-highlight-color: transparent;
      }
      .chip b {
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      .chip.on:not(.mat) {
        background: color-mix(in srgb, var(--g-text) 16%, transparent);
      }
      .chip.live b {
        color: var(--tc);
      }
      .chip.rang {
        animation: blink 1s ease-in-out infinite;
      }
      /* the dial and the buttons: side by side on a wide card, the buttons under it on a tall one */
      .body {
        flex: 1;
        min-height: 0;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      @container timer (min-width: 260px) {
        .body {
          flex-direction: row;
          align-items: stretch;
        }
        .controls {
          flex-direction: column;
          width: 92px;
          flex: none;
        }
        .controls.presets {
          display: grid;
          grid-template-columns: 1fr 1fr;
          width: 112px;
        }
      }
      .dialbox {
        flex: 1;
        min-height: 0;
        min-width: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        container-type: size;
      }
      .dial {
        display: block;
        width: min(100cqw, 300px, calc(100cqh * 200 / 186));
        height: auto;
        aspect-ratio: 200 / 186;
        touch-action: none;
        overflow: visible;
      }
      .dial.can {
        cursor: grab;
      }
      .dial.dragging {
        cursor: grabbing;
      }
      .dial path {
        fill: none;
        stroke-linecap: round;
        stroke-width: 9;
      }
      .dial .track {
        stroke: color-mix(in srgb, var(--g-text) 12%, transparent);
      }
      .dial .val {
        stroke: var(--tc);
        transition: d 0.9s linear;
      }
      .dial.dragging .val {
        transition: none;
      }
      .dial .inner {
        fill: none;
        stroke: color-mix(in srgb, var(--g-text) 14%, transparent);
        stroke-width: 0.8;
      }
      .dial text {
        fill: currentColor;
        font-family: inherit;
      }
      .dial .tick {
        font-size: 9px;
        fill: var(--g-text-2);
      }
      .dial .cap {
        font-size: 6.5px;
        font-weight: 500;
        letter-spacing: 0.16em;
        text-transform: uppercase;
        fill: var(--g-text-2);
      }
      .dial .big {
        font-size: 36px;
        font-weight: 700;
        letter-spacing: -0.04em;
        font-variant-numeric: tabular-nums;
      }
      .dial .big.long {
        font-size: 27px;
      }
      .dial .sub {
        font-size: 7.5px;
        fill: var(--g-text-2);
      }
      .dial .knob {
        fill: #fff;
        stroke: color-mix(in srgb, var(--g-text) 12%, transparent);
        stroke-width: 0.8;
        filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.25));
        transition:
          cx 0.9s linear,
          cy 0.9s linear;
      }
      .dial .knobdot {
        fill: var(--tc);
        transition:
          cx 0.9s linear,
          cy 0.9s linear;
      }
      .dial.dragging .knob,
      .dial.dragging .knobdot {
        transition: none;
      }
      .done .dial .big {
        fill: var(--tc);
        animation: blink 1s ease-in-out infinite;
      }
      @keyframes blink {
        50% {
          opacity: 0.35;
        }
      }
      .controls {
        display: flex;
        gap: 8px;
        justify-content: center;
      }
      .tb {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 3px;
        min-height: 48px;
        padding: 6px;
        border: 0;
        border-radius: 16px;
        color: inherit;
        font: 500 12px/1.1 inherit;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        transition: transform 0.15s ease;
      }
      .tb:not(.mat):not(.go) {
        background: color-mix(in srgb, var(--g-text) 7%, transparent);
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.25);
      }
      .tb:active {
        transform: scale(0.96);
      }
      .tb ha-icon {
        --mdc-icon-size: 20px;
        display: flex;
      }
      .tb.pre b {
        font-size: 18px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      .tb.pre span {
        font-size: 11px;
        color: var(--g-text-2);
      }
      /* the one to go on with: in the arc's colour */
      .tb.go {
        color: #fff;
        background: linear-gradient(170deg, color-mix(in srgb, var(--tc) 88%, #fff 12%), var(--tc));
        box-shadow:
          0 6px 16px color-mix(in srgb, var(--tc) 35%, transparent),
          inset 0 1px 0 rgba(255, 255, 255, 0.35);
      }
    `,
  ];
}

registerCard("glass-timer", GlassTimer, {
  name: "Glass – timer",
  description: "Kitchen timers on a dial: drag to the minutes, a preset, pause, +1 min.",
});
