import type { ReactNode } from 'react';

/** Line icons from the Urban Signature reference (24×24, stroke based). */
export type UrbanIconName =
  | 'train'
  | 'bus'
  | 'pin'
  | 'arrow'
  | 'moon'
  | 'sun'
  | 'info'
  | 'clock'
  | 'shield'
  | 'alert'
  | 'refresh';

const PATHS: Record<UrbanIconName, ReactNode> = {
  train: (
    <>
      <rect x="5" y="3" width="14" height="15" rx="4" />
      <path d="M5 11h14M12 3v8M8 18l-3 3m11-3 3 3" />
      <circle cx="9" cy="14.5" r=".7" />
      <circle cx="15" cy="14.5" r=".7" />
    </>
  ),
  bus: (
    <>
      <rect x="4" y="3" width="16" height="16" rx="4" />
      <path d="M4 11h16M8 19v2m8-2v2M2 8v5m20-5v5M9 6h6" />
      <circle cx="8" cy="15" r=".8" />
      <circle cx="16" cy="15" r=".8" />
    </>
  ),
  pin: (
    <>
      <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  arrow: <path d="M4 12h15m-6-6 6 6-6 6" />,
  moon: <path d="M20.5 15A9 9 0 0 1 9 3.5 9 9 0 1 0 20.5 15Z" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5m0-8v.1" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  shield: (
    <>
      <path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z" />
      <path d="m8 12 3 3 5-6" />
    </>
  ),
  alert: (
    <>
      <path d="M12 3 22 20H2L12 3Z" />
      <path d="M12 9v4m0 3v.1" />
    </>
  ),
  refresh: <path d="M20 11a8 8 0 1 0-2 6m2-13v7h-7" />,
};

export function UrbanIcon({ name, className }: { name: UrbanIconName; className?: string }) {
  return (
    <svg className={['tpu-icon', className].filter(Boolean).join(' ')} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {PATHS[name]}
    </svg>
  );
}
