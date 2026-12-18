import { CATEGORY } from '../engine/evaluator';
import type { HandSummary } from './hand';

/** Running totals for the stats dashboard. Only ever added to; never recomputed from history. */
export interface Stats {
  hands: number;
  handsWon: number;
  net: number;
  vpipHands: number;
  pfrHands: number;
  sawFlopHands: number;
  showdowns: number;
  showdownsWon: number;
  allInHands: number;
  allInWins: number;
  /** Largest pot the hero won in one hand. */
  biggestWin: number;
  /** Best showdown category seen, and its label. */
  bestCategory: number | null;
  bestLabel: string | null;
  straightOrBetter: number;
  sngPlayed: number;
  sngFirst: number;
  sngTopThree: number;
  sngPrize: number;
}

export const EMPTY_STATS: Stats = {
  hands: 0,
  handsWon: 0,
  net: 0,
  vpipHands: 0,
  pfrHands: 0,
  sawFlopHands: 0,
  showdowns: 0,
  showdownsWon: 0,
  allInHands: 0,
  allInWins: 0,
  biggestWin: 0,
  bestCategory: null,
  bestLabel: null,
  straightOrBetter: 0,
  sngPlayed: 0,
  sngFirst: 0,
  sngTopThree: 0,
  sngPrize: 0,
};

export function addHand(s: Stats, h: HandSummary): Stats {
  const bestBeaten =
    h.category !== null && (s.bestCategory === null || h.category > s.bestCategory);
  return {
    ...s,
    hands: s.hands + 1,
    handsWon: s.handsWon + (h.won ? 1 : 0),
    net: s.net + h.net,
    vpipHands: s.vpipHands + (h.vpip ? 1 : 0),
    pfrHands: s.pfrHands + (h.pfr ? 1 : 0),
    sawFlopHands: s.sawFlopHands + (h.sawFlop ? 1 : 0),
    showdowns: s.showdowns + (h.wentToShowdown ? 1 : 0),
    showdownsWon: s.showdownsWon + (h.wonAtShowdown ? 1 : 0),
    allInHands: s.allInHands + (h.allIn ? 1 : 0),
    allInWins: s.allInWins + (h.allIn && h.won ? 1 : 0),
    biggestWin: Math.max(s.biggestWin, h.potWon),
    bestCategory: bestBeaten ? h.category : s.bestCategory,
    bestLabel: bestBeaten ? h.label : s.bestLabel,
    straightOrBetter:
      s.straightOrBetter + (h.category !== null && h.category >= CATEGORY.STRAIGHT ? 1 : 0),
  };
}

/** Adds a finished Sit & Go. Place is 1 for a win; prize is what the place paid. */
export function addSng(s: Stats, place: number, prize: number): Stats {
  return {
    ...s,
    sngPlayed: s.sngPlayed + 1,
    sngFirst: s.sngFirst + (place === 1 ? 1 : 0),
    sngTopThree: s.sngTopThree + (place <= 3 ? 1 : 0),
    sngPrize: s.sngPrize + prize,
  };
}

/** A percentage of hands, or null when there are no hands to measure. */
export function percent(part: number, whole: number): number | null {
  return whole === 0 ? null : Math.round((part / whole) * 1000) / 10;
}
