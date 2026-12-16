import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';

// SCRUM-25 (PR #6): prediction warnings, tried through the ?demo=errors scenarios.
describe('prediction warnings (SCRUM-25)', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false })));
    window.history.replaceState(null, '', '/?demo=errors');
  });

  afterEach(() => {
    window.history.replaceState(null, '', '/');
    vi.unstubAllGlobals();
  });

  async function completeForm(user: ReturnType<typeof userEvent.setup>) {
    await user.selectOptions(screen.getByLabelText('Ulaşım hattı'), '6');
    await user.selectOptions(screen.getByLabelText('Biniş durağı'), 'Eryaman');
  }

  it('replaces the previous response with an insufficient-data warning and clears it when the form changes', async () => {
    const user = userEvent.setup();
    render(<App />);
    await completeForm(user);
    const query = screen.getByRole('button', { name: 'Yoğunluğu sorgula' });
    await user.click(query);
    expect(screen.getByTestId('results-panel')).toBeVisible();

    await user.selectOptions(screen.getByLabelText('Örnek hata durumu'), 'insufficient-data');
    await user.click(query);
    expect(within(screen.getByRole('alert')).getByRole('heading', { name: 'Yetersiz veri' })).toBeVisible();
    expect(screen.queryByTestId('results-panel')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Tekrar dene' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '12:30' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('localizes the API error and retries without changing the form selection', async () => {
    const user = userEvent.setup();
    render(<App />);
    await completeForm(user);
    await user.selectOptions(screen.getByLabelText('Örnek hata durumu'), 'api-error');
    await user.click(screen.getByRole('button', { name: 'Yoğunluğu sorgula' }));
    expect(screen.getByRole('heading', { name: 'Tahmin alınamadı' })).toBeVisible();
    expect(screen.queryByTestId('results-panel')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'EN' }));
    expect(within(screen.getByRole('alert')).getByRole('heading', { name: 'Could not get a prediction' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Boarding stop')).toHaveDisplayValue('Eryaman');
    const panel = screen.getByTestId('results-panel');
    expect(within(panel).getByRole('heading', { name: 'Hourly crowding forecast' })).toBeVisible();
    expect(within(panel).getAllByText(/Eryaman/).length).toBeGreaterThan(0);
  });

  it('hides the mock controls on the normal form URL', () => {
    window.history.replaceState(null, '', '/');
    render(<App />);
    expect(screen.queryByLabelText('Örnek hata durumu')).not.toBeInTheDocument();
  });
});

// SCRUM-23: results panel connected to the route form.
function mockColorScheme(dark: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: dark && query.includes('dark'),
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}

async function search(user: ReturnType<typeof userEvent.setup>) {
  await user.selectOptions(screen.getByLabelText('Ulaşım hattı'), '1');
  await user.selectOptions(screen.getByLabelText('Biniş durağı'), 'Kızılay');
  fireEvent.change(screen.getByLabelText('Tarih'), { target: { value: '2026-12-07' } });
  await user.click(screen.getByRole('button', { name: '08:30' }));
  await user.click(screen.getByRole('button', { name: /yoğunluğu sorgula/i }));
}

