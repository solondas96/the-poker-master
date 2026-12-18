import { useEffect, useState } from 'react';
import { showdownEquity } from '../bots/showdownEquity';
import { contenderSeats } from '../components/table/runout';
import { createRng } from '../engine/rng';
import type { HandState } from '../engine/types';

/** Monte Carlo runs per update. Enough for a steady bar, quick enough to run between reveals. */
export const EQUITY_ITERATIONS = 400;

/**
 * Chance to win for each all-in contender, given the board revealed so far. Returns null when there
 * is no showdown to measure. Recalculates whenever the hand or the visible board changes.
 */
export function useLiveEquity(hand: HandState | null, visible: number): Map<number, number> | null {
  const [result, setResult] = useState<Map<number, number> | null>(null);

  useEffect(() => {
    const contenders = contenderSeats(hand);
    if (!hand || contenders.length === 0) {
      setResult(null);
      return;
    }
    let cancelled = false;
    // Deferred so the table paints first. The Monte Carlo run is the slow part.
    const timer = setTimeout(() => {
      const board = hand.board.slice(0, visible);
      const hands = contenders.map((s) => hand.seats[s]?.hole ?? []);
      const shares = showdownEquity(
        hands,
        board,
        EQUITY_ITERATIONS,
        createRng(`${hand.seed}:${String(visible)}`),
      );
      if (!cancelled) {
        setResult(new Map(contenders.map((seat, i) => [seat, shares[i] ?? 0])));
      }
    }, 0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [hand, visible]);

  return result;
}
