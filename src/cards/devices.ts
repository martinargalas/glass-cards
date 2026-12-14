import { css, html, nothing, type PropertyValues } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { tr } from "../i18n";
import { GlassElement } from "../core/glass-element";
import type { BaseCardConfig, HomeAssistant } from "../core/types";
import { registerCard } from "../core/registry";
import { control } from "../core/styles";
import { makeEditor } from "../editor/editor";
import { devicesSpec } from "../editor/specs";
import { buildChildren, forward, type ChildEl, type Mode } from "../core/container";
import { resolveGlass, settings } from "../core/settings";
import { getSelected, onSelected, setDefault, setOptions, setSelected } from "../core/select";
import { chipRow, chipStyles, revealPicked, type Chip } from "../core/chips";
import { act, liqPart, materials, type Material } from "../core/materials";
import { LiquidController } from "../core/liquid";
import { wallpaperElement } from "../core/liquid-gl";
import { DEFAULT_CATEGORIES, DEVICE_CATEGORIES, categoryOf, shownCategory, deviceCard, roomOf, type DeviceCategory } from "../core/device-kinds";

/**
 * Every device of the home in one place, by what it is: lights, blinds, sound, cleaning, appliances,
 * switches & sockets, locks & gates – each a heading over its tiles. Chips on top pick a category
 * and a room; the tiles scroll under them. A tile is one of the cards' own (glass-tile, a machine's
 * glass-appliance as a tile), small and alike; a tap opens its sidebar from the side, its switch
 * switches it.
 *
 *   type: custom:glass-devices
 *   devices:
 *     - light.floor_lamp                    # its category by what it is, its room by its area
 *     - entity: cover.office
 *       room: Office                        # the room (default: its area)
 *       name: Office blind                  # any glass-tile option: name, icon, image, size, scenes…
 *     - entity: sensor.washer_job_state
 *       kind: washer                        # a machine: glass-appliance's options (kind, progress, remaining…)
 *       category: appliances                # the category (default: by what it is)
 *     - entity: camera.garden
 *       card: { type: custom:glass-camera, entity: camera.garden }   # any card in a tile's place
 *   categories:                             # which, in which order, their names and icons (default: all, as below)
 *     - lights
 *     - { id: cleaning, name: Cleaning, icon: mdi:broom, size: large }
 *   filters: true                           # the categories' chips (default on) – outside: picked elsewhere, by a
 *                                           #   glass-tabs without tabs (group: devices) in the pop-up's header
 *   room_filter: true                       # the rooms' chips (default on, with two rooms or more) – outside: picked
 *                                           #   elsewhere, by the pop-up's dock (bottom_menu: select, menu_group: devices_room)
 *   headings: true                          # a heading over each category (default on)
 *   label: room                             # under a tile's name: room (default), none
 *   size: small                             # the tiles: small (default) or large – a category's own `size` wins
 *   min_width: 168                          # px: a tile's least width – as many columns as fit
 *   tile_height: 150                        # px: a small tile's height (a large one's: twice)
 *   sidebar_side: right                     # where a tile's sidebar comes from: right (default) | left
 *   tile: { toggle_glass: liquid-gl }       # options every tile gets
 *   group: devices                          # the select group of the category picked (rooms: <group>_room) –
 *                                           #   cards elsewhere can show for it (visibility: condition select)
 *   filter_glass: liquid-gl                 # the chips' material (default: the control glass)
 *
 * Categories: lights, blinds, sound, cleaning (vacuums, mops, mowers), appliances, switches, locks, other.
 */
interface DeviceItem {
  entity?: string;
  room?: string;
  category?: string;
  card?: BaseCardConfig;
  [k: string]: unknown;
}

interface CategoryConfig extends DeviceCategory {
  size?: "small" | "large";
}

/** cards built at once when it opens, then this many a frame */
const FIRST = 12;
const STEP = 8;

/** a picker turned off: false, or "off" from the editor */
const off = (v: unknown) => v === false || v === "off";

