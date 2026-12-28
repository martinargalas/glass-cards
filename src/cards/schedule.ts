import { tr } from "../i18n";
import { act } from "../core/materials";
import { LitElement, css, html, nothing, type PropertyValues } from "lit";
import { GlassElement } from "../core/glass-element";
import type { BaseCardConfig, HomeAssistant } from "../core/types";
import { registerCard } from "../core/registry";
import { cardEditor } from "../editor/lazy";
import { surface } from "../core/styles";
import { LiquidController } from "../core/liquid";
import { UnderCanvas, surfaceColor, resolveColor } from "../core/under-canvas";
import { cssColor, themeKey } from "../core/colors";
import { haptic } from "../core/actions";
import { language } from "../core/settings";
import { liqPart, materials, type Material } from "../core/materials";
import { SCHEDULE_PARTS } from "../core/card-parts";
import { canMove } from "../core/motion";
import { hasHeader, lendHeader, refreshHeaders, returnHeader, type HeaderItem } from "../core/header-lend";
import {
  DAYS,
  DEFAULT_MODES,
  SLOTS,
  slotTime,
  createSchedule,
  deleteSchedule,
  listSchedules,
  managedNumber,
  renameSchedule,
  saveWeek,
  scheduleTargets,
  setScheduleTargets,
  slotInfo,
  toWeek,
  type ScheduleItem,
  type ScheduleMode,
  type Slot,
  type Week,
} from "../core/schedule-model";

/**
 * A weekly heating schedule: seven days of 24 hours, each hour a mode – Comfort, Eco,
 * Away… – or a temperature of its own (a radiator valve's 21.5° in the evening). Tap or drag over
 * the hours to paint them with the mode picked in the menu at the top right; the menu also
 * holds each mode's temperature (per schedule: a bedroom's Comfort may be warmer than the
 * office's) and its hours a week.
 *
 * Several schedules, a tab each: the whole system's, a room's, a single radiator valve's. Each is
 * a Home Assistant schedule helper and an automation from the Glass schedule blueprint that sets
 * the thermostats at each block's start (their preset of the mode's name when they have one – a
 * heat pump's comfort / sleep –, else the temperature). An administrator creates, edits and
 * deletes them here; deleting one removes its helper and automation too.
 *
 *   type: custom:glass-schedule
 *   title: Weekly schedule
 *   modes:                     # default Comfort 22°, Eco 19°, Away 16°
 *     - id: comfort
 *       name: Comfort
 *       temperature: 22
 *       preset: comfort        # the devices' preset of this mode (when they have it)
 *   schedules:                 # schedule helpers made elsewhere, shown too (not deleted here)
 *     - schedule.heating
 *   tabs_glass: liquid-gl      # the tabs (core/materials) – in a pop-up with a header they go there, with the buttons
 *   controls_in_header: false  # keep the tabs and buttons over the week, even under a pop-up header
 *   bars_glass: liquid-gl      # the blocks: glass over a glow of the accent (another material: its look, the glow on it)
 *   orientation: vertical      # the days across, the hours down (a phone's screen); default horizontal
 *   visible_days: 5            # vertical: this many days in view, a little of the next one too – the rest scrolled to
 *   peek_day: 35               # how much of that next day shows, % of a day (0–90)
 */
interface ScheduleConfig extends BaseCardConfig {
  title?: string;
  modes?: ScheduleMode[];
  schedules?: string[];
  tabs_glass?: Material;
  /** in a glass pop-up with a header: its tabs, undo, settings and + go up into the header (default) – false keeps them over the week */
  controls_in_header?: boolean;
  bars_glass?: Material;
  /** horizontal (default): a row a day, the hours across; vertical: a column a day, the hours down – for a phone */
  orientation?: "horizontal" | "vertical";
  /** vertical: the days in view (1–7, default all 7); fewer: a little of the next one shows, the rest scroll sideways */
  visible_days?: number;
  /** how much of the next day shows beside them, in % of a day (0–90, default 35) */
  peek_day?: number;
  tabs_color?: string;
  /** a block's edges spring to the half hour and melt into a neighbour of the same mode (default on) */
  animate_drag?: boolean;
  /** the tabs' knob slides to the one picked (default on) */
  animate_tabs?: boolean;
}

/** The typical week a new schedule starts from (when there is none to copy). */
function typicalWeek(): Week {
  return DAYS.map((_, d) =>
    Array.from({ length: SLOTS }, (_, k) => {
      const h = k / 2;
      const weekend = d >= 5;
      if (h < (weekend ? 7 : 6) || h >= 22) return "sleep";
      if (!weekend && h >= 8 && h < 16) return "eco";
      return "comfort";
    }),
  );
}

/**
 * A block's colour: the dashboard's accent (a mode's own `color` instead), as strong as the
 * mode is warm among the modes – Comfort full, Eco lighter, Away almost clear glass.
 */
/** A card's surface by night: its tint over a dark wallpaper (surfaceColor lays it on white). */
function nightSurface(el: HTMLElement): string {
  const s = getComputedStyle(el);
  const m = s.backgroundImage.match(/(rgba?\([^)]*\))/);
  const n = (m?.[1] ?? s.backgroundColor).match(/[\d.]+/g)?.map(Number) ?? [];
  const a = n[3] ?? 1;
  const mix = (x: number | undefined, d: number) => Math.round((x ?? d) * a + d * (1 - a));
  return `rgb(${mix(n[0], 12)}, ${mix(n[1], 13)}, ${mix(n[2], 16)})`;
}

function glowOf(modes: ScheduleMode[], s: Slot): { c: string; a: number } | undefined {
  const info = slotInfo(s, modes);
  const t = info.temperature;
  if (t === undefined) return undefined;
  const temps = modes.map((m) => m.temperature);
  const lo = Math.min(...temps);
  const hi = Math.max(...temps);
  const f = hi - lo < 0.5 ? 1 : (Math.min(hi, Math.max(lo, t)) - lo) / (hi - lo);
  return { c: cssColor(info.mode?.color) ?? "var(--glass-accent, var(--g-acc))", a: Math.round((0.12 + 0.88 * f) * 100) / 100 };
}

/** A block's look without its glass (another material, or before the glass draws): the glow it would bend. */
function fillCss(modes: ScheduleMode[], s: Slot): string {
  const g = glowOf(modes, s);
  if (!g) return "transparent";
  const p = Math.round(g.a * 100);
  return `radial-gradient(75% 120% at 50% 50%, color-mix(in srgb, ${g.c} ${p}%, transparent), color-mix(in srgb, ${g.c} ${Math.round(p * 0.45)}%, transparent))`;
}

/** The air between the days (px) – the blocks' glow reaches half of it. */
const ROW_GAP = 10;
/** vertical: the air between the days' columns */
const VCOL_GAP = 6;

const fmtT = (t: number, lang: string) => `${new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }).format(t)}°`;

class GlassSchedule extends GlassElement<ScheduleConfig> {
  static override parts = SCHEDULE_PARTS;
  static getConfigElement() {
    return cardEditor("scheduleSpec");
  }
  static getStubConfig() {
    return {};
  }

  private _items: ScheduleItem[] = [];
  private _weeks: Record<string, Week> = {};
  private _modes: Record<string, ScheduleMode[]> = {};
  private _targets: Record<string, string[]> = {};
  private _sel = 0;
  private _own = 21;
  /** a header in the pop-up shows the tabs and buttons */
  private _lentTo = false;
  /** the admin's panel: a new schedule, or the shown one's name, thermostats and delete */
  private _edit?: { create: boolean; name: string; targets: string[]; confirm?: boolean; busy?: boolean };
  private _loaded = false;
  private _loading = false;
  private _error = "";
  private _known = "";
  /** each schedule's weeks before its last changes – the Undo button */
  private _undo: Record<string, Week[]> = {};
  /** the week as it was when a finger came down (kept as an undo step when it changed something) */
  private _before?: Week;
  /** the block picked (tapped): its day and its slots */
  private _blk?: { day: number; from: number; to: number };
  /** a finger on the week: a tap, holding to paint, or the picked block's end / middle dragged */
  private _drag?: {
    kind: "tap" | "l" | "r" | "m" | "none";
    day: number;
    x0: number;
    /** where it went down along the hours (x, or y when vertical) */
    a0?: number;
    y0: number;
    slot: number;
    day0: Slot[];
    f0: number;
    t0: number;
    s: Slot;
    changed?: boolean;
  };
  /** The dragged block's edges as drawn (px from its day's start): on each half hour they snap
   *  to, they spring there – the neck to the neighbour stretching thin as the two pull apart (as
   *  drops parting), then melting back. */
  /** The drawn edges (target, current, speed) and, at each, how far the block has melted into a
   *  neighbour of its own mode it reached (fl/fr now, gl/gr where it goes: 0 apart, 1 one). */
  private _live?: { day: number; tl: number; tr: number; cl: number; cr: number; vl: number; vr: number; on: boolean; fl: number; fr: number; gl: number; gr: number };
  private _liveEls = new Set<HTMLElement>();
  private _raf = 0;
  private _save?: number;
  private _glass: LiquidController;
  private _under = new UnderCanvas();
  private _painted = "";
  private _tick?: number;

  constructor() {
    super();
    new LiquidController(this, ".frame");
    this._glass = new LiquidController(this, ".liq", undefined, undefined, () => this._under.canvas);
    // a dragged block's size changes each frame: its glass only, not all the week's
    this._glass.onlyResized = true;
  }

  protected watchedEntities() {
    return [];
  }

  /** The modes or the helpers shown changed (the editor): the schedules read again with them. */
  private _cfgKey?: string;
  protected override validateConfig(c: ScheduleConfig) {
    const key = JSON.stringify([c.modes ?? null, c.schedules ?? null]);
    if (this._cfgKey !== undefined && key !== this._cfgKey) queueMicrotask(() => this._hass && this._load());
    this._cfgKey = key;
    return c;
  }

  private get _baseModes(): ScheduleMode[] {
    const own = this._config?.modes?.filter((m) => m?.id);
    return own?.length ? own.map((m) => ({ ...m, temperature: Number(m.temperature) || 20 })) : DEFAULT_MODES.map((m) => ({ ...m, name: tr(m.name) }));
  }

  /** The config's modes with the temperatures this schedule's blocks carry (each schedule its own). */
  private _modesOf(item: ScheduleItem): ScheduleMode[] {
    const temps: Record<string, number> = {};
    for (const d of DAYS)
      for (const b of item[d] ?? []) {
        const t = Number(b.data?.temperature);
        if (typeof b.data?.mode === "string" && Number.isFinite(t)) temps[b.data.mode] ??= t;
      }
    return this._baseModes.map((m) => (temps[m.id] !== undefined ? { ...m, temperature: temps[m.id] } : m));
  }

