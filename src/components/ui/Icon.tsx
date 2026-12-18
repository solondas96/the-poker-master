import type { ReactNode } from 'react';

/** Line icons drawn on a 24-point grid, stroked in the current colour. Decorative by default; pair with visible text. */
const PATHS: Record<IconName, ReactNode> = {
  play: <path d="M7 4.8v14.4L19 12z" />,
  chevron: <path d="M9 5l7 7-7 7" />,
  back: <path d="M15 5l-7 7 7 7" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  fold: <path d="M6 6l12 12M18 6L6 18" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  call: <path d="M4 12h12M12 6l6 6-6 6" />,
  raise: <path d="M12 19V5M6 11l6-6 6 6" />,
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2.8v2.4M12 18.8v2.4M4.9 4.9l1.7 1.7M17.4 17.4l1.7 1.7M2.8 12h2.4M18.8 12h2.4M4.9 19.1l1.7-1.7M17.4 6.6l1.7-1.7" />
    </>
  ),
  stats: <path d="M5 19V11M12 19V5M19 19v-8" />,
  tutorial: (
    <>
      <path d="M4 6.5C6.5 5 9.5 5 12 6.5v12c-2.5-1.5-5.5-1.5-8 0z" />
      <path d="M20 6.5C17.5 5 14.5 5 12 6.5v12c2.5-1.5 5.5-1.5 8 0z" />
    </>
  ),
  rankings: (
    <>
      <path d="M8 6h12M8 12h12M8 18h12" />
      <circle cx="4" cy="6" r="1" />
      <circle cx="4" cy="12" r="1" />
      <circle cx="4" cy="18" r="1" />
    </>
  ),
};

export type IconName =
  | 'play'
  | 'chevron'
  | 'back'
  | 'close'
  | 'fold'
  | 'check'
  | 'call'
  | 'raise'
  | 'settings'
  | 'stats'
  | 'tutorial'
  | 'rankings';

export interface IconProps {
  readonly name: IconName;
  readonly size?: number;
  readonly className?: string;
}

export function Icon({ name, size = 20, className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      focusable="false"
      className={className}
    >
      {PATHS[name]}
    </svg>
  );
}
