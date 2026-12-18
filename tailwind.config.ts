import type { Config } from 'tailwindcss';
import { colors, radii, shadows, fonts, typeScale } from './src/design/tokens';

const fontSize = Object.fromEntries(
  Object.entries(typeScale).map(([name, t]) => [
    name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`),
    [t.size, { lineHeight: t.line, letterSpacing: t.tracking, fontWeight: t.weight }],
  ]),
);

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        night: colors.night,
        felt: colors.felt,
        gold: colors.gold,
        status: colors.status,
        card: colors.card,
        ink: colors.text,
        chip: colors.chip,
      },
      borderRadius: radii,
      boxShadow: shadows,
      fontSize,
      fontFamily: {
        display: fonts.display.split(', '),
        sans: fonts.sans.split(', '),
        mono: fonts.mono.split(', '),
      },
      backgroundImage: {
        'app-vignette': 'radial-gradient(ellipse at 50% 0%, #1A1A1E 0%, #0B0B0D 55%, #000000 100%)',
        'felt-radial': 'radial-gradient(ellipse at center, #14503A 0%, #0C3327 70%, #082419 100%)',
        'rail-leather': 'linear-gradient(180deg, #3D3D42 0%, #2A2A2E 50%, #1C1C1E 100%)',
        'glass-sheen':
          'linear-gradient(180deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.02) 100%)',
      },
    },
  },
  plugins: [],
} satisfies Config;
