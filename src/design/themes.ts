/** Appearance choices the player can pick in Settings. */

export type FeltName = 'green' | 'navy' | 'burgundy';
export type CardBackName = 'midnight' | 'crimson' | 'emerald';

export const FELTS: Record<
  FeltName,
  { readonly label: string; readonly light: string; readonly dark: string }
> = {
  green: { label: 'Classic green', light: '#0F5132', dark: '#082B1B' },
  navy: { label: 'Midnight navy', light: '#1B3A6B', dark: '#0B1E3D' },
  burgundy: { label: 'Burgundy', light: '#6B1B2A', dark: '#3B0E17' },
};

export const CARD_BACKS: Record<
  CardBackName,
  { readonly label: string; readonly fill: string; readonly line: string }
> = {
  midnight: { label: 'Midnight gold', fill: '#101A33', line: '#D4AF37' },
  crimson: { label: 'Crimson', fill: '#4A0E1B', line: '#E8C46A' },
  emerald: { label: 'Emerald', fill: '#0B3D26', line: '#E8C46A' },
};

export function feltBackground(name: FeltName): string {
  const f = FELTS[name];
  return `radial-gradient(ellipse at center, ${f.light} 0%, ${f.dark} 70%, ${f.dark} 100%)`;
}

/** Suit colours. The four-colour deck gives each suit its own colour, so suits never rely on red and black alone. */
export function suitColour(suit: 'c' | 'd' | 'h' | 's', fourColour: boolean): string {
  if (fourColour) {
    if (suit === 'h') return '#C62828';
    if (suit === 'd') return '#1E5BC6';
    if (suit === 'c') return '#2E7D32';
    return '#1A1A1A';
  }
  return suit === 'h' || suit === 'd' ? '#C62828' : '#1A1A1A';
}
