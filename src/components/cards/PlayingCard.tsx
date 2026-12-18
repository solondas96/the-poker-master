import { useId } from 'react';
import { motion } from 'framer-motion';
import type { Card } from '../../engine/cards';
import { motion as motionTokens } from '../../design/tokens';
import { cn } from '../ui/cn';
import { describeCard, RANK_LABEL, SUIT_SYMBOL } from './describe';
import { CARD_BACKS, suitColour } from '../../design/themes';
import { useSettings } from '../../store/settings';

export type CardSize = 'sm' | 'md' | 'lg';

export interface PlayingCardProps {
  /** The card. Still needed when face down, so the flip can reveal it. */
  readonly card: Card;
  readonly faceUp: boolean;
  readonly size?: CardSize;
  /** Seconds to wait before the deal animation starts. */
  readonly dealDelay?: number;
  /** Where the card flies in from, in pixels relative to its final position. */
  readonly dealFrom?: { readonly x: number; readonly y: number };
  readonly dimmed?: boolean;
  readonly highlighted?: boolean;
}

const SIZE_CLASS: Record<CardSize, string> = {
  sm: 'h-14 w-10',
  md: 'h-20 w-14 sm:h-24 sm:w-[4.25rem]',
  lg: 'h-28 w-20 sm:h-32 sm:w-24',
};

/**
 * A playing card drawn as SVG. The front and back are two faces that flip in 3D.
 * Enters with a spring from `dealFrom`, which makes a deal look like a card flying across the felt.
 */
export function PlayingCard({
  card,
  faceUp,
  size = 'md',
  dealDelay = 0,
  dealFrom = { x: 0, y: -120 },
  dimmed = false,
  highlighted = false,
}: PlayingCardProps) {
  return (
    <motion.div
      role="img"
      aria-label={faceUp ? describeCard(card) : 'Face-down card'}
      className={cn(
        'relative shrink-0 [perspective:800px]',
        SIZE_CLASS[size],
        dimmed && 'opacity-40 saturate-50',
        highlighted && 'drop-shadow-[0_0_10px_rgba(245,214,123,0.8)]',
      )}
      initial={{ opacity: 0, x: dealFrom.x, y: dealFrom.y, rotate: -10 }}
      animate={{ opacity: 1, x: 0, y: 0, rotate: 0 }}
      transition={{ ...motionTokens.springSoft, delay: dealDelay }}
    >
      <motion.div
        className="relative h-full w-full"
        style={{ transformStyle: 'preserve-3d' }}
        animate={{ rotateY: faceUp ? 0 : 180 }}
        transition={{ duration: motionTokens.deal / 1000, ease: 'easeInOut', delay: dealDelay }}
      >
        <div className="absolute inset-0" style={{ backfaceVisibility: 'hidden' }}>
          <CardFace card={card} />
        </div>
        <div
          className="absolute inset-0"
          style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
        >
          <CardBack />
        </div>
      </motion.div>
    </motion.div>
  );
}

function CardFace({ card }: { readonly card: Card }) {
  const fourColour = useSettings((s) => s.fourColour);
  const colour = suitColour(card.suit, fourColour);
  const label = RANK_LABEL[card.rank];
  const symbol = SUIT_SYMBOL[card.suit];
  return (
    <svg viewBox="0 0 100 140" className="h-full w-full drop-shadow-card" aria-hidden>
      <rect x="1" y="1" width="98" height="138" rx="9" fill="#FAF8F3" stroke="#D9D2C2" />
      <g
        fill={colour}
        fontFamily="-apple-system, BlinkMacSystemFont, system-ui, sans-serif"
        fontWeight="700"
      >
        <text x="9" y="24" fontSize="19">
          {label}
        </text>
        <text x="9" y="41" fontSize="16">
          {symbol}
        </text>
        <g transform="rotate(180 50 70)">
          <text x="9" y="24" fontSize="19">
            {label}
          </text>
          <text x="9" y="41" fontSize="16">
            {symbol}
          </text>
        </g>
        <text x="50" y="88" fontSize="46" textAnchor="middle">
          {symbol}
        </text>
      </g>
    </svg>
  );
}

function CardBack() {
  const patternId = useId().replace(/:/g, '');
  const back = CARD_BACKS[useSettings((s) => s.cardBack)];
  return (
    <svg viewBox="0 0 100 140" className="h-full w-full drop-shadow-card" aria-hidden>
      <defs>
        <pattern
          id={patternId}
          width="10"
          height="10"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="10" height="10" fill={back.fill} />
          <line
            x1="0"
            y1="0"
            x2="0"
            y2="10"
            stroke={back.line}
            strokeOpacity="0.35"
            strokeWidth="2"
          />
        </pattern>
      </defs>
      <rect
        x="1"
        y="1"
        width="98"
        height="138"
        rx="9"
        fill={back.fill}
        stroke={back.line}
        strokeWidth="1.5"
      />
      <rect
        x="7"
        y="7"
        width="86"
        height="126"
        rx="6"
        fill={`url(#${patternId})`}
        stroke={back.line}
        strokeOpacity="0.7"
      />
      <circle cx="50" cy="70" r="16" fill="none" stroke={back.line} strokeWidth="2" />
      <path d="M50 54 L66 70 L50 86 L34 70 Z" fill="none" stroke={back.line} strokeWidth="1.5" />
    </svg>
  );
}
