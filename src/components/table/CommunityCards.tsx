import type { Card } from '../../engine/cards';
import { describeCard } from '../cards/describe';
import { PlayingCard, type CardSize } from '../cards/PlayingCard';

export interface CommunityCardsProps {
  readonly board: readonly Card[];
  readonly size?: CardSize;
}

const SLOTS = 5;

/** The five board cards. Undealt slots show as dashed outlines. */
export function CommunityCards({ board, size = 'md' }: CommunityCardsProps) {
  const label =
    board.length > 0 ? `Board: ${board.map(describeCard).join(', ')}` : 'Board: no cards yet';
  return (
    <div role="group" aria-label={label} className="flex gap-1.5 sm:gap-2">
      {Array.from({ length: SLOTS }, (_, i) => {
        const card = board[i];
        if (!card) {
          return (
            <div
              key={`empty-${String(i)}`}
              aria-hidden
              className="h-20 w-14 rounded-md border border-dashed border-white/15 bg-white/[0.02] sm:h-24 sm:w-[4.25rem]"
            />
          );
        }
        return (
          <PlayingCard
            key={`${String(i)}-${String(card.rank)}${card.suit}`}
            card={card}
            faceUp
            size={size}
            dealDelay={i >= 3 ? 0.35 * (i - 2) : 0.12 * i}
            dealFrom={{ x: 0, y: -90 }}
          />
        );
      })}
    </div>
  );
}
