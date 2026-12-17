import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { RouteForm } from './RouteForm';
import { pickTimeSelection } from './routeSelection';
import type { RouteSelection } from '../../types/route';

it('filters stops and clears the selection on a route change', async () => {
  const user = userEvent.setup();
  render(<RouteForm onSearch={vi.fn()} />);
  expect(screen.getByLabelText('Biniş durağı')).toBeDisabled();

  await user.selectOptions(screen.getByLabelText('Ulaşım hattı'), '6');
  await user.selectOptions(screen.getByLabelText('Biniş durağı'), 'Eryaman');
  expect(screen.getByLabelText('Biniş durağı')).toHaveDisplayValue('Eryaman');

  await user.selectOptions(screen.getByLabelText('Ulaşım hattı'), '2');
  const stops = within(screen.getByLabelText('Biniş durağı'));
  expect(stops.queryByRole('option', { name: 'Eryaman' })).not.toBeInTheDocument();
  expect(stops.getByRole('option', { name: 'AKM' })).toBeInTheDocument();
  expect(screen.getByLabelText('Biniş durağı')).toHaveValue('');
});

it('submits the route, stop, date and time together', async () => {
  const user = userEvent.setup();
  const onSearch = vi.fn();
  render(<RouteForm onSearch={onSearch} />);

  await user.selectOptions(screen.getByLabelText('Ulaşım hattı'), '6');
  await user.selectOptions(screen.getByLabelText('Biniş durağı'), 'Eryaman');
  fireEvent.change(screen.getByLabelText('Tarih'), { target: { value: '2026-12-07' } });
  await user.click(screen.getByRole('button', { name: '12:30' }));
  await user.click(screen.getByRole('button', { name: /yoğunluğu sorgula/i }));

  expect(onSearch).toHaveBeenCalledWith({
    routeId: '6', stopId: '20', date: '2026-12-07', time: '12:30',
  });
});

describe('line and stop dropdowns (V3, agreed with the form owner)', () => {
  it('lists every line from routes.csv with its code and name', () => {
    render(<RouteForm onSearch={vi.fn()} />);
    const lines = within(screen.getByLabelText('Ulaşım hattı')).getAllByRole('option').filter(option => option.getAttribute('value'));
    expect(lines).toHaveLength(6);
    expect(lines[0]).toHaveTextContent('M1-M2-M3 · Kızılay – Batıkent – OSB');
    expect(lines[5]).toHaveTextContent('541 · Eryaman – Söğütözü – Kızılay');
  });

  it('keeps the stop list locked until a line is chosen', () => {
    render(<RouteForm onSearch={vi.fn()} />);
    const stop = screen.getByLabelText('Biniş durağı');
    expect(stop).toBeDisabled();
    expect(within(stop).getAllByRole('option')).toHaveLength(1);
    expect(stop).toHaveDisplayValue('Önce bir hat seç');
  });

  it('shows only the stops of the chosen line, in route order', async () => {
    const user = userEvent.setup();
    render(<RouteForm onSearch={vi.fn()} />);
    await user.selectOptions(screen.getByLabelText('Ulaşım hattı'), '6');
    const names = within(screen.getByLabelText('Biniş durağı')).getAllByRole('option').filter(option => option.getAttribute('value')).map(option => option.textContent);
    expect(names).toEqual(['Eryaman', 'Etimesgut', 'Söğütözü', 'Milli Kütüphane', 'Kızılay']);
  });

  it('clears the stop when the line changes, even if the stop is also on the new line', async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();
    render(<RouteForm onSearch={onSearch} />);
    await user.selectOptions(screen.getByLabelText('Ulaşım hattı'), '1');
    await user.selectOptions(screen.getByLabelText('Biniş durağı'), 'Kızılay');
    await user.selectOptions(screen.getByLabelText('Ulaşım hattı'), '2');
    expect(screen.getByLabelText('Biniş durağı')).toHaveValue('');
    await user.click(screen.getByRole('button', { name: /yoğunluğu sorgula/i }));
    expect(onSearch).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('Bir durak seç.');
    expect(screen.getByLabelText('Biniş durağı')).toHaveAttribute('aria-invalid', 'true');
  });

  it('does not search without a line and explains why', async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();
    render(<RouteForm onSearch={onSearch} />);
    await user.click(screen.getByRole('button', { name: /yoğunluğu sorgula/i }));
    expect(onSearch).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('Listeden bir hat seç.');
    expect(screen.getByLabelText('Ulaşım hattı')).toHaveAttribute('aria-invalid', 'true');
  });

  it('never submits a stop that is not on the chosen line', async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();
    render(<RouteForm onSearch={onSearch} />);
    await user.selectOptions(screen.getByLabelText('Ulaşım hattı'), '2');
    // A stop id from another line (Eryaman, 541) cannot be selected: it is not in the list.
    expect(within(screen.getByLabelText('Biniş durağı')).queryByRole('option', { name: 'Eryaman' })).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Biniş durağı'), { target: { value: '20' } });
    await user.click(screen.getByRole('button', { name: /yoğunluğu sorgula/i }));
    expect(onSearch).not.toHaveBeenCalled();
  });

  it('switches the labels to English', () => {
    render(<RouteForm language="en" onSearch={vi.fn()} />);
    expect(screen.getByLabelText('Transit line')).toBeInTheDocument();
    expect(screen.getByLabelText('Boarding stop')).toHaveDisplayValue('Pick a line first');
  });
});

