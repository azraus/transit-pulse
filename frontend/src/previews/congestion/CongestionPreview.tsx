import { CrowdingLevelCard } from '../../components/congestion';
import { MOCK_CROWDING_PREDICTIONS } from '../../mocks/predictionMock';
import { CROWD_LEVELS } from '../../types/congestion';
import { CROWD_LEVEL_STYLES } from '../../utils/congestionLevels';
import styles from './CongestionPreview.module.css';
import { ForecastPreview, ForecastStatesPreview } from './ForecastPreview';
import { ResultsPanelPreview } from './ResultsPanelPreview';

/**
 * Development preview for SCRUM-23 congestion components (open /preview.html).
 * Not part of the production bundle; real screens import the components
 * from `components/congestion` directly.
 */
export default function CongestionPreview() {
  return (
    <>
      <header className={styles.topbar}>
        <div className={styles.topbarInner}>
          <div className={styles.brand}>
            <span className={styles.brandMark} aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round">
                <path d="M3 12h4l3-7 4 14 3-7h4" />
              </svg>
            </span>
            TransitPulse
          </div>
          <span className={styles.topbarMeta}>Congestion visualization · Component preview</span>
        </div>
      </header>

      <main className={styles.main}>
        <div className={styles.pageHeader}>
          <p className={styles.eyebrow}>SCRUM-23 · Congestion visualization</p>
          <h1 className={styles.title}>Crowding level overview</h1>
          <p className={styles.subtitle}>
            Predicted occupancy for a selected line, stop and travel time, grouped into four
            colour-coded crowd levels.
          </p>
        </div>

        <p className={styles.notice} role="note">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v5M12 16h.01" />
          </svg>
          <span>
            Preview with sample data. The backend API is not connected yet, so the values below
            are not real model predictions.
          </span>
        </p>

        <section className={styles.section} aria-labelledby="panel-title">
          <h2 id="panel-title" className={styles.sectionTitle}>
            Results panel
          </h2>
          <p className={styles.sectionText}>
            Crowding card, hourly forecast and least crowded hours from one shared data object. “Form column”
            shows the width next to the route form.
          </p>
          <ResultsPanelPreview />
        </section>

        <section className={styles.section} aria-labelledby="levels-title">
          <h2 id="levels-title" className={styles.sectionTitle}>
            Crowd levels
          </h2>
          <p className={styles.sectionText}>
            Thresholds follow the ML model (<code>ml/scripts/predict.py</code>).
          </p>
          <ul className={styles.legend}>
            {CROWD_LEVELS.map((level) => (
              <li key={level}>
                <span className={styles.swatch} style={{ background: CROWD_LEVEL_STYLES[level].color }} />
                <strong>{CROWD_LEVEL_STYLES[level].label}</strong> {CROWD_LEVEL_STYLES[level].range}
              </li>
            ))}
          </ul>
          <div className={styles.grid}>
            {MOCK_CROWDING_PREDICTIONS.map((prediction) => (
              <CrowdingLevelCard key={prediction.routeId} prediction={prediction} dataSource="mock" />
            ))}
          </div>
        </section>

        <section className={styles.section} aria-labelledby="forecast-title">
          <h2 id="forecast-title" className={styles.sectionTitle}>
            Hourly crowding forecast
          </h2>
          <p className={styles.sectionText}>
            Departure plus the +1, +3 and +6 hour forecasts returned by the model. Dashed segments mark hours
            without a forecast — no values are invented in between.
          </p>
          <ForecastPreview />
        </section>

        <section className={styles.section} aria-labelledby="forecast-states-title">
          <h2 id="forecast-states-title" className={styles.sectionTitle}>
            Forecast states
          </h2>
          <p className={styles.sectionText}>Loading, empty, insufficient data and error states.</p>
          <ForecastStatesPreview />
        </section>

        <section className={styles.section} aria-labelledby="states-title">
          <h2 id="states-title" className={styles.sectionTitle}>
            Crowding card states
          </h2>
          <p className={styles.sectionText}>Loading, insufficient data and error states.</p>
          <div className={`${styles.grid} ${styles.gridCompact}`}>
            <CrowdingLevelCard prediction={null} isLoading />
            <CrowdingLevelCard prediction={null} />
            <CrowdingLevelCard
              prediction={null}
              errorMessage="The prediction service could not be reached. Please try again."
            />
          </div>
        </section>
      </main>
    </>
  );
}
