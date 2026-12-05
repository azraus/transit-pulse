import type { CrowdLevel, HourlyForecast } from '../types/congestion';
import { clampOccupancy, isValidOccupancy, resolveCrowdLevel } from './congestionLevels';

export const DEFAULT_WINDOW_HOURS = 6;
/** Horizons shown as summary cards under the chart. */
export const SUMMARY_HORIZONS = [1, 3, 6] as const;

const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;

/** Parses "YYYY-MM-DD HH:mm" as local time and rejects impossible dates (e.g. 25:00, 31 Feb). */
export function parseLocalDateTime(value: unknown): Date | null {
  if (typeof value !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/.exec(value.trim());
  if (!match) return null;
  const [year, month, day, hour, minute] = match.slice(1).map(Number);
  const date = new Date(year, month - 1, day, hour, minute);
  const isExact =
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day &&
    date.getHours() === hour &&
    date.getMinutes() === minute;
  return isExact ? date : null;
}

/** Number of calendar days between two local dates (0 = same day). */
export function calendarDayOffset(from: Date, to: Date): number {
  const a = new Date(from.getFullYear(), from.getMonth(), from.getDate()).getTime();
  const b = new Date(to.getFullYear(), to.getMonth(), to.getDate()).getTime();
  return Math.round((b - a) / DAY_MS);
}

export interface SeriesPoint {
  /** Minutes after departure, used for the x position. */
  minutes: number;
  horizonHours: number;
  occupancy: number;
  level: CrowdLevel;
  confidence: number | null;
  date: Date;
  /** 0 = departure day, 1 = next day, ... */
  dayOffset: number;
}

export interface SeriesTick {
  minutes: number;
  date: Date;
  dayOffset: number;
}

export interface SeriesSegment {
  from: SeriesPoint;
  to: SeriesPoint;
  /** True when the model gave no forecast for at least one full hour in between. */
  hasGap: boolean;
}

export type SeriesStatus = 'ready' | 'empty' | 'insufficient';

export interface ForecastSeries {
  status: SeriesStatus;
  departure: Date | null;
  windowMinutes: number;
  points: SeriesPoint[];
  ticks: SeriesTick[];
  segments: SeriesSegment[];
  /** Minutes after departure where midnight falls, if inside the window. */
  midnightMinutes: number | null;
  /** Number of input points dropped because they were invalid or outside the window. */
  skipped: number;
}

function emptySeries(status: SeriesStatus, windowMinutes: number, skipped = 0): ForecastSeries {
  return {
    status,
    departure: null,
    windowMinutes,
    points: [],
    ticks: [],
    segments: [],
    midnightMinutes: null,
    skipped,
  };
}

/**
 * Turns API / mock forecast data into chart-ready points.
 * Invalid values are skipped (and counted), never guessed.
 */
export function buildForecastSeries(
  forecast: HourlyForecast | null | undefined,
  windowHours: number = DEFAULT_WINDOW_HOURS,
): ForecastSeries {
  const windowMinutes = windowHours * 60;
  const input = forecast && Array.isArray(forecast.points) ? forecast.points : [];
  if (input.length === 0) return emptySeries('empty', windowMinutes);

  const departure = parseLocalDateTime(forecast?.departureTime);
  if (!departure) return emptySeries('insufficient', windowMinutes, input.length);

  const points: SeriesPoint[] = [];
  const seenMinutes = new Set<number>();
  let skipped = 0;

  for (const raw of input) {
    const date = raw ? parseLocalDateTime(raw.timestamp) : null;
    if (!date || !isValidOccupancy(raw.predictedOccupancy)) {
      skipped += 1;
      continue;
    }
    const minutes = Math.round((date.getTime() - departure.getTime()) / MINUTE_MS);
    if (minutes < 0 || minutes > windowMinutes || seenMinutes.has(minutes)) {
      skipped += 1;
      continue;
    }
    seenMinutes.add(minutes);
    const occupancy = clampOccupancy(raw.predictedOccupancy);
    const confidence =
      typeof raw.confidenceScore === 'number' && Number.isFinite(raw.confidenceScore)
        ? Math.min(1, Math.max(0, raw.confidenceScore))
        : null;
    points.push({
      minutes,
      horizonHours: Number.isFinite(raw.horizonHours) ? raw.horizonHours : minutes / 60,
      occupancy,
      level: resolveCrowdLevel(occupancy, raw.crowdLevel),
      confidence,
      date,
      dayOffset: calendarDayOffset(departure, date),
    });
  }

  points.sort((a, b) => a.minutes - b.minutes);

  const ticks: SeriesTick[] = [];
  for (let hour = 0; hour <= windowHours; hour += 1) {
    const date = new Date(departure.getTime() + hour * 60 * MINUTE_MS);
    ticks.push({ minutes: hour * 60, date, dayOffset: calendarDayOffset(departure, date) });
  }

  const nextMidnight = new Date(
    departure.getFullYear(),
    departure.getMonth(),
    departure.getDate() + 1,
  );
  const midnight = Math.round((nextMidnight.getTime() - departure.getTime()) / MINUTE_MS);

  const segments: SeriesSegment[] = [];
  for (let i = 1; i < points.length; i += 1) {
    const from = points[i - 1];
    const to = points[i];
    segments.push({ from, to, hasGap: to.minutes - from.minutes > 60 });
  }

  return {
    status: points.length >= 2 ? 'ready' : 'insufficient',
    departure,
    windowMinutes,
    points,
    ticks,
    segments,
    midnightMinutes: midnight > 0 && midnight <= windowMinutes ? midnight : null,
    skipped,
  };
}

/** Returns the forecast for "+N hours", or null when the model did not provide it. */
export function findHorizonPoint(series: ForecastSeries, hours: number): SeriesPoint | null {
  return (
    series.points.find((p) => p.horizonHours === hours) ??
    series.points.find((p) => p.minutes === hours * 60) ??
    null
  );
}

/** "HH:mm" in 24-hour format (used for both English and Turkish UI). */
export function formatClock(date: Date): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}
