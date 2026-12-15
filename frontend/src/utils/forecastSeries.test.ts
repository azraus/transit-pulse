import { describe, expect, it } from 'vitest';
import {
  MOCK_FORECAST_LATE_EVENING,
  MOCK_FORECAST_MORNING_PEAK,
  MOCK_RAW_MORNING_PEAK,
} from '../mocks/forecastMock';
import type { ForecastPoint, HourlyForecast } from '../types/congestion';
import {
  buildForecastSeries,
  calendarDayOffset,
  findHorizonPoint,
  formatClock,
  parseLocalDateTime,
} from './forecastSeries';
import { forecastFromPredictCrowding } from './predictionAdapter';

const DEPARTURE = '2026-12-07 08:30';
const at = (hours: number, minutes = 30) => {
  const h = 8 + hours;
  const day = 7 + Math.floor(h / 24);
  return `2026-12-${String(day).padStart(2, '0')} ${String(h % 24).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
};
const point = (hours: number, occupancy: number, extra: Partial<ForecastPoint> = {}): ForecastPoint => ({
  timestamp: at(hours),
  horizonHours: hours,
  predictedOccupancy: occupancy,
  ...extra,
});
const forecast = (points: ForecastPoint[], departureTime = DEPARTURE): HourlyForecast => ({ departureTime, points });

describe('parseLocalDateTime', () => {
  it('parses "YYYY-MM-DD HH:mm" as local time', () => {
    const date = parseLocalDateTime('2026-12-07 08:30');
    expect(date && formatClock(date)).toBe('08:30');
    expect(date?.getDate()).toBe(7);
  });

  it.each(['', '2026-12-07', '2026-02-31 08:00', '2026-12-07 25:00', 'not a date', null, 42])(
    'rejects %s',
    (value) => {
      expect(parseLocalDateTime(value)).toBeNull();
    },
  );
});

describe('buildForecastSeries — normal data', () => {
  const series = buildForecastSeries(MOCK_FORECAST_MORNING_PEAK);

  it('is ready with departure + 3 horizons sorted by time', () => {
    expect(series.status).toBe('ready');
    expect(series.points.map((p) => p.minutes)).toEqual([0, 60, 180, 360]);
    expect(series.skipped).toBe(0);
  });

  it('creates hourly ticks for the 6 hour window', () => {
    expect(series.ticks.map((t) => formatClock(t.date))).toEqual([
      '08:30',
      '09:30',
      '10:30',
      '11:30',
      '12:30',
      '13:30',
      '14:30',
    ]);
  });

  it('finds the +1, +3 and +6 hour values', () => {
    expect(findHorizonPoint(series, 1)?.occupancy).toBe(71.2);
    expect(findHorizonPoint(series, 3)?.occupancy).toBe(46.3);
    expect(findHorizonPoint(series, 6)?.occupancy).toBe(33.8);
    expect(findHorizonPoint(series, 2)).toBeNull();
  });

  it('covers all four crowd levels', () => {
    expect(series.points.map((p) => p.level)).toEqual(['Very High', 'High', 'Medium', 'Low']);
  });

  it('marks segments without hourly forecasts as gaps (no invented values)', () => {
    expect(series.segments.map((s) => s.hasGap)).toEqual([false, true, true]);
    expect(series.points).toHaveLength(4);
  });
});

describe('buildForecastSeries — crowd level boundaries (ML thresholds)', () => {
  it.each([
    [0, 'Low'],
    [39.9, 'Low'],
    [40, 'Medium'],
    [64.9, 'Medium'],
    [65, 'High'],
    [85, 'High'],
    [85.1, 'Very High'],
    [100, 'Very High'],
  ])('%s percent -> %s', (occupancy, level) => {
    const series = buildForecastSeries(forecast([point(0, occupancy), point(1, 50)]));
    expect(series.points[0].occupancy).toBe(occupancy);
    expect(series.points[0].level).toBe(level);
  });

  it('prefers the crowd level sent by the API', () => {
    const series = buildForecastSeries(forecast([point(0, 64, { crowdLevel: 'High' }), point(1, 50)]));
    expect(series.points[0].level).toBe('High');
  });
});

describe('buildForecastSeries — invalid and missing data', () => {
  it('returns "empty" for null or no points', () => {
    expect(buildForecastSeries(null).status).toBe('empty');
    expect(buildForecastSeries(forecast([])).status).toBe('empty');
  });

  it('skips invalid values and counts them', () => {
    const series = buildForecastSeries(
      forecast([
        point(0, 50),
        point(1, Number.NaN),
        { timestamp: 'broken', horizonHours: 2, predictedOccupancy: 40 },
        point(3, 30),
        point(7, 20), // outside the 6 hour window
        { ...point(-1, 20), timestamp: '2026-12-07 07:30' }, // before departure
        point(3, 99), // duplicate time
      ]),
    );
    expect(series.status).toBe('ready');
    expect(series.points.map((p) => p.occupancy)).toEqual([50, 30]);
    expect(series.skipped).toBe(5);
  });

  it('clamps values outside 0–100', () => {
    const series = buildForecastSeries(forecast([point(0, -5), point(1, 130)]));
    expect(series.points.map((p) => p.occupancy)).toEqual([0, 100]);
  });

  it('is "insufficient" with fewer than two valid values or a bad departure time', () => {
    expect(buildForecastSeries(forecast([point(0, 50), point(1, Number.NaN)])).status).toBe('insufficient');
    expect(buildForecastSeries(forecast([point(0, 50), point(1, 60)], 'yesterday')).status).toBe('insufficient');
  });

  it('ignores confidence values that are not numbers', () => {
    const series = buildForecastSeries(
      forecast([point(0, 50, { confidenceScore: Number.NaN }), point(1, 60, { confidenceScore: 1.4 })]),
    );
    expect(series.points.map((p) => p.confidence)).toEqual([null, 1]);
  });
});

describe('buildForecastSeries — crossing midnight', () => {
  const series = buildForecastSeries(MOCK_FORECAST_LATE_EVENING);

  it('keeps the right order and clock times after midnight', () => {
    expect(series.points.map((p) => formatClock(p.date))).toEqual(['21:30', '22:30', '00:30', '03:30']);
    expect(series.points.map((p) => p.minutes)).toEqual([0, 60, 180, 360]);
  });

  it('marks values on the next day', () => {
    expect(series.points.map((p) => p.dayOffset)).toEqual([0, 0, 1, 1]);
    expect(findHorizonPoint(series, 3)?.dayOffset).toBe(1);
  });

  it('places the midnight marker 150 minutes after 21:30', () => {
    expect(series.midnightMinutes).toBe(150);
    expect(series.ticks.map((t) => formatClock(t.date))).toEqual([
      '21:30',
      '22:30',
      '23:30',
      '00:30',
      '01:30',
      '02:30',
      '03:30',
    ]);
  });

  it('has no midnight marker for a daytime window', () => {
    expect(buildForecastSeries(MOCK_FORECAST_MORNING_PEAK).midnightMinutes).toBeNull();
  });

  it('counts calendar days', () => {
    expect(calendarDayOffset(new Date(2026, 11, 31, 23, 0), new Date(2027, 0, 1, 1, 0))).toBe(1);
  });
});

describe('forecastFromPredictCrowding (ML output adapter)', () => {
  it('maps departure and the +1/+3/+6 forecasts without adding hours', () => {
    const result = forecastFromPredictCrowding(MOCK_RAW_MORNING_PEAK);
    expect(result.departureTime).toBe('2026-12-07 08:30');
    expect(result.points.map((p) => p.horizonHours)).toEqual([0, 1, 3, 6]);
    expect(result.points[0]).toMatchObject({ predictedOccupancy: 88.6, crowdLevel: 'Very High', confidenceScore: 0.86 });
    expect(result.points[3]).toMatchObject({ timestamp: '2026-12-07 14:30', predictedOccupancy: 33.8 });
  });
});
