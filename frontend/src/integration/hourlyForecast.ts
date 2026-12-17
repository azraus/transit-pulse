import type { CrowdLevel, HourlyForecast } from '../types/congestion';
import { SUMMARY_HORIZONS } from '../utils/forecastSeries';

/** One `hourly_forecast` entry from `POST /api/predictions` (SCRUM-24, PR #15). */
export type ApiForecastPoint = {
  timestamp: string;
  predicted_occupancy: number;
  crowd_level: CrowdLevel;
  offset_hours: number;
};

type ApiDeparture = {
  timestamp: string;
  predicted_occupancy: number;
  crowd_level: CrowdLevel;
};

/**
 * Builds the forecast shown in the results panel from the live API response.
 *
 * - Row "selected time" comes from `departure` (the exact time the user picked, e.g. 08:30).
 * - Rows +1/+3/+6 come from `hourly_forecast` and keep the API's own timestamps
 *   (full hours, e.g. 09:00 for +1 after 08:30). They are not shifted or rounded here.
 * - The API's offset 0 entry is not used: it is the full hour of the selected time
 *   (08:00 for 08:30), which the departure row already covers.
 * - Missing offsets (the API drops hours after 23:00) stay missing, so the panel
 *   shows "No forecast" for them. Nothing is filled in.
 * - The API's `color` field is ignored; levels and colours follow the report thresholds.
 */
export function buildLiveForecast(
  departure: ApiDeparture,
  hourlyForecast: ApiForecastPoint[] | null | undefined,
): HourlyForecast {
  const seen = new Set<number>();
  const future = (Array.isArray(hourlyForecast) ? hourlyForecast : [])
    .filter(point => {
      const offset = point?.offset_hours;
      if (!(SUMMARY_HORIZONS as readonly number[]).includes(offset) || seen.has(offset)) return false;
      seen.add(offset);
      return true;
    })
    .sort((a, b) => a.offset_hours - b.offset_hours)
    .map(point => ({
      timestamp: point.timestamp,
      horizonHours: point.offset_hours,
      predictedOccupancy: point.predicted_occupancy,
      crowdLevel: point.crowd_level,
    }));

  return {
    departureTime: departure.timestamp,
    points: [
      {
        timestamp: departure.timestamp,
        horizonHours: 0,
        predictedOccupancy: departure.predicted_occupancy,
        crowdLevel: departure.crowd_level,
      },
      ...future,
    ],
  };
}
