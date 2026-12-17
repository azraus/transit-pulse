import type { ApiForecastPoint } from './integration/hourlyForecast';
import type { RouteSelection, TransitRoute } from './types/route';

type ApiRoute = {
  id: number;
  short_name: string;
  long_name: string;
  stops: { id: number; name: string }[];
};

export type CrowdLevel = 'Low' | 'Medium' | 'High' | 'Very High';

type CrowdingSlot = {
  timestamp: string;
  predicted_occupancy: number;
  crowd_level: CrowdLevel;
};

export type Prediction = {
  departure?: CrowdingSlot | null;
  hourly_forecast?: ApiForecastPoint[] | null;
  occupancy_source?: 'ml' | 'baseline' | null;
  calmest_slots: CrowdingSlot[] | null;
};

export async function getRoutes(signal: AbortSignal): Promise<TransitRoute[]> {
  const response = await fetch('/api/routes', { signal });
  if (!response.ok) throw new Error('Route request failed');
  const routes: ApiRoute[] = await response.json();
  return routes.map(route => ({
    id: String(route.id),
    code: route.short_name,
    name: route.long_name,
    stops: route.stops.map(stop => ({ id: String(stop.id), name: stop.name })),
  }));
}

export async function getPrediction(selection: RouteSelection, signal: AbortSignal): Promise<Prediction> {
  const response = await fetch('/api/predictions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      route_id: Number(selection.routeId),
      stop_id: Number(selection.stopId),
      date: selection.date,
      start_time: selection.time,
      end_time: selection.endTime,
    }),
    signal,
  });
  if (!response.ok) throw new Error('Prediction request failed');
  return response.json();
}
