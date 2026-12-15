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
