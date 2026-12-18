import { createDeck, type Card } from '../engine/cards';
import { compareHands, evaluateHand } from '../engine/evaluator';

const keyOf = (c: Card): string => `${String(c.rank)}${c.suit}`;

/**
 * Each hand's expected share of the pot, when the hole cards are known and the rest of the board
 * is dealt at random. Ties split the pot equally. The result has one share per hand, summing to about 1.
 */
export function showdownEquity(
  hands: readonly (readonly Card[])[],
  board: readonly Card[],
  iterations: number,
  rand: () => number,
): number[] {
  const known = new Set([...hands.flat(), ...board].map(keyOf));
  const pool = createDeck().filter((c) => !known.has(keyOf(c)));
  const needed = 5 - board.length;
  const shares = hands.map(() => 0);

  for (let it = 0; it < iterations; it++) {
    const deck = pool.slice();
    for (let i = 0; i < needed; i++) {
      const j = i + Math.floor(rand() * (deck.length - i));
      const a = deck[i];
      const b = deck[j];
      if (a === undefined || b === undefined) continue;
      deck[i] = b;
      deck[j] = a;
    }
    const full = [...board, ...deck.slice(0, needed)];
    const ranks = hands.map((h) => evaluateHand([...h, ...full]));

    let top = ranks[0];
    for (const r of ranks) {
      if (top && compareHands(r, top) > 0) top = r;
    }
    const winners = ranks.flatMap((r, i) => (top && compareHands(r, top) === 0 ? [i] : []));
    for (const w of winners) shares[w] = (shares[w] ?? 0) + 1 / winners.length;
  }

  return shares.map((s) => s / iterations);
}
