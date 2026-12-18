import type { Card } from '../engine/cards';
import { evaluateHand, CATEGORY } from '../engine/evaluator';
import type { LegalActions } from '../engine/betting';
import type { Action, Street } from '../engine/types';
import { inPosition, type Position } from './position';
import { canonicalKey, chenScore, inOpenChart, OPEN_THRESHOLD, PREMIUM_KEYS } from './preflop';
import { looseShift, type Difficulty, type Personality } from './personalities';

/**
 * Bot decision engine. Pure: the caller supplies randomness, so the same inputs always
 * produce the same decision. The table is the only thing that consumes the output.
 */

/** What a bot knows about the player it is facing. Used by Hard bots to adapt. */
export interface OpponentProfile {
  /** Fraction of hands the opponent voluntarily plays, 0..1. */
  readonly vpip: number;
  /** Aggression 0..1: how often they bet or raise relative to calling. */
  readonly aggression: number;
}

export interface DecisionInput {
  readonly hole: readonly Card[];
  readonly board: readonly Card[];
  readonly street: Street;
  readonly position: Position;
  /** Total chips in the middle, including bets already placed this street. */
  readonly potSize: number;
  readonly legal: LegalActions;
  /** Highest total committed this street. */
  readonly currentBet: number;
  readonly bigBlind: number;
  /** Number of opponents still in the hand. */
  readonly opponents: number;
  /** Monte Carlo equity, or null if it has not been computed. */
  readonly equity: number | null;
  readonly human: OpponentProfile | null;
}

export interface Decision {
  readonly action: Action;
  /** How long to pause before acting, so bots feel human. */
  readonly delayMs: number;
  /** Short plain-language reason, used for the "What would a pro do?" hint and the log. */
  readonly reason: string;
}

export interface BotDecisionContext {
  readonly personality: Personality;
  readonly difficulty: Difficulty;
}

/** Internal intent before it is mapped onto a legal action. */
type Intent =
  | { readonly kind: 'fold' }
  | { readonly kind: 'check' }
  | { readonly kind: 'call' }
  | { readonly kind: 'bet'; readonly to: number }
  | { readonly kind: 'raise'; readonly to: number };

interface Judged {
  readonly intent: Intent;
  readonly reason: string;
  /** How close the decision was, 0..1. Close decisions take longer to act on. */
  readonly closeness: number;
}

/** Made-hand strength on the flop, turn or river. Used when no equity estimate is available. */
function madeHandStrength(hole: readonly Card[], board: readonly Card[]): number {
  if (board.length < 3) return 0;
  const rank = evaluateHand([...hole, ...board]);
  switch (rank.category) {
    case CATEGORY.HIGH_CARD:
      return 0.15;
    case CATEGORY.PAIR:
      return 0.4;
    case CATEGORY.TWO_PAIR:
      return 0.6;
    case CATEGORY.TRIPS:
      return 0.7;
    case CATEGORY.STRAIGHT:
      return 0.8;
    case CATEGORY.FLUSH:
      return 0.85;
    case CATEGORY.FULL_HOUSE:
      return 0.92;
    case CATEGORY.QUADS:
    case CATEGORY.STRAIGHT_FLUSH:
      return 0.98;
  }
}

/** How much the board invites big hands to develop, 0..1: flush and straight draws. */
export function boardWetness(board: readonly Card[]): number {
  if (board.length === 0) return 0;
  const suitCounts = new Map<string, number>();
  for (const c of board) suitCounts.set(c.suit, (suitCounts.get(c.suit) ?? 0) + 1);
  const maxSuit = Math.max(...suitCounts.values());
  const flushPart = maxSuit >= 3 ? 0.5 : maxSuit === 2 ? 0.2 : 0;

  const ranks = [...new Set(board.map((c) => c.rank))].sort((a, b) => a - b);
  let connected = 0;
  for (let i = 1; i < ranks.length; i++) {
    const cur = ranks[i];
    const prev = ranks[i - 1];
    if (cur !== undefined && prev !== undefined && cur - prev <= 2) connected++;
  }
  const straightPart = Math.min(0.5, connected * 0.2);
  const paired = ranks.length < board.length;
  return Math.min(1, flushPart + straightPart) * (paired ? 0.5 : 1);
}

