import type { HomeAssistant } from "./types";
import { readPeriod, type PeriodKind, type PeriodSource } from "./period";

/**
 * A value from Home Assistant's long-term statistics instead of an entity's state: how much a meter
 * went up today or this month (`change`), the day's highest (`max`)… – what HA's own statistic card
 * shows, for any meter with a state_class (an inverter's totals, a utility meter, HA Energy's costs).
 *
 *   statistic: { period: month }                 # this month so far: how much it went up
 *   statistic: { period: day, offset: -1 }       # yesterday
 *   statistic: { period: bar, type: change }     # the period picked on a glass-period-bar (its group / helpers)
 *   statistic: { period: day, type: max }        # change | max | min | mean
 *
 * Fetched in the background (recorder/statistic_during_period) and kept a minute; the cards that show
 * one are told when it comes (STAT_EVENT).
 */
export interface StatSpec extends PeriodSource {
  period?: PeriodKind | "bar";
  offset?: number;
  type?: "change" | "max" | "min" | "mean";
}

export const STAT_EVENT = "glass-statistics";
const KEEP = 60_000;

interface Entry {
  value?: number;
  at: number;
  pending: boolean;
}
const cache = new Map<string, Entry>();

/** The calendar period a spec means now: its own, or the one picked on a period bar. */
function calendarOf(hass: HomeAssistant, s: StatSpec): { period: PeriodKind; offset: number } {
  if (s.period === "bar") {
    const p = readPeriod(hass, s, ["day", "week", "month", "year"]);
    return { period: p.kind, offset: p.offset };
  }
  return { period: s.period ?? "day", offset: Math.min(0, Math.round(s.offset ?? 0)) };
}

/** The statistic's value for `id` (undefined until it has come – STAT_EVENT says when). */
export function statValue(hass: HomeAssistant, id: string, s: StatSpec): number | undefined {
  const cal = calendarOf(hass, s);
  const type = s.type ?? "change";
  const key = `${id}|${cal.period}|${cal.offset}|${type}`;
  const e = cache.get(key);
  if (!e || (!e.pending && Date.now() - e.at > KEEP)) {
    const next: Entry = { value: e?.value, at: Date.now(), pending: true };
    cache.set(key, next);
    hass
      .callWS<Record<string, number | null>>({
        type: "recorder/statistic_during_period",
        statistic_id: id,
        calendar: cal.offset ? { period: cal.period, offset: cal.offset } : { period: cal.period },
        types: [type],
      })
      .then((r) => {
        const v = r?.[type];
        next.value = typeof v === "number" ? v : undefined;
      })
      .catch(() => {
        next.value = undefined;
      })
      .finally(() => {
        next.pending = false;
        next.at = Date.now();
        window.dispatchEvent(new CustomEvent(STAT_EVENT));
      });
  }
  return cache.get(key)?.value;
}
