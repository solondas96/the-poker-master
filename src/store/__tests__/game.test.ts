import { beforeEach, describe, expect, it } from 'vitest';
import { renderHook } from '@testing-library/react';
import { createGame, gameReducer } from '../../engine/reducer';
import type { GameState } from '../../engine/types';
import { useHeroTurn } from '../../hooks/useHeroTurn';
import { HERO_SEAT, heroToAct, STARTING_STACK, useGameStore } from '../game';

/** A heads-up hand where the hero is the button, posts the small blind and acts first. */
function headsUp(heroStack = STARTING_STACK, seed = 'store-test'): GameState {
  const players = [
    { id: 'hero', name: 'You', stack: heroStack },
    { id: 'ruth', name: 'Ruth', stack: STARTING_STACK },
  ];
  const game = createGame(players, { small: 5, big: 10 }, 0);
  return gameReducer(game, { type: 'START_HAND', seed });
}

function reset(game: GameState) {
  useGameStore.setState({ game, preAction: null, heroDeadline: null, log: [] });
}

/** Starts a fresh hand through the store, so the hero clock is set the same way the app sets it. */
function startFresh(seed = 'store-test') {
  const players = [
    { id: 'hero', name: 'You', stack: STARTING_STACK },
    { id: 'ruth', name: 'Ruth', stack: STARTING_STACK },
  ];
  useGameStore.setState({
    game: createGame(players, { small: 5, big: 10 }, 0),
    preAction: null,
    heroDeadline: null,
    log: [],
  });
  useGameStore.getState().dispatch({ type: 'START_HAND', seed });
}

describe('game store', () => {
  beforeEach(() => {
    startFresh();
  });

  it('starts the hero clock on the hero turn', () => {
    expect(heroToAct(useGameStore.getState().game)).toBe(true);
    expect(useGameStore.getState().heroDeadline).not.toBeNull();
  });

  it('applies a legal hero action and logs it in plain English', () => {
    const ok = useGameStore.getState().heroAct({ type: 'call' });
    expect(ok).toBe(true);
    expect(useGameStore.getState().log.at(-1)).toBe('You call 5');
  });

  it('rejects a hero action when it is not the hero turn, leaving state unchanged', () => {
    useGameStore.getState().heroAct({ type: 'call' });
    const before = useGameStore.getState().game;
    const ok = useGameStore.getState().heroAct({ type: 'check' });
    expect(ok).toBe(false);
    expect(useGameStore.getState().game).toBe(before);
  });

  it('rejects an illegal action on the hero turn', () => {
    const before = useGameStore.getState().game;
    expect(useGameStore.getState().heroAct({ type: 'check' })).toBe(false);
    expect(useGameStore.getState().game).toBe(before);
  });

  it('the timeout folds when a check is not free', () => {
    useGameStore.getState().heroTimeout();
    expect(useGameStore.getState().game.hand?.status).toBe('complete');
  });

  it('the timeout checks when the check is free', () => {
    const store = useGameStore.getState();
    store.heroAct({ type: 'call' });
    // Ruth (the big blind) checks its option. Postflop Ruth acts first, then the hero.
    store.dispatch({ type: 'PLAYER_ACTION', seat: 1, action: { type: 'check' } });
    expect(useGameStore.getState().game.hand?.street).toBe('flop');
    useGameStore.getState().dispatch({ type: 'PLAYER_ACTION', seat: 1, action: { type: 'check' } });
    expect(heroToAct(useGameStore.getState().game)).toBe(true);
    useGameStore.getState().heroTimeout();
    expect(useGameStore.getState().game.hand?.inputs.at(-1)).toEqual({
      seat: 0,
      action: { type: 'check' },
    });
  });

  it('rebuys the hero to the starting stack only once the hero is out', () => {
    reset({
      ...headsUp(),
      players: headsUp().players.map((p, i) => (i === HERO_SEAT ? { ...p, stack: 0 } : p)),
    });
    useGameStore.getState().rebuy();
    expect(useGameStore.getState().game.players[HERO_SEAT]?.stack).toBe(0);

    // Out of chips and the hand is over: the rebuy goes through.
    const finished = useGameStore.getState().game;
    reset({
      ...finished,
      hand: finished.hand && { ...finished.hand, status: 'complete', toAct: null },
    });
    useGameStore.getState().rebuy();
    expect(useGameStore.getState().game.players[HERO_SEAT]?.stack).toBe(STARTING_STACK);
  });
});

describe('useHeroTurn pre-actions', () => {
  beforeEach(() => {
    startFresh();
  });

  it('"Check/Fold" folds when facing a bet, and clears itself', () => {
    useGameStore.getState().setPreAction('checkFold');
    renderHook(() => {
      useHeroTurn();
    });
    expect(useGameStore.getState().game.hand?.status).toBe('complete');
    expect(useGameStore.getState().preAction).toBeNull();
  });

  it('"Check" waits when a check is not free', () => {
    useGameStore.getState().setPreAction('check');
    renderHook(() => {
      useHeroTurn();
    });
    expect(useGameStore.getState().game.hand?.status).toBe('betting');
    expect(useGameStore.getState().preAction).toBe('check');
  });

  it('"Call Any" calls what is owed', () => {
    useGameStore.getState().setPreAction('callAny');
    renderHook(() => {
      useHeroTurn();
    });
    expect(useGameStore.getState().log.at(-1)).toBe('You call 5');
  });
});
