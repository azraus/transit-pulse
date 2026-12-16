import type { HourlyForecast, PredictCrowdingResponse } from '../types/congestion';
import { forecastFromPredictCrowding } from '../utils/predictionAdapter';

/**
 * SAMPLE DATA ONLY — hand-written, not produced by the ML model or the backend.
 *
 * The objects follow the exact shape of `predict_crowding()` in
 * ml/scripts/predict.py (departure + 1, 3 and 6 hour horizons) and go through
 * the same adapter the live integration will use. Hours the model does not
 * return (+2, +4, +5) are intentionally absent.
 */
function slot(
  timestamp: string,
  horizon: number,
  occupancy: number,
  level: PredictCrowdingResponse['crowd_level'],
  confidence: number,
): PredictCrowdingResponse['forecasts'][number] {
  const color = ({ Low: 'green', Medium: 'yellow', High: 'orange', 'Very High': 'red' } as const)[level];
  return {
    timestamp,
    predicted_occupancy: occupancy,
    crowd_level: level,
    color,
    confidence_score: confidence,
    class_probabilities: {},
    horizon_hours: horizon,
  };
}

/** Morning peak: covers all four crowd levels. */
export const MOCK_RAW_MORNING_PEAK: PredictCrowdingResponse = {
  route_id: 1,
  stop_id: 1,
  date: '2026-12-07',
  time: '08:30',
  predicted_occupancy: 88.6,
  crowd_level: 'Very High',
  color: 'red',
  confidence_score: 0.86,
  forecasts: [
    slot('2026-12-07 09:30', 1, 71.2, 'High', 0.82),
    slot('2026-12-07 11:30', 3, 46.3, 'Medium', 0.79),
    slot('2026-12-07 14:30', 6, 33.8, 'Low', 0.84),
  ],
  suggested_times: ['14:00', '15:00', '13:00'],
  inference_time_ms: 0,
};

/** Late evening departure: +3 h and +6 h fall after midnight. */
export const MOCK_RAW_LATE_EVENING: PredictCrowdingResponse = {
  route_id: 6,
  stop_id: 22,
  date: '2026-12-05',
  time: '21:30',
  predicted_occupancy: 52.4,
  crowd_level: 'Medium',
  color: 'yellow',
  confidence_score: 0.8,
  forecasts: [
    slot('2026-12-05 22:30', 1, 40, 'Medium', 0.77),
    slot('2026-12-06 00:30', 3, 18.2, 'Low', 0.88),
    slot('2026-12-06 03:30', 6, 9.5, 'Low', 0.9),
  ],
  suggested_times: ['03:00', '02:00', '01:00'],
  inference_time_ms: 0,
};

/** Threshold check: 65% and 85% are both "High" in the ML model. */
export const MOCK_RAW_THRESHOLDS: PredictCrowdingResponse = {
  route_id: 2,
  stop_id: 6,
  date: '2026-12-07',
  time: '16:00',
  predicted_occupancy: 64.9,
  crowd_level: 'Medium',
  color: 'yellow',
  confidence_score: 0.81,
  forecasts: [
    slot('2026-12-07 17:00', 1, 65, 'High', 0.8),
    slot('2026-12-07 19:00', 3, 85, 'High', 0.76),
    slot('2026-12-07 22:00', 6, 85.1, 'Very High', 0.72),
  ],
  suggested_times: ['22:00', '21:00', '20:00'],
  inference_time_ms: 0,
};

export const MOCK_FORECAST_MORNING_PEAK: HourlyForecast = forecastFromPredictCrowding(MOCK_RAW_MORNING_PEAK);
export const MOCK_FORECAST_LATE_EVENING: HourlyForecast = forecastFromPredictCrowding(MOCK_RAW_LATE_EVENING);
export const MOCK_FORECAST_THRESHOLDS: HourlyForecast = forecastFromPredictCrowding(MOCK_RAW_THRESHOLDS);

/** Only one valid value — not enough to draw a line. */
export const MOCK_FORECAST_INSUFFICIENT: HourlyForecast = {
  departureTime: '2026-12-07 08:30',
  points: [
    { timestamp: '2026-12-07 08:30', horizonHours: 0, predictedOccupancy: 72 },
    { timestamp: '2026-12-07 09:30', horizonHours: 1, predictedOccupancy: Number.NaN },
  ],
};
