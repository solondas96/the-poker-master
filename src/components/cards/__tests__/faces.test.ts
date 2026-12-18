import { describe, expect, it } from 'vitest';
import type { Rank } from '../../../engine/cards';
import { isCourt, pipLayout } from '../faces';

describe('pip layouts', () => {
  it('draws the right number of pips for every number card', () => {
    for (let rank = 2; rank <= 10; rank++) {
      expect(pipLayout(rank as Rank), `rank ${String(rank)}`).toHaveLength(rank);
    }
  });

  it('keeps every pip on the card, clear of the corner indices', () => {
    for (let rank = 2; rank <= 10; rank++) {
      for (const pip of pipLayout(rank as Rank)) {
        expect(pip.x).toBeGreaterThanOrEqual(20);
        expect(pip.x).toBeLessThanOrEqual(80);
        expect(pip.y).toBeGreaterThanOrEqual(30);
        expect(pip.y).toBeLessThanOrEqual(110);
      }
    }
  });

  it('leaves the ace and court cards to their own drawings', () => {
    expect(pipLayout(14)).toHaveLength(0);
    expect(isCourt(11)).toBe(true);
    expect(isCourt(13)).toBe(true);
    expect(isCourt(10)).toBe(false);
  });
});
