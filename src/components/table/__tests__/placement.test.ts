import { describe, expect, it } from 'vitest';
import { cardPlacement, seatPositions, type SeatPoint } from '../seatLayout';

const six = seatPositions(6);

function seat(index: number): SeatPoint {
  const point = six[index];
  if (!point) throw new Error(`no seat ${String(index)}`);
  return point;
}

describe('cardPlacement', () => {
  it('puts side seats beside their plate on wide screens', () => {
    // Seats clockwise from the hero: 1 and 2 are on the left, 4 and 5 on the right.
    expect(cardPlacement(seat(1), true)).toBe('left');
    expect(cardPlacement(seat(2), true)).toBe('left');
    expect(cardPlacement(seat(4), true)).toBe('right');
    expect(cardPlacement(seat(5), true)).toBe('right');
  });

  it('stacks cards above or below the plate on narrow screens', () => {
    // Seat 1 sits in the lower half of the table, so its cards go above; seat 2 in the upper half, below.
    expect(cardPlacement(seat(1), false)).toBe('above');
    expect(cardPlacement(seat(2), false)).toBe('below');
  });

  it('puts the top seat below and the hero above', () => {
    expect(cardPlacement(seat(3), true)).toBe('below');
    expect(cardPlacement(seat(0), true)).toBe('above');
    expect(cardPlacement(seat(0), false)).toBe('above');
  });
});
