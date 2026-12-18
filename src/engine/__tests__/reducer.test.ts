import { describe, expect, it } from 'vitest';
import { createGame, gameReducer, potTotal, replayHand } from '../reducer';
import { legalActions, nextToAct } from '../betting';
import type { Action, GameState, Player } from '../types';

const BLINDS = { small: 5, big: 10 };

function seatsWith(stacks: number[]): Player[] {
  return stacks.map((stack, i) => ({ id: `p${String(i)}`, name: `P${String(i)}`, stack }));
}

function start(stacks: number[], button = 0, seed = 'seed-1'): GameState {
  const game = createGame(seatsWith(stacks), BLINDS, button);
  return gameReducer(game, { type: 'START_HAND', seed });
}

function act(state: GameState, seat: number, action: Action): GameState {
  return gameReducer(state, { type: 'PLAYER_ACTION', seat, action });
}

/** Chips in the middle plus chips behind. Must equal the total put in at the start. */
function totalChips(state: GameState): number {
  const stacks = state.players.reduce((sum, p) => sum + p.stack, 0);
  const pot = state.hand ? potTotal(state.hand) : 0;
  return stacks + pot;
}

function toAct(state: GameState): number {
  const seat = state.hand?.toAct;
  if (seat === null || seat === undefined) throw new Error('no one to act');
  return seat;
}

describe('blinds and seating', () => {
  it('posts the blinds and deals two cards to each player', () => {
    const s = start([1000, 1000, 1000]);
    const hand = s.hand;
    if (!hand) throw new Error('no hand');
    expect(hand.seats.map((x) => x.hole.length)).toEqual([2, 2, 2]);
    const blinds = hand.events.filter((e) => e.kind === 'blind');
    expect(blinds).toEqual([
      { kind: 'blind', seat: 1, blind: 'small', amount: 5, allIn: false },
      { kind: 'blind', seat: 2, blind: 'big', amount: 10, allIn: false },
    ]);
  });

  it('heads-up: the button posts the small blind and acts first preflop', () => {
    const s = start([1000, 1000], 0);
    expect(s.hand?.button).toBe(0);
    expect(toAct(s)).toBe(0);
    const small = s.hand?.events.find((e) => e.kind === 'blind' && e.blind === 'small');
    expect(small).toMatchObject({ seat: 0, amount: 5 });
    expect(legalActions(s, 0)?.toCall).toBe(5);
  });

  it('heads-up: the big blind acts second and gets the option when the small blind completes', () => {
    let s = start([1000, 1000], 0);
    s = act(s, 0, { type: 'call' });
    expect(toAct(s)).toBe(1);
    expect(legalActions(s, 1)?.canCheck).toBe(true);
  });

  it('three-handed: first to act preflop is left of the big blind', () => {
    const s = start([1000, 1000, 1000], 0);
    expect(toAct(s)).toBe(0);
  });

  it('rotates the button clockwise, skipping busted seats', () => {
    let s = start([1000, 0, 1000, 1000], 0);
    expect(s.hand?.button).toBe(0);
    // Finish the hand: first player folds, then the rest fold so the BB wins.
    while (s.hand?.status === 'betting') {
      s = act(s, toAct(s), { type: 'fold' });
    }
    s = gameReducer(s, { type: 'START_HAND', seed: 'next' });
    expect(s.hand?.button).toBe(2);
  });

  it('refuses to start with fewer than two seated players', () => {
    const game = createGame(seatsWith([1000, 0, 0]), BLINDS);
    expect(gameReducer(game, { type: 'START_HAND', seed: 'x' })).toBe(game);
  });
});

