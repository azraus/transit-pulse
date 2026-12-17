import type { Language } from './congestion';

/**
 * Page copy for the Urban Signature design (final reference:
 * TransitPulse_Urban_Signature_Final_V3.html). Texts follow the reference
 * word for word; result values keep the shared congestion formatting.
 */
export interface UrbanMessages {
  intlLocale: string;
  brandLabel: string;
  brandCaption: string;
  location: string;
  languageGroup: string;
  darkTheme: string;
  lightTheme: string;
  hero: string;
  intro: string;
  plan: string;
  formTitle: string;
  formSub: string;
  demoSettings: string;
  forecast: string;
  result: string;
  footer: string;
  footnote: string;
  crowding: string;
  scale: string;
  capacity: string;
  confidence: string;
  sampleConfidence: string;
  departure: string;
  chart: string;
  chartSub: string;
  time: string;
  condition: string;
  occupancy: string;
  selected: string;
  /** Mark on the lowest value in the hourly forecast: a comparison, not a recommendation. */
  lowest: string;
  /** Shown on forecast rows outside the user's time range; those rows cannot be picked. */
  outsideRange: string;
  insufficientTitle: string;
  insufficientText: string;
  bestHint: string;
  chooseTime: string;
  quiet: string;
  quietSub: string;
  /** No quieter time inside the user's time range. */
  quietNone: string;
  /** No quieter time after the selected time (no time range given). */
  quietNoneLater: string;
  empty: string;
  emptySub: string;
  levelDescriptions: [string, string, string, string];
}

const tr: UrbanMessages = {
  intlLocale: 'tr-TR',
  brandLabel: 'TransitPulse — Urban Intelligence',
  brandCaption: 'URBAN INTELLIGENCE',
  location: 'Ankara',
  languageGroup: 'Dil',
  darkTheme: 'Koyu tema',
  lightTheme: 'Açık tema',
  hero: 'Şehrin ritmine göre yol al.',
  intro: 'Toplu taşıma yoğunluğunu önceden öğren, daha konforlu bir yolculuk için doğru zamanı seç.',
  plan: 'YOLCULUK',
  formTitle: 'Hat ve zaman seçimi',
  formSub: 'Hat, durak, tarih ve saat seçerek yoğunluğu öğren.',
  demoSettings: 'Test senaryoları',
  forecast: 'YOĞUNLUK TAHMİNİ',
  result: 'Yoğunluk ve seyahat önerileri',
  footer: 'Şehir içi ulaşım planlayıcısı',
  footnote: 'Planla. Karşılaştır. Daha rahat yolculuk et.',
  crowding: 'Tahmini doluluk',
  scale: 'Doluluk ölçeği',
  capacity: 'Kapasite',
  confidence: 'Model güveni',
  sampleConfidence: 'Örnek model güveni',
  departure: 'Seçilen seyahat',
  chart: 'Saatlik doluluk tahmini',
  chartSub: 'Seçtiğin saat ve sonraki üç tahmini karşılaştır.',
  time: 'Saat',
  condition: 'Yoğunluk',
  occupancy: 'Doluluk',
  selected: 'Seçilen',
  lowest: 'En düşük doluluk',
  outsideRange: 'Aralık dışında',
  insufficientTitle: 'Yetersiz veri',
  insufficientText: 'Bu seçim için güvenilir bir doluluk tahmini gösterilemiyor.',
  bestHint: 'Gösterilen tahminler arasındaki en düşük doluluk.',
  chooseTime: 'Bu saati seç',
  quiet: 'Daha sakin saatler',
  quietSub: 'Seçtiğin saate göre daha düşük doluluk beklenen alternatifler.',
  quietNone: 'Seçtiğin aralıkta daha sakin bir saat bulunamadı.',
  quietNoneLater: 'Seçtiğin saatten daha sakin bir saat bulunamadı.',
  empty: 'Yolculuğunu seç',
  emptySub: 'Hat, durak ve zamanı seçip yoğunluğu sorgula.',
  levelDescriptions: [
    'Rahat bir yolculuk bekleniyor.',
    'Orta düzeyde kalabalık bekleniyor.',
    'Kalabalık olabilir; ayakta seyahat gerekebilir.',
    'Çok kalabalık olabilir; alternatif saatleri düşün.',
  ],
};

const en: UrbanMessages = {
  intlLocale: 'en-GB',
  brandLabel: 'TransitPulse — Urban Intelligence',
  brandCaption: 'URBAN INTELLIGENCE',
  location: 'Ankara',
  languageGroup: 'Language',
  darkTheme: 'Dark theme',
  lightTheme: 'Light theme',
  hero: 'Move with the rhythm of the city.',
  intro: 'Check public transport crowding before you leave and choose a more comfortable time to travel.',
  plan: 'JOURNEY',
  formTitle: 'Choose your line and time',
  formSub: 'Select a line, stop, date and time to check crowding.',
  demoSettings: 'Test scenarios',
  forecast: 'CROWDING FORECAST',
  result: 'Crowding and travel recommendations',
  footer: 'Urban journey planner',
  footnote: 'Plan. Compare. Travel more comfortably.',
  crowding: 'Estimated occupancy',
  scale: 'Crowding scale',
  capacity: 'Capacity',
  confidence: 'Model confidence',
  sampleConfidence: 'Example model confidence',
  departure: 'Selected departure',
  chart: 'Hourly crowding forecast',
  chartSub: 'Compare your departure with the next three forecast points.',
  time: 'Time',
  condition: 'Crowding',
  occupancy: 'Occupancy',
  selected: 'Selected',
  lowest: 'Lowest occupancy',
  outsideRange: 'Outside your range',
  insufficientTitle: 'Not enough data',
  insufficientText: 'A reliable crowding forecast cannot be shown for this selection.',
  bestHint: 'Lowest occupancy among the displayed forecasts.',
  chooseTime: 'Choose this time',
  quiet: 'Quieter departures',
  quietSub: 'Alternatives with lower occupancy than your chosen departure.',
  quietNone: 'No quieter time was found in your selected range.',
  quietNoneLater: 'No quieter time was found after your selected time.',
  empty: 'Choose your journey',
  emptySub: 'Select your line, stop and time to check crowding.',
  levelDescriptions: [
    'A comfortable journey is expected.',
    'Moderate crowding is expected.',
    'It may be crowded; standing may be necessary.',
    'It may be very crowded; consider another time.',
  ],
};

export const URBAN_MESSAGES: Record<Language, UrbanMessages> = { tr, en };

export function getUrbanMessages(language: Language = 'tr'): UrbanMessages {
  return URBAN_MESSAGES[language] ?? tr;
}

/** "14 Ara" / "14 Dec" — the short date used throughout the reference design. */
export function formatDayMonth(date: Date, language: Language = 'tr'): string {
  return date
    .toLocaleDateString(getUrbanMessages(language).intlLocale, { day: 'numeric', month: 'short' })
    .replace(/\.$/, '');
}
