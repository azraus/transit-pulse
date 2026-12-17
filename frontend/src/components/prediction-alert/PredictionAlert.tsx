import { useId } from 'react';
import styles from './PredictionAlert.module.css';

export type PredictionError = 'insufficient-data' | 'api-error';

interface PredictionAlertProps {
  error: PredictionError;
  language: 'tr' | 'en';
  onRetry?: () => void;
}

const messages = {
  tr: {
    'insufficient-data': ['Yetersiz veri', 'Bu hat, durak ve saat için güvenilir bir tahmin üretilemiyor. Başka bir saat veya durak seç.'],
    'api-error': ['Tahmin alınamadı', 'Tahmin hizmeti şu anda yanıt vermiyor. Biraz sonra tekrar dene.'],
    retry: 'Tekrar dene',
  },
  en: {
    'insufficient-data': ['Not enough data', 'There is not enough data for a reliable prediction at this line, stop and time. Choose a different time or stop.'],
    'api-error': ['Could not get a prediction', 'The prediction service is unavailable right now. Try again in a moment.'],
    retry: 'Try again',
  },
};

export function PredictionAlert({ error, language, onRetry }: PredictionAlertProps) {
  const titleId = useId();
  const copy = messages[language];
  const [title, description] = copy[error];

  return (
    <section className={styles.alert} aria-labelledby={titleId}>
      <div role="alert">
        <h2 id={titleId} className={styles.title}>{title}</h2>
        <p className={styles.description}>{description}</p>
      </div>
      {error === 'api-error' && onRetry && (
        <button className={styles.retry} type="button" onClick={onRetry}>{copy.retry}</button>
      )}
    </section>
  );
}
