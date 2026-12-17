import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MOCK_RESULTS_ALL_BUSY, MOCK_RESULTS_EVENING, MOCK_RESULTS_MORNING, MOCK_RESULTS_WITH_OCCUPANCY } from '../../mocks/resultsMock';
import type { CongestionResults } from '../../types/congestion';
import { UrbanResults } from './UrbanResults';

describe('UrbanResults (Urban Signature V3)', () => {
  it('shows the departure value, level, scale and confidence in the status card', () => {
    render(<UrbanResults results={MOCK_RESULTS_MORNING} language="en" />);
    expect(screen.getByTestId('occupancy-value')).toHaveTextContent('89%');
    expect(screen.getByTestId('crowd-level')).toHaveTextContent('Very High');
    expect(screen.getByRole('meter', { name: 'Estimated occupancy' })).toHaveAttribute('aria-valuenow', '89');
    expect(screen.getByTestId('confidence-value')).toHaveTextContent('86%');
    expect(screen.getByText('Model confidence')).toBeInTheDocument();
    expect(screen.getByText('Kızılay · 7 Dec · 08:30')).toBeInTheDocument();
  });

  it('writes the percent sign first in Turkish (%89) and labels sample confidence', () => {
    render(<UrbanResults results={MOCK_RESULTS_MORNING} language="tr" dataSource="mock" />);
    expect(screen.getByTestId('occupancy-value')).toHaveAccessibleName('%89');
    expect(screen.getByText('Örnek model güveni')).toBeInTheDocument();
    expect(screen.getByTestId('confidence-value')).toHaveTextContent('%86');
  });

  it('lists the departure and the +1/+3/+6 hour forecasts as horizontal rows', () => {
    render(<UrbanResults results={MOCK_RESULTS_MORNING} language="en" />);
    const table = screen.getByRole('table', { name: 'Hourly crowding forecast' });
    expect(within(table).getAllByRole('row')).toHaveLength(5);
    expect(within(screen.getByTestId('horizon-0')).getByText(/Selected/)).toBeInTheDocument();
    expect(within(screen.getByTestId('horizon-1')).getByText('09:30')).toBeInTheDocument();
    expect(within(screen.getByTestId('horizon-1')).getByText(/\+1 hour/)).toBeInTheDocument();
    expect(within(screen.getByTestId('horizon-1')).getByText('71%')).toBeInTheDocument();
    expect(screen.getByTestId('horizon-3')).toHaveAttribute('data-level', 'Medium');
    expect(within(screen.getByTestId('horizon-6')).getByText('34%')).toBeInTheDocument();
  });

  it('marks only the lowest row with the "Lowest occupancy" label', () => {
    render(<UrbanResults results={MOCK_RESULTS_MORNING} language="en" />);
    const labels = screen.getAllByTestId('quietest-label');
    expect(labels).toHaveLength(1);
    expect(screen.getByTestId('horizon-6')).toContainElement(labels[0]);
    expect(screen.getByTestId('horizon-6')).toHaveClass('quietest');
  });

  it('shows "En düşük doluluk" in Turkish', () => {
    render(<UrbanResults results={MOCK_RESULTS_MORNING} language="tr" />);
    expect(within(screen.getByTestId('horizon-6')).getByText('En düşük doluluk')).toBeInTheDocument();
    expect(within(screen.getByTestId('horizon-1')).getByText(/\+1 saat/)).toBeInTheDocument();
  });

  it('keeps a missing horizon empty instead of inventing a value', () => {
    const results: CongestionResults = {
      ...MOCK_RESULTS_MORNING,
      forecast: {
        ...MOCK_RESULTS_MORNING.forecast,
        points: MOCK_RESULTS_MORNING.forecast.points.filter((point) => point.horizonHours !== 3),
      },
    };
    render(<UrbanResults results={results} language="en" />);
    expect(within(screen.getByTestId('horizon-3')).getByText('No forecast')).toBeInTheDocument();
    expect(within(screen.getByTestId('horizon-3')).queryByText(/%/)).not.toBeInTheDocument();
  });

  it('marks forecasts after midnight as next day', () => {
    render(<UrbanResults results={MOCK_RESULTS_EVENING} language="en" />);
    expect(within(screen.getByTestId('horizon-3')).getByText('00:30')).toBeInTheDocument();
    expect(within(screen.getByTestId('horizon-3')).getByText(/Next day/)).toBeInTheDocument();
    expect(within(screen.getByTestId('horizon-1')).queryByText(/Next day/)).not.toBeInTheDocument();
  });

  it('suggests only quieter forecast points, calmest first, when the model sends times without values', () => {
    render(<UrbanResults results={MOCK_RESULTS_MORNING} language="en" />);
    const items = screen.getAllByTestId('least-item');
    expect(items.map((item) => item.querySelector('time')?.textContent)).toEqual(['14:30', '11:30', '09:30']);
    expect(within(items[0]).getByTestId('least-occupancy')).toHaveTextContent('34%');
  });

  it('uses backend suggestions when they include occupancy values (SCRUM-21 calmest slots)', () => {
    render(<UrbanResults results={MOCK_RESULTS_WITH_OCCUPANCY} language="en" />);
    const items = screen.getAllByTestId('least-item');
    expect(items.map((item) => item.querySelector('time')?.textContent)).toEqual(['20:00', '22:00', '21:00']);
    expect(within(items[2]).getByTestId('least-occupancy')).toHaveTextContent('42%');
  });

  it('says so when no later point is quieter than the departure', () => {
    const results: CongestionResults = {
      ...MOCK_RESULTS_ALL_BUSY,
      forecast: {
        departureTime: '2026-12-07 03:30',
        points: [
          { timestamp: '2026-12-07 03:30', horizonHours: 0, predictedOccupancy: 10 },
          { timestamp: '2026-12-07 04:30', horizonHours: 1, predictedOccupancy: 20 },
        ],
      },
    };
    render(<UrbanResults results={results} language="tr" />);
    expect(screen.queryAllByTestId('least-item')).toHaveLength(0);
    expect(screen.getByText('Seçtiğin saatten daha sakin bir saat bulunamadı.')).toBeInTheDocument();
  });

  it('lets the user pick another forecast time from the table and the quieter list', () => {
    const onPickTime = vi.fn();
    render(<UrbanResults results={MOCK_RESULTS_MORNING} language="en" onPickTime={onPickTime} />);
    expect(within(screen.getByTestId('horizon-0')).queryByRole('button')).not.toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'Choose this time: 7 Dec 11:30' })[0]);
    expect(onPickTime).toHaveBeenLastCalledWith(new Date(2026, 11, 7, 11, 30));
    fireEvent.click(screen.getAllByTestId('least-item')[0]);
    expect(onPickTime).toHaveBeenLastCalledWith(new Date(2026, 11, 7, 14, 30));
  });

  it('uses the report §9.1 colours for the levels', () => {
    render(<UrbanResults results={MOCK_RESULTS_MORNING} language="en" />);
    const bar = (id: string) => screen.getByTestId(id).querySelector<HTMLElement>('.tpu-forecast-track span');
    expect(bar('horizon-0')).toHaveStyle({ background: '#DC2626' });
    expect(bar('horizon-1')).toHaveStyle({ background: '#F97316' });
    expect(bar('horizon-3')).toHaveStyle({ background: '#EAB308' });
    expect(bar('horizon-6')).toHaveStyle({ background: '#16A34A' });
  });
});

