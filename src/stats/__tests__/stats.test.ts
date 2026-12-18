import { describe, expect, it } from 'vitest';
import { legalActions } from '../../engine/betting';
import { createGame, gameReducer, replayHand } from '../../engine/reducer';
import type { GameState } from '../../engine/types';
import { ACHIEVEMENTS, newlyUnlocked } from '../achievements';
import { addHand, EMPTY_STATS, percent } from '../aggregate';
import { applyHand, applySng, EMPTY_PROFILE, isProfileData } from '../profile';
import { summarizeHand } from '../hand';
import { makeRecord } from '../record';
import { addToHistory, HISTORY_LIMIT, type HandRecord } from '../history';

const BLINDS = { small: 5, big: 10 };

function table(stacks: number[], button = 0): GameState {
  const players = stacks.map((stack, i) => ({ id: `p${String(i)}`, name: `P${String(i)}`, stack }));
  return createGame(players, BLINDS, button);
}

/** Plays a hand where everyone checks when they can and calls otherwise. */
function playCallingStation(start: GameState, seed: string): GameState {
  let g = gameReducer(start, { type: 'START_HAND', seed });
  for (let i = 0; i < 300 && g.hand?.status === 'betting'; i++) {
    const seat = g.hand.toAct;
    if (seat === null) break;
    const legal = legalActions(g, seat);
    if (!legal) break;
    g = gameReducer(g, {
      type: 'PLAYER_ACTION',
      seat,
      action: { type: legal.canCheck ? 'check' : 'call' },
    });
  }
  return g;
}

describe('replay', () => {
  it('re-running a stored hand reproduces its events exactly', () => {
    for (const seed of ['alpha', 'beta', 'gamma']) {
      const start = table([1000, 1000, 1000], 1);
      const done = playCallingStation(start, seed);
      const record = makeRecord(start, done, 'cash', 0, 1);
      expect(record).not.toBeNull();
      if (!record) continue;
      const initial: GameState = {
        players: record.players.map((p) => ({ ...p })),
        button: record.button,
        blinds: record.blinds,
        handsStarted: record.handsStarted,
        hand: null,
      };
      const again = replayHand(initial, record.seed, record.inputs);
      expect(again.hand?.events).toEqual(record.events);
    }
  });
});

describe('hand summary', () => {
  it('keeps chips in play: the hand moves chips between seats without creating any', () => {
    const start = table([1000, 1000, 1000]);
    const done = playCallingStation(start, 'conserve');
    const total = done.players.reduce((sum, p) => sum + p.stack, 0);
    expect(total).toBe(3000);
  });

  it('counts the hero as having put money in when they call preflop', () => {
    const start = table([1000, 1000, 1000], 2);
    const done = playCallingStation(start, 'vpip');
    const summary = summarizeHand(done.hand ?? fail(), 1000, done.players[0]?.stack ?? 0);
    const heroCalled = done.hand?.events.some(
      (e) => e.kind === 'action' && e.seat === 0 && e.verb === 'call',
    );
    expect(summary.vpip).toBe(heroCalled === true);
    expect(summary.net).toBe((done.players[0]?.stack ?? 0) - 1000);
  });
});

function fail(): never {
  throw new Error('expected a hand');
}

describe('aggregates', () => {
  const summary = summarizeHand(
    playCallingStation(table([1000, 1000, 1000]), 'agg').hand ?? fail(),
    1000,
    1000,
  );

  it('adds hands and tracks wins and the biggest pot', () => {
    const s = addHand(EMPTY_STATS, { ...summary, won: true, potWon: 300 });
    expect(s.hands).toBe(1);
    expect(s.handsWon).toBe(1);
    expect(s.biggestWin).toBe(300);
  });

  it('gives no percentage when there is nothing to measure', () => {
    expect(percent(0, 0)).toBeNull();
    expect(percent(1, 4)).toBe(25);
  });

  it('records a straight or better for the straight achievement', () => {
    const s = addHand(EMPTY_STATS, { ...summary, category: 4 });
    expect(s.straightOrBetter).toBe(1);
  });
});

describe('profile', () => {
  const record = (over: Partial<HandRecord['summary']> = {}): HandRecord => {
    const start = table([1000, 1000, 1000]);
    const done = playCallingStation(start, 'profile-record');
    const base = makeRecord(start, done, 'cash', 1000, 1);
    if (!base) throw new Error('no record');
    return { ...base, summary: { ...base.summary, ...over } };
  };

  it('unlocks the first-pot achievement on the first win and keeps it', () => {
    const p = applyHand(EMPTY_PROFILE, record({ won: true, potWon: 40 }));
    expect(p.achievements['first-pot']).toBe(1000);
    const later = applyHand(p, record({ won: false, potWon: 0 }));
    expect(later.achievements['first-pot']).toBe(1000);
  });

  it('unlocks Champion after a Sit & Go win', () => {
    const p = applySng(EMPTY_PROFILE, 1, 300, 5000);
    expect(p.stats.sngFirst).toBe(1);
    expect(p.achievements['sng-win']).toBe(5000);
    expect(p.achievements['sng-money']).toBe(5000);
  });

  it('keeps only the most recent hands in history', () => {
    const one = record();
    const many = Array.from({ length: HISTORY_LIMIT + 5 }, () => one);
    const kept = many.reduce<HandRecord[]>((h, r) => addToHistory(h, r), []);
    expect(kept).toHaveLength(HISTORY_LIMIT);
  });

  it('accepts a well-formed profile and rejects damaged ones', () => {
    expect(isProfileData(EMPTY_PROFILE)).toBe(true);
    expect(isProfileData({ stats: null, history: [], achievements: {} })).toBe(false);
    expect(isProfileData({ stats: { hands: 1 }, history: {}, achievements: {} })).toBe(false);
  });

  it('lists every achievement with a unique id', () => {
    const ids = ACHIEVEMENTS.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(newlyUnlocked(EMPTY_STATS, {})).toEqual([]);
  });
});
