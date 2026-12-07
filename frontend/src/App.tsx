import { useState } from 'react';
import { RouteForm } from './components/route-form/RouteForm';
import './components/route-form/WebForm.css';

export default function App() {
  const [language, setLanguage] = useState<'tr' | 'en'>('tr');
  const [dark, setDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches);
  const [submitted, setSubmitted] = useState(false);
  const tr = language === 'tr';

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
            <RouteForm language={language} onChange={() => setSubmitted(false)} onSearch={() => setSubmitted(true)} />
          </div>
          <div className="right" aria-live="polite">
            <section className="route-empty">
              <h2>{tr ? 'Yoğunluk burada görünecek' : 'Crowding will show up here'}</h2>
              <p className="hint">{submitted
                ? (tr ? 'Seçimin alındı. Canlı doluluk tahmini henüz hazır değil.' : 'Selection received. Live crowding forecasts are not available yet.')
                : (tr ? 'Hat, durak ve zamanı seçip sorgula.' : 'Choose a line, stop and time, then check.')}</p>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}
