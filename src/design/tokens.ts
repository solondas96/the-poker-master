// Single source of truth for the design system: neutral graphite surfaces, one gold accent,
// and a system type scale modelled on Apple's platform typography.
// Consumed by tailwind.config.ts and by TypeScript code that needs raw values (e.g. canvas, SVG).

export const colors = {
  night: {
    950: '#000000',
    900: '#0B0B0D', // app background
    800: '#1C1C1E', // raised surface
    700: '#2C2C2E', // controls and fills
    600: '#3A3A3C', // separators and strong fills
  },
  felt: {
    light: '#14503A',
    dark: '#0C3327',
    rail: '#2A2A2E',
    railHighlight: '#3D3D42',
  },
  gold: {
    base: '#D4AF37', // the single accent: primary actions and the active seat
    light: '#F2D27A',
    deep: '#9C7A1F',
  },
  status: {
    danger: '#FF453A',
    success: '#30D158',
    info: '#0A84FF',
  },
  card: {
    face: '#FAF8F3',
    red: '#C62828',
    black: '#1A1A1A',
    back: '#101A33',
  },
  // Text colours are checked against night.900: primary and secondary meet WCAG AA for body text,
  // and muted meets it for captions.
  text: {
    primary: '#F5F5F7',
    secondary: '#A1A1A6',
    muted: '#8E8E93',
  },
  chip: {
    '1': '#F4F4F4',
    '5': '#C62828',
    '25': '#2E7D32',
    '100': '#161616',
    '500': '#6A1B9A',
    '1000': '#D4AF37',
  },
} as const;

/** Continuous-style corner radii. Panels are large and soft; controls are smaller. */
export const radii = {
  sm: '8px',
  md: '12px',
  lg: '20px',
  xl: '28px',
  pill: '9999px',
} as const;

export const shadows = {
  panel: '0 20px 40px -20px rgba(0, 0, 0, 0.7), inset 0 0.5px 0 rgba(255, 255, 255, 0.08)',
  glowGold: '0 0 0 1px rgba(212, 175, 55, 0.5), 0 0 24px 2px rgba(212, 175, 55, 0.3)',
  felt: 'inset 0 0 80px rgba(0, 0, 0, 0.45)',
  card: '0 6px 16px -4px rgba(0, 0, 0, 0.6)',
} as const;

export const spacing = {
  xs: '4px',
  sm: '8px',
  md: '16px',
  lg: '24px',
  xl: '40px',
} as const;

/** Type scale, in px, with line height and tracking. Nothing on screen goes below caption (12px). */
export const typeScale = {
  largeTitle: { size: '34px', line: '41px', tracking: '-0.02em', weight: '700' },
  title: { size: '28px', line: '34px', tracking: '-0.015em', weight: '700' },
  title2: { size: '22px', line: '28px', tracking: '-0.01em', weight: '600' },
  headline: { size: '17px', line: '22px', tracking: '-0.005em', weight: '600' },
  body: { size: '17px', line: '22px', tracking: '0', weight: '400' },
  callout: { size: '16px', line: '21px', tracking: '0', weight: '400' },
  subhead: { size: '15px', line: '20px', tracking: '0', weight: '400' },
  footnote: { size: '13px', line: '18px', tracking: '0', weight: '400' },
  caption: { size: '12px', line: '16px', tracking: '0', weight: '400' },
} as const;

export const motion = {
  // Durations in milliseconds. Multiply by the animation-speed setting factor at runtime.
  instant: 120,
  fast: 200,
  base: 320,
  slow: 600,
  deal: 420,
  celebrate: 1600,
  // Framer Motion spring presets.
  springSoft: { type: 'spring', stiffness: 260, damping: 26 },
  springSnappy: { type: 'spring', stiffness: 420, damping: 30 },
} as const;

/** System fonts first, so the UI uses San Francisco on Apple devices and the platform default elsewhere. */
export const fonts = {
  display: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", system-ui, sans-serif',
  sans: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", system-ui, sans-serif',
  mono: 'ui-monospace, "SF Mono", SFMono-Regular, Menlo, monospace',
} as const;
