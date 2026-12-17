import { describe, expect, it } from 'vitest';
import { MOCK_RESULTS_EVENING, MOCK_RESULTS_MORNING, MOCK_RESULTS_WITH_OCCUPANCY } from '../mocks/resultsMock';
import { buildForecastSeries } from './forecastSeries';
import { pickQuietDepartures } from './quietDepartures';

describe('pickQuietDepartures', () => {
  it('returns later forecast points that are quieter than the departure, calmest first', () => {
    const items = pickQuietDepartures(buildForecastSeries(MOCK_RESULTS_EVENING.forecast), null);
    expect(items.map((item) => item.occupancy)).toEqual([9.5, 18.2, 40]);
    expect(items[0].level).toBe('Low');
  });

  it('ignores model times without occupancy instead of inventing values', () => {
    const items = pickQuietDepartures(buildForecastSeries(MOCK_RESULTS_MORNING.forecast), MOCK_RESULTS_MORNING.suggestions);
    expect(items.every((item) => item.date.getMinutes() === 30)).toBe(true);
  });

  it('returns nothing without a departure point', () => {
    expect(pickQuietDepartures(buildForecastSeries(null), null)).toEqual([]);
  });

  describe('with a user time window (FR-03)', () => {
    it('keeps only backend suggestions inside [start, end)', () => {
      const series = buildForecastSeries(MOCK_RESULTS_WITH_OCCUPANCY.forecast);
      const all = pickQuietDepartures(series, MOCK_RESULTS_WITH_OCCUPANCY.suggestions);
      expect(all.map((item) => item.date.getHours())).toEqual([20, 22, 21]);
      const inside = pickQuietDepartures(series, MOCK_RESULTS_WITH_OCCUPANCY.suggestions, undefined, { date: '2026-12-07', start: '20:30', end: '22:00' });
      expect(inside.map((item) => item.date.getHours())).toEqual([21]);
    });

    it('filters forecast points too, including the next day after midnight', () => {
      const series = buildForecastSeries(MOCK_RESULTS_EVENING.forecast);
      const sameDay = pickQuietDepartures(series, null, undefined, { date: '2026-12-05', start: '21:30', end: '23:00' });
      expect(sameDay.map((item) => item.occupancy)).toEqual([40]);
      expect(pickQuietDepartures(series, null, undefined, { date: '2026-12-05', start: '06:00', end: '22:30' })).toEqual([]);
    });
  });

  it('drops backend suggestions that are not quieter than the selected time, or are the selected time', () => {
    const series = buildForecastSeries({
      departureTime: '2026-12-17 17:30',
      points: [{ timestamp: '2026-12-17 17:30', horizonHours: 0, predictedOccupancy: 97.3 }],
    });
    const suggestions = { ranked: true, times: [
      { time: '2026-12-17 19:00', predictedOccupancy: 93.3 },
      { time: '2026-12-17 18:00', predictedOccupancy: 98.6 },
      { time: '2026-12-17 17:30', predictedOccupancy: 90 },
      { time: '2026-12-17 18:30', predictedOccupancy: 97.3 },
    ] };
    const items = pickQuietDepartures(series, suggestions, undefined, { date: '2026-12-17', start: '17:30', end: '20:00' });
    expect(items.map((item) => [item.date.getHours(), item.date.getMinutes(), item.occupancy])).toEqual([[19, 0, 93.3]]);
  });
});

