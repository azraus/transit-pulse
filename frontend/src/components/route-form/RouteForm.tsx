import { useState } from 'react';
import type { FormEvent } from 'react';
import type { RouteSelection, TransitRoute } from '../../types/route';
import { routes } from './routes';

interface RouteFormProps {
  language?: 'tr' | 'en';
  catalog?: TransitRoute[];
  useTimeRange?: boolean;
  onChange?: () => void;
  onSearch: (selection: RouteSelection) => void;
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

function today() {
  const date = new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

export function RouteForm({ language = 'tr', catalog, useTimeRange = false, onChange, onSearch }: RouteFormProps) {
  const [selection, setSelection] = useState<RouteSelection>(() => ({
    routeId: '', stopId: '', date: today(), time: '08:30', ...(useTimeRange && { endTime: '12:00' }),
  }));
  const [attempted, setAttempted] = useState(false);
  const tr = language === 'tr';
  const availableRoutes = catalog ?? routes;
  const invalidRange = useTimeRange && (!selection.endTime || selection.time < '06:00' || selection.time > '23:00' || selection.endTime <= selection.time);
  const route = availableRoutes.find(item => item.id === selection.routeId);
  const missingStop = !route?.stops.some(stop => stop.id === selection.stopId);

  function change(next: Partial<RouteSelection>) {
    setSelection(previous => ({ ...previous, ...next }));
    onChange?.();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAttempted(true);
    if (route && !missingStop && selection.date && selection.time && !invalidRange) onSearch(selection);
  }

  return (
    <form className="card" onSubmit={submit}>
      <div className="sec">
        <h2 id="route-heading">{tr ? 'Hangi hat?' : 'Which line?'}</h2>
        <div className="chips" role="radiogroup" aria-labelledby="route-heading">
          {availableRoutes.map(item => (
            <label className="chip" key={item.id}>
              <input type="radio" name="route" value={item.id} checked={item.id === selection.routeId}
                onChange={() => change({ routeId: item.id, stopId: '' })} />
              <span><b>{item.code}</b> {catalog ? item.name : (routeLabels[item.id] ?? item.name)}</span>
            </label>
          ))}
        </div>
        {attempted && !route && <p className="field-error" role="alert">{tr ? 'Listeden bir hat seç.' : 'Choose a line from the list.'}</p>}
      </div>
      <div className="sec">
        <h2 id="stop-heading">{tr ? 'Hangi duraktan bineceksin?' : 'Which stop will you board at?'}</h2>
        {route ? (
          <div className="chips" role="radiogroup" aria-labelledby="stop-heading">
            {route.stops.map(stop => (
              <label className="chip" key={stop.id}>
                <input type="radio" name="stop" value={stop.id} checked={stop.id === selection.stopId}
                  onChange={() => change({ stopId: stop.id })} />
                <span>{stopLabels[stop.name] ?? stop.name}</span>
              </label>
            ))}
          </div>
        ) : <p className="hint">{tr ? 'Önce bir hat seç.' : 'Pick a line first.'}</p>}
        {attempted && route && missingStop && <p className="field-error" role="alert">{tr ? 'Bir durak seç.' : 'Choose a stop.'}</p>}
      </div>
      <div className="sec">
        <h2>{tr ? 'Ne zaman?' : 'When?'}</h2>
        <div className="when">
          <label>{tr ? 'Gün' : 'Day'}<input type="date" required value={selection.date}
            onChange={event => change({ date: event.target.value })} /></label>
          <label>{useTimeRange ? (tr ? 'Başlangıç saati' : 'Start time') : (tr ? 'Saat' : 'Time')}<input type="time" required value={selection.time}
            onChange={event => change({ time: event.target.value })} /></label>
          {useTimeRange && <label>{tr ? 'Bitiş saati' : 'End time'}<input type="time" required value={selection.endTime}
            onChange={event => change({ endTime: event.target.value })} /></label>}
        </div>
        {attempted && invalidRange && <p className="field-error" role="alert">{tr
          ? '06:00–23:00 arasında bir başlangıç ve daha geç bir bitiş saati seç.'
          : 'Choose a start time between 06:00 and 23:00 and a later end time.'}</p>}
        <div className="quick">
          {['08:30', '12:30', '18:00'].map((time, index) => (
            <button type="button" key={time} onClick={() => change({ time })}>
              {(tr ? ['Sabah', 'Öğle', 'Akşam'] : ['Morning', 'Noon', 'Evening'])[index]} {time}
            </button>
          ))}
        </div>
      </div>
      <button className="go" type="submit"><span>{tr ? 'Yoğunluğu sorgula' : 'Check crowding'}</span><i aria-hidden="true">→</i></button>
    </form>
  );
}
