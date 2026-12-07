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
  components/<feature>/    # one folder per feature (e.g. route-form/, congestion/)
  types/                   # shared TypeScript types, one file per feature
  styles/tokens.css        # colour / font tokens
  test/setup.ts            # Vitest + Testing Library setup
  App.tsx                  # shared app shell
  main.tsx                 # entry point
```

## Working together

- Each feature lives in its own folder under `src/components/<feature>/` with its own types in `src/types/`.
- Shared files — `App.tsx`, `main.tsx`, `index.css`, `styles/tokens.css`, `package.json`, `package-lock.json`, `vite.config.ts` — are changed only in small, separate pull requests after telling the team.
- Talk to the team before adding a new npm package (`package-lock.json` conflicts easily).
- Run `npm run lint`, `npm test` and `npm run build` before opening a pull request.

## Component preview (SCRUM-23)

Congestion components can be checked in isolation without touching the shared `App.tsx`:

```bash
npm run dev    # then open http://localhost:5173/preview.html
```

The preview lives in `src/previews/` and is not part of the production build.

## Results panel (SCRUM-23)

`CongestionResultsPanel` combines the crowding card, the hourly forecast and the
least crowded hours. All three read from one `CongestionResults` object.

```tsx
import { CongestionResultsPanel } from './components/congestion';

<CongestionResultsPanel
  query={selection}          // RouteSelection from the route form: { routeId, stopId, date, time }
  results={results}          // see src/types/congestion.ts
  language="tr"              // 'tr' | 'en'
  dataSource="live"          // "mock" shows one "Sample data" badge
/>
```

`LeastCrowdedHours` accepts `suggested_times` strings or `{ time, predictedOccupancy, crowdLevel }`
objects. It never invents occupancy values or a ranking; without model suggestions the panel
compares only the forecast points already on the chart.

Integration issues and proposals: [`docs/scrum-23-integration.md`](docs/scrum-23-integration.md).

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
  language="en"              // 'tr' | 'en'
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

The backend API is not implemented yet, so the component preview uses **sample data**
(`src/mocks/predictionMock.ts`). These are not real model predictions. Live integration and
the < 2 s end-to-end test are tracked in SCRUM-24.
