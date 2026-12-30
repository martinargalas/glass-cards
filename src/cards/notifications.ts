import { hasHeader, lendHeader, returnHeader, type HeaderItem } from "../core/header-lend";
import { knownPopups } from "../core/layout";
import { getSelected, onSelected, setDefault, setOptions, setSelected, type SelectOption } from "../core/select";
import { tr } from "../i18n";
import { act } from "../core/materials";
import { css, html, nothing, render as litRender, type CSSResult, type TemplateResult } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { GlassElement } from "../core/glass-element";
import type { BaseCardConfig } from "../core/types";
import { registerCard } from "../core/registry";
import { conditionEntities, type Condition } from "../core/conditions";
import { control } from "../core/styles";
import { haptic } from "../core/actions";
import { cardEditor } from "../editor/lazy";
import { NOTIFICATIONS_PARTS } from "../core/card-parts";
import { liqPart, materials, type Material } from "../core/materials";
import { cssColor } from "../core/colors";
import { LiquidController } from "../core/liquid";
import { wallpaperElement } from "../core/liquid-gl";
import { runAction } from "../core/actions";
import { language } from "../core/settings";
import { currentNotes, type Note } from "../core/notes";

/**
 * Notifications: one pill with the most important message, the others counted
 * (+2); a tap opens the list. A new message drops in from the top.
 *
 * Two kinds:
 *  - kept in `sensor.glass_notifications` (a trigger-based template sensor): sent by
 *    automations through `script.glass_notify` (id, level, title, message, icon, ttl),
 *    dismissed everywhere through `script.glass_notify_dismiss`
 *  - alerts defined here, shown while their condition holds; dismissing one hides it
 *    everywhere for an hour (a "snooze" note in the sensor)
 *
 *   type: custom:glass-notifications
 *   entity: sensor.glass_notifications
 *   place: between          # between: in a row next to the status chips – into the gap
 *                           #   after them, over the next card (portraits) when it's short;
 *                           # block: a full-width line of its own;
 *                           # overlay: over the panel it sits in, its other cards hidden meanwhile (phones)
 *                           # list: every message in a list of its own (an alerts pop-up),
 *                           #   filters on top: All, Unread and the categories
 *   size: 36
 *   categories:             # list: the filters' names, icons and colours (optional – these three are the default)
 *     - { id: security, name: Security, icon: mdi:shield-home-outline }
 *     - { id: devices, name: Devices, icon: mdi:devices }
 *     - { id: energy, name: Energy, icon: mdi:lightning-bolt-outline, color: "#e0a43a" }
 *                           #   link: "#security" – where a tap on its messages goes when they have no link of their own
 *   row_style: lines        # list: lines between the rows (default) | tiles – each a glass tile (row_glass, row_color)
 *   icon_glass: frosted     # list: the round icons' material (default: a tinted circle), icon_color
 *   alerts:
 *     - id: mower_stuck
 *       level: alert        # info / warning / alert
 *       icon: mdi:robot-mower
 *       title: Sekačka se zasekla
 *       message: Potřebuje pomoc   # {state}: the condition entity's state
 *       condition: { entity: lawn_mower.luba, state: error }
 *       category: devices   # its filter in the list
 *       important: true     # counted on the dock's button (dock item `badge: notifications`)
 *       link: "#cleaning"   # a tap on it in the list goes there
 */
type Level = "info" | "warning" | "alert";

interface AlertConfig {
  id: string;
  level?: Level;
  icon?: string;
  title?: string;
  message?: string;
  condition: Condition;
  category?: string;
  link?: string;
  important?: boolean;
}

interface CategoryConfig {
  id: string;
  name?: string;
  icon?: string;
  color?: string;
  /** a tap on its messages goes there (a pop-up's #hash, a view) – those with no link of their own */
  link?: string;
}

interface NotificationsConfig extends BaseCardConfig {
  entity?: string;
  place?: "between" | "block" | "overlay" | "list";
  /** overlay: where on its panel – top (default), middle or bottom, across it; -left / -right: narrower, at that side */
  overlay_position?: "top" | "top-left" | "top-right" | "middle" | "middle-left" | "middle-right" | "bottom" | "bottom-left" | "bottom-right";
  /** a dock's button that opens the pop-up this card is in: what its badge counts – important messages (default), all, or none */
  badge?: "important" | "all" | "none";
  /** the badge: the number (default) or a mark only */
  badge_style?: "count" | "dot";
  /** the badge's material and colour (default: red) */
  badge_glass?: Material;
  badge_color?: string;
  size?: number;
  alerts?: AlertConfig[];
  snooze?: number;
  /** list: the categories' names, icons and colours (the filters on top, a message's tint) */
  categories?: CategoryConfig[];
  /** list: the filters on top (default on) */
  filters?: boolean;
  /** list: the filters in the glass header of its pop-up instead of over the list (on a phone a drop-down) */
  controls_in_header?: boolean;
  /** list: the filter is picked by a Tabs card with this `group` – e.g. a drop-down in the pop-up's header; with
   *  `filters: false` the list has none of its own */
  filter_group?: string;
  /** list: the filters' material and colour */
  filter_glass?: Material;
  filter_color?: string;
  /** list: the round icons' tint – by category and level (default), by level only, or none */
  icon_tint?: "category" | "level" | "none";
  /** list: its rows – lines between them (default) or each a glass tile of its own (row_glass / row_color) */
  row_style?: "lines" | "tiles";
  row_glass?: Material;
  row_color?: string;
  /** list: the round icons' material (default: a circle tinted by the level or category) */
  icon_glass?: Material;
  icon_color?: string;
}

const RANK: Record<string, number> = { alert: 3, warning: 2, info: 1 };
const ICON: Record<Level, string> = { info: "mdi:information-outline", warning: "mdi:alert-outline", alert: "mdi:alert-octagon-outline" };

