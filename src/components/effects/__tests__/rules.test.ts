import { describe, expect, it } from 'vitest';
import { celebrationsFor, reactionFor } from '../rules';
import type { HandEvent } from '../../../engine/types';
import { parseCard } from '../../../engine/cards';

const showdown = (seat: number, category: number): HandEvent => ({
  kind: 'showdown',
  seat,
  cards: [parseCard('Ah'), parseCard('Kh')],
  label: 'label',
  category,
  best: [],
});
const award = (seat: number, amount: number): HandEvent => ({
  kind: 'award',
  seat,
  amount,
  potIndex: 0,
  reason: 'pot',
});

describe('celebrationsFor', () => {
  it('celebrates a straight or better and nothing weaker', () => {
    const got = celebrationsFor([showdown(1, 3), showdown(2, 4), showdown(3, 8)]);
    expect(got.map((c) => c.seat)).toEqual([2, 3]);
  });
});

describe('reactionFor', () => {
  it('never reacts when reactions are switched off', () => {
    expect(reactionFor([award(2, 500)], 0, false, 0)).toBeNull();
  });

  it('reacts to a big pot won by a bot', () => {
    expect(reactionFor([award(2, 150)], 0, true, 0)).not.toBeNull();
  });

  it('ignores small pots and hero wins', () => {
    expect(reactionFor([award(2, 40)], 0, true, 0)).toBeNull();
    expect(reactionFor([award(0, 500)], 0, true, 0)).toBeNull();
  });

  it('is occasional, not every time', () => {
    expect(reactionFor([award(2, 500)], 0, true, 0.99)).toBeNull();
  });
});
