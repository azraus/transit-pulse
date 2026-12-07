import { describe, expect, it } from 'vitest';
import { CONGESTION_MESSAGES, formatOccupancy } from './congestion';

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
