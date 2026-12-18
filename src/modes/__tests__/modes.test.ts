import { describe, expect, it } from 'vitest';
import { createGame } from '../../engine/reducer';
import type { GameState } from '../../engine/types';
import { payoutFor, prizePool, sngBlindsAt, SNG_LEVEL_MS } from '../blinds';
import { buyInOptions, describeTable, DEFAULT_CASH } from '../config';
import { advanceMatch, freshMatch, ordinal, placeOf } from '../match';

function table(stacks: number[]): GameState {
  const players = stacks.map((stack, i) => ({ id: `p${String(i)}`, name: `P${String(i)}`, stack }));
  return createGame(players, { small: 5, big: 10 }, 0);
}

describe('blind schedule', () => {
  it('starts at 5/10 and rises each level', () => {
    expect(sngBlindsAt(0)).toEqual({ small: 5, big: 10 });
    expect(sngBlindsAt(SNG_LEVEL_MS)).toEqual({ small: 10, big: 20 });
    expect(sngBlindsAt(SNG_LEVEL_MS * 2 - 1)).toEqual({ small: 10, big: 20 });
  });

  it('holds the last level once reached, and ignores negative time', () => {
    expect(sngBlindsAt(SNG_LEVEL_MS * 100)).toEqual({ small: 300, big: 600 });
    expect(sngBlindsAt(-500)).toEqual({ small: 5, big: 10 });
  });
});

describe('payouts', () => {
  it('splits the prize pool 50/30/20 for the top three', () => {
    expect(prizePool(6)).toBe(600);
    expect(payoutFor(1, 6)).toBe(300);
    expect(payoutFor(2, 6)).toBe(180);
    expect(payoutFor(3, 6)).toBe(120);
    expect(payoutFor(4, 6)).toBe(0);
  });
});

describe('lobby options', () => {
  it('only offers buy-ins covering 20 big blinds', () => {
    expect(buyInOptions({ small: 5, big: 10 })).toEqual([500, 1000, 2000]);
    expect(buyInOptions({ small: 25, big: 50 })).toEqual([1000, 2000]);
  });

  it('describes cash and Sit & Go tables', () => {
    expect(describeTable(DEFAULT_CASH)).toBe('Cash · 5/10 · 6-max');
    expect(describeTable({ ...DEFAULT_CASH, mode: 'sitAndGo', size: 9 })).toBe('Sit & Go · 9-max');
  });

  it('writes ordinals correctly, including 11th to 13th', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22].map(ordinal)).toEqual([
      '1st',
      '2nd',
      '3rd',
      '4th',
      '11th',
      '12th',
      '13th',
      '21st',
      '22nd',
    ]);
  });
});

describe('match progress', () => {
  it('gives the hero 6th when they go out first in a 6-max', () => {
    const game = table([0, 500, 500, 500, 500, 500]);
    const m = advanceMatch(freshMatch(0), game, 0);
    expect(m.eliminated).toEqual([0]);
    expect(m.over).toBe(true);
    expect(m.place).toBe(6);
  });

  it('keeps the match going while several players have chips', () => {
    const m = advanceMatch(freshMatch(0), table([800, 0, 700, 500]), 0);
    expect(m.eliminated).toEqual([1]);
    expect(m.over).toBe(false);
    expect(m.place).toBeNull();
  });

  it('ends with the hero as winner when everyone else is out', () => {
    const m = advanceMatch(freshMatch(0), table([2000, 0, 0]), 0);
    expect(m.over).toBe(true);
    expect(m.place).toBe(1);
  });

  it('gives the hero 2nd when a bot wins after the hero went out last', () => {
    const before = advanceMatch(freshMatch(0), table([800, 0, 700]), 0);
    const after = advanceMatch(before, table([0, 0, 1500]), 0);
    expect(after.eliminated).toEqual([1, 0]);
    expect(after.place).toBe(2);
  });

  it('does not record a seat twice', () => {
    const first = advanceMatch(freshMatch(0), table([800, 0, 700]), 0);
    const again = advanceMatch(first, table([800, 0, 700]), 0);
    expect(again.eliminated).toEqual([1]);
  });

  it('ranks seats by elimination order', () => {
    expect(placeOf(2, 3, [1, 2])).toBe(2);
  });
});
