import { legalActions, liveSeats } from '../engine/betting';
import { createRng } from '../engine/rng';
import { potTotal } from '../engine/reducer';
import type { GameState } from '../engine/types';
import {
  decide,
  type BotDecisionContext,
  type Decision,
  type DecisionInput,
  type OpponentProfile,
} from './decide';
import { positionOf } from './position';

export * from './personalities';
export * from './preflop';
export * from './position';
export * from './equity';
export { decide, boardWetness } from './decide';
export type { Decision, DecisionInput, OpponentProfile, BotDecisionContext } from './decide';

/**
 * Builds the decision input for a seat from the live game state. Returns null when the seat
 * cannot act right now.
 */
export function buildDecisionInput(
  state: GameState,
  seat: number,
  equity: number | null,
  human: OpponentProfile | null,
): DecisionInput | null {
  const hand = state.hand;
  const legal = legalActions(state, seat);
  const s = hand?.seats[seat];
  if (!hand || !legal || !s) return null;
  return {
    hole: s.hole,
    board: hand.board,
    street: hand.street,
    position: positionOf(state, seat),
    potSize: potTotal(hand),
    legal,
    currentBet: hand.currentBet,
    bigBlind: state.blinds.big,
    opponents: liveSeats(state).filter((i) => i !== seat).length,
    equity,
    human,
  };
}

/** Whether a seat needs an equity estimate before it can decide. Easy bots and preflop don't. */
export function needsEquity(state: GameState, seat: number, ctx: BotDecisionContext): boolean {
  if (ctx.difficulty === 'easy') return false;
  const hand = state.hand;
  return hand !== null && hand.street !== 'preflop' && hand.seats[seat] !== undefined;
}

/**
 * Makes a bot decision. Randomness is derived from the hand seed and the number of actions
 * so far, so a replayed hand makes the same bot decisions.
 */
export function botDecision(
  state: GameState,
  seat: number,
  ctx: BotDecisionContext,
  equity: number | null,
  human: OpponentProfile | null = null,
): Decision | null {
  const hand = state.hand;
  const input = buildDecisionInput(state, seat, equity, human);
  if (!hand || !input) return null;
  const rand = createRng(`${hand.seed}:${String(hand.inputs.length)}:${String(seat)}`);
  return decide(input, ctx, rand);
}
