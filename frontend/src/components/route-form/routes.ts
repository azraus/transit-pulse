import routeCsv from '../../../../ml/data/routes.csv?raw';
import stopCsv from '../../../../ml/data/stops.csv?raw';
import linkCsv from '../../../../ml/data/route_stops.csv?raw';
import type { TransitRoute, TransitStop } from '../../types/route';

function rows(csv: string): string[][] {
  return csv.trim().split(/\r?\n/).slice(1).filter(Boolean).map(line => line.split(','));
}

const stops = new Map<string, TransitStop>(
  rows(stopCsv).map(([id, name]) => [id, { id, name }]),
);
const links = rows(linkCsv).sort((a, b) => Number(a[2]) - Number(b[2]));

export const routes: TransitRoute[] = rows(routeCsv).map(([id, name, , , code]) => ({
  id,
  name,
  code,
  stops: links.filter(([routeId]) => routeId === id).map(([, stopId]) => {
    const stop = stops.get(stopId);
    if (!stop) throw new Error('Unknown stop in route_stops.csv: ' + stopId);
    return stop;
  }),
}));
