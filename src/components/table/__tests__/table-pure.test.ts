import { describe, expect, it } from 'vitest';
import { parseCard } from '../../../engine/cards';
import { createGame, gameReducer } from '../../../engine/reducer';
import type { HandState } from '../../../engine/types';
import { chipFlights, type FlightGeometry } from '../flights';
import { showdownMarks } from '../highlight';
import { contenderSeats, nextVisible } from '../runout';

const geo: FlightGeometry = {
  seatPoint: (seat) => ({ left: seat * 10, top: 0 }),
  betPoint: (seat) => ({ left: seat * 10, top: 20 }),
  potPoint: { left: 50, top: 50 },
};

function handFrom(seed: string, stacks: number[] = [1000, 1000, 1000]): HandState {
  const start = createGame(
    stacks.map((stack, i) => ({ id: `p${String(i)}`, name: `P${String(i)}`, stack })),
    { small: 5, big: 10 },
    0,
  );
  const dealt = gameReducer(start, { type: 'START_HAND', seed });
  if (!dealt.hand) throw new Error('no hand');
  return dealt.hand;
}

describe('nextVisible', () => {
  it('steps one card at a time toward the target', () => {
    expect(nextVisible(0, 3)).toBe(1);
    expect(nextVisible(2, 3)).toBe(3);
    expect(nextVisible(3, 3)).toBe(3);
  });

  it('drops straight to the target when the board is cleared', () => {
    expect(nextVisible(5, 0)).toBe(0);
  });
});

describe('contenderSeats', () => {
  it('lists all-in live seats only when there are at least two', () => {
    const hand = handFrom('contend');
    const oneAllIn = {
      ...hand,
      seats: hand.seats.map((s, i) => ({ ...s, allIn: i === 0, inHand: true, folded: false })),
    };
    expect(contenderSeats(oneAllIn)).toEqual([]);
    const twoAllIn = {
      ...hand,
      seats: hand.seats.map((s, i) => ({ ...s, allIn: i < 2, inHand: true, folded: false })),
    };
    expect(contenderSeats(twoAllIn)).toEqual([0, 1]);
  });
});

describe('showdownMarks', () => {
  it('marks nothing when there was no showdown', () => {
    const hand = handFrom('no-show');
    expect(showdownMarks(hand).seats.size).toBe(0);
  });

  it('marks shown hole cards as best or dim from the evaluator output', () => {
    const hand = handFrom('marks');
    const shown: HandState = {
      ...hand,
      status: 'complete',
      board: cards(['2c', '7d', '9h', 'Js', 'Kc']),
      seats: hand.seats.map((s, i) => (i === 0 ? { ...s, hole: cards(['Ad', 'Ac']) } : s)),
      events: [
        {
          kind: 'showdown',
          seat: 0,
          cards: cards(['Ad', 'Ac']),
          label: 'Pair',
          category: 1,
          best: cards(['Ad', 'Ac', 'Kc', '9h', '7d']),
        },
        { kind: 'award', seat: 0, amount: 30, potIndex: 0, reason: 'pot' },
      ],
    };
    const marks = showdownMarks(shown);
    expect(marks.seats.get(0)).toEqual(['best', 'best']);
    expect(marks.board).toEqual(['dim', 'best', 'best', 'dim', 'best']);
  });
});

function cards(list: string[]) {
  return list.map(parseCard);
}

describe('chipFlights', () => {
  it('slides a new bet from the seat to its bet spot', () => {
    const before = handFrom('flight-bet');
    const after = {
      ...before,
      seats: before.seats.map((s, i) => (i === 1 ? { ...s, streetBet: s.streetBet + 40 } : s)),
    };
    const flights = chipFlights(before, after, [], geo);
    expect(flights).toHaveLength(1);
    expect(flights[0]).toMatchObject({ amount: 40, from: geo.seatPoint(1), to: geo.betPoint(1) });
  });

  it('sweeps the street bets into the pot when the street ends', () => {
    const before = handFrom('flight-sweep');
    const withBet = {
      ...before,
      seats: before.seats.map((s, i) => (i === 2 ? { ...s, streetBet: 10 } : s)),
    };
    const after = {
      ...withBet,
      street: 'flop' as const,
      seats: withBet.seats.map((s) => ({ ...s, streetBet: 0 })),
    };
    const flights = chipFlights(withBet, after, [], geo);
    expect(flights.some((f) => f.amount === 10 && f.to.left === 50 && f.from.left === 20)).toBe(
      true,
    );
  });

  it('flies an award from the pot to the winner, after the sweep', () => {
    const before = handFrom('flight-award');
    const done = { ...before, status: 'complete' as const };
    const fresh = [
      { kind: 'award' as const, seat: 1, amount: 60, potIndex: 0, reason: 'pot' as const },
    ];
    const flights = chipFlights(before, done, fresh, geo);
    const award = flights.find((f) => f.amount === 60);
    expect(award?.from).toEqual(geo.potPoint);
    expect(award?.to).toEqual(geo.seatPoint(1));
    expect(award?.delay).toBeGreaterThan(0);
  });
});
