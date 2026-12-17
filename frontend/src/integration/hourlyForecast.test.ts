import { describe, expect, it } from 'vitest';
import { buildForecastSeries, findHorizonPoint, formatClock } from '../utils/forecastSeries';
import { buildLiveForecast } from './hourlyForecast';
import type { ApiForecastPoint } from './hourlyForecast';

const departure = { timestamp: '2026-12-17T08:30:00', predicted_occupancy: 99, crowd_level: 'Very High' as const };

// Same shape and values as PR #15 returns for an 08:30 start (full-hour timestamps).
const fullForecast: ApiForecastPoint[] = [
  { timestamp: '2026-12-17T08:00:00', predicted_occupancy: 98.6, crowd_level: 'Very High', offset_hours: 0 },
  { timestamp: '2026-12-17T09:00:00', predicted_occupancy: 90.4, crowd_level: 'Very High', offset_hours: 1 },
  { timestamp: '2026-12-17T11:00:00', predicted_occupancy: 70.5, crowd_level: 'High', offset_hours: 3 },
  { timestamp: '2026-12-17T14:00:00', predicted_occupancy: 70.4, crowd_level: 'High', offset_hours: 6 },
];

describe('buildLiveForecast (hourly_forecast → results panel)', () => {
  it('keeps the selected time from departure and the API full hours for +1/+3/+6', () => {
    const series = buildForecastSeries(buildLiveForecast(departure, fullForecast));
    expect(series.skipped).toBe(0);
    const rows = [0, 1, 3, 6].map(hours => findHorizonPoint(series, hours));
    expect(rows.map(point => point && formatClock(point.date))).toEqual(['08:30', '09:00', '11:00', '14:00']);
    expect(rows.map(point => point?.occupancy)).toEqual([99, 90.4, 70.5, 70.4]);
  });

  it('does not use offset 0, so the 08:00 full hour never replaces the 08:30 selection', () => {
    const forecast = buildLiveForecast(departure, fullForecast);
    expect(forecast.points.filter(point => point.horizonHours === 0)).toEqual([
      { timestamp: '2026-12-17T08:30:00', horizonHours: 0, predictedOccupancy: 99, crowdLevel: 'Very High' },
    ]);
    expect(forecast.points.map(point => point.timestamp)).not.toContain('2026-12-17T08:00:00');
  });

  it('leaves hours the API dropped after 23:00 empty instead of filling them', () => {
    const lateDeparture = { timestamp: '2026-12-17T22:15:00', predicted_occupancy: 30, crowd_level: 'Low' as const };
    const series = buildForecastSeries(buildLiveForecast(lateDeparture, [
      { timestamp: '2026-12-17T22:00:00', predicted_occupancy: 31, crowd_level: 'Low', offset_hours: 0 },
      { timestamp: '2026-12-17T23:00:00', predicted_occupancy: 25, crowd_level: 'Low', offset_hours: 1 },
    ]));
    expect(formatClock(findHorizonPoint(series, 1)!.date)).toBe('23:00');
    expect(findHorizonPoint(series, 3)).toBeNull();
    expect(findHorizonPoint(series, 6)).toBeNull();
    expect(series.skipped).toBe(0);
  });

  it('keeps 23:00 as +6 for a 17:30 start (the API limit is 23:00, not 17:00)', () => {
    const evening = { timestamp: '2026-12-17T17:30:00', predicted_occupancy: 80, crowd_level: 'High' as const };
    const series = buildForecastSeries(buildLiveForecast(evening, [
      { timestamp: '2026-12-17T23:00:00', predicted_occupancy: 20, crowd_level: 'Low', offset_hours: 6 },
    ]));
    expect(formatClock(findHorizonPoint(series, 6)!.date)).toBe('23:00');
  });

  it('shows only the departure row when the API sends no hourly_forecast', () => {
    for (const missing of [undefined, null, []]) {
      const forecast = buildLiveForecast(departure, missing);
      expect(forecast.points).toHaveLength(1);
      const series = buildForecastSeries(forecast);
      expect([1, 3, 6].map(hours => findHorizonPoint(series, hours))).toEqual([null, null, null]);
    }
  });

  it('ignores unknown or repeated offsets instead of guessing which one is right', () => {
    const forecast = buildLiveForecast(departure, [
      fullForecast[1],
      { ...fullForecast[1], timestamp: '2026-12-17T09:30:00', predicted_occupancy: 10 },
      { timestamp: '2026-12-17T10:00:00', predicted_occupancy: 50, crowd_level: 'Medium', offset_hours: 2 },
    ]);
    expect(forecast.points.map(point => [point.horizonHours, point.timestamp])).toEqual([
      [0, '2026-12-17T08:30:00'],
      [1, '2026-12-17T09:00:00'],
    ]);
  });

  it('does not copy the API colour field; the level drives the colour', () => {
    const withColor = fullForecast.map(point => ({ ...point, color: 'green' }));
    const forecast = buildLiveForecast(departure, withColor);
    expect(forecast.points.every(point => !('color' in point))).toBe(true);
  });
});
