import type { HourlyForecast, PredictCrowdingResponse } from '../types/congestion';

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
