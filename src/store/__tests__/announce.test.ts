import { describe, expect, it } from 'vitest';
import { describeEvents, speakerOf, summarizeResult } from '../announce';
import type { HandEvent, HandState } from '../../engine/types';
import { parseCard } from '../../engine/cards';

const players = [
  { id: 'hero', name: 'You', stack: 0 },
  { id: 'ruth', name: 'Ruth', stack: 0 },
];
const speaker = speakerOf(players, 0);

describe('describeEvents', () => {
  it('writes hero lines in the second person and bot lines in the third', () => {
    const lines = describeEvents(
      [
        { kind: 'action', seat: 0, verb: 'raise', to: 40, added: 40, allIn: false },
        { kind: 'action', seat: 1, verb: 'call', to: 40, added: 30, allIn: false },
      ],
      speaker,
    );
    expect(lines).toEqual(['You raise to 40', 'Ruth calls 30']);
  });

  it('describes folds, checks, blinds and all-ins', () => {
    const events: HandEvent[] = [
      { kind: 'blind', seat: 1, blind: 'small', amount: 5, allIn: false },
      { kind: 'action', seat: 0, verb: 'fold', to: 5, added: 0, allIn: false },
      { kind: 'action', seat: 1, verb: 'raise', to: 100, added: 95, allIn: true },
    ];
    expect(describeEvents(events, speaker)).toEqual([
      'Ruth posts small blind 5',
      'You fold',
      'Ruth raises to 100 (all-in)',
    ]);
  });

  it('names the board by street', () => {
    const lines = describeEvents(
      [
        {
          kind: 'street',
          street: 'flop',
          cards: [parseCard('Ah'), parseCard('Kd'), parseCard('2c')],
        },
      ],
      speaker,
    );
    expect(lines).toEqual(['Flop: Ah Kd 2c']);
  });

  it('says who wins and how uncalled chips come back', () => {
    const lines = describeEvents(
      [
        { kind: 'award', seat: 1, amount: 60, potIndex: 0, reason: 'uncalled' },
        { kind: 'award', seat: 0, amount: 120, potIndex: 0, reason: 'pot' },
      ],
      speaker,
    );
    expect(lines).toEqual(['Ruth collects 60 back (uncalled)', 'You win 120']);
  });
});

describe('summarizeResult', () => {
  it('totals each winner and adds the shown hand', () => {
    const hand = {
      events: [
        { kind: 'showdown', seat: 1, cards: [], label: 'Pair of Nines, Ace kicker' },
        { kind: 'award', seat: 1, amount: 60, potIndex: 0, reason: 'pot' },
        { kind: 'award', seat: 1, amount: 40, potIndex: 1, reason: 'pot' },
      ],
    } as unknown as HandState;
    expect(summarizeResult(hand, speaker)).toEqual([
      'Ruth wins 100 with Pair of Nines, Ace kicker',
    ]);
  });
});
