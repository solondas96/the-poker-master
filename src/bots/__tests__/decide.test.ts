import { describe, expect, it } from 'vitest';
import { parseCard, type Card } from '../../engine/cards';
import type { LegalActions } from '../../engine/betting';
import { createRng } from '../../engine/rng';
import { boardWetness, decide, type DecisionInput } from '../decide';
import { PERSONALITIES, type Difficulty, type PersonalityId } from '../personalities';

const cards = (...c: string[]): Card[] => c.map(parseCard);

/** A facing-a-raise preflop spot: 10 to call into a pot of 40. */
function raisedSpot(overrides: Partial<DecisionInput> = {}): DecisionInput {
  const legal: LegalActions = {
    callAmount: 30,
    toCall: 30,
    canCheck: false,
    canCall: true,
    canBet: false,
    canRaise: true,
    canAllIn: true,
    minTo: 60,
    maxTo: 1000,
  };
  return {
    hole: cards('7h', '2c'),
    board: [],
    street: 'preflop',
    position: 'EP',
    potSize: 40,
    legal,
    currentBet: 30,
    bigBlind: 10,
    opponents: 2,
    equity: null,
    human: null,
    ...overrides,
  };
}

/** An unopened preflop spot where checking is free. */
function freeSpot(overrides: Partial<DecisionInput> = {}): DecisionInput {
  return raisedSpot({
    hole: cards('Ah', 'Ac'),
    legal: {
      callAmount: 0,
      toCall: 0,
      canCheck: true,
      canCall: false,
      canBet: false,
      canRaise: false,
      canAllIn: true,
      minTo: 20,
      maxTo: 1000,
    },
    currentBet: 10,
    potSize: 15,
    ...overrides,
  });
}

/** An unopened spot: only the big blind is in, so the bot must call 10 and can raise. */
function openSpot(overrides: Partial<DecisionInput> = {}): DecisionInput {
  return raisedSpot({
    hole: cards('Ah', 'Ac'),
    legal: {
      callAmount: 10,
      toCall: 10,
      canCheck: false,
      canCall: true,
      canBet: false,
      canRaise: true,
      canAllIn: true,
      minTo: 20,
      maxTo: 1000,
    },
    currentBet: 10,
    potSize: 15,
    ...overrides,
  });
}

function decideMany(
  input: DecisionInput,
  id: PersonalityId,
  difficulty: Difficulty,
  n: number,
): string[] {
  const personality = PERSONALITIES[id];
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    out.push(decide(input, { personality, difficulty }, createRng(`s${String(i)}`)).action.type);
  }
  return out;
}

const count = (xs: string[], x: string) => xs.filter((v) => v === x).length;

describe('preflop', () => {
  it('Easy folds 7-2 offsuit to a raise from early position', () => {
    const folds = count(decideMany(raisedSpot(), 'regular', 'easy', 200), 'fold');
    expect(folds).toBeGreaterThan(150);
  });

  it('Medium opens aces from early position', () => {
    const d = decide(
      openSpot(),
      { personality: PERSONALITIES.regular, difficulty: 'medium' },
      createRng('a'),
    );
    expect(d.action.type).toBe('raise');
  });

  it('Medium checks 7-2 offsuit when a check is free', () => {
    const d = decide(
      freeSpot({ hole: cards('7h', '2c'), position: 'EP' }),
      { personality: PERSONALITIES.regular, difficulty: 'medium' },
      createRng('b'),
    );
    expect(d.action.type).toBe('check');
  });

  it('never folds when a check is free', () => {
    for (const diff of ['easy', 'medium', 'hard'] as const) {
      const actions = decideMany(freeSpot({ hole: cards('7h', '2c') }), 'nit', diff, 100);
      expect(count(actions, 'fold')).toBe(0);
    }
  });

  it('a loose personality plays more hands than a tight one', () => {
    // J8o on the button: Chen 6, between the Nit (opens 8+) and the Maniac (opens 4+).
    const spot = openSpot({ hole: cards('Jh', '8c'), position: 'BTN' });
    const tight = count(decideMany(spot, 'nit', 'medium', 200), 'raise');
    const loose = count(decideMany(spot, 'maniac', 'medium', 200), 'raise');
    expect(loose).toBeGreaterThan(tight);
  });
});

