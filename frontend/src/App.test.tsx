import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import App from './App';

beforeEach(() => {
  vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false })));
  window.history.replaceState(null, '', '/?demo=errors');
});

afterEach(() => {
  window.history.replaceState(null, '', '/');
  vi.unstubAllGlobals();
});

async function completeForm(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('radio', { name: /^541/ }));
  await user.click(screen.getByRole('radio', { name: 'Eryaman' }));
}

it('replaces the previous response with an insufficient-data warning and clears it when the form changes', async () => {
  const user = userEvent.setup();
  render(<App />);
  await completeForm(user);
  const query = screen.getByRole('button', { name: 'Yoğunluğu sorgula' });
  await user.click(query);
  expect(screen.getByText(/Seçimin alındı/)).toBeVisible();

  await user.selectOptions(screen.getByLabelText('Örnek hata durumu'), 'insufficient-data');
  await user.click(query);
  expect(within(screen.getByRole('alert')).getByRole('heading', { name: 'Yetersiz veri' })).toBeVisible();
  expect(screen.queryByText(/Seçimin alındı/)).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Tekrar dene' })).not.toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: 'Öğle 12:30' }));
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

it('localizes the API error and retries without changing the form selection', async () => {
  const user = userEvent.setup();
  render(<App />);
  await completeForm(user);
  await user.selectOptions(screen.getByLabelText('Örnek hata durumu'), 'api-error');
  await user.click(screen.getByRole('button', { name: 'Yoğunluğu sorgula' }));
  expect(screen.getByRole('heading', { name: 'Tahmin alınamadı' })).toBeVisible();

  await user.click(screen.getByRole('button', { name: 'EN' }));
  expect(within(screen.getByRole('alert')).getByRole('heading', { name: 'Could not get a prediction' })).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Try again' }));
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(screen.getByRole('radio', { name: 'Eryaman' })).toBeChecked();
  expect(screen.getByText(/Selection received/)).toBeVisible();
});

it('hides the mock controls on the normal form URL', () => {
  window.history.replaceState(null, '', '/');
  render(<App />);
  expect(screen.queryByLabelText('Örnek hata durumu')).not.toBeInTheDocument();
});

it('uses the API catalog IDs and displays sample results for the selected time range', async () => {
  window.history.replaceState(null, '', '/');
  const fetchApi = vi.fn()
    .mockResolvedValueOnce({ ok: true, json: async () => [
      { id: 2, short_name: '114', long_name: 'Ulus', stops: [{ id: 4, name: 'Ulus' }] },
    ] })
    .mockResolvedValueOnce({ ok: true, json: async () => ({
      model_version: 'baseline-0.3',
      calmest_slots: [{ timestamp: '2026-12-09 11:00', predicted_occupancy: 50, crowd_level: 'Medium' }],
    }) });
  vi.stubGlobal('fetch', fetchApi);
  const user = userEvent.setup();
  render(<App />);

  await user.click(await screen.findByRole('radio', { name: '114 Ulus' }));
  await user.click(screen.getByRole('radio', { name: 'Ulus' }));
  await user.click(screen.getByRole('button', { name: 'Yoğunluğu sorgula' }));

  expect(fetchApi.mock.calls[0][0]).toBe('/api/routes');
  const [url, request] = fetchApi.mock.calls[1];
  expect(url).toBe('/api/predictions');
  expect(request.method).toBe('POST');
  expect(JSON.parse(request.body)).toEqual({
    route_id: 2, stop_id: 4, date: screen.getByLabelText('Gün').getAttribute('value'),
    start_time: '08:30', end_time: '12:00',
  });
  expect(await screen.findByText(/11:00 · 50% · Orta/)).toBeVisible();
  expect(screen.getByText('Örnek doluluk değerleri')).toBeVisible();
});
