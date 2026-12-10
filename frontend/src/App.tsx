import { useEffect, useRef, useState } from 'react';
import { PredictionAlert } from './components/prediction-alert/PredictionAlert';
import type { PredictionError } from './components/prediction-alert/PredictionAlert';
import type { RouteSelection, TransitRoute } from './types/route';
import { getPrediction, getRoutes } from './predictionApi';
import type { CrowdLevel, Prediction } from './predictionApi';
import { RouteForm } from './components/route-form/RouteForm';
import './components/route-form/WebForm.css';

type PredictionResult = {
  selection: RouteSelection;
  error?: PredictionError;
  prediction?: Prediction;
};

const crowdLabels: Record<CrowdLevel, string> = {
  Low: 'Düşük', Medium: 'Orta', High: 'Yüksek', 'Very High': 'Çok yüksek',
};
const crowdColors: Record<CrowdLevel, string> = {
  Low: '#16a34a', Medium: '#eab308', High: '#f97316', 'Very High': '#dc2626',
};

export default function App() {
  const [language, setLanguage] = useState<'tr' | 'en'>('tr');
  const [dark, setDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches);
  const [result, setResult] = useState<PredictionResult>();
  const [scenario, setScenario] = useState<PredictionError>();
  const showErrorDemo = import.meta.env.DEV && new URLSearchParams(window.location.search).get('demo') === 'errors';
  const tr = language === 'tr';
  const [catalog, setCatalog] = useState<TransitRoute[]>();
  const [catalogFailed, setCatalogFailed] = useState(false);
  const [catalogAttempt, setCatalogAttempt] = useState(0);
  const [pending, setPending] = useState(false);
  const request = useRef<AbortController | null>(null);

  useEffect(() => {
    if (showErrorDemo) return;
    const controller = new AbortController();
    getRoutes(controller.signal).then(setCatalog).catch(() => {
      if (!controller.signal.aborted) setCatalogFailed(true);
    });
    return () => controller.abort();
  }, [showErrorDemo, catalogAttempt]);

  useEffect(() => () => request.current?.abort(), []);

  function clearResult() {
    request.current?.abort();
    setPending(false);
    setResult(undefined);
  }

  function submit(selection: RouteSelection) {
    clearResult();
    if (showErrorDemo) {
      setResult({ selection, error: scenario });
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    getPrediction(selection, controller.signal).then(prediction => {
      if (controller.signal.aborted) return;
      setResult(prediction.calmest_slots?.length
        ? { selection, prediction }
        : { selection, error: 'insufficient-data' });
    }).catch(() => {
      if (!controller.signal.aborted) setResult({ selection, error: 'api-error' });
    }).finally(() => {
      if (!controller.signal.aborted) setPending(false);
    });
  }

  function retryDemo(selection: RouteSelection) {
    setResult({ selection });
  }

  return (
    <div className="tp-route-page" data-theme={dark ? 'dark' : 'light'} lang={language}>
      <div className="wrap">
        <header className="top">
          <div className="brand"><span className="logo" aria-hidden="true" />TransitPulse</div>
          <div className="controls">
            <div className="seg" role="group" aria-label={tr ? 'Dil' : 'Language'}>
              {(['tr', 'en'] as const).map(code => (
                <button key={code} type="button" aria-pressed={language === code} onClick={() => setLanguage(code)}>
                  {code.toUpperCase()}
                </button>
              ))}
            </div>
            <button className="mode" type="button" aria-pressed={dark} onClick={() => setDark(!dark)}>
              {dark ? '☀' : '☾'} {tr ? 'Koyu mod' : 'Dark mode'}
            </button>
          </div>
        </header>
        <main className="layout">
          <section className="web-hero">
            <div className="web-orbit" aria-hidden="true"><i /><i /><i /></div>
            <h1>{tr ? 'Yolculuğun ne kadar kalabalık olacak?' : 'How crowded will your ride be?'}</h1>
            <p className="lead">{tr ? 'Hattını, durağını ve zamanını seç. Yoğunluğu önceden gör.' : 'Pick your line, stop and time. See the crowding before you go.'}</p>
          </section>
          <div className="web-form">
            {showErrorDemo || catalog?.length ? (
              <RouteForm language={language} catalog={catalog} useTimeRange={!showErrorDemo}
                onChange={clearResult} onSearch={submit} />
            ) : catalogFailed ? (
              <PredictionAlert error="api-error" language={language} onRetry={() => {
                setCatalogFailed(false);
                setCatalogAttempt(attempt => attempt + 1);
              }} />
            ) : (
              <p role="status">{catalog
                ? (tr ? 'Sorgulanabilir hat bulunamadı.' : 'No routes are available.')
                : (tr ? 'Hatlar yükleniyor…' : 'Loading routes…')}</p>
            )}
            {showErrorDemo && (
              <label className="hint">
                {tr ? 'Örnek hata durumu' : 'Example error response'}{' '}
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
            )}
          </div>
          <div className="right">
            {result?.error ? (
              <PredictionAlert
                error={result.error}
                language={language}
                onRetry={() => showErrorDemo ? retryDemo(result.selection) : submit(result.selection)}
              />
            ) : result?.prediction ? (
              <section className="route-empty" aria-live="polite">
                <h2>{tr ? 'En sakin saatler' : 'Least crowded times'}</h2>
                {result.prediction.model_version.startsWith('baseline') && (
                  <p className="hint">{tr ? 'Örnek doluluk değerleri' : 'Sample occupancy values'}</p>
                )}
                <ol>
                  {result.prediction.calmest_slots?.map(slot => (
                    <li key={slot.timestamp}>
                      <span aria-hidden="true" style={{ color: crowdColors[slot.crowd_level] }}>●</span>{' '}
                      {slot.timestamp.slice(11, 16)} · {slot.predicted_occupancy}% · {tr ? crowdLabels[slot.crowd_level] : slot.crowd_level}
                    </li>
                  ))}
                </ol>
              </section>
            ) : (
              <section className="route-empty" aria-live="polite">
                <h2>{tr ? 'Yoğunluk burada görünecek' : 'Crowding will show up here'}</h2>
                <p className="hint">{pending ? (tr ? 'Sorgulanıyor…' : 'Checking…') : result
                  ? (tr ? 'Seçimin alındı. Canlı doluluk tahmini henüz hazır değil.' : 'Selection received. Live crowding forecasts are not available yet.')
                  : (tr ? 'Hat, durak ve zamanı seçip sorgula.' : 'Choose a line, stop and time, then check.')}</p>
              </section>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
