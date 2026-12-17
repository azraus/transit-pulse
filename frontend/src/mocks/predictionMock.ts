import type { CrowdingPrediction } from '../types/congestion';

/**
 * SAMPLE DATA ONLY — not produced by the ML model or the backend.
 *
 * Routes and stops come from `ml/data/routes.csv` and `ml/data/stops.csv`
 * so the preview looks realistic, but every occupancy / confidence value
 * below is hand-written to exercise one crowd level each. Replace with the
 * live API response once the backend endpoint is available (SCRUM-24).
 */
export const MOCK_CROWDING_PREDICTIONS: CrowdingPrediction[] = [
  {
    routeId: 3,
    routeName: 'AŞTİ – Dikimevi Ankaray',
    lineCode: 'A1',
    transportType: 'tram',
    stopId: 11,
    stopName: 'Beşevler',
    travelTime: '2026-12-07 13:00',
    predictedOccupancy: 27.4,
    crowdLevel: 'Low',
    confidenceScore: 0.91,
  },
  {
    routeId: 2,
    routeName: 'Kızılay – Şehitler Metrosu',
    lineCode: 'M4',
    transportType: 'metro',
    stopId: 6,
    stopName: 'AKM',
    travelTime: '2026-12-07 10:30',
    predictedOccupancy: 52.8,
    crowdLevel: 'Medium',
    confidenceScore: 0.84,
  },
  {
    routeId: 1,
    routeName: 'Kızılay – Batıkent – OSB Metrosu',
    lineCode: 'M1-M2-M3',
    transportType: 'metro',
    stopId: 1,
    stopName: 'Kızılay',
    travelTime: '2026-12-07 08:30',
    predictedOccupancy: 78.4,
    crowdLevel: 'High',
    confidenceScore: 0.87,
  },
  {
    routeId: 6,
    routeName: 'Eryaman – Söğütözü – Kızılay EGO',
    lineCode: '541',
    transportType: 'bus',
    stopId: 22,
    stopName: 'Söğütözü',
    travelTime: '2026-12-07 18:00',
    predictedOccupancy: 91.2,
    crowdLevel: 'Very High',
    confidenceScore: 0.79,
  },
];

/** Boundary values used to check the category thresholds visually and in tests. */
export const MOCK_BOUNDARY_OCCUPANCIES = [39.9, 40, 64.9, 65, 85, 85.1] as const;
