/**
 * The air's scales, shared by the air quality card and a tile whose bar shows the air (a purifier):
 * a sensor's level on its own steps – a room's CO₂ (ppm), VOC (ppb), the index and its pollutants
 * (US EPA AQI) or own limits – and the colours from clean to worst.
 */
import type { HassEntity } from "./types";

/**
 * Upper bounds of the first five levels (good … very unhealthy), the sixth is above:
 * `[50, 100, 150, 200, 300]` (US EPA AQI, the default) or the same as text "50, 100, …".
 */
export type Limits = number[] | string;

export const EPA_LIMITS = [50, 100, 150, 200, 300];

/** The five upper bounds from a config value; anything unusable falls back to the EPA steps. */
export function limitsOf(l: Limits | undefined, def: number[] = EPA_LIMITS): number[] {
  const list = (Array.isArray(l) ? l : String(l ?? "").split(/[,;\s]+/)).map((x) => parseFloat(String(x).replace(",", "."))).filter((x) => !Number.isNaN(x));
  return list.length === 5 ? list : def;
}

/** CO₂ in a room (ppm): fresh up to 800, fine to 1000, stale from 1400 – air it –, poor from 2000. */
export const CO2_LIMITS = [800, 1000, 1400, 2000, 5000];
/** VOC in a room (ppb, as the German UBA's steps): fine up to 220, raised to 660, high from 2200. */
export const VOC_LIMITS = [220, 660, 1430, 2200, 5500];
/** Particles measured in a room (µg/m³, the US EPA's concentration steps): PM2.5 good up to 12, moderate to 35.4 … */
export const PM25_LIMITS = [12, 35.4, 55.4, 150.4, 250.4];
export const PM10_LIMITS = [54, 154, 254, 354, 424];
const MASS = /µg\/m³|ug\/m3|μg\/m³/i;
/** A particle sensor in µg/m³ (not an index): its own steps. */
export function pmLimits(st: HassEntity | undefined): number[] | undefined {
  if (!st || !MASS.test(String(st.attributes.unit_of_measurement ?? ""))) return undefined;
  const dc = st.attributes.device_class;
  if (dc === "pm25" || /pm_?2[._]?5|pm25/i.test(st.entity_id)) return PM25_LIMITS;
  if (dc === "pm10" || /pm_?10/i.test(st.entity_id)) return PM10_LIMITS;
  return undefined;
}
/** The scale, clean to worst: the levels' colours. */
export const SCALE = ["#34c759", "#a8d84e", "#ffcc00", "#ff9500", "#ff3b30"];

export const isVoc = (st: HassEntity | undefined) =>
  !!st && (st.attributes.device_class === "volatile_organic_compounds_parts" || (st.attributes.unit_of_measurement === "ppb" && /voc|volatile/i.test(st.entity_id)));
export const isCo2 = (st: HassEntity | undefined) =>
  !!st && (st.attributes.device_class === "carbon_dioxide" || (st.attributes.unit_of_measurement === "ppm" && /co2|carbon_dioxide/i.test(st.entity_id)));

/** Known pollutants by entity id / name fragment → short formula. */
export const KNOWN: [RegExp, string][] = [
  [/pm_?2[._]?5|pm25/i, "PM2.5"],
  [/pm_?10/i, "PM10"],
  [/pm_?1(?!\d)/i, "PM1"],
  [/nitrogen_?dioxide|\bno2\b/i, "NO₂"],
  [/nitrogen_?monoxide|\bno\b/i, "NO"],
  [/sulph?ur_?dioxide|\bso2\b/i, "SO₂"],
  [/carbon_?monoxide|\bco\b/i, "CO"],
  [/ozone|\bo3\b/i, "O₃"],
  [/volatile|\bvoc\b|_voc/i, "VOC"],
  [/carbon_?dioxide|co2/i, "CO₂"],
];

/** A sensor's level on its own scale (i: 0–5) and how far along the scale it is (frac) – undefined
 *  for what has none (humidity, temperature). */
export function airLevel(st: HassEntity | undefined, limits?: Limits): { i: number; frac: number } | undefined {
  const v = parseFloat(st?.state ?? "");
  if (!st || Number.isNaN(v)) return undefined;
  const co2 = isCo2(st);
  const pm = pmLimits(st);
  const known = co2 || !!pm || limits !== undefined || st.attributes.device_class === "aqi" || KNOWN.some(([re]) => re.test(st.entity_id));
  if (!known) return undefined;
  const lim = limitsOf(limits, co2 ? CO2_LIMITS : isVoc(st) ? VOC_LIMITS : pm);
  const f = lim.findIndex((m) => v <= m);
  const lo = co2 ? 400 : 0;
  const hi = lim[3] * 1.25;
  return { i: f < 0 ? 5 : f, frac: Math.min(1, Math.max(0.03, (v - lo) / (hi - lo))) };
}

/** The scale's colour at f (0–1) as rgb. */
export function scaleAt(f: number): number[] {
  const rgbs = SCALE.map((x) => {
    const n = parseInt(x.slice(1), 16);
    return [n >> 16, (n >> 8) & 255, n & 255];
  });
  const t = Math.min(1, Math.max(0, f)) * (rgbs.length - 1);
  const i = Math.min(rgbs.length - 2, Math.floor(t));
  return rgbs[i].map((v, j) => v + (rgbs[i + 1][j] - v) * (t - i));
}
