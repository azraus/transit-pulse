# SCRUM-23 — Integration notes (frontend ↔ backend ↔ ML)

Status on 7 Dec 2026, based on `dev` at `2cd666d`, `ml/scripts/predict.py`,
`backend/app/*` (ST-05) and the open route-form PR #5 (SCRUM-22).
No backend, ML or route-form files were changed for these notes.

## 1. Results panel contract

`CongestionResultsPanel` shows the crowding card, the hourly forecast and the
least crowded hours from **one** `CongestionResults` object, so the three
components can never disagree.

```ts
// Same fields as RouteSelection from the route form (SCRUM-22)
interface CongestionQuery { routeId: string; stopId: string; date: string; time: string }

interface CongestionResults {
  route: { id: string; code?: string; name: string; transportType?: 'metro' | 'tram' | 'bus' };
  stop?: { id: string; name: string };
  forecast: { departureTime: string; points: ForecastPoint[] }; // horizon 0, +1, +3, +6
  suggestions?: { times: Array<string | TravelTimeSuggestion>; ranked: boolean } | null;
}
```

Suggested wiring once PR #5 is merged (small, separate PR for the shared `App.tsx`):

```tsx
const [query, setQuery] = useState<RouteSelection | null>(null);
<RouteForm language={language} onSearch={setQuery} />
<CongestionResultsPanel query={query} results={results} isLoading={loading}
  errorMessage={error} dataSource="live" language={language} />
```

`results` can be built from the ML output with
`resultsFromPredictCrowding(raw, route, stop)` (`src/utils/predictionAdapter.ts`).

## 2. Mismatches and proposed fixes

| # | Issue | Impact | Proposal | Owner |
|---|---|---|---|---|
| 1 | `POST /api/predictions` (ST-05) returns **ETA** (`predicted_arrival`, `eta_minutes`, `confidence`, `model_version`), not crowding. `predict_crowding()` is not called. | No live data for card, chart or suggestions. | Add the crowding fields to the response, or a separate endpoint (e.g. `POST /api/crowding`) that returns the `predict_crowding()` shape: `predicted_occupancy`, `crowd_level`, `confidence_score`, `forecasts[]` (+1/+3/+6), `suggested_times`. | Backend (SCRUM-12/20) |
| 2 | Route / stop **ids differ**: form and ML use the CSV ids (`"1"`…`"6"`, `"1"`…`"23"`), backend uses `"M1"`, `"B413"`, `"S1"`… with its own route list. | A form selection cannot be sent to the backend as is. | Use the CSV ids from `ml/data` as the single source for the backend too (`GET /api/routes` built from `routes.csv` / `stops.csv` / `route_stops.csv`). | Backend + team |
| 3 | `suggested_times` contains **only "HH:mm" strings** — no occupancy or level. | The UI can show the times and the model's order, but not a percentage or colour. Values are never invented. | SCRUM-21: return `[{ time, predicted_occupancy, crowd_level }]`, ordered from least to most crowded, and state the search window. The frontend already accepts this shape. | Backend (SCRUM-21) |
| 4 | `suggested_times` covers the **whole day (06–23)**, not the selected window; times may be before the selected departure. | Users may see a time that has already passed. | Decide the window in SCRUM-21 (e.g. ±3 h around the departure or departure → +6 h). The UI already labels "Before your selected time". | Backend + team |
| 5 | Only **+1 / +3 / +6** horizons are returned. | Hourly chart has gaps. | Accepted: gaps are drawn dashed and no values are interpolated. If full hourly data is wanted, the model can return every hour up to +6. | ML (optional) |
| 6 | Error / insufficient-data states exist in our components **and** in SCRUM-25 (planned alert component). | Two different looks for the same situation. | Agree that SCRUM-25 provides the page-level alert and the panel keeps its inline states, or that the panel uses SCRUM-25's component. Messages are already in `src/i18n/congestion.ts` (TR/EN). | Aybüke + Barin |
| 7 | Two visual languages: route form (`WebForm.css`, Archivo, hsl-170 palette, **Medium shown blue**) vs. congestion components (Inter/system, navy + teal, **Medium yellow** as in the report). | Inconsistent colours for the same crowd level. | Team decision on one set of tokens; crowd-level colours should follow the report (green / yellow / orange / red). | Team |

## 3. Data passed from the form to the panel

| Form (`RouteSelection`) | Panel | Notes |
|---|---|---|
| `routeId` (string CSV id) | `query.routeId`, `results.route.id` | Route name/code come from the same CSV data the form uses. |
| `stopId` (string CSV id) | `query.stopId`, `results.stop.id` | |
| `date` `"YYYY-MM-DD"` | `forecast.departureTime` date | |
| `time` `"HH:mm"` | `forecast.departureTime` time | `departureTime = \`${date} ${time}\`` |
| `language` prop (`'tr' \| 'en'`) | `language` prop | Same values. |
| `data-theme` on `.app` | dark tokens | Our components switch automatically under `[data-theme="dark"]`. |

## 4. Dependencies

- **SCRUM-21** (least crowded times in JSON) — needed for occupancy values in the suggestions.
- **SCRUM-24** (live frontend–backend integration, < 2 s) — needs issue 1 and 2 solved first.
- **SCRUM-25** (insufficient-data / API-error alert) — see issue 6.
- **PR #5** (route form) — must be merged before the panel is wired into `App.tsx`.

## 5. CSS isolation

`WebForm.css` sets global rules (`:root` font, `*`, `body`, `button`, `h1–h3`,
`:focus-visible`). The congestion components use CSS modules and set their own
font family, sizes, colours, margins and line heights on headings, so these
global rules do not change their layout. This was checked by loading
`WebForm.css` from PR #5 next to the preview (not committed).
