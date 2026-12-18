import type { HandEvent, HandState } from '../../engine/types';

export interface Point {
  readonly left: number;
  readonly top: number;
}

export interface Flight {
  readonly id: number;
  readonly amount: number;
  readonly from: Point;
  readonly to: Point;
  /** Milliseconds before the chips start to move. */
  readonly delay: number;
}

export interface FlightGeometry {
  readonly seatPoint: (seat: number) => Point;
  readonly betPoint: (seat: number) => Point;
  readonly potPoint: Point;
}

/** Delay between the sweep of old bets and the awards to winners. */
const SWEEP_DELAY_MS = 350;
const AWARD_DELAY_MS = 300;

/**
 * The chip movements a state change should show:
 * - a seat's new bet slides from the seat to its bet spot,
 * - when the street ends (or the hand does), the old bets sweep into the pot,
 * - each award slides from the pot to the winner.
 * Pass the state before and after the change, and the events the change added.
 */
export function chipFlights(
  prev: HandState | null,
  next: HandState | null,
  fresh: readonly HandEvent[],
  geo: FlightGeometry,
): Flight[] {
  if (!next) return [];
  // The same hand as before, if there was one. A new hand starts from nothing.
  const before = prev && prev.handNumber === next.handNumber ? prev : null;
  const streetEnded = before !== null && before.street !== next.street;
  const handEnded = before !== null && before.status !== 'complete' && next.status === 'complete';
  const sweeping = streetEnded || handEnded;

  const flights: Omit<Flight, 'id'>[] = [];

  if (before && sweeping) {
    before.seats.forEach((s, seat) => {
      if (s.streetBet > 0) {
        flights.push({ amount: s.streetBet, from: geo.betPoint(seat), to: geo.potPoint, delay: 0 });
      }
    });
  }

  next.seats.forEach((s, seat) => {
    // Bets already on the table for this street, unless the street has just changed.
    const prior = before && !streetEnded ? (before.seats[seat]?.streetBet ?? 0) : 0;
    const added = s.streetBet - prior;
    if (added > 0) {
      flights.push({ amount: added, from: geo.seatPoint(seat), to: geo.betPoint(seat), delay: 0 });
    }
  });

  const awardDelay = (sweeping ? SWEEP_DELAY_MS : 0) + AWARD_DELAY_MS;
  for (const e of fresh) {
    if (e.kind === 'award') {
      flights.push({
        amount: e.amount,
        from: geo.potPoint,
        to: geo.seatPoint(e.seat),
        delay: awardDelay,
      });
    }
  }

  return flights.map((f, id) => ({ ...f, id }));
}
