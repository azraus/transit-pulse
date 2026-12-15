import { useState } from 'react';
import { PredictionAlert } from './components/prediction-alert/PredictionAlert';
import type { PredictionError } from './components/prediction-alert/PredictionAlert';
import type { RouteSelection } from './types/route';
import { RouteForm } from './components/route-form/RouteForm';
import './components/route-form/WebForm.css';

type PredictionResult = {
  selection: RouteSelection;
  error?: PredictionError;
};

export default function App() {
  const [language, setLanguage] = useState<'tr' | 'en'>('tr');
  const [dark, setDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches);
  const [result, setResult] = useState<PredictionResult>();
  const [scenario, setScenario] = useState<PredictionError>();
  const showErrorDemo = import.meta.env.DEV && new URLSearchParams(window.location.search).get('demo') === 'errors';
  const tr = language === 'tr';

  function submit(selection: RouteSelection) {
    setResult({ selection, error: showErrorDemo ? scenario : undefined });
  }

  function retryDemo(selection: RouteSelection) {
    // The demo simulates recovery on retry. SCRUM-24 owns the live request.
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
            <RouteForm language={language} onChange={() => setResult(undefined)} onSearch={submit} />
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
                onRetry={showErrorDemo ? () => retryDemo(result.selection) : undefined}
              />
            ) : (
              <section className="route-empty" aria-live="polite">
                <h2>{tr ? 'Yoğunluk burada görünecek' : 'Crowding will show up here'}</h2>
                <p className="hint">{result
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
