import type { Blinds } from '../engine/types';

/** Blind levels for Sit & Go. Each level lasts SNG_LEVEL_MS; the last level repeats. */
export const SNG_LEVELS: readonly Blinds[] = [
  { small: 5, big: 10 },
  { small: 10, big: 20 },
  { small: 15, big: 30 },
  { small: 25, big: 50 },
  { small: 50, big: 100 },
  { small: 75, big: 150 },
  { small: 100, big: 200 },
  { small: 150, big: 300 },
  { small: 200, big: 400 },
  { small: 300, big: 600 },
];
export const SNG_START_BLINDS: Blinds = { small: 5, big: 10 };
export const SNG_LEVEL_MS = 3 * 60 * 1000;
export const SNG_ENTRY_FEE = 100;
/** Share of the prize pool for 1st, 2nd and 3rd place. */
export const PAYOUT_SHARES: readonly number[] = [0.5, 0.3, 0.2];

/** The blinds in force after a given time in the match. */
export function sngBlindsAt(elapsedMs: number): Blinds {
  const level = Math.floor(Math.max(0, elapsedMs) / SNG_LEVEL_MS);
  return SNG_LEVELS[Math.min(level, SNG_LEVELS.length - 1)] ?? SNG_START_BLINDS;
}

export function prizePool(size: number): number {
  return size * SNG_ENTRY_FEE;
}

/** Chips won for a finishing place (1 = winner). Places outside the paid three win nothing. */
export function payoutFor(place: number, size: number): number {
  const share = PAYOUT_SHARES[place - 1];
  if (share === undefined) return 0;
  return Math.floor(prizePool(size) * share);
}
