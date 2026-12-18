import { rankName, type Card } from './cards';

export const CATEGORY = {
  HIGH_CARD: 0,
  PAIR: 1,
  TWO_PAIR: 2,
  TRIPS: 3,
  STRAIGHT: 4,
  FLUSH: 5,
  FULL_HOUSE: 6,
  QUADS: 7,
  STRAIGHT_FLUSH: 8,
} as const;

export type Category = (typeof CATEGORY)[keyof typeof CATEGORY];

export const CATEGORY_NAME: Record<Category, string> = {
  0: 'High Card',
  1: 'Pair',
  2: 'Two Pair',
  3: 'Three of a Kind',
  4: 'Straight',
  5: 'Flush',
  6: 'Full House',
  7: 'Four of a Kind',
  8: 'Straight Flush',
};

export interface HandRank {
  readonly category: Category;
  /** [category, ...tiebreak ranks]. Compare lexicographically with compareScores. */
  readonly score: readonly number[];
  /** The best five cards, ordered by importance. */
  readonly cards: readonly Card[];
  readonly label: string;
}

/** Lexicographic comparison of two scores. Positive if a wins, negative if b wins, 0 on a tie. */
export function compareScores(a: readonly number[], b: readonly number[]): number {
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const diff = (a[i] ?? 0) - (b[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

/** Returns the high card of a straight (5 for the wheel), or 0 if the five values are not a straight. */
function straightTop(values: readonly number[]): number {
  const unique = [...new Set(values)].sort((x, y) => y - x);
  if (unique.length !== 5) return 0;
  const high = unique[0] ?? 0;
  const low = unique[4] ?? 0;
  if (high - low === 4) return high;
  if (unique.join(',') === '14,5,4,3,2') return 5;
  return 0;
}

interface FiveResult {
  readonly category: Category;
  readonly ranks: readonly number[];
  readonly cards: readonly Card[];
}

/** Orders a straight's cards high to low. In a wheel the ace plays low. */
function orderStraight(cards: readonly Card[], high: number): Card[] {
  const value = (c: Card) => (high === 5 && c.rank === 14 ? 1 : c.rank);
  return [...cards].sort((a, b) => value(b) - value(a));
}

function evaluateFive(cards: readonly Card[]): FiveResult {
  const first = cards[0];
  const flush = first !== undefined && cards.every((c) => c.suit === first.suit);
  const counts = new Map<number, number>();
  for (const card of cards) counts.set(card.rank, (counts.get(card.rank) ?? 0) + 1);

  // Groups sorted by multiplicity first, then rank: this is the kicker order.
  const groups = [...counts]
    .map(([rank, count]) => ({ rank, count }))
    .sort((a, b) => b.count - a.count || b.rank - a.rank);
  const groupOrder = new Map(groups.map((g, i) => [g.rank, i]));
  const byGroup = [...cards].sort(
    (a, b) => (groupOrder.get(a.rank) ?? 0) - (groupOrder.get(b.rank) ?? 0) || b.rank - a.rank,
  );
  const byRankDesc = [...cards].sort((a, b) => b.rank - a.rank);
  const ranksInGroupOrder = groups.map((g) => g.rank);
  const pattern = groups.map((g) => g.count).join(',');
  const straight = straightTop(cards.map((c) => c.rank));

  if (flush && straight) {
    return {
      category: CATEGORY.STRAIGHT_FLUSH,
      ranks: [straight],
      cards: orderStraight(cards, straight),
    };
  }
  if (pattern === '4,1') {
    return { category: CATEGORY.QUADS, ranks: ranksInGroupOrder, cards: byGroup };
  }
  if (pattern === '3,2') {
    return { category: CATEGORY.FULL_HOUSE, ranks: ranksInGroupOrder, cards: byGroup };
  }
  if (pattern === '3,1,1') {
    return { category: CATEGORY.TRIPS, ranks: ranksInGroupOrder, cards: byGroup };
  }
  if (pattern === '2,2,1') {
    return { category: CATEGORY.TWO_PAIR, ranks: ranksInGroupOrder, cards: byGroup };
  }
  if (pattern === '2,1,1,1') {
    return { category: CATEGORY.PAIR, ranks: ranksInGroupOrder, cards: byGroup };
  }
  if (flush) {
    return { category: CATEGORY.FLUSH, ranks: byRankDesc.map((c) => c.rank), cards: byRankDesc };
  }
  if (straight) {
    return {
      category: CATEGORY.STRAIGHT,
      ranks: [straight],
      cards: orderStraight(cards, straight),
    };
  }
  return { category: CATEGORY.HIGH_CARD, ranks: byRankDesc.map((c) => c.rank), cards: byRankDesc };
}

function labelFor(category: Category, ranks: readonly number[]): string {
  const at = (i: number): number => ranks[i] ?? 0;
  const high = at(0);
  switch (category) {
    case CATEGORY.STRAIGHT_FLUSH:
      return high === 14 ? 'Royal Flush' : `Straight Flush, ${rankName(high)} high`;
    case CATEGORY.QUADS:
      return `Four of a Kind, ${rankName(high, true)}, ${rankName(at(1))} kicker`;
    case CATEGORY.FULL_HOUSE:
      return `Full House, ${rankName(high, true)} over ${rankName(at(1), true)}`;
    case CATEGORY.FLUSH:
      return `Flush, ${rankName(high)} high`;
    case CATEGORY.STRAIGHT:
      return `Straight, ${rankName(high)} high`;
    case CATEGORY.TRIPS:
      return `Three of a Kind, ${rankName(high, true)}, ${rankName(at(1))} kicker`;
    case CATEGORY.TWO_PAIR:
      return `Two Pair, ${rankName(high, true)} and ${rankName(at(1), true)}, ${rankName(at(2))} kicker`;
    case CATEGORY.PAIR:
      return `Pair of ${rankName(high, true)}, ${rankName(at(1))} kicker`;
    case CATEGORY.HIGH_CARD:
      return `${rankName(high)} high`;
  }
}

function toHandRank(result: FiveResult): HandRank {
  return {
    category: result.category,
    score: [result.category, ...result.ranks],
    cards: result.cards,
    label: labelFor(result.category, result.ranks),
  };
}

/** All k-element combinations of items, in a stable order. */
function combinations<T>(items: readonly T[], k: number): T[][] {
  if (k === 0) return [[]];
  const out: T[][] = [];
  for (let i = 0; i <= items.length - k; i++) {
    const head = items[i];
    if (head === undefined) continue;
    for (const tail of combinations(items.slice(i + 1), k - 1)) {
      out.push([head, ...tail]);
    }
  }
  return out;
}

/**
 * Evaluates the best five-card hand from 5 to 7 cards.
 * Throws a RangeError for any other card count.
 */
export function evaluateHand(cards: readonly Card[]): HandRank {
  if (cards.length < 5 || cards.length > 7) {
    throw new RangeError(`evaluateHand needs 5-7 cards, got ${String(cards.length)}`);
  }
  let best: FiveResult | null = null;
  for (const combo of combinations(cards, 5)) {
    const result = evaluateFive(combo);
    if (
      best === null ||
      compareScores([result.category, ...result.ranks], [best.category, ...best.ranks]) > 0
    ) {
      best = result;
    }
  }
  if (best === null) throw new Error('unreachable: no five-card combinations');
  return toHandRank(best);
}

export function compareHands(a: HandRank, b: HandRank): number {
  return compareScores(a.score, b.score);
}
