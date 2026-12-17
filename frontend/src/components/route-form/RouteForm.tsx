import { useId, useState } from 'react';
import type { FormEvent } from 'react';
import type { RouteSelection, TransitRoute } from '../../types/route';
import { routes } from './routes';
import { initialRouteSelection, invalidTimeRange, timeRangeMessage } from './routeSelection';

interface RouteFormProps {
  catalog?: TransitRoute[];
  language?: 'tr' | 'en';
  onChange?: () => void;
  onSearch: (selection: RouteSelection) => void;
  /** Optional controlled mode: the parent owns the selection (e.g. "Bu saati seç" in the results). */
  value?: RouteSelection;
  onValueChange?: (selection: RouteSelection) => void;
}

const routeLabels: Record<string, string> = {
  '1': 'Kızılay – Batıkent – OSB', '2': 'Kızılay – Şehitler',
  '3': 'AŞTİ – Dikimevi', '4': 'Kızılay – Kırkkonaklar',
  '5': 'Batıkent – Ulus – Kızılay', '6': 'Eryaman – Söğütözü – Kızılay',
};
const stopLabels: Record<string, string> = {
  Kizilay: 'Kızılay', Sihhiye: 'Sıhhiye', Akkopru: 'Akköprü', Batikent: 'Batıkent',
  Sehitler: 'Şehitler', ASTI: 'AŞTİ', Besevler: 'Beşevler', Guvenpark: 'Güvenpark',
  Gaziosmanpasa: 'Gaziosmanpaşa', Kirkkonaklar: 'Kırkkonaklar', Sogutozu: 'Söğütözü',
  'Milli Kutuphane': 'Milli Kütüphane',
};

/** Icon for the line select: metro and light rail lines use the train icon, bus lines the bus icon (transport_type in routes.csv). */
const routeIcon: Record<string, 'train' | 'bus'> = { '1': 'train', '2': 'train', '3': 'train', '4': 'bus', '5': 'bus', '6': 'bus' };

const iconProps = { className: 'select-icon', viewBox: '0 0 24 24', 'aria-hidden': true, focusable: false } as const;

function RouteIcon({ type }: { type: 'train' | 'bus' }) {
  return type === 'bus' ? (
    <svg {...iconProps}><rect x="4" y="3" width="16" height="16" rx="4" /><path d="M4 11h16M8 19v2m8-2v2M2 8v5m20-5v5M9 6h6" /><circle cx="8" cy="15" r=".8" /><circle cx="16" cy="15" r=".8" /></svg>
  ) : (
    <svg {...iconProps}><rect x="5" y="3" width="14" height="15" rx="4" /><path d="M5 11h14M12 3v8M8 18l-3 3m11-3 3 3" /><circle cx="9" cy="14.5" r=".7" /><circle cx="15" cy="14.5" r=".7" /></svg>
  );
}

function PinIcon() {
  return <svg {...iconProps}><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></svg>;
}

function Chevron() {
  return <svg {...iconProps} className="select-icon select-chevron"><path d="m6 9 6 6 6-6" /></svg>;
}

