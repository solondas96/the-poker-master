import { create } from 'zustand';
import { BOT_ROSTER, PERSONALITIES } from '../bots/personalities';
import type { BotDecisionContext } from '../bots/decide';
import { legalActions } from '../engine/betting';
import { createSecureSeed } from '../engine/rng';
import { createGame, gameReducer } from '../engine/reducer';
import type { Action, Blinds, GameAction, GameState, HandEvent, Player } from '../engine/types';
import { describeEvents, speakerOf, type SpeakerOf } from './announce';
import { freshEventsOf } from './batch';
import { SNG_START_BLINDS, sngBlindsAt } from '../modes/blinds';
import { DEFAULT_CASH, type TableConfig } from '../modes/config';
import { advanceMatch, freshMatch, type MatchState } from '../modes/match';

export const HERO_SEAT = 0;
export const STARTING_STACK = 1000;
export const BLINDS: Blinds = { small: 5, big: 10 };
/** How long the hero has to act before the timer chooses for them. */
export const HERO_TIME_MS = 20_000;

/** Pre-action choices. Each one applies at most once, on the hero's next turn. */
export type PreAction = 'checkFold' | 'callAny' | 'check';

/** Bot seats for a table of the given size. Seat 0 is the hero; bots take seats 1 onward in roster order. */
export function botContextsFor(size: number): Record<number, BotDecisionContext> {
  return Object.fromEntries(
    BOT_ROSTER.slice(0, size - 1).map((b, i) => [
      i + 1,
      { personality: PERSONALITIES[b.personality], difficulty: b.difficulty },
    ]),
  );
}

export function newTable(config: TableConfig = DEFAULT_CASH): GameState {
  const players: Player[] = [
    { id: 'hero', name: 'You', stack: config.buyIn },
    ...BOT_ROSTER.slice(0, config.size - 1).map((b) => ({
      id: b.name,
      name: b.name,
      stack: config.buyIn,
    })),
  ];
  const blinds = config.mode === 'sitAndGo' ? SNG_START_BLINDS : config.blinds;
  return createGame(players, blinds, 0);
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
  /** The table being played. Set by setupTable. */
  config: TableConfig;
  botContexts: Record<number, BotDecisionContext>;
  /** Sit & Go progress. Unused in cash games. */
  match: MatchState;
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
  setupTable: (config: TableConfig) => void;
  dispatch: (action: GameAction) => GameState;
  heroAct: (action: Action) => boolean;
  heroTimeout: () => void;
  setPreAction: (p: PreAction | null) => void;
  /** Deals the next hand. Pass a seed to deal a known hand, as the tutorial does. */
  startHand: (seed?: string) => void;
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

/** Cash-game bots that have run out of chips sit back down with a fresh buy-in. The hero rebuys by choice. */
function restockBots(game: GameState, buyIn: number): GameState {
  if (!game.players.some((p, i) => i !== HERO_SEAT && p.stack === 0)) return game;
  return {
    ...game,
    players: game.players.map((p, i) =>
      i !== HERO_SEAT && p.stack === 0 ? { ...p, stack: buyIn } : p,
    ),
  };
}

export const useGameStore = create<GameStore>()((set, get) => ({
  game: newTable(),
  config: DEFAULT_CASH,
  botContexts: botContextsFor(DEFAULT_CASH.size),
  match: freshMatch(0),
  preAction: null,
  heroDeadline: null,
  log: [],
  batch: { id: 0, events: [] },

  setupTable: (config) => {
    set({
      config,
      game: newTable(config),
      botContexts: botContextsFor(config.size),
      match: freshMatch(Date.now()),
      preAction: null,
      heroDeadline: null,
      log: [],
      batch: { id: 0, events: [] },
    });
  },

  dispatch: (action) => {
    const prev = get().game;
    const next = gameReducer(prev, action);
    if (next === prev) return prev;

    const speaker: SpeakerOf = speakerOf(next.players, HERO_SEAT);
    const freshEvents = freshEventsOf(prev, next);
    const lines = describeEvents(freshEvents, speaker);
    const deadline = nextDeadline(prev, next, get().heroDeadline);

    const handJustEnded = next.hand?.status === 'complete' && prev.hand?.status !== 'complete';
    const { config, match } = get();
    const nextMatch =
      handJustEnded && config.mode === 'sitAndGo' ? advanceMatch(match, next, HERO_SEAT) : match;

    set((s) => ({
      game: next,
      match: nextMatch,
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

  startHand: (seed) => {
    const { game, config, match } = get();
    if (match.over || game.hand?.status === 'betting') return;

    const prepared =
      config.mode === 'sitAndGo'
        ? { ...game, blinds: sngBlindsAt(Date.now() - match.startedAt) }
        : restockBots(game, config.buyIn);
    if (seatedPlayers(prepared) < 2) return;
    set({ game: prepared });
    get().dispatch({ type: 'START_HAND', seed: seed ?? createSecureSeed() });
  },

  rebuy: () => {
    const { game, config } = get();
    if (config.mode !== 'cash' || game.hand?.status === 'betting') return;
    const hero = game.players[HERO_SEAT];
    if (!hero || hero.stack > 0) return;
    const players = game.players.map((p, i) =>
      i === HERO_SEAT ? { ...p, stack: config.buyIn } : p,
    );
    set({ game: { ...game, players } });
  },
}));
