import { formatOccupancy, formatPercentLocale, getCongestionMessages, type Locale } from '../../i18n/congestion';
import { CROWD_LEVEL_STYLES } from '../../utils/congestionLevels';
import {
  findHorizonPoint,
  formatClock,
  SUMMARY_HORIZONS,
  type ForecastSeries,
} from '../../utils/forecastSeries';
import styles from './HourlyCrowdingForecast.module.css';

export interface ForecastHorizonCardsProps {
  series: ForecastSeries;
  locale?: Locale;
  horizons?: readonly number[];
}

/** "+1 / +3 / +6 hours" summary cards. Missing horizons are shown as "No forecast". */
export function ForecastHorizonCards({
  series,
  locale = 'en',
  horizons = SUMMARY_HORIZONS,
}: ForecastHorizonCardsProps) {
  const t = getCongestionMessages(locale);

  return (
    <ul className={styles.horizonList}>
      {horizons.map((hours) => {
        const point = findHorizonPoint(series, hours);
        if (!point) {
          return (
            <li key={hours} className={`${styles.horizonCard} ${styles.horizonMissing}`} data-testid={`horizon-${hours}`}>
              <span className={styles.horizonLabel}>{t.horizon(hours)}</span>
              <span className={styles.horizonEmpty}>{t.noForecast}</span>
              <span className={styles.horizonMeta}>{t.notProvided}</span>
            </li>
          );
        }
        const level = CROWD_LEVEL_STYLES[point.level];
        return (
          <li
            key={hours}
            className={styles.horizonCard}
            data-level={point.level}
            data-testid={`horizon-${hours}`}
            style={{ ['--level-color' as string]: level.color, ['--level-text' as string]: level.textColor, ['--level-tint' as string]: level.tint }}
          >
            <span className={styles.horizonLabel}>{t.horizon(hours)}</span>
            <span className={styles.horizonTime}>
              <time dateTime={point.date.toISOString()}>{formatClock(point.date)}</time>
              {point.dayOffset > 0 && <span className={styles.horizonNextDay}>{t.nextDay}</span>}
            </span>
            <span className={styles.horizonValue}>{formatOccupancy(point.occupancy, locale)}</span>
            <span className={styles.horizonPill}>
              <span className={styles.levelDot} aria-hidden="true" />
              {t.levels[point.level]}
            </span>
            {point.confidence !== null && (
              <span className={styles.horizonMeta}>
                {t.modelConfidence} {formatPercentLocale(point.confidence * 100, locale)}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