describe('UrbanResults — quietest label and missing data', () => {
  const at = (h: number, value: unknown) => ({
    timestamp: `2026-12-07 ${String(8 + h).padStart(2, '0')}:30`,
    horizonHours: h,
    predictedOccupancy: value as number,
  });
  const withPoints = (points: ReturnType<typeof at>[]): CongestionResults => ({
    ...MOCK_RESULTS_MORNING,
    suggestions: null,
    forecast: { departureTime: '2026-12-07 08:30', points },
  });

  it('puts the label on the departure row when the departure itself is the quietest', () => {
    render(<UrbanResults results={withPoints([at(0, 20), at(1, 30), at(3, 45), at(6, 50)])} language="tr" />);
    expect(within(screen.getByTestId('horizon-0')).getByText('En düşük doluluk')).toBeInTheDocument();
    expect(screen.getAllByTestId('quietest-label')).toHaveLength(1);
  });

  it('labels every row that shares the lowest value (no arbitrary winner)', () => {
    render(<UrbanResults results={withPoints([at(0, 60), at(1, 33), at(3, 33), at(6, 50)])} language="en" />);
    expect(screen.getAllByTestId('quietest-label')).toHaveLength(2);
    expect(screen.getByTestId('horizon-1')).toHaveClass('quietest');
    expect(screen.getByTestId('horizon-3')).toHaveClass('quietest');
  });

  it('never marks a missing hour, and compares only the values that exist', () => {
    render(<UrbanResults results={withPoints([at(0, 70), at(1, 55), at(6, 61)])} language="en" />);
    expect(screen.getByTestId('horizon-3')).not.toHaveClass('quietest');
    expect(within(screen.getByTestId('horizon-1')).getByTestId('quietest-label')).toBeInTheDocument();
  });

  it('does not show a quietest label when there is nothing to compare with', () => {
    render(<UrbanResults results={withPoints([at(0, 30)])} language="tr" />);
    expect(screen.queryByTestId('quietest-label')).not.toBeInTheDocument();
    expect(within(screen.getByTestId('horizon-1')).getByText('Tahmin yok')).toBeInTheDocument();
  });

  it('says "lowest occupancy" instead of "quietest" when every value is busy', () => {
    render(<UrbanResults results={MOCK_RESULTS_ALL_BUSY} language="tr" />);
    expect(screen.getByTestId('quietest-label')).toHaveTextContent('En düşük doluluk');
    expect(screen.queryByText('En sakin seçenek')).not.toBeInTheDocument();
  });

  it('skips invalid values, says so, and keeps the label on a real value', () => {
    render(<UrbanResults results={withPoints([at(0, 70), at(1, Number.NaN), at(3, 'veri yok'), at(6, 45)])} language="en" />);
    expect(within(screen.getByTestId('horizon-1')).getByText('No forecast')).toBeInTheDocument();
    expect(within(screen.getByTestId('horizon-3')).getByText('No forecast')).toBeInTheDocument();
    expect(within(screen.getByTestId('horizon-6')).getByTestId('quietest-label')).toBeInTheDocument();
    expect(screen.getByText('2 forecast values were skipped because the data was invalid.')).toBeInTheDocument();
  });

  it('shows "not enough data" instead of an empty panel when the departure value is missing', () => {
    render(<UrbanResults results={withPoints([at(1, 30), at(3, 40)])} language="tr" />);
    expect(screen.getByTestId('results-insufficient')).toHaveTextContent('Yetersiz veri');
    expect(screen.queryByTestId('results-panel')).not.toBeInTheDocument();
  });

  it('shows decimals only where rounding would contradict the level', () => {
    render(<UrbanResults results={withPoints([at(0, 64.96), at(1, 85.04), at(3, 76.3), at(6, 39.99)])} language="tr" />);
    expect(screen.getByTestId('occupancy-value')).toHaveAccessibleName('%64,96');
    expect(within(screen.getByTestId('horizon-1')).getByText('%85,04')).toBeInTheDocument();
    expect(within(screen.getByTestId('horizon-3')).getByText('%76')).toBeInTheDocument();
    expect(within(screen.getByTestId('horizon-6')).getByText('%39,99')).toBeInTheDocument();
  });
});

