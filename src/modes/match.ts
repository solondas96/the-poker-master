import type { GameState } from '../engine/types';

/** Progress of a Sit & Go. Cash games never use it. */
export interface MatchState {
  readonly startedAt: number;
  /** Seats knocked out so far, in the order they went out. */
  readonly eliminated: readonly number[];
  readonly over: boolean;
  /** The hero's finishing place. Set once the match is over. */
  readonly place: number | null;
}

export function freshMatch(now: number): MatchState {
  return { startedAt: now, eliminated: [], over: false, place: null };
}

/** Finishing place for a seat, given the seats that went out in order. Only meaningful once the match is over. */
export function placeOf(seat: number, size: number, eliminated: readonly number[]): number {
  const index = eliminated.indexOf(seat);
  return index === -1 ? 1 : size - index;
}

/**
 * Called when a hand ends. Records seats with no chips left, and ends the match when the hero is
 * out or only one player still has chips.
 */
export function advanceMatch(match: MatchState, game: GameState, heroSeat: number): MatchState {
  if (match.over) return match;
  const newlyOut = game.players.flatMap((p, seat) =>
    p.stack === 0 && !match.eliminated.includes(seat) ? [seat] : [],
  );
  const eliminated = [...match.eliminated, ...newlyOut];
  const alive = game.players.filter((p) => p.stack > 0).length;
  const heroOut = eliminated.includes(heroSeat);
  if (!heroOut && alive > 1) return { ...match, eliminated };
  return {
    ...match,
    eliminated,
    over: true,
    place: placeOf(heroSeat, game.players.length, eliminated),
  };
}

export function ordinal(n: number): string {
  const teen = n % 100 >= 11 && n % 100 <= 13;
  const suffix = teen ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
  return `${String(n)}${suffix}`;
}
