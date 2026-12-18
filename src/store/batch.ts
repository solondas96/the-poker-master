import type { GameState, HandEvent } from '../engine/types';

/** Events added by a single state change. Effects react to these, not to the whole history. */
export function freshEventsOf(prev: GameState, next: GameState): HandEvent[] {
  const hand = next.hand;
  if (!hand) return [];
  const prevHand = prev.hand;
  const sameHand = prevHand !== null && prevHand.handNumber === hand.handNumber;
  return sameHand ? hand.events.slice(prevHand.events.length) : [...hand.events];
}
