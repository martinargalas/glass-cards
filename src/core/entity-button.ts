/**
 * An entity button as a room card has them – and a tile's round button (`button: { entity, … }`):
 * when it is on, its colour, its icon by state, its motion.
 */
import type { HassEntity, HomeAssistant } from "./types";
import type { ActionTarget } from "./actions";
import { evalCondition, type Condition, type Rule } from "./conditions";
import { isSmartThingsJob, washerPhase, type WasherSource } from "./washer";

export interface RoomEntityConfig extends ActionTarget {
  entity: string;
  name?: string;
  icon?: string;
  icon_active?: string;
  state_icons?: Record<string, string>;
  active_states?: string[];
  active?: Condition;
  /** a washer (or dryer): lit while it runs – true, or its machine / power / states as in glass-appliance */
  washer?: boolean | Omit<WasherSource, "entity">;
  active_color?: string;
  color?: string;
  animation?: string | Record<string, string>;
  badge?: string;
  badge_color?: string;
  label?: string;
  rules?: Rule[];
  visible?: Condition;
  /** a media player's cover art instead of its icon while it plays (default for `contextual` players) */
  artwork?: boolean;
  /** one button for several lights: the status counts those of them that are on */
  count?: string[];
}

const ON = ["on"];
export const DEFAULT_ACTIVE: Record<string, string[]> = {
  light: ON,
  switch: ON,
  input_boolean: ON,
  fan: ON,
  binary_sensor: ON,
  siren: ON,
  humidifier: ON,
  remote: ON,
  automation: ON,
  media_player: ["playing", "paused", "on", "buffering"],
  cover: ["open", "opening", "closing"],
  lock: ["unlocked", "open"],
  vacuum: ["cleaning", "returning"],
  lawn_mower: ["mowing"],
  person: ["home"],
  device_tracker: ["home"],
  alarm_control_panel: ["armed_home", "armed_away", "armed_night", "triggered"],
  // a camera's stream: on while it streams or records (idle / unavailable – off)
  camera: ["streaming", "recording"],
};

export const DEFAULT_COLOR: Record<string, string> = { light: "yellow", binary_sensor: "red", lock: "red", alarm_control_panel: "red" };

/** Where the buttons' colours come from: `kind` – by what they are (lights yellow, warnings red, the rest blue); `accent` –
 *  the same, the rest in the dashboard's accent; `theme` – its three colours: lights, players, the rest. Warnings stay red. */
export type ButtonColors = "kind" | "accent" | "theme";
export function kindColor(domain: string, by: ButtonColors = "kind"): string {
  if (by === "theme" && domain === "light") return "accent-2";
  if (by === "theme" && domain === "media_player") return "accent-3";
  return DEFAULT_COLOR[domain] ?? (by === "kind" ? "blue" : "accent");
}

/** a washer's source, if this button is one */
export function washerOf(e: RoomEntityConfig): WasherSource | undefined {
  if (e.washer === false || (!e.washer && !isSmartThingsJob(e.entity))) return undefined;
  return { ...(typeof e.washer === "object" ? e.washer : {}), entity: e.entity };
}

export function isActive(e: RoomEntityConfig, st: HassEntity | undefined, hass: HomeAssistant): boolean {
  if (!st) return false;
  if (e.active) return evalCondition(e.active, hass, e.entity);
  // a SmartThings washer: lit while it runs, as in the appliance card
  const washer = washerOf(e);
  if (washer) return washerPhase(hass, washer) === "run";
  const domain = e.entity.split(".")[0];
  if (e.active_states) return e.active_states.includes(st.state);
  if (domain === "climate") return st.state !== "off";
  return (DEFAULT_ACTIVE[domain] ?? []).includes(st.state);
}

/** Things that move get a hint of motion unless the user says otherwise. */
export function autoAnimation(st: HassEntity | undefined): string | undefined {
  if (!st) return undefined;
  if (st.state === "opening" || st.state === "closing") return "blink";
  return undefined;
}
