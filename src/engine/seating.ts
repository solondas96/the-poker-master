import type { Player } from './types';

/** True when seat i has chips and can take part in a hand. */
export function isSeated(players: readonly Player[], i: number): boolean {
  return (players[i]?.stack ?? 0) > 0;
}

/** First seat at or after `from`, going clockwise, that can play. Returns -1 if none. */
export function firstSeatedFrom(players: readonly Player[], from: number): number {
  const n = players.length;
  for (let k = 0; k < n; k++) {
    const i = (from + k) % n;
    if (isSeated(players, i)) return i;
  }
  return -1;
}

/** First seat strictly after `from`, going clockwise, that can play. Returns -1 if none. */
export function nextSeated(players: readonly Player[], from: number): number {
  return firstSeatedFrom(players, (from + 1) % players.length);
}

/** Every seat that can play, starting at `start` (inclusive) and going clockwise. */
export function seatedOrderFrom(players: readonly Player[], start: number): number[] {
  const n = players.length;
  const order: number[] = [];
  for (let k = 0; k < n; k++) {
    const i = (start + k) % n;
    if (isSeated(players, i)) order.push(i);
  }
  return order;
}
