import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';

// Live flow with PR #15's hourly_forecast: the API is mocked with the response shape it really sends.
const catalog = [{ id: 1, short_name: 'M1-M2-M3', long_name: 'Kızılay – Batıkent – OSB', stops: [{ id: 3, name: 'Kizilay' }] }];

function prediction(source: 'ml' | 'baseline', hourly?: unknown) {
  return {
    route_id: 1, stop_id: 3, eta_minutes: 5, confidence: 0.6, model_version: 'baseline-0.3',
    predicted_arrival: '2026-12-17T08:35:00',
    occupancy_source: source,
    departure: { timestamp: '2026-12-17T08:30:00', predicted_occupancy: 99, crowd_level: 'Very High', color: 'red' },
    calmest_slots: [{ timestamp: '2026-12-17T11:00:00', predicted_occupancy: 70.5, crowd_level: 'High', color: 'orange' }],
    ...(hourly === undefined ? {} : { hourly_forecast: hourly }),
  };
}

const hourly = [
  { timestamp: '2026-12-17T08:00:00', predicted_occupancy: 98.6, crowd_level: 'Very High', color: 'red', offset_hours: 0 },
  { timestamp: '2026-12-17T09:00:00', predicted_occupancy: 90.4, crowd_level: 'Very High', color: 'red', offset_hours: 1 },
  { timestamp: '2026-12-17T11:00:00', predicted_occupancy: 70.5, crowd_level: 'High', color: 'orange', offset_hours: 3 },
  { timestamp: '2026-12-17T14:00:00', predicted_occupancy: 70.4, crowd_level: 'High', color: 'orange', offset_hours: 6 },
];

async function query(response: unknown) {
  vi.stubGlobal('fetch', vi.fn()
    .mockResolvedValueOnce({ ok: true, json: async () => catalog })
    .mockResolvedValue({ ok: true, json: async () => response }));
  const user = userEvent.setup();
  render(<App />);
  await user.selectOptions(await screen.findByLabelText('Ulaşım hattı'), '1');
  await user.selectOptions(screen.getByLabelText('Biniş durağı'), '3');
  fireEvent.change(screen.getByLabelText('Tarih'), { target: { value: '2026-12-17' } });
  await user.click(screen.getByRole('button', { name: /yoğunluğu sorgula/i }));
  return screen.findByTestId('horizon-0');
}

describe('hourly_forecast in the live results panel (SCRUM-23 × PR #15)', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })));
  });
  afterEach(() => vi.unstubAllGlobals());

  it('shows the selected time and the API full hours for +1/+3/+6 with ML data', async () => {
    const selected = await query(prediction('ml', hourly));
    expect(selected).toHaveTextContent('08:30');
    expect(selected).toHaveTextContent('%99');
    expect(screen.getByTestId('horizon-1')).toHaveTextContent('09:00');
    expect(screen.getByTestId('horizon-1')).toHaveTextContent('+1 saat');
    expect(screen.getByTestId('horizon-3')).toHaveTextContent('11:00');
    expect(screen.getByTestId('horizon-6')).toHaveTextContent('14:00');
    expect(screen.getByTestId('horizon-6')).toHaveAttribute('data-level', 'High');
    expect(screen.queryByText('Tahmin yok')).not.toBeInTheDocument();
    expect(screen.queryByText(/tahmin değeri gösterilmedi/)).not.toBeInTheDocument();
    expect(screen.queryByTestId('results-demo-badge')).not.toBeInTheDocument();
  });

  it('shows "Tahmin yok" only for the hours the API did not send', async () => {
    await query(prediction('ml', hourly.slice(0, 3)));
    expect(screen.getByTestId('horizon-3')).toHaveTextContent('11:00');
    expect(within(screen.getByTestId('horizon-6')).getByText('Tahmin yok')).toBeVisible();
  });

  it('keeps the demo badge when the values come from the baseline, not the ML model', async () => {
    await query(prediction('baseline', hourly));
    expect(screen.getByTestId('horizon-1')).toHaveTextContent('09:00');
    expect(screen.getByTestId('results-demo-badge')).toBeVisible();
  });

  it('still works with an API that has no hourly_forecast field yet', async () => {
    const selected = await query(prediction('ml'));
    expect(selected).toHaveTextContent('08:30');
    for (const hours of [1, 3, 6]) {
      expect(within(screen.getByTestId(`horizon-${hours}`)).getByText('Tahmin yok')).toBeVisible();
    }
  });

  it('never shows the ETA confidence as a forecast confidence', async () => {
    await query(prediction('ml', hourly));
    expect(screen.queryByText(/%60|60%|0\.6/)).not.toBeInTheDocument();
  });

  it('shows hours after the range end but does not offer them as travel times', async () => {
    await query(prediction('ml', hourly));
    expect(within(screen.getByTestId('horizon-1')).getByRole('button', { name: /09:00/ })).toBeVisible();
    expect(within(screen.getByTestId('horizon-3')).getByRole('button', { name: /11:00/ })).toBeVisible();
    expect(within(screen.getByTestId('horizon-6')).queryByRole('button')).not.toBeInTheDocument();
    expect(within(screen.getByTestId('horizon-6')).getByText(/Aralık dışında/)).toBeVisible();
    expect(screen.getByTestId('horizon-6')).toHaveTextContent('%70');
  });
});

