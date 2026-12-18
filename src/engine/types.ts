import type { Card, Rank, Suit } from './cards';

export type { Card, Rank, Suit };

export type Street = 'preflop' | 'flop' | 'turn' | 'river';

/** A player's decision. `to` is the total chips the player has committed this street. */
export type Action =
  | { readonly type: 'fold' }
  | { readonly type: 'check' }
  | { readonly type: 'call' }
  | { readonly type: 'bet'; readonly to: number }
  | { readonly type: 'raise'; readonly to: number }
  | { readonly type: 'allIn' };

export interface ActionInput {
  readonly seat: number;
  readonly action: Action;
}

/** A player at the table. Persists across hands. */
export interface Player {
  readonly id: string;
  readonly name: string;
  stack: number;
}

/** Per-hand state for one seat. Parallel to GameState.players by index. */
export interface HandSeat {
  inHand: boolean;
  hole: Card[];
  folded: boolean;
  allIn: boolean;
  /** Chips committed on the current street. */
  streetBet: number;
  /** Chips committed over the whole hand. Drives side pots. */
  totalBet: number;
  /** False once the seat has acted and no later full raise has reopened the action. */
  actionOpen: boolean;
}

export interface Pot {
  amount: number;
  /** Seat indexes that may win this pot. */
  eligible: number[];
}

/** Everything that happened in a hand, in order. Used for the UI, history and replay. */
export type HandEvent =
  | {
      readonly kind: 'blind';
      readonly seat: number;
      readonly blind: 'small' | 'big';
      readonly amount: number;
      readonly allIn: boolean;
    }
  | { readonly kind: 'deal'; readonly seats: readonly number[] }
  | {
      readonly kind: 'action';
      readonly seat: number;
      readonly verb: 'fold' | 'check' | 'call' | 'bet' | 'raise';
      readonly to: number;
      readonly added: number;
      readonly allIn: boolean;
    }
  | { readonly kind: 'street'; readonly street: Street; readonly cards: readonly Card[] }
  | {
      readonly kind: 'showdown';
      readonly seat: number;
      readonly cards: readonly Card[];
      readonly label: string;
      /** Hand category, from the evaluator. Straight and above celebrate. */
      readonly category: number;
      /** The best five cards this seat can make. Used for highlighting. */
      readonly best: readonly Card[];
    }
  | { readonly kind: 'muck'; readonly seat: number }
  | {
      readonly kind: 'award';
      readonly seat: number;
      readonly amount: number;
      readonly potIndex: number;
      readonly reason: 'pot' | 'uncalled' | 'uncontested';
    }
  | { readonly kind: 'handEnd' };

export interface HandState {
  readonly handNumber: number;
  readonly seed: string;
  readonly button: number;
  /** Undealt cards. The top of the deck is index 0. */
  deck: Card[];
  board: Card[];
  street: Street;
  status: 'betting' | 'complete';
  seats: HandSeat[];
  /** Seat whose decision is pending, or null when no decision is pending. */
  toAct: number | null;
  /** Highest total committed this street. */
  currentBet: number;
  /** Size of the last full raise increment. Sets the minimum raise. */
  lastRaiseSize: number;
  lastAggressor: number | null;
  pots: Pot[];
  events: HandEvent[];
  /** Player decisions in order. With the seed, this is enough to replay the hand. */
  inputs: ActionInput[];
}

export interface Blinds {
  readonly small: number;
  readonly big: number;
}

export interface GameState {
  players: Player[];
  button: number;
  blinds: Blinds;
  handsStarted: number;
  hand: HandState | null;
}

export type GameAction =
  | { readonly type: 'START_HAND'; readonly seed: string }
  | { readonly type: 'PLAYER_ACTION'; readonly seat: number; readonly action: Action };
