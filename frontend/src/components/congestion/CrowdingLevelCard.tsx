import type { CSSProperties } from 'react';
import type { CrowdingPrediction, DataSource } from '../../types/congestion';
import {
  CROWD_LEVEL_STYLES,
  CROWD_THRESHOLDS,
  clampOccupancy,
  isValidOccupancy,
  resolveCrowdLevel,
} from '../../utils/congestionLevels';
import { formatPercent, formatTravelTime } from '../../utils/formatters';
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
  className,
}: CrowdingLevelCardProps) {
  const rootClass = [styles.card, className].filter(Boolean).join(' ');

  if (isLoading) {
    return (
      <article className={rootClass} aria-busy="true" aria-label="Loading crowding prediction">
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
        <p className={styles.stateTitle}>Prediction unavailable</p>
        <p className={styles.stateText}>{errorMessage}</p>
      </article>
    );
  }

  if (!prediction || !isValidOccupancy(prediction.predictedOccupancy)) {
    return (
      <article className={`${rootClass} ${styles.stateCard}`}>
        <p className={styles.stateTitle}>Not enough data</p>
        <p className={styles.stateText}>
          There is not enough historical data to predict crowding for this selection.
        </p>
      </article>
    );
  }

  const occupancy = clampOccupancy(prediction.predictedOccupancy);
  const level = resolveCrowdLevel(occupancy, prediction.crowdLevel);
  const levelStyle = CROWD_LEVEL_STYLES[level];
  const travel = formatTravelTime(prediction.travelTime);
  const confidence =
    typeof prediction.confidenceScore === 'number' && Number.isFinite(prediction.confidenceScore)
      ? Math.min(1, Math.max(0, prediction.confidenceScore))
      : null;

  return (
    <article
      className={rootClass}
      data-level={level}
      aria-label={`Crowding forecast for ${prediction.lineCode ?? prediction.routeName}`}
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
              <span className={styles.visuallyHidden}>Stop: </span>
              {prediction.stopName}
            </p>
          )}
        </div>
        {dataSource === 'mock' && (
          <span className={styles.sourceBadge} title="Sample values — not a live model prediction">
            Sample data
          </span>
        )}
      </header>

      <div className={styles.body}>
        <div className={styles.valueRow}>
          <div className={styles.valueBlock}>
            <span className={styles.caption}>Predicted occupancy</span>
            <span className={styles.value} data-testid="occupancy-value">
              {formatPercent(occupancy)}
            </span>
          </div>
          <span className={styles.levelPill} data-testid="crowd-level">
            <span className={styles.levelDot} aria-hidden="true" />
            {levelStyle.label}
          </span>
        </div>
        <p className={styles.levelDescription}>{levelStyle.description}</p>
      </div>

      <div className={styles.gauge}>
        <div
          className={styles.gaugeTrack}
          role="meter"
          aria-label="Predicted occupancy"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(occupancy)}
          aria-valuetext={`${formatPercent(occupancy)}, ${levelStyle.label} crowding`}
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
          <span className={styles.metaLabel}>Travel time</span>
          <span className={styles.metaValue}>
            {travel ? (
              <>
                <time dateTime={prediction.travelTime.replace(' ', 'T')}>{travel.time}</time>
                <span className={styles.metaSub}> · {travel.date}</span>
              </>
            ) : (
              prediction.travelTime
            )}
          </span>
        </div>
        {confidence !== null && (
          <div className={`${styles.meta} ${styles.metaRight}`}>
            <span className={styles.metaLabel}>Model confidence</span>
            <span className={styles.metaValue} data-testid="confidence-value">
              {formatPercent(confidence * 100)}
            </span>
          </div>
        )}
      </footer>
    </article>
  );
}
