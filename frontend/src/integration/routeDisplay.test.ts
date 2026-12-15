import { describe, expect, it } from 'vitest';
import { routes } from '../components/route-form/routes';
import { routeDisplay } from './routeDisplay';

describe('routeDisplay', () => {
  it('uses the same Turkish names as the route form', () => {
    const { route, stop } = routeDisplay('1', routes[0].stops[0].id);
    expect(route).toEqual({ id: '1', code: 'M1-M2-M3', name: 'Kızılay – Batıkent – OSB', transportType: 'metro' });
    expect(stop?.name).toBe('Kızılay');
  });

  it('covers every route and stop of the form data', () => {
    for (const r of routes) {
      for (const s of r.stops) {
        const shown = routeDisplay(r.id, s.id);
        expect(shown.route.code).toBe(r.code);
        expect(shown.route.transportType).toBeDefined();
        expect(shown.stop?.id).toBe(s.id);
      }
    }
  });

  it('falls back to the raw id when the route is unknown', () => {
    expect(routeDisplay('99', '1')).toEqual({ route: { id: '99', code: undefined, name: '99', transportType: undefined }, stop: undefined });
  });
});
