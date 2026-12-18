import type { GameState } from './types';

export interface LegalActions {
  /** Chips needed to call, capped by the player's stack. */
  readonly callAmount: number;
  readonly toCall: number;
  readonly canCheck: boolean;
  readonly canCall: boolean;
  /** Opening a bet is allowed only when nobody has bet this street. */
  readonly canBet: boolean;
  /** Raising needs an open action and a bet already in front. */
  readonly canRaise: boolean;
  readonly canAllIn: boolean;
  /** Smallest legal total for a bet or raise. An all-in may go below it. */
  readonly minTo: number;
  /** The player's whole stack, expressed as a street total. */
  readonly maxTo: number;
}

/** Seats still contesting the pot (in the hand and not folded). */
export function liveSeats(state: GameState): number[] {
  const hand = state.hand;
  if (!hand) return [];
  return hand.seats.flatMap((s, i) => (s.inHand && !s.folded ? [i] : []));
}

/** Seats that can still take a decision: live and not all-in. */
export function actionableCount(state: GameState): number {
  const hand = state.hand;
  if (!hand) return 0;
  return hand.seats.filter((s) => s.inHand && !s.folded && !s.allIn).length;
}

/**
 * True when seat i must still act before the street can close.
 *
 * A seat owes a decision if it is facing a bet it has not matched. It also owes one if its
 * action is open and there is someone else left to bet against.
 */
export function needsAction(state: GameState, i: number): boolean {
  const hand = state.hand;
  const seat = hand?.seats[i];
  if (!hand || !seat) return false;
  if (!seat.inHand || seat.folded || seat.allIn) return false;
  if (seat.streetBet < hand.currentBet) return true;
  return seat.actionOpen && actionableCount(state) >= 2;
}

/** The first seat after `from`, going clockwise, that needs to act. Null if none does. */
export function nextToAct(state: GameState, from: number): number | null {
  const n = state.players.length;
  for (let k = 1; k <= n; k++) {
    const i = (from + k) % n;
    if (needsAction(state, i)) return i;
  }
  return null;
}

/** What the seat may legally do right now. Null if it is not that seat's turn. */
export function legalActions(state: GameState, seat: number): LegalActions | null {
  const hand = state.hand;
  const player = state.players[seat];
  const s = hand?.seats[seat];
  if (!hand || !player || !s) return null;
  if (hand.status !== 'betting' || hand.toAct !== seat) return null;

  const toCall = Math.max(0, hand.currentBet - s.streetBet);
  return {
    callAmount: Math.min(toCall, player.stack),
    toCall,
    canCheck: toCall === 0,
    canCall: toCall > 0 && player.stack > 0,
    canBet: hand.currentBet === 0 && player.stack > 0,
    canRaise: hand.currentBet > 0 && s.actionOpen && player.stack > toCall,
    canAllIn: player.stack > 0,
    minTo: hand.currentBet + hand.lastRaiseSize,
    maxTo: s.streetBet + player.stack,
  };
}
