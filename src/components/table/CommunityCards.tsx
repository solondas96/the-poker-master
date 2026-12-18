import type { Card } from '../../engine/cards';
import { describeCard } from '../cards/describe';
import { PlayingCard, type CardSize } from '../cards/PlayingCard';
import type { Mark } from './highlight';

export interface CommunityCardsProps {
  readonly board: readonly Card[];
  readonly size?: CardSize;
  /** How many board cards are face up. Cards beyond this stay hidden, so a runout can be shown one card at a time. */
  readonly visibleCount?: number;
  /** Showdown highlighting: best cards glow, the rest dim. */
  readonly marks?: readonly Mark[];
}

const SLOTS = 5;

/** The five board cards. Undealt or not-yet-revealed slots show as dashed outlines. */
export function CommunityCards({
  board,
  size = 'md',
  visibleCount,
  marks = [],
}: CommunityCardsProps) {
  const shown = visibleCount ?? board.length;
  const faceUp = board.slice(0, shown);
  const label =
    faceUp.length > 0 ? `Board: ${faceUp.map(describeCard).join(', ')}` : 'Board: no cards yet';
  return (
    <div role="group" aria-label={label} className="flex gap-1.5 sm:gap-2">
      {Array.from({ length: SLOTS }, (_, i) => {
        const card = i < shown ? board[i] : undefined;
        if (!card) {
          return (
            <div
              key={`empty-${String(i)}`}
              aria-hidden
              className="h-20 w-14 rounded-md border border-dashed border-white/15 bg-white/[0.02] sm:h-24 sm:w-[4.25rem]"
            />
          );
        }
        const mark = marks[i] ?? null;
        return (
          <PlayingCard
            key={`${String(i)}-${String(card.rank)}${card.suit}`}
            card={card}
            faceUp
            size={size}
            dealDelay={i >= 3 ? 0.35 * (i - 2) : 0.12 * i}
            dealFrom={{ x: 0, y: -90 }}
            highlighted={mark === 'best'}
            dimmed={mark === 'dim'}
          />
        );
      })}
    </div>
  );
}