export function RouteForm({ language = 'tr', onChange, onSearch, value, onValueChange, catalog }: RouteFormProps) {
  const [internal, setInternal] = useState<RouteSelection>(initialRouteSelection);
  const selection = value ?? internal;
  const [attempted, setAttempted] = useState(false);
  const formId = useId();
  const tr = language === 'tr';
  const availableRoutes = catalog ?? routes;
  const route = availableRoutes.find(item => item.id === selection.routeId);
  const missingStop = !route?.stops.some(stop => stop.id === selection.stopId);
  // Only active when a time range is in use (SCRUM-24). Shown at once, so a time picked
  // from the results ("Bu saati seç") that breaks the range is flagged without a submit.
  const invalidRange = invalidTimeRange(selection);

  function change(next: Partial<RouteSelection>) {
    const updated = { ...selection, ...next };
    if (value === undefined) setInternal(updated);
    onValueChange?.(updated);
    onChange?.();
  }

  function pickQuickTime(time: string) {
    const next = { ...selection, time };
    if (catalog && invalidTimeRange(next)) {
      const hour = Number(time.slice(0, 2)) + 3;
      next.endTime = `${String(hour).padStart(2, '0')}:${time.slice(3)}`;
    }
    change(next);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAttempted(true);
    if (route && !missingStop && selection.date && selection.time && !invalidRange) onSearch(selection);
  }

  return (
    <form className="card" onSubmit={submit}>
      <div className="sec select-field">
        <label className="field-label" htmlFor={`${formId}-route`}>{tr ? 'Ulaşım hattı' : 'Transit line'}</label>
        <div className="select-wrap">
          <RouteIcon type={routeIcon[selection.routeId] ?? 'train'} />
          <select id={`${formId}-route`} value={route ? selection.routeId : ''}
            aria-invalid={attempted && !route} aria-describedby={attempted && !route ? `${formId}-route-error` : undefined}
            onChange={event => change({ routeId: event.target.value, stopId: '' })}>
            <option value="" disabled>{tr ? 'Hat seç' : 'Choose a line'}</option>
            {availableRoutes.map(item => (
              <option key={item.id} value={item.id}>{item.code} · {catalog ? item.name : (routeLabels[item.id] ?? item.name)}</option>
            ))}
          </select>
          <Chevron />
        </div>
        {attempted && !route && <p className="field-error" id={`${formId}-route-error`} role="alert">{tr ? 'Listeden bir hat seç.' : 'Choose a line from the list.'}</p>}
      </div>
      <div className="sec select-field">
        <label className="field-label" htmlFor={`${formId}-stop`}>{tr ? 'Biniş durağı' : 'Boarding stop'}</label>
        <div className="select-wrap">
          <PinIcon />
          <select id={`${formId}-stop`} value={route && !missingStop ? selection.stopId : ''} disabled={!route}
            aria-invalid={attempted && Boolean(route) && missingStop}
            aria-describedby={attempted && route && missingStop ? `${formId}-stop-error` : undefined}
            onChange={event => change({ stopId: event.target.value })}>
            <option value="" disabled>{route ? (tr ? 'Durak seç' : 'Choose a stop') : (tr ? 'Önce bir hat seç' : 'Pick a line first')}</option>
            {route?.stops.map(stop => (
              <option key={stop.id} value={stop.id}>{stopLabels[stop.name] ?? stop.name}</option>
            ))}
          </select>
          <Chevron />
        </div>
        {attempted && route && missingStop && <p className="field-error" id={`${formId}-stop-error`} role="alert">{tr ? 'Bir durak seç.' : 'Choose a stop.'}</p>}
      </div>
      <div className="sec">
        <div className="when">
          <label>{tr ? 'Tarih' : 'Date'}<input type="date" required value={selection.date}
            onChange={event => change({ date: event.target.value })} /></label>
          <label>{catalog ? (tr ? 'Başlangıç saati' : 'Start time') : (tr ? 'Saat' : 'Time')}<input type="time" required value={selection.time}
            aria-invalid={invalidRange} aria-describedby={invalidRange ? `${formId}-range-error` : undefined}
            onChange={event => change({ time: event.target.value })} /></label>
          {catalog && <label>{tr ? 'Bitiş saati' : 'End time'}<input type="time" required value={selection.endTime}
            onChange={event => change({ endTime: event.target.value })} /></label>}
        </div>
        {invalidRange && <p className="field-error" id={`${formId}-range-error`} role="alert">{timeRangeMessage(language)}</p>}
        <div className="quick" role="group" aria-label={tr ? 'Hızlı saat seçimi' : 'Quick time'}>
          {['08:30', '12:30', '18:00'].map(time => (
            <button type="button" key={time} aria-pressed={selection.time === time} onClick={() => pickQuickTime(time)}>
              {time}
            </button>
          ))}
        </div>
      </div>
      <button className="go" type="submit"><span>{tr ? 'Yoğunluğu sorgula' : 'Check crowding'}</span><i aria-hidden="true">→</i></button>
    </form>
  );
}
