import { useId, useRef, useState } from 'react';
import { useElementWidth } from '../../hooks/useElementWidth';
import {
  formatOccupancy,
  formatPercentLocale,
  formatShortDate,
  getCongestionMessages,
  type Locale,
} from '../../i18n/congestion';
import { CROWD_LEVELS } from '../../types/congestion';
import { CROWD_LEVEL_STYLES, CROWD_THRESHOLDS } from '../../utils/congestionLevels';
import { formatClock, type ForecastSeries } from '../../utils/forecastSeries';
import styles from './HourlyCrowdingForecast.module.css';

export interface CrowdingForecastChartProps {
  series: ForecastSeries;
  locale?: Locale;
}

const LEVEL_BANDS = [
  { level: 'Low', from: 0, to: CROWD_THRESHOLDS.mediumFrom },
  { level: 'Medium', from: CROWD_THRESHOLDS.mediumFrom, to: CROWD_THRESHOLDS.highFrom },
  { level: 'High', from: CROWD_THRESHOLDS.highFrom, to: CROWD_THRESHOLDS.highTo },
  { level: 'Very High', from: CROWD_THRESHOLDS.highTo, to: 100 },
] as const;

const Y_TICKS = [0, CROWD_THRESHOLDS.mediumFrom, CROWD_THRESHOLDS.highFrom, CROWD_THRESHOLDS.highTo, 100];

