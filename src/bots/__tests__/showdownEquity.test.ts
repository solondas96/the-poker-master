import { describe, expect, it } from 'vitest';
import { parseCard } from '../../engine/cards';
import { createRng } from '../../engine/rng';
import { showdownEquity } from '../showdownEquity';

const cards = (s: string) => s.split(' ').map(parseCard);

describe('showdownEquity', () => {
  it('gives a pocket-pair favourite the larger share before the flop', () => {
    const [aa, kk] = showdownEquity([cards('As Ah'), cards('Ks Kh')], [], 600, createRng('eq-1'));
    expect(aa).toBeGreaterThan(0.7);
    expect(kk).toBeLessThan(0.3);
    expect((aa ?? 0) + (kk ?? 0)).toBeCloseTo(1, 5);
  });

  it('splits the pot when both hands play the same board', () => {
    const board = cards('Ah Kh Qh Jh Th');
    const shares = showdownEquity([cards('2c 3d'), cards('4s 5s')], board, 50, createRng('eq-2'));
    expect(shares).toEqual([0.5, 0.5]);
  });

  it('gives everything to the better hand on a finished board', () => {
    const board = cards('2c 7d 9h Js Kc');
    const shares = showdownEquity([cards('Ad Ac'), cards('3h 4h')], board, 20, createRng('eq-3'));
    expect(shares).toEqual([1, 0]);
  });
});