interface DevicesConfig extends BaseCardConfig {
  /** the devices: an entity, or `{ entity, name, icon, room, category, size, … }` – a robot's or an appliance's own options go on it too */
  devices: (string | DeviceItem)[];
  /** the categories to show and their order: an id (lights, blinds, sound, cleaning, appliances, switches, locks, other) or `{ id, name, icon, size }` – default lights, blinds, cleaning, appliances, other (speakers among the appliances, sockets and locks under other) */
  categories?: (string | CategoryConfig)[];
  /** the category chips on top (default shown) – outside: none here, a glass-tabs without tabs of the same group picks (in the pop-up's header) */
  filters?: boolean | "outside" | "off";
  /** the room chips (default shown, once there are two rooms) – outside: none here, the pop-up's dock picks (bottom_menu: select, menu_group: <group>_room) */
  room_filter?: boolean | "outside" | "off";
  /** a heading with the count over each category (default shown) */
  headings?: boolean;
  /** what a small tile says under its name: room (default) or none */
  label?: "room" | "none";
  /** the tiles' size: small (default) or large */
  size?: "small" | "large";
  /** a tile's least width in px (default 168) – as many columns as fit */
  min_width?: number;
  /** a tile's height in px (default 150) */
  tile_height?: number;
  /** where a device's sidebar comes from: right (default, as every sidebar) or left */
  sidebar_side?: "left" | "right";
  /** options for every tile (a glass-tile's: show_state, icon_glass…) */
  tile?: Record<string, unknown>;
  /** the select group of the category picked (the room's: <group>_room) – cards elsewhere can show for it with the visibility condition `select` */
  group?: string;
  filter_glass?: Material;
  filter_color?: string;
}

interface Entry {
  key: string;
  item: DeviceItem;
  cat: string;
  room?: string;
}

const ALL = "all";
const item = (x: string | DeviceItem): DeviceItem => (typeof x === "string" ? { entity: x } : x);

class GlassDevices extends GlassElement<DevicesConfig> {
  static override properties = { ...GlassElement.properties, _cat: { state: true }, _room: { state: true } };
  declare _cat: string;
  declare _room: string;
  private _entries: Entry[] = [];
  private _els = new Map<string, ChildEl>();
  private _builtFor = "";
  private _mode: Mode = settings.mode;
  private _unsub: (() => void)[] = [];
  /** the category and room chips as last drawn – offered to pickers elsewhere once drawn */
  private _offer?: [Chip[], Chip[]];

  constructor() {
    super();
    // the chips in a WebGL material of their own (filter_glass): over the wallpaper
    new LiquidController(this, ".liq", undefined, undefined, () => wallpaperElement());
    this._cat = ALL;
    this._room = ALL;
  }

  static getConfigElement() {
    return makeEditor(devicesSpec);
  }

  static getStubConfig(hass?: HomeAssistant) {
    const ids = Object.keys(hass?.states ?? {});
    const some = (d: string, n: number) => ids.filter((x) => x.startsWith(`${d}.`)).slice(0, n);
    return { devices: [...some("light", 4), ...some("cover", 2), ...some("media_player", 2), ...some("switch", 2)] };
  }

  protected override validateConfig(c: DevicesConfig) {
    if (!Array.isArray(c.devices)) throw new Error("`devices` must be a list");
    return c;
  }

  protected watchedEntities(c: DevicesConfig) {
    // the headings' counts (how many are on) and the rooms (areas): the tiles watch their own states
    return c.devices.map((x) => String(item(x).entity ?? ""));
  }

  private get _group() {
    return this._config?.group ?? "devices";
  }

  override connectedCallback() {
    super.connectedCallback();
    const g = this._group;
    setDefault(g, ALL);
    setDefault(`${g}_room`, ALL);
    this._cat = getSelected(g) ?? ALL;
    this._room = getSelected(`${g}_room`) ?? ALL;
    this._unsub = [onSelected(g, (id) => (this._cat = id)), onSelected(`${g}_room`, (id) => (this._room = id))];
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this._unsub.forEach((f) => f());
    this._unsub = [];
  }

  /** Called by the parent container: the tiles with that mode's overrides. */
  setMode(mode: Mode) {
    if (mode === this._mode) return;
    this._mode = mode;
    this._builtFor = "";
    this.requestUpdate();
  }

