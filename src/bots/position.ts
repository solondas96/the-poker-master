import { seatedOrderFrom } from '../engine/seating';
import type { GameState } from '../engine/types';

export type Position = 'BTN' | 'SB' | 'BB' | 'EP' | 'MP' | 'LP';

/**
 * Position of a seat in the current hand, measured from the button.
 *
 * Heads-up, the button is the small blind and the other seat is the big blind.
 * Otherwise: BTN, SB, BB, then EP (first seat after the blinds), LP (cutoff, last before the button),
 * and MP for everything in between.
 */
export function positionOf(state: GameState, seat: number): Position {
  const hand = state.hand;
  const button = hand?.button ?? state.button;
  const order = seatedOrderFrom(state.players, button);
  const n = order.length;
  const idx = order.indexOf(seat);
  if (idx <= 0) return 'BTN';
  if (n === 2) return 'BB';
  if (idx === 1) return 'SB';
  if (idx === 2) return 'BB';
  if (idx === n - 1) return 'LP';
  if (idx === 3) return 'EP';
  return 'MP';
}

/** True when the seat acts last after the flop (button or cutoff). */
export function inPosition(position: Position): boolean {
  return position === 'BTN' || position === 'LP';
}
