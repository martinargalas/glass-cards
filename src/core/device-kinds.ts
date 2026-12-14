import { tr } from "../i18n";
import type { BaseCardConfig, HomeAssistant } from "./types";
import { deviceEntities } from "./sidebar-template";

/**
 * What glass-devices needs to know of a device from its entity alone: its category (lights, blinds…),
 * its room (its area), and the card it shows as – one of ours, small and alike, with its own sidebar.
 */

export interface DeviceCategory {
  id: string;
  name?: string;
  icon?: string;
}

/** Every category there is, in this order; `in`: the one it is shown within when the card doesn't list it of its own. */
export const DEVICE_CATEGORIES: (Required<DeviceCategory> & { in?: string })[] = [
  { id: "lights", name: "category.lights", icon: "mdi:lightbulb-group-outline" },
  { id: "blinds", name: "category.blinds", icon: "mdi:blinds-horizontal" },
  { id: "sound", name: "category.sound", icon: "mdi:speaker-multiple", in: "appliances" },
  { id: "cleaning", name: "category.cleaning", icon: "mdi:robot-vacuum" },
  { id: "appliances", name: "category.appliances", icon: "mdi:washing-machine" },
  { id: "switches", name: "category.switches", icon: "mdi:power-socket-eu", in: "other" },
  { id: "locks", name: "category.locks", icon: "mdi:lock-outline", in: "other" },
  { id: "other", name: "category.other", icon: "mdi:devices" },
];

/** The categories shown when the card lists none: few enough for one row – speakers among the appliances,
 *  sockets and locks under Other. Listed in `categories:`, each has a heading and a chip of its own again. */
export const DEFAULT_CATEGORIES = ["lights", "blinds", "cleaning", "appliances", "other"];

/** The category a device is shown in: its own if the card shows it, else the one it is folded into. */
export function shownCategory(cat: string, shown: Set<string>): string {
  if (shown.has(cat)) return cat;
  const into = DEVICE_CATEGORIES.find((x) => x.id === cat)?.in;
  return into && shown.has(into) ? into : cat;
}

const domainOf = (id: string) => id.split(".")[0];

type Reg = {
  entities?: Record<string, { area_id?: string | null; device_id?: string | null }>;
  devices?: Record<string, { area_id?: string | null }>;
  areas?: Record<string, { name?: string }>;
};

/** Its category by what it is: a cover by its device class (a gate is no blind), a switch a socket… */
export function categoryOf(hass: HomeAssistant | undefined, id: string, kind?: string): string {
  const d = domainOf(id);
  const cls = String(hass?.states[id]?.attributes.device_class ?? "");
  if (kind === "vacuum" || kind === "mower" || d === "vacuum" || d === "lawn_mower") return "cleaning";
  if (kind) return "appliances";
  if (d === "light") return "lights";
  if (d === "cover") return ["gate", "garage", "door"].includes(cls) ? "locks" : "blinds";
  if (d === "lock") return "locks";
  if (d === "media_player") return "sound";
  if (d === "switch" || d === "input_boolean") return "switches";
  if (["fan", "humidifier", "water_heater", "sensor", "binary_sensor"].includes(d)) return "appliances";
  return "other";
}

/** Its room: the entity's area, else its device's – undefined where it has none. */
export function roomOf(hass: HomeAssistant | undefined, id: string): string | undefined {
  const r = hass as unknown as Reg | undefined;
  const e = r?.entities?.[id];
  const area = e?.area_id || (e?.device_id ? r?.devices?.[e.device_id]?.area_id : undefined);
  return area ? (r?.areas?.[area]?.name ?? area) : undefined;
}

/** Options of the device item that are glass-devices' own, not the card's. */
const OWN = new Set(["room", "category", "card"]);

/** The first of the device's entities in these domains whose id says it (its battery, its door…). */
function pick(pool: string[], domains: string[], re: RegExp, but: string[] = []): string | undefined {
  return pool.find((id) => domains.includes(domainOf(id)) && re.test(id.split(".")[1]) && !but.includes(id));
}

/**
 * A robot's sidebar (glass-appliance's lists and cards): what it does (battery, progress, time left), its map
 * with its rooms or zones – a mower's settings in it – and a vacuum's suction and mop: found from its device.
 */
function robotSidebar(hass: HomeAssistant | undefined, id: string, own: Record<string, unknown>): Record<string, unknown> {
  const mower = domainOf(id) === "lawn_mower" || own.kind === "mower";
  const pool = deviceEntities(hass, id).filter((x) => x !== id);
  const out: Record<string, unknown> = {};
  const slot = (k: string, domains: string[], re: RegExp) => {
    if (own[k]) return;
    const hit = pick(pool, domains, re);
    if (hit) out[k] = hit;
  };
  slot("battery", ["sensor"], /battery/);
  slot("progress", ["sensor"], /progress/);
  slot("remaining", ["sensor"], /time_left|remaining/);
  slot("charging", ["binary_sensor", "sensor"], mower ? /charging/ : /phase|charging/);
  const selects = pool.filter((x) => domainOf(x) === "select" && /suction|fan_speed|carpet|boost|passes|wetness|water|mop/.test(x));
  const settings = mower
    ? {
        angle: pick(pool, ["number"], /angle/),
        height: pick(pool, ["number"], /blade_height|cutting_height/),
        speed: pick(pool, ["number"], /working_speed|speed/),
        spacing: pick(pool, ["number"], /spacing/),
      }
    : undefined;
  const tracker = pick(pool, ["device_tracker"], /./);
  const map = mower ? undefined : pick(pool, ["image"], /map/);
  const mapCard =
    own.map_card !== false && (mower ? tracker : map)
      ? {
          type: "custom:glass-room-map",
          entity: id,
          ...(mower ? { tracker, settings: Object.fromEntries(Object.entries(settings!).filter(([, v]) => v)), satellite: false } : { map }),
          ...(own.room_names ? { room_names: own.room_names } : {}),
          ...(!mower && selects.length ? { options: selects.map((entity) => ({ entity })) } : {}),
          view_layout: { height: "380px" },
        }
      : undefined;
  if (mapCard) out.sidebar_cards = [mapCard, ...((own.sidebar_cards as unknown[]) ?? [])];
  else if (selects.length && !own.selects) out.selects = selects;
  // the map on top, what it does under it, then its buttons
  if (!own.panel_order) out.panel_order = ["cards", "pills", "selects", "buttons"];
  return out;
}

