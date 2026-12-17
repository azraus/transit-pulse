import { useId } from 'react';
import banner from '../../assets/urban-banner.webp';
import type { Language } from '../../i18n/congestion';
import { getUrbanMessages } from '../../i18n/urban';

/**
 * City banner: live, translatable text on the left and the approved bus + metro
 * artwork (taken unchanged from the Final V3 reference) on the right.
 * The artwork is decorative, so it is hidden from assistive technology.
 */
export function UrbanHero({ language }: { language: Language }) {
  const t = getUrbanMessages(language);
  const titleId = useId();
  return (
    <section className="tpu-hero" aria-labelledby={titleId}>
      <div className="tpu-hero-copy">
        <svg className="tpu-hero-symbol" viewBox="0 0 112 32" fill="none" aria-hidden="true" focusable="false">
          <path d="M3 16H109" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
          <circle cx="21" cy="16" r="11" fill="#0c322c" stroke="currentColor" strokeWidth="4" />
          <circle cx="91" cy="16" r="11" fill="#0c322c" stroke="currentColor" strokeWidth="4" />
        </svg>
        <h1 id={titleId}>{t.hero}</h1>
        <p>{t.intro}</p>
        <span className="tpu-hero-accent" aria-hidden="true" />
      </div>
      <div className="tpu-route-art" aria-hidden="true">
        <img alt="" src={banner} width={1322} height={384} decoding="async" />
      </div>
    </section>
  );
}
