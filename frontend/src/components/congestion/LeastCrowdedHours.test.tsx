import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LeastCrowdedHours } from './LeastCrowdedHours';

const items = () => screen.getAllByTestId('least-item');

describe('LeastCrowdedHours', () => {
  it('shows suggested_times without inventing occupancy and labels the model top pick', () => {
    render(<LeastCrowdedHours suggestions={['14:00', '15:00', '13:00']} departureTime="2026-12-07 08:30" ranked />);
    expect(screen.getByRole('heading', { name: 'Least crowded hours' })).toBeInTheDocument();
    expect(items()).toHaveLength(3);
    expect(within(items()[0]).getByText("Model's top pick")).toBeInTheDocument();
    expect(within(items()[0]).getByText('14:00')).toBeInTheDocument();
    expect(screen.getAllByTestId('least-occupancy-missing')).toHaveLength(3);
    expect(screen.queryByTestId('least-occupancy')).not.toBeInTheDocument();
    expect(screen.queryByText('Best time to travel')).not.toBeInTheDocument();
  });

  it('does not rank an unordered list', () => {
    render(<LeastCrowdedHours suggestions={['14:00', '15:00']} />);
    expect(screen.getByRole('heading', { name: 'Suggested travel times' })).toBeInTheDocument();
    expect(screen.getByTestId('least-unranked')).toBeInTheDocument();
    expect(within(items()[0]).getByText('Suggestion 1')).toBeInTheDocument();
  });

  it('highlights the calmest time with its value, level and colour', () => {
    render(
      <LeastCrowdedHours
        suggestions={[
          { time: '15:00', predictedOccupancy: 47 },
          { time: '13:00', predictedOccupancy: 28.2 },
        ]}
        departureTime="2026-12-07 08:30"
      />,
    );
    const [best, other] = items();
    expect(within(best).getByText('Best time to travel')).toBeInTheDocument();
    expect(within(best).getByText('13:00')).toBeInTheDocument();
    expect(within(best).getByText('28%')).toBeInTheDocument();
    expect(within(best).getByText('Low')).toBeInTheDocument();
    expect(best).toHaveAttribute('data-best', 'true');
    expect(best.style.getPropertyValue('--level-color')).toBe('#2E9E5B');
    expect(within(other).getByText('Alternative')).toBeInTheDocument();
    expect(other).toHaveAttribute('data-level', 'Medium');
  });

  it('labels ties as equally calm', () => {
    render(
      <LeastCrowdedHours
        suggestions={[
          { time: '20:00', predictedOccupancy: 33 },
          { time: '22:00', predictedOccupancy: 33 },
          { time: '21:00', predictedOccupancy: 41.5 },
        ]}
      />,
    );
    expect(screen.getAllByText('Equally calm')).toHaveLength(2);
    expect(within(items()[2]).getByText('Alternative')).toBeInTheDocument();
  });

  it('does not claim a quiet time when all options are busy', () => {
    render(
      <LeastCrowdedHours
        suggestions={[
          { time: '23:30', predictedOccupancy: 66.1 },
          { time: '20:30', predictedOccupancy: 72.5 },
        ]}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Least crowded options' })).toBeInTheDocument();
    expect(screen.getByTestId('least-all-busy')).toHaveTextContent('No quiet time');
    expect(screen.queryByText('Best time to travel')).not.toBeInTheDocument();
    expect(within(items()[0]).getByText('Least crowded')).toBeInTheDocument();
    expect(items()[0]).toHaveAttribute('data-best', 'false');
  });

  it('shows next-day times after midnight', () => {
    render(
      <LeastCrowdedHours
        basis="forecast"
        forecastPointCount={4}
        departureTime="2026-12-05 21:30"
        suggestions={[
          { time: '2026-12-06 03:30', predictedOccupancy: 9.5 },
          { time: '2026-12-05 22:30', predictedOccupancy: 40 },
        ]}
      />,
    );
    expect(within(items()[0]).getByText('03:30')).toBeInTheDocument();
    expect(within(items()[0]).getByText('Next day')).toBeInTheDocument();
    expect(within(items()[1]).queryByText('Next day')).not.toBeInTheDocument();
    expect(screen.getByText(/Compared only across the 4 forecast points/)).toBeInTheDocument();
  });

  it('reports ignored duplicates and invalid entries', () => {
    render(<LeastCrowdedHours suggestions={['14:00', '14:00', 'later']} />);
    expect(items()).toHaveLength(1);
    expect(screen.getByText('2 invalid or duplicate entries were ignored.')).toBeInTheDocument();
  });

  it('renders loading, error, empty and insufficient states', () => {
    const { rerender } = render(<LeastCrowdedHours suggestions={null} isLoading />);
    expect(screen.getByLabelText('Loading travel time suggestions')).toHaveAttribute('aria-busy', 'true');
    rerender(<LeastCrowdedHours suggestions={['14:00']} errorMessage="Request failed (500)" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Request failed (500)');
    rerender(<LeastCrowdedHours suggestions={null} />);
    expect(screen.getByTestId('least-empty')).toBeInTheDocument();
    rerender(<LeastCrowdedHours suggestions={['bad']} />);
    expect(screen.getByTestId('least-insufficient')).toBeInTheDocument();
  });

  it('supports Turkish', () => {
    render(
      <LeastCrowdedHours
        language="tr"
        dataSource="mock"
        suggestions={[{ time: '13:00', predictedOccupancy: 64.9 }]}
        departureTime="2026-12-07 08:30"
      />,
    );
    expect(screen.getByRole('heading', { name: 'En sakin saatler' })).toBeInTheDocument();
    expect(screen.getByText('Seyahat için en iyi saat')).toBeInTheDocument();
    expect(screen.getByText('%64,9')).toBeInTheDocument();
    expect(screen.getByText('Orta')).toBeInTheDocument();
    expect(screen.getByText('Örnek veri')).toBeInTheDocument();
  });

  it('uses an ordered list with an accessible name', () => {
    render(<LeastCrowdedHours suggestions={['14:00', '15:00']} ranked />);
    expect(screen.getByRole('list', { name: 'Suggested travel times' }).tagName).toBe('OL');
  });
});