/** Dependency-free SVG line chart of the hourly forecast. */
export function CrowdingForecastChart({ series, locale = 'en' }: CrowdingForecastChartProps) {
  const t = getCongestionMessages(locale);
  const containerRef = useRef<HTMLDivElement>(null);
  const width = useElementWidth(containerRef);
  const [active, setActive] = useState<number | null>(null);
  // Keeps the last shown point so the tooltip can fade out in place.
  const [lastActive, setLastActive] = useState<number | null>(null);
  if (active !== null && active !== lastActive) setLastActive(active);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const gradientId = `fc-area-${uid}`;
  const tooltipId = `fc-tip-${uid}`;

  const compact = width < 520;
  const height = compact ? 232 : 284;
  const margin = { top: 32, right: compact ? 14 : 96, bottom: 46, left: compact ? 38 : 44 };
  const innerWidth = Math.max(40, width - margin.left - margin.right);
  const innerHeight = height - margin.top - margin.bottom;
  const x = (minutes: number) => margin.left + (minutes / series.windowMinutes) * innerWidth;
  const y = (occupancy: number) => margin.top + (1 - occupancy / 100) * innerHeight;
  const baseline = y(0);

  const activePoint = active === null ? null : series.points[active] ?? null;
  const shownIndex = active ?? lastActive;
  const tooltipPoint = shownIndex === null ? null : series.points[shownIndex] ?? null;
  const tooltipLeft = tooltipPoint ? Math.min(Math.max(x(tooltipPoint.minutes), 84), width - 84) : 0;

  return (
    <div className={styles.chartFrame} ref={containerRef}>
      <svg
        className={styles.chartSvg}
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={t.tableCaption}
        data-testid="forecast-chart"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" className={styles.areaStopTop} />
            <stop offset="100%" className={styles.areaStopBottom} />
          </linearGradient>
        </defs>

        {/* Crowd level bands */}
        <g aria-hidden="true">
          {LEVEL_BANDS.map((band) => (
            <rect
              key={band.level}
              x={margin.left}
              y={y(band.to)}
              width={innerWidth}
              height={y(band.from) - y(band.to)}
              fill={CROWD_LEVEL_STYLES[band.level].color}
              className={styles.band}
            />
          ))}
          {!compact &&
            LEVEL_BANDS.map((band) => (
              <text
                key={`label-${band.level}`}
                x={margin.left + innerWidth + 12}
                y={(y(band.from) + y(band.to)) / 2}
                className={styles.bandLabel}
                style={{
                  ['--band-text' as string]: CROWD_LEVEL_STYLES[band.level].textColor,
                  ['--band-color' as string]: CROWD_LEVEL_STYLES[band.level].color,
                }}
                dominantBaseline="middle"
              >
                {t.levels[band.level]}
              </text>
            ))}
          {Y_TICKS.map((tick) => (
            <g key={`y-${tick}`}>
              <line
                x1={margin.left}
                x2={margin.left + innerWidth}
                y1={y(tick)}
                y2={y(tick)}
                className={tick === 0 ? styles.axisLine : styles.gridLine}
              />
              <text x={margin.left - 8} y={y(tick)} className={styles.axisText} textAnchor="end" dominantBaseline="middle">
                {formatPercentLocale(tick, locale)}
              </text>
            </g>
          ))}
        </g>

        {/* Midnight marker */}
        {series.midnightMinutes !== null && series.departure && (
          <g aria-hidden="true" data-testid="midnight-marker">
            <line
              x1={x(series.midnightMinutes)}
              x2={x(series.midnightMinutes)}
              y1={margin.top - 14}
              y2={baseline}
              className={styles.midnightLine}
            />
            {/* Near the right edge (narrow charts) the date sits left of the line so it is not clipped. */}
            <text
              x={x(series.midnightMinutes) + (x(series.midnightMinutes) > width - 72 ? -6 : 6)}
              y={margin.top - 8}
              textAnchor={x(series.midnightMinutes) > width - 72 ? 'end' : 'start'}
              className={styles.midnightText}
            >
              {formatShortDate(
                new Date(series.departure.getFullYear(), series.departure.getMonth(), series.departure.getDate() + 1),
                locale,
              )}
            </text>
          </g>
        )}

        {/* X axis */}
        <g aria-hidden="true">
          {series.ticks.map((tick, index) => {
            // On very narrow charts label every other hour (first and last always shown).
            const tickSpacing = innerWidth / Math.max(1, series.ticks.length - 1);
            const showLabel =
              tickSpacing >= 44 || index === 0 || index === series.ticks.length - 1 || index % 2 === 0;
            const firstOfNewDay = tick.dayOffset > 0 && series.ticks[index - 1]?.dayOffset !== tick.dayOffset;
            return (
              <g key={`x-${tick.minutes}`}>
                <line x1={x(tick.minutes)} x2={x(tick.minutes)} y1={baseline} y2={baseline + 5} className={styles.axisLine} />
                {showLabel && (
                  <text
                    x={x(tick.minutes)}
                    y={baseline + 19}
                    textAnchor="middle"
                    className={index === 0 ? styles.axisTextStrong : styles.axisText}
                  >
                    {formatClock(tick.date)}
                  </text>
                )}
                {firstOfNewDay && (
                  <text x={x(tick.minutes)} y={baseline + 34} textAnchor="middle" className={styles.axisDayText}>
                    {t.nextDay}
                  </text>
                )}
              </g>
            );
          })}
        </g>

        {/* Area + line, revealed left to right */}
        <g className={styles.plot}>
          {series.segments.map((segment) => (
            <polygon
              key={`area-${segment.from.minutes}`}
              points={`${x(segment.from.minutes)},${y(segment.from.occupancy)} ${x(segment.to.minutes)},${y(segment.to.occupancy)} ${x(segment.to.minutes)},${baseline} ${x(segment.from.minutes)},${baseline}`}
              fill={`url(#${gradientId})`}
              className={segment.hasGap ? styles.areaGap : styles.area}
            />
          ))}
          {series.segments.map((segment) => (
            <line
              key={`line-${segment.from.minutes}`}
              x1={x(segment.from.minutes)}
              y1={y(segment.from.occupancy)}
              x2={x(segment.to.minutes)}
              y2={y(segment.to.occupancy)}
              className={segment.hasGap ? styles.lineGap : styles.line}
              data-gap={segment.hasGap}
            />
          ))}
        </g>

        {/* Data points */}
        <g>
          {series.points.map((point, index) => {
            const level = CROWD_LEVEL_STYLES[point.level];
            const value = formatOccupancy(point.occupancy, locale);
            const isActive = active === index;
            const px = x(point.minutes);
            const labelAnchor = px - margin.left < 22 ? 'start' : margin.left + innerWidth - px < 22 ? 'end' : 'middle';
            const labelDx = labelAnchor === 'start' ? 7 : labelAnchor === 'end' ? -7 : 0;
            return (
              <g
                key={`pt-${point.minutes}`}
                className={styles.point}
                data-active={isActive}
                data-level={point.level}
                transform={`translate(${x(point.minutes)} ${y(point.occupancy)})`}
                style={{ ['--i' as string]: index }}
                tabIndex={0}
                role="img"
                aria-label={t.pointLabel(formatClock(point.date), value, t.levels[point.level])}
                aria-describedby={isActive ? tooltipId : undefined}
                onMouseEnter={() => setActive(index)}
                onMouseLeave={(event) => {
                  // Touch devices send mouseleave right after a tap; keep the tooltip while the point has focus.
                  if (document.activeElement === event.currentTarget) return;
                  setActive((current) => (current === index ? null : current));
                }}
                onFocus={() => setActive(index)}
                onBlur={() => setActive((current) => (current === index ? null : current))}
                onClick={() => setActive(index)}
              >
                <circle r={16} className={styles.pointHit} />
                <circle r={5.5} fill={level.color} className={styles.pointDot} />
                <text x={labelDx} y={-13} textAnchor={labelAnchor} className={styles.pointValue}>
                  {value}
                </text>
              </g>
            );
          })}
        </g>
      </svg>

      <div
        id={tooltipId}
        role="tooltip"
        className={styles.tooltip}
        data-visible={activePoint !== null}
        aria-hidden={activePoint === null}
        style={tooltipPoint ? { left: tooltipLeft, top: y(tooltipPoint.occupancy) } : { left: 0, top: 0 }}
        data-testid="forecast-tooltip"
      >
        {tooltipPoint && (
          <>
            <span className={styles.tooltipTime}>
              {formatClock(tooltipPoint.date)}
              <span className={styles.tooltipMeta}>
                {tooltipPoint.minutes === 0 ? t.departure : t.horizon(tooltipPoint.horizonHours)}
                {tooltipPoint.dayOffset > 0 ? ` · ${t.nextDay}` : ''}
              </span>
            </span>
            <span className={styles.tooltipValue}>{formatOccupancy(tooltipPoint.occupancy, locale)}</span>
            <span className={styles.tooltipLevel}>
              <span
                className={styles.levelDot}
                style={{ background: CROWD_LEVEL_STYLES[tooltipPoint.level].color }}
                aria-hidden="true"
              />
              {t.levels[tooltipPoint.level]}
            </span>
            {tooltipPoint.confidence !== null && (
              <span className={styles.tooltipMeta}>
                {t.modelConfidence}: {formatPercentLocale(tooltipPoint.confidence * 100, locale)}
              </span>
            )}
          </>
        )}
      </div>

      <ul className={styles.legend} aria-hidden="true">
        {CROWD_LEVELS.map((level) => (
          <li key={level}>
            <span className={styles.legendSwatch} style={{ background: CROWD_LEVEL_STYLES[level].color }} />
            {t.levels[level]} <span className={styles.legendRange}>{t.levelRanges[level]}</span>
          </li>
        ))}
        {series.segments.some((segment) => segment.hasGap) && (
          <li data-testid="gap-legend">
            <svg width="22" height="8" aria-hidden="true">
              <line x1="1" y1="4" x2="21" y2="4" className={styles.lineGap} />
            </svg>
            {t.gapLegend}
          </li>
        )}
      </ul>
    </div>
  );
}
