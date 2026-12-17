import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { CrowdingPrediction } from '../../types/congestion';
import { CrowdingLevelCard } from './CrowdingLevelCard';

const prediction: CrowdingPrediction = {
  routeId: '1',
  routeName: 'Kızılay – Batıkent – OSB',
  lineCode: 'M1-M2-M3',
  transportType: 'metro',
  stopId: '1',
  stopName: 'Kızılay',
  travelTime: '2026-12-07 08:30',
  predictedOccupancy: 91.2,
  confidenceScore: 0.79,
};

describe('CrowdingLevelCard — languages', () => {
  it('renders every visible and accessible text in Turkish', () => {
    render(<CrowdingLevelCard prediction={prediction} language="tr" dataSource="mock" />);
    expect(screen.getByText('Tahmini doluluk')).toBeInTheDocument();
    expect(screen.getByTestId('occupancy-value')).toHaveTextContent('%91');
    expect(screen.getByTestId('crowd-level')).toHaveTextContent('Çok Yüksek');
    expect(screen.getByText('Çok kalabalık — başka bir saat düşünebilirsin.')).toBeInTheDocument();
    expect(screen.getByText('Seyahat saati')).toBeInTheDocument();
    expect(screen.getByText('Model güveni')).toBeInTheDocument();
    expect(screen.getByTestId('confidence-value')).toHaveTextContent('%79');
    expect(screen.getByText('Örnek veri')).toBeInTheDocument();
    expect(screen.getByText(/Durak:/)).toBeInTheDocument();
    expect(screen.getByRole('meter')).toHaveAttribute('aria-valuetext', '%91, Çok Yüksek yoğunluk');
    expect(screen.getByRole('article')).toHaveAttribute('aria-label', 'M1-M2-M3 için doluluk tahmini');
  });

  it('defaults to English', () => {
    render(<CrowdingLevelCard prediction={prediction} />);
    expect(screen.getByText('Predicted occupancy')).toBeInTheDocument();
    expect(screen.getByRole('meter')).toHaveAttribute('aria-valuetext', '91%, Very High crowding');
  });

  it('translates loading, error and not-enough-data states', () => {
    const { rerender } = render(<CrowdingLevelCard prediction={null} isLoading language="tr" />);
    expect(screen.getByLabelText('Doluluk tahmini yükleniyor')).toBeInTheDocument();
    rerender(<CrowdingLevelCard prediction={prediction} errorMessage="Hata" language="tr" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Tahmin alınamadı');
    rerender(<CrowdingLevelCard prediction={null} language="tr" />);
    expect(screen.getByText('Yetersiz veri')).toBeInTheDocument();
  });

  it('keeps 64.9% from looking like 65% next to a Medium label', () => {
    render(<CrowdingLevelCard prediction={{ ...prediction, predictedOccupancy: 64.9 }} />);
    expect(screen.getByTestId('occupancy-value')).toHaveTextContent('64.9%');
    expect(screen.getByTestId('crowd-level')).toHaveTextContent('Medium');
  });

  it('accepts string ids like the route form', () => {
    render(<CrowdingLevelCard prediction={{ ...prediction, routeId: '6', stopId: '20' }} />);
    expect(screen.getByRole('article')).toBeInTheDocument();
  });
});
