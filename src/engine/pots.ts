import type { HandRank } from './evaluator';
import { compareScores } from './evaluator';
import type { Pot } from './types';

export interface PotContribution {
  readonly seat: number;
  /** Total chips this seat committed over the hand. */
  readonly total: number;
  readonly folded: boolean;
}

export interface PotAward {
  readonly seat: number;
  readonly amount: number;
  readonly potIndex: number;
  /** 'uncalled' means the pot had a single eligible seat, so the chips are returned. */
  readonly reason: 'pot' | 'uncalled';
}

function sameSeats(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((seat, i) => seat === b[i]);
}

/**
 * Builds the main pot and side pots from each seat's total commitment.
 *
 * Walks the distinct commitment levels in ascending order. Each level closes a pot that every
 * contributor at or above that level has paid into, and only non-folded seats at or above the
 * level may win it. Folded chips stay in the pot but folded seats are never eligible.
 * Adjacent pots with the same eligible seats are merged.
 */
export function buildPots(contributions: readonly PotContribution[]): Pot[] {
  const levels = [...new Set(contributions.map((c) => c.total).filter((t) => t > 0))].sort(
    (a, b) => a - b,
  );
  const pots: Pot[] = [];
  let prev = 0;
  for (const level of levels) {
    let amount = 0;
    for (const c of contributions) {
      amount += Math.max(0, Math.min(c.total, level) - prev);
    }
    const eligible = contributions.filter((c) => !c.folded && c.total >= level).map((c) => c.seat);
    prev = level;
    if (amount === 0) continue;

    const last = pots[pots.length - 1];
    if (eligible.length === 0) {
      // Only folded seats reach this level. Its chips belong to the pot below.
      if (last) last.amount += amount;
      continue;
    }
    if (last && sameSeats(last.eligible, eligible)) {
      last.amount += amount;
    } else {
      pots.push({ amount, eligible });
    }
  }
  return pots;
}

/**
 * Awards each pot to the best eligible hand. Ties split evenly. The odd chips go one at a time
 * to the first winners clockwise from the button, so the first seat left of the button gets one.
 *
 * `scores` holds the hand rank of each seat that reached showdown. Seats without a rank are not
 * eligible.
 */
export function awardPots(
  pots: readonly Pot[],
  scores: ReadonlyMap<number, HandRank>,
  button: number,
  seatCount: number,
): PotAward[] {
  const clockwise: number[] = [];
  for (let k = 1; k <= seatCount; k++) clockwise.push((button + k) % seatCount);

  const awards: PotAward[] = [];
  pots.forEach((pot, potIndex) => {
    const contenders = pot.eligible.filter((seat) => scores.has(seat));
    if (contenders.length === 0) return;

    let best: readonly number[] | null = null;
    for (const seat of contenders) {
      const score = scores.get(seat)?.score ?? [];
      if (best === null || compareScores(score, best) > 0) best = score;
    }
    const winners = contenders.filter(
      (seat) => best !== null && compareScores(scores.get(seat)?.score ?? [], best) === 0,
    );
    const ordered = clockwise.filter((seat) => winners.includes(seat));

    const share = Math.floor(pot.amount / ordered.length);
    const remainder = pot.amount - share * ordered.length;
    const reason = pot.eligible.length === 1 ? 'uncalled' : 'pot';
    ordered.forEach((seat, i) => {
      const amount = share + (i < remainder ? 1 : 0);
      if (amount > 0) awards.push({ seat, amount, potIndex, reason });
    });
  });
  return awards;
}
