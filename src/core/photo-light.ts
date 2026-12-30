import type { HomeAssistant } from "./types";

/** The light a room's lamps give now: how much of it (0–1) and its colour over a photo (multiplied in; white = none). */
export interface PhotoLight {
  level: number;
  rgb: [number, number, number];
}

/** a white light of so many kelvin */
function kelvinRgb(k: number): [number, number, number] {
  const t = Math.min(12000, Math.max(1500, k)) / 100;
  const c = (x: number) => Math.max(0, Math.min(255, x));
  return [
    c(t <= 66 ? 255 : 329.7 * (t - 60) ** -0.1332),
    c(t <= 66 ? 99.47 * Math.log(t) - 161.12 : 288.12 * (t - 60) ** -0.0755),
    c(t >= 66 ? 255 : t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04),
  ];
}

/** the white the photos are taken in: a lamp of this temperature leaves their colours alone */
const NEUTRAL = kelvinRgb(3600);

/** What one lamp does to the photo's colours; undefined: it only dims, its colour isn't known. */
function lampRgb(a: Record<string, any>): number[] | undefined {
  const mix = (rgb: number[], k: number) => {
    const top = Math.max(...rgb, 1);
    return rgb.map((x) => 1 - k + (x / top) * k);
  };
  const white = a.color_mode === "color_temp" || (!a.color_mode && a.color_temp_kelvin);
  const k = Number(a.color_temp_kelvin);
  // a cool lamp tints less: white walls go violet long before warm light looks wrong on them
  if (white && k > 0) return mix(kelvinRgb(k).map((x, i) => x / NEUTRAL[i]), k > 3600 ? 0.22 : 0.5);
  if (Array.isArray(a.rgb_color) && a.color_mode !== "brightness" && a.color_mode !== "white") return mix(a.rgb_color.map(Number), 0.45);
  return undefined;
}

/**
 * The light of these lamps together. The brightest one leads (a single lamp lights a room), the others add to it.
 * Undefined when none of them is there. Rounded, so a small change doesn't paint the photo anew.
 */
export function photoLight(hass: HomeAssistant, ids: string[]): PhotoLight | undefined {
  const lamps = [...new Set(ids)].filter((id) => id.startsWith("light.")).flatMap((id) => {
    const st = hass.states[id];
    return st && st.state !== "unavailable" && st.state !== "unknown" ? [st] : [];
  });
  if (!lamps.length) return undefined;
  const levels = lamps.map((st) => (st.state !== "on" ? 0 : st.attributes.brightness == null ? 1 : Math.min(1, Number(st.attributes.brightness) / 255)));
  const level = 0.75 * Math.max(...levels) + (0.25 * levels.reduce((a, b) => a + b, 0)) / levels.length;
  const sum = [0, 0, 0];
  let n = 0;
  lamps.forEach((st, i) => {
    const c = levels[i] ? lampRgb(st.attributes) : undefined;
    if (!c) return;
    n += levels[i];
    c.forEach((x, j) => (sum[j] += x * levels[i]));
  });
  const step = (x: number, by: number) => Math.round(x / by) * by;
  return {
    level: step(level, 0.04),
    rgb: (n ? sum.map((x) => Math.min(255, Math.round(step((x / n) * 255, 5)))) : [255, 255, 255]) as [number, number, number],
  };
}

/** How bright the photo is in that light: by day the windows light the room too, so it goes down less. What the
 *  lamps' colour takes away (multiplied in, it only darkens) is given back for the most part. */
export const photoBrightness = ({ level, rgb: [r, g, b] }: PhotoLight, night: boolean): number => {
  const k = level ** 0.75;
  const kept = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return Number(((night ? 0.4 + 0.65 * k : 0.8 + 0.36 * k) / kept ** 0.8).toFixed(3));
};
