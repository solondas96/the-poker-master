import type { GameState } from '../../engine/types';
import { potTotal } from '../../engine/reducer';
import { ChipStack } from './ChipStack';
import { CommunityCards } from './CommunityCards';
import { Pot } from './Pot';
import { Seat } from './Seat';
import { formatChips } from './chips';
import { relativeIndex, seatPositions, towardCentre } from './seatLayout';
import type { CardSize } from '../cards/PlayingCard';
import { feltBackground } from '../../design/themes';
import { useSettings } from '../../store/settings';

export interface TableProps {
  readonly state: GameState;
  /** The seat the human plays from. It is drawn at the bottom centre. */
  readonly heroSeat: number;
  /** Show every hand, not just the hero's. */
  readonly revealAll?: boolean;
}

/** The oval table: felt, rail, seats, bets, pot, board and dealer button. */
export function Table({ state, heroSeat, revealAll = false }: TableProps) {
  const felt = useSettings((s) => s.felt);
  const count = state.players.length;
  const points = seatPositions(count);
  const hand = state.hand;
  const pot = hand ? potTotal(hand) : 0;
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
        className="absolute inset-0 rounded-[50%] bg-rail-leather shadow-panel ring-1 ring-gold-deep/60"
      />
      <div
        aria-hidden
        className="absolute inset-[3.5%] rounded-[50%] shadow-felt ring-1 ring-gold-base/40"
        style={{ background: feltBackground(felt) }}
      />

      <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-3">
        <Pot amount={pot} />
        <CommunityCards board={hand?.board ?? []} />
      </div>

      {state.players.map((player, seat) => {
        const point = points[relativeIndex(seat, heroSeat, count)];
        const handSeat = hand?.seats[seat];
        if (!point) return null;
        const isDealer = hand !== null && hand.button === seat;
        const isActive = hand !== null && hand.status === 'betting' && hand.toAct === seat;
        const isHero = seat === heroSeat;
        const showCards = isHero || revealAll || shownSeats.has(seat);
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
                  cardsBelow={point.top < 50}
                  isDealer={isDealer}
                />
              </div>
            </div>

            {streetBet > 0 && (
              <div
                className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
                style={{ left: `${String(bet.left)}%`, top: `${String(bet.top)}%` }}
              >
                <ChipStack amount={streetBet} maxDiscs={4} />
                <span className="chip-amount mt-1 rounded bg-night-900/70 px-1.5 text-[11px] text-gold-light">
                  {formatChips(streetBet)}
                </span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
