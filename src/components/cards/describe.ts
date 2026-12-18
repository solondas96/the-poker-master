import { rankName, type Card, type Rank, type Suit } from '../../engine/cards';

const SUIT_NAME: Record<Suit, string> = {
  c: 'clubs',
  d: 'diamonds',
  h: 'hearts',
  s: 'spades',
};

export const SUIT_SYMBOL: Record<Suit, string> = {
  c: '♣',
  d: '♦',
  h: '♥',
  s: '♠',
};

export const RANK_LABEL: Record<Rank, string> = {
  2: '2',
  3: '3',
  4: '4',
  5: '5',
  6: '6',
  7: '7',
  8: '8',
  9: '9',
  10: '10',
  11: 'J',
  12: 'Q',
  13: 'K',
  14: 'A',
};

/** Screen-reader description, e.g. "Ten of hearts". */
export function describeCard(card: Card): string {
  return `${rankName(card.rank)} of ${SUIT_NAME[card.suit]}`;
}

/** Hearts and diamonds are red. Suits are always also shown as a symbol, never by colour alone. */
export function isRedSuit(suit: Suit): boolean {
  return suit === 'h' || suit === 'd';
}
