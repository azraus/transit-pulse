# TransitPulse — Frontend

React + TypeScript + Vite frontend for TransitPulse.

## Scripts

```bash
npm install
npm run dev        # local dev server (http://localhost:5173)
npm run build      # type-check + production build
npm run lint       # oxlint
npm test           # vitest (unit + component tests)
```

## Structure

```
src/
  components/congestion/   # congestion visualization components (SCRUM-23)
    CrowdingLevelCard.tsx
  types/congestion.ts      # shared types (incl. raw ML output shape)
  utils/congestionLevels.ts# crowd-level thresholds, colours, labels
  utils/formatters.ts
  mocks/predictionMock.ts  # SAMPLE DATA ONLY
  styles/tokens.css        # colour / font tokens
  App.tsx                  # temporary component preview page
```

## Crowding Level Card (SCRUM-23)

```tsx
import { CrowdingLevelCard } from './components/congestion';

<CrowdingLevelCard
  prediction={{
    routeId: 1,
    routeName: 'Kızılay – Batıkent – OSB Metrosu',
    lineCode: 'M1-M2-M3',
    transportType: 'metro',
    stopName: 'Kızılay',
    travelTime: '2026-12-07 08:30',
    predictedOccupancy: 78.4,
    crowdLevel: 'High',      // optional — derived from thresholds when missing
    confidenceScore: 0.87,   // optional — hidden when missing
  }}
  dataSource="live"          // "mock" shows a "Sample data" badge
/>
```

Also supports `isLoading`, `errorMessage` and `prediction={null}` (not enough data).

### Crowd level thresholds

Taken from `map_crowd_level()` in `ml/scripts/predict.py`, so the UI always matches the model:

| Level     | Occupancy        | Colour |
|-----------|------------------|--------|
| Low       | < 40%            | Green  |
| Medium    | 40% – < 65%      | Yellow |
| High      | 65% – 85% (incl.)| Orange |
| Very High | > 85%            | Red    |

The project report lists 65% and 85% in two ranges; the model puts both into **High**, and the
frontend follows the model. If the API sends `crowd_level`, that value is used as-is.

## Data status

The backend API is not implemented yet, so the preview page uses **sample data**
(`src/mocks/predictionMock.ts`). These are not real model predictions. Live integration and
the < 2 s end-to-end test are tracked in SCRUM-24.