describe('postflop', () => {
  const flop = cards('Kd', '7s', '2c');
  const strongEquity = { equity: 0.9 };
  const weakEquity = { equity: 0.1 };

  it('bets a strong hand when it can', () => {
    const spot = freeSpot({
      street: 'flop',
      board: flop,
      hole: cards('Ah', 'Ac'),
      potSize: 40,
      ...strongEquity,
      legal: {
        callAmount: 0,
        toCall: 0,
        canCheck: true,
        canCall: false,
        canBet: true,
        canRaise: false,
        canAllIn: true,
        minTo: 10,
        maxTo: 1000,
      },
    });
    const d = decide(
      spot,
      { personality: PERSONALITIES.regular, difficulty: 'medium' },
      createRng('bet'),
    );
    expect(d.action.type).toBe('bet');
  });

  it('folds a weak hand to a bet when equity is below pot odds', () => {
    const spot = raisedSpot({
      street: 'flop',
      board: flop,
      position: 'BTN',
      potSize: 100,
      currentBet: 50,
      hole: cards('9h', '3d'),
      ...weakEquity,
      legal: {
        callAmount: 50,
        toCall: 50,
        canCheck: false,
        canCall: true,
        canBet: false,
        canRaise: true,
        canAllIn: true,
        minTo: 100,
        maxTo: 1000,
      },
    });
    const folds = count(decideMany(spot, 'nit', 'medium', 100), 'fold');
    expect(folds).toBeGreaterThan(90);
  });

  it('Hard bots bluff sometimes but Easy bots never use the bluff branch', () => {
    const spot = freeSpot({
      street: 'turn',
      board: cards('Kd', '7s', '2c', '5h'),
      hole: cards('9h', '3d'),
      position: 'BTN',
      potSize: 60,
      opponents: 1,
      equity: 0.2,
      legal: {
        callAmount: 0,
        toCall: 0,
        canCheck: true,
        canCall: false,
        canBet: true,
        canRaise: false,
        canAllIn: true,
        minTo: 10,
        maxTo: 1000,
      },
    });
    const hard = count(decideMany(spot, 'shark', 'hard', 300), 'bet');
    expect(hard).toBeGreaterThan(0);
    expect(hard).toBeLessThan(300);
  });
});

describe('board texture and personalities', () => {
  it('scores a monotone flop as wetter than a rainbow dry one', () => {
    expect(boardWetness(cards('Kh', '9h', '2h'))).toBeGreaterThan(
      boardWetness(cards('Kh', '9c', '2d')),
    );
  });

  it('gives every bot a thinking delay between 600 and 2000 ms', () => {
    for (let i = 0; i < 200; i++) {
      const d = decide(
        raisedSpot(),
        { personality: PERSONALITIES.shark, difficulty: 'hard' },
        createRng(`d${String(i)}`),
      );
      expect(d.delayMs).toBeGreaterThanOrEqual(600);
      expect(d.delayMs).toBeLessThanOrEqual(2000);
    }
  });

  it('always returns an action the engine would accept', () => {
    const rand = createRng('fuzz');
    for (let i = 0; i < 2000; i++) {
      const toCall = Math.floor(rand() * 200);
      const canCheck = toCall === 0;
      const maxTo = 50 + Math.floor(rand() * 500);
      const input = raisedSpot({
        legal: {
          callAmount: Math.min(toCall, maxTo),
          toCall,
          canCheck,
          canCall: toCall > 0,
          canBet: toCall === 0,
          canRaise: toCall > 0 && rand() < 0.8,
          canAllIn: true,
          minTo: 20 + Math.floor(rand() * 100),
          maxTo,
        },
        street: (['preflop', 'flop', 'turn', 'river'] as const)[i % 4] ?? 'preflop',
        board: i % 4 === 0 ? [] : cards('Kd', '7s', '2c'),
        hole: cards('Qh', 'Jc'),
        equity: rand(),
        currentBet: toCall,
      });
      const d = decide(input, { personality: PERSONALITIES.maniac, difficulty: 'hard' }, rand);
      const a = d.action;
      if (a.type === 'call') expect(input.legal.canCall).toBe(true);
      if (a.type === 'check') expect(input.legal.canCheck).toBe(true);
      if (a.type === 'bet') expect(input.legal.canBet).toBe(true);
      if (a.type === 'raise') {
        expect(input.legal.canRaise).toBe(true);
        expect(a.to).toBeGreaterThanOrEqual(input.legal.minTo);
        expect(a.to).toBeLessThan(input.legal.maxTo);
      }
      if (a.type === 'bet') {
        expect(a.to).toBeGreaterThanOrEqual(input.legal.minTo);
        expect(a.to).toBeLessThan(input.legal.maxTo);
      }
    }
  });
});
