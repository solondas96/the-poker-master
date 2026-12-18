import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_CASH, type TableConfig } from '../../modes/config';
import { HERO_SEAT, newTable, useGameStore } from '../game';

const sitAndGo = (size: 6 | 9): TableConfig => ({
  mode: 'sitAndGo',
  size,
  buyIn: 1000,
  blinds: { small: 5, big: 10 },
});

describe('table setup', () => {
  beforeEach(() => {
    useGameStore.getState().setupTable(DEFAULT_CASH);
  });

  it('seats the hero plus one bot per other seat, for each table size', () => {
    for (const size of [2, 6, 9] as const) {
      const game = newTable({ ...DEFAULT_CASH, size });
      expect(game.players).toHaveLength(size);
      expect(game.players[HERO_SEAT]?.name).toBe('You');
    }
  });

  it('gives each bot a context, and the hero none', () => {
    useGameStore.getState().setupTable({ ...DEFAULT_CASH, size: 9 });
    const contexts = useGameStore.getState().botContexts;
    expect(Object.keys(contexts)).toHaveLength(8);
    expect(contexts[HERO_SEAT]).toBeUndefined();
  });

  it('starts a Sit & Go with the fixed starting stack and 5/10 blinds', () => {
    useGameStore.getState().setupTable(sitAndGo(6));
    const { game } = useGameStore.getState();
    expect(game.players.every((p) => p.stack === 1000)).toBe(true);
    expect(game.blinds).toEqual({ small: 5, big: 10 });
  });

  it('does not start a Sit & Go hand after the hero is out and the match is over', () => {
    useGameStore.getState().setupTable(sitAndGo(6));
    useGameStore.setState((s) => ({
      match: { ...s.match, over: true, place: 6 },
    }));
    useGameStore.getState().startHand();
    expect(useGameStore.getState().game.hand).toBeNull();
  });

  it('restocks busted bots at the start of a cash hand, but not the hero', () => {
    useGameStore.getState().setupTable({ ...DEFAULT_CASH, size: 6 });
    useGameStore.setState((s) => ({
      game: {
        ...s.game,
        players: s.game.players.map((p) => ({ ...p, stack: 0 })),
      },
    }));
    useGameStore.getState().startHand();
    const { players } = useGameStore.getState().game;
    expect(players[HERO_SEAT]?.stack).toBe(0);
    expect(players.slice(1).every((p) => p.stack > 0)).toBe(true);
  });
});
