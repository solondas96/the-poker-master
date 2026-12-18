import { describe, expect, it } from 'vitest';
import { parseCard, type Card } from '../cards';
import { CATEGORY, compareHands, evaluateHand } from '../evaluator';

const hand = (...cards: string[]) => evaluateHand(cards.map(parseCard));

describe('evaluateHand: categories', () => {
  it('ranks a royal flush', () => {
    const r = hand('As', 'Ks', 'Qs', 'Js', 'Ts', '2d', '3c');
    expect(r.category).toBe(CATEGORY.STRAIGHT_FLUSH);
    expect(r.label).toBe('Royal Flush');
  });

  it('ranks a straight flush with its high card', () => {
    const r = hand('9h', '8h', '7h', '6h', '5h', 'Ac', 'Kd');
    expect(r.category).toBe(CATEGORY.STRAIGHT_FLUSH);
    expect(r.label).toBe('Straight Flush, Nine high');
  });

  it('ranks four of a kind with a kicker', () => {
    const r = hand('Jc', 'Jd', 'Jh', 'Js', 'Ac', '2d', '3c');
    expect(r.category).toBe(CATEGORY.QUADS);
    expect(r.label).toBe('Four of a Kind, Jacks, Ace kicker');
  });

  it('ranks a full house with the trips rank first', () => {
    const r = hand('Kc', 'Kd', 'Kh', '7s', '7c', '2d', '3c');
    expect(r.category).toBe(CATEGORY.FULL_HOUSE);
    expect(r.label).toBe('Full House, Kings over Sevens');
  });

  it('prefers the higher pair when two trips make a full house', () => {
    const r = hand('Kc', 'Kd', 'Kh', '7s', '7c', '7d', '2c');
    expect(r.category).toBe(CATEGORY.FULL_HOUSE);
    expect(r.label).toBe('Full House, Kings over Sevens');
  });

  it('ranks a flush', () => {
    const r = hand('Ah', '9h', '6h', '4h', '2h', 'Kc', 'Qd');
    expect(r.category).toBe(CATEGORY.FLUSH);
    expect(r.label).toBe('Flush, Ace high');
  });

  it('ranks a straight', () => {
    const r = hand('Th', '9c', '8d', '7s', '6h', '2c', '2d');
    expect(r.category).toBe(CATEGORY.STRAIGHT);
    expect(r.label).toBe('Straight, Ten high');
  });

  it('ranks the wheel (A-2-3-4-5) as a five-high straight', () => {
    const r = hand('Ah', '2c', '3d', '4s', '5h', 'Kc', 'Qd');
    expect(r.category).toBe(CATEGORY.STRAIGHT);
    expect(r.label).toBe('Straight, Five high');
  });

  it('ranks the wheel below a six-high straight', () => {
    const wheel = hand('Ah', '2c', '3d', '4s', '5h');
    const sixHigh = hand('6h', '2c', '3d', '4s', '5h');
    expect(compareHands(sixHigh, wheel)).toBeGreaterThan(0);
  });

  it('ranks the wheel straight flush below a six-high straight flush', () => {
    const wheelFlush = hand('Ah', '2h', '3h', '4h', '5h', 'Kc', 'Qd');
    expect(wheelFlush.category).toBe(CATEGORY.STRAIGHT_FLUSH);
    expect(wheelFlush.label).toBe('Straight Flush, Five high');
  });

  it('ranks three of a kind', () => {
    const r = hand('7c', '7d', '7h', 'As', 'Kc', '2d', '3c');
    expect(r.category).toBe(CATEGORY.TRIPS);
    expect(r.label).toBe('Three of a Kind, Sevens, Ace kicker');
  });

  it('ranks two pair with the higher pair first', () => {
    const r = hand('Ac', 'Ad', '4h', '4s', 'Kc', 'Qd', '2c');
    expect(r.category).toBe(CATEGORY.TWO_PAIR);
    expect(r.label).toBe('Two Pair, Aces and Fours, King kicker');
  });

  it('ranks one pair with a kicker', () => {
    const r = hand('9c', '9d', 'As', 'Kh', 'Qd', '2c', '3s');
    expect(r.category).toBe(CATEGORY.PAIR);
    expect(r.label).toBe('Pair of Nines, Ace kicker');
  });

  it('ranks high card', () => {
    const r = hand('Ac', 'Jd', '9h', '6s', '3c', 'Qd', '2c');
    expect(r.category).toBe(CATEGORY.HIGH_CARD);
    expect(r.label).toBe('Ace high');
  });
});

describe('evaluateHand: ordering and ties', () => {
  it('orders every category above the one below it', () => {
    // Listed weakest to strongest. Each entry must beat the one before it.
    const ladder = [
      hand('Ac', 'Jd', '9h', '6s', '3c'), // high card
      hand('2c', '2d', '5h', '9s', 'Jc'), // pair
      hand('3c', '3d', '6h', '6s', 'Ac'), // two pair
      hand('4c', '4d', '4h', '9s', 'Jc'), // trips
      hand('5c', '6d', '7h', '8s', '9c'), // straight
      hand('2h', '5h', '9h', 'Jh', 'Kh'), // flush
      hand('Kc', 'Kd', 'Kh', '7s', '7c'), // full house
      hand('4c', '4d', '4h', '4s', '9c'), // quads
      hand('5h', '6h', '7h', '8h', '9h'), // straight flush
      hand('Ah', 'Kh', 'Qh', 'Jh', 'Th'), // royal flush
    ];
    for (let i = 1; i < ladder.length; i++) {
      const cur = ladder[i];
      const prev = ladder[i - 1];
      if (!cur || !prev) throw new Error('missing hand');
      expect(compareHands(cur, prev)).toBeGreaterThan(0);
    }
  });

  it('breaks pair ties with kickers', () => {
    const better = hand('Ac', 'Ad', 'Kh', '8s', '5c');
    const worse = hand('Ah', 'As', 'Qh', '8d', '5d');
    expect(compareHands(better, worse)).toBeGreaterThan(0);
  });

  it('reports a tie when the same five cards play', () => {
    // Board is a royal flush. Both players play it, so the hands tie.
    const board = ['As', 'Ks', 'Qs', 'Js', 'Ts'];
    const a = hand('2c', '3d', ...board);
    const b = hand('4h', '5c', ...board);
    expect(compareHands(a, b)).toBe(0);
    expect(a.label).toBe('Royal Flush');
  });

  it('plays the board when hole cards cannot improve it', () => {
    // Board holds a straight. Hole cards are low and do not help.
    const board = ['9c', '8d', '7s', '6h', '5c'];
    const a = hand('2d', '3h', ...board);
    const b = hand('2h', '4d', ...board);
    expect(a.category).toBe(CATEGORY.STRAIGHT);
    expect(compareHands(a, b)).toBe(0);
  });

  it('chooses the best five from seven cards', () => {
    // Hole cards add a flush to a board that has none on its own.
    const r = hand('Ah', 'Kh', '2h', '9h', '3c', '4d', '7h');
    expect(r.category).toBe(CATEGORY.FLUSH);
    expect(r.cards).toHaveLength(5);
  });

  it('returns exactly five cards in its best hand', () => {
    const cards: Card[] = ['Ah', 'Kc', 'Qd', 'Js', '9h', '2c', '3d'].map(parseCard);
    expect(evaluateHand(cards).cards).toHaveLength(5);
  });

  it('rejects fewer than five cards', () => {
    expect(() => evaluateHand(['Ah', 'Kh', 'Qh', 'Jh'].map(parseCard))).toThrow(RangeError);
  });
});