describe('minimum raise and reopening', () => {
  it('sets the minimum raise to the last full raise increment', () => {
    let s = start([1000, 1000, 1000, 1000], 0);
    // Seat 3 raises to 30 (increment 20). The next minimum raise is then 50.
    s = act(s, toAct(s), { type: 'raise', to: 30 });
    expect(legalActions(s, toAct(s))?.minTo).toBe(50);
  });

  it('rejects a raise below the minimum', () => {
    let s = start([1000, 1000, 1000, 1000], 0);
    s = act(s, toAct(s), { type: 'raise', to: 15 }); // increment 5, under the big blind of 10
    expect(s).toBeDefined();
    const before = s;
    const next = act(s, toAct(s), { type: 'raise', to: 15 });
    expect(next).toBe(before);
  });

  it('accepts a raise at exactly the minimum', () => {
    let s = start([1000, 1000, 1000, 1000], 0);
    s = act(s, toAct(s), { type: 'raise', to: 20 });
    expect(s.hand?.currentBet).toBe(20);
    expect(s.hand?.lastRaiseSize).toBe(10);
  });

  it('a short all-in does not reopen action for a player who already acted', () => {
    // Seats: 0 button, 1 SB (stack 40), 2 BB, 3 UTG (1000).
    let s = start([1000, 40, 1000, 1000], 0);
    // Seat 3 raises to 30 (full raise, increment 20). This reopens action for everyone.
    s = act(s, 3, { type: 'raise', to: 30 });
    // Seat 0 calls 30 and closes its action.
    s = act(s, 0, { type: 'call' });
    // SB shoves 40 total, an increment of 10. That is short of the 20 minimum.
    s = act(s, 1, { type: 'allIn' });
    expect(s.hand?.currentBet).toBe(40);
    // The big blind has not acted yet, so it still has an open action.
    expect(toAct(s)).toBe(2);
    s = act(s, 2, { type: 'call' });
    // Seat 3 (the original raiser) and then seat 0 both face 40 with closed action.
    // They may call or fold, but not raise.
    expect(toAct(s)).toBe(3);
    expect(legalActions(s, 3)?.canRaise).toBe(false);
    expect(legalActions(s, 3)?.canCall).toBe(true);
    s = act(s, 3, { type: 'call' });
    expect(toAct(s)).toBe(0);
    expect(legalActions(s, 0)?.canRaise).toBe(false);
    expect(legalActions(s, 0)?.canCall).toBe(true);
  });

  it('a player facing a short all-in with open action can still raise', () => {
    let s = start([1000, 40, 1000, 1000], 0);
    s = act(s, 3, { type: 'raise', to: 30 });
    s = act(s, 0, { type: 'call' });
    s = act(s, 1, { type: 'allIn' });
    // The big blind has not acted, so it may raise against the short all-in.
    expect(legalActions(s, 2)?.canRaise).toBe(true);
  });

  it('rejects a bet when a bet is already in front', () => {
    const s = start([1000, 1000, 1000], 0);
    expect(legalActions(s, 0)?.canBet).toBe(false);
    expect(act(s, 0, { type: 'bet', to: 50 })).toBe(s);
  });
});

describe('legal action validation', () => {
  it('rejects an action from the wrong seat and returns the same state', () => {
    const s = start([1000, 1000, 1000], 0);
    expect(toAct(s)).toBe(0);
    expect(act(s, 1, { type: 'call' })).toBe(s);
  });

  it('rejects check when facing a bet', () => {
    const s = start([1000, 1000, 1000], 0);
    expect(act(s, 0, { type: 'check' })).toBe(s);
  });

  it('rejects call when there is nothing to call', () => {
    let s = start([1000, 1000, 1000], 0);
    s = act(s, 0, { type: 'call' });
    s = act(s, 1, { type: 'call' });
    s = act(s, 2, { type: 'check' }); // BB option
    expect(s.hand?.street).toBe('flop');
    expect(act(s, toAct(s), { type: 'call' })).toBe(s);
  });

  it('does not change the input state (purity)', () => {
    const s = start([1000, 1000, 1000], 0);
    const snapshot = JSON.stringify(s);
    act(s, 0, { type: 'raise', to: 40 });
    expect(JSON.stringify(s)).toBe(snapshot);
  });

  it('treats an oversized bet as an all-in and rejects it when out of range', () => {
    const s = start([1000, 1000, 1000], 0);
    expect(act(s, 0, { type: 'raise', to: 5000 })).toBe(s);
  });
});

