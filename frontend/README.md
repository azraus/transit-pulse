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

## Route page (SCRUM-23, Urban Signature design)

`App.tsx` renders the route page from the team's final design reference: header with
the TransitPulse wordmark, city banner, the route form (line and stop dropdowns) and
`UrbanResults` (status card, horizontal hourly forecast with a "lowest occupancy"
mark, quieter departures). Forecast rows outside the selected time range stay visible but
cannot be picked; quieter departures list only times inside the range that are quieter
than the selected time. Design tokens live in `src/styles/urban.css`;
`src/styles/urban-team-bridge.css` adapts the form and the alert to the design without
changing their files. Integration details: [`docs/scrum-23-integration.md`](docs/scrum-23-integration.md).

Banner image: `src/assets/urban-banner.webp` was generated with ChatGPT (AI-generated
image) for the team's design reference and is used unchanged as decorative artwork.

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

## Font

The shared UI font is **Archivo** (variable weight and width), agreed by the frontend team and
used by the route form and the congestion components. It is bundled from
[`@fontsource-variable/archivo`](https://fontsource.org/fonts/archivo) and imported once in
`src/main.tsx` (and in the component preview). Archivo is © The Archivo Project Authors and
licensed under the SIL Open Font License 1.1; the licence text ships with the package
(`node_modules/@fontsource-variable/archivo/LICENSE`).

## Data status

The route page uses the live API (`POST /api/predictions`): the selected-time card from
`departure`, the +1/+3/+6 rows from `hourly_forecast` (PR #15, #16) and quieter times from
`calmest_slots`. When the backend falls back to its baseline table (`occupancy_source:
"baseline"`), the page shows the "Demo data — not a live prediction" badge.
The component preview (`preview.html`) and the `?demo=results` / `?demo=errors` modes
(dev server only) still use **demo data** (`src/mocks/`) and label it as such.