  private async _load() {
    const hass = this._hass;
    if (!hass || this._loading) return;
    this._loading = true;
    try {
      const all = await listSchedules(hass);
      const extra = new Set((this._config?.schedules ?? []).map((e) => String(e).replace(/^schedule\./, "")));
      const items = all.filter((s) => managedNumber(s.id) !== undefined || extra.has(s.id)).sort((a, b) => (managedNumber(a.id) ?? 1e6) - (managedNumber(b.id) ?? 1e6));
      this._items = items;
      for (const it of items) {
        const modes = this._modesOf(it);
        this._modes[it.id] = modes;
        if (!this._drag) this._weeks[it.id] = toWeek(it, modes);
      }
      this._error = "";
      await Promise.all(items.filter((it) => managedNumber(it.id) !== undefined).map(async (it) => (this._targets[it.id] = await scheduleTargets(hass, it.id))));
    } catch (e) {
      this._error = (e as { message?: string })?.message ?? String(e);
    } finally {
      this._loading = false;
      this._loaded = true;
      if (this._sel >= this._items.length) this._sel = Math.max(0, this._items.length - 1);
      this.requestUpdate();
    }
  }

  protected override hassChanged(hass: HomeAssistant) {
    // a schedule made, changed or removed elsewhere (or by another card): read them again
    const key = Object.keys(hass.states)
      .filter((id) => id.startsWith("schedule."))
      .map((id) => `${id}@${hass.states[id].last_updated}`)
      .join("|");
    if (key !== this._known || !this._loaded) {
      this._known = key;
      if (!this._save && !this._drag) this._load();
    }
  }

  override connectedCallback() {
    super.connectedCallback();
    this._tick = window.setInterval(() => this.requestUpdate(), 60000);
    this.addEventListener("glass-header-change", this._headerChange);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this._hoursRo?.disconnect();
    this._hoursRo = undefined;
    this._hoursEl = undefined;
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = 0;
    this._live = undefined;
    clearInterval(this._tick);
    this.removeEventListener("glass-header-change", this._headerChange);
    returnHeader(this);
    this._lentTo = false;
  }

