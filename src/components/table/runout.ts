import type { HandState } from '../../engine/types';

/** How many board cards the table shows. Steps one card at a time toward the target, so a runout is watched card by card. */
export function nextVisible(visible: number, target: number): number {
  if (visible > target) return target;
  if (visible < target) return visible + 1;
  return visible;
}

/** Seats that are all-in and still live. Two or more means a showdown is coming, so their cards are shown. */
export function contenderSeats(hand: HandState | null): number[] {
  if (!hand) return [];
  const seats = hand.seats.flatMap((s, i) => (s.inHand && !s.folded && s.allIn ? [i] : []));
  return seats.length >= 2 ? seats : [];
}
