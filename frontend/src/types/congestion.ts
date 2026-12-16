/**
 * Shared congestion types for TransitPulse visualizations (SCRUM-23).
 *
 * Crowd levels mirror the labels produced by `ml/scripts/predict.py`
 * (`map_crowd_level`), so values coming from the backend can be used as-is.
 */
export const CROWD_LEVELS = ['Low', 'Medium', 'High', 'Very High'] as const;

export type CrowdLevel = (typeof CROWD_LEVELS)[number];

export type TransportType = 'metro' | 'tram' | 'bus';

/** Where the values shown in the UI come from. */
export type DataSource = 'mock' | 'live';

/** Frontend-facing model of a single crowding prediction. */
export interface CrowdingPrediction {
  routeId: number | string;
  /** Human-readable route name, e.g. "Kızılay – Batıkent – OSB". */
  routeName: string;
  /** Public line code, e.g. "M1-M2-M3" or "541". */
  lineCode?: string;
  transportType?: TransportType;
  stopId?: number | string;
  stopName?: string;
  /** Local travel date-time in "YYYY-MM-DD HH:mm" format (same as the ML output). */
  travelTime: string;
  /** Predicted occupancy in percent (0–100). */
  predictedOccupancy: number;
  /** Category returned by the API. When missing, it is derived from the occupancy. */
  crowdLevel?: CrowdLevel;
  /** Model confidence between 0 and 1. Only shown when provided by the model. */
  confidenceScore?: number;
}

/**
 * Raw shape returned by `predict_crowding()` in `ml/scripts/predict.py`.
 * The live REST contract is not published yet (backend is not implemented),
 * so this type is a reference for the upcoming integration (SCRUM-24).
 */
export interface PredictCrowdingResponse {
  route_id: number;
  stop_id: number;
  date: string;
  time: string;
  predicted_occupancy: number;
  crowd_level: CrowdLevel;
  color: 'green' | 'yellow' | 'orange' | 'red';
  confidence_score: number;
  forecasts: Array<{
    timestamp: string;
    predicted_occupancy: number;
    crowd_level: CrowdLevel;
    color: 'green' | 'yellow' | 'orange' | 'red';
    confidence_score: number;
    class_probabilities: Record<string, number>;
    horizon_hours: number;
  }>;
  suggested_times: string[];
  inference_time_ms: number;
}

/** One forecast value on the hourly timeline. */
export interface ForecastPoint {
  /** Local date-time in "YYYY-MM-DD HH:mm" format (same as the ML output). */
  timestamp: string;
  /** Hours after the selected departure time (0 = departure). */
  horizonHours: number;
  /** Predicted occupancy in percent (0–100). */
  predictedOccupancy: number;
  /** Category returned by the API. When missing, it is derived from the occupancy. */
  crowdLevel?: CrowdLevel;
  /** Model confidence between 0 and 1. */
  confidenceScore?: number;
}

/**
 * Hourly crowding forecast for one line / stop starting at a departure time.
 * Only the horizons the model actually returns are listed in `points`;
 * the UI never invents values for the hours in between.
 */
export interface HourlyForecast {
  /** Selected departure time, "YYYY-MM-DD HH:mm". */
  departureTime: string;
  points: ForecastPoint[];
}

/**
 * A suggested travel time. `predict_crowding()` currently sends plain "HH:mm"
 * strings (`suggested_times`); richer objects are accepted for when the
 * backend (SCRUM-21) adds occupancy values. Missing values are never invented.
 */
export interface TravelTimeSuggestion {
  /** "HH:mm" (same day as the departure) or "YYYY-MM-DD HH:mm". */
  time: string;
  predictedOccupancy?: number;
  crowdLevel?: CrowdLevel;
}

export type SuggestionInput = string | TravelTimeSuggestion;

/** Selected trip — same fields as `RouteSelection` from the route form (SCRUM-22). */
export interface CongestionQuery {
  routeId: string;
  stopId: string;
  /** "YYYY-MM-DD" */
  date: string;
  /** "HH:mm" */
  time: string;
}

export interface RouteInfo {
  id: string;
  /** Public line code, e.g. "M1-M2-M3" or "541". */
  code?: string;
  name: string;
  transportType?: TransportType;
}

export interface StopInfo {
  id: string;
  name: string;
}

/** Everything the results panel needs; all three components read from it. */
export interface CongestionResults {
  route: RouteInfo;
  stop?: StopInfo;
  /** Departure (horizon 0) plus the model's +1/+3/+6 hour forecasts. */
  forecast: HourlyForecast;
  /** Model / backend suggestions. When missing, the panel falls back to the forecast points. */
  suggestions?: {
    times: ReadonlyArray<SuggestionInput>;
    /** True only when the source guarantees the list is ordered from least to most crowded. */
    ranked: boolean;
  } | null;
}