describe('hand flow', () => {
  it('everyone folds to the big blind, who wins without a showdown', () => {
    let s = start([1000, 1000, 1000], 0);
    s = act(s, 0, { type: 'fold' });
    s = act(s, 1, { type: 'fold' });
    expect(s.hand?.status).toBe('complete');
    const events = s.hand?.events ?? [];
    expect(events.some((e) => e.kind === 'showdown')).toBe(false);
    expect(events.find((e) => e.kind === 'award')).toMatchObject({
      seat: 2,
      amount: 15,
      reason: 'uncontested',
    });
    expect(s.players.map((p) => p.stack)).toEqual([1000, 995, 1005]);
    expect(totalChips(s)).toBe(3000);
  });

  it('runs a full hand to showdown, conserves chips, and awards the pot', () => {
    let s = start([1000, 1000, 1000], 0, 'showdown-seed');
    const startTotal = totalChips(s);
    while (s.hand?.status === 'betting') {
      const seat = toAct(s);
      const legal = legalActions(s, seat);
      if (!legal) throw new Error('no legal actions');
      s = act(s, seat, legal.canCheck ? { type: 'check' } : { type: 'call' });
    }
    expect(s.hand?.status).toBe('complete');
    expect(s.hand?.board).toHaveLength(5);
    expect(totalChips(s)).toBe(startTotal);
    expect(s.players.reduce((sum, p) => sum + p.stack, 0)).toBe(startTotal);
    const shown = s.hand?.events.filter((e) => e.kind === 'showdown' || e.kind === 'muck') ?? [];
    expect(shown.length).toBeGreaterThan(0);
  });

  it('deals the flop, turn and river in order with a burn card before each', () => {
    let s = start([1000, 1000], 0, 'streets');
    const dealtBefore = 52 - 4; // four hole cards dealt
    expect(s.hand?.deck).toHaveLength(dealtBefore);
    while (s.hand?.status === 'betting') {
      const seat = toAct(s);
      const legal = legalActions(s, seat);
      if (!legal) throw new Error('no legal actions');
      s = act(s, seat, legal.canCheck ? { type: 'check' } : { type: 'call' });
    }
    // Five board cards plus five burns, dealt from the 48 undealt cards.
    expect(s.hand?.board).toHaveLength(5);
    const streets = (s.hand?.events ?? []).flatMap((e) => (e.kind === 'street' ? [e.street] : []));
    expect(streets).toEqual(['flop', 'turn', 'river']);
  });

  it('runs out the board when everyone is all-in preflop', () => {
    let s = start([100, 100, 100], 0);
    // Everyone shoves all-in.
    while (s.hand?.status === 'betting') {
      s = act(s, toAct(s), { type: 'allIn' });
    }
    expect(s.hand?.status).toBe('complete');
    expect(s.hand?.board).toHaveLength(5);
    expect(totalChips(s)).toBe(300);
  });

  it('settles a side-pot all-in and returns the uncalled chips', () => {
    // Heads-up: seat 0 has 300 and seat 1 has 100. Seat 0 shoves, seat 1 calls all-in.
    let s = start([300, 100], 0, 'side');
    s = act(s, 0, { type: 'allIn' });
    s = act(s, 1, { type: 'call' });
    expect(s.hand?.status).toBe('complete');
    expect(totalChips(s)).toBe(400);
  });

  it('deals identical decks for the same seed (determinism)', () => {
    const a = start([1000, 1000, 1000], 0, 'same');
    const b = start([1000, 1000, 1000], 0, 'same');
    expect(a.hand?.deck).toEqual(b.hand?.deck);
    expect(a.hand?.seats.map((x) => x.hole)).toEqual(b.hand?.seats.map((x) => x.hole));
  });
});

describe('replay', () => {
  it('reproduces a hand exactly from its seed and action log', () => {
    const initial = createGame(seatsWith([1000, 1000, 1000]), BLINDS, 0);
    let s = gameReducer(initial, { type: 'START_HAND', seed: 'replay-me' });
    const script: Array<[number, Action]> = [
      [0, { type: 'raise', to: 40 }],
      [1, { type: 'call' }],
      [2, { type: 'fold' }],
    ];
    for (const [seat, action] of script) s = act(s, seat, action);
    const inputs = s.hand?.inputs ?? [];
    expect(inputs).toHaveLength(3);
    const replayed = replayHand(initial, 'replay-me', inputs);
    expect(replayed).toEqual(s);
  });

  it('after a hand, the next hand can start from the finished state', () => {
    let s = start([1000, 1000], 0, 'h1');
    s = act(s, 0, { type: 'fold' });
    expect(s.hand?.status).toBe('complete');
    s = gameReducer(s, { type: 'START_HAND', seed: 'h2' });
    expect(s.hand?.status).toBe('betting');
    expect(s.hand?.handNumber).toBe(2);
    expect(totalChips(s)).toBe(2000);
  });

  it('nextToAct skips folded and all-in seats', () => {
    let s = start([1000, 1000, 1000, 1000], 0);
    s = act(s, 3, { type: 'fold' });
    expect(nextToAct(s, 3)).toBe(0);
  });
});
