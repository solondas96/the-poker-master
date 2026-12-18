export const SUITS = ['c', 'd', 'h', 's'] as const;
export type Suit = (typeof SUITS)[number];

export const RANKS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14] as const;
export type Rank = (typeof RANKS)[number];

export interface Card {
  readonly rank: Rank;
  readonly suit: Suit;
}

const RANK_SYMBOL: Record<Rank, string> = {
  2: '2',
  3: '3',
  4: '4',
  5: '5',
  6: '6',
  7: '7',
  8: '8',
  9: '9',
  10: 'T',
  11: 'J',
  12: 'Q',
  13: 'K',
  14: 'A',
};

const RANK_FROM_SYMBOL: Record<string, Rank> = Object.fromEntries(
  RANKS.map((rank) => [RANK_SYMBOL[rank], rank]),
);

const SINGULAR: Record<Rank, string> = {
  2: 'Two',
  3: 'Three',
  4: 'Four',
  5: 'Five',
  6: 'Six',
  7: 'Seven',
  8: 'Eight',
  9: 'Nine',
  10: 'Ten',
  11: 'Jack',
  12: 'Queen',
  13: 'King',
  14: 'Ace',
};

const PLURAL: Record<Rank, string> = {
  2: 'Twos',
  3: 'Threes',
  4: 'Fours',
  5: 'Fives',
  6: 'Sixes',
  7: 'Sevens',
  8: 'Eights',
  9: 'Nines',
  10: 'Tens',
  11: 'Jacks',
  12: 'Queens',
  13: 'Kings',
  14: 'Aces',
};

export function isRank(value: number): value is Rank {
  return (RANKS as readonly number[]).includes(value);
}

/** Human-readable rank name, e.g. "Ace" or "Kings". */
export function rankName(value: number, plural = false): string {
  if (!isRank(value)) throw new RangeError(`Invalid rank: ${String(value)}`);
  return plural ? PLURAL[value] : SINGULAR[value];
}

/** Creates an unshuffled 52-card deck, ordered by suit then rank. */
export function createDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ rank, suit });
    }
  }
  return deck;
}

/** Short notation, e.g. "As" for the ace of spades or "Td" for the ten of diamonds. */
export function cardToString(card: Card): string {
  return `${RANK_SYMBOL[card.rank]}${card.suit}`;
}

/** Parses short notation such as "Kh" or "2c". Throws on invalid input. */
export function parseCard(text: string): Card {
  const symbol = text.slice(0, -1).toUpperCase();
  const suit = text.slice(-1).toLowerCase();
  const rank = RANK_FROM_SYMBOL[symbol];
  if (rank === undefined || !(SUITS as readonly string[]).includes(suit)) {
    throw new RangeError(`Invalid card: ${text}`);
  }
  return { rank, suit: suit as Suit };
}

export function cardsEqual(a: Card, b: Card): boolean {
  return a.rank === b.rank && a.suit === b.suit;
}
