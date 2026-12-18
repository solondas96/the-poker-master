import { describe, expect, it } from 'vitest';
import { parseCard } from '../../engine/cards';
import { canonicalKey, chenScore, inOpenChart } from '../preflop';

const hand = (a: string, b: string) => [parseCard(a), parseCard(b)];

describe('chenScore', () => {
  it('scores the well-known anchors correctly', () => {
    expect(chenScore(hand('Ah', 'Ac'))).toBe(20); // AA
    expect(chenScore(hand('Kh', 'Kc'))).toBe(16); // KK
    expect(chenScore(hand('Ah', 'Kh'))).toBe(12); // AKs
    expect(chenScore(hand('Ah', 'Kc'))).toBe(10); // AKo
    expect(chenScore(hand('7h', '2c'))).toBe(-1); // 72o, the worst hand
  });

  it('rewards suited hands and penalises gaps', () => {
    expect(chenScore(hand('Th', '9h'))).toBeGreaterThan(chenScore(hand('Th', '9c')));
    expect(chenScore(hand('Th', '9c'))).toBeGreaterThan(chenScore(hand('Th', '6c')));
  });

  it('gives connectors below a queen the straight bonus', () => {
    expect(chenScore(hand('9h', '8c'))).toBeGreaterThan(chenScore(hand('Qh', 'Jc')) - 10);
    // 9-8 offsuit: 4.5 high card, no gap, +1 connector bonus -> 6
    expect(chenScore(hand('9h', '8c'))).toBe(6);
  });
});

describe('canonicalKey', () => {
  it('names pairs, suited and offsuit hands', () => {
    expect(canonicalKey(hand('Ah', 'Ac'))).toBe('AA');
    expect(canonicalKey(hand('Kh', 'Qh'))).toBe('KQs');
    expect(canonicalKey(hand('Kh', 'Qc'))).toBe('KQo');
    expect(canonicalKey(hand('2h', 'Tc'))).toBe('T2o');
  });
});

describe('opening charts', () => {
  it('opens premium hands from every position', () => {
    for (const pos of ['EP', 'MP', 'LP', 'BTN', 'SB'] as const) {
      expect(inOpenChart(pos, hand('Ah', 'Ac'))).toBe(true);
    }
  });

  it('never opens 72o from any position', () => {
    for (const pos of ['EP', 'MP', 'LP', 'BTN', 'SB'] as const) {
      expect(inOpenChart(pos, hand('7h', '2c'))).toBe(false);
    }
  });

  it('opens wider from late position than from early position', () => {
    // 65s is a late-position opener only.
    expect(inOpenChart('EP', hand('6h', '5h'))).toBe(false);
    expect(inOpenChart('BTN', hand('6h', '5h'))).toBe(true);
  });
});
