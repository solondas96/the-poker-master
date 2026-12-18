import type { GameState } from '../engine/types';
import { summarizeHand } from './hand';
import type { HandRecord } from './history';

/**
 * Builds the stored record for a finished hand the hero played in.
 * `start` is the table just before the hand was dealt, and `end` is the table once it finished.
 */
export function makeRecord(
  start: GameState,
  end: GameState,
  mode: 'cash' | 'sitAndGo',
  at: number,
  id: number,
): HandRecord | null {
  const hand = end.hand;
  if (!hand || hand.status !== 'complete') return null;
  const startStack = start.players[0]?.stack ?? 0;
  const endStack = end.players[0]?.stack ?? 0;
  if (startStack === 0) return null;
  return {
    id,
    handNumber: hand.handNumber,
    at,
    tableSize: end.players.length,
    mode,
    blinds: { ...start.blinds },
    button: start.button,
    handsStarted: start.handsStarted,
    players: start.players.map((p) => ({ ...p })),
    seed: hand.seed,
    inputs: [...hand.inputs],
    events: [...hand.events],
    summary: summarizeHand(hand, startStack, endStack),
  };
}
