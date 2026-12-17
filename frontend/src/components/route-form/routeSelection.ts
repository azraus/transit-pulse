import type { RouteSelection } from '../../types/route';

/** Today's date in local time, "YYYY-MM-DD". */
function today() {
  const date = new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

/** Empty selection the route form starts with (today, 08:30). Shared with the page for controlled use. */
export function initialRouteSelection(): RouteSelection {
  return { routeId: '', stopId: '', date: today(), time: '08:30' };
}

/**
 * Time-range rule of the live prediction request (SCRUM-24, PR #9 / backend `PredictionRequest`).
 * `start_time` is `selection.time`, `end_time` is `selection.endTime`, both on `selection.date`.
 * A selection without `endTime` has no range and is never flagged here.
 * Same check as PR #9's `invalidRange`: start between 06:00 and 23:00 and a later end on the same day.
 */
export function invalidTimeRange(selection: RouteSelection & { endTime?: string }): boolean {
  const { time, endTime } = selection;
  if (endTime === undefined) return false;
  return !endTime || time < '06:00' || time > '23:00' || endTime <= time;
}

/** Message shown by the form when the range is invalid (same wording as PR #9). */
export function timeRangeMessage(language: 'tr' | 'en'): string {
  return language === 'tr'
    ? '06:00–23:00 arasında bir başlangıç ve daha geç bir bitiş saati seç.'
    : 'Choose a start time between 06:00 and 23:00 and a later end time.';
}

/**
 * "Bu saati seç": the selection after picking a forecast time from the results.
 * Only date and start time change; every other field (line, stop, SCRUM-24 `endTime`) is kept.
 * `query` is false when the new start time breaks the time range: the form then shows its warning.
 */
export function pickTimeSelection<T extends RouteSelection & { endTime?: string }>(selection: T, picked: Date): { next: T; query: boolean } {
  const pad = (n: number) => String(n).padStart(2, '0');
  const next = {
    ...selection,
    date: `${picked.getFullYear()}-${pad(picked.getMonth() + 1)}-${pad(picked.getDate())}`,
    time: `${pad(picked.getHours())}:${pad(picked.getMinutes())}`,
  };
  return { next, query: !invalidTimeRange(next) };
}
