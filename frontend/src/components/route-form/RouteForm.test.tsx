import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { RouteForm } from './RouteForm';

it('filters stops and clears the selection on a route change', async () => {
  const user = userEvent.setup();
  render(<RouteForm onSearch={vi.fn()} />);
  expect(screen.queryByRole('radiogroup', { name: 'Hangi duraktan bineceksin?' })).not.toBeInTheDocument();

  await user.click(screen.getByRole('radio', { name: /^541/ }));
  await user.click(screen.getByRole('radio', { name: 'Eryaman' }));
  expect(screen.getByRole('radio', { name: 'Eryaman' })).toBeChecked();

  await user.click(screen.getByRole('radio', { name: /^M4/ }));
  const stops = within(screen.getByRole('radiogroup', { name: 'Hangi duraktan bineceksin?' }));
  expect(stops.queryByRole('radio', { name: 'Eryaman' })).not.toBeInTheDocument();
  expect(stops.getByRole('radio', { name: 'AKM' })).not.toBeChecked();
});

it('submits the route, stop, date and time together', async () => {
  const user = userEvent.setup();
  const onSearch = vi.fn();
  render(<RouteForm onSearch={onSearch} />);

  await user.click(screen.getByRole('radio', { name: /^541/ }));
  await user.click(screen.getByRole('radio', { name: 'Eryaman' }));
  fireEvent.change(screen.getByLabelText('Gün'), { target: { value: '2026-12-07' } });
  await user.click(screen.getByRole('button', { name: 'Öğle 12:30' }));
  await user.click(screen.getByRole('button', { name: /yoğunluğu sorgula/i }));

  expect(onSearch).toHaveBeenCalledWith({
    routeId: '6', stopId: '20', date: '2026-12-07', time: '12:30',
  });
});
