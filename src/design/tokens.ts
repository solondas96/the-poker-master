// Single source of truth for the "Midnight Luxe Casino" design system.
// Consumed by tailwind.config.ts and by TypeScript code that needs raw values (e.g. canvas, SVG).

export const colors = {
  night: {
    950: '#070A11',
    900: '#0A0E17', // app background
    800: '#111827',
    700: '#1A2233',
    600: '#252F45',
  },
  felt: {
    light: '#0F5132',
    dark: '#0B3D26',
    rail: '#3A2418',
    railHighlight: '#6B4A2E',
  },
  gold: {
    base: '#D4AF37',
    light: '#F5D67B',
    deep: '#9C7A1F',
  },
  status: {
    danger: '#E5484D',
    success: '#30A46C',
    info: '#3E63DD',
  },
  card: {
    face: '#FAF8F3',
    red: '#C62828',
    black: '#1A1A1A',
    back: '#101A33',
  },
  text: {
    primary: '#F4F1EA',
    secondary: '#A9B0BF',
    muted: '#6B7385',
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

export const radii = {
  sm: '6px',
  md: '12px',
  lg: '18px',
  xl: '28px',
  pill: '9999px',
} as const;

export const shadows = {
  panel: '0 10px 30px -10px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.06)',
  glowGold: '0 0 0 1px rgba(212, 175, 55, 0.5), 0 0 24px 2px rgba(212, 175, 55, 0.35)',
  felt: 'inset 0 0 80px rgba(0, 0, 0, 0.55)',
  card: '0 6px 16px -4px rgba(0, 0, 0, 0.7)',
} as const;

export const spacing = {
  xs: '4px',
  sm: '8px',
  md: '16px',
  lg: '24px',
  xl: '40px',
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

export const fonts = {
  display: '"Playfair Display", Georgia, serif',
  sans: 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif',
  mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
} as const;
