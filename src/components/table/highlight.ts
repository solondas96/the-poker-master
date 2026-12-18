import type { Card } from '../../engine/cards';
import { cardsEqual } from '../../engine/cards';
import type { HandState } from '../../engine/types';

export type Mark = 'best' | 'dim' | null;

export interface ShowdownMarks {
  /** One mark per board card. Null everywhere when there was no showdown. */
  readonly board: readonly Mark[];
  /** Per seat, one mark per hole card, for seats that showed their hand. */
  readonly seats: ReadonlyMap<number, readonly Mark[]>;
}

const NONE: ShowdownMarks = { board: [], seats: new Map() };

function markOf(cards: readonly Card[], best: readonly Card[]): Mark[] {
  return cards.map((c) => (best.some((b) => cardsEqual(b, c)) ? 'best' : 'dim'));
}

/**
 * Which cards make each shown hand's best five. A hole card is "best" when it is in the seat's best
 * five, and "dim" otherwise. Board cards are "best" when they are in a winning seat's best five.
 */
export function showdownMarks(hand: HandState | null): ShowdownMarks {
  if (!hand || hand.status !== 'complete') return NONE;
  const shown = hand.events.flatMap((e) => (e.kind === 'showdown' ? [e] : []));
  if (shown.length === 0) return NONE;

  const winners = new Set(hand.events.flatMap((e) => (e.kind === 'award' ? [e.seat] : [])));
  const seats = new Map<number, readonly Mark[]>();
  const boardBest: Card[] = [];

  for (const e of shown) {
    const seat = hand.seats[e.seat];
    if (!seat) continue;
    seats.set(e.seat, markOf(seat.hole, e.best));
    if (winners.has(e.seat)) boardBest.push(...e.best);
  }

  return { board: markOf(hand.board, boardBest), seats };
}