function judgePreflop(input: DecisionInput, ctx: BotDecisionContext, rand: () => number): Judged {
  const { legal, position, hole, currentBet, bigBlind } = input;
  const key = canonicalKey(hole);
  const score = chenScore(hole);
  const facingRaise = legal.toCall > bigBlind;

  if (ctx.difficulty === 'easy') {
    // Easy bots play from charts. Premium hands are the only thing they re-raise.
    const open = inOpenChart(position, hole);
    if (!facingRaise) {
      return open
        ? judged({ kind: 'raise', to: 3 * bigBlind }, 'Opening from the chart.', 0.2)
        : judged({ kind: 'check' }, 'Outside the opening chart.', 0.2);
    }
    if (PREMIUM_KEYS.has(key)) {
      return judged({ kind: 'raise', to: 3 * currentBet }, 'Premium hand, raising.', 0.3);
    }
    return open
      ? judged({ kind: 'call' }, 'In the chart, calling.', 0.3)
      : judged({ kind: 'fold' }, 'Out of range, folding.', 0.2);
  }

  const threshold = OPEN_THRESHOLD[position] - looseShift(ctx.personality, 4);
  const hard = ctx.difficulty === 'hard';

  if (!facingRaise) {
    // Hard bots open-raise a little wider from late position and steal sometimes.
    const stealBonus = hard && inPosition(position) && rand() < 0.1 ? 1 : 0;
    if (score >= threshold - stealBonus) {
      return judged(
        { kind: 'raise', to: 3 * bigBlind },
        `Chen ${String(score)}, opening.`,
        Math.abs(score - threshold) < 1 ? 0.6 : 0.1,
      );
    }
    return judged({ kind: 'check' }, `Chen ${String(score)}, too weak to open.`, 0.1);
  }

  // Facing a raise. Three-bet premium hands, call with decent hands, fold the rest.
  const threeBetScore = hard ? 11 : 12;
  if (score >= threeBetScore && rand() < ctx.personality.aggression) {
    return judged({ kind: 'raise', to: 3 * currentBet }, 'Strong enough to three-bet.', 0.5);
  }
  if (score >= threshold + 2) {
    return judged({ kind: 'call' }, `Chen ${String(score)}, calling the raise.`, 0.4);
  }
  return judged({ kind: 'fold' }, `Chen ${String(score)}, folding to the raise.`, 0.1);
}

function judgeMedium(input: DecisionInput, ctx: BotDecisionContext, rand: () => number): Judged {
  if (input.street === 'preflop') return judgePreflop(input, ctx, rand);
  return judgePostflopEquity(input, ctx, rand, false);
}

function judgeHard(input: DecisionInput, ctx: BotDecisionContext, rand: () => number): Judged {
  if (input.street === 'preflop') return judgePreflop(input, ctx, rand);
  return judgePostflopEquity(input, ctx, rand, true);
}

/**
 * Postflop, equity-based play: compare equity with pot odds. Hard bots also add position,
 * board-aware sizing, balanced bluffs and adjustments for the opponent's profile.
 */
function judgePostflopEquity(
  input: DecisionInput,
  ctx: BotDecisionContext,
  rand: () => number,
  hard: boolean,
): Judged {
  const { legal, potSize, board, position, opponents, human } = input;
  const equity = input.equity ?? madeHandStrength(input.hole, board);
  const toCall = legal.toCall;
  const pot = potSize;
  const potOdds = toCall > 0 ? toCall / (pot + toCall) : 0;
  const aggr = ctx.personality.aggression;
  const wet = hard ? boardWetness(board) : 0;

  // Hard bots adapt: they value bet more against loose calling stations and tighten up against
  // aggressive players.
  const vsLoose = human !== null && human.vpip > 0.45;
  const vsAggro = human !== null && human.aggression > 0.55;
  const valueBar = hard ? 0.6 - (vsLoose ? 0.04 : 0) + (vsAggro ? 0.03 : 0) : 0.62;
  const positionAdj = hard ? (inPosition(position) ? -0.02 : 0.02) : 0;

  if (toCall === 0) {
    if (equity >= valueBar) {
      const frac = hard ? 0.33 + 0.4 * wet : 0.6;
      return judged(
        { kind: 'bet', to: Math.round(pot * frac) },
        `Equity ${pct(equity)}, betting for value.`,
        Math.abs(equity - valueBar),
      );
    }
    // Balanced bluffing: a fraction of weak hands bet, scaled by aggression and opponent count.
    if (hard && equity < 0.3) {
      const bluffFreq =
        ((ctx.personality.bluffRate + 0.1 * aggr) / (opponents >= 2 ? 2 : 1)) * (vsLoose ? 0.5 : 1);
      if (rand() < bluffFreq) {
        return judged({ kind: 'bet', to: Math.round(pot * 0.5) }, 'Balanced bluff.', 0.6);
      }
    }
    return judged({ kind: 'check' }, `Equity ${pct(equity)}, checking.`, 0.2);
  }

  const needed = potOdds + positionAdj;
  if (equity >= 0.75 && rand() < aggr * (hard ? 0.7 : 1)) {
    const raiseTo = legal.toCall + pot;
    return judged(
      {
        kind: 'raise',
        to: Math.round(input.currentBet + raiseTo * (hard ? 0.5 + 0.5 * wet : 0.75)),
      },
      `Equity ${pct(equity)}, raising.`,
      0.5,
    );
  }
  if (equity >= needed) {
    return judged(
      { kind: 'call' },
      `Equity ${pct(equity)} beats pot odds ${pct(potOdds)}, calling.`,
      Math.abs(equity - needed) < 0.05 ? 0.9 : 0.3,
    );
  }
  // A loose, passive player sometimes calls anyway.
  if (rand() < ctx.personality.looseness * 0.25) {
    return judged({ kind: 'call' }, 'Calling with a loose hand.', 0.7);
  }
  return judged(
    { kind: 'fold' },
    `Equity ${pct(equity)} below pot odds ${pct(potOdds)}, folding.`,
    0.4,
  );
}

