import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  MOCK_QUERY_BUSY,
  MOCK_QUERY_EVENING,
  MOCK_QUERY_MORNING,
  MOCK_RESULTS_ALL_BUSY,
  MOCK_RESULTS_EVENING,
  MOCK_RESULTS_MORNING,
} from '../../mocks/resultsMock';
import type { CongestionQuery } from '../../types/congestion';
import { CongestionResultsPanel } from './CongestionResultsPanel';

describe('CongestionResultsPanel', () => {
  it('accepts the route form selection shape unchanged', () => {
    // Same object the form passes to onSearch (RouteSelection, SCRUM-22).
    const selection: CongestionQuery = { routeId: '1', stopId: '1', date: '2026-12-07', time: '08:30' };
    render(<CongestionResultsPanel query={selection} results={MOCK_RESULTS_MORNING} />);
    expect(screen.getByRole('heading', { name: 'Crowding results', level: 2 })).toBeInTheDocument();
    expect(screen.getByText(/Mon 7 Dec · 08:30/)).toBeInTheDocument();
  });

  it('shows the same departure value in the card, chart and +1/+3/+6 cards', () => {
    render(<CongestionResultsPanel query={MOCK_QUERY_MORNING} results={MOCK_RESULTS_MORNING} />);
    expect(screen.getByTestId('occupancy-value')).toHaveTextContent('89%');
    expect(screen.getByTestId('crowd-level')).toHaveTextContent('Very High');
    const departurePoint = screen.getByTestId('forecast-chart').querySelector('g[tabindex="0"]');
    expect(departurePoint).toHaveAttribute('aria-label', '08:30: 89% occupancy, Very High');
    expect(within(screen.getByTestId('horizon-1')).getByText('71%')).toBeInTheDocument();
    expect(screen.getByTestId('confidence-value')).toHaveTextContent('86%');
  });

  it('uses the model suggestions when they exist (times only, no invented values)', () => {
    render(<CongestionResultsPanel query={MOCK_QUERY_MORNING} results={MOCK_RESULTS_MORNING} />);
    const items = screen.getAllByTestId('least-item');
    expect(items.map((item) => item.querySelector('time')?.textContent)).toEqual(['14:00', '15:00', '13:00']);
    expect(screen.getAllByTestId('least-occupancy-missing')).toHaveLength(3);
  });

  it('falls back to the forecast points when there are no model suggestions', () => {
    render(<CongestionResultsPanel query={MOCK_QUERY_EVENING} results={MOCK_RESULTS_EVENING} />);
    const items = screen.getAllByTestId('least-item');
    expect(items[0].querySelector('time')).toHaveTextContent('03:30');
    expect(within(items[0]).getByText('Next day')).toBeInTheDocument();
    // Same value as the +6 hour card of the chart.
    expect(within(items[0]).getByTestId('least-occupancy')).toHaveTextContent('10%');
    expect(within(screen.getByTestId('horizon-6')).getByText('10%')).toBeInTheDocument();
    expect(screen.getByText(/Compared only across the 4 forecast points/)).toBeInTheDocument();
  });

  it('warns instead of promising a quiet time when every value is busy', () => {
    render(<CongestionResultsPanel query={MOCK_QUERY_BUSY} results={MOCK_RESULTS_ALL_BUSY} />);
    expect(screen.getByTestId('least-all-busy')).toBeInTheDocument();
    expect(screen.queryByText('Best time to travel')).not.toBeInTheDocument();
  });

  it('shows one demo-data badge for the whole panel', () => {
    render(<CongestionResultsPanel query={MOCK_QUERY_MORNING} results={MOCK_RESULTS_MORNING} dataSource="mock" />);
    expect(screen.getAllByText('Demo data — not a live prediction')).toHaveLength(1);
    expect(screen.queryByText('Sample data')).not.toBeInTheDocument();
  });

  it('labels demo data in Turkish', () => {
    render(<CongestionResultsPanel query={MOCK_QUERY_MORNING} results={MOCK_RESULTS_MORNING} dataSource="mock" language="tr" />);
    expect(screen.getByTestId('results-demo-badge')).toHaveTextContent('Demo verisi — gerçek tahmin değil');
  });

  it('renders loading, error and empty states', () => {
    const { rerender } = render(<CongestionResultsPanel query={MOCK_QUERY_MORNING} results={null} isLoading />);
    expect(screen.getByLabelText('Loading crowding results')).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByLabelText('Loading crowding prediction')).toBeInTheDocument();
    expect(screen.getByLabelText('Loading hourly forecast')).toBeInTheDocument();
    expect(screen.getByLabelText('Loading travel time suggestions')).toBeInTheDocument();

    rerender(<CongestionResultsPanel query={MOCK_QUERY_MORNING} results={null} errorMessage="Service unavailable" />);
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(screen.getByRole('alert')).toHaveTextContent('Results unavailable');

    rerender(<CongestionResultsPanel query={null} results={null} />);
    expect(screen.getByTestId('results-empty')).toHaveTextContent('Your forecast will appear here');
  });

  it('shows insufficient data in the card when the departure value is missing', () => {
    const results = {
      ...MOCK_RESULTS_MORNING,
      forecast: {
        ...MOCK_RESULTS_MORNING.forecast,
        points: MOCK_RESULTS_MORNING.forecast.points.filter((p) => p.horizonHours !== 0),
      },
    };
    render(<CongestionResultsPanel query={MOCK_QUERY_MORNING} results={results} />);
    expect(screen.getByText('Not enough data')).toBeInTheDocument();
  });

  it('switches every component to Turkish', () => {
    render(<CongestionResultsPanel query={MOCK_QUERY_EVENING} results={MOCK_RESULTS_EVENING} language="tr" />);
    expect(screen.getByRole('heading', { name: 'Doluluk sonuçları' })).toBeInTheDocument();
    expect(screen.getByText('Tahmini doluluk')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Saatlik Doluluk Tahmini' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'En sakin saatler' })).toBeInTheDocument();
    expect(screen.getAllByText('Ertesi gün').length).toBeGreaterThan(0);
  });
});
