import { routes } from '../components/route-form/routes';
import type { RouteInfo, StopInfo, TransportType } from '../types/congestion';

/**
 * Display names for the results panel, matching what the route form shows.
 * The form keeps the same Turkish labels privately in RouteForm.tsx; once they
 * move next to the CSV data in routes.ts (SCRUM-22 owner), this file can use
 * them directly instead of repeating them.
 */
const ROUTE_LABELS: Record<string, string> = {
  '1': 'Kızılay – Batıkent – OSB', '2': 'Kızılay – Şehitler',
  '3': 'AŞTİ – Dikimevi', '4': 'Kızılay – Kırkkonaklar',
  '5': 'Batıkent – Ulus – Kızılay', '6': 'Eryaman – Söğütözü – Kızılay',
};
const STOP_LABELS: Record<string, string> = {
  Kizilay: 'Kızılay', Sihhiye: 'Sıhhiye', Akkopru: 'Akköprü', Batikent: 'Batıkent',
  Sehitler: 'Şehitler', ASTI: 'AŞTİ', Besevler: 'Beşevler', Guvenpark: 'Güvenpark',
  Gaziosmanpasa: 'Gaziosmanpaşa', Kirkkonaklar: 'Kırkkonaklar', Sogutozu: 'Söğütözü',
  'Milli Kutuphane': 'Milli Kütüphane',
};
/** transport_type column of ml/data/routes.csv. */
const TRANSPORT: Record<string, TransportType> = { '1': 'metro', '2': 'metro', '3': 'tram', '4': 'bus', '5': 'bus', '6': 'bus' };

export function routeDisplay(routeId: string, stopId: string): { route: RouteInfo; stop?: StopInfo } {
  const r = routes.find((item) => item.id === routeId);
  const s = r?.stops.find((item) => item.id === stopId);
  return {
    route: {
      id: routeId,
      code: r?.code,
      name: ROUTE_LABELS[routeId] ?? r?.name ?? routeId,
      transportType: TRANSPORT[routeId],
    },
    stop: s ? { id: s.id, name: STOP_LABELS[s.name] ?? s.name } : undefined,
  };
}
