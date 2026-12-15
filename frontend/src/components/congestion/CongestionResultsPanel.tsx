import { useId, useMemo } from 'react';
import {
  formatShortDate,
  getCongestionMessages,
  type Language,
} from '../../i18n/congestion';
import type { CongestionQuery, CongestionResults, CrowdingPrediction, DataSource } from '../../types/congestion';
import { buildForecastSeries, parseLocalDateTime } from '../../utils/forecastSeries';
import { leastCrowdedFromForecast } from '../../utils/leastCrowded';
import { CrowdingLevelCard } from './CrowdingLevelCard';
import { HourlyCrowdingForecast } from './HourlyCrowdingForecast';
import { LeastCrowdedHours } from './LeastCrowdedHours';
import { TransportIcon } from './TransportIcon';
import styles from './CongestionResultsPanel.module.css';

export interface CongestionResultsPanelProps {
  /**
   * The trip selected in the route form. Same fields as `RouteSelection`
   * (SCRUM-22), so the form's `onSearch` value can be passed straight in.
   */
  query: CongestionQuery | null;
  /** Data for all three components. `null` with a query means "nothing yet". */
  results: CongestionResults | null;
  isLoading?: boolean;
  /** One error for the whole panel (e.g. a failed API request). */
  errorMessage?: string;
  dataSource?: DataSource;
  language?: Language;
  className?: string;
}

/** Builds the card's prediction from the departure point of the shared forecast. */
function departurePrediction(results: CongestionResults): CrowdingPrediction | null {
  const series = buildForecastSeries(results.forecast);
  const departure = series.points.find((point) => point.minutes === 0);
  if (!departure) return null;
  return {
    routeId: results.route.id,
    routeName: results.route.name,
    lineCode: results.route.code,
    transportType: results.route.transportType,
    stopId: results.stop?.id,
    stopName: results.stop?.name,
    travelTime: results.forecast.departureTime,
    predictedOccupancy: departure.occupancy,
    crowdLevel: departure.level,
    confidenceScore: departure.confidence ?? undefined,
  };
}

/**
 * Crowding level card + hourly forecast + least crowded hours, all fed from
 * one `CongestionResults` object so they always show consistent values.
 * Designed to sit next to the route form; it does not import the form.
 */
export function CongestionResultsPanel({
  query,
  results,
  isLoading = false,
  errorMessage,
  dataSource = 'live',
  language = 'en',
  className,
}: CongestionResultsPanelProps) {
  const t = getCongestionMessages(language);
  const titleId = useId();
  const rootClass = [styles.panel, className].filter(Boolean).join(' ');

  const derived = useMemo(() => {
    if (!results) return null;
    const series = buildForecastSeries(results.forecast);
    const modelSuggestions = results.suggestions?.times?.length ? results.suggestions : null;
    return {
      prediction: departurePrediction(results),
      series,
      suggestions: modelSuggestions
        ? { times: modelSuggestions.times, ranked: modelSuggestions.ranked, basis: 'model' as const }
        : { times: leastCrowdedFromForecast(series), ranked: false, basis: 'forecast' as const },
    };
  }, [results]);

  const departure = query ? parseLocalDateTime(`${query.date} ${query.time}`) : null;
  const tripText = departure && query ? t.selectedTrip(formatShortDate(departure, language), query.time) : null;

  const header = (
    <header className={styles.header}>
      <div className={styles.heading}>
        <h2 id={titleId} className={styles.title}>
          {t.resultsTitle}
        </h2>
        {results && (
          <p className={styles.trip}>
            <span className={styles.routeIcon} aria-hidden="true">
              <TransportIcon type={results.route.transportType} size={16} />
            </span>
            {results.route.code && <span className={styles.lineCode}>{results.route.code}</span>}
            <span className={styles.tripText}>
              {[results.route.name, results.stop?.name].filter(Boolean).join(' · ')}
              {tripText && <span className={styles.tripTime}> · {tripText}</span>}
            </span>
          </p>
        )}
      </div>
      {dataSource === 'mock' && results && !isLoading && (
        <span className={styles.sourceBadge} title={t.sampleDataHint} data-testid="results-demo-badge">
          {t.demoNotice}
        </span>
      )}
    </header>
  );

  if (isLoading) {
    return (
      <section className={rootClass} aria-busy="true" aria-label={t.resultsLoading}>
        <div className={styles.skeletonHeader} />
        <div className={styles.grid}>
          <CrowdingLevelCard className={styles.areaCard} prediction={null} isLoading language={language} />
          <LeastCrowdedHours className={styles.areaLeast} suggestions={null} isLoading language={language} />
          <HourlyCrowdingForecast className={styles.areaForecast} forecast={null} isLoading language={language} />
        </div>
      </section>
    );
  }

  if (errorMessage) {
    return (
      <section className={rootClass} aria-labelledby={titleId}>
        {header}
        <div className={styles.stateBox} role="alert">
          <p className={styles.stateTitle}>{t.resultsErrorTitle}</p>
          <p className={styles.stateText}>{errorMessage}</p>
        </div>
      </section>
    );
  }

  if (!results || !derived) {
    return (
      <section className={rootClass} aria-labelledby={titleId} data-testid="results-empty">
        {header}
        <div className={styles.stateBox}>
          <p className={styles.stateTitle}>{t.resultsEmptyTitle}</p>
          <p className={styles.stateText}>{t.resultsEmptyText}</p>
        </div>
      </section>
    );
  }

  return (
    <section className={rootClass} aria-labelledby={titleId} data-testid="results-panel">
      {header}
      <div className={styles.grid}>
        <CrowdingLevelCard
          className={styles.areaCard}
          prediction={derived.prediction}
          dataSource="live"
          language={language}
        />
        <LeastCrowdedHours
          className={styles.areaLeast}
          suggestions={derived.suggestions.times}
          ranked={derived.suggestions.ranked}
          basis={derived.suggestions.basis}
          forecastPointCount={derived.series.points.length}
          departureTime={results.forecast.departureTime}
          language={language}
        />
        <HourlyCrowdingForecast
          className={styles.areaForecast}
          forecast={results.forecast}
          language={language}
        />
      </div>
    </section>
  );
}
