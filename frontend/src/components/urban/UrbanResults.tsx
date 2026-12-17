import { useId, useMemo } from 'react';
import type { CSSProperties, HTMLAttributes } from 'react';
import { formatOccupancy, formatPercentLocale, getCongestionMessages, type Language } from '../../i18n/congestion';
import { formatDayMonth, getUrbanMessages } from '../../i18n/urban';
import type { CongestionResults, CrowdLevel, DataSource } from '../../types/congestion';
import { CROWD_LEVELS } from '../../types/congestion';
import { CROWD_LEVEL_STYLES, CROWD_THRESHOLDS } from '../../utils/congestionLevels';
import {
  buildForecastSeries,
  findHorizonPoint,
  formatClock,
  SUMMARY_HORIZONS,
  type SeriesPoint,
} from '../../utils/forecastSeries';
import { isInWindow, pickQuietDepartures } from '../../utils/quietDepartures';
import type { TimeWindow } from '../../utils/quietDepartures';
import { UrbanIcon } from './UrbanIcon';

export interface UrbanResultsProps {
  results: CongestionResults;
  dataSource?: DataSource;
  language?: Language;
  /** Re-runs the query for another forecast point ("Bu saati seç"). */
  onPickTime?: (date: Date) => void;
  /** Travel window chosen in the form (SCRUM-24). Quieter times outside it are not suggested. */
  timeWindow?: TimeWindow;
}

const SCALE = [
  { level: 'Low', size: CROWD_THRESHOLDS.mediumFrom },
  { level: 'Medium', size: CROWD_THRESHOLDS.highFrom - CROWD_THRESHOLDS.mediumFrom },
  { level: 'High', size: CROWD_THRESHOLDS.highTo - CROWD_THRESHOLDS.highFrom },
  { level: 'Very High', size: 100 - CROWD_THRESHOLDS.highTo },
] as const;
const TICKS = [0, CROWD_THRESHOLDS.mediumFrom, CROWD_THRESHOLDS.highFrom, CROWD_THRESHOLDS.highTo, 100];
const LEVEL_TEXT_VAR: Record<CrowdLevel, string> = {
  Low: 'var(--u-lowtext)',
  Medium: 'var(--u-midtext)',
  High: 'var(--u-hightext)',
  'Very High': 'var(--u-verytext)',
};

function levelVars(level: CrowdLevel): CSSProperties {
  return { '--lv': CROWD_LEVEL_STYLES[level].color, '--lvtext': LEVEL_TEXT_VAR[level] } as CSSProperties;
}

function Level({ level, language }: { level: CrowdLevel; language: Language }) {
  return (
    <span className="tpu-level" style={levelVars(level)} data-level={level}>
      <i className="tpu-dot" aria-hidden="true" />
      {getCongestionMessages(language).levels[level]}
    </span>
  );
}

/** Big number with a small percent sign, in the order the language writes it (%76 / 76%). */
function Metric({ value, language }: { value: number; language: Language }) {
  const text = formatOccupancy(value, language);
  const number = text.replace('%', '');
  return (
    <div className="tpu-metric" data-testid="occupancy-value" aria-label={text}>
      {language === 'tr' ? (
        <>
          <small>%</small>
          {number}
        </>
      ) : (
        <>
          {number}
          <small>%</small>
        </>
      )}
    </div>
  );
}

function Card({ className, children, ...rest }: HTMLAttributes<HTMLElement>) {
  return (
    <article className={['tpu-card', className].filter(Boolean).join(' ')} {...rest}>
      {children}
    </article>
  );
}

/**
 * Results for the Urban Signature design: status card, horizontal hourly
 * forecast (departure + model's +1/+3/+6 hours) and quieter departures.
 * Values are never invented: hours the model did not return stay empty.
 */
