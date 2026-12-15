import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  MOCK_FORECAST_INSUFFICIENT,
  MOCK_FORECAST_LATE_EVENING,
  MOCK_FORECAST_MORNING_PEAK,
  MOCK_FORECAST_THRESHOLDS,
} from '../../mocks/forecastMock';
import type { HourlyForecast } from '../../types/congestion';
import { HourlyCrowdingForecast } from './HourlyCrowdingForecast';

const chartPoints = () =>
  Array.from(screen.getByTestId('forecast-chart').querySelectorAll<SVGGElement>('g[tabindex="0"]'));

describe('HourlyCrowdingForecast', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders the title, chart points, values and +1/+3/+6 cards', () => {
    render(<HourlyCrowdingForecast forecast={MOCK_FORECAST_MORNING_PEAK} dataSource="mock" />);

    expect(screen.getByRole('heading', { name: 'Hourly Crowding Forecast' })).toBeInTheDocument();
    expect(screen.getByText(/Next 6 hours from 08:30/)).toBeInTheDocument();
    expect(chartPoints()).toHaveLength(4);
    for (const label of ['89%', '71%', '46%', '34%']) {
      expect(within(screen.getByTestId('forecast-chart')).getByText(label)).toBeInTheDocument();
    }

    const plusOne = screen.getByTestId('horizon-1');
    expect(within(plusOne).getByText('+1 hour')).toBeInTheDocument();
    expect(within(plusOne).getByText('09:30')).toBeInTheDocument();
    expect(within(plusOne).getByText('71%')).toBeInTheDocument();
    expect(within(plusOne).getByText('High')).toBeInTheDocument();
    expect(within(screen.getByTestId('horizon-3')).getByText('46%')).toBeInTheDocument();
    expect(within(screen.getByTestId('horizon-6')).getByText('34%')).toBeInTheDocument();
  });

  it('colours the four crowd levels on the chart', () => {
    render(<HourlyCrowdingForecast forecast={MOCK_FORECAST_MORNING_PEAK} />);
    expect(chartPoints().map((p) => p.getAttribute('data-level'))).toEqual(['Very High', 'High', 'Medium', 'Low']);
  });

  it('shows 65% and 85% as High and 85.1% as Very High', () => {
    render(<HourlyCrowdingForecast forecast={MOCK_FORECAST_THRESHOLDS} />);
    expect(screen.getByTestId('horizon-1')).toHaveAttribute('data-level', 'High');
    expect(screen.getByTestId('horizon-3')).toHaveAttribute('data-level', 'High');
    expect(screen.getByTestId('horizon-6')).toHaveAttribute('data-level', 'Very High');
    expect(chartPoints()[0]).toHaveAttribute('data-level', 'Medium'); // 64.9%
  });

  it('shows 0% and 100% at the ends of the scale', () => {
    const forecast: HourlyForecast = {
      departureTime: '2026-12-07 08:30',
      points: [
        { timestamp: '2026-12-07 08:30', horizonHours: 0, predictedOccupancy: 0 },
        { timestamp: '2026-12-07 09:30', horizonHours: 1, predictedOccupancy: 100 },
      ],
    };
    render(<HourlyCrowdingForecast forecast={forecast} />);
    const [low, full] = chartPoints();
    expect(low).toHaveAttribute('data-level', 'Low');
    expect(full).toHaveAttribute('data-level', 'Very High');
    expect(low.getAttribute('aria-label')).toContain('0%');
    expect(full.getAttribute('aria-label')).toContain('100%');
  });

  it('marks hours without a forecast with a dashed segment and legend', () => {
    const { container } = render(<HourlyCrowdingForecast forecast={MOCK_FORECAST_MORNING_PEAK} />);
    const gaps = container.querySelectorAll('line[data-gap="true"]');
    expect(gaps).toHaveLength(2);
    expect(screen.getByTestId('gap-legend')).toBeInTheDocument();
  });

  it('shows a tooltip on hover and keyboard focus', () => {
    render(<HourlyCrowdingForecast forecast={MOCK_FORECAST_MORNING_PEAK} />);
    const tooltip = screen.getByTestId('forecast-tooltip');
    expect(tooltip).toHaveAttribute('data-visible', 'false');

    fireEvent.mouseEnter(chartPoints()[1]);
    expect(tooltip).toHaveAttribute('data-visible', 'true');
    expect(tooltip).toHaveTextContent('09:30');
    expect(tooltip).toHaveTextContent('+1 hour');
    expect(tooltip).toHaveTextContent('71%');
    expect(tooltip).toHaveTextContent('Model confidence: 82%');

    fireEvent.mouseLeave(chartPoints()[1]);
    expect(tooltip).toHaveAttribute('data-visible', 'false');

    act(() => chartPoints()[3].focus());
    expect(tooltip).toHaveAttribute('data-visible', 'true');
    expect(tooltip).toHaveTextContent('14:30');
    expect(chartPoints()[3]).toHaveAttribute('aria-describedby', tooltip.id);
  });

  it('opens the tooltip on tap (touch) and keeps it open', () => {
    render(<HourlyCrowdingForecast forecast={MOCK_FORECAST_MORNING_PEAK} />);
    const tooltip = screen.getByTestId('forecast-tooltip');
    const target = chartPoints()[2];
    fireEvent.mouseEnter(target);
    act(() => target.focus());
    fireEvent.click(target);
    fireEvent.mouseLeave(target); // emulated mouse events after a tap
    expect(tooltip).toHaveAttribute('data-visible', 'true');
    expect(tooltip).toHaveTextContent('11:30');
    act(() => target.blur());
    expect(tooltip).toHaveAttribute('data-visible', 'false');
  });

  it('gives every point an accessible label and a data table', () => {
    render(<HourlyCrowdingForecast forecast={MOCK_FORECAST_MORNING_PEAK} />);
    expect(chartPoints()[0]).toHaveAttribute('aria-label', '08:30: 89% occupancy, Very High');
    const table = screen.getByRole('table', { name: 'Hourly crowding forecast' });
    expect(within(table).getAllByRole('row')).toHaveLength(5);
  });

  it('handles forecasts that cross midnight', () => {
    render(<HourlyCrowdingForecast forecast={MOCK_FORECAST_LATE_EVENING} />);
    expect(screen.getByTestId('midnight-marker')).toHaveTextContent('Sun 6 Dec');
    expect(within(screen.getByTestId('horizon-3')).getByText('00:30')).toBeInTheDocument();
    expect(within(screen.getByTestId('horizon-3')).getByText('Next day')).toBeInTheDocument();
    expect(within(screen.getByTestId('horizon-6')).getByText('03:30')).toBeInTheDocument();
    expect(within(screen.getByTestId('horizon-1')).queryByText('Next day')).not.toBeInTheDocument();
  });

  it('shows "No forecast" when the model did not return a horizon', () => {
    const forecast: HourlyForecast = {
      ...MOCK_FORECAST_MORNING_PEAK,
      points: MOCK_FORECAST_MORNING_PEAK.points.filter((p) => p.horizonHours !== 3),
    };
    render(<HourlyCrowdingForecast forecast={forecast} />);
    expect(within(screen.getByTestId('horizon-3')).getByText('No forecast')).toBeInTheDocument();
  });

  it('reports skipped invalid values', () => {
    const forecast: HourlyForecast = {
      ...MOCK_FORECAST_MORNING_PEAK,
      points: [
        ...MOCK_FORECAST_MORNING_PEAK.points,
        { timestamp: 'invalid', horizonHours: 2, predictedOccupancy: 50 },
      ],
    };
    render(<HourlyCrowdingForecast forecast={forecast} />);
    expect(screen.getByText('1 forecast value was skipped because the data was invalid.')).toBeInTheDocument();
  });

  it('renders the loading state', () => {
    render(<HourlyCrowdingForecast forecast={null} isLoading />);
    expect(screen.getByLabelText('Loading hourly forecast')).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByTestId('forecast-chart')).not.toBeInTheDocument();
  });

  it('renders the API error state', () => {
    render(<HourlyCrowdingForecast forecast={MOCK_FORECAST_MORNING_PEAK} errorMessage="Request failed (503)" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Forecast unavailable');
    expect(screen.getByRole('alert')).toHaveTextContent('Request failed (503)');
    expect(screen.queryByTestId('forecast-chart')).not.toBeInTheDocument();
  });

  it('renders the empty state', () => {
    render(<HourlyCrowdingForecast forecast={null} />);
    expect(screen.getByTestId('forecast-empty')).toHaveTextContent('No forecast yet');
  });

  it('renders the insufficient data state', () => {
    render(<HourlyCrowdingForecast forecast={MOCK_FORECAST_INSUFFICIENT} />);
    expect(screen.getByTestId('forecast-insufficient')).toHaveTextContent('Not enough data');
  });

  it('labels sample data and hides the badge for live data', () => {
    const { rerender } = render(<HourlyCrowdingForecast forecast={MOCK_FORECAST_MORNING_PEAK} dataSource="mock" />);
    expect(screen.getByText('Sample data')).toBeInTheDocument();
    rerender(<HourlyCrowdingForecast forecast={MOCK_FORECAST_MORNING_PEAK} dataSource="live" />);
    expect(screen.queryByText('Sample data')).not.toBeInTheDocument();
  });

  it('supports Turkish texts', () => {
    render(<HourlyCrowdingForecast forecast={MOCK_FORECAST_LATE_EVENING} locale="tr" dataSource="mock" />);
    expect(screen.getByRole('heading', { name: 'Saatlik Doluluk Tahmini' })).toBeInTheDocument();
    expect(screen.getByText('Örnek veri')).toBeInTheDocument();
    expect(within(screen.getByTestId('horizon-1')).getByText('+1 saat')).toBeInTheDocument();
    expect(within(screen.getByTestId('horizon-1')).getByText('%40')).toBeInTheDocument();
    expect(within(screen.getByTestId('horizon-1')).getByText('Orta')).toBeInTheDocument();
    expect(within(screen.getByTestId('horizon-3')).getByText('Ertesi gün')).toBeInTheDocument();
  });

  it('keeps the next-day date inside the chart when midnight is at the right edge', () => {
    class ResizeObserverMock {
      private readonly callback: ResizeObserverCallback;
      constructor(callback: ResizeObserverCallback) {
        this.callback = callback;
      }
      observe(target: Element) {
        this.callback([{ target, contentRect: { width: 326 } } as unknown as ResizeObserverEntry], this as unknown as ResizeObserver);
      }
      disconnect() {}
      unobserve() {}
    }
    vi.stubGlobal('ResizeObserver', ResizeObserverMock);
    const evening: HourlyForecast = {
      departureTime: '2026-12-07 18:00',
      points: [
        { timestamp: '2026-12-07 18:00', horizonHours: 0, predictedOccupancy: 81, crowdLevel: 'High' },
        { timestamp: '2026-12-07 19:00', horizonHours: 1, predictedOccupancy: 68, crowdLevel: 'High' },
        { timestamp: '2026-12-07 21:00', horizonHours: 3, predictedOccupancy: 24, crowdLevel: 'Low' },
        { timestamp: '2026-12-08 00:00', horizonHours: 6, predictedOccupancy: 4, crowdLevel: 'Low' },
      ],
    };
    render(<HourlyCrowdingForecast forecast={evening} />);
    const label = screen.getByTestId('midnight-marker').querySelector('text');
    expect(label).toHaveAttribute('text-anchor', 'end');
    expect(Number(label?.getAttribute('x'))).toBeLessThanOrEqual(326);
  });

  it('places the next-day date after the midnight line when there is room', () => {
    render(<HourlyCrowdingForecast forecast={MOCK_FORECAST_LATE_EVENING} />);
    expect(screen.getByTestId('midnight-marker').querySelector('text')).toHaveAttribute('text-anchor', 'start');
  });

  it('fits the chart into a narrow (mobile) container without overflow', () => {
    class ResizeObserverMock {
      private readonly callback: ResizeObserverCallback;
      constructor(callback: ResizeObserverCallback) {
        this.callback = callback;
      }
      observe(target: Element) {
        this.callback([{ target, contentRect: { width: 326 } } as unknown as ResizeObserverEntry], this as unknown as ResizeObserver);
      }
      disconnect() {}
      unobserve() {}
    }
    vi.stubGlobal('ResizeObserver', ResizeObserverMock);

    render(<HourlyCrowdingForecast forecast={MOCK_FORECAST_LATE_EVENING} />);
    const svg = screen.getByTestId('forecast-chart');
    expect(Number(svg.getAttribute('width'))).toBe(326);
    expect(svg.getAttribute('viewBox')).toBe(`0 0 326 ${svg.getAttribute('height')}`);
    const xs = chartPoints().map((p) => Number(/translate\(([\d.]+)/.exec(p.getAttribute('transform') ?? '')?.[1]));
    expect(Math.max(...xs)).toBeLessThanOrEqual(326);
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(0);
  });
});
