import { describe, expect, it } from 'vitest';
import {
  CROWD_LEVEL_STYLES,
  clampOccupancy,
  getCrowdLevel,
  isValidOccupancy,
  resolveCrowdLevel,
} from './congestionLevels';

describe('getCrowdLevel (mirrors ml/scripts/predict.py map_crowd_level)', () => {
  it.each([
    [0, 'Low'],
    [39.9, 'Low'],
    [40, 'Medium'],
    [64.9, 'Medium'],
    [65, 'High'],
    [78.4, 'High'],
    [85, 'High'],
    [85.1, 'Very High'],
    [100, 'Very High'],
  ])('%s percent -> %s', (occupancy, expected) => {
    expect(getCrowdLevel(occupancy)).toBe(expected);
  });
});

describe('resolveCrowdLevel', () => {
  it('prefers the crowd level returned by the API', () => {
    expect(resolveCrowdLevel(20, 'High')).toBe('High');
  });

  it('falls back to thresholds when the API value is missing or unknown', () => {
    expect(resolveCrowdLevel(70)).toBe('High');
    expect(resolveCrowdLevel(70, 'Extreme')).toBe('High');
  });
});

describe('helpers', () => {
  it('clamps occupancy into 0–100', () => {
    expect(clampOccupancy(-5)).toBe(0);
    expect(clampOccupancy(120)).toBe(100);
    expect(clampOccupancy(42)).toBe(42);
  });

  it('rejects non-numeric occupancy', () => {
    expect(isValidOccupancy(Number.NaN)).toBe(false);
    expect(isValidOccupancy(undefined)).toBe(false);
    expect(isValidOccupancy(55)).toBe(true);
  });

  it('defines a style with label and description for every level', () => {
    for (const style of Object.values(CROWD_LEVEL_STYLES)) {
      expect(style.label).toBeTruthy();
      expect(style.description).toBeTruthy();
      expect(style.color).toMatch(/^#[0-9A-F]{6}$/i);
    }
  });
});

describe('crowd-level colours (project report §9.1, shared design reference)', () => {
  it('uses green, yellow, orange and red for Low, Medium, High and Very High', () => {
    expect(CROWD_LEVEL_STYLES.Low.color).toBe('#16A34A');
    expect(CROWD_LEVEL_STYLES.Medium.color).toBe('#EAB308');
    expect(CROWD_LEVEL_STYLES.High.color).toBe('#F97316');
    expect(CROWD_LEVEL_STYLES['Very High'].color).toBe('#DC2626');
  });
});
