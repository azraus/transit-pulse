# SCRUM-23 — Integration notes (frontend ↔ backend ↔ ML)

Status on 15 Dec 2026 (final review), based on `dev` at `ba3ad36` (PR #6, #7 and #8 merged)
and the open draft PR #9 (SCRUM-24, `b12e8a4`).
No backend or ML files are changed by SCRUM-23.

## 1. Route page (Urban Signature design)

The route page follows the final design reference agreed by the team
(`TransitPulse_Urban_Signature_Final_V3.html`):

- `components/urban/UrbanHeader` — wordmark, city, TR/EN and light/dark controls.
- `components/urban/UrbanHero` — city banner (decorative artwork, live text).
- `components/route-form/RouteForm` (SCRUM-22) — line and stop **dropdowns**,
  date and time with quick times (08:30 / 12:30 / 18:00, the chosen one is marked),
  all agreed with the form owner. The stop list is locked until a line is chosen,
  shows only that line's stops and is cleared whenever the line changes.
  Optional `value` / `onValueChange` props let the page control the selection.
- `components/urban/UrbanResults` — status card, horizontal hourly forecast
  (departure + the model's +1/+3/+6 hours) with the "quietest option" label,
  and quieter departures.
- `components/prediction-alert/PredictionAlert` (SCRUM-25) — shown inside the
  results card for API errors and insufficient data.
- `styles/urban.css` holds the design tokens; `styles/urban-team-bridge.css`
  adapts the form and alert to the design without changing their files.

The older `components/congestion/*` components stay available (previews and tests).

## 2. Results contract

```ts
interface CongestionResults {
  route: { id: string; code?: string; name: string; transportType?: 'metro' | 'tram' | 'bus' };
  stop?: { id: string; name: string };
  forecast: { departureTime: string; points: ForecastPoint[] }; // horizon 0, +1, +3, +6
  suggestions?: { times: Array<string | TravelTimeSuggestion>; ranked: boolean } | null;
}
```

Rules the UI follows (all covered by tests):

- Hours the model did not return stay empty ("No forecast"); nothing is interpolated.
- Invalid values are skipped and counted; a missing departure value shows "Not enough data".
- The "quietest option" label needs at least two values; ties are all labelled;
  when every value is High or Very High it reads "lowest occupancy" instead.
- Percentages: `%76` in Turkish, `76%` in English; decimals appear only when rounding
  would contradict the crowd level (e.g. 85.04 → `85.04%`, Very High).
- Demo values are labelled "Demo data — not a live prediction" and "Example model confidence".

## 3. Live API (`POST /api/predictions`, dev `ba3ad36`) → UI

| UI field | API today | Status |
|---|---|---|
| Quieter departures | `calmest_slots[]` (`timestamp`, `predicted_occupancy`, `crowd_level`) | Ready: map to `{ time: timestamp, predictedOccupancy, crowdLevel }`, `ranked: true`. |
| Departure occupancy (status card) | not returned | Needed from the backend (`predict_hourly_occupancy`, ML PR #8). |
| +1 / +3 / +6 hour rows | not returned | Needed from the backend (`predict_hourly_range`); suggested field `forecasts[]` with `timestamp`, `horizon_hours`, `predicted_occupancy`, `crowd_level`, `confidence_score`. |
| Model confidence | `confidence` belongs to the **ETA** estimate | Must **not** be shown as crowding confidence. Leave it out until the crowding model sends its own value; the UI hides the line when there is none. |
| Line / stop ids | integers | The form uses strings (`String(id)`). |

Until those fields exist, live and demo values should not be mixed in one panel.

## 4. PR #9 (SCRUM-24) — merge notes

- Agreed order: SCRUM-23 goes into `dev` first, then PR #9 is updated on top of it.
- Expected conflicts: `App.tsx` (3 regions) and `RouteForm.tsx` (1 region:
  PR #9's `catalog` / `useTimeRange` changes meet the new dropdowns).
  `App.test.tsx`, `types/route.ts`, `vite.config.ts` merge automatically.
- PR #9's tests still look for the previous texts ("Seçimin alındı",
  "Örnek doluluk değerleri") and radio buttons; they need the new labels
  ("Ulaşım hattı", "Biniş durağı") and the results panel.
- In `App.tsx`, replace `buildDemoResults(...)` with an adapter from the API
  response and pass `dataSource="live"` to `UrbanResults`.
- PR #9's files were uploaded with CRLF line endings; normalising them to LF
  keeps the diff readable.

## 5. "Bu saati seç" (choose another forecast time)

`App` keeps the form selection in React state and passes it to `RouteForm`
(`value` / `onValueChange`, agreed with the form owner). "Bu saati seç" updates
that state (date and time, also across midnight) and runs the query; the form
fields and the results always show the same time. Without the props the form
keeps its own state as before. Fields the form does not show (e.g. PR #9's
`endTime`) are passed through unchanged.

Time range (PR #9 / backend `PredictionRequest`): `start_time` = `selection.time`,
`end_time` = `selection.endTime`, both on `selection.date`. The rule lives in
`routeSelection.ts` (`invalidTimeRange`, same check as PR #9's `invalidRange`:
start 06:00–23:00, end later than start, same day). It only applies when
`endTime` is present, so today's form behaves as before.

- "Bu saati seç" uses `pickTimeSelection`: only date and start time change,
  `endTime` is kept. If the new start breaks the range (after the end time, or
  after midnight, which gives a start before 06:00), the form shows the PR #9
  warning and no request is sent.
- The form also blocks its own submit while the range is invalid.
- The quieter-times list only shows times inside the range (`timeWindow` prop of
  `UrbanResults`, [start, end) like `find_calmest_slots`). `App` builds it from
  the submitted selection.
- When merging PR #9: keep `pickTimeSelection` in `App.pickTime`, and replace
  PR #9's local `invalidRange` in `RouteForm` with `invalidTimeRange(selection)`
  so the form and the pick use one rule. PR #9 shows the range message only after
  a submit; here it shows at once, so a pick that breaks the range is visible.
