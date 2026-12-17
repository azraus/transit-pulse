import type { Language } from '../../i18n/congestion';
import { getUrbanMessages } from '../../i18n/urban';
import { UrbanIcon } from './UrbanIcon';

interface UrbanHeaderProps {
  language: Language;
  dark: boolean;
  onLanguageChange: (language: Language) => void;
  onThemeToggle: () => void;
}

/** Top bar with the TransitPulse signature wordmark, city, language and theme controls. */
export function UrbanHeader({ language, dark, onLanguageChange, onThemeToggle }: UrbanHeaderProps) {
  const t = getUrbanMessages(language);
  const themeLabel = dark ? t.lightTheme : t.darkTheme;
  return (
    <header className="tpu-top">
      <div className="tpu-brand" role="img" aria-label={t.brandLabel}>
        <div className="tpu-signature-name" aria-hidden="true">
          <span className="tpu-signature-transit">Transit</span>
          <span className="tpu-signature-pulse">Pulse</span>
          <span className="tpu-signature-dot" />
        </div>
        <div className="tpu-signature-caption" aria-hidden="true">
          <span className="tpu-signature-rule" />
          <small>{t.brandCaption}</small>
        </div>
      </div>
      <div className="tpu-topright">
        <span className="tpu-location">
          <UrbanIcon name="pin" />
          {t.location}
        </span>
        <div className="tpu-divider" aria-hidden="true" />
        <div className="tpu-switch" role="group" aria-label={t.languageGroup}>
          {(['tr', 'en'] as const).map((code) => (
            <button key={code} type="button" aria-pressed={language === code} onClick={() => onLanguageChange(code)}>
              {code.toUpperCase()}
            </button>
          ))}
        </div>
        <button className="tpu-iconbutton" type="button" aria-label={themeLabel} title={themeLabel} onClick={onThemeToggle}>
          <UrbanIcon name={dark ? 'sun' : 'moon'} />
        </button>
      </div>
    </header>
  );
}
