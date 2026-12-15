import type { CrowdLevel } from '../types/congestion';
import { getCrowdLevel } from '../utils/congestionLevels';

/**
 * UI text for the congestion components in English and Turkish.
 * Components take a `locale` prop; the app-wide language switcher will be
 * connected later together with the team.
 */
export type Locale = 'en' | 'tr';
/** Same shape as the `language` prop used by the route form (SCRUM-22). */
export type Language = Locale;

export interface CongestionMessages {
  intlLocale: string;
  forecastTitle: string;
  forecastSubtitle: (hours: number, time: string, date: string) => string;
  sampleData: string;
  sampleDataHint: string;
  /** Panel-level label when the results are demo values (no live backend yet). */
  demoNotice: string;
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

  // Crowding level card
  levelDescriptions: Record<CrowdLevel, string>;
  predictedOccupancy: string;
  travelTime: string;
  stopPrefix: string;
  cardAriaLabel: (route: string) => string;
  meterValueText: (value: string, level: string) => string;
  loadingPrediction: string;
  predictionUnavailable: string;
  notEnoughData: string;
  notEnoughDataText: string;

  // Least crowded hours
  leastTitle: string;
  leastTitleBusy: string;
  leastTitleUnranked: string;
  leastSubtitleModel: (date: string) => string;
  leastSubtitleForecast: string;
  bestTime: string;
  equallyCalm: string;
  lowestOption: string;
  topSuggestion: string;
  alternative: string;
  suggestion: (index: number) => string;
  occupancyNotProvided: string;
  beforeDeparture: string;
  allBusyNotice: string;
  unrankedNotice: string;
  forecastBasisNote: (count: number) => string;
  leastLoading: string;
  leastEmptyTitle: string;
  leastEmptyText: string;
  leastInsufficientTitle: string;
  leastInsufficientText: string;
  leastErrorTitle: string;
  leastSkipped: (count: number) => string;
  leastListLabel: string;

  // Results panel
  resultsTitle: string;
  resultsAria: string;
  resultsEmptyTitle: string;
  resultsEmptyText: string;
  resultsLoading: string;
  resultsErrorTitle: string;
  selectedTrip: (date: string, time: string) => string;
}

const en: CongestionMessages = {
  intlLocale: 'en-GB',
  forecastTitle: 'Hourly Crowding Forecast',
  forecastSubtitle: (hours, time, date) => `Next ${hours} hours from ${time} · ${date}`,
  sampleData: 'Sample data',
  sampleDataHint: 'Sample values — not a live model prediction',
  demoNotice: 'Demo data — not a live prediction',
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

  levelDescriptions: {
    Low: 'Plenty of space — seats likely available.',
    Medium: 'Moderately busy — some passengers standing.',
    High: 'Busy — expect to stand for most of the trip.',
    'Very High': 'Very crowded — consider travelling at another time.',
  },
  predictedOccupancy: 'Predicted occupancy',
  travelTime: 'Travel time',
  stopPrefix: 'Stop:',
  cardAriaLabel: (route) => `Crowding forecast for ${route}`,
  meterValueText: (value, level) => `${value}, ${level} crowding`,
  loadingPrediction: 'Loading crowding prediction',
  predictionUnavailable: 'Prediction unavailable',
  notEnoughData: 'Not enough data',
  notEnoughDataText: 'There is not enough historical data to predict crowding for this selection.',

  leastTitle: 'Least crowded hours',
  leastTitleBusy: 'Least crowded options',
  leastTitleUnranked: 'Suggested travel times',
  leastSubtitleModel: (date) => `Model suggestions for ${date}`,
  leastSubtitleForecast: 'Lowest values among the forecast points above',
  bestTime: 'Best time to travel',
  equallyCalm: 'Equally calm',
  lowestOption: 'Least crowded',
  topSuggestion: "Model's top pick",
  alternative: 'Alternative',
  suggestion: (index) => `Suggestion ${index}`,
  occupancyNotProvided: 'Occupancy not provided',
  beforeDeparture: 'Before your selected time',
  allBusyNotice: 'No quiet time in this window — even the least crowded options are busy.',
  unrankedNotice: 'The model did not send occupancy values, so these times are not ranked.',
  forecastBasisNote: (count) =>
    `Compared only across the ${count} forecast points shown above — not a full-day search.`,
  leastLoading: 'Loading travel time suggestions',
  leastEmptyTitle: 'No suggestions yet',
  leastEmptyText: 'Suggested travel times will appear here after a search.',
  leastInsufficientTitle: 'Not enough data',
  leastInsufficientText: 'There is not enough valid data to suggest travel times.',
  leastErrorTitle: 'Suggestions unavailable',
  leastSkipped: (count) => `${count} invalid or duplicate ${count === 1 ? 'entry was' : 'entries were'} ignored.`,
  leastListLabel: 'Suggested travel times',

  resultsTitle: 'Crowding results',
  resultsAria: 'Crowding results for the selected trip',
  resultsEmptyTitle: 'Your forecast will appear here',
  resultsEmptyText: 'Choose a line, stop and time to see crowding, the hourly forecast and calmer times.',
  resultsLoading: 'Loading crowding results',
  resultsErrorTitle: 'Results unavailable',
  selectedTrip: (date, time) => `${date} · ${time}`,
};


