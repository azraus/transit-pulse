import { describe, expect, it } from 'vitest';
import { invalidTimeRange, pickTimeSelection, timeRangeMessage } from './routeSelection';

const base = { routeId: '6', stopId: '20', date: '2026-12-07', time: '08:30' };

/** Request body exactly as PR #9's `getPrediction` builds it. */
function requestBody(selection: typeof base & { endTime?: string }) {
  return { route_id: Number(selection.routeId), stop_id: Number(selection.stopId), date: selection.date, start_time: selection.time, end_time: selection.endTime };
}

/** Backend `PredictionRequest.check_range` (dev): all three fields, start >= 06:00, end after start. */
function backendAccepts(body: ReturnType<typeof requestBody>) {
  return Boolean(body.date && body.start_time && body.end_time) && body.start_time >= '06:00' && body.end_time! > body.start_time;
}

describe('invalidTimeRange (SCRUM-24 contract)', () => {
  it('never flags a selection without endTime (no range in use)', () => {
    expect(invalidTimeRange(base)).toBe(false);
    expect(invalidTimeRange({ ...base, time: '01:30' })).toBe(false);
  });

  it.each([
    ['08:30', '12:00', false],
    ['06:00', '06:01', false],
    ['23:00', '23:30', false],
    ['12:00', '12:00', true],
    ['13:00', '12:00', true],
    ['05:59', '12:00', true],
    ['23:01', '23:30', true],
    ['08:30', '', true],
  ])('start %s, end %s → invalid: %s', (time, endTime, invalid) => {
    expect(invalidTimeRange({ ...base, time, endTime })).toBe(invalid);
  });

  it('every range it accepts is also accepted by the backend', () => {
    const times = ['00:00', '05:59', '06:00', '08:30', '12:00', '22:59', '23:00', '23:01', '23:59'];
    for (const time of times) for (const endTime of times) {
      const selection = { ...base, time, endTime };
      if (!invalidTimeRange(selection)) expect(backendAccepts(requestBody(selection))).toBe(true);
    }
  });

  it('has the PR #9 wording in both languages', () => {
    expect(timeRangeMessage('tr')).toBe('06:00–23:00 arasında bir başlangıç ve daha geç bir bitiş saati seç.');
    expect(timeRangeMessage('en')).toBe('Choose a start time between 06:00 and 23:00 and a later end time.');
  });
});

describe('pickTimeSelection ("Bu saati seç")', () => {
  it('changes only date and start time, keeps line, stop and endTime, and queries a valid range', () => {
    const { next, query } = pickTimeSelection({ ...base, endTime: '12:00' }, new Date(2026, 11, 7, 10, 30));
    expect(next).toEqual({ ...base, time: '10:30', endTime: '12:00' });
    expect(query).toBe(true);
    expect(backendAccepts(requestBody(next))).toBe(true);
  });

  it('does not query when the picked time is at or after the end time', () => {
    expect(pickTimeSelection({ ...base, endTime: '12:00' }, new Date(2026, 11, 7, 12, 0)).query).toBe(false);
    const { next, query } = pickTimeSelection({ ...base, endTime: '12:00' }, new Date(2026, 11, 7, 14, 30));
    expect(next.endTime).toBe('12:00');
    expect(query).toBe(false);
    expect(backendAccepts(requestBody(next))).toBe(false);
  });

  it('after midnight: moves to the next day, keeps endTime, and does not query because the start is before 06:00', () => {
    const { next, query } = pickTimeSelection({ ...base, time: '22:30', endTime: '23:30' }, new Date(2026, 11, 8, 1, 30));
    expect(next).toEqual({ ...base, date: '2026-12-08', time: '01:30', endTime: '23:30' });
    expect(query).toBe(false);
    expect(backendAccepts(requestBody(next))).toBe(false);
  });

  it('after midnight across a year end, without a range: next day is correct and the query goes ahead (demo mode today)', () => {
    const { next, query } = pickTimeSelection({ ...base, date: '2026-12-31', time: '23:30' }, new Date(2027, 0, 1, 0, 30));
    expect(next).toEqual({ ...base, date: '2027-01-01', time: '00:30' });
    expect(next).not.toHaveProperty('endTime');
    expect(query).toBe(true);
  });
});