/** A lock's sidebar: lock / unlock (open, if it can), its battery and door. */
function lockPanel(hass: HomeAssistant | undefined, id: string): BaseCardConfig {
  const pool = deviceEntities(hass, id).filter((x) => x !== id);
  const act = (service: string, name: string, icon: string) => ({ name: tr(name), icon, action: { action: "perform-action", perform_action: `lock.${service}`, target: { entity_id: id } } });
  // LockEntityFeature.OPEN
  const opens = (Number(hass?.states[id]?.attributes.supported_features ?? 0) & 1) === 1;
  const pills = [pick(pool, ["sensor"], /battery/), pick(pool, ["binary_sensor"], /door|contact|open/)].filter((x): x is string => !!x);
  return {
    type: "custom:glass-device-panel",
    order: ["pills", "buttons"],
    pills: [{ entity: id, name: tr("State"), icon: "mdi:lock-outline" }, ...pills],
    buttons: [act("lock", "Lock", "mdi:lock-outline"), act("unlock", "Unlock", "mdi:lock-open-variant-outline"), ...(opens ? [act("open", "Open", "mdi:door-open")] : [])],
  } as BaseCardConfig;
}

/** What a switch (a socket) draws now and has used: its device's power and energy sensors. */
function meterOf(hass: HomeAssistant | undefined, id: string): { power?: string; energy?: string } {
  const pool = deviceEntities(hass, id).filter((x) => x !== id);
  const cls = (x: string) => String(hass?.states[x]?.attributes.device_class ?? "");
  return {
    power: pool.find((x) => domainOf(x) === "sensor" && (cls(x) === "power" || /_power$/.test(x))),
    energy: pool.find((x) => domainOf(x) === "sensor" && (cls(x) === "energy" || /_energy$/.test(x))),
  };
}

/** A switch's (a socket's) sidebar: its power, what it draws now and how it went the last hours. */
function switchPanel(hass: HomeAssistant | undefined, id: string): BaseCardConfig {
  const { power, energy } = meterOf(hass, id);
  return {
    type: "custom:glass-device-panel",
    switches: [{ entity: id, name: tr("Power"), icon: "mdi:power" }],
    ...(power || energy ? { pills: [power, energy].filter(Boolean) } : {}),
    ...(power ? { charts: [{ entity: power, hours: 12 }] } : {}),
  } as BaseCardConfig;
}

/** A fan's sidebar: its power, speed and modes. */
function fanPanel(id: string): BaseCardConfig {
  return { type: "custom:glass-device-panel", switches: [{ entity: id, name: tr("Power"), icon: "mdi:power" }], numbers: [{ entity: id, name: tr("Speed") }], selects: [{ entity: id, name: tr("Mode") }] } as BaseCardConfig;
}

/**
 * The card a device shows as: a tile of ours (glass-tile, a machine's glass-appliance as a tile), small
 * unless asked otherwise, its sidebar from the side given; the item's own options win.
 */
export function deviceCard(hass: HomeAssistant | undefined, item: Record<string, unknown>, o: { size: string; side: string; label?: string; tile?: Record<string, unknown>; glass?: string }): BaseCardConfig {
  if (item.card && typeof item.card === "object") return item.card as BaseCardConfig;
  const id = String(item.entity);
  const d = domainOf(id);
  const own = Object.fromEntries(Object.entries(item).filter(([k]) => !OWN.has(k)));
  const base: Record<string, unknown> = { size: o.size, panel_side: o.side, ...(o.label ? { label: o.label } : {}), ...(o.tile ?? {}) };
  // a machine: an appliance's tile (its state, its progress, its own sidebar)
  const robot = d === "vacuum" || d === "lawn_mower" || own.kind === "vacuum" || own.kind === "mower";
  if (robot || own.kind || d === "sensor" || d === "water_heater") {
    return { type: "custom:glass-appliance", view: "tile", ...base, ...(robot ? robotSidebar(hass, id, own) : {}), ...own } as BaseCardConfig;
  }
  const panel =
    d === "cover"
      ? { type: "custom:glass-blind", entity: id, show_title: false }
      : d === "media_player"
        ? { type: "custom:glass-media", entity: id }
        : d === "lock"
          ? lockPanel(hass, id)
          : d === "fan"
            ? fanPanel(id)
            : d === "switch" || d === "input_boolean"
              ? switchPanel(hass, id)
              : undefined;
  // a socket says what it draws (18 W) in its corner
  const power = d === "switch" ? meterOf(hass, id).power : undefined;
  // a tap opens the sidebar (a light its own settings: brightness, temperature, colour, its scenes), the switch switches
  return { type: "custom:glass-tile", ...base, ...(panel ? { panel } : {}), ...(power ? { value: power } : {}), tap_opens: "panel", ...own } as BaseCardConfig;
}
