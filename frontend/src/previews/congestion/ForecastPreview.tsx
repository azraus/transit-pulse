import { useState } from 'react';
import { HourlyCrowdingForecast } from '../../components/congestion';
import type { Locale } from '../../i18n/congestion';
import {
  MOCK_FORECAST_INSUFFICIENT,
  MOCK_FORECAST_LATE_EVENING,
  MOCK_FORECAST_MORNING_PEAK,
  MOCK_FORECAST_THRESHOLDS,
} from '../../mocks/forecastMock';
import styles from './CongestionPreview.module.css';

const SCENARIOS = [
  { id: 'morning', label: 'Morning peak · 08:30', forecast: MOCK_FORECAST_MORNING_PEAK },
  { id: 'evening', label: 'Late evening · 21:30', forecast: MOCK_FORECAST_LATE_EVENING },
  { id: 'thresholds', label: 'Thresholds · 65% / 85%', forecast: MOCK_FORECAST_THRESHOLDS },
] as const;

type ScenarioId = (typeof SCENARIOS)[number]['id'];

/** Preview-only controls. Language and theme here do not touch the app-wide settings. */
export function ForecastPreview() {
  const [scenario, setScenario] = useState<ScenarioId>('morning');
  const [locale, setLocale] = useState<Locale>('en');
  const [dark, setDark] = useState(false);
  const active = SCENARIOS.find((s) => s.id === scenario) ?? SCENARIOS[0];

  return (
    <>
      <div className={styles.toolbar} role="group" aria-label="Preview options">
        <div className={styles.segmented} role="radiogroup" aria-label="Scenario">
          {SCENARIOS.map((s) => (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={scenario === s.id}
              className={styles.segment}
              onClick={() => setScenario(s.id)}
            >
              {s.label}
            </button>
          ))}
        </div>
        <div className={styles.segmented} role="radiogroup" aria-label="Language">
          {(['en', 'tr'] as const).map((l) => (
            <button
              key={l}
              type="button"
              role="radio"
              aria-checked={locale === l}
              className={styles.segment}
              onClick={() => setLocale(l)}
            >
              {l.toUpperCase()}
            </button>
          ))}
        </div>
        <div className={styles.segmented} role="radiogroup" aria-label="Theme">
          {[
            { value: false, label: 'Light' },
            { value: true, label: 'Dark' },
          ].map((option) => (
            <button
              key={option.label}
              type="button"
              role="radio"
              aria-checked={dark === option.value}
              className={styles.segment}
              onClick={() => setDark(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.themeScope} data-theme={dark ? 'dark' : 'light'} data-testid="forecast-preview">
        <HourlyCrowdingForecast key={`${active.id}-${locale}`} forecast={active.forecast} dataSource="mock" language={locale} />
      </div>
    </>
  );
}

export function ForecastStatesPreview() {
  return (
    <div className={styles.grid}>
      <HourlyCrowdingForecast forecast={null} isLoading />
      <HourlyCrowdingForecast forecast={null} />
      <HourlyCrowdingForecast forecast={MOCK_FORECAST_INSUFFICIENT} dataSource="mock" />
      <HourlyCrowdingForecast
        forecast={null}
        errorMessage="The forecast service could not be reached. Please try again."
      />
    </div>
  );
}
