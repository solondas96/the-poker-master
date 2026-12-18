import { motion } from 'framer-motion';
import type { Card } from '../../engine/cards';
import { avatarFor } from '../../bots/personalities';
import { formatChips } from './chips';
import { AnimatedNumber } from '../ui/AnimatedNumber';
import type { Mark } from './highlight';
import { PlayingCard, type CardSize } from '../cards/PlayingCard';
import { DealerButton } from './DealerButton';
import { cn } from '../ui/cn';

export interface SeatProps {
  readonly name: string;
  readonly stack: number;
  readonly isHero: boolean;
  readonly isActive: boolean;
  readonly inHand: boolean;
  readonly folded: boolean;
  readonly allIn: boolean;
  /** Hole cards for this seat, or an empty list when none are dealt. */
  readonly hole: readonly Card[];
  readonly showCards: boolean;
  readonly cardSize?: CardSize;
  readonly dealIndex: number;
  readonly status?: string;
  /** Seats in the top half put their cards below the avatar so the cards stay on the table. */
  readonly cardsBelow?: boolean;
  readonly isDealer?: boolean;
  /** Showdown highlighting for this seat's hole cards. */
  readonly holeMarks?: readonly Mark[];
}

/** A player's seat: avatar, name, stack and hole cards. The active seat glows gold. */
export function Seat({
  name,
  stack,
  isHero,
  isActive,
  inHand,
  folded,
  allIn,
  hole,
  showCards,
  cardSize = 'sm',
  dealIndex,
  status,
  cardsBelow = false,
  isDealer = false,
  holeMarks = [],
}: SeatProps) {
  const avatar = avatarFor(name);
  const statusText = status ?? (!inHand ? 'Out' : allIn ? 'All-in' : folded ? 'Folded' : null);
  const label = [isHero ? 'You' : name, `stack ${formatChips(stack)}`, statusText]
    .filter(Boolean)
    .join(', ');

  const cards = (
    <div className="flex min-h-[3.5rem] -space-x-4">
      {inHand &&
        hole.map((card, i) => (
          <PlayingCard
            key={`${String(i)}-${String(card.rank)}${card.suit}`}
            card={card}
            faceUp={showCards && !folded}
            size={cardSize}
            dimmed={folded || holeMarks[i] === 'dim'}
            highlighted={holeMarks[i] === 'best'}
            dealDelay={0.1 * (dealIndex + i)}
          />
        ))}
    </div>
  );

  return (
    <div
      role="group"
      aria-label={label}
      aria-current={isActive ? 'true' : undefined}
      className={cn(
        'flex w-20 flex-col items-center gap-1 sm:w-28',
        (folded || !inHand) && 'opacity-60',
      )}
    >
      {!cardsBelow && cards}
      <motion.div
        className={cn(
          'relative rounded-full p-[3px] transition-shadow',
          isActive ? 'bg-gold-base' : 'bg-night-600',
        )}
        animate={isActive ? { scale: [1, 1.05, 1] } : { scale: 1 }}
        transition={
          isActive ? { repeat: Infinity, duration: 1.6, ease: 'easeInOut' } : { duration: 0.2 }
        }
      >
        <div
          aria-hidden
          className="flex h-11 w-11 items-center justify-center rounded-full text-sm font-bold text-night-900 shadow-panel"
          style={{
            backgroundImage: `linear-gradient(135deg, hsl(${String(avatar.hueFrom)} 70% 62%), hsl(${String(avatar.hueTo)} 72% 44%))`,
          }}
        >
          {isHero ? 'You' : avatar.initials}
        </div>
        {isDealer && <DealerButton className="absolute -right-3 -top-2" />}
      </motion.div>

      <div className="w-full rounded-pill bg-night-800/90 px-2 py-1 text-center shadow-card backdrop-blur-xl">
        <div className="truncate text-footnote font-semibold text-ink-primary">
          {isHero ? 'You' : name}
        </div>
        <AnimatedNumber
          value={stack}
          format={formatChips}
          className="chip-amount text-footnote text-gold-light"
        />
      </div>

      {cardsBelow && cards}
      {statusText && (
        <div className="text-caption font-semibold uppercase tracking-wider text-ink-secondary">
          {statusText}
        </div>
      )}
    </div>
  );
}