describe('UrbanResults — accessible names', () => {
  it('reads the time, date, value and level of a quieter departure, not only the action', () => {
    render(<UrbanResults results={MOCK_RESULTS_MORNING} language="en" onPickTime={() => {}} />);
    const first = screen.getAllByTestId('least-item')[0];
    expect(first).toHaveAccessibleName(/^Choose this time: 14:30.*7 Dec.*34%.*Low/);
  });

  it('only suggests quieter times inside the chosen time window (FR-03)', () => {
    render(<UrbanResults results={MOCK_RESULTS_WITH_OCCUPANCY} language="tr" timeWindow={{ date: '2026-12-07', start: '20:30', end: '22:00' }} />);
    const items = screen.getAllByTestId('least-item');
    expect(items).toHaveLength(1);
    expect(items[0]).toHaveTextContent('21:00');
  });
});


// The hourly rows compare forecasts (FR-02); only the quieter-times card suggests travel times (FR-03).
describe('UrbanResults — time range, lowest mark and quieter times', () => {
  const live = (points: Array<[string, number, number]>, suggestions: Array<[string, number]>): CongestionResults => ({
    ...MOCK_RESULTS_MORNING,
    forecast: {
      departureTime: points[0][0],
      points: points.map(([timestamp, horizonHours, predictedOccupancy]) => ({ timestamp, horizonHours, predictedOccupancy })),
    },
    suggestions: { times: suggestions.map(([time, predictedOccupancy]) => ({ time, predictedOccupancy })), ranked: true },
  });
  // 17:30 with real-model values: 23:00 is the lowest row but outside 17:30–20:00.
  const evening = live(
    [['2026-12-17 17:30', 0, 97.3], ['2026-12-17 18:00', 1, 98.6], ['2026-12-17 20:00', 3, 77.9], ['2026-12-17 23:00', 6, 52.2]],
    [['2026-12-17 19:00', 93.3], ['2026-12-17 18:00', 98.6]],
  );
  const window = { date: '2026-12-17', start: '17:30', end: '20:00' };

  it('keeps every row visible but offers only rows inside the range', () => {
    const onPickTime = vi.fn();
    render(<UrbanResults results={evening} language="tr" onPickTime={onPickTime} timeWindow={window} />);
    expect(within(screen.getByTestId('horizon-1')).getByRole('button')).toBeInTheDocument();
    for (const id of ['horizon-3', 'horizon-6']) {
      expect(within(screen.getByTestId(id)).queryByRole('button')).not.toBeInTheDocument();
      expect(within(screen.getByTestId(id)).getByTestId('outside-range')).toHaveTextContent('Aralık dışında');
    }
    expect(within(screen.getByTestId('horizon-6')).getByText('%52')).toBeInTheDocument();
    expect(within(screen.getByTestId('horizon-1')).queryByTestId('outside-range')).not.toBeInTheDocument();
    expect(screen.getByTestId('horizon-6')).toHaveClass('outside');
    expect(screen.getByTestId('horizon-1')).not.toHaveClass('outside');
  });

  it('treats the range end as excluded, like the backend', () => {
    render(<UrbanResults results={evening} language="en" onPickTime={vi.fn()} timeWindow={{ ...window, end: '18:00' }} />);
    expect(within(screen.getByTestId('horizon-1')).queryByRole('button')).not.toBeInTheDocument();
    expect(within(screen.getByTestId('horizon-1')).getByTestId('outside-range')).toHaveTextContent('Outside your range');
  });

  it('keeps the arrows and adds no note when there is no time range (demo)', () => {
    render(<UrbanResults results={evening} language="tr" onPickTime={vi.fn()} />);
    expect(screen.queryByTestId('outside-range')).not.toBeInTheDocument();
    for (const id of ['horizon-1', 'horizon-3', 'horizon-6']) {
      expect(within(screen.getByTestId(id)).getByRole('button')).toBeInTheDocument();
    }
  });

  it('uses the neutral "lowest occupancy" mark even on a row outside the range', () => {
    render(<UrbanResults results={evening} language="tr" onPickTime={vi.fn()} timeWindow={window} />);
    expect(within(screen.getByTestId('horizon-6')).getByTestId('quietest-label')).toHaveTextContent('En düşük doluluk');
    expect(screen.queryByText(/En sakin seçenek/)).not.toBeInTheDocument();
  });

  it('offers only quieter times than the selected one, never a busier one', () => {
    render(<UrbanResults results={evening} language="tr" onPickTime={vi.fn()} timeWindow={window} />);
    const items = screen.getAllByTestId('least-item');
    expect(items).toHaveLength(1);
    expect(items[0]).toHaveTextContent('19:00');
    expect(items.some((item) => item.textContent?.includes('18:00'))).toBe(false);
  });

  it('does not offer the selected time itself and explains an empty list for the range', () => {
    const six = live(
      [['2026-12-17 18:00', 0, 98.6], ['2026-12-17 19:00', 1, 99.1]],
      [['2026-12-17 18:00', 98.6], ['2026-12-17 19:00', 99.1]],
    );
    render(<UrbanResults results={six} language="tr" onPickTime={vi.fn()} timeWindow={{ date: '2026-12-17', start: '18:00', end: '20:00' }} />);
    expect(screen.queryAllByTestId('least-item')).toHaveLength(0);
    expect(screen.getByText('Seçtiğin aralıkta daha sakin bir saat bulunamadı.')).toBeInTheDocument();
  });

  it('writes the empty-list texts in English too', () => {
    const flat = live([['2026-12-17 18:00', 0, 40], ['2026-12-17 19:00', 1, 60]], []);
    const { unmount } = render(<UrbanResults results={flat} language="en" timeWindow={{ date: '2026-12-17', start: '18:00', end: '20:00' }} />);
    expect(screen.getByText('No quieter time was found in your selected range.')).toBeInTheDocument();
    unmount();
    render(<UrbanResults results={flat} language="en" />);
    expect(screen.getByText('No quieter time was found after your selected time.')).toBeInTheDocument();
  });
});
