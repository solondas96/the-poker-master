import type { Rank } from '../../engine/cards';

/** A pip's centre on the 100 x 140 card. Points below the middle are drawn upside down, as on a real card. */
export interface Pip {
  readonly x: number;
  readonly y: number;
}

const L = 32;
const R = 68;
const C = 50;

/** Standard pip layouts for the ranks 2 to 10. The ace and court cards are drawn separately. */
const LAYOUTS: Partial<Record<Rank, readonly Pip[]>> = {
  2: [
    { x: C, y: 40 },
    { x: C, y: 100 },
  ],
  3: [
    { x: C, y: 36 },
    { x: C, y: 70 },
    { x: C, y: 104 },
  ],
  4: [
    { x: L, y: 40 },
    { x: R, y: 40 },
    { x: L, y: 100 },
    { x: R, y: 100 },
  ],
  5: [
    { x: L, y: 40 },
    { x: R, y: 40 },
    { x: C, y: 70 },
    { x: L, y: 100 },
    { x: R, y: 100 },
  ],
  6: [
    { x: L, y: 38 },
    { x: R, y: 38 },
    { x: L, y: 70 },
    { x: R, y: 70 },
    { x: L, y: 102 },
    { x: R, y: 102 },
  ],
  7: [
    { x: L, y: 38 },
    { x: R, y: 38 },
    { x: C, y: 54 },
    { x: L, y: 70 },
    { x: R, y: 70 },
    { x: L, y: 102 },
    { x: R, y: 102 },
  ],
  8: [
    { x: L, y: 38 },
    { x: R, y: 38 },
    { x: C, y: 54 },
    { x: L, y: 70 },
    { x: R, y: 70 },
    { x: C, y: 86 },
    { x: L, y: 102 },
    { x: R, y: 102 },
  ],
  9: [
    { x: L, y: 36 },
    { x: R, y: 36 },
    { x: L, y: 57 },
    { x: R, y: 57 },
    { x: C, y: 70 },
    { x: L, y: 83 },
    { x: R, y: 83 },
    { x: L, y: 104 },
    { x: R, y: 104 },
  ],
  10: [
    { x: L, y: 36 },
    { x: R, y: 36 },
    { x: C, y: 46 },
    { x: L, y: 57 },
    { x: R, y: 57 },
    { x: L, y: 83 },
    { x: R, y: 83 },
    { x: C, y: 94 },
    { x: L, y: 104 },
    { x: R, y: 104 },
  ],
};

/** Pips for a number card (2 to 10). Empty for the ace and the court cards. */
export function pipLayout(rank: Rank): readonly Pip[] {
  return LAYOUTS[rank] ?? [];
}

export function isCourt(rank: Rank): boolean {
  return rank === 11 || rank === 12 || rank === 13;
}
