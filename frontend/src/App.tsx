import { useEffect, useMemo, useRef, useState } from 'react';
import { UrbanHeader } from './components/urban/UrbanHeader';
import { UrbanHero } from './components/urban/UrbanHero';
import { UrbanIcon } from './components/urban/UrbanIcon';
import { UrbanResults } from './components/urban/UrbanResults';
import { PredictionAlert } from './components/prediction-alert/PredictionAlert';
import type { PredictionError } from './components/prediction-alert/PredictionAlert';
import { getPrediction, getRoutes } from './predictionApi';
import type { Prediction } from './predictionApi';
import { formatClock, parseLocalDateTime } from './utils/forecastSeries';
import { formatOccupancy } from './i18n/congestion';
import type { RouteSelection, TransitRoute } from './types/route';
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
  prediction?: Prediction;
};

export default function App() {
  const [language, setLanguage] = useState<'tr' | 'en'>('tr');
  const [dark, setDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches);
  const [result, setResult] = useState<PredictionResult>();
  const [scenario, setScenario] = useState<PredictionError>();
  const demoMode = import.meta.env.DEV && new URLSearchParams(window.location.search).get('demo');
  const showErrorDemo = demoMode === 'errors';
  const demo = showErrorDemo || demoMode === 'results';
  const [selection, setSelection] = useState<RouteSelection>(() => ({
    ...initialRouteSelection(), ...(demo ? {} : { endTime: '12:00' }),
  }));
  const [catalog, setCatalog] = useState<TransitRoute[]>();
  const [catalogError, setCatalogError] = useState(false);
  const [catalogAttempt, setCatalogAttempt] = useState(0);
  const [pending, setPending] = useState(false);
  const request = useRef<AbortController | null>(null);

  useEffect(() => {
    if (demo) return;
    const controller = new AbortController();
    getRoutes(controller.signal).then(routes => {
      if (!controller.signal.aborted) setCatalog(routes);
    }).catch(() => {
      if (!controller.signal.aborted) setCatalogError(true);
    });
    return () => controller.abort();
  }, [demo, catalogAttempt]);

  useEffect(() => () => request.current?.abort(), []);

  function clearResult() {
    request.current?.abort();
    setPending(false);
    setResult(undefined);
  }
  const tr = language === 'tr';
  const t = getUrbanMessages(language);
  // Keep the page language right for screen readers and browser translation prompts.
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  const results = useMemo(() => {
    if (!result || result.error) return null;
    const { routeId, stopId } = result.selection;
    if (demo) {
      const { route, stop } = routeDisplay(routeId, stopId);
      return buildDemoResults(result.selection, route, stop);
    }

    const route = catalog?.find(item => item.id === routeId);
    const departure = result.prediction?.departure;
    if (!route || !departure) return null;
    return {
      route,
      stop: route.stops.find(item => item.id === stopId),
      forecast: {
        departureTime: departure.timestamp,
        points: [{
          timestamp: departure.timestamp,
          horizonHours: 0,
          predictedOccupancy: departure.predicted_occupancy,
          crowdLevel: departure.crowd_level,
        }],
      },
      suggestions: {
        times: (result.prediction?.calmest_slots ?? []).map(slot => ({
          time: slot.timestamp, predictedOccupancy: slot.predicted_occupancy, crowdLevel: slot.crowd_level,
        })),
        ranked: true,
      },
    };
  }, [catalog, demo, result]);
  // SCRUM-24 time range, when the form sends one: quieter times are only suggested inside it (FR-03).
  const timeWindow = useMemo(() => {
    const selected: RouteSelection & { endTime?: string } | undefined = result?.selection;
    return selected?.endTime ? { date: selected.date, start: selected.time, end: selected.endTime } : undefined;
  }, [result]);

  function submit(selection: RouteSelection) {
    clearResult();
    if (demo) {
      setResult({ selection, error: showErrorDemo ? scenario : undefined });
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    getPrediction(selection, controller.signal).then(prediction => {
      if (controller.signal.aborted) return;
      setResult(prediction.departure || prediction.calmest_slots?.length
        ? { selection, prediction }
        : { selection, error: 'insufficient-data' });
    }).catch(() => {
      if (!controller.signal.aborted) setResult({ selection, error: 'api-error' });
    }).finally(() => {
      if (!controller.signal.aborted) setPending(false);
    });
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
    else clearResult();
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
            onRetry={() => demo ? retryDemo(result.selection) : submit(result.selection)}
          />
        </div>
      </div>
    );
  } else if (results) {
    output = (
      <UrbanResults results={results} dataSource={demo || result?.prediction?.occupancy_source !== 'ml' ? 'mock' : 'live'}
        language={language} onPickTime={pickTime} timeWindow={timeWindow} />
    );
  } else if (result?.prediction) {
    output = (
      <article className="tpu-card">
        <div className="tpu-cardhead"><h3>{t.quiet}</h3></div>
        <p className="tpu-sub">{tr
          ? 'Doluluk kartı ve saatlik tahmin için henüz yeterli veri yok.'
          : 'There is not enough data yet for the crowding card or hourly forecast.'}</p>
        <div className="tpu-quiet-list">
          {result.prediction.calmest_slots?.map(slot => {
            const time = parseLocalDateTime(slot.timestamp);
            return time && (
              <button key={slot.timestamp} type="button" className="tpu-quiet-option" onClick={() => pickTime(time)}>
                <span className="tpu-sr-only">{t.chooseTime}</span>
                <span className="tpu-quiet-time">{formatClock(time)}</span>
                <span className="tpu-quiet-bottom">
                  {formatOccupancy(slot.predicted_occupancy, language)} · {getCongestionMessages(language).levels[slot.crowd_level]}
                </span>
              </button>
            );
          })}
        </div>
      </article>
    );
  } else {
    output = (
      <div className="tpu-card tpu-state" data-testid="results-empty">
        <div>
          <div className="tpu-stateicon"><UrbanIcon name="train" /></div>
          <h3>{pending ? (tr ? 'Sorgulanıyor…' : 'Checking…') : t.empty}</h3>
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
              {demo || catalog?.length ? <RouteForm
                language={language}
                value={selection}
                onValueChange={setSelection}
                catalog={catalog}
                onChange={clearResult}
                onSearch={submit}
              /> : catalogError ? <PredictionAlert error="api-error" language={language} onRetry={() => {
                setCatalogError(false);
                setCatalogAttempt(attempt => attempt + 1);
              }} /> : <p role="status">{catalog
                ? (tr ? 'Sorgulanabilir hat bulunamadı.' : 'No routes are available.')
                : (tr ? 'Hatlar yükleniyor…' : 'Loading routes…')}</p>}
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
                {((demo && results) || (result?.prediction && result.prediction.occupancy_source !== 'ml')) && (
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
