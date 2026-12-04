import { CROWD_LEVELS, type CrowdLevel } from '../types/congestion';

/**
 * Category boundaries copied from `map_crowd_level()` in `ml/scripts/predict.py`:
 *
 *   occupancy <  40        -> Low
 *   40 <= occupancy <  65  -> Medium
 *   65 <= occupancy <= 85  -> High
 *   occupancy >  85        -> Very High
 *
 * Note: the project report lists 65 % and 85 % in two ranges. The ML model
 * resolves this by putting both 65 % and 85 % into "High", and the frontend
 * follows the model so the UI never disagrees with backend labels.
 */
export const CROWD_THRESHOLDS = {
  mediumFrom: 40,
  highFrom: 65,
  highTo: 85,
} as const;

export interface CrowdLevelStyle {
  /** Short label shown in the UI (English UI copy). */
  label: string;
  /** One-line plain-language explanation, so meaning never depends on colour alone. */
  description: string;
  /** Range text, e.g. "Below 40%". */
  range: string;
  /** Main indicator colour (report: green / yellow / orange / red). */
  color: string;
  /** Darker tone with ≥ 4.5:1 contrast on white for text. */
  textColor: string;
  /** Light tint used for backgrounds. */
  tint: string;
}

export const CROWD_LEVEL_STYLES: Record<CrowdLevel, CrowdLevelStyle> = {
  Low: {
    label: 'Low',
    description: 'Plenty of space — seats likely available.',
    range: 'Below 40%',
    color: '#2E9E5B',
    textColor: '#1B6B3C',
    tint: '#EAF6EF',
  },
  Medium: {
    label: 'Medium',
    description: 'Moderately busy — some passengers standing.',
    range: '40–64.9%',
    color: '#E8B10E',
    textColor: '#7A5A00',
    tint: '#FDF6E1',
  },
  High: {
    label: 'High',
    description: 'Busy — expect to stand for most of the trip.',
    range: '65–85%',
    color: '#E5701B',
    textColor: '#9A4307',
    tint: '#FDEEE3',
  },
  'Very High': {
    label: 'Very High',
    description: 'Very crowded — consider travelling at another time.',
    range: 'Above 85%',
    color: '#D23B32',
    textColor: '#A12620',
    tint: '#FBE9E8',
  },
};

export function isCrowdLevel(value: unknown): value is CrowdLevel {
  return typeof value === 'string' && (CROWD_LEVELS as readonly string[]).includes(value);
}

/** Maps an occupancy percentage to a crowd level using the ML model thresholds. */
export function getCrowdLevel(occupancy: number): CrowdLevel {
  if (occupancy < CROWD_THRESHOLDS.mediumFrom) return 'Low';
  if (occupancy < CROWD_THRESHOLDS.highFrom) return 'Medium';
  if (occupancy <= CROWD_THRESHOLDS.highTo) return 'High';
  return 'Very High';
}

/**
 * Prefers the crowd level returned by the API (source of truth) and only
 * derives it locally when the API did not send a valid value.
 */
export function resolveCrowdLevel(occupancy: number, apiLevel?: unknown): CrowdLevel {
  return isCrowdLevel(apiLevel) ? apiLevel : getCrowdLevel(occupancy);
}

/** Returns true when the occupancy value can be displayed. */
export function isValidOccupancy(occupancy: unknown): occupancy is number {
  return typeof occupancy === 'number' && Number.isFinite(occupancy);
}

/** Clamps occupancy into the 0–100 range used by the gauge. */
export function clampOccupancy(occupancy: number): number {
  return Math.min(100, Math.max(0, occupancy));
}
