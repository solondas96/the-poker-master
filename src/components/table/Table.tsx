import { memo, useEffect, useRef, useState } from 'react';
import type { GameState, HandState } from '../../engine/types';
import { potTotal } from '../../engine/reducer';
import { feltBackground } from '../../design/themes';
import { freshEventsOf } from '../../store/batch';
import { SPEED_FACTOR, useSettings } from '../../store/settings';
import type { CardSize } from '../cards/PlayingCard';
import { ChipFlights, FLIGHT_MS } from './ChipFlights';
import { ChipStack } from './ChipStack';
import { CommunityCards } from './CommunityCards';
import { chipFlights, type Flight, type FlightGeometry } from './flights';
import { formatChips } from './chips';
import { showdownMarks } from './highlight';
import { Pot } from './Pot';
import { cardPlacement, relativeIndex, seatPositions, towardCentre } from './seatLayout';
import { Seat } from './Seat';
import { contenderSeats } from './runout';

export interface TableProps {
  readonly state: GameState;
  /** The seat the human plays from. It is drawn at the bottom centre. */
  readonly heroSeat: number;
  /** Show every hand, not just the hero's. */
  readonly revealAll?: boolean;
  /** How many board cards are face up. Defaults to all of them. */
  readonly visibleBoard?: number;
}

/** Where things sit on the table, as percentages of the table's width and height. */
function geometry(count: number, heroSeat: number): FlightGeometry {
  const points = seatPositions(count);
  const at = (seat: number) =>
    points[relativeIndex(seat, heroSeat, count)] ?? { left: 50, top: 50 };
  return {
    seatPoint: at,
    betPoint: (seat) => towardCentre(at(seat), 0.32),
    potPoint: { left: 50, top: 50 },
  };
}

/** True when the operating system asks for less motion. Safe where matchMedia does not exist. */
function prefersReducedMotion(): boolean {
  const query = (window as Partial<Window>).matchMedia;
  return typeof query === 'function' && query('(prefers-reduced-motion: reduce)').matches;
}

/** Whether the viewport is wide enough for side seats. Narrow where matchMedia does not exist. */
function useWide(): boolean {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const query = (window as Partial<Window>).matchMedia;
    if (typeof query !== 'function') return;
    const media = query('(min-width: 640px)');
    const onChange = (): void => {
      setWide(media.matches);
    };
    onChange();
    media.addEventListener('change', onChange);
    return () => {
      media.removeEventListener('change', onChange);
    };
  }, []);
  return wide;
}

/** Works out the chip movements each state change should show, and clears them once they have played. */
function useChipFlights(state: GameState, heroSeat: number): Flight[] {
  const prevRef = useRef<GameState | null>(null);
  const [flights, setFlights] = useState<Flight[]>([]);
  const speed = useSettings((s) => s.speed);
  const count = state.players.length;

  useEffect(() => {
    const prev = prevRef.current;
    prevRef.current = state;
    const reduced = useSettings.getState().reducedMotion || prefersReducedMotion();
    if (!prev || reduced) return;

    const fresh = freshEventsOf(prev, state);
    const next = chipFlights(prev.hand, state.hand, fresh, geometry(count, heroSeat));
    if (next.length === 0) return;

    setFlights(next);
    const factor = SPEED_FACTOR[speed];
    const end = Math.max(...next.map((f) => f.delay)) * factor + FLIGHT_MS * factor + 80;
    const timer = setTimeout(() => {
      setFlights([]);
    }, end);
    return () => {
      clearTimeout(timer);
    };
  }, [state, count, heroSeat, speed]);

  return flights;
}

/** The oval table: felt, rail, seats, bets, pot, board, chip movements and the dealer button. */
function TableView({ state, heroSeat, revealAll = false, visibleBoard }: TableProps) {
  const felt = useSettings((s) => s.felt);
  const count = state.players.length;
  const points = seatPositions(count);
  const hand: HandState | null = state.hand;
  const pot = hand ? potTotal(hand) : 0;
  const board = hand?.board ?? [];
  const visible = visibleBoard ?? board.length;
  const marks = showdownMarks(hand);
  const contenders = contenderSeats(hand);
  const flights = useChipFlights(state, heroSeat);
  const wide = useWide();
  const shownSeats = new Set(
    hand?.events.flatMap((e) => (e.kind === 'showdown' ? [e.seat] : [])) ?? [],
  );
  const cardSize: CardSize = count > 6 ? 'sm' : 'md';

  return (
    <div
      role="region"
      aria-label="Poker table"
      className="relative mx-auto aspect-[3/4] w-full max-w-4xl select-none sm:aspect-[16/10]"
    >
      <div
        aria-hidden
        className="absolute inset-0 rounded-[50%] bg-rail-leather shadow-panel ring-1 ring-white/10"
      />
      <div
        aria-hidden
        className="absolute inset-[3.5%] rounded-[50%] shadow-felt ring-1 ring-white/10"
        style={{ background: feltBackground(felt) }}
      />

      <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-3">
        <Pot amount={pot} />
        <CommunityCards board={board} visibleCount={visible} marks={marks.board} />
      </div>

      {state.players.map((player, seat) => {
        const point = points[relativeIndex(seat, heroSeat, count)];
        const handSeat = hand?.seats[seat];
        if (!point) return null;
        const isDealer = hand !== null && hand.button === seat;
        const isActive = hand !== null && hand.status === 'betting' && hand.toAct === seat;
        const isHero = seat === heroSeat;
        const showCards = isHero || revealAll || shownSeats.has(seat) || contenders.includes(seat);
        const streetBet = handSeat?.streetBet ?? 0;
        const bet = towardCentre(point, 0.32);

        return (
          <div key={player.id}>
            <div
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${String(point.left)}%`, top: `${String(point.top)}%` }}
            >
              <div className="relative">
                <Seat
                  name={player.name}
                  stack={player.stack}
                  isHero={isHero}
                  isActive={isActive}
                  inHand={handSeat?.inHand ?? false}
                  folded={handSeat?.folded ?? false}
                  allIn={handSeat?.allIn ?? false}
                  hole={handSeat?.hole ?? []}
                  showCards={showCards}
                  cardSize={cardSize}
                  dealIndex={relativeIndex(seat, heroSeat, count)}
                  placement={cardPlacement(point, wide)}
                  isDealer={isDealer}
                  holeMarks={marks.seats.get(seat) ?? []}
                />
              </div>
            </div>

            {streetBet > 0 && (
              <div
                className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
                style={{ left: `${String(bet.left)}%`, top: `${String(bet.top)}%` }}
              >
                <ChipStack amount={streetBet} maxDiscs={4} />
                <span className="chip-amount mt-1 rounded bg-night-900/70 px-1.5 text-caption text-gold-light">
                  {formatChips(streetBet)}
                </span>
              </div>
            )}
          </div>
        );
      })}

      <ChipFlights flights={flights} />
    </div>
  );
}

/** Memoised: the table only redraws when the game state, the board reveal or the hero changes, not on every timer tick. */
export const Table = memo(TableView);
