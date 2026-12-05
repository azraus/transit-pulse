import type { CrowdLevel } from '../types/congestion';

/**
 * UI text for the congestion components in English and Turkish.
 * Components take a `locale` prop; the app-wide language switcher will be
 * connected later together with the team.
 */
export type Locale = 'en' | 'tr';

export interface CongestionMessages {
  intlLocale: string;
  forecastTitle: string;
  forecastSubtitle: (hours: number, time: string, date: string) => string;
  sampleData: string;
  sampleDataHint: string;
  occupancy: string;
  departure: string;
  horizon: (hours: number) => string;
  noForecast: string;
  notProvided: string;
  nextDay: string;
  modelConfidence: string;
  gapLegend: string;
  levels: Record<CrowdLevel, string>;
  levelRanges: Record<CrowdLevel, string>;
  pointLabel: (time: string, value: string, level: string) => string;
  skipped: (count: number) => string;
  loading: string;
  emptyTitle: string;
  emptyText: string;
  insufficientTitle: string;
  insufficientText: string;
  errorTitle: string;
  tableCaption: string;
  tableTime: string;
  tableOccupancy: string;
  tableLevel: string;
}

const en: CongestionMessages = {
  intlLocale: 'en-GB',
  forecastTitle: 'Hourly Crowding Forecast',
  forecastSubtitle: (hours, time, date) => `Next ${hours} hours from ${time} · ${date}`,
  sampleData: 'Sample data',
  sampleDataHint: 'Sample values — not a live model prediction',
  occupancy: 'Occupancy',
  departure: 'Departure',
  horizon: (hours) => `+${hours} ${hours === 1 ? 'hour' : 'hours'}`,
  noForecast: 'No forecast',
  notProvided: 'Not provided by the model',
  nextDay: 'Next day',
  modelConfidence: 'Model confidence',
  gapLegend: 'No forecast for the hours in between',
  levels: { Low: 'Low', Medium: 'Medium', High: 'High', 'Very High': 'Very High' },
  levelRanges: { Low: '<40%', Medium: '40–64.9%', High: '65–85%', 'Very High': '>85%' },
  pointLabel: (time, value, level) => `${time}: ${value} occupancy, ${level}`,
  skipped: (count) =>
    `${count} forecast ${count === 1 ? 'value was' : 'values were'} skipped because the data was invalid.`,
  loading: 'Loading hourly forecast',
  emptyTitle: 'No forecast yet',
  emptyText: 'Choose a line, stop and departure time to see the hourly forecast.',
  insufficientTitle: 'Not enough data',
  insufficientText: 'There is not enough data to draw an hourly forecast for this selection.',
  errorTitle: 'Forecast unavailable',
  tableCaption: 'Hourly crowding forecast',
  tableTime: 'Time',
  tableOccupancy: 'Occupancy',
  tableLevel: 'Crowd level',
};

const tr: CongestionMessages = {
  intlLocale: 'tr-TR',
  forecastTitle: 'Saatlik Doluluk Tahmini',
  forecastSubtitle: (hours, time, date) => `${time} itibarıyla önümüzdeki ${hours} saat · ${date}`,
  sampleData: 'Örnek veri',
  sampleDataHint: 'Örnek değerler — canlı model tahmini değildir',
  occupancy: 'Doluluk',
  departure: 'Kalkış',
  horizon: (hours) => `+${hours} saat`,
  noForecast: 'Tahmin yok',
  notProvided: 'Model bu saat için tahmin vermedi',
  nextDay: 'Ertesi gün',
  modelConfidence: 'Model güveni',
  gapLegend: 'Aradaki saatler için tahmin yok',
  levels: { Low: 'Düşük', Medium: 'Orta', High: 'Yüksek', 'Very High': 'Çok Yüksek' },
  levelRanges: { Low: '<%40', Medium: '%40–64,9', High: '%65–85', 'Very High': '>%85' },
  pointLabel: (time, value, level) => `${time}: ${value} doluluk, ${level}`,
  skipped: (count) => `Geçersiz veri nedeniyle ${count} tahmin değeri gösterilmedi.`,
  loading: 'Saatlik tahmin yükleniyor',
  emptyTitle: 'Henüz tahmin yok',
  emptyText: 'Saatlik tahmini görmek için hat, durak ve kalkış saati seçin.',
  insufficientTitle: 'Yetersiz veri',
  insufficientText: 'Bu seçim için saatlik tahmin grafiği çizecek kadar veri yok.',
  errorTitle: 'Tahmin alınamadı',
  tableCaption: 'Saatlik doluluk tahmini',
  tableTime: 'Saat',
  tableOccupancy: 'Doluluk',
  tableLevel: 'Yoğunluk',
};

export const CONGESTION_MESSAGES: Record<Locale, CongestionMessages> = { en, tr };

export function getCongestionMessages(locale: Locale = 'en'): CongestionMessages {
  return CONGESTION_MESSAGES[locale] ?? en;
}

/** Percent text for the active locale: "78%" (en) / "%78" (tr). */
export function formatPercentLocale(value: number, locale: Locale = 'en'): string {
  const rounded = Math.round(value);
  return locale === 'tr' ? `%${rounded}` : `${rounded}%`;
}

export function formatShortDate(date: Date, locale: Locale = 'en'): string {
  return date
    .toLocaleDateString(getCongestionMessages(locale).intlLocale, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    })
    .replace(/ /g, '\u00a0');
}
