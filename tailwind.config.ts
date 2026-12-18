import type { Config } from 'tailwindcss';
import { colors, radii, shadows, fonts } from './src/design/tokens';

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
      fontFamily: {
        display: fonts.display.split(', '),
        sans: fonts.sans.split(', '),
        mono: fonts.mono.split(', '),
      },
      backgroundImage: {
        'app-vignette': 'radial-gradient(ellipse at 50% 0%, #15203A 0%, #0A0E17 55%, #070A11 100%)',
        'felt-radial': 'radial-gradient(ellipse at center, #0F5132 0%, #0B3D26 70%, #082B1B 100%)',
        'rail-leather': 'linear-gradient(180deg, #6B4A2E 0%, #3A2418 45%, #241510 100%)',
        'glass-sheen':
          'linear-gradient(180deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.02) 100%)',
      },
    },
  },
  plugins: [],
} satisfies Config;
