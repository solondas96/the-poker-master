export interface SeatPoint {
  /** Percent of the table width. */
  readonly left: number;
  /** Percent of the table height. */
  readonly top: number;
}

/**
 * Seat positions on an ellipse. Index 0 is the bottom centre, where the hero sits. The rest
 * follow evenly around the table, so every table size (heads-up to 9-max) lays out correctly.
 */
export function seatPositions(count: number, rx = 38, ry = 34): SeatPoint[] {
  const points: SeatPoint[] = [];
  for (let i = 0; i < count; i++) {
    const theta = Math.PI / 2 + (2 * Math.PI * i) / count;
    points.push({
      left: round(50 + rx * Math.cos(theta)),
      top: round(50 + ry * Math.sin(theta)),
    });
  }
  return points;
}

/** Index of a seat relative to the hero: 0 is the hero, 1 is the next seat clockwise. */
export function relativeIndex(seat: number, heroSeat: number, count: number): number {
  return (seat - heroSeat + count) % count;
}

/** Point a fraction of the way from a seat toward the table centre. Used for bets and the dealer button. */
export function towardCentre(point: SeatPoint, fraction: number): SeatPoint {
  return {
    left: round(point.left + (50 - point.left) * fraction),
    top: round(point.top + (50 - point.top) * fraction),
  };
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}