  /** Every category in the card's order (its own names, icons, size), the rest of the known ones after. */
  private _categories(): CategoryConfig[] {
    const own = (this._config.categories ?? []).map((x) => (typeof x === "string" ? { id: x } : x));
    const known = new Map(DEVICE_CATEGORIES.map((x) => [x.id, x]));
    const list: CategoryConfig[] = own.length ? own : DEFAULT_CATEGORIES.map((id) => ({ id }));
    return list.map((x) => ({ ...known.get(x.id), ...x, name: x.name ?? (known.get(x.id)?.name ? tr(known.get(x.id)!.name) : x.id) }));
  }

  /** The devices with their category and room – and their cards, made again only when what makes them changed. */
  private _build(hass: HomeAssistant) {
    const c = this._config;
    const cats = this._categories();
    const sizeOf = new Map(cats.map((x) => [x.id, x.size ?? c.size ?? "small"]));
    const shown = new Set(cats.map((x) => x.id));
    const entries: Entry[] = [];
    const configs: BaseCardConfig[] = [];
    const glass = resolveGlass(settings.tile_glass ?? this._config.glass);
    c.devices.forEach((raw, i) => {
      const it = item(raw);
      const id = String(it.entity ?? "");
      if (!id && !it.card) return;
      // its own category, or the one it is folded into (a speaker among the appliances, unless Sound is listed)
      const cat = shownCategory(String(it.category ?? (id ? categoryOf(hass, id, it.kind as string | undefined) : "other")), shown);
      // not a category the card shows: left out
      if (c.categories?.length && !cats.some((x) => x.id === cat)) return;
      // a room picked in the editor is an area's id: its name
      const areas = (hass as unknown as { areas?: Record<string, { name?: string }> }).areas;
      const room = it.room ? (areas?.[it.room]?.name ?? it.room) : id ? roomOf(hass, id) : undefined;
      entries.push({ key: `${i}:${id}`, item: it, cat, room });
      configs.push(
        deviceCard(hass, it as Record<string, unknown>, {
          size: sizeOf.get(cat) ?? "small",
          side: c.sidebar_side ?? "right",
          label: c.label === "none" ? undefined : room,
          tile: c.tile,
        }),
      );
    });
    const sig = JSON.stringify([configs, this._mode]);
    if (sig === this._builtFor) return;
    this._builtFor = sig;
    const opts = { nested: true, glass, mode: this._mode };
    // in the order they show: category by category
    const at = new Map(cats.map((x, i) => [x.id, i]));
    const order = entries.map((_, i) => i).sort((a, b) => (at.get(entries[a].cat) ?? 99) - (at.get(entries[b].cat) ?? 99) || a - b);
    // opened anew (a pop-up builds its cards each time): the first screenful now, the rest a few at a time in
    // the frames after – forty cards at once would hold up the pop-up coming in. Changed later: all at once.
    const now = this._els.size ? order.length : Math.min(order.length, FIRST);
    const make = (idx: number[], reuse: ChildEl[]) => {
      const els = buildChildren(
        idx.map((i) => configs[i]),
        hass,
        { ...opts, reuse },
      );
      // an appliance's tile alike its neighbours: the tile inside it on the same glass, as nested as they are
      for (const el of els) if (el.localName === "glass-appliance") el.setAttribute("nested-tile", "");
      return idx.map((i, k) => [entries[i].key, els[k]] as const);
    };
    this._entries = entries;
    this._els = new Map(make(order.slice(0, now), [...this._els.values()]));
    let done = now;
    const more = () => {
      if (this._builtFor !== sig || done >= order.length) return;
      const next = order.slice(done, done + STEP);
      done += next.length;
      for (const [k, el] of make(next, [])) this._els.set(k, el);
      if (this._hass) forward(next.map((i) => this._els.get(entries[i].key)!).filter(Boolean), this._hass);
      this.requestUpdate();
      if (done < order.length) requestAnimationFrame(() => setTimeout(more));
    };
    if (done < order.length) requestAnimationFrame(() => setTimeout(more));
  }