describe('RouteForm controlled mode (proposal 01)', () => {
  it('shows the value it gets from the parent and reports changes', async () => {
    const onValueChange = vi.fn();
    const value = { routeId: '1', stopId: '1', date: '2026-12-07', time: '11:30' };
    render(<RouteForm value={value} onValueChange={onValueChange} onSearch={() => {}} />);
    expect(screen.getByLabelText('Saat')).toHaveValue('11:30');
    expect(screen.getByLabelText('Biniş durağı')).toHaveDisplayValue('Kızılay');
    await userEvent.selectOptions(screen.getByLabelText('Ulaşım hattı'), '2');
    expect(onValueChange).toHaveBeenLastCalledWith({ ...value, routeId: '2', stopId: '' });
  });
});

it('marks the chosen quick time as pressed (proposal 03)', async () => {
  const user = userEvent.setup();
  render(<RouteForm onSearch={vi.fn()} />);
  expect(screen.getByRole('button', { name: '08:30' })).toHaveAttribute('aria-pressed', 'true');
  await user.click(screen.getByRole('button', { name: '18:00' }));
  expect(screen.getByRole('button', { name: '18:00' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByLabelText('Saat')).toHaveValue('18:00');
});

it('keeps fields it does not show (e.g. endTime from SCRUM-24) when the parent controls the value', async () => {
  const onValueChange = vi.fn();
  const value = { routeId: '6', stopId: '20', date: '2026-12-07', time: '09:00', endTime: '12:00' };
  render(<RouteForm value={value} onValueChange={onValueChange} onSearch={vi.fn()} />);
  fireEvent.change(screen.getByLabelText('Tarih'), { target: { value: '2026-12-08' } });
  expect(onValueChange).toHaveBeenLastCalledWith({ ...value, date: '2026-12-08' });
});

it('submits the parent value in controlled mode', async () => {
  const onSearch = vi.fn();
  const value = { routeId: '6', stopId: '20', date: '2026-12-07', time: '12:30' };
  render(<RouteForm value={value} onValueChange={vi.fn()} onSearch={onSearch} />);
  await userEvent.click(screen.getByRole('button', { name: /yoğunluğu sorgula/i }));
  expect(onSearch).toHaveBeenCalledWith(value);
});

describe('time range (SCRUM-24 endTime)', () => {
  it('warns and does not search when the range is invalid', async () => {
    const onSearch = vi.fn();
    const value = { routeId: '6', stopId: '20', date: '2026-12-07', time: '13:00', endTime: '12:00' };
    render(<RouteForm value={value} onValueChange={vi.fn()} onSearch={onSearch} />);
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('06:00–23:00 arasında bir başlangıç ve daha geç bir bitiş saati seç.');
    expect(screen.getByLabelText('Saat')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Saat')).toHaveAccessibleDescription(alert.textContent!);
    await userEvent.click(screen.getByRole('button', { name: /yoğunluğu sorgula/i }));
    expect(onSearch).not.toHaveBeenCalled();
  });

  it('searches a valid range and passes endTime on unchanged', async () => {
    const onSearch = vi.fn();
    const value = { routeId: '6', stopId: '20', date: '2026-12-07', time: '08:30', endTime: '12:00' };
    render(<RouteForm value={value} onValueChange={vi.fn()} onSearch={onSearch} />);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /yoğunluğu sorgula/i }));
    expect(onSearch).toHaveBeenCalledWith(value);
  });

  it('shows the English message', () => {
    const value = { routeId: '6', stopId: '20', date: '2026-12-07', time: '05:00', endTime: '12:00' };
    render(<RouteForm language="en" value={value} onValueChange={vi.fn()} onSearch={vi.fn()} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Choose a start time between 06:00 and 23:00 and a later end time.');
  });

  it('keeps today\'s behaviour without endTime: any time is accepted', async () => {
    const onSearch = vi.fn();
    const value = { routeId: '6', stopId: '20', date: '2026-12-07', time: '01:30' };
    render(<RouteForm value={value} onValueChange={vi.fn()} onSearch={onSearch} />);
    await userEvent.click(screen.getByRole('button', { name: /yoğunluğu sorgula/i }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(onSearch).toHaveBeenCalledWith(value);
  });
});

/** Same wiring as App: the page owns the selection and "Bu saati seç" uses pickTimeSelection. */
function PickHarness({ start, onSearch }: { start: RouteSelection & { endTime?: string }; onSearch: (s: RouteSelection) => void }) {
  const [selection, setSelection] = useState(start);
  return (
    <>
      <RouteForm value={selection} onValueChange={setSelection} onSearch={onSearch} />
      {[new Date(2026, 11, 7, 10, 30), new Date(2026, 11, 7, 13, 30), new Date(2026, 11, 8, 1, 30)].map(date => (
        <button key={date.getTime()} type="button" onClick={() => {
          const { next, query } = pickTimeSelection(selection, date);
          setSelection(next);
          if (query) onSearch(next);
        }}>pick {date.getDate()} {date.getHours()}</button>
      ))}
    </>
  );
}

describe('"Bu saati seç" with a SCRUM-24 time range', () => {
  const start = { routeId: '6', stopId: '20', date: '2026-12-07', time: '08:30', endTime: '12:00' };

  it('a pick inside the range updates the form and queries with start and end kept', async () => {
    const onSearch = vi.fn();
    render(<PickHarness start={start} onSearch={onSearch} />);
    await userEvent.click(screen.getByRole('button', { name: 'pick 7 10' }));
    expect(screen.getByLabelText('Saat')).toHaveValue('10:30');
    expect(onSearch).toHaveBeenCalledWith({ ...start, time: '10:30' });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('a pick after the end time updates the form, warns and does not query; fixing the time clears it', async () => {
    const onSearch = vi.fn();
    render(<PickHarness start={start} onSearch={onSearch} />);
    await userEvent.click(screen.getByRole('button', { name: 'pick 7 13' }));
    expect(screen.getByLabelText('Saat')).toHaveValue('13:30');
    expect(screen.getByRole('alert')).toHaveTextContent('daha geç bir bitiş saati');
    expect(onSearch).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: /yoğunluğu sorgula/i }));
    expect(onSearch).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: '08:30' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /yoğunluğu sorgula/i }));
    expect(onSearch).toHaveBeenCalledWith(start);
  });

  it('a pick after midnight moves the date, warns (start before 06:00) and does not query', async () => {
    const onSearch = vi.fn();
    render(<PickHarness start={start} onSearch={onSearch} />);
    await userEvent.click(screen.getByRole('button', { name: 'pick 8 1' }));
    expect(screen.getByLabelText('Tarih')).toHaveValue('2026-12-08');
    expect(screen.getByLabelText('Saat')).toHaveValue('01:30');
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(onSearch).not.toHaveBeenCalled();
  });
});