describe('route page with the congestion results panel', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/?demo=results');
    mockColorScheme(false);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('shows the empty card until a selection is submitted', () => {
    render(<App />);
    expect(screen.getByText('Yolculuğunu seç')).toBeInTheDocument();
    expect(screen.queryByTestId('results-panel')).not.toBeInTheDocument();
  });

  it('keeps the form validation: no panel without a stop', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.selectOptions(screen.getByLabelText('Ulaşım hattı'), '1');
    await user.click(screen.getByRole('button', { name: /yoğunluğu sorgula/i }));
    expect(screen.queryByTestId('results-panel')).not.toBeInTheDocument();
  });

  it('opens the results panel for the selected line, stop and time, labelled as demo data', async () => {
    const user = userEvent.setup();
    render(<App />);
    await search(user);

    const panel = screen.getByTestId('results-panel');
    expect(screen.getByRole('heading', { name: 'Yoğunluk ve seyahat önerileri', level: 2 })).toBeInTheDocument();
    expect(within(panel).getByRole('heading', { name: 'Saatlik doluluk tahmini' })).toBeInTheDocument();
    expect(screen.getByTestId('results-demo-badge')).toHaveTextContent('Demo verisi — gerçek tahmin değil');
    expect(within(panel).getAllByText('M1-M2-M3').length).toBeGreaterThan(0);
    expect(within(panel).getAllByText(/Kızılay – Batıkent – OSB/).length).toBeGreaterThan(0);
    expect(within(panel).getAllByText(/08:30/).length).toBeGreaterThan(0);
    expect(within(panel).getAllByTestId('least-item')).toHaveLength(3);
    expect(screen.queryByText('Yolculuğunu seç')).not.toBeInTheDocument();
  });

  it('switches the panel to English with the page language', async () => {
    const user = userEvent.setup();
    render(<App />);
    await search(user);
    await user.click(screen.getByRole('button', { name: 'EN' }));
    const panel = screen.getByTestId('results-panel');
    expect(screen.getByRole('heading', { name: 'Crowding and travel recommendations', level: 2 })).toBeInTheDocument();
    expect(within(panel).getByRole('heading', { name: 'Hourly crowding forecast' })).toBeInTheDocument();
    expect(screen.getByTestId('results-demo-badge')).toHaveTextContent('Demo data — not a live prediction');
  });

  it('returns to the empty card when the selection changes', async () => {
    const user = userEvent.setup();
    render(<App />);
    await search(user);
    await user.selectOptions(screen.getByLabelText('Ulaşım hattı'), '2');
    expect(screen.queryByTestId('results-panel')).not.toBeInTheDocument();
    expect(screen.getByText('Yolculuğunu seç')).toBeInTheDocument();
  });

  it('follows the page dark mode', async () => {
    mockColorScheme(true);
    const user = userEvent.setup();
    const { container } = render(<App />);
    const page = container.querySelector('.tp-route-page');
    expect(page).toHaveAttribute('data-theme', 'dark');
    await search(user);
    expect(page?.contains(screen.getByTestId('results-panel'))).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Açık tema' }));
    expect(page).toHaveAttribute('data-theme', 'light');
  });
  it('picks another forecast time: the form and the results both move to it', async () => {
    const user = userEvent.setup();
    render(<App />);
    await search(user);
    expect(screen.getByLabelText('Saat')).toHaveValue('08:30');
    const pick = screen.getAllByRole('button', { name: /^Bu saati seç: 7 Ara 11:30$/ })[0];
    await user.click(pick);
    expect(screen.getByLabelText('Saat')).toHaveValue('11:30');
    expect(screen.getByLabelText('Tarih')).toHaveValue('2026-12-07');
    expect(within(screen.getByTestId('horizon-0')).getByText('11:30')).toBeInTheDocument();
  });

  it('shows the Urban Signature header, banner and the quietest-option label', async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(screen.getByRole('img', { name: 'TransitPulse — Urban Intelligence' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Şehrin ritmine göre yol al.' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Hat ve zaman seçimi' })).toBeInTheDocument();
    await search(user);
    expect(screen.getAllByTestId('quietest-label')).toHaveLength(1);
    expect(screen.getByText('Örnek model güveni')).toBeInTheDocument();
  });
  it('sets the page language on <html> for screen readers and translation', async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(document.documentElement).toHaveAttribute('lang', 'tr');
    await user.click(screen.getByRole('button', { name: 'EN' }));
    expect(document.documentElement).toHaveAttribute('lang', 'en');
  });
  it('picks a forecast time after midnight: the form moves to the next day (React state, no DOM writes)', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.selectOptions(screen.getByLabelText('Ulaşım hattı'), '1');
    await user.selectOptions(screen.getByLabelText('Biniş durağı'), 'Kızılay');
    fireEvent.change(screen.getByLabelText('Tarih'), { target: { value: '2026-12-07' } });
    fireEvent.change(screen.getByLabelText('Saat'), { target: { value: '22:30' } });
    await user.click(screen.getByRole('button', { name: /yoğunluğu sorgula/i }));
    expect(within(screen.getByTestId('horizon-3')).getByText(/Ertesi gün/)).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: 'Bu saati seç: 8 Ara 01:30' })[0]);
    expect(screen.getByLabelText('Tarih')).toHaveValue('2026-12-08');
    expect(screen.getByLabelText('Saat')).toHaveValue('01:30');
    expect(screen.getByLabelText('Biniş durağı')).toHaveDisplayValue('Kızılay');
    expect(within(screen.getByTestId('horizon-0')).getByText('01:30')).toBeInTheDocument();
  });

  it('keeps the form fully usable after a pick: a date change clears the results and the new query uses the form values', async () => {
    const user = userEvent.setup();
    render(<App />);
    await search(user);
    await user.click(screen.getAllByRole('button', { name: 'Bu saati seç: 7 Ara 11:30' })[0]);
    fireEvent.change(screen.getByLabelText('Tarih'), { target: { value: '2026-12-09' } });
    expect(screen.queryByTestId('results-panel')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '18:00' }));
    expect(screen.getByRole('button', { name: '18:00' })).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByRole('button', { name: /yoğunluğu sorgula/i }));
    expect(screen.getByTestId('results-panel')).toHaveTextContent('Kızılay · 9 Ara · 18:00');
  });

  it('clears the stop when the line changes after a pick, and blocks the query until a stop is chosen', async () => {
    const user = userEvent.setup();
    render(<App />);
    await search(user);
    await user.click(screen.getAllByRole('button', { name: 'Bu saati seç: 7 Ara 11:30' })[0]);
    await user.selectOptions(screen.getByLabelText('Ulaşım hattı'), '2');
    expect(screen.getByLabelText('Biniş durağı')).toHaveValue('');
    expect(screen.getByLabelText('Saat')).toHaveValue('11:30');
    await user.click(screen.getByRole('button', { name: /yoğunluğu sorgula/i }));
    expect(screen.queryByTestId('results-panel')).not.toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Bir durak seç.');
  });

  it('marks the picked quick time when it matches a quick option', async () => {
    const user = userEvent.setup();
    render(<App />);
    await search(user);
    expect(screen.getByRole('button', { name: '08:30' })).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getAllByRole('button', { name: 'Bu saati seç: 7 Ara 11:30' })[0]);
    expect(screen.getByRole('button', { name: '08:30' })).toHaveAttribute('aria-pressed', 'false');
  });
});