/** The list's categories when the card names none: what most homes send. */
export const DEFAULT_CATEGORIES: CategoryConfig[] = [
  { id: "security", name: "Security", icon: "mdi:shield-home-outline" },
  { id: "devices", name: "Devices", icon: "mdi:devices" },
  { id: "energy", name: "Energy", icon: "mdi:lightning-bolt-outline", color: "#e0a43a" },
];
const LEVEL_COLOR: Partial<Record<Level, string>> = { warning: "var(--n-warning)", alert: "var(--n-alert)" };
const SEEN_KEY = "glass-alerts-seen";



class GlassNotifications extends GlassElement<NotificationsConfig> {
  static override wrapTile = true;
  static override parts = NOTIFICATIONS_PARTS;
  static override properties = { ...GlassElement.properties, _open: { state: true }, _shift: { state: true }, _maxw: { state: true }, _leaving: { state: true }, _filter: { state: true }, _lent: { state: true }, _seenAt: { state: true } };
  /** list: the filter picked (all, unread or a category's id) */
  declare _filter: string;
  /** list: a header in its pop-up shows the filters */
  declare _lent: boolean;
  /** list: the filters now, for the header */
  private _heads: HeaderItem[] = [];
  private _relend = () => this.requestUpdate();
  /** list: when this user looked last before now – newer ones are unread */
  declare _seenAt: number | undefined;
  /** dismissed, sliding up and away (then hidden here until the sensor drops it) */
  declare _leaving: string[];
  private _gone = new Set<string>();
  /** which side the next message comes from – below and above in turn */
  private _fromAbove = false;
  private _topId?: string;
  private _shownTop?: Note;
  /** the front one went away by itself (expired, dismissed elsewhere): shown leaving for a moment */
  private _exiting?: Note;
  /** between: the widest the pill may get – up to the row's inner right edge */
  declare _maxw: number | undefined;
  declare _open: boolean;
  /** between: px the pill moves left from the slot's right edge to start just after the chips (negative: over the next card) */
  declare _shift: number | undefined;
  private _ro?: ResizeObserver;
  private _known = new Set<string>();
  private _fresh?: string;
  private _tick?: number;

  constructor() {
    super();
    // parts in WebGL liquid glass (liqPart's .liq): the list's tiles, icons and filters – over the wallpaper
    new LiquidController(this, ".liq", undefined, undefined, (el) => this.glassUnder(el) ?? wallpaperElement());
    this._open = false;
    this._leaving = [];
    this._filter = "all";
    this._lent = false;
  }

  static getConfigElement() {
    return cardEditor("notificationsSpec");
  }

  static getStubConfig() {
    return { entity: "sensor.glass_notifications" };
  }

  private get _entity() {
    return this._config?.entity ?? "sensor.glass_notifications";
  }

  protected watchedEntities(c: NotificationsConfig) {
    const out = new Set<string>([c.entity ?? "sensor.glass_notifications"]);
    for (const a of c.alerts ?? []) conditionEntities(a.condition, undefined, out);
    return out;
  }

  /** What's on now: the sensor's notes (unexpired, not snoozes) and the alerts whose condition holds, not snoozed. */
  private _notes(): Note[] {
    const hass = this._hass;
    if (!hass) return [];
    const all = currentNotes({ ...this._config, entity: this._entity }, hass);
    const [local, kept] = [all.filter((n) => n.local), all.filter((n) => !n.local)];
    // the list: the newest first, the important ones above them
    if (this._config.place === "list")
      return [...local, ...kept].sort((a, b) => Number(!!b.important) - Number(!!a.important) || (b.time ?? Infinity) - (a.time ?? Infinity));
    return [...local, ...kept].sort(
      (a, b) => (RANK[b.level] ?? 0) - (RANK[a.level] ?? 0) || (b.time ?? Infinity) - (a.time ?? Infinity),
    );
  }

  private _dismiss(n: Note, e?: Event) {
    e?.stopPropagation();
    if (this._leaving.includes(n.id)) return;
    haptic();
    // up and away first, then the sensor forgets it (everywhere)
    this._leaving = [...this._leaving, n.id];
    const wasTop = n.id === this._topId;
    setTimeout(() => {
      if (wasTop) this._fromAbove = !this._fromAbove;
      this._gone.add(n.id);
      this._leaving = this._leaving.filter((x) => x !== n.id);
      this._send(n);
    }, 380);
  }

  private _send(n: Note) {
    if (n.local)
      this._hass?.callService("script", "glass_notify", { id: `snooze:${n.id}`, level: "snooze", ttl: this._config.snooze ?? 3600 });
    else this._hass?.callService("script", "glass_notify_dismiss", { id: n.id });
  }

  private _ago(t?: number) {
    if (!t) return "";
    const m = Math.round((Date.now() / 1000 - t) / 60);
    if (m < 1) return tr("now");
    if (m < 60) return tr("{n} min ago", { n: m });
    return tr("{n} h ago", { n: Math.round(m / 60) });
  }

  override connectedCallback() {
    super.connectedCallback();
    // ages and expiries move on without a state change
    this._tick = window.setInterval(() => this.requestUpdate(), 60_000);
    document.addEventListener("pointerdown", this._outside, true);
    window.addEventListener("scroll", this._shut, { capture: true, passive: true });
    window.addEventListener("resize", this._float);
    if (this._config?.place === "list") void this._loadSeen();
    this.addEventListener("glass-header-change", this._relend);
    this._watchGroup();
  }
  private _ungroup?: () => void;
  private _groupOf?: string;
  private _offer?: SelectOption[];
  /** filter_group: the group's pick is this card's filter */
  private _watchGroup() {
    const g = this.isConnected ? this._config?.filter_group : undefined;
    if (g === this._groupOf) return;
    this._ungroup?.();
    if (this._groupOf) setOptions(this._groupOf, undefined, this);
    this._groupOf = g;
    this._ungroup = g ? onSelected(g, () => this.requestUpdate()) : undefined;
    if (g) setDefault(g, "all");
  }

