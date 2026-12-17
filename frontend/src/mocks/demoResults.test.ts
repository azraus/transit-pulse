import { describe, expect, it } from 'vitest';
import { getCrowdLevel } from '../utils/congestionLevels';
import { buildDemoResults } from './demoResults';

const ROUTE = { id: '1', code: 'M1-M2-M3', name: 'Kızılay – Batıkent – OSB', transportType: 'metro' as const };
const STOP = { id: '1', name: 'Kızılay' };

describe('buildDemoResults (demo data until SCRUM-24)', () => {
  it('returns the departure point plus the model horizons +1, +3 and +6 hours', () => {
    const r = buildDemoResults({ routeId: '1', stopId: '1', date: '2026-12-07', time: '08:30' }, ROUTE, STOP);
    expect(r.route).toBe(ROUTE);
    expect(r.stop).toBe(STOP);
    expect(r.forecast.departureTime).toBe('2026-12-07 08:30');
    expect(r.forecast.points.map((p) => p.horizonHours)).toEqual([0, 1, 3, 6]);
    expect(r.forecast.points.map((p) => p.timestamp)).toEqual([
      '2026-12-07 08:30', '2026-12-07 09:30', '2026-12-07 11:30', '2026-12-07 14:30',
    ]);
  });

  it('keeps levels consistent with the shared thresholds', () => {
    for (const time of ['00:30', '07:00', '08:30', '12:00', '18:00', '22:45']) {
      const r = buildDemoResults({ routeId: '6', stopId: '20', date: '2026-12-07', time }, ROUTE, STOP);
      for (const p of r.forecast.points) {
        expect(p.predictedOccupancy).toBeGreaterThanOrEqual(0);
        expect(p.predictedOccupancy).toBeLessThanOrEqual(100);
        expect(p.crowdLevel).toBe(getCrowdLevel(p.predictedOccupancy));
      }
    }
  });

  it('rolls horizons over midnight into the next day', () => {
    const r = buildDemoResults({ routeId: '1', stopId: '1', date: '2026-12-31', time: '22:15' }, ROUTE, STOP);
    expect(r.forecast.points.map((p) => p.timestamp)).toEqual([
      '2026-12-31 22:15', '2026-12-31 23:15', '2027-01-01 01:15', '2027-01-01 04:15',
    ]);
  });

  it('suggests three distinct hours of the day like predict.py, as plain ranked times', () => {
    const r = buildDemoResults({ routeId: '2', stopId: '6', date: '2026-12-07', time: '17:30' }, ROUTE, STOP);
    expect(r.suggestions?.ranked).toBe(true);
    const times = r.suggestions?.times ?? [];
    expect(times).toHaveLength(3);
    expect(new Set(times).size).toBe(3);
    for (const t of times) {
      expect(typeof t).toBe('string');
      expect(t).toMatch(/^(0[6-9]|1\d|2[0-3]):00$/);
    }
  });

  it('is deterministic for the same selection', () => {
    const q = { routeId: '4', stopId: '12', date: '2026-12-08', time: '12:30' };
    expect(buildDemoResults(q, ROUTE, STOP)).toEqual(buildDemoResults(q, ROUTE, STOP));
  });
});
