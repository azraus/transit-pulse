import { describe, expect, it } from 'vitest';
import { MOCK_FORECAST_LATE_EVENING, MOCK_RAW_MORNING_PEAK } from '../mocks/forecastMock';
import { buildForecastSeries } from './forecastSeries';
import { buildLeastCrowded, leastCrowdedFromForecast } from './leastCrowded';
import { resultsFromPredictCrowding, suggestionsFromPredictCrowding } from './predictionAdapter';

const DEPARTURE = '2026-12-07 08:30';

describe('buildLeastCrowded — suggested_times strings (no occupancy)', () => {
  it('keeps the model order, shows no occupancy and marks only the top pick when ranked', () => {
    const result = buildLeastCrowded(['14:00', '15:00', '13:00'], { departureTime: DEPARTURE, ranked: true });
    expect(result.status).toBe('ready');
    expect(result.ranking).toBe('model-order');
    expect(result.items.map((i) => i.time)).toEqual(['14:00', '15:00', '13:00']);
    expect(result.items.every((i) => i.occupancy === null && i.level === null)).toBe(true);
    expect(result.items.map((i) => i.isBest)).toEqual([true, false, false]);
    expect(result.allBusy).toBe(false);
  });

  it('does not call any time the calmest when the order is not guaranteed', () => {
    const result = buildLeastCrowded(['14:00', '15:00'], { departureTime: DEPARTURE });
    expect(result.ranking).toBe('none');
    expect(result.items.some((i) => i.isBest)).toBe(false);
  });

  it('places "HH:mm" on the departure day and flags times before the departure', () => {
    const result = buildLeastCrowded(['06:00', '14:00'], { departureTime: DEPARTURE });
    expect(result.items[0].beforeDeparture).toBe(true);
    expect(result.items[1].beforeDeparture).toBe(false);
    expect(result.items[1].dayOffset).toBe(0);
  });
});

describe('buildLeastCrowded — suggestions with occupancy', () => {
  it('sorts from least to most crowded and resolves colours with the ML thresholds', () => {
    const result = buildLeastCrowded(
      [
        { time: '18:00', predictedOccupancy: 65 },
        { time: '13:00', predictedOccupancy: 39.9 },
        { time: '15:00', predictedOccupancy: 40 },
        { time: '19:00', predictedOccupancy: 85.1 },
      ],
      { departureTime: DEPARTURE },
    );
    expect(result.ranking).toBe('occupancy');
    expect(result.items.map((i) => i.time)).toEqual(['13:00', '15:00', '18:00']); // max 3
    expect(result.items.map((i) => i.level)).toEqual(['Low', 'Medium', 'High']);
    expect(result.items[0].isBest).toBe(true);
    expect(result.items[0].tiedBest).toBe(false);
  });

  it('treats 85% as High and 85.1% as Very High', () => {
    const result = buildLeastCrowded([
      { time: '10:00', predictedOccupancy: 85 },
      { time: '11:00', predictedOccupancy: 85.1 },
    ]);
    expect(result.items.map((i) => i.level)).toEqual(['High', 'Very High']);
  });

  it('marks equal lowest values as a tie, ordered by time', () => {
    const result = buildLeastCrowded(
      [
        { time: '22:00', predictedOccupancy: 33 },
        { time: '21:00', predictedOccupancy: 41.5 },
        { time: '20:00', predictedOccupancy: 33.04 },
      ],
      { departureTime: '2026-12-07 16:00' },
    );
    expect(result.items.map((i) => i.time)).toEqual(['20:00', '22:00', '21:00']);
    expect(result.items.map((i) => i.tiedBest)).toEqual([true, true, false]);
    expect(result.items.map((i) => i.isBest)).toEqual([true, true, false]);
  });

  it('flags "all busy" when even the lowest value is High', () => {
    const busy = buildLeastCrowded([
      { time: '18:00', predictedOccupancy: 72 },
      { time: '19:00', predictedOccupancy: 65 },
    ]);
    expect(busy.allBusy).toBe(true);
    const notBusy = buildLeastCrowded([{ time: '18:00', predictedOccupancy: 64.9 }]);
    expect(notBusy.allBusy).toBe(false);
  });

  it('does not rank by occupancy when only some entries have a value', () => {
    const result = buildLeastCrowded(
      [{ time: '14:00' }, { time: '15:00', predictedOccupancy: 20 }],
      { departureTime: DEPARTURE },
    );
    expect(result.ranking).toBe('none');
    expect(result.items.map((i) => i.time)).toEqual(['14:00', '15:00']);
    expect(result.items[0].occupancy).toBeNull();
    expect(result.items[1].occupancy).toBe(20);
  });

  it('keeps a crowd level sent without occupancy but never invents a percentage', () => {
    const result = buildLeastCrowded([{ time: '14:00', crowdLevel: 'Low' }]);
    expect(result.items[0].level).toBe('Low');
    expect(result.items[0].occupancy).toBeNull();
  });
});

describe('buildLeastCrowded — invalid and duplicate data', () => {
  it('returns "empty" for no suggestions', () => {
    expect(buildLeastCrowded(null).status).toBe('empty');
    expect(buildLeastCrowded([]).status).toBe('empty');
  });

  it('drops invalid times and duplicates and counts them', () => {
    const result = buildLeastCrowded(
      ['14:00', '25:00', 'soon', '14:00', { time: '12:61' }, { time: '15:00', predictedOccupancy: Number.NaN }],
      { departureTime: DEPARTURE },
    );
    expect(result.items.map((i) => i.time)).toEqual(['14:00', '15:00']);
    expect(result.items[1].occupancy).toBeNull();
    expect(result.skipped).toBe(4);
  });

  it('keeps the duplicate that carries data', () => {
    const result = buildLeastCrowded(['14:00', { time: '14:00', predictedOccupancy: 30 }]);
    expect(result.items).toHaveLength(1);
    expect(result.items[0].occupancy).toBe(30);
  });

  it('is "insufficient" when nothing valid is left', () => {
    expect(buildLeastCrowded(['bad', '99:99']).status).toBe('insufficient');
  });
});

describe('leastCrowdedFromForecast', () => {
  it('compares only the forecast points and keeps next-day dates (midnight)', () => {
    const series = buildForecastSeries(MOCK_FORECAST_LATE_EVENING);
    const suggestions = leastCrowdedFromForecast(series);
    expect(suggestions).toHaveLength(series.points.length);
    const result = buildLeastCrowded(suggestions, {
      departureTime: MOCK_FORECAST_LATE_EVENING.departureTime,
      basis: 'forecast',
    });
    expect(result.basis).toBe('forecast');
    expect(result.items.map((i) => i.time)).toEqual(['03:30', '00:30', '22:30']);
    expect(result.items.map((i) => i.dayOffset)).toEqual([1, 1, 0]);
    expect(result.items[0].occupancy).toBe(9.5);
  });
});

describe('predict_crowding adapters', () => {
  it('passes suggested_times through as ranked strings', () => {
    expect(suggestionsFromPredictCrowding(MOCK_RAW_MORNING_PEAK)).toEqual({
      times: ['14:00', '15:00', '13:00'],
      ranked: true,
    });
  });

  it('builds panel data with the same forecast as the chart', () => {
    const results = resultsFromPredictCrowding(MOCK_RAW_MORNING_PEAK, { id: '1', name: 'M1' });
    expect(results.forecast.departureTime).toBe('2026-12-07 08:30');
    expect(results.forecast.points.map((p) => p.horizonHours)).toEqual([0, 1, 3, 6]);
    expect(results.suggestions?.times).toEqual(['14:00', '15:00', '13:00']);
  });
});
