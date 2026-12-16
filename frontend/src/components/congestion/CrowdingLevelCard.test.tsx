import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MOCK_BOUNDARY_OCCUPANCIES, MOCK_CROWDING_PREDICTIONS } from '../../mocks/predictionMock';
import type { CrowdingPrediction } from '../../types/congestion';
import { CROWD_LEVEL_STYLES, getCrowdLevel } from '../../utils/congestionLevels';
import { CrowdingLevelCard } from './CrowdingLevelCard';

const base: CrowdingPrediction = {
  routeId: 1,
  routeName: 'Kızılay – Batıkent – OSB Metrosu',
  lineCode: 'M1-M2-M3',
  transportType: 'metro',
  stopName: 'Kızılay',
  travelTime: '2026-12-07 08:30',
  predictedOccupancy: 50,
};

describe('CrowdingLevelCard', () => {
  it.each(MOCK_CROWDING_PREDICTIONS.map((p) => [p.crowdLevel, p] as const))(
    'renders the %s level with label, description and colour',
    (level, prediction) => {
      const { container } = render(<CrowdingLevelCard prediction={prediction} dataSource="mock" />);
      const style = CROWD_LEVEL_STYLES[level!];

      expect(screen.getByTestId('crowd-level')).toHaveTextContent(style.label);
      expect(screen.getByText(style.description)).toBeInTheDocument();
      const card = container.querySelector('article')!;
      expect(card).toHaveAttribute('data-level', level);
      expect(card.style.getPropertyValue('--level-color')).toBe(style.color);
    },
  );

  it.each(MOCK_BOUNDARY_OCCUPANCIES.map((v) => [v, getCrowdLevel(v)] as const))(
    'boundary %s percent is shown as %s when the API sends no label',
    (occupancy, expected) => {
      render(<CrowdingLevelCard prediction={{ ...base, predictedOccupancy: occupancy }} />);
      expect(screen.getByTestId('crowd-level')).toHaveTextContent(CROWD_LEVEL_STYLES[expected].label);
    },
  );

  it('shows route, stop, travel time, occupancy and confidence', () => {
    render(<CrowdingLevelCard prediction={{ ...base, predictedOccupancy: 78.4, confidenceScore: 0.87 }} />);
    expect(screen.getByText('M1-M2-M3')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: base.routeName })).toBeInTheDocument();
    expect(screen.getByText('Kızılay')).toBeInTheDocument();
    expect(screen.getByText('08:30')).toBeInTheDocument();
    expect(screen.getByTestId('occupancy-value')).toHaveTextContent('78%');
    expect(screen.getByTestId('confidence-value')).toHaveTextContent('87%');
    expect(screen.getByRole('meter')).toHaveAttribute('aria-valuenow', '78');
  });

  it('uses the API crowd level instead of recomputing it', () => {
    render(<CrowdingLevelCard prediction={{ ...base, predictedOccupancy: 64, crowdLevel: 'High' }} />);
    expect(screen.getByTestId('crowd-level')).toHaveTextContent('High');
  });

  it('hides confidence when the model did not provide it', () => {
    render(<CrowdingLevelCard prediction={base} />);
    expect(screen.queryByTestId('confidence-value')).not.toBeInTheDocument();
  });

  it('marks sample data clearly', () => {
    render(<CrowdingLevelCard prediction={base} dataSource="mock" />);
    expect(screen.getByText('Sample data')).toBeInTheDocument();
  });

  it('clamps out-of-range values', () => {
    render(<CrowdingLevelCard prediction={{ ...base, predictedOccupancy: 130 }} />);
    expect(screen.getByTestId('occupancy-value')).toHaveTextContent('100%');
  });

  it('renders the loading state', () => {
    const { container } = render(<CrowdingLevelCard prediction={null} isLoading />);
    expect(container.querySelector('[aria-busy="true"]')).toBeInTheDocument();
  });

  it('renders the insufficient data state for empty or invalid data', () => {
    const { rerender } = render(<CrowdingLevelCard prediction={null} />);
    expect(screen.getByText('Not enough data')).toBeInTheDocument();
    rerender(<CrowdingLevelCard prediction={{ ...base, predictedOccupancy: Number.NaN }} />);
    expect(screen.getByText('Not enough data')).toBeInTheDocument();
  });

  it('renders the error state', () => {
    render(<CrowdingLevelCard prediction={base} errorMessage="Service unavailable" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Service unavailable');
  });
});
