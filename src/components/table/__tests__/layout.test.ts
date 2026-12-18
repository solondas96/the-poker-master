import { describe, expect, it } from 'vitest';
import { chipBreakdown, formatChips, CHIP_DENOMINATIONS } from '../chips';
import { relativeIndex, seatPositions, towardCentre } from '../seatLayout';

describe('seatPositions', () => {
  it('places every table size on the ellipse, inside the table', () => {
    for (let n = 2; n <= 9; n++) {
      const pts = seatPositions(n);
      expect(pts).toHaveLength(n);
      for (const p of pts) {
        expect(p.left).toBeGreaterThanOrEqual(0);
        expect(p.left).toBeLessThanOrEqual(100);
        expect(p.top).toBeGreaterThanOrEqual(0);
        expect(p.top).toBeLessThanOrEqual(100);
      }
    }
  });

  it('puts the first seat (the hero) at the bottom centre', () => {
    const [hero] = seatPositions(6);
    expect(hero?.left).toBe(50);
    expect(hero?.top).toBeGreaterThan(80);
  });

  it('heads-up: the opponent sits directly across from the hero', () => {
    const [hero, opp] = seatPositions(2);
    expect(hero?.left).toBe(opp?.left);
    expect((hero?.top ?? 0) + (opp?.top ?? 0)).toBe(100);
  });

  it('spaces seats evenly around the table', () => {
    const pts = seatPositions(4);
    const tops = pts.map((p) => p.top);
    expect(tops[0]).toBeGreaterThan(tops[1] ?? 0);
  });
});

describe('relativeIndex', () => {
  it('rotates so the hero is always index 0', () => {
    expect(relativeIndex(3, 3, 6)).toBe(0);
    expect(relativeIndex(4, 3, 6)).toBe(1);
    expect(relativeIndex(0, 3, 6)).toBe(3);
  });
});

describe('towardCentre', () => {
  it('moves a point toward the centre by the given fraction', () => {
    expect(towardCentre({ left: 50, top: 90 }, 0.5)).toEqual({ left: 50, top: 70 });
  });
});

describe('chipBreakdown', () => {
  it('splits an amount into the fewest chips and sums back to it', () => {
    const split = chipBreakdown(1234);
    expect(split).toEqual([
      { value: 1000, count: 1 },
      { value: 100, count: 2 },
      { value: 25, count: 1 },
      { value: 5, count: 1 },
      { value: 1, count: 4 },
    ]);
    expect(split.reduce((s, c) => s + c.value * c.count, 0)).toBe(1234);
  });

  it('returns nothing for zero or negative amounts', () => {
    expect(chipBreakdown(0)).toEqual([]);
    expect(chipBreakdown(-40)).toEqual([]);
  });

  it('uses only known denominations', () => {
    for (const c of chipBreakdown(987654)) {
      expect(CHIP_DENOMINATIONS).toContain(c.value);
    }
  });
});

describe('formatChips', () => {
  it('adds thousands separators', () => {
    expect(formatChips(1250)).toBe('1,250');
    expect(formatChips(0)).toBe('0');
  });
});
