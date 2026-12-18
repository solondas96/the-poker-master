import { CATEGORY, type Category } from '../engine/evaluator';

export interface HandRankingEntry {
  readonly category: Category;
  readonly name: string;
  readonly meaning: string;
  /** Five cards in short notation, such as "Ah" for the ace of hearts. */
  readonly example: readonly string[];
}

/** Best hand first. Each example is checked against the evaluator in the tests. */
export const HAND_RANKINGS: readonly HandRankingEntry[] = [
  {
    category: 8,
    name: 'Royal Flush',
    meaning: 'Ace, king, queen, jack and ten of one suit.',
    example: ['As', 'Ks', 'Qs', 'Js', 'Ts'],
  },
  {
    category: 8,
    name: 'Straight Flush',
    meaning: 'Five cards in a row, all of one suit.',
    example: ['9h', '8h', '7h', '6h', '5h'],
  },
  {
    category: 7,
    name: 'Four of a Kind',
    meaning: 'Four cards of the same rank.',
    example: ['8c', '8d', '8h', '8s', 'Kc'],
  },
  {
    category: 6,
    name: 'Full House',
    meaning: 'Three of one rank and a pair of another.',
    example: ['Kc', 'Kd', 'Ks', '7h', '7c'],
  },
  {
    category: 5,
    name: 'Flush',
    meaning: 'Five cards of one suit, in any order.',
    example: ['Ad', 'Jd', '9d', '6d', '3d'],
  },
  {
    category: 4,
    name: 'Straight',
    meaning: 'Five cards in a row, of mixed suits.',
    example: ['Ts', '9h', '8c', '7d', '6s'],
  },
  {
    category: 3,
    name: 'Three of a Kind',
    meaning: 'Three cards of the same rank.',
    example: ['5c', '5d', '5h', 'Ks', '2c'],
  },
  {
    category: 2,
    name: 'Two Pair',
    meaning: 'Two different pairs.',
    example: ['Qs', 'Qh', '4c', '4d', '9s'],
  },
  {
    category: 1,
    name: 'One Pair',
    meaning: 'Two cards of the same rank.',
    example: ['Jc', 'Jh', 'As', '7d', '3c'],
  },
  {
    category: 0,
    name: 'High Card',
    meaning: 'None of the above. The highest card plays.',
    example: ['Ac', 'Jh', '8s', '5d', '2c'],
  },
];

export const RANKING_CATEGORIES = Object.values(CATEGORY);
