import { useEffect, useState, type RefObject } from 'react';

/**
 * Becomes true once the element scrolls into view (used for the reveal animation).
 * Falls back to `true` where IntersectionObserver is not available.
 */
export function useInView(ref: RefObject<Element | null>, rootMargin = '0px 0px -10% 0px'): boolean {
  const [inView, setInView] = useState(() => typeof IntersectionObserver === 'undefined');

  useEffect(() => {
    const element = ref.current;
    if (!element || inView || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin, threshold: 0.05 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, rootMargin, inView]);

  return inView;
}