  protected override forwardHass(hass: HomeAssistant) {
    forward([...this._els.values()], hass);
  }

  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    revealPicked(this.renderRoot);
    if (!this._offer) return;
    setOptions(this._group, this._offer[0]);
    setOptions(`${this._group}_room`, this._offer[1]);
  }

  protected override willUpdate(changed: PropertyValues) {
    super.willUpdate(changed);
    if (this._config && this._hass) this._build(this._hass);
  }

  override setConfig(config: DevicesConfig) {
    super.setConfig(config);
    this._builtFor = "";
  }

  private _pick(kind: "cat" | "room", id: string) {
    setSelected(kind === "cat" ? this._group : `${this._group}_room`, id);
    // back to the top of the list: the chips stay, the tiles start again
    this.renderRoot.querySelector(".scroll")?.scrollTo({ top: 0 });
  }

  protected override render() {
    const c = this._config;
    if (!c || !this._hass) return nothing;
    const hass = this._hass;
    const cats = this._categories();
    // the rooms there are, in the order the devices name them
    const rooms = [...new Set(this._entries.map((e) => e.room).filter((r): r is string => !!r))];
    // no room picker anywhere: every room (not one picked before, out of sight)
    const room = !off(c.room_filter) && rooms.includes(this._room) ? this._room : ALL;
    // a room picked before that isn't here (any more): every room
    const inRoom = (e: Entry) => room === ALL || e.room === room;
    const shown = this._entries.filter((e) => room === ALL || e.room === room);
    const present = cats.filter((x) => shown.some((e) => e.cat === x.id));
    const cat = !off(c.filters) && present.some((x) => x.id === this._cat) ? this._cat : ALL;
    const chip = c.filter_glass ? act(liqPart(c.filter_glass, c.filter_color), c, "filter") : undefined;
    const catChips: Chip[] = [{ id: ALL, name: tr("All") }, ...present.map((x) => ({ id: x.id, name: x.name, icon: x.icon }))];
    const roomChips: Chip[] = [{ id: ALL, name: tr("All rooms") }, ...rooms.map((r) => ({ id: r, name: r }))];
    const onOf = (e: Entry) => {
      const st = e.item.entity ? hass.states[String(e.item.entity)] : undefined;
      return !!st && !["off", "idle", "standby", "closed", "unavailable", "unknown", "docked", "locked", "paused"].includes(st.state);
    };
    const showRooms = !off(c.room_filter) && c.room_filter !== "outside" && rooms.length > 1;
    const showCats = !off(c.filters) && c.filters !== "outside";
    // what can be picked, for a picker elsewhere (a glass-tabs in the header, the pop-up's dock)
    this._offer = [catChips, roomChips];
    const style = `--min:${c.min_width ?? 168}px;--h:${c.tile_height ?? 150}px`;
    return html`<div class="frame ${this.tile}" style=${style}>
      ${!showCats && !showRooms
        ? nothing
        : html`<div class="filters">
            ${!showCats ? nothing : chipRow(catChips, cat, (id) => this._pick("cat", id), chip, tr("Categories"))}
            ${showRooms ? chipRow(roomChips, room, (id) => this._pick("room", id), chip, tr("Rooms")) : nothing}
          </div>`}
      <div class="scroll">
        ${present.length
          ? repeat(
              cats,
              (x) => x.id,
              (x) => {
                const all = this._entries.filter((e) => e.cat === x.id);
                const here = all.filter(inRoom);
                const hidden = !here.length || (cat !== ALL && cat !== x.id);
                const on = here.filter(onOf).length;
                const large = (x.size ?? c.size) === "large";
                return html`<section class="cat ${large ? "large" : ""}" ?hidden=${hidden} data-cat=${x.id}>
                  ${c.headings === false
                    ? nothing
                    : html`<h3>
                        ${x.icon ? html`<ha-icon .icon=${x.icon}></ha-icon>` : nothing}<span class="name">${x.name}</span>
                        <span class="count">${on ? tr("{on} of {n} on").replace("{on}", String(on)).replace("{n}", String(here.length)) : String(here.length)}</span>
                      </h3>`}
                  <div class="grid">
                    ${repeat(
                      all,
                      (e) => e.key,
                      (e) => html`<div class="cell" ?hidden=${!inRoom(e)}>${this._els.get(e.key) ?? nothing}</div>`,
                    )}
                  </div>
                </section>`;
              },
            )
          : html`<div class="empty"><ha-icon icon="mdi:devices"></ha-icon><span>${tr("No devices here")}</span></div>`}
      </div>
    </div>`;
  }

  override getCardSize() {
    return Math.max(3, Math.ceil(this._entries.length / 3) * 3);
  }

  static override styles = [
    GlassElement.styles,
    control,
    chipStyles,
    materials,
    css`
      :host {
        display: block;
        height: 100%;
        min-height: 0;
      }
      /* bare on its pop-up (no tile of its own): the headings in the ink of the glass under them */
      :host([glass="home"]) .frame:not(.own-glass) {
        --g-text: var(--glass-home-text, #1c1c1e);
        --g-text-2: var(--glass-home-text-2, rgba(60, 60, 67, 0.68));
      }
      .frame {
        box-sizing: border-box;
        height: 100%;
        min-height: 0;
        display: flex;
        flex-direction: column;
        border-radius: var(--g-radius-lg);
      }
      .frame.own-glass {
        padding: 16px 18px 0;
      }
      /* the chips stay on top, the tiles scroll under them – not the pop-up */
      .filters {
        flex: none;
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding: 0 2px 16px;
      }
      .scroll {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 26px;
        min-height: 0;
        overflow-y: auto;
        overscroll-behavior: contain;
        scrollbar-width: none;
        /* room for the tiles' shadows and the liquid glass's rim at the edges */
        margin: 0 -8px;
        padding: 2px 8px 24px;
        -webkit-mask-image: linear-gradient(to bottom, transparent 0, #000 14px, #000 calc(100% - 20px), transparent 100%);
        mask-image: linear-gradient(to bottom, transparent 0, #000 14px, #000 calc(100% - 20px), transparent 100%);
      }
      .scroll::-webkit-scrollbar {
        display: none;
      }
      [hidden] {
        display: none !important;
      }
      h3 {
        display: flex;
        align-items: center;
        gap: 10px;
        margin: 6px 4px 14px;
        font-size: var(--gt-category-size, 19px);
        font-weight: var(--gt-category-weight, 650);
        letter-spacing: -0.01em;
        color: var(--gt-category-color, var(--g-text));
      }
      h3 ha-icon {
        --mdc-icon-size: var(--gi-category-size, 22px);
        display: flex;
        color: var(--gi-category-color, var(--g-text-2));
      }
      h3 .count {
        margin-left: auto;
        font-size: 13px;
        font-weight: 500;
        color: var(--g-text-2);
        font-variant-numeric: tabular-nums;
      }
      /* a category out of sight isn't laid out or painted (a long list opens and scrolls lighter); it clips
         what leaves it, so it has room around its tiles for their shadows */
      .cat {
        content-visibility: auto;
        contain-intrinsic-size: auto 480px;
        padding: 12px;
        margin: -12px;
      }
      .grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(min(var(--min), 100%), 1fr));
        grid-auto-rows: var(--h);
        gap: 14px;
      }
      .cat.large .grid {
        grid-template-columns: repeat(auto-fill, minmax(min(calc(var(--min) * 1.5), 100%), 1fr));
        grid-auto-rows: calc(var(--h) * 2);
      }
      .cell {
        min-width: 0;
        display: flex;
      }
      .cell > * {
        flex: 1;
        min-width: 0;
        height: 100%;
      }
      .empty {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 10px;
        min-height: 200px;
        color: var(--g-text-2);
      }
      .empty ha-icon {
        --mdc-icon-size: 36px;
        opacity: 0.6;
      }
    `,
  ];
}

registerCard("glass-devices", GlassDevices, {
  name: "Glass – devices",
  description: "Every device by its kind – lights, blinds, sound, cleaning, appliances, sockets, locks – as tiles, with chips to pick a category and a room.",
});
