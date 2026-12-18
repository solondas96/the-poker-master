import { describe, expect, it } from 'vitest';
import { parseCard } from '../../engine/cards';
import { evaluateHand } from '../../engine/evaluator';
import { HAND_RANKINGS } from '../rankings';

describe('hand rankings cheat sheet', () => {
  it('lists every hand, best first, with an example that really makes that hand', () => {
    const categories = HAND_RANKINGS.map((h) => h.category);
    const sorted = [...categories].sort((a, b) => b - a);
    expect(categories).toEqual(sorted);
    for (const entry of HAND_RANKINGS) {
      const rank = evaluateHand(entry.example.map(parseCard));
      expect(rank.category, entry.name).toBe(entry.category);
    }
  });

  it('names the royal flush correctly', () => {
    const royal = HAND_RANKINGS.find((h) => h.name === 'Royal Flush');
    expect(royal).toBeDefined();
    expect(evaluateHand((royal?.example ?? []).map(parseCard)).label).toMatch(/Royal Flush/);
  });
});
