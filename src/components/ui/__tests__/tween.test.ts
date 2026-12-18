import { describe, expect, it } from 'vitest';
import { tweenValue } from '../tween';

describe('tweenValue', () => {
  it('starts at the old value and ends at the new one', () => {
    expect(tweenValue(100, 250, 0)).toBe(100);
    expect(tweenValue(100, 250, 1)).toBe(250);
  });

  it('moves in whole chips and clamps progress outside 0..1', () => {
    expect(Number.isInteger(tweenValue(0, 10, 0.37))).toBe(true);
    expect(tweenValue(0, 100, 2)).toBe(100);
    expect(tweenValue(0, 100, -1)).toBe(0);
  });

  it('counts down as well as up', () => {
    expect(tweenValue(500, 200, 1)).toBe(200);
    expect(tweenValue(500, 200, 0.5)).toBeLessThan(500);
  });
});
