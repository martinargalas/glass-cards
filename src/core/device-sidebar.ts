import type { BaseCardConfig, HomeAssistant } from "./types";
import { deviceEntities, fillSidebar } from "./sidebar-template";
import { heatPumpRoles } from "../cards/heat-pump";
import { tr } from "../i18n";

export type DeviceKind = "heat_pump" | "aircon";

/**
 * A heating or cooling machine's sidebar – the same from a room's thermostat (its link, `device_kind`) and from
 * the machine's own appliance tile (`kind: heat_pump | aircon`): the thermostat is the room, the tile the machine.
 *
 * A heat pump: its own card (the heat's flow, its modes, its settings – its entities found from the device), the
 * heating water's and the hot water's day under it. An air conditioner: its kind's rows (core/sidebar-template) –
 * its modes, fan, swing, target, its integration's switches – each filled from the device's entities.
 */
export function deviceSidebar(hass: HomeAssistant, kind: DeviceKind, entity: string): BaseCardConfig {
  if (kind === "heat_pump") {
    const reg = (hass as unknown as { entities?: Record<string, { device_id?: string }> }).entities;
    const device = reg?.[entity]?.device_id;
    const roles = heatPumpRoles(deviceEntities(hass, entity));
    // no device registry (a demo, template sensors): the hot water's sensor may not share the pump's name – the one there is
    if (!roles.dhw && !device) {
      const dhw = Object.keys(hass.states).filter((k) => k.startsWith("sensor.") && /dhw_storage_temperature$|hot_water_temperature$/.test(k));
      if (dhw.length === 1) roles.dhw = dhw[0];
    }
    // the graphs in the dashboard's accent (the dock's), as the other progress and lines
    const graph = (id: string | undefined, name: string, icon: string) =>
      id ? [{ type: "custom:glass-thermostat", entity: id, name: tr(name), icon, hours: 12, smoothing: 4, inline_value: true, graph_color: "var(--glass-accent, #5fb3a6)" }] : [];
    return {
      type: "custom:glass-device-panel",
      card: device ? { type: "custom:glass-heat-pump", device, settings_open: true } : { type: "custom:glass-heat-pump", entities: roles, settings_open: true },
      cards: [...graph(roles.supply, "Heating water", "mdi:radiator"), ...graph(roles.dhw, "Water temperature", "mdi:water-boiler")],
    } as BaseCardConfig;
  }
  // what it measures first, then what to set, its one-off buttons last
  const out: Record<string, unknown> = { type: "custom:glass-device-panel", order: ["pills", "switches", "selects", "charts", "meters", "buttons"] };
  for (const [k, rows] of Object.entries(fillSidebar(hass, { kind, entity }))) {
    const shown = (rows ?? []).filter((x) => x.entity || x.action);
    if (shown.length && k !== "programs") out[k] = shown;
  }
  return out as BaseCardConfig;
}

/** its name, for a sidebar's title */
export const deviceKindName = (kind: DeviceKind) => tr(kind === "heat_pump" ? "Heat pump" : "Air conditioner");
