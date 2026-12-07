import type { CongestionQuery, CongestionResults, PredictCrowdingResponse } from '../types/congestion';
import { forecastFromPredictCrowding, resultsFromPredictCrowding } from '../utils/predictionAdapter';
import { MOCK_RAW_LATE_EVENING, MOCK_RAW_MORNING_PEAK, MOCK_RAW_THRESHOLDS } from './forecastMock';

/**
 * SAMPLE DATA ONLY — not produced by the backend.
 *
 * Route / stop ids use the string ids of ml/data/*.csv, the same ids the
 * route form (SCRUM-22) emits in `RouteSelection`.
 */

const ROUTE_M1 = { id: '1', code: 'M1-M2-M3', name: 'Kızılay – Batıkent – OSB', transportType: 'metro' } as const;
const ROUTE_M4 = { id: '2', code: 'M4', name: 'Kızılay – Şehitler', transportType: 'metro' } as const;
const ROUTE_541 = { id: '6', code: '541', name: 'Eryaman – Söğütözü – Kızılay', transportType: 'bus' } as const;

export const MOCK_QUERY_MORNING: CongestionQuery = { routeId: '1', stopId: '1', date: '2026-12-07', time: '08:30' };
export const MOCK_QUERY_EVENING: CongestionQuery = { routeId: '6', stopId: '22', date: '2026-12-05', time: '21:30' };
export const MOCK_QUERY_THRESHOLDS: CongestionQuery = { routeId: '2', stopId: '6', date: '2026-12-07', time: '16:00' };
export const MOCK_QUERY_BUSY: CongestionQuery = { routeId: '1', stopId: '1', date: '2026-12-07', time: '17:30' };

/** Morning peak: model sends `suggested_times` as plain "HH:mm" strings (ranked, no occupancy). */
export const MOCK_RESULTS_MORNING: CongestionResults = resultsFromPredictCrowding(
  MOCK_RAW_MORNING_PEAK,
  ROUTE_M1,
  { id: '1', name: 'Kızılay' },
);

/** Late evening: no model suggestions → the panel compares the forecast points (crosses midnight). */
export const MOCK_RESULTS_EVENING: CongestionResults = {
  route: ROUTE_541,
  stop: { id: '22', name: 'Söğütözü' },
  forecast: forecastFromPredictCrowding(MOCK_RAW_LATE_EVENING),
  suggestions: null,
};

/**
 * Proposed SCRUM-21 format (sample): suggestions with occupancy values.
 * Two entries share 33% to show how ties are labelled.
 */
export const MOCK_RESULTS_WITH_OCCUPANCY: CongestionResults = {
  route: ROUTE_M4,
  stop: { id: '6', name: 'AKM' },
  forecast: forecastFromPredictCrowding(MOCK_RAW_THRESHOLDS),
  suggestions: {
    ranked: true,
    times: [
      { time: '21:00', predictedOccupancy: 41.5, crowdLevel: 'Medium' },
      { time: '20:00', predictedOccupancy: 33, crowdLevel: 'Low' },
      { time: '22:00', predictedOccupancy: 33, crowdLevel: 'Low' },
    ],
  },
};

const RAW_ALL_BUSY: PredictCrowdingResponse = {
  ...MOCK_RAW_MORNING_PEAK,
  date: '2026-12-07',
  time: '17:30',
  predicted_occupancy: 89.4,
  crowd_level: 'Very High',
  confidence_score: 0.83,
  forecasts: [
    { ...MOCK_RAW_MORNING_PEAK.forecasts[0], timestamp: '2026-12-07 18:30', predicted_occupancy: 86.2, crowd_level: 'Very High', color: 'red', confidence_score: 0.8 },
    { ...MOCK_RAW_MORNING_PEAK.forecasts[1], timestamp: '2026-12-07 20:30', predicted_occupancy: 72.5, crowd_level: 'High', color: 'orange', confidence_score: 0.78 },
    { ...MOCK_RAW_MORNING_PEAK.forecasts[2], timestamp: '2026-12-07 23:30', predicted_occupancy: 66.1, crowd_level: 'High', color: 'orange', confidence_score: 0.74 },
  ],
  suggested_times: [],
};

/** Every forecast point is High or Very High — the UI must not claim a quiet time exists. */
export const MOCK_RESULTS_ALL_BUSY: CongestionResults = {
  route: ROUTE_M1,
  stop: { id: '1', name: 'Kızılay' },
  forecast: forecastFromPredictCrowding(RAW_ALL_BUSY),
  suggestions: null,
};
