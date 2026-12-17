import type { CongestionResults, CrowdLevel } from '../types/congestion';
import type { ForecastSeries } from './forecastSeries';
import { buildLeastCrowded, MAX_SUGGESTIONS } from './leastCrowded';

/** User-chosen travel window (SCRUM-24 range): "YYYY-MM-DD", start "HH:mm" included, end "HH:mm" excluded. */
export interface TimeWindow {
  date: string;
  start: string;
  end: string;
}

export interface QuietDeparture {
  date: Date;
  occupancy: number;
  level: CrowdLevel;
}

/**
 * "Daha sakin saatler" for the Urban Signature design.
 *
 * - When the backend sends suggestions with occupancy values (SCRUM-21
 *   `calmest_slots`), those are used, calmest first — but only the ones that are
 *   quieter than the selected time, so the card never offers a busier time or the
 *   selected time itself as a "quieter" alternative.
 * - Otherwise the model's own forecast points after the departure are used,
 *   and only the ones that are quieter than the departure, like the reference.
 *
 * Suggestions that arrive without an occupancy value are not shown here,
 * because this card always shows a value and a value is never invented.
 *
 * With a `window` (FR-03: a user-specified time range), only times inside it are
 * kept, the same [start, end) rule the backend uses for `calmest_slots`.
 */
export function pickQuietDepartures(
  series: ForecastSeries,
  suggestions: CongestionResults['suggestions'],
  max = MAX_SUGGESTIONS,
  window?: TimeWindow,
): QuietDeparture[] {
  const departure = series.points.find((point) => point.minutes === 0);
  if (!departure) return [];

  const departureTime = `${departure.date.getFullYear()}-${pad(departure.date.getMonth() + 1)}-${pad(departure.date.getDate())} ${pad(departure.date.getHours())}:${pad(departure.date.getMinutes())}`;
  const fromModel = buildLeastCrowded(suggestions?.times ?? null, { departureTime, ranked: suggestions?.ranked ?? false });
  const withValues = fromModel.items.flatMap((item) =>
    item.date && item.occupancy !== null && item.level ? [{ date: item.date, occupancy: item.occupancy, level: item.level }] : [],
  );
  const inWindow = (item: QuietDeparture) => !window || isInWindow(item.date, window);
  // Backend suggestions are the calmest slots of the range, not always calmer than the selected
  // time: keep only real alternatives (other times with a lower value), like the forecast fallback.
  const quieter = (item: QuietDeparture) =>
    item.date.getTime() !== departure.date.getTime() && item.occupancy < departure.occupancy;
  const fromSuggestions = withValues.filter(inWindow).filter(quieter);
  if (fromSuggestions.length > 0) return sortQuiet(fromSuggestions).slice(0, max);

  const later = series.points
    .filter((point) => point.minutes > 0 && point.occupancy < departure.occupancy)
    .map((point) => ({ date: point.date, occupancy: point.occupancy, level: point.level }))
    .filter(inWindow);
  return sortQuiet(later).slice(0, max);
}

export function isInWindow(date: Date, window: TimeWindow): boolean {
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  return day === window.date && time >= window.start && time < window.end;
}

function sortQuiet(items: QuietDeparture[]): QuietDeparture[] {
  return [...items].sort((a, b) => a.occupancy - b.occupancy || a.date.getTime() - b.date.getTime());
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}
