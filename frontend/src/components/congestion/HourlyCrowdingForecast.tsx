import { useMemo, useRef } from 'react';
import { useInView } from '../../hooks/useInView';
import {
  formatOccupancy,
  formatShortDate,
  getCongestionMessages,
  type Language,
  type Locale,
} from '../../i18n/congestion';
import type { DataSource, HourlyForecast } from '../../types/congestion';
import { buildForecastSeries, DEFAULT_WINDOW_HOURS, formatClock } from '../../utils/forecastSeries';
import { CrowdingForecastChart } from './CrowdingForecastChart';
import { ForecastHorizonCards } from './ForecastHorizonCards';
import styles from './HourlyCrowdingForecast.module.css';

export interface HourlyCrowdingForecastProps {
  /** Forecast to display. `null` renders the empty state. */
  forecast: HourlyForecast | null;
  isLoading?: boolean;
  /** Error text (e.g. from a failed API request). */
  errorMessage?: string;
  /** Marks sample values so they are never mistaken for real model output. */
  dataSource?: DataSource;
  /** UI language, same values as the route form (`'tr' | 'en'`). */
  language?: Language;
  /** @deprecated Use `language`. Kept for existing callers. */
  locale?: Locale;
  windowHours?: number;
  className?: string;
}

/** Hourly crowding forecast: chart, +1/+3/+6 hour cards and all loading / error states. */
export function HourlyCrowdingForecast({
  forecast,
  isLoading = false,
  errorMessage,
  dataSource = 'live',
  language,
  locale: localeProp,
  windowHours = DEFAULT_WINDOW_HOURS,
  className,
}: HourlyCrowdingForecastProps) {
  const locale: Language = language ?? localeProp ?? 'en';
  const t = getCongestionMessages(locale);
  const rootRef = useRef<HTMLElement>(null);
  const inView = useInView(rootRef);
  const series = useMemo(() => buildForecastSeries(forecast, windowHours), [forecast, windowHours]);
  const rootClass = [styles.root, className].filter(Boolean).join(' ');

  const header = (
    <header className={styles.header}>
      <div>
        <h3 className={styles.title}>{t.forecastTitle}</h3>
        {series.departure && !isLoading && !errorMessage && (
          <p className={styles.subtitle}>
            {t.forecastSubtitle(windowHours, formatClock(series.departure), formatShortDate(series.departure, locale))}
          </p>
        )}
      </div>
      {dataSource === 'mock' && !isLoading && (
        <span className={styles.sourceBadge} title={t.sampleDataHint}>
          {t.sampleData}
        </span>
      )}
    </header>
  );

  if (isLoading) {
    return (
      <section ref={rootRef} className={rootClass} data-inview={inView} aria-busy="true" aria-label={t.loading}>
        <div className={styles.skeletonTitle} />
        <div className={styles.skeletonSubtitle} />
        <div className={styles.skeletonChart} />
        <div className={styles.skeletonCards}>
          <span />
          <span />
          <span />
        </div>
      </section>
    );
  }

  if (errorMessage) {
    return (
      <section ref={rootRef} className={rootClass} data-inview={inView}>
        {header}
        <div className={styles.stateBox} role="alert">
          <p className={styles.stateTitle}>{t.errorTitle}</p>
          <p className={styles.stateText}>{errorMessage}</p>
        </div>
      </section>
    );
  }

  if (series.status !== 'ready') {
    const isEmpty = series.status === 'empty';
    return (
      <section ref={rootRef} className={rootClass} data-inview={inView}>
        {header}
        <div className={styles.stateBox} data-testid={isEmpty ? 'forecast-empty' : 'forecast-insufficient'}>
          <p className={styles.stateTitle}>{isEmpty ? t.emptyTitle : t.insufficientTitle}</p>
          <p className={styles.stateText}>{isEmpty ? t.emptyText : t.insufficientText}</p>
        </div>
      </section>
    );
  }

  return (
    <section ref={rootRef} className={rootClass} data-inview={inView} aria-label={t.forecastTitle}>
      {header}
      <CrowdingForecastChart series={series} locale={locale} />
      {series.skipped > 0 && <p className={styles.note}>{t.skipped(series.skipped)}</p>}
      <ForecastHorizonCards series={series} locale={locale} />

      <table className={styles.visuallyHidden}>
        <caption>{t.tableCaption}</caption>
        <thead>
          <tr>
            <th scope="col">{t.tableTime}</th>
            <th scope="col">{t.tableOccupancy}</th>
            <th scope="col">{t.tableLevel}</th>
          </tr>
        </thead>
        <tbody>
          {series.points.map((point) => (
            <tr key={point.minutes}>
              <td>{formatClock(point.date)}</td>
              <td>{formatOccupancy(point.occupancy, locale)}</td>
              <td>{t.levels[point.level]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
