import type { CSSProperties } from 'react';
import type { CrowdingPrediction, DataSource } from '../../types/congestion';
import {
  CROWD_LEVEL_STYLES,
  CROWD_THRESHOLDS,
  clampOccupancy,
  isValidOccupancy,
  resolveCrowdLevel,
} from '../../utils/congestionLevels';
import {
  formatOccupancy,
  formatPercentLocale,
  formatShortDate,
  getCongestionMessages,
  type Language,
} from '../../i18n/congestion';
import { formatClock, parseLocalDateTime } from '../../utils/forecastSeries';
import { TransportIcon } from './TransportIcon';
import styles from './CrowdingLevelCard.module.css';

export interface CrowdingLevelCardProps {
  /** Prediction to display. `null` renders the empty / insufficient-data state. */
  prediction: CrowdingPrediction | null;
  /** Shows a skeleton while a request is in flight. */
  isLoading?: boolean;
  /** Error text to show instead of the prediction. */
  errorMessage?: string;
  /** Marks sample values so they are never mistaken for real model output. */
  dataSource?: DataSource;
  /** UI language, same values as the route form (`'tr' | 'en'`). Defaults to English. */
  language?: Language;
  className?: string;
}

const GAUGE_SEGMENTS = [
  { level: 'Low', from: 0, to: CROWD_THRESHOLDS.mediumFrom },
  { level: 'Medium', from: CROWD_THRESHOLDS.mediumFrom, to: CROWD_THRESHOLDS.highFrom },
  { level: 'High', from: CROWD_THRESHOLDS.highFrom, to: CROWD_THRESHOLDS.highTo },
  { level: 'Very High', from: CROWD_THRESHOLDS.highTo, to: 100 },
] as const;

const GAUGE_TICKS = [0, CROWD_THRESHOLDS.mediumFrom, CROWD_THRESHOLDS.highFrom, CROWD_THRESHOLDS.highTo, 100];

export function CrowdingLevelCard({
  prediction,
  isLoading = false,
  errorMessage,
  dataSource = 'live',
  language = 'en',
  className,
}: CrowdingLevelCardProps) {
  const t = getCongestionMessages(language);
  const rootClass = [styles.card, className].filter(Boolean).join(' ');

  if (isLoading) {
    return (
      <article className={rootClass} aria-busy="true" aria-label={t.loadingPrediction}>
        <div className={styles.skeletonHeader} />
        <div className={styles.skeletonValue} />
        <div className={styles.skeletonBar} />
        <div className={styles.skeletonFooter} />
      </article>
    );
  }

  if (errorMessage) {
    return (
      <article className={`${rootClass} ${styles.stateCard}`} role="alert">
        <p className={styles.stateTitle}>{t.predictionUnavailable}</p>
        <p className={styles.stateText}>{errorMessage}</p>
      </article>
    );
  }

  if (!prediction || !isValidOccupancy(prediction.predictedOccupancy)) {
    return (
      <article className={`${rootClass} ${styles.stateCard}`}>
        <p className={styles.stateTitle}>{t.notEnoughData}</p>
        <p className={styles.stateText}>{t.notEnoughDataText}</p>
      </article>
    );
  }

  const occupancy = clampOccupancy(prediction.predictedOccupancy);
  const level = resolveCrowdLevel(occupancy, prediction.crowdLevel);
  const levelStyle = CROWD_LEVEL_STYLES[level];
  const travelDate = parseLocalDateTime(prediction.travelTime);
  const levelLabel = t.levels[level];
  const value = formatOccupancy(occupancy, language);
  const confidence =
    typeof prediction.confidenceScore === 'number' && Number.isFinite(prediction.confidenceScore)
      ? Math.min(1, Math.max(0, prediction.confidenceScore))
      : null;

  return (
    <article
      className={rootClass}
      data-level={level}
      aria-label={t.cardAriaLabel(prediction.lineCode ?? prediction.routeName)}
      style={
        {
          '--level-color': levelStyle.color,
          '--level-text': levelStyle.textColor,
          '--level-tint': levelStyle.tint,
        } as CSSProperties
      }
    >
      <header className={styles.header}>
        <div className={styles.routeIcon}>
          <TransportIcon type={prediction.transportType} />
        </div>
        <div className={styles.routeInfo}>
          <div className={styles.routeTitleRow}>
            {prediction.lineCode && <span className={styles.lineCode}>{prediction.lineCode}</span>}
            <h3 className={styles.routeName}>{prediction.routeName}</h3>
          </div>
          {prediction.stopName && (
            <p className={styles.stopName}>
              <span className={styles.visuallyHidden}>{t.stopPrefix} </span>
              {prediction.stopName}
            </p>
          )}
        </div>
        {dataSource === 'mock' && (
          <span className={styles.sourceBadge} title={t.sampleDataHint}>
            {t.sampleData}
          </span>
        )}
      </header>

      <div className={styles.body}>
        <div className={styles.valueRow}>
          <div className={styles.valueBlock}>
            <span className={styles.caption}>{t.predictedOccupancy}</span>
            <span className={styles.value} data-testid="occupancy-value">
              {value}
            </span>
          </div>
          <span className={styles.levelPill} data-testid="crowd-level">
            <span className={styles.levelDot} aria-hidden="true" />
            {levelLabel}
          </span>
        </div>
        <p className={styles.levelDescription}>{t.levelDescriptions[level]}</p>
      </div>

      <div className={styles.gauge}>
        <div
          className={styles.gaugeTrack}
          role="meter"
          aria-label={t.predictedOccupancy}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(occupancy)}
          aria-valuetext={t.meterValueText(value, levelLabel)}
        >
          {GAUGE_SEGMENTS.map((segment) => (
            <span
              key={segment.level}
              className={styles.gaugeSegment}
              data-active={segment.level === level}
              style={{
                flex: `${segment.to - segment.from} 1 0`,
                background: CROWD_LEVEL_STYLES[segment.level].color,
              }}
            />
          ))}
          <span className={styles.gaugeMarker} style={{ left: `${occupancy}%` }} aria-hidden="true" />
        </div>
        <div className={styles.gaugeTicks} aria-hidden="true">
          {GAUGE_TICKS.map((tick) => (
            <span key={tick} style={{ left: `${tick}%` }}>
              {tick}
            </span>
          ))}
        </div>
      </div>

      <footer className={styles.footer}>
        <div className={styles.meta}>
          <span className={styles.metaLabel}>{t.travelTime}</span>
          <span className={styles.metaValue}>
            {travelDate ? (
              <>
                <time dateTime={prediction.travelTime.replace(' ', 'T')}>{formatClock(travelDate)}</time>
                <span className={styles.metaSub}> · {formatShortDate(travelDate, language)}</span>
              </>
            ) : (
              prediction.travelTime
            )}
          </span>
        </div>
        {confidence !== null && (
          <div className={`${styles.meta} ${styles.metaRight}`}>
            <span className={styles.metaLabel}>{t.modelConfidence}</span>
            <span className={styles.metaValue} data-testid="confidence-value">
              {formatPercentLocale(confidence * 100, language)}
            </span>
          </div>
        )}
      </footer>
    </article>
  );
}
