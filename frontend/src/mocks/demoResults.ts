import type {
  CongestionQuery,
  CongestionResults,
  CrowdLevel,
  PredictCrowdingResponse,
  RouteInfo,
  StopInfo,
} from '../types/congestion';
import { getCrowdLevel } from '../utils/congestionLevels';
import { resultsFromPredictCrowding } from '../utils/predictionAdapter';

/**
 * DEMO DATA ONLY — not produced by the ML model or the backend.
 *
 * Until the live crowding endpoint exists (SCRUM-24), the route page shows
 * deterministic sample values for whatever line, stop, date and time the user
 * picks, so the results panel can be tried end to end. The values follow the
 * shape of `predict_crowding()` (departure + 1, 3 and 6 hours, `suggested_times`
 * as plain "HH:mm" strings) and go through the same adapter as live data.
 * The panel labels them as demo data.
 */

const COLOR = { Low: 'green', Medium: 'yellow', High: 'orange', 'Very High': 'red' } as const;
const HORIZONS = [1, 3, 6] as const;

function seed(text: string): number {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) % 997;
  return h;
}

/** Rough weekday shape with morning and evening peaks, shifted per route/stop. */
function demoOccupancy(hours: number, offset: number): number {
  const h = ((hours % 24) + 24) % 24;
  const morning = 62 * Math.exp(-((h - 8.25) ** 2) / 3.2);
  const evening = 66 * Math.exp(-((h - 18) ** 2) / 4.5);
  const night = h < 6 ? -12 : 0;
  const value = 18 + morning + evening + night + offset;
  return Math.round(Math.min(97, Math.max(4, value)) * 10) / 10;
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function shift(date: string, time: string, plusHours: number): { date: string; time: string } {
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  const t = new Date(y, m - 1, d, hh + plusHours, mm);
  return {
    date: `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`,
    time: `${pad(t.getHours())}:${pad(t.getMinutes())}`,
  };
}

export function buildDemoResults(query: CongestionQuery, route: RouteInfo, stop?: StopInfo): CongestionResults {
  const offset = (seed(`${query.routeId}/${query.stopId}`) % 15) - 7;
  const [hh, mm] = query.time.split(':').map(Number);
  const start = hh + mm / 60;
  const level = (v: number): CrowdLevel => getCrowdLevel(v);
  const now = demoOccupancy(start, offset);

  const forecasts = HORIZONS.map((h, i) => {
    const at = shift(query.date, query.time, h);
    const value = demoOccupancy(start + h, offset);
    return {
      timestamp: `${at.date} ${at.time}`,
      predicted_occupancy: value,
      crowd_level: level(value),
      color: COLOR[level(value)],
      confidence_score: 0.84 - i * 0.03,
      class_probabilities: {},
      horizon_hours: h,
    };
  });

  // Like predict.py: the day's hours 06–23, sorted by occupancy, best three.
  const suggested = Array.from({ length: 18 }, (_, i) => 6 + i)
    .map((h) => ({ h, v: demoOccupancy(h, offset) }))
    .sort((a, b) => a.v - b.v || a.h - b.h)
    .slice(0, 3)
    .map(({ h }) => `${pad(h)}:00`);

  const raw: PredictCrowdingResponse = {
    route_id: Number(query.routeId),
    stop_id: Number(query.stopId),
    date: query.date,
    time: query.time,
    predicted_occupancy: now,
    crowd_level: level(now),
    color: COLOR[level(now)],
    confidence_score: 0.86,
    forecasts,
    suggested_times: suggested,
    inference_time_ms: 0,
  };
  return resultsFromPredictCrowding(raw, route, stop);
}
