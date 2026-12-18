import { describe, expect, it } from 'vitest';
import type { LegalActions } from '../../../engine/betting';
import { amountToAction, clampTo, presetTarget } from '../betMath';

const facingBet: LegalActions = {
  callAmount: 40,
  toCall: 40,
  canCheck: false,
  canCall: true,
  canBet: false,
  canRaise: true,
  canAllIn: true,
  minTo: 120,
  maxTo: 1000,
};

const openSpot: LegalActions = {
  callAmount: 0,
  toCall: 0,
  canCheck: true,
  canCall: false,
  canBet: true,
  canRaise: false,
  canAllIn: true,
  minTo: 10,
  maxTo: 1000,
};

describe('presetTarget', () => {
  it('sizes a bet at half and three-quarter pot when the street is open', () => {
    expect(presetTarget('half', openSpot, 0, 200)).toBe(100);
    expect(presetTarget('threeQuarter', openSpot, 0, 200)).toBe(150);
    expect(presetTarget('pot', openSpot, 0, 200)).toBe(200);
  });

  it('sizes a raise off the pot after the call', () => {
    // Pot 200 with 40 to call: the pot after calling is 240, so pot raise = 40 + 240 on top of 40.
    expect(presetTarget('pot', facingBet, 40, 200)).toBe(40 + 240);
  });

  it('uses the minimum and the all-in amount for those presets', () => {
    expect(presetTarget('min', facingBet, 40, 200)).toBe(120);
    expect(presetTarget('allIn', facingBet, 40, 200)).toBe(1000);
  });

  it('never returns a size below the minimum or above the stack', () => {
    expect(presetTarget('half', openSpot, 0, 4)).toBe(10);
    expect(presetTarget('pot', openSpot, 0, 5000)).toBe(1000);
  });
});

describe('clampTo', () => {
  it('keeps a total inside the legal range', () => {
    expect(clampTo(5, openSpot)).toBe(10);
    expect(clampTo(2000, openSpot)).toBe(1000);
    expect(clampTo(333.4, openSpot)).toBe(333);
  });

  it('when the stack is below the minimum, only the all-in amount is possible', () => {
    const shortStack = { ...openSpot, minTo: 50, maxTo: 30 };
    expect(clampTo(40, shortStack)).toBe(30);
  });
});

describe('amountToAction', () => {
  it('opens a bet when nothing is in front', () => {
    expect(amountToAction(100, openSpot, 0)).toEqual({ type: 'bet', to: 100 });
  });

  it('raises when there is a bet to raise', () => {
    expect(amountToAction(200, facingBet, 40)).toEqual({ type: 'raise', to: 200 });
  });

  it('becomes an all-in at the stack limit', () => {
    expect(amountToAction(1000, facingBet, 40)).toEqual({ type: 'allIn' });
  });

  it('returns null when neither a bet nor a raise is open', () => {
    const closed = { ...facingBet, canRaise: false };
    expect(amountToAction(200, closed, 40)).toBeNull();
  });
});
