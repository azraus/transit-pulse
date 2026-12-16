import { useId, useMemo, useRef } from 'react';
import type { CSSProperties } from 'react';
import { useInView } from '../../hooks/useInView';
import {
  formatOccupancy,
  formatShortDate,
  getCongestionMessages,
  type CongestionMessages,
  type Language,
} from '../../i18n/congestion';
import type { DataSource, SuggestionInput } from '../../types/congestion';
import { CROWD_LEVEL_STYLES } from '../../utils/congestionLevels';
import { parseLocalDateTime } from '../../utils/forecastSeries';
import {
  buildLeastCrowded,
  MAX_SUGGESTIONS,
  type SuggestionBasis,
  type SuggestionItem,
  type LeastCrowdedResult,
} from '../../utils/leastCrowded';
import styles from './LeastCrowdedHours.module.css';

export interface LeastCrowdedHoursProps {
  /** `suggested_times` strings or richer suggestion objects. `null` renders the empty state. */
  suggestions: ReadonlyArray<SuggestionInput> | null;
  /** Selected departure, "YYYY-MM-DD HH:mm" — used for dates and "next day" labels. */
  departureTime?: string;
  /** True only when the source guarantees an order from least to most crowded. */
  ranked?: boolean;
  /** `model`: backend/ML suggestions. `forecast`: lowest values among the chart's points. */
  basis?: SuggestionBasis;
  /** Number of forecast points compared (shown when `basis` is `forecast`). */
  forecastPointCount?: number;
  isLoading?: boolean;
  errorMessage?: string;
  dataSource?: DataSource;
  language?: Language;
  /** Heading level for the title, so the panel can keep a correct outline. */
  headingLevel?: 2 | 3;
  className?: string;
}

function rankLabel(item: SuggestionItem, index: number, result: LeastCrowdedResult, t: CongestionMessages) {
  if (result.ranking === 'none') return t.suggestion(index + 1);
  if (item.isBest) {
    if (result.ranking === 'model-order') return t.topSuggestion;
    if (item.tiedBest) return t.equallyCalm;
    return result.allBusy ? t.lowestOption : t.bestTime;
  }
  return t.alternative;
}

/** Up to three suggested travel times. Never invents occupancy values or a ranking. */
export function LeastCrowdedHours({
  suggestions,
  departureTime,
  ranked = false,
  basis = 'model',
  forecastPointCount,
  isLoading = false,
  errorMessage,
  dataSource = 'live',
  language = 'en',
  headingLevel = 3,
  className,
}: LeastCrowdedHoursProps) {
  const t = getCongestionMessages(language);
  const rootRef = useRef<HTMLElement>(null);
  const inView = useInView(rootRef);
  const titleId = useId();
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  const result = useMemo(
    () => buildLeastCrowded(suggestions, { departureTime, ranked, basis, max: MAX_SUGGESTIONS }),
    [suggestions, departureTime, ranked, basis],
  );
  const departure = departureTime ? parseLocalDateTime(departureTime) : null;
  const rootClass = [styles.root, className].filter(Boolean).join(' ');

  const title =
    result.status !== 'ready' || result.ranking === 'none'
      ? result.status === 'ready'
        ? t.leastTitleUnranked
        : t.leastTitle
      : result.allBusy
        ? t.leastTitleBusy
        : t.leastTitle;

  const subtitle =
    basis === 'forecast'
      ? t.leastSubtitleForecast
      : departure
        ? t.leastSubtitleModel(formatShortDate(departure, language))
        : null;

  const header = (
    <header className={styles.header}>
      <div>
        <Heading id={titleId} className={styles.title}>
          {title}
        </Heading>
        {subtitle && !isLoading && !errorMessage && result.status === 'ready' && (
          <p className={styles.subtitle}>{subtitle}</p>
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
      <section ref={rootRef} className={rootClass} data-inview={inView} aria-busy="true" aria-label={t.leastLoading}>
        <div className={styles.skeletonTitle} />
        <div className={styles.skeletonRowLarge} />
        <div className={styles.skeletonRow} />
        <div className={styles.skeletonRow} />
      </section>
    );
  }

  if (errorMessage) {
    return (
      <section ref={rootRef} className={rootClass} data-inview={inView} aria-labelledby={titleId}>
        {header}
        <div className={styles.stateBox} role="alert">
          <p className={styles.stateTitle}>{t.leastErrorTitle}</p>
          <p className={styles.stateText}>{errorMessage}</p>
        </div>
      </section>
    );
  }

  if (result.status !== 'ready') {
    const empty = result.status === 'empty';
    return (
      <section ref={rootRef} className={rootClass} data-inview={inView} aria-labelledby={titleId}>
        {header}
        <div className={styles.stateBox} data-testid={empty ? 'least-empty' : 'least-insufficient'}>
          <p className={styles.stateTitle}>{empty ? t.leastEmptyTitle : t.leastInsufficientTitle}</p>
          <p className={styles.stateText}>{empty ? t.leastEmptyText : t.leastInsufficientText}</p>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={rootRef}
      className={rootClass}
      data-inview={inView}
      data-ranking={result.ranking}
      data-all-busy={result.allBusy}
      aria-labelledby={titleId}
    >
      {header}

      {result.allBusy && (
        <p className={`${styles.notice} ${styles.noticeWarning}`} role="note" data-testid="least-all-busy">
          {t.allBusyNotice}
        </p>
      )}
      {result.ranking === 'none' && (
        <p className={styles.notice} role="note" data-testid="least-unranked">
          {t.unrankedNotice}
        </p>
      )}

      <ol className={styles.list} aria-label={t.leastListLabel}>
        {result.items.map((item, index) => {
          const level = item.level ? CROWD_LEVEL_STYLES[item.level] : null;
          const style = level
            ? ({ '--level-color': level.color, '--level-text': level.textColor, '--level-tint': level.tint } as CSSProperties)
            : undefined;
          const label = rankLabel(item, index, result, t);
          return (
            <li
              key={item.key}
              className={styles.item}
              data-best={item.isBest && !result.allBusy}
              data-highlight={item.isBest}
              data-level={item.level ?? undefined}
              data-testid="least-item"
              style={style}
            >
              <span className={styles.rank}>{label}</span>
              <span className={styles.timeBlock}>
                <time className={styles.time} dateTime={item.date ? item.date.toISOString() : item.time}>
                  {item.time}
                </time>
                {item.dayOffset !== null && item.dayOffset > 0 && (
                  <span className={styles.tag}>{t.nextDay}</span>
                )}
                {item.beforeDeparture && <span className={styles.tagMuted}>{t.beforeDeparture}</span>}
              </span>
              <span className={styles.valueBlock}>
                {item.occupancy !== null ? (
                  <span className={styles.value} data-testid="least-occupancy">
                    {formatOccupancy(item.occupancy, language)}
                  </span>
                ) : (
                  <span className={styles.valueMissing} data-testid="least-occupancy-missing">
                    {t.occupancyNotProvided}
                  </span>
                )}
                {item.level && (
                  <span className={styles.pill}>
                    <span className={styles.dot} aria-hidden="true" />
                    {t.levels[item.level]}
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ol>

      {basis === 'forecast' && (
        <p className={styles.footnote}>{t.forecastBasisNote(forecastPointCount ?? result.items.length)}</p>
      )}
      {result.skipped > 0 && <p className={styles.footnote}>{t.leastSkipped(result.skipped)}</p>}
    </section>
  );
}
