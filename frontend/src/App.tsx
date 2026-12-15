import { useEffect, useMemo, useState } from 'react';
import { UrbanHeader } from './components/urban/UrbanHeader';
import { UrbanHero } from './components/urban/UrbanHero';
import { UrbanIcon } from './components/urban/UrbanIcon';
import { UrbanResults } from './components/urban/UrbanResults';
import { PredictionAlert } from './components/prediction-alert/PredictionAlert';
import type { PredictionError } from './components/prediction-alert/PredictionAlert';
import type { RouteSelection } from './types/route';
import { RouteForm } from './components/route-form/RouteForm';
import { initialRouteSelection, pickTimeSelection } from './components/route-form/routeSelection';
import './components/route-form/WebForm.css';
import './styles/urban.css';
import './styles/urban-team-bridge.css';
import { getCongestionMessages } from './i18n/congestion';
import { getUrbanMessages } from './i18n/urban';
import { routeDisplay } from './integration/routeDisplay';
import { buildDemoResults } from './mocks/demoResults';

type PredictionResult = {
  selection: RouteSelection;
  error?: PredictionError;
};

export default function App() {
  const [language, setLanguage] = useState<'tr' | 'en'>('tr');
  const [dark, setDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches);
  const [result, setResult] = useState<PredictionResult>();
  const [scenario, setScenario] = useState<PredictionError>();
  const [selection, setSelection] = useState<RouteSelection>(initialRouteSelection);
  const showErrorDemo = import.meta.env.DEV && new URLSearchParams(window.location.search).get('demo') === 'errors';
  const tr = language === 'tr';
  const t = getUrbanMessages(language);
  // Keep the page language right for screen readers and browser translation prompts.
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  // Demo values until the live crowding endpoint is connected (SCRUM-24).
  const results = useMemo(() => {
    if (!result || result.error) return null;
    const { route, stop } = routeDisplay(result.selection.routeId, result.selection.stopId);
    return buildDemoResults(result.selection, route, stop);
  }, [result]);
  // SCRUM-24 time range, when the form sends one: quieter times are only suggested inside it (FR-03).
  const timeWindow = useMemo(() => {
    const selected: RouteSelection & { endTime?: string } | undefined = result?.selection;
    return selected?.endTime ? { date: selected.date, start: selected.time, end: selected.endTime } : undefined;
  }, [result]);

  function submit(selection: RouteSelection) {
    setResult({ selection, error: showErrorDemo ? scenario : undefined });
  }

  function retryDemo(selection: RouteSelection) {
    // The demo simulates recovery on retry. SCRUM-24 owns the live request.
    setResult({ selection });
  }

  /**
   * "Bu saati seç": move the form to another forecast time and query it — plain React state.
   * Other fields, including a SCRUM-24 `endTime`, are kept as they are. If the new start time
   * breaks the time range, the form shows its warning and no query is made.
   */
  function pickTime(date: Date) {
    const { next, query } = pickTimeSelection(selection, date);
    setSelection(next);
    if (query) submit(next);
    else setResult(undefined);
  }

  let output;
  if (result?.error) {
    output = (
      <div className="tpu-card tpu-state tpu-state-alert">
        <div>
          <div className="tpu-stateicon"><UrbanIcon name="alert" /></div>
          <PredictionAlert
            error={result.error}
            language={language}
            onRetry={showErrorDemo ? () => retryDemo(result.selection) : undefined}
          />
        </div>
      </div>
    );
  } else if (result && results) {
    output = (
      <UrbanResults
        results={results}
        dataSource="mock"
        language={language}
        onPickTime={pickTime}
        timeWindow={timeWindow}
      />
    );
  } else {
    output = (
      <div className="tpu-card tpu-state" data-testid="results-empty">
        <div>
          <div className="tpu-stateicon"><UrbanIcon name="train" /></div>
          <h3>{t.empty}</h3>
          <p className="tpu-sub">{t.emptySub}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="tp-route-page tp-urban" data-theme={dark ? 'dark' : 'light'} lang={language}>
      <div className="tpu-shell">
        <UrbanHeader language={language} dark={dark} onLanguageChange={setLanguage} onThemeToggle={() => setDark(!dark)} />
        <UrbanHero language={language} />
        <main className="tpu-layout">
          <aside className="tpu-planner" aria-labelledby="tpu-plan-title">
            <div className="tpu-section-kicker"><span>{t.plan}</span></div>
            <h2 id="tpu-plan-title">{t.formTitle}</h2>
            <p className="tpu-sub">{t.formSub}</p>
            <div className="web-form tpu-form">
              <RouteForm
                language={language}
                value={selection}
                onValueChange={setSelection}
                onChange={() => setResult(undefined)}
                onSearch={submit}
              />
            </div>
            {showErrorDemo && (
              <details className="tpu-test-tools" open>
                <summary>{t.demoSettings}</summary>
                <label>
                  {tr ? 'Örnek hata durumu' : 'Example error response'}
                  <select value={scenario ?? ''} onChange={event => {
                    const value = event.target.value;
                    setScenario(value === 'insufficient-data' || value === 'api-error' ? value : undefined);
                    setResult(undefined);
                  }}>
                    <option value="">{tr ? 'Normal yanıt' : 'Normal response'}</option>
                    <option value="insufficient-data">{tr ? 'Yetersiz veri' : 'Not enough data'}</option>
                    <option value="api-error">{tr ? 'API hatası' : 'API error'}</option>
                  </select>
                </label>
              </details>
            )}
          </aside>
          <section className="tpu-results" aria-labelledby="tpu-result-title">
            <div className="tpu-result-title">
              <div className="tpu-kicker-row">
                <div className="tpu-section-kicker"><span>{t.forecast}</span></div>
                {results && !result?.error && (
                  <span className="tpu-demo" title={getCongestionMessages(language).sampleDataHint} data-testid="results-demo-badge">
                    {getCongestionMessages(language).demoNotice}
                  </span>
                )}
              </div>
              <h2 id="tpu-result-title">{t.result}</h2>
            </div>
            <div aria-live="polite">{output}</div>
          </section>
        </main>
        <footer className="tpu-footer">
          <span>TransitPulse <span className="tpu-footer-sep">/</span> {t.footer}</span>
          <span>{t.footnote}</span>
        </footer>
      </div>
    </div>
  );
}
