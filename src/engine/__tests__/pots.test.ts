import { describe, expect, it } from 'vitest';
import { parseCard } from '../cards';
import { evaluateHand } from '../evaluator';
import { awardPots, buildPots } from '../pots';

const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);

describe('buildPots', () => {
  it('builds a main pot and side pots for three all-ins with uneven stacks', () => {
    // A all-in for 100, B for 300, C and D call 500. Every seat is still live.
    const pots = buildPots([
      { seat: 0, total: 100, folded: false },
      { seat: 1, total: 300, folded: false },
      { seat: 2, total: 500, folded: false },
      { seat: 3, total: 500, folded: false },
    ]);
    expect(pots).toEqual([
      { amount: 400, eligible: [0, 1, 2, 3] },
      { amount: 600, eligible: [1, 2, 3] },
      { amount: 400, eligible: [2, 3] },
    ]);
    expect(sum(pots.map((p) => p.amount))).toBe(1400);
  });

  it('handles four all-ins at four different levels', () => {
    const pots = buildPots([
      { seat: 0, total: 50, folded: false },
      { seat: 1, total: 120, folded: false },
      { seat: 2, total: 240, folded: false },
      { seat: 3, total: 400, folded: false },
    ]);
    expect(pots).toEqual([
      { amount: 200, eligible: [0, 1, 2, 3] },
      { amount: 210, eligible: [1, 2, 3] },
      { amount: 240, eligible: [2, 3] },
      { amount: 160, eligible: [3] },
    ]);
    expect(sum(pots.map((p) => p.amount))).toBe(810);
  });

  it('keeps a folded seat chips in the pot but never makes it eligible', () => {
    const pots = buildPots([
      { seat: 0, total: 50, folded: true },
      { seat: 1, total: 100, folded: false },
      { seat: 2, total: 100, folded: false },
    ]);
    expect(pots).toEqual([{ amount: 250, eligible: [1, 2] }]);
  });

  it('returns an uncalled excess as a pot with a single eligible seat', () => {
    const pots = buildPots([
      { seat: 0, total: 1000, folded: false },
      { seat: 1, total: 0, folded: true },
    ]);
    expect(pots).toEqual([{ amount: 1000, eligible: [0] }]);
  });

  it('merges adjacent pots that have the same eligible seats', () => {
    // Seat 0 folded at 10. The 10-level and 20-level pots both go to seats 1 and 2, so they merge.
    const pots = buildPots([
      { seat: 0, total: 10, folded: true },
      { seat: 1, total: 20, folded: false },
      { seat: 2, total: 20, folded: false },
    ]);
    expect(pots).toEqual([{ amount: 50, eligible: [1, 2] }]);
  });
});

describe('awardPots', () => {
  const winner = (cards: string[]) => evaluateHand(cards.map(parseCard));

  it('gives each pot to the best eligible hand only', () => {
    // Seat 0 has the best hand but is only eligible for the main pot.
    const pots = [
      { amount: 400, eligible: [0, 1, 2] },
      { amount: 600, eligible: [1, 2] },
    ];
    const scores = new Map([
      [0, winner(['As', 'Ad', 'Ah', 'Ac', 'Kd'])], // quads
      [1, winner(['Ks', 'Kd', 'Qh', '2c', '3d'])], // pair of Kings
      [2, winner(['Qs', 'Qd', 'Qh', '2s', '9c'])], // trips
    ]);
    const awards = awardPots(pots, scores, 0, 3);
    const perSeat = (seat: number) =>
      awards.filter((a) => a.seat === seat).reduce((s, a) => s + a.amount, 0);
    expect(perSeat(0)).toBe(400);
    expect(perSeat(1)).toBe(0);
    expect(perSeat(2)).toBe(600);
  });

  it('splits a pot evenly between tied winners', () => {
    const board = ['As', 'Ks', 'Qs', 'Js', 'Ts'];
    const scores = new Map([
      [1, winner(['2c', '3d', ...board])],
      [2, winner(['4h', '5c', ...board])],
    ]);
    const awards = awardPots([{ amount: 200, eligible: [1, 2] }], scores, 0, 3);
    expect(awards.map((a) => a.amount)).toEqual([100, 100]);
  });

  it('gives the odd chip to the first winner left of the button', () => {
    const board = ['As', 'Ks', 'Qs', 'Js', 'Ts'];
    const scores = new Map([
      [1, winner(['2c', '3d', ...board])],
      [2, winner(['4h', '5c', ...board])],
    ]);
    // Button on seat 0. Seat 1 is the first seat left of the button.
    const awards = awardPots([{ amount: 101, eligible: [1, 2] }], scores, 0, 3);
    expect(awards).toEqual([
      { seat: 1, amount: 51, potIndex: 0, reason: 'pot' },
      { seat: 2, amount: 50, potIndex: 0, reason: 'pot' },
    ]);
  });

  it('gives the odd chip to the winner nearest the button, even when the button wraps', () => {
    const board = ['As', 'Ks', 'Qs', 'Js', 'Ts'];
    const scores = new Map([
      [0, winner(['2c', '3d', ...board])],
      [2, winner(['4h', '5c', ...board])],
    ]);
    // Button on seat 1. Clockwise from the button comes seat 2, then seat 0.
    const awards = awardPots([{ amount: 101, eligible: [0, 2] }], scores, 1, 3);
    expect(awards.find((a) => a.seat === 2)?.amount).toBe(51);
    expect(awards.find((a) => a.seat === 0)?.amount).toBe(50);
  });

  it('returns a single-eligible pot to that seat as uncalled', () => {
    const scores = new Map([[0, winner(['2c', '3d', 'Ah', 'Kc', '9s', '5h', '7c'])]]);
    const awards = awardPots([{ amount: 500, eligible: [0] }], scores, 0, 2);
    expect(awards).toEqual([{ seat: 0, amount: 500, potIndex: 0, reason: 'uncalled' }]);
  });
});
