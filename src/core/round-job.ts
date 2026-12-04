import type { HassEntity } from "./types";

const domainOf = (id?: string) => (id ?? "").split(".")[0];
/** the domains whose bar is a slider (glass-tile's levels) */
const SLIDES = new Set(["light", "media_player", "fan", "number", "input_number", "cover"]);

/** A player that can't be switched off (a Sonos, most speakers): its switch plays and pauses. */
export const playsOnly = (st?: HassEntity) =>
  !!st && domainOf(st.entity_id) === "media_player" && st.attributes.supported_features !== undefined && !(Number(st.attributes.supported_features) & 256);

/** What the bar's round button can do: the device's own job (a cycle's pause, a robot's start, a blind's open / close), or one of the rest. */
export type RoundJob = "sidebar" | "power" | "play_pause" | "run" | "clean" | "open_close" | "slats" | "dialog" | "action" | "none";

/**
 * The round button's job when none is set – what fits the device; Glass Studio writes it in as if set.
 * `panel`: the tile has a sidebar (a card of its own, the lists, a light's, a machine's).
 */
export function autoRound(c: { entity?: string; value?: string; progress?: string }, st: HassEntity | undefined, o: { panel: boolean; machine?: boolean }): RoundJob {
  const d = domainOf(c.entity);
  if (d === "climate" || d === "water_heater") return "none";
  if (o.machine) return o.panel ? "sidebar" : "none";
  if (c.progress) return "run";
  if (d === "vacuum" && !c.value) return "clean";
  if (d === "cover" && !o.panel) return st?.attributes.current_tilt_position !== undefined ? "slats" : "open_close";
  if ((d === "media_player" || d === "fan") && !o.panel) return playsOnly(st) ? "play_pause" : "power";
  if (o.panel) return "sidebar";
  if (!c.value && !SLIDES.has(d)) return "power";
  return "dialog";
}

/** The jobs a device's round button may be given (Glass Studio's choices): the device's own first. */
export function roundJobs(c: { entity?: string; progress?: string; button?: unknown; button_action?: unknown }, st: HassEntity | undefined, machine = false): RoundJob[] {
  const d = domainOf(c.entity);
  const out: RoundJob[] = [];
  if (c.progress && !machine) out.push("run");
  if (d === "vacuum") out.push("clean");
  if (d === "cover") out.push("open_close", ...(st?.attributes.current_tilt_position !== undefined ? (["slats"] as RoundJob[]) : []));
  if (d === "media_player") out.push("play_pause");
  out.push("sidebar");
  if (!["sensor", "binary_sensor", "climate", "water_heater"].includes(d) && !(machine && d === "sensor")) out.push("power");
  out.push("dialog");
  if ((typeof c.button === "object" && c.button) || c.button === "action" || c.button_action) out.push("action");
  out.push("none");
  return out;
}
