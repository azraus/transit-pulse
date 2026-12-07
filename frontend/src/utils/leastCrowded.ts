import type { CrowdLevel, SuggestionInput, TravelTimeSuggestion } from '../types/congestion';
import { CROWD_THRESHOLDS, clampOccupancy, isCrowdLevel, isValidOccupancy, resolveCrowdLevel } from './congestionLevels';
import { calendarDayOffset, formatClock, parseLocalDateTime, type ForecastSeries } from './forecastSeries';

export const MAX_SUGGESTIONS = 3;

/** Where the suggestions come from. */
export type SuggestionBasis = 'model' | 'forecast';

/**
 * How the list is ordered:
 * - `occupancy`: every entry has an occupancy value, sorted from lowest to highest.
 * - `model-order`: no (complete) occupancy values, but the source states the list is ranked.
 * - `none`: order is unknown — no entry may be called the calmest.
 */
export type SuggestionRanking = 'occupancy' | 'model-order' | 'none';

export interface SuggestionItem {
  key: string;
  /** "HH:mm" */
  time: string;
  date: Date | null;
  /** Calendar days after the departure date (null when no departure date is known). */
  dayOffset: number | null;
  beforeDeparture: boolean;
  occupancy: number | null;
  level: CrowdLevel | null;
  /** Lowest occupancy (or the source's first pick when ranked by the source). */
  isBest: boolean;
  /** Shares the lowest occupancy with at least one other entry. */
  tiedBest: boolean;
}

export interface LeastCrowdedResult {
  status: 'ready' | 'empty' | 'insufficient';
  basis: SuggestionBasis;
  ranking: SuggestionRanking;
  items: SuggestionItem[];
  /** True when every entry has an occupancy value and even the lowest is High (≥ 65%). */
  allBusy: boolean;
  /** Invalid or duplicate entries that were ignored. */
  skipped: number;
}

export interface LeastCrowdedOptions {
  /** Selected departure, "YYYY-MM-DD HH:mm". "HH:mm" suggestions are placed on this day. */
  departureTime?: string;
  /** Set only when the source guarantees an order from least to most crowded. */
  ranked?: boolean;
  basis?: SuggestionBasis;
  max?: number;
}

const TIME_ONLY = /^(\d{2}):(\d{2})$/;

function parseSuggestionTime(raw: string, departure: Date | null): { time: string; date: Date | null } | null {
  const value = raw.trim();
  const timeOnly = TIME_ONLY.exec(value);
  if (timeOnly) {
    const hours = Number(timeOnly[1]);
    const minutes = Number(timeOnly[2]);
    if (hours > 23 || minutes > 59) return null;
    const date = departure
      ? new Date(departure.getFullYear(), departure.getMonth(), departure.getDate(), hours, minutes)
      : null;
    return { time: value, date };
  }
  const date = parseLocalDateTime(value);
  return date ? { time: formatClock(date), date } : null;
}

function toSuggestion(input: SuggestionInput): TravelTimeSuggestion | null {
  if (typeof input === 'string') return { time: input };
  if (input && typeof input === 'object' && typeof input.time === 'string') return input;
  return null;
}

/** Rounded to one decimal so 33.0 and 33.04 count as equal. */
const sameOccupancy = (a: number, b: number) => Math.round(a * 10) === Math.round(b * 10);

/**
 * Normalises suggested travel times for display.
 *
 * - Invalid times and duplicates are dropped (and counted).
 * - Occupancy and crowd level are only shown when the source sent them.
 * - The list is sorted by occupancy only when every entry has a value;
 *   otherwise the source order is kept and nothing is called "calmest"
 *   unless `ranked` is true.
 */
export function buildLeastCrowded(
  suggestions: ReadonlyArray<SuggestionInput> | null | undefined,
  options: LeastCrowdedOptions = {},
): LeastCrowdedResult {
  const { departureTime, ranked = false, basis = 'model', max = MAX_SUGGESTIONS } = options;
  const base = { basis, ranking: 'none' as SuggestionRanking, items: [], allBusy: false };
  if (!suggestions || suggestions.length === 0) return { ...base, status: 'empty', skipped: 0 };

  const departure = departureTime ? parseLocalDateTime(departureTime) : null;
  const byKey = new Map<string, SuggestionItem>();
  let skipped = 0;

  for (const input of suggestions) {
    const suggestion = toSuggestion(input);
    const parsed = suggestion ? parseSuggestionTime(suggestion.time, departure) : null;
    if (!suggestion || !parsed) {
      skipped += 1;
      continue;
    }
    const occupancy = isValidOccupancy(suggestion.predictedOccupancy)
      ? clampOccupancy(suggestion.predictedOccupancy)
      : null;
    const level =
      occupancy !== null
        ? resolveCrowdLevel(occupancy, suggestion.crowdLevel)
        : isCrowdLevel(suggestion.crowdLevel)
          ? suggestion.crowdLevel
          : null;
    const key = parsed.date ? `${parsed.date.toDateString()} ${parsed.time}` : parsed.time;
    const item: SuggestionItem = {
      key,
      time: parsed.time,
      date: parsed.date,
      dayOffset: parsed.date && departure ? calendarDayOffset(departure, parsed.date) : null,
      beforeDeparture: Boolean(parsed.date && departure && parsed.date.getTime() < departure.getTime()),
      occupancy,
      level,
      isBest: false,
      tiedBest: false,
    };

    const existing = byKey.get(key);
    if (existing) {
      skipped += 1;
      // Keep the entry that carries real data.
      if (existing.occupancy === null && item.occupancy !== null) byKey.set(key, item);
      continue;
    }
    byKey.set(key, item);
  }

  let items = [...byKey.values()];
  if (items.length === 0) return { ...base, status: 'insufficient', skipped };

  const allHaveOccupancy = items.every((item) => item.occupancy !== null);
  let ranking: SuggestionRanking = 'none';

  if (allHaveOccupancy) {
    ranking = 'occupancy';
    const chronological = (a: SuggestionItem, b: SuggestionItem) =>
      a.date && b.date ? a.date.getTime() - b.date.getTime() : a.time.localeCompare(b.time);
    items.sort((a, b) =>
      sameOccupancy(a.occupancy!, b.occupancy!) ? chronological(a, b) : a.occupancy! - b.occupancy!,
    );
  } else if (ranked) {
    ranking = 'model-order';
  }

  items = items.slice(0, max);

  if (ranking === 'occupancy') {
    const lowest = items[0].occupancy!;
    const best = items.filter((item) => sameOccupancy(item.occupancy!, lowest));
    for (const item of best) {
      item.isBest = true;
      item.tiedBest = best.length > 1;
    }
  } else if (ranking === 'model-order') {
    items[0].isBest = true;
  }

  const allBusy = ranking === 'occupancy' && items[0].occupancy! >= CROWD_THRESHOLDS.highFrom;

  return { status: 'ready', basis, ranking, items, allBusy, skipped };
}

function toTimestamp(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d} ${formatClock(date)}`;
}

/**
 * Lowest values among the forecast points that are already on the chart
 * (departure, +1, +3, +6 hours). This ONLY compares the available points —
 * it is not a full-day search and does not replace the backend's
 * least-crowded-time algorithm (SCRUM-21).
 */
export function leastCrowdedFromForecast(series: ForecastSeries): TravelTimeSuggestion[] {
  return series.points.map((point) => ({
    time: toTimestamp(point.date),
    predictedOccupancy: point.occupancy,
    crowdLevel: point.level,
  }));
}
