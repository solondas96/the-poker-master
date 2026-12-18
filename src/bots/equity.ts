import { createDeck, type Card } from '../engine/cards';
import { compareScores, evaluateHand } from '../engine/evaluator';

export interface EquityRequest {
  readonly hole: readonly Card[];
  readonly board: readonly Card[];
  /** Number of opponents, each holding two unknown random cards. */
  readonly opponents: number;
  readonly iterations: number;
  /** Source of randomness. Use a seeded RNG so results are reproducible. */
  readonly rand: () => number;
}

/**
 * Monte Carlo equity: the share of the pot we expect to win against random hands.
 * A tie counts as an equal share of the pot. Returns a value in [0, 1].
 *
 * Pure and synchronous. In the app it runs inside a Web Worker (see equity.worker.ts).
 */
export function estimateEquity(req: EquityRequest): number {
  if (req.opponents <= 0) return 1;
  const known = new Set([...req.hole, ...req.board].map((c) => `${String(c.rank)}${c.suit}`));
  const pool = createDeck().filter((c) => !known.has(`${String(c.rank)}${c.suit}`));
  const boardNeeded = 5 - req.board.length;
  const needed = boardNeeded + 2 * req.opponents;

  let share = 0;
  for (let it = 0; it < req.iterations; it++) {
    // Partial Fisher–Yates: draw the cards we need from the front of the pool.
    const drawn = pool.slice();
    for (let i = 0; i < needed; i++) {
      const j = i + Math.floor(req.rand() * (drawn.length - i));
      const tmp = drawn[i] as Card;
      drawn[i] = drawn[j] as Card;
      drawn[j] = tmp;
    }
    const fullBoard: Card[] = [...req.board, ...drawn.slice(0, boardNeeded)];
    const mine = evaluateHand([...req.hole, ...fullBoard]).score;

    // Best opponent hand, and how many opponents hold exactly that hand.
    let bestOpp: readonly number[] | null = null;
    let oppTies = 0;
    for (let o = 0; o < req.opponents; o++) {
      const from = boardNeeded + 2 * o;
      const theirs = evaluateHand([...drawn.slice(from, from + 2), ...fullBoard]).score;
      const cmp = bestOpp === null ? 1 : compareScores(theirs, bestOpp);
      if (cmp > 0) {
        bestOpp = theirs;
        oppTies = 1;
      } else if (cmp === 0) {
        oppTies++;
      }
    }

    const vsBest = bestOpp === null ? 1 : compareScores(mine, bestOpp);
    if (vsBest > 0) share += 1;
    else if (vsBest === 0) share += 1 / (oppTies + 1);
  }
  return req.iterations > 0 ? share / req.iterations : 0;
}
