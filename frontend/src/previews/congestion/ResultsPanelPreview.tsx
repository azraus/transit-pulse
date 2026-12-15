import { useState } from 'react';
import { CongestionResultsPanel } from '../../components/congestion';
import type { Language } from '../../i18n/congestion';
import {
  MOCK_QUERY_BUSY,
  MOCK_QUERY_EVENING,
  MOCK_QUERY_MORNING,
  MOCK_QUERY_THRESHOLDS,
  MOCK_RESULTS_ALL_BUSY,
  MOCK_RESULTS_EVENING,
  MOCK_RESULTS_MORNING,
  MOCK_RESULTS_WITH_OCCUPANCY,
} from '../../mocks/resultsMock';
import styles from './CongestionPreview.module.css';

const SCENARIOS = [
  { id: 'morning', label: 'Model suggestions (times only)', query: MOCK_QUERY_MORNING, results: MOCK_RESULTS_MORNING },
  { id: 'occupancy', label: 'Suggestions with occupancy', query: MOCK_QUERY_THRESHOLDS, results: MOCK_RESULTS_WITH_OCCUPANCY },
  { id: 'evening', label: 'No suggestions · midnight', query: MOCK_QUERY_EVENING, results: MOCK_RESULTS_EVENING },
  { id: 'busy', label: 'All busy', query: MOCK_QUERY_BUSY, results: MOCK_RESULTS_ALL_BUSY },
] as const;

const STATES = ['results', 'loading', 'empty', 'error'] as const;

type ScenarioId = (typeof SCENARIOS)[number]['id'];
type PanelState = (typeof STATES)[number];

function Segmented<T extends string | boolean>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: ReadonlyArray<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className={styles.segmented} role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <button
          key={String(option.value)}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          className={styles.segment}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** Preview-only controls; language and theme here do not touch app-wide settings. */
export function ResultsPanelPreview() {
  const [scenario, setScenario] = useState<ScenarioId>('morning');
  const [language, setLanguage] = useState<Language>('en');
  const [dark, setDark] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const [state, setState] = useState<PanelState>('results');
  const active = SCENARIOS.find((s) => s.id === scenario) ?? SCENARIOS[0];

  return (
    <>
      <div className={styles.toolbar} role="group" aria-label="Panel preview options">
        <Segmented
          label="Scenario"
          value={scenario}
          onChange={setScenario}
          options={SCENARIOS.map((s) => ({ value: s.id, label: s.label }))}
        />
        <Segmented
          label="State"
          value={state}
          onChange={setState}
          options={STATES.map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) }))}
        />
        <Segmented
          label="Language"
          value={language}
          onChange={setLanguage}
          options={[
            { value: 'en', label: 'EN' },
            { value: 'tr', label: 'TR' },
          ]}
        />
        <Segmented
          label="Theme"
          value={dark}
          onChange={setDark}
          options={[
            { value: false, label: 'Light' },
            { value: true, label: 'Dark' },
          ]}
        />
        <Segmented
          label="Width"
          value={narrow}
          onChange={setNarrow}
          options={[
            { value: false, label: 'Full width' },
            { value: true, label: 'Form column' },
          ]}
        />
      </div>

      <div
        className={styles.themeScope}
        data-theme={dark ? 'dark' : 'light'}
        data-narrow={narrow}
        data-testid="results-preview"
      >
        <div className={styles.panelFrame}>
          <CongestionResultsPanel
            key={`${active.id}-${language}-${state}`}
            query={state === 'empty' ? null : active.query}
            results={state === 'results' ? active.results : null}
            isLoading={state === 'loading'}
            errorMessage={state === 'error' ? 'The crowding service could not be reached. Please try again.' : undefined}
            dataSource="mock"
            language={language}
          />
        </div>
      </div>
    </>
  );
}