  private _headerChange = () => {
    const has = this._config?.controls_in_header !== false && hasHeader(this);
    if (has !== this._lentTo) {
      this._lentTo = has;
      this.requestUpdate();
    }
  };

  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    this.toggleAttribute("no-tab-anim", this._config?.animate_tabs === false);
    if (this._edit) {
      this._settingsEl?.toggleAttribute("dark", this.hasAttribute("dark"));
      this._settingsEl?.requestUpdate();
    }
    const tabs = this.shadowRoot?.querySelector<HTMLElement>(".tabs");
    const on = tabs?.querySelector<HTMLElement>(".tab.on");
    if (tabs && on) {
      tabs.style.setProperty("--kx", `${on.offsetLeft}px`);
      tabs.style.setProperty("--kw", `${on.offsetWidth}px`);
    }
    this._placeBar();
    this._todayInView();
    this._watchHours();
    this._measureSlots();
    // the tabs and buttons in the pop-up's header (when it has one, unless kept on the card)
    const up = !!this._config && this._config.controls_in_header !== false;
    if (!up) returnHeader(this);
    const lent = up ? lendHeader({ owner: this, items: () => this._controls() }) : false;
    if (lent !== this._lentTo) {
      this._lentTo = lent;
      this.requestUpdate();
    } else if (lent) refreshHeaders(this);
    // the glow under the blocks: not while one springs (all the week's glass with it each frame)
    if (!this._live) requestAnimationFrame(() => this._paintUnder());
  }

  /** The picked block's bar: under it (above it in the week's lower half), kept inside the card. */
  private _placeBar() {
    const bar = this.shadowRoot?.querySelector<HTMLElement>(".selbar");
    const run = this.shadowRoot?.querySelector<HTMLElement>(".run.sel");
    const frame = this.shadowRoot?.querySelector<HTMLElement>(".frame");
    if (!bar || !run || !frame) return;
    const f = frame.getBoundingClientRect();
    const r = run.getBoundingClientRect();
    const bw = bar.offsetWidth;
    const bh = bar.offsetHeight;
    const left = Math.min(f.width - bw - 12, Math.max(12, r.left - f.left + r.width / 2 - bw / 2));
    const below = r.bottom - f.top + 8;
    const above = r.top - f.top - bh - 8;
    // a tall block (vertical): beside neither end – over its middle, kept in the card
    const top = below + bh <= f.height - 8 ? below : above >= 8 ? above : Math.max(8, Math.min(f.height - bh - 8, r.top - f.top + r.height / 2 - bh / 2));
    bar.style.left = `${left}px`;
    bar.style.top = `${top}px`;
  }

  /** What the tabs' glass bends: the card's own colour. */
  /** `live`: while blocks are dragged – the glow follows them, the glass over it drawn anew by the
   *  drag itself (only the moved blocks'), not all of it. */
  private _paintUnder(live = false) {
    const frame = this.shadowRoot?.querySelector<HTMLElement>(".frame");
    if (!frame) return;
    // by night the card's tint lies over the dark wallpaper, not over white
    const night = this.groundDark;
    // (a background of its own is what the card shows, day or night)
    const col = night && !this.hasAttribute("card-ink") ? nightSurface(frame) : surfaceColor(frame);
    const runs = [...frame.querySelectorAll<HTMLElement>(".run.liq[data-glow]")];
    this._ink(frame, col, runs);
    const rects = runs.map((r) => r.getBoundingClientRect());
    const key = `${frame.offsetWidth}x${frame.offsetHeight}|${col}|${themeKey(this)}|${runs.map((r, i) => `${r.dataset.glow}/${r.dataset.a}@${Math.round(rects[i].left)},${Math.round(rects[i].top)},${Math.round(rects[i].width)}`).join(";")}`;
    if (key === this._painted) return;
    this._painted = key;
    // under each block's glass a glow of its colour (the accent, as strong as the mode is warm): full in the middle, fading towards its ends
    // and kept to its own cell – the glass's edge never bends the next block's colour
    // by night a neon: the accent more saturated and brighter on the dark
    const neon = (c: number[]) => {
      const [r, g, b] = c.map((v) => v / 255);
      const mx = Math.max(r, g, b);
      const mn = Math.min(r, g, b);
      let l = (mx + mn) / 2;
      let s = mx === mn ? 0 : (mx - mn) / (1 - Math.abs(2 * l - 1));
      const h = mx === mn ? 0 : mx === r ? ((g - b) / (mx - mn) + 6) % 6 : mx === g ? (b - r) / (mx - mn) + 2 : (r - g) / (mx - mn) + 4;
      s = Math.min(1, s * 1.5 + 0.15);
      l = Math.min(0.62, l * 1.1 + 0.06);
      const q = (1 - Math.abs(2 * l - 1)) * s;
      const x = q * (1 - Math.abs((h % 2) - 1));
      const m = l - q / 2;
      const [r1, g1, b1] = h < 1 ? [q, x, 0] : h < 2 ? [x, q, 0] : h < 3 ? [0, q, x] : h < 4 ? [0, x, q] : h < 5 ? [x, 0, q] : [q, 0, x];
      return [r1, g1, b1].map((v) => Math.round((v + m) * 255));
    };
    const days = this._scrolls ? frame.querySelector<HTMLElement>(".days")?.getBoundingClientRect() : undefined;
    const glows = (g: CanvasRenderingContext2D, box: DOMRect, k: number) => {
      // scrolled days: the glow only where they show (never under the hours beside them)
      g.save();
      if (days) {
        g.beginPath();
        g.rect((days.left - box.left) * k, 0, days.width * k, box.height * k);
        g.clip();
      }
      runs.forEach((el, i) => {
        const r = rects[i];
        const raw = (resolveColor(el, el.dataset.glow!) ?? "").match(/[\d.]+/g)?.slice(0, 3).map(Number);
        if (!raw) return;
        const rgb = (night ? neon(raw) : raw).join(",");
        const a = Math.min(1, (Number(el.dataset.a) || 1) * (night ? 1.25 : 1));
        const c = `rgba(${rgb}, ${a})`;
        const x0 = (r.left - box.left) * k;
        const y0 = (r.top - box.top) * k;
        const w = r.width * k;
        const h = r.height * k;
        // across only to the middle of the air between the days: never into the next day's blocks
        // (vertical: the days side by side, so the glow spreads sideways)
        const v = this._vert;
        const bleed = ((v ? VCOL_GAP : ROW_GAP) / 2) * k;
        const cx = x0 + w / 2;
        const cy = y0 + h / 2;
        const ry = v ? Math.max(h / 2 + w * 0.2, w / 2 + bleed) : h / 2 + bleed;
        const rx = v ? w / 2 + bleed : Math.max(w / 2 + h * 0.2, ry);
        g.save();
        g.beginPath();
        if (v) g.rect(x0 - bleed, y0, w + bleed * 2, h);
        else g.rect(x0, y0 - bleed, w, h + bleed * 2);
        g.clip();
        g.translate(cx, cy);
        const rr = Math.min(rx, ry);
        g.scale(rx / rr, ry / rr);
        const grad = g.createRadialGradient(0, 0, 0, 0, 0, rr);
        grad.addColorStop(0, c);
        grad.addColorStop(0.7, c);
        grad.addColorStop(1, `rgba(${rgb}, ${a * 0.45})`);
        g.fillStyle = grad;
        g.fillRect(-rr * 2, -rr * 2, rr * 4, rr * 4);
        g.restore();
      });
      g.restore();
    };
    if (this._under.paint(frame, [col], [], runs.length ? glows : undefined) && !live) this._glass.refresh();
  }

  /** Each block's words – and the now line over its block – light or dark: whichever stands out
   *  more from the colour under the glass there (the glow of its mode over the card). */
  private _inkCache = new Map<string, number[] | undefined>();
  private _ink(frame: HTMLElement, col: string, runs: HTMLElement[]) {
    const num = (c?: string) => c?.match(/[\d.]+/g)?.slice(0, 3).map(Number);
    const bg = num(col) ?? [244, 244, 246];
    const lum = (c: number[]) => {
      const [r, g, b] = c.map((v) => {
        const x = v / 255;
        return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    // white or the dark words (#1c1c1e): the higher contrast
    const ink = (c: number[]) => {
      const L = lum(c);
      return 1.05 / (L + 0.05) >= (L + 0.05) / (lum([28, 28, 30]) + 0.05) ? "l" : "d";
    };
    const under = new Map<HTMLElement, string>();
    for (const el of runs) {
      // (with the theme: its colours keep their names when it changes)
      const css = el.dataset.glow!;
      const key = `${css}|${themeKey(this)}`;
      if (!this._inkCache.has(key)) this._inkCache.set(key, num(resolveColor(el, css)));
      const rgb = this._inkCache.get(key);
      const a = Number(el.dataset.a) || 1;
      const c = rgb ? bg.map((v, i) => rgb[i] * a + v * (1 - a)) : bg;
      const k = ink(c);
      if (el.dataset.ink !== k) el.dataset.ink = k;
      under.set(el, k);
    }
    const now = frame.querySelector<HTMLElement>(".now");
    if (now) {
      const nb = now.getBoundingClientRect();
      const v = this._vert;
      const x = (v ? nb.top : nb.left) + (parseFloat(now.style.getPropertyValue("--x")) / 100) * (v ? nb.height : nb.width);
      const run = [...(now.parentElement?.querySelectorAll<HTMLElement>(".run") ?? [])].find((r) => {
        const b = r.getBoundingClientRect();
        return v ? x >= b.top && x < b.bottom : x >= b.left && x < b.right;
      });
      const k = (run && under.get(run)) ?? ink(bg);
      if (now.dataset.ink !== k) now.dataset.ink = k;
    }
  }

  /** vertical: the days in view – fewer than 7 show a little of the next one too, the rest scroll */
  private get _visDays() {
    const n = Math.round(Number(this._config?.visible_days) || 7);
    const k = Math.min(7, Math.max(1, n));
    const peek = Math.min(90, Math.max(0, Number(this._config?.peek_day ?? 35) || 0)) / 100;
    return k >= 7 ? 7 : k + peek;
  }
  private get _scrolls() {
    return this._vert && this._visDays < 7;
  }
  /** the days scrolled: the glow under the blocks (and the glass over it) follows */
  private _onDaysScroll = () => {
    this._placeBar();
    this._paintUnder();
  };
  /** once a schedule is shown: today in view (a Saturday scrolled to) */
  private _shownDay?: string;
  private _todayInView() {
    if (!this._scrolls) return;
    const box = this.shadowRoot?.querySelector<HTMLElement>(".days");
    const key = this._item?.id;
    if (!box || !key || this._shownDay === key) return;
    this._shownDay = key;
    const today = (new Date().getDay() + 6) % 7;
    const col = box.querySelectorAll<HTMLElement>(".track")[today];
    if (col && col.offsetLeft + col.offsetWidth > box.clientWidth) box.scrollLeft = col.offsetLeft + col.offsetWidth - box.clientWidth;
  }

  /** vertical: every hour named when they fit (13 px an hour), else every 2nd, 3rd, 4th, 6th */
  private _hourStep = 1;
  private _hoursRo?: ResizeObserver;
  private _hoursEl?: HTMLElement;
  private _watchHours() {
    const el = (this._vert ? this.shadowRoot?.querySelector<HTMLElement>(".week.vert .hours") : undefined) ?? undefined;
    if (el === this._hoursEl) return;
    this._hoursRo?.disconnect();
    this._hoursRo = undefined;
    this._hoursEl = el;
    if (!el) return;
    this._hoursRo = new ResizeObserver(() => {
      const per = el.getBoundingClientRect().height / 24;
      const step = [1, 2, 3, 4, 6, 12].find((k) => k * per >= 13) ?? 12;
      if (step !== this._hourStep) {
        this._hourStep = step;
        this.requestUpdate();
      }
    });
    this._hoursRo.observe(el);
  }

  /** a block's size along the hours per half hour, and across (px, from the last layout) */
  private _slotPx = 0;
  private _thickPx = 0;
  /** a neck's melt beside a block `span` half hours long: 19 px – a short block melts into both neighbours
   *  the same, a half hour one squeezed between them like a neck of its own */
  private _neckK(_span: number) {
    return 19;
  }
  private _measureSlots() {
    const tr = this.shadowRoot?.querySelector<HTMLElement>(".track");
    if (!tr) return;
    const r = tr.getBoundingClientRect();
    const slot = (this._vert ? r.height : r.width) / SLOTS;
    const thick = this._vert ? r.width : r.height;
    if (Math.abs(slot - this._slotPx) > 0.3 || Math.abs(thick - this._thickPx) > 0.5) {
      this._slotPx = slot;
      this._thickPx = thick;
      // the necks' melt changes with it: their glass drawn anew
      this._painted = "";
      this.requestUpdate();
    }
  }

  /** the days across, the hours down */
  private get _vert() {
    return this._config?.orientation === "vertical";
  }
  /** a pointer's place along the hours */
  private _along(e: PointerEvent) {
    return this._vert ? e.clientY : e.clientX;
  }

  private get _admin() {
    return !!this._hass?.user?.is_admin;
  }

  private get _item(): ScheduleItem | undefined {
    return this._items[this._sel];
  }

  // ---- the blocks: tap one to pick it, drag its ends or itself (snapping to half hours); hold to paint ----

  /** Where the pointer is: its day and its place in slots (fractional), the slot's width. */
  private _pos(e: PointerEvent): { day: number; x: number; w: number; h: number } | undefined {
    const rows = [...(this.shadowRoot?.querySelectorAll<HTMLElement>(".track") ?? [])];
    if (!rows.length) return undefined;
    const r0 = rows[0].getBoundingClientRect();
    const v = this._vert;
    const w = (v ? r0.height : r0.width) / SLOTS;
    let day = this._drag?.day ?? -1;
    let best = Infinity;
    // the day: the row (vertical: the column) nearest across the hours
    const c = v ? e.clientX : e.clientY;
    rows.forEach((row, i) => {
      const r = row.getBoundingClientRect();
      const [a, b] = v ? [r.left, r.right] : [r.top, r.bottom];
      const d = c < a ? a - c : c > b ? c - b : 0;
      if (d < best && d <= (v ? 4 : 14)) {
        best = d;
        day = i;
      }
    });
    if (day < 0) return undefined;
    return { day, x: (this._along(e) - (v ? r0.top : r0.left)) / w, w, h: v ? r0.width : r0.height };
  }

  /** The run of the same mode around a slot. */
  private static _runAt(day: Slot[], i: number): { from: number; to: number } {
    let from = i;
    let to = i + 1;
    while (from > 0 && day[from - 1] === day[i]) from--;
    while (to < SLOTS && day[to] === day[i]) to++;
    return { from, to };
  }

  private _snap(): Week {
    return this._weeks[this._item!.id].map((d) => [...d]);
  }

  private _pushUndo(w: Week) {
    const id = this._item!.id;
    (this._undo[id] ??= []).push(w);
    if (this._undo[id].length > 30) this._undo[id].shift();
  }

  private _doUndo() {
    const it = this._item;
    const w = it && this._undo[it.id]?.pop();
    if (!it || !w) return;
    haptic("medium");
    this._weeks[it.id] = w;
    this._blk = undefined;
    this.requestUpdate();
    this._queueSave();
  }

  private _down = (e: PointerEvent) => {
    const it = this._item;
    if (!it || !this._admin || this._edit) return;
    const p = this._pos(e);
    if (!p) return;
    this._before = this._snap();
    const slot = Math.min(SLOTS - 1, Math.max(0, Math.floor(p.x)));
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const day0 = [...this._weeks[it.id][p.day]];
    const b = this._blk;
    const base = { day: p.day, x0: e.clientX, y0: e.clientY, a0: this._along(e), slot, day0, f0: 0, t0: 0, s: day0[slot] };
    if (b && b.day === p.day) {
      // the picked block: its rounded ends (their grips in the middle of the round, a finger's
      // width around them, a little past the end too) resize it, its middle moves it
      const px = p.x * p.w;
      const x0 = b.from * p.w;
      const x1 = b.to * p.w;
      const cap = Math.min(p.h / 2, (x1 - x0) / 4) + 3;
      const grab = 14;
      const onL = px >= x0 - grab && px <= x0 + cap + grab;
      const onR = px <= x1 + grab && px >= x1 - cap - grab;
      const kind = onL && onR ? (px - x0 <= x1 - px ? "l" : "r") : onL ? "l" : onR ? "r" : slot >= b.from && slot < b.to ? "m" : undefined;
      if (kind) {
        this._drag = { ...base, kind, f0: b.from, t0: b.to, s: day0[b.from] };
        this._liveStart(p.day, b.from * p.w, b.to * p.w);
        this.requestUpdate();
        return;
      }
    }
    // elsewhere: a tap picks the block there, a drag moves it – nothing changes by a tap
    this._drag = { ...base, kind: "tap" };
  };

  private _move = (e: PointerEvent) => {
    const d = this._drag;
    if (!d) return;
    const p = this._pos(e);
    if (d.kind === "tap") {
      if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 8) return;
      if (!d.s) {
        d.kind = "none";
        return;
      }
      // dragged straight away: that block, moved
      const r = GlassSchedule._runAt(d.day0, d.slot);
      this._blk = { day: d.day, ...r };
      Object.assign(d, { kind: "m", f0: r.from, t0: r.to });
      if (p) this._liveStart(d.day, r.from * p.w, r.to * p.w);
    }
    if (!p) return;
    if (d.kind === "l" || d.kind === "r" || d.kind === "m") {
      this._reshape(d, p.x, (this._along(e) - (d.a0 ?? d.x0)) / p.w);
      // the edges spring to the half hours they snapped to
      const L = this._live;
      const b = this._blk;
      if (L && b) {
        L.tl = b.from * p.w;
        L.tr = b.to * p.w;
        this._liveRun();
      }
    }
  };

  private _liveStart(day: number, l: number, r: number) {
    this._live = { day, tl: l, tr: r, cl: l, cr: r, vl: 0, vr: 0, on: true, fl: 0, fr: 0, gl: 0, gr: 0 };
  }

  private _liveRun() {
    this._raf ||= requestAnimationFrame(this._spring);
  }

  /** A frame of the dragged edges' spring: a little behind the finger, a little past it, then still. */
  private _spring = () => {
    this._raf = 0;
    const L = this._live;
    if (!L) return;
    // held still (animations off): the edges straight where they go, no spring, no melting
    if (!canMove(this) || this._config?.animate_drag === false) {
      Object.assign(L, { cl: L.tl, cr: L.tr, vl: 0, vr: 0, fl: L.gl, fr: L.gr });
    }
    // stiff: on the half hour within a few frames, a short overshoot – snappy
    L.vl = L.vl * 0.45 + (L.tl - L.cl) * 0.5;
    L.vr = L.vr * 0.45 + (L.tr - L.cr) * 0.5;
    L.cl += L.vl;
    L.cr += L.vr;
    L.fl += (L.gl - L.fl) * 0.35;
    L.fr += (L.gr - L.fr) * 0.35;
    const still =
      !L.on && Math.abs(L.tl - L.cl) < 0.3 && Math.abs(L.tr - L.cr) < 0.3 && Math.abs(L.vl) < 0.3 && Math.abs(L.vr) < 0.3 && Math.abs(L.gl - L.fl) < 0.02 && Math.abs(L.gr - L.fr) < 0.02;
    if (still) {
      this._live = undefined;
      this._liveApply();
      return;
    }
    this._liveApply();
    this._raf = requestAnimationFrame(this._spring);
  };

  /** The drawn edges onto the block (and the neighbours its glass touches): margins off its half hours. */
  private _liveApply() {
    const L = this._live;
    const b = this._blk;
    const set = new Set<HTMLElement>();
    const track = L && b ? this.shadowRoot?.querySelectorAll<HTMLElement>(".track")[L.day] : undefined;
    const sel = track?.querySelector<HTMLElement>(".run.sel");
    if (L && b && track && sel) {
      const v = this._vert;
      const w = (v ? track.getBoundingClientRect().height : track.getBoundingClientRect().width) / SLOTS;
      const l = b.from * w;
      const r = b.to * w;
      // vertical: its top and bottom (its 2 px of air kept)
      const [mL, mR] = v ? ["margin-top", "margin-bottom"] : ["margin-left", "margin-right"];
      sel.style.setProperty(mL, `${L.cl - l}px`);
      sel.style.setProperty(mR, `${r - L.cr}px`);
      set.add(sel);
      // the neck at a moving edge: the two glasses pulled apart by its speed, the neck between
      // them longer and thinner – back as it stops
      // reached a block of its own mode (the one between squeezed out): the two melt into one –
      // their ends run on past the seam, the round gone, one glass
      const R = (v ? sel.getBoundingClientRect().width : sel.getBoundingClientRect().height) / 2;
      const neck = (a: HTMLElement, sideA: "left" | "right", bEl: HTMLElement, sideB: "left" | "right", v: number, f: number) => {
        const e = Math.min(14, Math.abs(v) * 1.4) * (1 - f);
        const inset = `${(3 + e / 2) * (1 - f) - R * f}`;
        const base = parseFloat(getComputedStyle(a).getPropertyValue(sideA === "left" ? "--neck-kl" : "--neck-kr")) || 19;
        const k = `${base + e * 1.15}`;
        a.style.setProperty(`--glass-liquid-shape-${sideA}`, inset);
        bEl.style.setProperty(`--glass-liquid-shape-${sideB}`, inset);
        // each neck its own melt: the end not dragged keeps its own
        a.style.setProperty(sideA === "left" ? "--glass-liquid-neck-k" : "--glass-liquid-neck-k-right", k);
        bEl.style.setProperty(sideB === "left" ? "--glass-liquid-neck-k" : "--glass-liquid-neck-k-right", k);
      };
      L.gl = L.gr = 0;
      const prev = sel.previousElementSibling as HTMLElement | null;
      if (prev?.classList.contains("run") && Number(sel.style.getPropertyValue("--neck-l")) > 0) {
        prev.style.setProperty(mR, `${l - L.cl}px`);
        L.gl = prev.dataset.s === sel.dataset.s ? 1 : 0;
        neck(sel, "left", prev, "right", L.vl, L.fl);
        set.add(prev);
      }
      const next = sel.nextElementSibling as HTMLElement | null;
      if (next?.classList.contains("run") && Number(sel.style.getPropertyValue("--neck-r")) > 0) {
        next.style.setProperty(mL, `${L.cr - r}px`);
        L.gr = next.dataset.s === sel.dataset.s ? 1 : 0;
        neck(sel, "right", next, "left", L.vr, L.fr);
        set.add(next);
      }
      // the glass beside each neighbour drawn from its width as it is now (each draws the other's
      // half of their neck from it): the moved ones and theirs beside them
      const W = (e: Element) => Math.max(1, v ? e.getBoundingClientRect().height : e.getBoundingClientRect().width);
      const joined = (e: HTMLElement | null, v: "l" | "r") => (e && Number(e.style.getPropertyValue(`--neck-${v}`)) > 0 ? e : null);
      for (const el of [...set]) {
        const p = joined(el, "l") && (el.previousElementSibling as HTMLElement | null);
        const n = joined(el, "r") && (el.nextElementSibling as HTMLElement | null);
        if (p && !set.has(p)) set.add(p);
        if (n && !set.has(n)) set.add(n);
      }
      for (const el of set) {
        const p = joined(el, "l") && el.previousElementSibling;
        const n = joined(el, "r") && el.nextElementSibling;
        if (p) el.style.setProperty("--glass-liquid-neck-left", Math.min(60, W(p) / W(el)).toFixed(4));
        if (n) el.style.setProperty("--glass-liquid-neck-right", Math.min(60, W(n) / W(el)).toFixed(4));
      }
    }
    for (const el of this._liveEls) {
      if (set.has(el)) continue;
      for (const k of ["margin-left", "margin-right", "margin-top", "margin-bottom", "--glass-liquid-shape-left", "--glass-liquid-shape-right", "--glass-liquid-neck-k", "--glass-liquid-neck-k-right", "--glass-liquid-neck-left", "--glass-liquid-neck-right"]) el.style.removeProperty(k);
    }
    // the time axis rides with the drawn edges
    if (L) {
      const ax = this.shadowRoot?.querySelector<HTMLElement>(".axis");
      const side = this._vert ? "top" : "left";
      ax?.querySelector<HTMLElement>(".ax.l")?.style.setProperty(side, `${L.cl}px`);
      ax?.querySelector<HTMLElement>(".ax.r")?.style.setProperty(side, `${L.cr}px`);
    }
    const gone = [...this._liveEls].filter((el) => !set.has(el));
    this._liveEls = set;
    // each block's colour under it spreads with it as it grows or shrinks – before its glass is drawn
    if (L) this._paintUnder(true);
    // the necks' shape changed with no change of size: their glass drawn anew – theirs only
    this._glass.renderOnly([...set, ...gone]);
    // settled: the glow under the blocks follows (held while they moved)
    if (!L) {
      this._painted = "";
      this._paintUnder();
    }
  }

  /** The picked block resized or moved: the neighbour it leaves takes the time back, the one it covers gives it. */
  private _reshape(d: NonNullable<GlassSchedule["_drag"]>, x: number, dx: number) {
    const week = this._weeks[this._item!.id];
    const { day0, f0, t0, s } = d;
    const left = f0 > 0 ? day0[f0 - 1] : "";
    const right = t0 < SLOTS ? day0[t0] : "";
    const arr = [...day0];
    let from = f0;
    let to = t0;
    if (d.kind === "l") {
      from = Math.min(t0 - 1, Math.max(0, Math.round(x)));
      for (let i = Math.min(from, f0); i < Math.max(from, f0); i++) arr[i] = from < f0 ? s : left;
    } else if (d.kind === "r") {
      to = Math.max(f0 + 1, Math.min(SLOTS, Math.round(x)));
      for (let i = Math.min(to, t0); i < Math.max(to, t0); i++) arr[i] = to > t0 ? s : right;
    } else {
      const k = Math.max(-f0, Math.min(SLOTS - t0, Math.round(dx)));
      from = f0 + k;
      to = t0 + k;
      if (k) for (let i = f0; i < t0; i++) arr[i] = k > 0 ? left : right;
      for (let i = from; i < to; i++) arr[i] = s;
    }
    const b = this._blk;
    if (b && b.from === from && b.to === to) return;
    week[d.day] = arr;
    this._blk = { day: d.day, from, to };
    d.changed = true;
    haptic("selection");
    this.requestUpdate();
  }

  private _up = () => {
    const d = this._drag;
    if (!d) return;
    this._drag = undefined;
    if (d.kind === "tap") {
      // a tap: the block there picked (again: let go), an empty hour or the picked one's outside lets it go
      const b = this._blk;
      const same = b && b.day === d.day && d.slot >= b.from && d.slot < b.to;
      this._blk = !d.s || same ? undefined : { day: d.day, ...GlassSchedule._runAt(d.day0, d.slot) };
      if (this._blk) haptic("light");
    } else if (d.changed) {
      if (this._before) this._pushUndo(this._before);
      // after the change: the block as it now is (merged with a neighbour of its mode)
      const b = this._blk;
      if (b) this._blk = { day: b.day, ...GlassSchedule._runAt(this._weeks[this._item!.id][b.day], b.from) };
      this._queueSave();
    }
    // the drawn edges settle on the half hours (a side merged into a neighbour of its mode: at once)
    const L = this._live;
    const nb = this._blk;
    const track = L ? this.shadowRoot?.querySelectorAll<HTMLElement>(".track")[L.day] : undefined;
    if (L && nb && track && d.kind !== "tap") {
      const w = (this._vert ? track.getBoundingClientRect().height : track.getBoundingClientRect().width) / SLOTS;
      L.on = false;
      // merged into one: nothing left to melt
      L.fl = L.fr = L.gl = L.gr = 0;
      L.tl = nb.from * w;
      L.tr = nb.to * w;
      if (Math.abs(L.tl - L.cl) > w * 1.5) L.cl = L.tl;
      if (Math.abs(L.tr - L.cr) > w * 1.5) L.cr = L.tr;
      this._liveRun();
    } else {
      this._live = undefined;
      this._liveApply();
    }
    this.requestUpdate();
  };

  /** The picked block given a mode, its own temperature, or none. */
  private _setBlock(slot: Slot) {
    const b = this._blk;
    const it = this._item;
    if (!b || !it) return;
    haptic("selection");
    this._pushUndo(this._snap());
    const day = this._weeks[it.id][b.day];
    for (let i = b.from; i < b.to; i++) day[i] = slot;
    this._blk = slot ? { day: b.day, ...GlassSchedule._runAt(day, b.from) } : undefined;
    this.requestUpdate();
    this._queueSave();
  }

  private _queueSave() {
    clearTimeout(this._save);
    this._save = window.setTimeout(() => this._write(), 500);
  }

  private async _write() {
    const it = this._item;
    const hass = this._hass;
    this._save = undefined;
    if (!it || !hass) return;
    try {
      const saved = await saveWeek(hass, it, this._weeks[it.id], this._modes[it.id]);
      if (saved?.id) this._items = this._items.map((x) => (x.id === saved.id ? saved : x));
      this._error = "";
    } catch (e) {
      this._error = tr("Couldn't save the schedule: {e}", { e: (e as { message?: string })?.message ?? String(e) });
    }
    this.requestUpdate();
  }

  // ---- the modes' temperatures (the settings panel) ------------------------------------------

  private _modeTemp(id: string, d: number, e: Event) {
    e.stopPropagation();
    const it = this._item;
    if (!it) return;
    haptic("selection");
    this._modes[it.id] = this._modes[it.id].map((m) => (m.id === id ? { ...m, temperature: Math.min(30, Math.max(5, Math.round((m.temperature + d) * 2) / 2)) } : m));
    this.requestUpdate();
    this._queueSave();
  }

  // ---- the admin's panel -------------------------------------------------------------------

  private _openEdit(create: boolean) {
    const it = this._item;
    haptic("light");
    this._blk = undefined;
    this._edit = create ? { create, name: "", targets: [] } : { create, name: it?.name ?? "", targets: [...(this._targets[it?.id ?? ""] ?? [])] };
    this.requestUpdate();
    // in the card's sidebar, as the other cards' settings: the week stays in view beside it
    const el = (this._settingsEl ??= document.createElement("glass-schedule-settings") as ScheduleSettings);
    el.card = this;
    el.toggleAttribute("dark", this.hasAttribute("dark"));
    el.requestUpdate();
    this.openSidebar({ title: create ? tr("New schedule") : tr("Schedule settings"), el });
  }

  /** The settings' sidebar (made once, kept in step with the card). */
  private _settingsEl?: ScheduleSettings;

  /** Its settings done or let go: the sidebar closes. */
  private _closeEdit() {
    this._edit = undefined;
    this.closeSidebar();
    this.requestUpdate();
  }

  /** The sidebar closed (its ×, a tap beside it): the settings let go unsaved. */
  protected override sidebarClosed() {
    super.sidebarClosed();
    if (this._edit && !this._edit.busy) {
      this._edit = undefined;
      this.requestUpdate();
    }
  }

  private _toggleTarget(id: string) {
    const ed = this._edit!;
    ed.targets = ed.targets.includes(id) ? ed.targets.filter((t) => t !== id) : [...ed.targets, id];
    haptic("selection");
    this.requestUpdate();
  }

  private async _saveEdit() {
    const ed = this._edit;
    const hass = this._hass;
    if (!ed || !hass || ed.busy) return;
    ed.busy = true;
    this.requestUpdate();
    try {
      if (ed.create) {
        const cur = this._item;
        const week = cur ? this._weeks[cur.id].map((d) => [...d]) : typicalWeek();
        const modes = cur ? this._modes[cur.id] : this._baseModes;
        const made = await createSchedule(hass, { name: ed.name.trim() || tr("Schedule"), targets: ed.targets, week, modes });
        this._known = "";
        await this._load();
        this._sel = Math.max(0, this._items.findIndex((x) => x.id === made.id));
      } else if (this._item) {
        let it = this._item;
        if (ed.name.trim() && ed.name.trim() !== it.name) it = await renameSchedule(hass, it, ed.name.trim());
        if (managedNumber(it.id) !== undefined) await setScheduleTargets(hass, it, ed.targets);
        await this._load();
      }
      this._closeEdit();
    } catch (e) {
      ed.busy = false;
      this._error = (e as { message?: string })?.message ?? String(e);
    }
    this.requestUpdate();
    this._settingsEl?.requestUpdate();
  }

  private async _delete() {
    const ed = this._edit;
    const it = this._item;
    const hass = this._hass;
    if (!ed || !it || !hass) return;
    if (!ed.confirm) {
      ed.confirm = true;
      haptic("medium");
      this.requestUpdate();
      return;
    }
    ed.busy = true;
    this.requestUpdate();
    await deleteSchedule(hass, it.id);
    delete this._weeks[it.id];
    delete this._modes[it.id];
    delete this._targets[it.id];
    this._closeEdit();
    this._sel = Math.max(0, this._sel - 1);
    await this._load();
  }

  // ---- render ------------------------------------------------------------------------------

  /** The controls over the week: its schedules (tabs), undo, settings, a new one – lent to the pop-up's header when there is one. */
  private _controls(): HeaderItem[] {
    const it = this._item;
    const look = { glass: this._config?.tabs_glass, color: this._config?.tabs_color };
    const out: HeaderItem[] = [];
    if (this._items.length > 1)
      this._items.forEach((x, i) =>
        out.push({
          id: `tab-${x.id}`,
          name: x.name,
          tab: true,
          ...look,
          on: i === this._sel,
          act: () => {
            if (i === this._sel) return;
            this._sel = i;
            if (this._edit) this._closeEdit();
            this._blk = undefined;
            this.requestUpdate();
          },
        }),
      );
    if (!this._admin) return out;
    if (it && this._undo[it.id]?.length) out.push({ ...look, id: "undo", icon: "mdi:undo", title: tr("Undo"), act: () => this._doUndo() });
    if (it) out.push({ ...look, id: "settings", icon: "mdi:tune-variant", title: tr("Schedule settings"), act: () => (this._edit && !this._edit.create ? this._closeEdit() : this._openEdit(false)) });
    out.push({ ...look, id: "new", icon: "mdi:plus", title: tr("New schedule"), act: () => this._openEdit(true) });
    return out;
  }

  protected override render() {
    const c = this._config;
    const hass = this._hass;
    if (!c || !hass) return nothing;
    const lang = language(hass);
    const it = this._item;
    const week = it ? this._weeks[it.id] : undefined;
    const modes = it ? this._modes[it.id] : this._baseModes;
    const admin = this._admin;
    const tabM = act(liqPart(c.tabs_glass, c.tabs_color), c, "tabs");
    const barM = act(liqPart(c.bars_glass), c, "bars");

    const now = new Date();
    const today = (now.getDay() + 6) % 7;
    const nowH = now.getHours() + now.getMinutes() / 60;
    const dayName = (i: number) => new Intl.DateTimeFormat(lang, { weekday: "short" }).format(new Date(2024, 0, 1 + i));
    const label = (s: Slot) => {
      const i = slotInfo(s, modes);
      return { name: i.mode?.name, t: i.temperature !== undefined ? fmtT(i.temperature, lang) : "" };
    };
    // now: the block this half hour, until when
    let sub = "";
    if (week) {
      const i = Math.floor(nowH * 2);
      const s = week[today][i];
      let e = i + 1;
      while (e < SLOTS && week[today][e] === s) e++;
      const l = label(s);
      sub = s ? tr("Now {mode} · until {time}", { mode: [l.name, l.t].filter(Boolean).join(" "), time: slotTime(e) }) : tr("Now nothing scheduled");
    }
    const targets = it ? (this._targets[it.id] ?? []) : [];
    const dragging = !!this._drag && ["l", "r", "m"].includes(this._drag.kind);
    // while dragged, the block stays itself beside one of its mode it reaches (they melt on the
    // screen, and become one when let go)
    const cut = dragging && this._blk ? this._blk : undefined;
    const runs = (d: number) => {
      const out: { s: Slot; from: number; to: number }[] = [];
      let h = 0;
      while (h < SLOTS) {
        const s = week![d][h];
        let e = h + 1;
        while (e < SLOTS && week![d][e] === s && !(cut?.day === d && (e === cut.from || e === cut.to))) e++;
        if (s) out.push({ s, from: h, to: e });
        h = e;
      }
      return out;
    };
    const ctl = this._lentTo ? [] : this._controls();
    // the days' columns (vertical: in a box of their own, scrolled sideways when not all in view)
    const dayCols = () => html`
              ${DAYS.map(
                (_, d) => html`<span class="day ${d === today ? "today" : ""}" style=${this._vert ? `grid-column:${d + 1}` : `grid-row:${d + 2}`}>${dayName(d)}</span>
                  <div class="track" style=${this._vert ? `grid-column:${d + 1}` : `grid-row:${d + 2}`}>
                    ${runs(d).map((r, i, all) => {
                      const l = label(r.s);
                      // glass touching glass: a neck to the block right before / after it
                      // (its width to this one's: the neck's other half drawn from the same shapes)
                      const span = r.to - r.from;
                      const nl = i > 0 && all[i - 1].to === r.from ? +((all[i - 1].to - all[i - 1].from) / span).toFixed(3) : 0;
                      const nr = i < all.length - 1 && all[i + 1].from === r.to ? +((all[i + 1].to - all[i + 1].from) / span).toFixed(3) : 0;
                      // each neck's melt: the shorter of its two blocks decides
                      const kl = nl ? this._neckK(Math.min(span, all[i - 1].to - all[i - 1].from)) : 19;
                      const kr = nr ? this._neckK(Math.min(span, all[i + 1].to - all[i + 1].from)) : 19;
                      const b = this._blk;
                      const sel = !!b && b.day === d && r.from <= b.from && b.from < r.to;
                      return html`<span class="run ${barM.cls} ${sel ? "sel" : ""}" data-s=${r.s} data-glow=${glowOf(modes, r.s)?.c ?? nothing} data-a=${glowOf(modes, r.s)?.a ?? nothing} style="${this._vert ? "grid-row" : "grid-column"}:${r.from + 1} / ${r.to + 1};--heat:${fillCss(modes, r.s)};--neck-l:${nl};--neck-r:${nr};--neck-kl:${kl};--neck-kr:${kr};${barM.style}">
                        ${span >= (this._vert ? 6 : 5) && l.name ? html`<b>${l.name}</b>` : nothing}${span >= (this._vert ? 3 : 2) || !l.name ? html`<em>${l.t}</em>` : nothing}
                        ${sel ? html`<i class="hd l ${this._drag?.kind === "l" ? "on" : ""}"></i><i class="hd r ${this._drag?.kind === "r" ? "on" : ""}"></i>` : nothing}
                      </span>`;
                    })}
                    ${d === today ? html`<i class="now" style="--x:${(nowH / 24) * 100}%"></i>` : nothing}
                  </div>`,
              )}
              ${dragging && this._blk
                ? // the dragged edge's time: an axis from the hours down to its day, the time at the top
                  html`<div class="axis" style=${this._vert ? "" : `grid-row:1 / ${this._blk.day + 3}`}>
                    ${(["l", "r"] as const)
                      .filter((k) => this._drag?.kind === k || this._drag?.kind === "m")
                      .map((k) => {
                        const at = k === "l" ? this._blk!.from : this._blk!.to;
                        return html`<i class="ax ${k}" style="${this._vert ? "top" : "left"}:${(at / SLOTS) * 100}%"><b>${at === SLOTS ? "24:00" : slotTime(at)}</b></i>`;
                      })}
                  </div>`
                : nothing}`;
    return html`<div class="frame surface">
      ${this._under.canvas}
      <div class="head">
        <div class="htxt">
          <span class="name">${c.title ?? tr("Weekly schedule")}</span>
          <span class="sub">${this._error || sub || (admin ? tr("Tap a block to change it") : "")}</span>
        </div>
        ${ctl.length
          ? html`<div class="tools">
              ${ctl.some((x) => x.tab)
                ? html`<div class="tabs ${tabM.cls}" style=${tabM.style} role="tablist">
                    <i class="knob" aria-hidden="true"></i>
                    ${ctl
                      .filter((x) => x.tab)
                      .map(
                        (x) =>
                          html`<button class="tab ${x.on ? "on" : ""}" role="tab" aria-selected=${x.on ? "true" : "false"} @click=${() => (haptic("selection"), x.act())}>${x.name}</button>`,
                      )}
                  </div>`
                : nothing}
              ${ctl
                .filter((x) => !x.tab)
                .map((x) => html`<button class="ib" title=${x.title ?? ""} aria-label=${x.title ?? ""} @click=${() => (haptic("light"), x.act())}><ha-icon icon=${x.icon!}></ha-icon></button>`)}
            </div>`
          : nothing}
      </div>
      ${week
          ? html`<div class="week ${this._vert ? "vert" : ""} ${dragging ? "dragging" : ""}" @pointerdown=${this._down} @pointermove=${this._move} @pointerup=${this._up} @pointercancel=${this._up} ?data-edit=${admin}>
              <div class="hours">
                ${Array.from({ length: 24 }, (_, h) => {
                  // while a block's end is dragged: the hours it reaches lit
                  const b = this._blk;
                  const lit = !!b && dragging && (Math.floor(b.from / 2) === h || Math.floor((b.to - 1) / 2) === h);
                  // vertical: every other hour named (the rows are short), at the top of its hour
                  if (this._vert) return html`<span class="hl ${lit ? "lit" : ""}" style="grid-row:${h * 2 + 1} / span 2">${h % this._hourStep === 0 || lit ? h : ""}</span>`;
                  return html`<span class="hl ${lit ? "lit" : ""}" style="grid-column:${h * 2 + 1} / span 2">${h}</span>`;
                })}
              </div>
              ${this._vert
                ? html`<div class="days ${this._scrolls ? "scrolls" : ""}" style="--vis:${this._visDays}" @scroll=${this._onDaysScroll}>${dayCols()}</div>`
                : dayCols()}
            </div>`
          : html`<div class="empty">
              ${!this._loaded
                ? ""
                : this._error && !this._items.length
                  ? this._error
                  : admin
                    ? html`<span>${tr("No schedule yet – make one for the whole system, a room or a single radiator valve.")}</span>
                        <button class="mk btn" @click=${() => this._openEdit(true)}><ha-icon icon="mdi:plus"></ha-icon>${tr("New schedule")}</button>`
                    : tr("No schedule yet – an administrator makes one here.")}
            </div>`}
      ${it
        ? html`<div class="foot">
            <span class="heats">
              ${!targets.length && managedNumber(it.id) !== undefined ? tr("No thermostats yet – pick them in the settings") : ""}
            </span>
            ${!admin ? html`<span class="note">${tr("Only an administrator can change the schedule.")}</span>` : nothing}
          </div>`
        : nothing}
      ${this._blk && week && !(this._drag && this._drag.kind !== "tap") ? this._renderBar(week, modes, lang) : nothing}
    </div>`;
  }

  /** The picked block's bar, by it: its time, its mode (or own temperature, or none). */
  private _renderBar(week: Week, modes: ScheduleMode[], lang: string) {
    const b = this._blk!;
    const cur = week[b.day][b.from];
    const own = cur.startsWith("t:") ? Number(cur.slice(2)) : this._own;
    const ownStep = (d: number) => (e: Event) => {
      e.stopPropagation();
      this._own = Math.min(30, Math.max(5, Math.round((own + d) * 2) / 2));
      this._setBlock(`t:${this._own}`);
    };
    return html`<div class="selbar" @pointerdown=${(e: Event) => e.stopPropagation()}>
      <span class="sbt">${slotTime(b.from)}–${b.to === SLOTS ? "24:00" : slotTime(b.to)}</span>
      ${modes.map(
        (m) => html`<button class="sbm ${cur === m.id ? "on" : ""}" @click=${() => this._setBlock(m.id)}>
          <i class="sw" style="--heat:${fillCss(modes, m.id)}"></i>${m.name}<em>${fmtT(m.temperature, lang)}</em>
        </button>`,
      )}
      <span class="sbm own ${cur.startsWith("t:") ? "on" : ""}" @click=${() => this._setBlock(`t:${own}`)}>
        <i class="sw" style="--heat:${fillCss(modes, `t:${own}`)}"></i>
        <button class="st" aria-label=${tr("Colder")} @click=${ownStep(-0.5)}><ha-icon icon="mdi:minus"></ha-icon></button>
        <span class="mt">${fmtT(own, lang)}</span>
        <button class="st" aria-label=${tr("Warmer")} @click=${ownStep(0.5)}><ha-icon icon="mdi:plus"></ha-icon></button>
      </span>
      <button class="sbx" title=${tr("No mode")} @click=${() => this._setBlock("")}><ha-icon icon="mdi:eraser"></ha-icon></button>
      <button
        class="sbx"
        title=${tr("Done")}
        @click=${() => {
          this._blk = undefined;
          this.requestUpdate();
        }}
      >
        <ha-icon icon="mdi:check"></ha-icon>
      </button>
    </div>`;
  }

  /** The settings in the sidebar (glass-schedule-settings renders them with the card's styles). */
  _renderEdit(hass: HomeAssistant) {
    const ed = this._edit;
    if (!ed) return nothing;
    const it = this._item;
    const climates = Object.keys(hass.states)
      .filter((id) => id.startsWith("climate."))
      .sort((a, b) => String(hass.states[a].attributes.friendly_name ?? a).localeCompare(String(hass.states[b].attributes.friendly_name ?? b)));
    const managed = it ? managedNumber(it.id) !== undefined : false;
    return html`<div class="edit">
      <label class="ef">
        <span>${tr("Name")}</span>
        <input
          .value=${ed.name}
          placeholder=${tr("Whole house, Bedroom, Kids' radiator…")}
          @input=${(e: Event) => (ed.name = (e.target as HTMLInputElement).value)}
          @keydown=${(e: KeyboardEvent) => e.key === "Enter" && this._saveEdit()}
        />
      </label>
      ${ed.create || managed
        ? html`<div class="ef">
            <span>${tr("Heats")}</span>
            <div class="chips">
              ${climates.map(
                (id) => html`<button class="chip ${ed.targets.includes(id) ? "on" : ""}" aria-pressed=${ed.targets.includes(id) ? "true" : "false"} @click=${() => this._toggleTarget(id)}>
                  ${String(hass.states[id].attributes.friendly_name ?? id)}
                </button>`,
              )}
            </div>
          </div>`
        : html`<div class="ef"><span class="note">${tr("This schedule wasn't made here: its automation is yours.")}</span></div>`}
      ${!ed.create && it
        ? html`<div class="ef">
            <span>${tr("Modes")}</span>
            <div class="modes">
              ${this._modes[it.id].map(
                (m) => html`<span class="mrow">
                  <i class="sw" style="--heat:${fillCss(this._modes[it.id], m.id)}"></i>
                  <span class="mn">${m.icon ? html`<ha-icon icon=${m.icon}></ha-icon>` : nothing}${m.name}</span>
                  <span class="mh">${tr("{n} h a week", { n: this._weeks[it.id].flat().filter((x) => x === m.id).length / 2 })}</span>
                  <button class="st" aria-label=${tr("Colder")} @click=${(e: Event) => this._modeTemp(m.id, -0.5, e)}><ha-icon icon="mdi:minus"></ha-icon></button>
                  <span class="mt">${fmtT(m.temperature, language(hass))}</span>
                  <button class="st" aria-label=${tr("Warmer")} @click=${(e: Event) => this._modeTemp(m.id, 0.5, e)}><ha-icon icon="mdi:plus"></ha-icon></button>
                </span>`,
              )}
            </div>
          </div>`
        : nothing}
      ${ed.create ? html`<div class="note">${it ? tr("It starts as a copy of {name}.", { name: it.name }) : tr("It starts with a typical week – change it after.")}</div>` : nothing}
      <div class="eb">
        ${!ed.create && managed
          ? html`<button class="del btn ${ed.confirm ? "sure" : ""}" ?disabled=${ed.busy} @click=${() => this._delete()}>
              <ha-icon icon="mdi:trash-can-outline"></ha-icon>${ed.confirm ? tr("Delete it and its automation?") : tr("Delete")}
            </button>`
          : html`<span></span>`}
        <span class="ebr">
          <button class="btn" @click=${() => this._closeEdit()}>${tr("Cancel")}</button>
          <button class="btn ok" ?disabled=${ed.busy || (ed.create && !ed.targets.length)} @click=${() => this._saveEdit()}>${ed.create ? tr("Create") : tr("Save")}</button>
        </span>
      </div>
    </div>`;
  }

  override getCardSize() {
    return 6;
  }

  static override styles = [
    GlassElement.styles,
    surface,
    css`
      :host {
        display: block;
        height: 100%;
        container: card / inline-size;
      }
      .frame {
        position: relative;
        isolation: isolate;
        box-sizing: border-box;
        height: 100%;
        min-height: 320px;
        padding: 18px 18px 14px;
        border-radius: var(--g-radius-lg);
        display: flex;
        flex-direction: column;
        gap: 12px;
        --g-acc: var(--glass-accent, #5fb3a6);
      }
      .head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        min-width: 0;
      }
      .htxt {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      .name {
        font-size: 17px;
        font-weight: 600;
        line-height: 1.2;
      }
      .sub {
        font-size: 13px;
        color: var(--g-text-2);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .tools {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
        justify-content: flex-end;
      }
      /* the tabs: the graph's – a switch's glass track in the accent, its white knob behind the one shown */
      .tabs {
        position: relative;
        isolation: isolate;
        flex: none;
        display: flex;
        padding: 3px;
        border-radius: 999px;
        overflow: hidden;
        --mat-tint: color-mix(in srgb, var(--g-acc) 68%, transparent);
        --mat-tinted: 1;
      }
      .tabs:not(.liq):not(.own) {
        background: color-mix(in srgb, var(--g-text) 18%, transparent);
      }
      .tabs.liq {
        background: color-mix(in srgb, var(--g-acc) 72%, transparent);
        -webkit-backdrop-filter: blur(12px) saturate(160%);
        backdrop-filter: blur(12px) saturate(160%);
        box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.35);
      }
      .tabs.liq .tab:not(.on),
      .tabs.own .tab:not(.on) {
        color: rgba(255, 255, 255, 0.95);
      }
      .liq.lg-on {
        background: transparent !important;
        -webkit-backdrop-filter: none !important;
        backdrop-filter: none !important;
        box-shadow: none !important;
      }
      canvas.lg {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        border-radius: inherit;
        z-index: -2;
        pointer-events: none;
      }
      .knob {
        position: absolute;
        top: 3px;
        bottom: 3px;
        left: 0;
        width: var(--kw, 0);
        transform: translateX(var(--kx, 0));
        border-radius: 999px;
        background: #fff;
        box-shadow: 0 1px 4px rgba(0, 0, 0, 0.3);
        z-index: -1;
        transition:
          transform 0.35s cubic-bezier(0.34, 1.3, 0.64, 1),
          width 0.35s cubic-bezier(0.34, 1.3, 0.64, 1);
      }
      :host([no-tab-anim]) .knob {
        transition: none;
      }
      :host([dark]) .knob {
        background: var(--glass-toggle-knob-night, #d4d4d8);
      }
      .tab {
        position: relative;
        height: 28px;
        padding: 0 13px;
        border: 0;
        border-radius: 999px;
        background: none;
        color: color-mix(in srgb, var(--g-text) 70%, transparent);
        font: inherit;
        font-size: 12.5px;
        font-weight: 700;
        cursor: pointer;
        white-space: nowrap;
        -webkit-tap-highlight-color: transparent;
      }
      .tab.on {
        color: #1c1c1e;
      }
      /* the buttons over the week (no header to lend them to): plain icons, quiet */
      .ib {
        width: 34px;
        height: 34px;
        padding: 0;
        border: 0;
        border-radius: 50%;
        display: grid;
        place-items: center;
        background: none;
        color: var(--g-text-2);
        cursor: pointer;
        --mdc-icon-size: 20px;
        -webkit-tap-highlight-color: transparent;
      }
      .btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        height: 36px;
        padding: 0 14px;
        border: 0;
        border-radius: 999px;
        background: color-mix(in srgb, var(--g-text) 9%, transparent);
        color: var(--g-text);
        font: inherit;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        white-space: nowrap;
        --mdc-icon-size: 18px;
      }
      /* a mode's sample: its glow */
      .sw {
        flex: none;
        width: 16px;
        height: 10px;
        border-radius: 5px;
        background: var(--heat);
      }
      /* the week: a well a day; a mode's run of hours one glass block in it, over a glow of the accent */
      .week {
        flex: 1;
        min-height: 0;
        display: grid;
        grid-template-columns: 40px minmax(0, 1fr);
        grid-template-rows: auto repeat(7, minmax(30px, 1fr));
        column-gap: 10px;
        row-gap: 10px;
        touch-action: none;
        user-select: none;
        -webkit-user-select: none;
      }
      .hours {
        grid-row: 1;
        grid-column: 2;
        display: grid;
        grid-template-columns: repeat(48, minmax(0, 1fr));
        padding-bottom: 4px;
      }
      .hl {
        font-size: 11px;
        font-weight: 600;
        color: var(--g-text-2);
        font-variant-numeric: tabular-nums;
        text-align: center;
        transition: color 0.15s ease;
      }
      .day {
        grid-column: 1;
        font-size: 13px;
        font-weight: 600;
        color: var(--g-text-2);
        text-transform: capitalize;
      }
      .day.today {
        color: var(--g-text);
      }
      .day {
        align-self: center;
      }
      .track {
        grid-column: 2;
        position: relative;
        display: grid;
        grid-template-columns: repeat(48, minmax(0, 1fr));
        border-radius: 999px;
        background: color-mix(in srgb, var(--g-text) 6%, transparent);
        /* its height: the picked block's words make room for the knobs in its rounds (cqh) */
        container-type: size;
      }
      .run {
        position: relative;
        display: flex;
        align-items: center;
        gap: 5px;
        min-width: 0;
        margin: 0 3px;
        padding: 0 12px;
        border-radius: 999px;
        background: var(--heat);
        overflow: hidden;
        white-space: nowrap;
        font-size: 12px;
        color: var(--g-text);
        pointer-events: none;
      }
      /* a block's glass: clear over its glow (not deepened), by night its edge only */
      /* the glass blocks touch: each its cell, its glass 3 px in from both ends – where the next
         block's glass follows, the two melt across the air (a neck, as between drops parting) */
      .run.liq {
        margin: 0;
        padding: 0 15px;
        justify-content: center;
        overflow: visible;
        isolation: isolate;
        background: none;
        --glass-liquid-shape-left: 3;
        --glass-liquid-shape-right: 3;
        /* the melt: 19 px, a short block's too (squeezed between its neighbours) */
        --glass-liquid-neck-k: var(--neck-kl, 19);
        --glass-liquid-neck-k-right: var(--neck-kr, 19);
        --glass-liquid-neck-left: var(--neck-l, 0);
        --glass-liquid-neck-right: var(--neck-r, 0);
        --glass-liquid-contrast: 0;
        /* its edge bends from close by only: its own glow, not the next day's */
        --glass-liquid-edge-intensity: 0.015;
        --glass-liquid-rim-intensity: 0.02;
        color: #1c1c1e;
      }
      /* by night smoky glass (not milky: a clear Away would glow white), light words */
      :host([dark]) .run.liq {
        --glass-liquid-rim-light: 0.3;
        color: rgba(255, 255, 255, 0.95);
      }
      /* the words light or dark, whichever reads better over the colour under the glass (set as it is painted) */
      .run.liq[data-ink="l"] {
        color: rgba(255, 255, 255, 0.96);
      }
      .run.liq[data-ink="d"] {
        color: #1c1c1e;
      }
      /* picked: its words clear of the grips in its rounds */
      /* picked: its words clear of the grips – kept off them by the words themselves, not by padding
         (padding would widen a short block past its hours); too short for words, the grips only */
      .run.liq.sel {
        container: blk / inline-size;
        /* the grip's round as .hd has it (a quarter of the block with its padding), read by the words */
        --hdw: max(16px, min(100cqh, calc(25cqw + 7.5px)));
      }
      /* (the glass's canvas a child too: the words found by kind, not place) */
      .run.liq.sel > b,
      .run.liq.sel > em:not(b ~ em) {
        margin-left: calc(var(--hdw) / 2 + 6px);
      }
      .run.liq.sel > em,
      .run.liq.sel > b:not(:has(~ em)) {
        margin-right: calc(var(--hdw) / 2 + 6px);
      }
      @container blk (max-width: 90px) {
        .run.liq.sel > b {
          display: none;
        }
        .run.liq.sel > em {
          margin-left: calc(var(--hdw) / 2 + 6px);
        }
      }
      @container blk (max-width: 40px) {
        .run.liq.sel > em {
          display: none;
        }
      }
      .run.liq > canvas.lg {
        border-radius: 0;
      }
      /* until the glass draws: its glow, as far as the glass will reach */
      .run.liq:not(.lg-on)::before {
        content: "";
        position: absolute;
        inset: 0 3px;
        z-index: -1;
        border-radius: 999px;
        background: var(--heat);
      }
      /* the picked block: a ring around it, its own shape (a capsule), not the glass's box */
      .run.sel::after {
        content: "";
        position: absolute;
        inset: -4px;
        border-radius: 999px;
        border: 2px solid var(--g-text);
      }
      .run.liq.sel::after {
        inset: -4px -1px;
        pointer-events: none;
      }
      .run.sel {
        z-index: 2;
        overflow: visible;
      }
      /* the picked block's ends: a grip each, to drag */
      /* the end's round (the row's height wide, a quarter of a short block at most – never less than
         the grip); the full height always, so the grip keeps its shape in any block */
      .hd {
        --hd-w: max(16px, min(100cqh, 25%));
        position: absolute;
        top: 0;
        bottom: 0;
        width: var(--hd-w);
        display: flex;
        align-items: center;
        justify-content: center;
      }
      /* a grip in the middle of the end's round: an upright white capsule (a switch's knob, stood
         up – drag it sideways); held, it grows under the finger */
      .hd::before {
        content: "";
        flex: none;
        width: 10px;
        height: 54%;
        border-radius: 999px;
        background: #fff;
        box-shadow:
          0 1px 4px rgba(0, 0, 0, 0.28),
          inset 0 0 0 0.5px rgba(0, 0, 0, 0.05);
        transition:
          width 0.25s cubic-bezier(0.34, 1.4, 0.64, 1),
          height 0.25s cubic-bezier(0.34, 1.4, 0.64, 1),
          box-shadow 0.2s ease;
      }
      .hd.on::before {
        width: 14px;
        height: 70%;
        box-shadow: 0 3px 10px rgba(0, 0, 0, 0.3);
      }
      :host([dark]) .hd::before {
        background: var(--glass-toggle-knob-night, #d4d4d8);
      }
      /* a block too short for both: the grips move out over its ends, side by side */
      .hd.l {
        left: min(0px, calc(50% - var(--hd-w) - 1px));
      }
      .hd.r {
        right: min(0px, calc(50% - var(--hd-w) - 1px));
      }
      .run.liq .hd.l {
        left: min(3px, calc(50% - var(--hd-w) - 1px));
      }
      .run.liq .hd.r {
        right: min(3px, calc(50% - var(--hd-w) - 1px));
      }
      /* while dragged: its time over it */
      /* while an edge is dragged: its time on an axis down from the hours row */
      .axis {
        grid-column: 2;
        position: relative;
        pointer-events: none;
        z-index: 7;
      }
      .ax {
        position: absolute;
        top: 0;
        bottom: -4px;
        width: 0;
      }
      .ax::after {
        content: "";
        position: absolute;
        top: 16px;
        bottom: 0;
        left: -1px;
        width: 2px;
        border-radius: 1px;
        background: var(--g-text);
        opacity: 0.5;
      }
      .ax b {
        position: absolute;
        top: -2px;
        left: 0;
        transform: translateX(-50%);
        padding: 2px 8px;
        border-radius: 999px;
        background: var(--g-text);
        color: var(--g-bg-solid, #fff);
        font-size: 12px;
        font-weight: 650;
        line-height: 16px;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
      }
      :host([dark]) .ax b {
        color: #1c1c1e;
      }
      .hl.lit {
        color: var(--g-text);
      }
      .week.dragging {
        cursor: grabbing;
      }
      /* vertical: a column a day, the hours down – a phone's screen tall */
      .week.vert {
        column-gap: 6px;
        row-gap: 8px;
        min-height: var(--glass-schedule-height, 460px);
      }
      /* the days' columns in a box of their own: the hours stay, the days scroll past them */
      .week.vert {
        grid-template-rows: minmax(0, 1fr);
        grid-template-columns: 22px minmax(0, 1fr);
      }
      .days {
        grid-row: 1;
        grid-column: 2;
        min-width: 0;
        display: grid;
        grid-template-columns: repeat(7, calc((100% - 6px * (var(--vis) - 1)) / var(--vis)));
        grid-template-rows: 18px minmax(0, 1fr);
        column-gap: 6px;
        row-gap: 8px;
      }
      .days.scrolls {
        overflow-x: auto;
        overscroll-behavior-x: contain;
        scroll-snap-type: x mandatory;
        scrollbar-width: none;
        /* a swipe sideways scrolls the days; up and down drags a block's ends */
        touch-action: pan-x;
      }
      .days.scrolls::-webkit-scrollbar {
        display: none;
      }
      .days.scrolls .track {
        scroll-snap-align: start;
      }
      .week.vert .hours {
        grid-row: 1;
        grid-column: 1;
        margin-top: 26px;
        grid-template-columns: none;
        grid-template-rows: repeat(48, minmax(0, 1fr));
        padding: 0;
      }
      .week.vert .hl {
        font-size: 10px;
        line-height: 10px;
        text-align: right;
        transform: translateY(-5px);
      }
      .week.vert .day {
        grid-row: 1;
        align-self: end;
        text-align: center;
        font-size: 12px;
      }
      .week.vert .track {
        grid-row: 2;
        grid-template-columns: none;
        grid-template-rows: repeat(48, minmax(0, 1fr));
      }
      .week.vert .run {
        margin: 2px 0;
      }
      /* the glass on its side: its ends (3 px in) and the necks to the blocks above and below */
      .week.vert .run.liq {
        margin: 0;
        --glass-liquid-shape-axis: 1;
      }
      .week.vert .run,
      .week.vert .run.liq {
        padding: 4px 0;
        flex-direction: column;
        justify-content: center;
        gap: 1px;
        font-size: 10px;
        min-height: 0;
      }
      .week.vert .run b {
        max-width: 100%;
        font-size: 10px;
      }
      .week.vert .axis {
        grid-row: 2;
        grid-column: 1 / -1;
      }
      .week.vert .ax {
        top: 0;
        bottom: auto;
        left: -4px;
        right: 0;
        width: auto;
        height: 0;
      }
      .week.vert .ax::after {
        top: -1px;
        bottom: auto;
        left: 0;
        right: 0;
        width: auto;
        height: 2px;
      }
      .week.vert .ax b {
        top: 0;
        left: 0;
        transform: translate(-70%, -50%);
      }
      .week.vert .now::after {
        left: -3px;
        right: -3px;
        top: var(--x);
        bottom: auto;
        width: auto;
        height: 2px;
        margin: -1px 0 0;
      }
      /* the grips at its top and bottom: a capsule lying down – drag it up or down */
      .week.vert .hd {
        --hd-w: max(14px, min(100cqw, 25%));
        left: 0;
        right: 0;
        top: auto;
        bottom: auto;
        width: auto;
        height: var(--hd-w);
      }
      .week.vert .hd::before {
        width: 54%;
        height: 8px;
      }
      .week.vert .hd.on::before {
        width: 70%;
        height: 12px;
      }
      .week.vert .hd.l,
      .week.vert .run.liq .hd.l {
        left: 0;
        top: min(0px, calc(50% - var(--hd-w) - 1px));
      }
      .week.vert .hd.r,
      .week.vert .run.liq .hd.r {
        right: 0;
        bottom: min(0px, calc(50% - var(--hd-w) - 1px));
      }
      /* the picked block's bar */
      .selbar {
        position: absolute;
        z-index: 6;
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        align-items: center;
        gap: 4px;
        padding: 5px;
        border-radius: 16px;
        /* a narrow card (a phone): never wider than it – its parts wrap to a second line */
        box-sizing: border-box;
        max-width: calc(100% - 24px);
        /* its own surface: legible on any card (a dark-glass card's light text is not for it) */
        --g-text: #1c1c1e;
        --g-text-2: rgba(60, 60, 67, 0.6);
        color: var(--g-text);
        background: rgba(255, 255, 255, 0.9);
        -webkit-backdrop-filter: blur(30px) saturate(180%);
        backdrop-filter: blur(30px) saturate(180%);
        box-shadow:
          inset 0 0 0 1px rgba(255, 255, 255, 0.6),
          0 10px 30px rgba(0, 0, 0, 0.22);
        animation: pop 0.18s cubic-bezier(0.34, 1.3, 0.64, 1);
      }
      :host([dark]) .selbar {
        --g-text: #fff;
        --g-text-2: rgba(235, 235, 245, 0.6);
        background: rgba(44, 44, 48, 0.9);
        box-shadow:
          inset 0 0 0 1px rgba(255, 255, 255, 0.1),
          0 10px 30px rgba(0, 0, 0, 0.45);
      }
      .sbt {
        padding: 0 8px 0 6px;
        font-size: 13px;
        font-weight: 650;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }
      .sbm {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        height: 34px;
        padding: 0 10px;
        border: 0;
        border-radius: 11px;
        background: none;
        color: var(--g-text);
        font: inherit;
        font-size: 13px;
        font-weight: 600;
        white-space: nowrap;
        cursor: pointer;
      }
      .sbm em {
        font-style: normal;
        font-weight: 500;
        color: var(--g-text-2);
        font-variant-numeric: tabular-nums;
      }
      .sbm.on {
        background: color-mix(in srgb, var(--g-acc) 22%, transparent);
      }
      .sbm.own {
        padding: 0 4px;
        gap: 2px;
      }
      .sbx {
        width: 34px;
        height: 34px;
        border: 0;
        border-radius: 11px;
        display: grid;
        place-items: center;
        background: none;
        color: var(--g-text);
        cursor: pointer;
        --mdc-icon-size: 18px;
      }
      .run b {
        font-weight: 650;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .run em {
        font-style: normal;
        font-weight: 500;
        opacity: 0.75;
        font-variant-numeric: tabular-nums;
      }
      .now {
        position: absolute;
        inset: 0;
        pointer-events: none;
        z-index: 3;
      }
      .now::after {
        content: "";
        position: absolute;
        left: var(--x);
        top: -3px;
        bottom: -3px;
        width: 2px;
        margin-left: -1px;
        border-radius: 1px;
        background: var(--g-text);
        box-shadow: 0 0 0 1.5px color-mix(in srgb, var(--g-bg, #000) 25%, transparent);
      }
      /* over its block: light or dark as the block's words are there, with a soft edge of the other */
      .now[data-ink="l"]::after {
        background: #fff;
        box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.18);
      }
      .now[data-ink="d"]::after {
        background: #1c1c1e;
        box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.3);
      }
      .empty {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 14px;
        text-align: center;
        font-size: 14px;
        color: var(--g-text-2);
        padding: 0 20px;
      }
      .foot {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 16px;
        font-size: 12px;
        color: var(--g-text-2);
        min-height: 16px;
      }
      .heats {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .heats ha-icon {
        --mdc-icon-size: 15px;
        flex: none;
      }
      .note {
        font-size: 12px;
        color: var(--g-text-2);
        text-align: right;
      }
      .mn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 14px;
        font-weight: 600;
        min-width: 0;
      }
      .mn ha-icon {
        --mdc-icon-size: 17px;
        color: var(--g-text-2);
      }
      .mh {
        font-size: 12px;
        color: var(--g-text-2);
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }
      .stp {
        display: inline-flex;
        align-items: center;
        gap: 2px;
      }
      .mt {
        min-width: 44px;
        text-align: center;
        font-size: 14px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      .st {
        width: 30px;
        height: 30px;
        border: 0;
        border-radius: 50%;
        display: grid;
        place-items: center;
        background: color-mix(in srgb, var(--g-text) 10%, transparent);
        color: var(--g-text);
        cursor: pointer;
        --mdc-icon-size: 16px;
      }
      .modes {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .mrow {
        display: grid;
        grid-template-columns: 16px 1fr auto 30px 52px 30px;
        align-items: center;
        gap: 10px;
        min-height: 40px;
        color: var(--g-text);
      }
      /* the admin's panel over the week */
      .edit {
        flex: 1;
        min-height: 0;
        display: flex;
        flex-direction: column;
        gap: 14px;
        padding: 16px;
        border-radius: 18px;
        background: color-mix(in srgb, var(--g-text) 6%, transparent);
        overflow: auto;
        animation: pop 0.22s cubic-bezier(0.34, 1.3, 0.64, 1);
      }
      .et {
        font-size: 16px;
        font-weight: 650;
      }
      .ef {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 12px;
        font-weight: 600;
        color: var(--g-text-2);
      }
      .ef input {
        height: 40px;
        box-sizing: border-box;
        padding: 0 14px;
        border: 0;
        border-radius: 12px;
        background: color-mix(in srgb, var(--g-text) 9%, transparent);
        color: var(--g-text);
        font: inherit;
        font-size: 15px;
        font-weight: 500;
        outline: none;
      }
      .ef input:focus {
        box-shadow: inset 0 0 0 2px var(--g-acc);
      }
      .chips {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .chip {
        height: 32px;
        padding: 0 12px;
        border: 0;
        border-radius: 999px;
        background: color-mix(in srgb, var(--g-text) 9%, transparent);
        color: var(--g-text);
        font: inherit;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
      }
      .chip.on {
        background: var(--g-acc);
        color: #fff;
      }
      .eb {
        margin-top: auto;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }
      .ebr {
        display: flex;
        gap: 8px;
      }
      .btn.ok {
        background: var(--g-acc);
        color: #fff;
      }
      .btn:disabled {
        opacity: 0.5;
        cursor: default;
      }
      .del {
        background: none;
        color: #e5484d;
      }
      .del.sure {
        background: #e5484d;
        color: #fff;
      }
      .mk {
        height: 38px;
      }
      /* narrow: the hours every six, the blocks their temperature only */
      @container card (max-width: 560px) {
        .head {
          flex-direction: column;
        }
        .tools {
          justify-content: flex-start;
        }
        .week {
          grid-template-columns: 30px minmax(0, 1fr);
          column-gap: 6px;
        }
        .week:not(.vert) .hl:nth-of-type(even) {
          visibility: hidden;
        }
        .hl {
          font-size: 9.5px;
        }
        .run b {
          display: none;
        }
        .run {
          padding: 0 4px;
          font-size: 11px;
        }
        .foot {
          flex-direction: column;
          gap: 4px;
        }
        .note {
          text-align: left;
        }
      }
    `,
    materials,
  ];
}

/** A schedule's settings (its name, what it heats, its modes' temperatures, deleting it) in the card's
 *  sidebar – drawn by the card, with its styles. */
class ScheduleSettings extends LitElement {
  card?: GlassSchedule;
  static override styles = [
    GlassSchedule.styles,
    css`
      /* the sidebar's words and colours, not the card's own */
      :host {
        --g-text: inherit;
        --g-text-2: inherit;
        color: inherit;
        height: auto;
        /* the accent of the chips picked and of Save, as on the card */
        --g-acc: var(--glass-accent, #5fb3a6);
      }
      .edit {
        flex: none;
        padding: 2px 0;
        background: none;
        overflow: visible;
      }
    `,
  ];
  protected override render() {
    const hass = this.card?.hass;
    return hass && this.card ? this.card._renderEdit(hass) : nothing;
  }
}
if (!customElements.get("glass-schedule-settings")) customElements.define("glass-schedule-settings", ScheduleSettings);

registerCard("glass-schedule", GlassSchedule, {
  name: "Glass – schedule",
  description: "A weekly heating schedule – modes or own temperatures, per radiator valve, room or the whole system.",
});
