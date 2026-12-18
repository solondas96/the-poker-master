import type { Card } from '../engine/cards';
import type { HandState } from '../engine/types';

export const HERO = 0;

/** What one hand meant for the hero, worked out from the finished hand. */
export interface HandSummary {
  /** Chips gained or lost, from the stack before the hand to the stack after. */
  readonly net: number;
  /** Voluntarily put money in preflop: called, bet or raised. */
  readonly vpip: boolean;
  /** Raised or bet preflop. */
  readonly pfr: boolean;
  readonly sawFlop: boolean;
  readonly wentToShowdown: boolean;
  /** Won chips in this hand. */
  readonly won: boolean;
  readonly wonAtShowdown: boolean;
  readonly allIn: boolean;
  /** Chips the hero won from pots in this hand. */
  readonly potWon: number;
  /** Total of all pots paid out in this hand. */
  readonly potSize: number;
  /** Evaluator category of the hero's showdown hand, if one was shown. */
  readonly category: number | null;
  readonly label: string | null;
  readonly hole: readonly Card[];
  readonly board: readonly Card[];
}

export function summarizeHand(hand: HandState, startStack: number, endStack: number): HandSummary {
  let street: 'preflop' | 'flop' | 'turn' | 'river' = 'preflop';
  let vpip = false;
  let pfr = false;
  let heroFolded = false;
  let sawFlop = false;
  let allIn = false;
  let potWon = 0;
  let potSize = 0;
  let category: number | null = null;
  let label: string | null = null;
  let wentToShowdown = false;

  for (const e of hand.events) {
    switch (e.kind) {
      case 'street':
        street = e.street;
        if (e.street === 'flop' && !heroFolded) sawFlop = true;
        break;
      case 'action':
        if (e.seat !== HERO) break;
        if (e.allIn) allIn = true;
        if (e.verb === 'fold') heroFolded = true;
        if (street === 'preflop') {
          if (e.verb === 'call' || e.verb === 'bet' || e.verb === 'raise') vpip = true;
          if (e.verb === 'bet' || e.verb === 'raise') pfr = true;
        }
        break;
      case 'blind':
        if (e.seat === HERO && e.allIn) allIn = true;
        break;
      case 'showdown':
        if (e.seat === HERO) {
          wentToShowdown = true;
          category = e.category;
          label = e.label;
        }
        break;
      case 'award':
        potSize += e.amount;
        if (e.seat === HERO) potWon += e.amount;
        break;
      default:
        break;
    }
  }

  const hero = hand.seats[HERO];
  return {
    net: endStack - startStack,
    vpip,
    pfr,
    sawFlop,
    wentToShowdown,
    won: potWon > 0,
    wonAtShowdown: wentToShowdown && potWon > 0,
    allIn,
    potWon,
    potSize,
    category,
    label,
    hole: hero ? [...hero.hole] : [],
    board: [...hand.board],
  };
}