export function UrbanResults({ results, dataSource = 'live', language = 'tr', onPickTime, timeWindow }: UrbanResultsProps) {
  const t = getUrbanMessages(language);
  const c = getCongestionMessages(language);
  const series = useMemo(() => buildForecastSeries(results.forecast), [results.forecast]);
  const departure = series.points.find((point) => point.minutes === 0) ?? null;
  const quiet = useMemo(() => pickQuietDepartures(series, results.suggestions, undefined, timeWindow), [series, results.suggestions, timeWindow]);
  const uid = useId();
  const chartTitleId = `${uid}-chart`;
  const quietTitleId = `${uid}-quiet`;

  if (!departure) {
    return (
      <div className="tpu-card tpu-state" role="status" data-testid="results-insufficient">
        <div>
          <div className="tpu-stateicon"><UrbanIcon name="alert" /></div>
          <h3>{t.insufficientTitle}</h3>
          <p className="tpu-sub">{t.insufficientText}</p>
        </div>
      </div>
    );
  }

  const rows: Array<{ horizon: number; point: SeriesPoint | null }> = [
    { horizon: 0, point: departure },
    ...SUMMARY_HORIZONS.map((hours) => ({ horizon: hours, point: findHorizonPoint(series, hours) })),
  ];
  const shown = rows.flatMap((row) => (row.point ? [row.point] : []));
  const minimum = Math.min(...shown.map((point) => point.occupancy));
  // A "lowest" mark needs something to compare: at least two forecast values. It compares every
  // shown row (also rows outside the range), so it is a plain "lowest occupancy" and never a
  // travel suggestion; suggestions are the "quieter times" card (FR-03).
  const canCompare = shown.length >= 2;
  const bestLabel = t.lowest;
  // FR-02 rows are always shown; only times inside the user's range can be picked (FR-03).
  const pickable = (point: SeriesPoint) => !timeWindow || isInWindow(point.date, timeWindow);
  const level = departure.level;
  const levelIndex = CROWD_LEVELS.indexOf(level);
  const marker = Math.min(100, Math.max(0, departure.occupancy));
  const confidence = departure.confidence;
  const confidenceLabel = dataSource === 'mock' ? t.sampleConfidence : t.confidence;
  const pick = (point: SeriesPoint) => onPickTime?.(point.date);

  return (
    <div className="tpu-cards" data-testid="results-panel">
      <Card className="tpu-status" aria-label={`${results.route.code ?? results.route.name} — ${t.crowding}`}>
        <div className="tpu-statushead">
          <div className="tpu-routeline">
            {results.route.code && <span className="tpu-routebadge">{results.route.code}</span>}
            <span className="tpu-route-name">{results.route.name}</span>
          </div>
          <span className="tpu-when">
            {[results.stop?.name, formatDayMonth(departure.date, language), formatClock(departure.date)]
              .filter(Boolean)
              .join(' · ')}
          </span>
        </div>
        <div className="tpu-statusbody">
          <div>
            <div className="tpu-metric-label">{t.crowding}</div>
            <Metric value={departure.occupancy} language={language} />
            <span data-testid="crowd-level">
              <Level level={level} language={language} />
            </span>
            <p className="tpu-level-desc">{t.levelDescriptions[levelIndex]}</p>
          </div>
          <div>
            <div className="tpu-scale-title">
              <span>{t.scale}</span>
              <span>
                {t.capacity} {formatPercentLocale(100, language)}
              </span>
            </div>
            <div
              className="tpu-scale"
              role="meter"
              aria-label={t.crowding}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(departure.occupancy)}
              aria-valuetext={c.meterValueText(formatOccupancy(departure.occupancy, language), c.levels[level])}
            >
              {SCALE.map((segment) => (
                <div
                  key={segment.level}
                  className={`tpu-seg${segment.level === level ? ' active' : ''}`}
                  style={{ flex: segment.size, background: CROWD_LEVEL_STYLES[segment.level].color }}
                />
              ))}
              <i className="tpu-marker" style={{ left: `${marker}%` }} />
            </div>
            <div className="tpu-scaleticks" aria-hidden="true">
              {TICKS.map((tick) => (
                <span key={tick} style={{ left: `${tick}%` }}>
                  {tick}
                </span>
              ))}
            </div>
            <div className="tpu-legend" aria-hidden="true">
              {CROWD_LEVELS.map((item) => (
                <span key={item}>
                  <i style={{ background: CROWD_LEVEL_STYLES[item].color }} />
                  {c.levels[item]}
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className="tpu-statusfoot">
          <span>
            {t.departure} <b>{formatClock(departure.date)}</b>
          </span>
          {confidence !== null && (
            <span className="tpu-confidence">
              <UrbanIcon name="shield" />
              {confidenceLabel} <b data-testid="confidence-value">{formatPercentLocale(confidence * 100, language)}</b>
            </span>
          )}
        </div>
      </Card>

      <div className="tpu-lower">
        <Card aria-labelledby={chartTitleId}>
          <div className="tpu-cardhead">
            <div>
              <h3 id={chartTitleId}>{t.chart}</h3>
              <p className="tpu-sub">{t.chartSub}</p>
            </div>
            <span className="tpu-tag">+6h</span>
          </div>
          <div className="tpu-departure-table" role="table" aria-label={t.chart}>
            <div className="tpu-departure-header" role="row">
              <span role="columnheader">{t.time}</span>
              <span role="columnheader">{t.condition}</span>
              <span role="columnheader">{t.occupancy}</span>
            </div>
            {rows.map(({ horizon, point }) => {
              if (!point) {
                return (
                  <div key={horizon} className="tpu-departure-row missing" role="row" data-testid={`horizon-${horizon}`}>
                    <div className="tpu-departure-time" role="cell">
                      <strong>—</strong>
                      <small>{c.horizon(horizon)}</small>
                    </div>
                    <div className="tpu-forecast-level" role="cell">
                      <span className="tpu-missing-text">{c.noForecast}</span>
                    </div>
                    <div className="tpu-forecast-end" role="cell">
                      <strong className="tpu-departure-value">—</strong>
                    </div>
                  </div>
                );
              }
              const isQuietest = canCompare && point.occupancy === minimum;
              const day = formatDayMonth(point.date, language);
              const note = horizon === 0 ? t.selected : c.horizon(horizon);
              return (
                <div
                  key={horizon}
                  className={['tpu-departure-row', horizon === 0 && 'chosen', horizon > 0 && !pickable(point) && 'outside', isQuietest && 'quietest'].filter(Boolean).join(' ')}
                  role="row"
                  data-testid={`horizon-${horizon}`}
                  data-level={point.level}
                >
                  <div className="tpu-departure-time" role="cell">
                    <strong>
                      <time dateTime={point.date.toISOString()}>{formatClock(point.date)}</time>
                    </strong>
                    <small>
                      {day} · {note}
                      {point.dayOffset > 0 && ` · ${c.nextDay}`}
                      {horizon > 0 && !pickable(point) && (
                        <span data-testid="outside-range"> · {t.outsideRange}</span>
                      )}
                    </small>
                    {isQuietest && (
                      <span className="tpu-quietest-label" title={t.bestHint} data-testid="quietest-label">
                        {bestLabel}
                      </span>
                    )}
                  </div>
                  <div className="tpu-forecast-level" role="cell">
                    <Level level={point.level} language={language} />
                    <div className="tpu-forecast-track" aria-hidden="true">
                      <span
                        style={{
                          width: `${Math.min(100, Math.max(0, point.occupancy))}%`,
                          background: CROWD_LEVEL_STYLES[point.level].color,
                        }}
                      />
                    </div>
                  </div>
                  <div className="tpu-forecast-end" role="cell">
                    <strong className="tpu-departure-value">{formatOccupancy(point.occupancy, language)}</strong>
                    {horizon > 0 && onPickTime && pickable(point) && (
                      <button
                        type="button"
                        className="tpu-forecast-pick"
                        aria-label={`${t.chooseTime}: ${day} ${formatClock(point.date)}`}
                        title={t.chooseTime}
                        onClick={() => pick(point)}
                      >
                        <UrbanIcon name="arrow" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          {series.skipped > 0 && <p className="tpu-sub tpu-skipped">{c.skipped(series.skipped)}</p>}
        </Card>

        <Card aria-labelledby={quietTitleId}>
          <div className="tpu-cardhead">
            <div>
              <h3 id={quietTitleId}>{t.quiet}</h3>
              <p className="tpu-sub">{t.quietSub}</p>
            </div>
            <UrbanIcon name="clock" />
          </div>
          {quiet.length ? (
            <div className="tpu-quiet-list">
              {quiet.map((item) => {
                const day = formatDayMonth(item.date, language);
                return (
                  <button
                    key={item.date.getTime()}
                    className="tpu-quiet-option"
                    type="button"
                    data-testid="least-item"
                    onClick={() => onPickTime?.(item.date)}
                    disabled={!onPickTime}
                  >
                    {/* Visible text stays in the accessible name; the action is added for screen readers only. */}
                    {/* Whitespace between the parts keeps words apart in the accessible name; flex and grid ignore it visually. */}
                    <span className="tpu-sr-only">{t.chooseTime}:</span>{' '}
                    <span className="tpu-quiet-top">
                      <time className="tpu-quiet-time" dateTime={item.date.toISOString()}>
                        {formatClock(item.date)}
                      </time>
                      <UrbanIcon name="arrow" />
                    </span>{' '}
                    <span className="tpu-quiet-date">{day}</span>{' '}
                    <span className="tpu-quiet-bottom">
                      <strong data-testid="least-occupancy">{formatOccupancy(item.occupancy, language)}</strong>{' '}
                      <Level level={item.level} language={language} />
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="tpu-sub tpu-quiet-none">{timeWindow ? t.quietNone : t.quietNoneLater}</p>
          )}
        </Card>
      </div>
    </div>
  );
}
