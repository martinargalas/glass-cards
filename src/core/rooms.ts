import type { HomeAssistant } from "./types";

type Reg = {
  entities?: Record<string, { area_id?: string | null; device_id?: string | null }>;
  devices?: Record<string, { area_id?: string | null }>;
  areas?: Record<string, { name?: string }>;
};

/** An entity's room: its area's name, else its device's – undefined where it has none. */
export function roomOf(hass: HomeAssistant | undefined, id: string | undefined): string | undefined {
  if (!id) return undefined;
  const r = hass as unknown as Reg | undefined;
  const e = r?.entities?.[id];
  const area = e?.area_id || (e?.device_id ? r?.devices?.[e.device_id]?.area_id : undefined);
  return area ? (r?.areas?.[area]?.name ?? area) : undefined;
}

/** A room written on a card: an area's id (from the editor's area picker) as its name, a name as it is. */
export function roomName(hass: HomeAssistant | undefined, room: string): string {
  return (hass as unknown as Reg | undefined)?.areas?.[room]?.name ?? room;
}
