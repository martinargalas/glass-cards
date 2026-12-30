import { isActive } from "./entity-button";
import type { HomeAssistant } from "./types";

type Reg = {
  entities?: Record<string, { area_id?: string | null; device_id?: string | null }>;
  devices?: Record<string, { area_id?: string | null }>;
  areas?: Record<string, { name?: string; floor_id?: string | null }>;
  floors?: Record<string, { floor_id: string; name?: string; level?: number | null; icon?: string | null }>;
};

const areaIdOf = (r: Reg | undefined, id: string): string | undefined => {
  const e = r?.entities?.[id];
  return e?.area_id || (e?.device_id ? r?.devices?.[e.device_id]?.area_id : undefined) || undefined;
};

/** An entity's room: its area's name, else its device's – undefined where it has none. */
export function roomOf(hass: HomeAssistant | undefined, id: string | undefined): string | undefined {
  if (!id) return undefined;
  const r = hass as unknown as Reg | undefined;
  const area = areaIdOf(r, id);
  return area ? (r?.areas?.[area]?.name ?? area) : undefined;
}

/** A room written on a card: an area's id (from the editor's area picker) as its name, a name as it is. */
export function roomName(hass: HomeAssistant | undefined, room: string): string {
  return (hass as unknown as Reg | undefined)?.areas?.[room]?.name ?? room;
}

/** A floor of the house, as Home Assistant has it – or by the name written on a card. */
export interface Floor {
  id: string;
  name: string;
  /** 0: the ground floor; none: not in the order of floors (the garden) */
  level?: number;
  icon?: string;
}

type FloorCard = { type?: unknown; floor?: unknown; room?: unknown; entity?: unknown; entities?: unknown };

/** The entities a card names: its own, then its buttons' (a room card has only those). */
function cardEntities(card: FloorCard): string[] {
  const list = Array.isArray(card.entities) ? card.entities : [];
  const out = [card.entity, ...list.flatMap((e) => (typeof e === "string" ? [e] : [e?.entity, ...(Array.isArray(e?.count) ? e.count : [])]))];
  return [...new Set(out.filter((e): e is string => typeof e === "string"))];
}

/** A card's floor: its own `floor` (a floor's id or name), else its room's, else that of the first entity in an area on one. */
export function floorOfCard(hass: HomeAssistant | undefined, card: FloorCard | undefined): Floor | undefined {
  if (!card) return undefined;
  const r = hass as unknown as Reg | undefined;
  const known = (id: string | null | undefined): Floor | undefined => {
    const f = id ? r?.floors?.[id] : undefined;
    return f && { id: f.floor_id, name: f.name ?? f.floor_id, level: f.level ?? undefined, icon: f.icon ?? undefined };
  };
  if (card.floor !== undefined && card.floor !== null && card.floor !== "") {
    const own = String(card.floor);
    return known(own) ?? known(Object.values(r?.floors ?? {}).find((f) => f.name === own)?.floor_id) ?? { id: own, name: own };
  }
  if (card.room) {
    const room = String(card.room);
    const area = r?.areas?.[room] ?? Object.values(r?.areas ?? {}).find((a) => a.name === room);
    return known(area?.floor_id);
  }
  for (const id of cardEntities(card)) {
    const f = known(r?.areas?.[areaIdOf(r, id) ?? ""]?.floor_id);
    if (f) return f;
  }
  return undefined;
}

/** What counts as a device that is on: not a sensor, a lock or a blind. */
const DEVICES = ["light", "switch", "fan", "media_player", "climate", "vacuum", "lawn_mower", "humidifier", "water_heater", "input_boolean"];

/** The devices a card names that are on now – its lights among them (glass-tabs, `count_on`). */
export function devicesOn(hass: HomeAssistant, card: FloorCard | undefined): string[] {
  if (!card) return [];
  return cardEntities(card).filter((id) => DEVICES.includes(id.split(".")[0]) && isActive({ entity: id }, hass.states[id], hass));
}