/** Easy postflop: made-hand logic, with frequent mistakes. */
function judgeEasy(input: DecisionInput, ctx: BotDecisionContext, rand: () => number): Judged {
  if (input.street === 'preflop') return judgePreflop(input, ctx, rand);
  const strength = madeHandStrength(input.hole, input.board);
  if (input.legal.toCall === 0) {
    return strength >= 0.7 && rand() < 0.5
      ? judged({ kind: 'bet', to: Math.round(input.potSize * 0.5) }, 'Made a strong hand.', 0.5)
      : judged({ kind: 'check' }, 'Checking.', 0.2);
  }
  if (strength >= 0.45 || rand() < 0.2) {
    return judged({ kind: 'call' }, 'Calling.', 0.4);
  }
  return judged({ kind: 'fold' }, 'Folding.', 0.3);
}

function judged(intent: Intent, reason: string, closeness: number): Judged {
  return { intent, reason, closeness: Math.min(1, Math.max(0, closeness)) };
}

function pct(x: number): string {
  return `${String(Math.round(x * 100))}%`;
}

/**
 * Maps an intent onto a legal action. Never returns an illegal action:
 * an unavailable bet or raise falls back to call or check.
 */
function toLegalAction(intent: Intent, legal: LegalActions): Action {
  const passive = (): Action => {
    if (legal.canCheck) return { type: 'check' };
    if (legal.canCall) return { type: 'call' };
    return { type: 'fold' };
  };

  switch (intent.kind) {
    case 'fold':
      // Folding when a check is free is never correct.
      return legal.canCheck ? { type: 'check' } : { type: 'fold' };
    case 'check':
    case 'call':
      return intent.kind === 'call' && legal.canCall ? { type: 'call' } : passive();
    case 'bet':
    case 'raise': {
      const allowed = intent.kind === 'bet' ? legal.canBet : legal.canRaise;
      if (!allowed) return passive();
      const to = Math.min(legal.maxTo, Math.max(legal.minTo, Math.round(intent.to)));
      if (to >= legal.maxTo) return { type: 'allIn' };
      return { type: intent.kind, to };
    }
  }
}

/** Thinking time: longer for bets, raises and close decisions. */
function thinkingDelay(judged: Judged, rand: () => number): number {
  const base = 600 + rand() * 400;
  const weight = judged.intent.kind === 'raise' || judged.intent.kind === 'bet' ? 350 : 0;
  return Math.round(Math.min(2000, base + weight + judged.closeness * 700));
}

/**
 * Decides one action for a bot. `rand` supplies all randomness, so the same inputs and seed
 * give the same result.
 */
export function decide(
  input: DecisionInput,
  ctx: BotDecisionContext,
  rand: () => number,
): Decision {
  // Easy bots make a random legal mistake now and then.
  if (ctx.difficulty === 'easy' && rand() < 0.12) {
    // A mistake is a plausible wrong choice: a free check becomes a call, never a fold.
    const options: Action[] = [];
    if (input.legal.canCheck) options.push({ type: 'check' });
    else {
      if (input.legal.canCall) options.push({ type: 'call' });
      options.push({ type: 'fold' });
    }
    const pick = options[Math.floor(rand() * options.length)] ?? { type: 'fold' };
    return {
      action: pick,
      delayMs: 700 + Math.round(rand() * 500),
      reason: 'A questionable call.',
    };
  }

  const judgedDecision =
    ctx.difficulty === 'easy'
      ? judgeEasy(input, ctx, rand)
      : ctx.difficulty === 'medium'
        ? judgeMedium(input, ctx, rand)
        : judgeHard(input, ctx, rand);

  return {
    action: toLegalAction(judgedDecision.intent, input.legal),
    delayMs: thinkingDelay(judgedDecision, rand),
    reason: judgedDecision.reason,
  };
}
