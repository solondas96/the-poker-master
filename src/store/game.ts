import { create } from 'zustand';
import { BOT_ROSTER, PERSONALITIES } from '../bots/personalities';
import type { BotDecisionContext } from '../bots/decide';
import { legalActions } from '../engine/betting';
import { createSecureSeed } from '../engine/rng';
import { createGame, gameReducer } from '../engine/reducer';
import type { Action, GameAction, GameState, Player } from '../engine/types';
import { describeEvents, speakerOf, type SpeakerOf } from './announce';
import { freshEventsOf } from './batch';
import type { HandEvent } from '../engine/types';

export const HERO_SEAT = 0;
export const STARTING_STACK = 1000;
export const BLINDS = { small: 5, big: 10 } as const;
/** How long the hero has to act before the timer chooses for them. */
export const HERO_TIME_MS = 20_000;

/** Pre-action choices. Each one applies at most once, on the hero's next turn. */
export type PreAction = 'checkFold' | 'callAny' | 'check';

/** Seat 0 is the hero. Seats 1 to 5 are the bots from the roster, in order. */
export const BOT_CONTEXTS: Record<number, BotDecisionContext> = Object.fromEntries(
  BOT_ROSTER.slice(0, 5).map((b, i) => [
    i + 1,
    { personality: PERSONALITIES[b.personality], difficulty: b.difficulty },
  ]),
);

export function newTable(): GameState {
  const players: Player[] = [
    { id: 'hero', name: 'You', stack: STARTING_STACK },
    ...BOT_ROSTER.slice(0, 5).map((b) => ({ id: b.name, name: b.name, stack: STARTING_STACK })),
  ];
  return createGame(players, BLINDS, 0);
}

/** Identifies one decision point. It changes after every action and every new hand. */
export function turnKeyOf(game: GameState): string {
  const hand = game.hand;
  return hand ? `${String(hand.handNumber)}:${String(hand.inputs.length)}` : 'none';
}

export function heroToAct(game: GameState): boolean {
  const hand = game.hand;
  return hand !== null && hand.status === 'betting' && hand.toAct === HERO_SEAT;
}

export interface GameStore {
  game: GameState;
  preAction: PreAction | null;
  /** Time at which the hero's turn expires. Null when it is not the hero's turn. */
  heroDeadline: number | null;
  /** Plain-English log of recent events. Newest last. */
  log: string[];
  /**
   * The events from the most recent state change. The id changes on every change, so effects
   * can react to a batch even when it has the same events as an earlier one.
   */
  batch: { id: number; events: readonly HandEvent[] };
  dispatch: (action: GameAction) => GameState;
  heroAct: (action: Action) => boolean;
  heroTimeout: () => void;
  setPreAction: (p: PreAction | null) => void;
  startHand: () => void;
  rebuy: () => void;
}

const LOG_LIMIT = 60;

function nextDeadline(prev: GameState, next: GameState, current: number | null): number | null {
  if (!heroToAct(next)) return null;
  if (current === null || turnKeyOf(prev) !== turnKeyOf(next)) return Date.now() + HERO_TIME_MS;
  return current;
}

/** Seats still in the game, used to decide whether another hand can start. */
export function seatedPlayers(game: GameState): number {
  return game.players.filter((p) => p.stack > 0).length;
}

export const useGameStore = create<GameStore>()((set, get) => ({
  game: newTable(),
  preAction: null,
  heroDeadline: null,
  log: [],
  batch: { id: 0, events: [] },

  dispatch: (action) => {
    const prev = get().game;
    const next = gameReducer(prev, action);
    if (next === prev) return prev;

    const speaker: SpeakerOf = speakerOf(next.players, HERO_SEAT);
    const freshEvents = freshEventsOf(prev, next);
    const lines = describeEvents(freshEvents, speaker);
    const deadline = nextDeadline(prev, next, get().heroDeadline);

    set((s) => ({
      game: next,
      heroDeadline: deadline,
      log: [...s.log, ...lines].slice(-LOG_LIMIT),
      batch: { id: s.batch.id + 1, events: freshEvents },
    }));
    return next;
  },

  heroAct: (action) => {
    const before = get().game;
    const after = get().dispatch({ type: 'PLAYER_ACTION', seat: HERO_SEAT, action });
    return after !== before;
  },

  heroTimeout: () => {
    const legal = legalActions(get().game, HERO_SEAT);
    if (!legal) return;
    get().heroAct(legal.canCheck ? { type: 'check' } : { type: 'fold' });
  },

  setPreAction: (p) => {
    set({ preAction: p });
  },

  startHand: () => {
    const game = get().game;
    if (game.hand?.status === 'betting' || seatedPlayers(game) < 2) return;
    get().dispatch({ type: 'START_HAND', seed: createSecureSeed() });
  },

  rebuy: () => {
    const game = get().game;
    if (game.hand?.status === 'betting') return;
    const hero = game.players[HERO_SEAT];
    if (!hero || hero.stack > 0) return;
    const players = game.players.map((p, i) =>
      i === HERO_SEAT ? { ...p, stack: STARTING_STACK } : p,
    );
    set({ game: { ...game, players } });
  },
}));