const tr: CongestionMessages = {
  intlLocale: 'tr-TR',
  forecastTitle: 'Saatlik Doluluk Tahmini',
  forecastSubtitle: (hours, time, date) => `${time} itibarıyla önümüzdeki ${hours} saat · ${date}`,
  sampleData: 'Örnek veri',
  sampleDataHint: 'Örnek değerler — canlı model tahmini değildir',
  demoNotice: 'Demo verisi — gerçek tahmin değil',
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

  levelDescriptions: {
    Low: 'Bol yer var — oturma ihtimali yüksek.',
    Medium: 'Orta yoğunluk — bazı yolcular ayakta.',
    High: 'Kalabalık — yolculuğun çoğunda ayakta kalabilirsin.',
    'Very High': 'Çok kalabalık — başka bir saat düşünebilirsin.',
  },
  predictedOccupancy: 'Tahmini doluluk',
  travelTime: 'Seyahat saati',
  stopPrefix: 'Durak:',
  cardAriaLabel: (route) => `${route} için doluluk tahmini`,
  meterValueText: (value, level) => `${value}, ${level} yoğunluk`,
  loadingPrediction: 'Doluluk tahmini yükleniyor',
  predictionUnavailable: 'Tahmin alınamadı',
  notEnoughData: 'Yetersiz veri',
  notEnoughDataText: 'Bu seçim için doluluk tahmini yapacak kadar geçmiş veri yok.',

  leastTitle: 'En sakin saatler',
  leastTitleBusy: 'En az kalabalık seçenekler',
  leastTitleUnranked: 'Önerilen seyahat saatleri',
  leastSubtitleModel: (date) => `${date} için model önerileri`,
  leastSubtitleForecast: 'Yukarıdaki tahmin noktaları arasındaki en düşük değerler',
  bestTime: 'Seyahat için en iyi saat',
  equallyCalm: 'Eşit derecede sakin',
  lowestOption: 'En az kalabalık',
  topSuggestion: 'Modelin ilk önerisi',
  alternative: 'Alternatif',
  suggestion: (index) => `Öneri ${index}`,
  occupancyNotProvided: 'Doluluk bilgisi yok',
  beforeDeparture: 'Seçtiğin saatten önce',
  allBusyNotice: 'Bu aralıkta sakin bir saat yok — en az kalabalık seçenekler de yoğun.',
  unrankedNotice: 'Model doluluk değeri göndermediği için bu saatler sıralanmadı.',
  forecastBasisNote: (count) =>
    `Yalnızca yukarıdaki ${count} tahmin noktası karşılaştırıldı — tüm gün taranmadı.`,
  leastLoading: 'Seyahat saati önerileri yükleniyor',
  leastEmptyTitle: 'Henüz öneri yok',
  leastEmptyText: 'Sorgudan sonra önerilen seyahat saatleri burada görünecek.',
  leastInsufficientTitle: 'Yetersiz veri',
  leastInsufficientText: 'Seyahat saati önermek için yeterli geçerli veri yok.',
  leastErrorTitle: 'Öneriler alınamadı',
  leastSkipped: (count) => `Geçersiz veya tekrar eden ${count} kayıt yok sayıldı.`,
  leastListLabel: 'Önerilen seyahat saatleri',

  resultsTitle: 'Doluluk sonuçları',
  resultsAria: 'Seçilen yolculuk için doluluk sonuçları',
  resultsEmptyTitle: 'Tahminin burada görünecek',
  resultsEmptyText: 'Doluluğu, saatlik tahmini ve daha sakin saatleri görmek için hat, durak ve saat seç.',
  resultsLoading: 'Doluluk sonuçları yükleniyor',
  resultsErrorTitle: 'Sonuçlar alınamadı',
  selectedTrip: (date, time) => `${date} · ${time}`,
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

/**
 * Occupancy text. Normally rounded to a whole number. When rounding would push
 * the value into another crowd level, decimals are shown so the number and the
 * colour never contradict each other:
 *   64.9 → "64.9%" (Medium, not "65%"), 39.96 → "39.96%" (Low, not "40.0%"),
 *   85.001 → "85.01%" (Very High, not "85.0%").
 * Up to two decimals are used; if even two would cross the threshold, the value
 * is cut towards its own level (by less than 0.01 points).
 */
export function formatOccupancy(value: number, locale: Locale = 'en'): string {
  const level = getCrowdLevel(value);
  if (getCrowdLevel(Math.round(value)) === level) return formatPercentLocale(value, locale);
  let shown: number | null = null;
  let decimals = 1;
  for (const d of [1, 2]) {
    const factor = 10 ** d;
    const candidate = Math.round(value * factor) / factor;
    if (getCrowdLevel(candidate) === level) {
      shown = candidate;
      decimals = d;
      break;
    }
  }
  if (shown === null) {
    decimals = 2;
    const down = Math.floor(value * 100) / 100;
    shown = getCrowdLevel(down) === level ? down : Math.ceil(value * 100) / 100;
  }
  const text = shown.toFixed(decimals);
  const localized = locale === 'tr' ? text.replace('.', ',') : text;
  return locale === 'tr' ? `%${localized}` : `${localized}%`;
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
