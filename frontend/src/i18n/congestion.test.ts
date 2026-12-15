import { describe, expect, it } from 'vitest';
import { CONGESTION_MESSAGES, formatOccupancy } from './congestion';
import { getCrowdLevel } from '../utils/congestionLevels';

describe('formatOccupancy', () => {
  it.each([
    [78.4, 'en', '78%'],
    [64.9, 'en', '64.9%'], // would round to 65% (High) but is Medium
    [39.6, 'en', '39.6%'], // would round to 40% (Medium) but is Low
    [84.6, 'en', '85%'], // rounds to 85, both High
    [85.4, 'en', '85.4%'], // rounds to 85 (High) but is Very High
    [85.1, 'en', '85.1%'], // rounds to 85 (High) but is Very High
    [64.9, 'tr', '%64,9'],
    [52.4, 'tr', '%52'],
    [0, 'en', '0%'],
    [100, 'tr', '%100'],
  ] as const)('%s (%s) -> %s', (value, locale, expected) => {
    expect(formatOccupancy(value, locale)).toBe(expected);
  });
});

describe('messages', () => {
  it('has the same keys in English and Turkish', () => {
    expect(Object.keys(CONGESTION_MESSAGES.tr).sort()).toEqual(Object.keys(CONGESTION_MESSAGES.en).sort());
  });

  it('translates all four crowd levels and their descriptions', () => {
    for (const locale of ['en', 'tr'] as const) {
      const t = CONGESTION_MESSAGES[locale];
      expect(Object.keys(t.levels)).toHaveLength(4);
      expect(Object.values(t.levelDescriptions).every((text) => text.length > 0)).toBe(true);
    }
    expect(CONGESTION_MESSAGES.tr.levels['Very High']).toBe('Çok Yüksek');
  });
});

describe('formatOccupancy never contradicts the crowd level (report §9.1 thresholds)', () => {
  it.each([
    [39.95, 'en', '39.95%'],
    [39.999, 'en', '39.99%'],
    [64.96, 'tr', '%64,96'],
    [64.999, 'tr', '%64,99'],
    [85.001, 'en', '85.01%'],
    [85.04, 'tr', '%85,04'],
    [85.06, 'en', '85.1%'],
    [76, 'tr', '%76'],
    [76, 'en', '76%'],
  ] as const)('%s (%s) → %s', (value, locale, expected) => {
    expect(formatOccupancy(value, locale)).toBe(expected);
  });

  it('keeps the shown number in the same level for values around every threshold', () => {
    for (const threshold of [40, 65, 85]) {
      for (let step = -200; step <= 200; step += 1) {
        const value = threshold + step / 1000;
        const shown = Number(formatOccupancy(value, 'en').replace('%', ''));
        expect(getCrowdLevel(shown), `${value} shown as ${shown}`).toBe(getCrowdLevel(value));
      }
    }
  });
});
