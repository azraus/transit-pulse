import type { TransportType } from '../../types/congestion';

interface TransportIconProps {
  type?: TransportType;
  size?: number;
}

/** Minimal line icons for transport modes (decorative, hidden from screen readers). */
export function TransportIcon({ type = 'bus', size = 20 }: TransportIconProps) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.6,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    focusable: false,
  };

  if (type === 'metro' || type === 'tram') {
    return (
      <svg {...common}>
        <rect x="5" y="3" width="14" height="14" rx="3" />
        <path d="M5 11h14" />
        <circle cx="9" cy="14" r="0.6" fill="currentColor" />
        <circle cx="15" cy="14" r="0.6" fill="currentColor" />
        <path d="M8 21l2-4M16 21l-2-4" />
        {type === 'tram' && <path d="M9 3l3-2 3 2" />}
      </svg>
    );
  }

  return (
    <svg {...common}>
      <rect x="4" y="3" width="16" height="14" rx="2.5" />
      <path d="M4 10h16M8 3v7M16 3v7" />
      <circle cx="8" cy="14" r="0.6" fill="currentColor" />
      <circle cx="16" cy="14" r="0.6" fill="currentColor" />
      <path d="M7 17v3M17 17v3" />
    </svg>
  );
}