  /** list: when this user looked last (HA's user data, else this browser) – and now they have. */
  private _seenLoaded = false;
  private async _loadSeen() {
    if (this._seenLoaded || !this._hass) return;
    this._seenLoaded = true;
    const hass = this._hass;
    const got = await hass.callWS<{ value?: { t?: number } | null }>({ type: "frontend/get_user_data", key: SEEN_KEY }).catch(() => undefined);
    const local = Number(localStorage.getItem(SEEN_KEY) ?? 0);
    this._seenAt = got?.value?.t ?? (local || 0);
    const now = { t: Date.now() / 1000 };
    localStorage.setItem(SEEN_KEY, String(now.t));
    await hass.callWS({ type: "frontend/set_user_data", key: SEEN_KEY, value: now }).catch(() => undefined);
  }

  /** the page scrolls: the list would hang where the pill was – shut it (its own scrolling aside) */
  private _shut = (e: Event) => {
    const path = e.composedPath();
    if (this._open && !path.includes(this) && !(this._floatHost && path.includes(this._floatHost))) this._open = false;
    this._float();
  };

  private _rowsRo?: ResizeObserver;
  private _rowsSeen?: HTMLElement;

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.removeEventListener("glass-header-change", this._relend);
    returnHeader(this);
    this._lent = false;
    this._watchGroup();
    clearInterval(this._tick);
    this._ro?.disconnect();
    this._ro = undefined;
    this._rowsRo?.disconnect();
    this._rowsRo = this._rowsSeen = undefined;
    document.removeEventListener("pointerdown", this._outside, true);
    window.removeEventListener("scroll", this._shut, { capture: true });
    window.removeEventListener("resize", this._float);
    this._floatHost?.remove();
    this._floatHost = undefined;
    this._cover(false);
  }

  private _outside = (e: Event) => {
    const path = e.composedPath();
    if (this._open && !path.includes(this) && !(this._floatHost && path.includes(this._floatHost))) this._open = false;
  };

  /** overlay: the panel's other cards step aside while a message lies over them */
  private _covered = false;
  private _cover(on: boolean) {
    if (on === this._covered) return;
    this._covered = on;
    for (const el of Array.from(this.parentElement?.children ?? []))
      if (el !== this) (el as HTMLElement).style.visibility = on ? "hidden" : "";
  }

  /** The status chips next to this card (same container) – the pill starts after their last chip. */
  private _chips(): HTMLElement | undefined {
    const root = this.getRootNode() as ParentNode;
    return (root.querySelector?.("glass-status-bar") as HTMLElement | null) ?? undefined;
  }

  private _measure = () => {
    if (this._config?.place === "block" || this._config?.place === "overlay") return;
    const pill = this.renderRoot.querySelector(".pill") as HTMLElement | null;
    if (!pill) {
      this._shift = undefined;
      return;
    }
    const bar = this._chips();
    const panel = (this.getRootNode() as ParentNode).querySelector?.(".panel") as HTMLElement | null;
    const box = panel?.getBoundingClientRect();
    const pad = panel ? getComputedStyle(panel) : undefined;
    const chips = bar?.shadowRoot?.querySelectorAll(".chip");
    // from just after the status chips; with none in the row (a date, a title…), from the row's inner left edge
    const start = bar
      ? (chips?.length ? (chips[chips.length - 1] as HTMLElement).getBoundingClientRect().right : bar.getBoundingClientRect().left) + 12
      : box
        ? box.left + (parseFloat(pad!.paddingLeft) || 0)
        : 12;
    const slot = this.getBoundingClientRect().right;
    // the row's inner right edge (the panel's padding stays clear): never past it; with no chips
    // to start after, never over the next card either – a long message is cut short instead
    const end = !bar ? slot : box ? box.right - (parseFloat(pad!.paddingRight) || 0) : window.innerWidth - 12;
    const maxw = Math.max(120, Math.floor(end - start));
    if (maxw !== this._maxw) this._maxw = maxw;
    const w = Math.min(pill.offsetWidth, maxw);
    // fits in the gap: right-aligned in the slot; else from just after the chips, over the next card
    const shift = slot - start >= w ? 0 : Math.round(slot - start - w);
    if (shift !== this._shift) this._shift = shift;
  };

  /** The list sits on the page's body (see _floatRoot), over every card around – the
   *  panels contain their own stacking, so a z-index alone would end under the next one. */
  private _place() {
    const list = this._floatHost?.shadowRoot?.querySelector(".list.float") as HTMLElement | null;
    const pill = this.renderRoot.querySelector(".pill") as HTMLElement | null;
    if (!list || !pill) return;
    const r = pill.getBoundingClientRect();
    const block = this._config.place === "block" || this._config.place === "overlay";
    list.style.top = `${Math.round(r.bottom + 8)}px`;
    if (block) {
      list.style.left = `${Math.round(r.left)}px`;
      list.style.width = `${Math.round(r.width)}px`;
    } else list.style.right = `${Math.round(window.innerWidth - r.right)}px`;
  }

  /** overlay: the window is drawn into an element of its own on the page's body (like the
   *  radial menu) – over everything, in every browser, from the first frame of its arrival */
  private _floatHost?: HTMLElement;
  private _floatTpl?: TemplateResult;
  private _floatRoot(): ShadowRoot {
    if (!this._floatHost) {
      const h = document.createElement("div");
      h.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:9998;display:block";
      const root = h.attachShadow({ mode: "open" });
      root.adoptedStyleSheets = (this.constructor as typeof GlassNotifications).elementStyles
        .map((st) => (st as CSSResult).styleSheet)
        .filter((st): st is CSSStyleSheet => !!st);
      document.body.appendChild(h);
      this._floatHost = h;
    }
    return this._floatHost.shadowRoot!;
  }

  /** (was: the window lives in the top layer too (over everything from the first frame of
   *  its arrival), laid over the panel this card sits in */
  private _float = () => {
    if (this._config?.place !== "overlay" || !this._floatHost) return;
    const wrap = this._floatHost.shadowRoot!.querySelector(".wrap.overlay") as HTMLElement | null;
    if (!wrap) return;
    const r = this.getBoundingClientRect();
    // where on the panel (overlay_position): top / middle / bottom, each left / across / right
    const [v, hz] = (this._config.overlay_position ?? "top").split("-") as [string, string | undefined];
    const full = !hz;
    const w = full ? r.width - 12 : Math.min(r.width - 12, 420);
    const h = wrap.offsetHeight;
    wrap.style.width = `${Math.round(w)}px`;
    wrap.style.left = `${Math.round(hz === "right" ? r.right - 6 - w : r.left + 6)}px`;
    wrap.style.top = `${Math.round(v === "bottom" ? r.bottom - 6 - h : v === "middle" ? r.top + (r.height - h) / 2 : r.top + 6)}px`;
  };

  protected override updated(changed: Map<PropertyKey, unknown>) {
    this._watchGroup();
    if (this._groupOf && this._offer) setOptions(this._groupOf, this._offer, this);
    super.updated(changed);
    const c = this._config;
    const up = !!c?.controls_in_header && c.place === "list" && c.filters !== false && this._heads.length > 0 && hasHeader(this);
    if (!up && this._lent) returnHeader(this);
    const lent = up && lendHeader({ owner: this, items: () => this._heads });
    if (lent !== this._lent) this._lent = lent;
    // the list holds the scroll only while it scrolls itself: run its whole length (a phone's pop-up),
    // the swipe goes on to the window around it
    const rows = this.shadowRoot?.querySelector<HTMLElement>(".rows");
    if (rows && rows !== this._rowsSeen) {
      this._rowsRo?.disconnect();
      this._rowsSeen = rows;
      this._rowsRo = new ResizeObserver(() => rows.classList.toggle("scrolls", rows.scrollHeight > rows.clientHeight + 1));
      this._rowsRo.observe(rows);
    }
    if (this._floatTpl || this._floatHost) {
      const root = this._floatRoot();
      this._floatHost!.toggleAttribute("dark", this.hasAttribute("dark"));
      litRender(this._floatTpl ?? nothing, root);
    }
    this._float();
    if (this._open) this._place();
    if (this._config?.place !== "block" && this._config?.place !== "overlay") {
      if (!this._ro) {
        this._ro = new ResizeObserver(() => this._measure());
        this._ro.observe(this);
        const bar = this._chips();
        if (bar) this._ro.observe(bar);
        const pill = this.renderRoot.querySelector(".pill");
        if (pill) this._ro.observe(pill);
      }
      requestAnimationFrame(this._measure);
    }
  }

  private _row(n: Note, top: boolean) {
    const level = n.level as Level;
    return html`<span class="note ${level}">
      <ha-icon class="lvl" .icon=${n.icon || ICON[level] || ICON.info}></ha-icon>
      <span class="txt">
        <span class="title">${n.title || n.message}</span>
        ${n.title && n.message ? html`<span class="msg">${n.message}</span>` : nothing}
      </span>
      ${(!top || this._config.place === "overlay") && n.time ? html`<span class="ago">${this._ago(n.time)}</span>` : nothing}
    </span>`;
  }

  /** list: a category's name, icon and colour (the card's, the default's, or its id). */
  private _category(id?: string): CategoryConfig | undefined {
    if (!id) return undefined;
    const own = this._config.categories?.find((x) => x.id === id) ?? DEFAULT_CATEGORIES.find((x) => x.id === id);
    return own ?? { id, name: id.charAt(0).toUpperCase() + id.slice(1).replace(/_/g, " ") };
  }

  /** list: when – "now", "30 min ago" within the hour, then "Today, 14:05", "Yesterday, 18:14", "Mon, 16:20", "3 Dec, 12:20". */
  private _when(t?: number) {
    if (!t) return "";
    const s = Date.now() / 1000 - t;
    if (s < 60) return tr("now");
    if (s < 3600) return tr("{n} min ago", { n: Math.round(s / 60) });
    const lang = language(this._hass);
    const d = new Date(t * 1000);
    const time = d.toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" });
    const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
    const days = Math.round((day(new Date()) - day(d)) / 86_400_000);
    if (days === 0) return tr("Today, {time}", { time });
    if (days === 1) return tr("Yesterday, {time}", { time });
    if (days < 7) return `${d.toLocaleDateString(lang, { weekday: "short" })}, ${time}`;
    return `${d.toLocaleDateString(lang, { day: "numeric", month: "short" })}, ${time}`;
  }

  /** list: a tap on a message goes where its link says (another pop-up's #hash, a view). */
  /** Where a message leads: its own link, else its category's – also when its own names a pop-up this dashboard doesn't have. */
  private _linkOf(n: Note): string | undefined {
    const cat = (this._config.categories ?? []).find((x) => x.id === n.category)?.link;
    const missing = !!n.link?.startsWith("#") && knownPopups.size > 0 && !knownPopups.has(n.link);
    return n.link && !(missing && cat) ? n.link : cat || undefined;
  }

  private _go(n: Note) {
    // an important one tapped: seen – no longer counted on the dock (it stays in the list)
    if (n.important) this._ack(n);
    const link = this._linkOf(n);
    if (!link) return;
    haptic("selection");
    runAction(this, this._hass, { tap_action: { action: "navigate", navigation_path: link } }, "tap");
  }

  /** An important message seen: the dock's number goes down (a card's own alert: snoozed like a dismissed one, but kept in view here). */
  private _acked = new Set<string>();
  private _ack(n: Note) {
    if (this._acked.has(n.id)) return;
    this._acked.add(n.id);
    haptic("selection");
    if (n.local) return void this.requestUpdate();
    this._hass?.callService("script", "glass_notify_ack", { id: n.id });
  }

  /** list: every message, the newest first – filters on top, each with its round icon, time and ×. */
  private _renderList() {
    const c = this._config;
    this.toggleAttribute("list", true);
    this.toggleAttribute("empty", false);
    for (const id of this._gone) if (!this._notes().some((n) => n.id === id)) this._gone.delete(id);
    const notes = this._notes().filter((n) => !this._gone.has(n.id));
    const seen = this._seenAt;
    const unread = (n: Note) => seen !== undefined && (n.time ?? Infinity) > seen;
    // the categories on now: the card's order first, then any other a message names
    const order = (c.categories ?? DEFAULT_CATEGORIES).map((x) => x.id);
    const present = [...new Set(notes.map((n) => n.category).filter((x): x is string => !!x))].sort(
      (a, b) => (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99),
    );
    const g = c.filter_group;
    let filter = g ? (getSelected(g) ?? "all") : this._filter;
    if (filter !== "all" && filter !== "unread" && !present.includes(filter)) filter = "all";
    const shown = notes.filter((n) => (filter === "all" ? true : filter === "unread" ? unread(n) : n.category === filter));
    // the filters: the bar's control glass, or a material of their own
    const chip = c.filter_glass ? act(liqPart(c.filter_glass, c.filter_color), c, "filter") : { cls: "control glass", style: "" };
    const chips: [string, string][] = [
      ["all", tr("All")],
      ["unread", tr("Unread")],
      ...present.map((id): [string, string] => [id, tr(this._category(id)?.name ?? id)]),
    ];
    // offered to the group's pickers (once laid out: see updated)
    this._offer = g ? chips.map(([id, name]) => ({ id, name })) : undefined;
    const tintOf = (n: Note) => {
      const t = c.icon_tint ?? "category";
      if (t === "none") return undefined;
      return LEVEL_COLOR[n.level as Level] ?? (t === "category" ? cssColor(this._category(n.category)?.color) : undefined);
    };
    const key = (n: Note) => `${n.id}@${n.time ?? ""}`;
    const pick = (id: string) => (g ? setSelected(g, id) : (this._filter = id));
    this._heads = chips.map(([id, name]) => ({ id: `alerts-${id}`, name, tab: true, on: id === filter, glass: c.filter_glass, color: c.filter_color, act: () => pick(id) }));
    // the rows as tiles: each its own glass (WebGL liquid glass unless row_glass names another)
    const tiles = c.row_style === "tiles";
    const tile = tiles ? act(liqPart(c.row_glass, c.row_color), c, "row") : undefined;
    const disc = c.icon_glass && c.icon_glass !== "none" ? act(liqPart(c.icon_glass, c.icon_color), c, "icon") : undefined;
    return html`<div class="frame surface">${c.filters === false || this._lent
        ? nothing
        : html`<div class="filters" role="tablist">
            ${chips.map(
              ([id, name]) => html`<button
                class="chip ${id === filter ? "on" : `${chip.cls}`}"
                style=${id === filter ? "" : chip.style}
                role="tab"
                aria-selected=${id === filter ? "true" : "false"}
                @click=${() => (haptic("selection"), pick(id))}
              >
                ${name}
              </button>`,
            )}
          </div>`}
      ${shown.length
        ? html`<div class="rows ${tiles ? "tiles" : ""}">
            ${repeat(shown, key, (n) => {
              const color = tintOf(n);
              const icon = n.icon || this._category(n.category)?.icon || ICON[n.level as Level] || ICON.info;
              return html`<div
                class="row ${tile?.cls ?? ""} ${n.level} ${unread(n) ? "unread" : ""} ${n.important ? "important" : ""} ${this._linkOf(n) ? "link" : ""} ${this._leaving.includes(n.id) ? "gone" : ""}"
                style=${tile?.style ?? ""}
                @click=${() => this._go(n)}
              >
                <span class="disc ${disc ? `mat ${disc.cls}` : ""}" style=${[color ? `--c:${color}` : "", disc?.style ?? ""].filter(Boolean).join(";")}><ha-icon class="lvl" .icon=${icon}></ha-icon></span>
                <span class="txt">
                  <span class="title">${n.title || n.message}</span>
                  ${n.title && n.message ? html`<span class="msg">${n.message}</span>` : nothing}
                </span>
                <span class="ago">${this._when(n.time)}</span>
                <button class="x" aria-label=${tr("Dismiss")} @click=${(e: Event) => this._dismiss(n, e)}>
                  <ha-icon icon="mdi:close"></ha-icon>
                </button>
              </div>`;
            })}
          </div>`
        : html`<div class="none">
            <ha-icon icon="mdi:bell-check-outline"></ha-icon>
            <span>${filter === "unread" ? tr("Nothing unread") : tr("Nothing new")}</span>
          </div>`}</div>`;
  }

  protected override render() {
    const c = this._config;
    if (!c || !this._hass) return nothing;
    if (c.place === "list") {
      if (!this._seenLoaded) void this._loadSeen();
      return this._renderList();
    }
    const all = this._notes();
    // the dismissed stay hidden until the sensor (or the snooze) takes them away
    for (const id of this._gone) if (!all.some((n) => n.id === id)) this._gone.delete(id);
    let notes = all.filter((n) => !this._gone.has(n.id));
    // the front one went away by itself: bounce and up, like a dismissed one
    const was = this._shownTop;
    if (was && !this._exiting && !this._gone.has(was.id) && !this._leaving.includes(was.id) && !notes.some((n) => n.id === was.id)) {
      this._exiting = was;
      setTimeout(() => {
        if (this._exiting?.id === was.id) {
          if (was.id === this._topId) this._fromAbove = !this._fromAbove;
          this._exiting = undefined;
          this._shownTop = undefined;
          this.requestUpdate();
        }
      }, 380);
    }
    if (this._exiting) notes = [this._exiting, ...notes.filter((n) => n.id !== this._exiting!.id)];
    this._shownTop = this._exiting ? this._shownTop : notes[0];
    this.toggleAttribute("empty", !notes.length);
    this.toggleAttribute("block", c.place === "block");
    this.toggleAttribute("overlay", c.place === "overlay");

    if (!notes.length) {
      this._floatTpl = undefined;
      return nothing;
    }
    const top = notes[0];
    // a message not seen before drops in from the top – keyed by id and time, so one sent
    // again under the same id (replacing the old one) arrives anew too
    const key = (n: Note) => `${n.id}@${n.time ?? ""}`;
    const fresh = new Set(notes.filter((n) => !this._known.has(key(n))).map(key));
    if (!this._known.has(key(top))) this._fresh = key(top);
    const leavingTop = this._leaving.includes(top.id) || this._exiting?.id === top.id;
    for (const n of notes) this._known.add(key(n));
    const more = notes.length - 1;
    const block = c.place === "block" || c.place === "overlay";
    const pos = block || this._shift === undefined ? "" : this._shift === 0 ? "right:0" : `right:${this._shift}px`;
    const maxw = !block && this._maxw ? `;--maxw:${this._maxw}px` : "";
    // the chips' glass – except the phone's floating window, which has the list's own
    const glass = "control glass";
    // the others wait behind it, one peeking out below and one above; the next one (in turn
    // from below and from above) moves to the middle when the front one leaves
    this._topId = top.id;
    const next = this._fromAbove ? "up" : "down";
    const other = next === "up" ? "down" : "up";
    const backs = notes.length > 2 ? [next, other] : notes.length > 1 ? [next] : [];
    const row = (n: Note) => html`<div
      class="item ${n.level} ${this._leaving.includes(n.id) || this._exiting?.id === n.id ? "lift" : ""} ${fresh.has(key(n)) ? "drop" : ""}"
    >
      <button class="x" aria-label=${tr("Dismiss")} @click=${(e: Event) => this._dismiss(n, e)}>
        <ha-icon icon="mdi:close"></ha-icon>
      </button>
      ${this._row(n, false)}
    </div>`;
    // on a phone: no pill – the window with every message drops in straight away, floating
    // over the panel; a new message drops into it from the top, a dismissed one goes up
    if (c.place === "overlay") {
      this._floatTpl = html`<div class="wrap overlay ${leavingTop && notes.length === 1 ? "leave" : ""}">
        <div class="list sheet">${repeat(notes, (n) => key(n), row)}</div>
      </div>`;
      return nothing;
    }
    // the list: drawn on the page's body as well, over every card around
    this._floatTpl = this._open
      ? html`<div class="list float" style="--maxw:${this._maxw ?? 420}px">${repeat(notes, (n) => key(n), row)}</div>`
      : undefined;
    return html`<div class="wrap ${block ? "block" : "between"} ${leavingTop ? (notes.length === 1 ? "leave" : "advance") : ""}" style="--h:${c.size ?? 36}px;${pos}${maxw}">
      ${backs.map((side, i) => html`<span class="back ${glass} ${side} ${i === 0 ? "next" : ""}" aria-hidden="true"></span>`)}
      <button class="pill ${glass} ${top.level}" @click=${() => (haptic("selection"), (this._open = !this._open))} aria-expanded=${this._open}>
        <span class="x" role="button" aria-label=${tr("Dismiss")} @click=${(e: Event) => this._dismiss(top, e)}>
          <ha-icon icon="mdi:close"></ha-icon>
        </span>
        ${repeat(
          [top],
          (n) => key(n),
          (n) => html`<span class="cur ${this._fresh === key(n) ? "drop" : ""}" @animationend=${() => (this._fresh = undefined)}>${this._row(n, true)}</span>`,
        )}
        ${more ? html`<span class="more">+${more}</span>` : nothing}
      </button>

    </div>`;
  }

  static override styles = [
    GlassElement.styles,
    control,
    materials,
    css`
      :host {
        display: block;
        position: relative;
        z-index: 4;
        --n-info: var(--g-text);
        --n-warning: var(--glass-color-orange, #ff9f0a);
        --n-alert: var(--glass-color-red, #ff453a);
      }
      /* between the chips and the portraits: takes no room of its own, the pill hangs from its right edge */
      :host(:not([empty])) {
        align-self: stretch;
        width: 0;
        min-width: 0;
        flex: none !important;
      }
      :host([empty]) {
        display: none;
      }
      .wrap.between {
        position: absolute;
        top: 50%;
        right: 0;
        transform: translateY(-50%);
      }
      .wrap.block {
        position: relative;
      }
      :host([block]:not([empty])) {
        width: auto;
        flex: 1 1 100% !important;
      }
      .pill {
        display: flex;
        align-items: center;
        gap: 8px;
        height: var(--h);
        max-width: min(420px, 70vw, var(--maxw, 420px));
        box-sizing: border-box;
        padding: 0 12px 0 4px;
        border-radius: 999px;
        font: inherit;
        text-align: left;
        color: var(--g-text);
        cursor: pointer;
        overflow: hidden;
        -webkit-tap-highlight-color: transparent;
      }
      .pill {
        position: relative;
        z-index: 1;
      }
      /* the waiting ones peek out above and below the front one, fainter */
      .back {
        position: absolute;
        inset: 0;
        z-index: 0;
        border-radius: 999px;
        pointer-events: none;
        opacity: 0.6;
        transition:
          transform 0.4s cubic-bezier(0.2, 1.2, 0.4, 1),
          opacity 0.4s ease;
      }
      /* offset only up and down – the same width and left edge as the front one */
      .back.up {
        transform: translateY(-8px);
      }
      .back.down {
        transform: translateY(8px);
      }
      /* the front one leaves: the next one moves to the middle */
      .advance .back.next {
        transform: none;
        opacity: 1;
      }
      .advance .pill {
        animation: lift-pill 0.38s cubic-bezier(0.5, 0, 0.75, 0) forwards;
      }
      /* overlay: the message covers the whole panel it sits in */
      /* overlay: only marks out the panel (the window floats in the top layer) – taps go through */
      :host([overlay]:not([empty])) {
        position: absolute !important;
        inset: 0;
        width: auto;
        flex: none !important;
        z-index: 5;
        pointer-events: none;
      }
      /* a pill across the panel, centred in its height (the panel's own cards hidden meanwhile) */
      .wrap.overlay {
        position: fixed;
        inset: auto;
        margin: 0;
        padding: 0;
        border: 0;
        background: none;
        color: inherit;
        overflow: visible;
        pointer-events: auto;
      }
      /* the window itself: the list's look, in place – fuller, so the panel under it can't be
         read even before the blur is there */
      .list.sheet {
        position: relative;
        width: auto;
        animation: none;
        background-color: rgba(28, 32, 56, 0.88);
      }
      /* arriving: by position only – fading it would switch the blur off until the end */
      :host(:not([empty])) .wrap.overlay {
        animation: arrive 0.7s ease-out;
      }
      @keyframes arrive {
        0% {
          translate: 0 -110%;
        }
        45% {
          translate: 0 8px;
        }
        70% {
          translate: 0 -3px;
        }
        88% {
          translate: 0 1px;
        }
        100% {
          translate: 0 0;
        }
      }
      .item.drop {
        animation: drop 0.7s ease-out;
      }
      /* on a phone: a floating window, like the list's – dark glass, a deep shadow, white text;
         the panel under it shows through, blurred */
      .overlay .pill,
      .overlay .back {
        border-radius: 22px;
        background: var(--glass-control-bg) !important;
        box-shadow: var(--glass-control-shadow), 0 12px 32px rgba(0, 0, 0, 0.3) !important;
        -webkit-backdrop-filter: blur(calc(24px * var(--glass-blur-scale, 1))) saturate(160%);
        backdrop-filter: blur(calc(24px * var(--glass-blur-scale, 1))) saturate(160%);
        border: 0 !important;
      }
      .overlay .pill {
        padding: 0 6px 0 14px;
        gap: 10px;
        color: var(--glass-home-side-text, #fff);
        --g-text: var(--glass-home-side-text, #fff);
        --g-text-2: var(--glass-home-side-text-2, rgba(235, 235, 245, 0.6));
        --n-info: #fff;
      }
      .overlay .pill.alert {
        box-shadow:
          inset 0 0 0 1.5px color-mix(in srgb, var(--n-alert) 70%, transparent),
          0 12px 32px rgba(0, 0, 0, 0.3) !important;
      }
      .overlay .back {
        box-shadow: 0 6px 16px rgba(0, 0, 0, 0.2) !important;
      }
      .overlay .txt {
        flex: 1;
        flex-direction: column;
        align-items: stretch;
        gap: 2px;
      }
      .overlay .title,
      .overlay .msg {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .overlay .title {
        font-size: 15px;
      }
      .overlay .msg {
        font-size: 13px;
      }
      .overlay .lvl {
        --mdc-icon-size: 24px;
      }
      .block .pill {
        width: 100%;
        max-width: none;
      }
      .pill.alert {
        box-shadow:
          inset 0 0 0 1.5px color-mix(in srgb, var(--n-alert) 70%, transparent),
          0 4px 12px rgba(0, 0, 0, 0.1);
      }
      .cur {
        flex: 1;
        min-width: 0;
        display: flex;
      }
      /* a new message drops in from above */
      /* arriving: down from above, a little past its place, a bounce back – then still */
      .cur.drop {
        animation: drop 0.7s ease-out;
      }
      @keyframes drop {
        0% {
          transform: translateY(-120%);
          opacity: 0;
        }
        45% {
          transform: translateY(14%);
          opacity: 1;
        }
        70% {
          transform: translateY(-6%);
        }
        88% {
          transform: translateY(2%);
        }
        100% {
          transform: none;
        }
      }
      @keyframes open {
        from {
          opacity: 0;
          translate: 0 -8px;
        }
      }
      /* dismissed: up and away – the message alone, or the whole pill with the last one */
      .lift {
        animation: lift 0.38s cubic-bezier(0.5, 0, 0.75, 0) forwards;
      }
      .wrap.leave {
        animation: lift-pill 0.38s cubic-bezier(0.5, 0, 0.75, 0) forwards !important;
      }
      @keyframes lift {
        to {
          transform: translateY(-120%);
          opacity: 0;
        }
      }
      @keyframes lift-pill {
        to {
          translate: 0 -32px;
          opacity: 0;
        }
      }
      :host(:not([empty])) .wrap {
        animation: appear 0.7s ease-out;
      }
      @keyframes appear {
        0% {
          opacity: 0;
          translate: 0 -32px;
        }
        45% {
          opacity: 1;
          translate: 0 6px;
        }
        70% {
          translate: 0 -3px;
        }
        88% {
          translate: 0 1px;
        }
        100% {
          translate: 0 0;
        }
      }
      .note {
        flex: 1;
        min-width: 0;
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .lvl {
        flex: none;
        --mdc-icon-size: 18px;
        display: flex;
        color: var(--n-info);
      }
      .warning .lvl {
        color: var(--n-warning);
      }
      .alert .lvl {
        color: var(--n-alert);
      }
      .pill.alert .lvl {
        animation: pulse 1.8s ease-in-out infinite;
      }
      @keyframes pulse {
        50% {
          opacity: 0.45;
        }
      }
      .txt {
        min-width: 0;
        display: flex;
        align-items: baseline;
        gap: 6px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .title {
        font-size: 12.5px;
        font-weight: 600;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .msg {
        font-size: 12px;
        color: var(--g-text-2);
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .more {
        flex: none;
        font-size: 11.5px;
        font-weight: 700;
        padding: 2px 7px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.18);
      }
      .x {
        flex: none;
        width: calc(var(--h) - 10px);
        height: calc(var(--h) - 10px);
        padding: 0;
        border: 0;
        border-radius: 50%;
        display: grid;
        place-items: center;
        background: none;
        color: var(--g-text-2);
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
      }
      .x ha-icon {
        --mdc-icon-size: 16px;
        display: flex;
      }
      /* the list: under the pill (placed there in the top layer), every message with its age and ✕ */
      .list.float {
        pointer-events: auto;
      }
      .list {
        position: fixed;
        inset: auto;
        margin: 0;
        border: 0;
        width: min(420px, 86vw, max(var(--maxw, 420px), 280px));
        max-height: 60vh;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding: 6px;
        border-radius: 22px;
        background: var(--glass-control-bg);
        box-shadow: var(--glass-control-shadow), 0 12px 32px rgba(0, 0, 0, 0.25);
        -webkit-backdrop-filter: blur(calc(24px * var(--glass-blur-scale, 1))) saturate(160%);
        backdrop-filter: blur(calc(24px * var(--glass-blur-scale, 1))) saturate(160%);
        color: var(--glass-home-side-text, #fff);
        --g-text: var(--glass-home-side-text, #fff);
        --g-text-2: var(--glass-home-side-text-2, rgba(235, 235, 245, 0.6));
        --n-info: #fff;
        animation: open 0.25s ease;
      }
      .item {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 8px 10px 8px 4px;
        border-radius: 16px;
      }
      .item + .item {
        border-top: 0.5px solid rgba(255, 255, 255, 0.1);
      }
      /* in the list the whole message, wrapped */
      .item .txt {
        flex: 1;
        flex-direction: column;
        align-items: flex-start;
        gap: 2px;
        white-space: normal;
      }
      .item .title,
      .item .msg {
        overflow: visible;
        white-space: normal;
        overflow-wrap: anywhere;
      }
      .ago {
        flex: none;
        font-size: 11px;
        color: var(--g-text-2);
      }
      /* ---- list: every message in a list of its own (an alerts pop-up) ---- */
      :host([list]) {
        display: flex;
        flex-direction: column;
        width: auto;
        min-width: 0;
        /* no taller than the pop-up gives it: its alerts scroll inside */
        min-height: 0;
        align-self: stretch;
        flex: 1 1 auto !important;
        container-type: inline-size;
      }
      /* its own tile, as the schedule's: the dashboard's card glass */
      :host([list]) .frame {
        position: relative;
        isolation: isolate;
        box-sizing: border-box;
        flex: 1;
        min-height: 0;
        max-height: 100%;
        padding: 16px 18px 8px;
        border-radius: var(--g-radius-lg);
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }
      /* in a pop-up as tall as it lets it: the filters stay, the alerts scroll under them – not the pop-up */
      :host([list]) .rows {
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        scrollbar-width: none;
        margin: 0 -18px;
        padding: 0 18px;
      }
      :host([list]) .rows.scrolls {
        overscroll-behavior: contain;
      }
      :host([list]) .rows::-webkit-scrollbar {
        display: none;
      }
      .filters {
        flex: none;
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        padding: 0 0 12px;
      }
      .chip {
        height: 32px;
        padding: 0 14px;
        border-radius: 999px;
        border: none;
        font: inherit;
        font-size: 13px;
        font-weight: 500;
        color: var(--g-text);
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        transition: background 0.2s, color 0.2s;
      }
      .chip.on {
        background: var(--glass-accent, var(--g-text));
        color: #fff;
        font-weight: 600;
      }
      .rows {
        display: flex;
        flex-direction: column;
      }
      :host([list]) .row {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr) auto auto;
        align-items: center;
        gap: 14px;
        padding: 12px 6px 12px 4px;
        border-top: 0.5px solid color-mix(in srgb, var(--g-text) 12%, transparent);
        transition: opacity 0.3s, transform 0.3s;
      }
      :host([list]) .row:first-child {
        border-top: none;
      }
      :host([list]) .row.link {
        cursor: pointer;
      }
      :host([list]) .row.gone {
        opacity: 0;
        transform: translateX(24px);
      }
      /* tiles: each row a glass tile, a gap between them instead of lines */
      .rows.tiles {
        gap: 8px;
        padding-top: 2px;
        padding-bottom: 2px;
      }
      :host([list]) .rows.tiles .row {
        position: relative;
        border-top: none;
        border-radius: var(--glass-radius, 22px);
        padding: 10px 10px 10px 10px;
      }
      /* a material of its own: the glass behind the icon, the icon in the level's or category's colour */
      .disc.mat {
        position: relative;
        overflow: hidden;
      }
      .disc {
        --c: var(--g-text);
        display: grid;
        place-items: center;
        width: 42px;
        height: 42px;
        border-radius: 50%;
        background: color-mix(in srgb, var(--c) 14%, transparent);
        color: var(--c);
      }
      :host([list]) .disc .lvl {
        --mdc-icon-size: 20px;
        color: inherit;
        animation: none;
      }
      :host([list]) .txt {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
        white-space: normal;
      }
      :host([list]) .title {
        font-size: 15px;
        font-weight: 500;
        color: var(--g-text);
        overflow: visible;
        white-space: normal;
        overflow-wrap: anywhere;
      }
      /* unread: the title stronger (no dot) */
      :host([list]) .row.unread .title {
        font-weight: 700;
      }
      :host([list]) .msg {
        font-size: 13px;
        color: var(--g-text-2);
        overflow: visible;
        white-space: normal;
        overflow-wrap: anywhere;
      }
      :host([list]) .ago {
        font-size: 12px;
        white-space: nowrap;
        color: var(--g-text-2);
      }
      :host([list]) .x {
        position: static;
        display: grid;
        place-items: center;
        width: 32px;
        height: 32px;
        border: none;
        border-radius: 50%;
        background: none;
        color: var(--g-text);
        cursor: pointer;
        opacity: 0.8;
      }
      :host([list]) .x:hover {
        background: color-mix(in srgb, var(--g-text) 8%, transparent);
      }
      .none {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 10px;
        padding: 48px 0;
        color: var(--g-text-2);
        font-size: 14px;
      }
      .none ha-icon {
        --mdc-icon-size: 36px;
        opacity: 0.7;
      }
      @container (max-width: 520px) {
        :host([list]) .row {
          grid-template-columns: auto minmax(0, 1fr) auto;
        }
        :host([list]) .ago {
          grid-column: 2;
          grid-row: 2;
        }
        :host([list]) .x {
          grid-column: 3;
          grid-row: 1 / span 2;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .cur.drop,
        .lift,
        .wrap,
        .list,
        .pill.alert .lvl {
          animation: none !important;
        }
      }
    `,
  ];
}

registerCard("glass-notifications", GlassNotifications, {
  name: "Glass – notifications",
  description: "Messages from automations and alerts from conditions, in one pill that drops in from the top.",
});