it('submits V3 dropdown IDs to the API and reuses the range when a result time is picked', async () => {
  window.history.replaceState(null, '', '/');
  mockColorScheme(false);
  const result = { model_version: 'baseline-0.3', occupancy_source: 'baseline', calmest_slots: [
    { timestamp: '2026-12-07 10:00', predicted_occupancy: 24, crowd_level: 'Low' },
  ] };
  const fetchApi = vi.fn()
    .mockResolvedValueOnce({ ok: true, json: async () => [
      { id: 2, short_name: '114', long_name: 'Ulus', stops: [{ id: 4, name: 'Ulus' }] },
    ] })
    .mockResolvedValueOnce({ ok: true, json: async () => result })
    .mockResolvedValue({ ok: true, json: async () => ({ ...result, occupancy_source: 'ml' }) });
  vi.stubGlobal('fetch', fetchApi);
  try {
    const user = userEvent.setup();
    render(<App />);
    await user.selectOptions(await screen.findByLabelText('Ulaşım hattı'), '2');
    await user.selectOptions(screen.getByLabelText('Biniş durağı'), '4');
    fireEvent.change(screen.getByLabelText('Tarih'), { target: { value: '2026-12-07' } });
    await user.click(screen.getByRole('button', { name: /yoğunluğu sorgula/i }));
    const slot = await screen.findByRole('button', { name: /10:00/ });
    expect(JSON.parse(fetchApi.mock.calls[1][1].body)).toEqual({
      route_id: 2, stop_id: 4, date: '2026-12-07', start_time: '08:30', end_time: '12:00',
    });
    expect(screen.getByTestId('results-demo-badge')).toBeVisible();
    expect(screen.getByText('Doluluk kartı ve saatlik tahmin için henüz yeterli veri yok.')).toBeVisible();
    await user.click(slot);
    expect(screen.getByLabelText('Başlangıç saati')).toHaveValue('10:00');
    expect(await screen.findByRole('button', { name: /10:00/ })).toBeVisible();
    expect(screen.queryByTestId('results-demo-badge')).not.toBeInTheDocument();
    expect(JSON.parse(fetchApi.mock.calls[2][1].body)).toMatchObject({ start_time: '10:00', end_time: '12:00' });

    await user.click(screen.getByRole('button', { name: '12:30' }));
    expect(screen.getByLabelText('Bitiş saati')).toHaveValue('15:30');
    await user.click(screen.getByRole('button', { name: '18:00' }));
    expect(screen.getByLabelText('Bitiş saati')).toHaveValue('21:00');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  } finally {
    vi.unstubAllGlobals();
  }
});
