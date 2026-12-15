import type { CongestionResults, HourlyForecast, PredictCrowdingResponse } from '../types/congestion';

/**
 * Maps the output of `predict_crowding()` (ml/scripts/predict.py) to the
 * frontend forecast model. The departure value becomes horizon 0 and the
 * model's +1 / +3 / +6 hour forecasts are kept as they are — hours the model
 * does not return are NOT filled in.
 *
 * Note: the current backend (`POST /api/predictions`, ST-05) returns ETA data
 * only. This adapter is ready for when the crowding forecast is exposed (SCRUM-24).
 */
export function forecastFromPredictCrowding(raw: PredictCrowdingResponse): HourlyForecast {
  const departureTime = `${raw.date} ${raw.time}`;
  return {
    departureTime,
    points: [
      {
        timestamp: departureTime,
        horizonHours: 0,
        predictedOccupancy: raw.predicted_occupancy,
        crowdLevel: raw.crowd_level,
        confidenceScore: raw.confidence_score,
      },
      ...raw.forecasts.map((f) => ({
        timestamp: f.timestamp,
        horizonHours: f.horizon_hours,
        predictedOccupancy: f.predicted_occupancy,
        crowdLevel: f.crowd_level,
        confidenceScore: f.confidence_score,
      })),
    ],
  };
}

/**
 * `suggested_times` from `predict_crowding()`: plain "HH:mm" strings for the
 * departure day. predict.py sorts them by predicted occupancy (lowest first),
 * so the list is ranked — but it carries no occupancy values, which the UI
 * therefore does not show.
 */
export function suggestionsFromPredictCrowding(
  raw: PredictCrowdingResponse,
): { times: string[]; ranked: boolean } {
  return { times: [...raw.suggested_times], ranked: true };
}

/**
 * Builds the results-panel data from one `predict_crowding()` response.
 * Route and stop names come from the caller (e.g. the route form's data);
 * the forecast and suggestions come only from the model output.
 */
export function resultsFromPredictCrowding(
  raw: PredictCrowdingResponse,
  route: CongestionResults['route'],
  stop?: CongestionResults['stop'],
): CongestionResults {
  return {
    route,
    stop,
    forecast: forecastFromPredictCrowding(raw),
    suggestions: suggestionsFromPredictCrowding(raw),
  };
}
