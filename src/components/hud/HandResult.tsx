import type { HandState } from '../../engine/types';
import { Button } from '../ui/Button';

export interface HandResultProps {
  readonly hand: HandState;
  readonly lines: readonly string[];
  /** Shown when the hero is out of chips. */
  readonly heroBusted: boolean;
  readonly onRebuy: () => void;
  /** Chips the rebuy button adds. */
  readonly rebuyAmount: number;
}

/** Result panel shown when a hand is over: who won, with what, and a rebuy if the hero is out. */
export function HandResult({ hand, lines, heroBusted, onRebuy, rebuyAmount }: HandResultProps) {
  return (
    <div role="status" className="glass mx-auto w-full max-w-xl space-y-2 p-4 text-center">
      <p className="text-xs uppercase tracking-[0.3em] text-ink-secondary">
        Hand {String(hand.handNumber)} result
      </p>
      {lines.map((line, i) => (
        <p key={i} className="text-base font-semibold text-gold-light">
          {line}
        </p>
      ))}
      {heroBusted && (
        <div className="pt-1">
          <p className="mb-2 text-sm text-ink-secondary">You are out of chips.</p>
          <Button onClick={onRebuy}>Rebuy {rebuyAmount.toLocaleString('en-US')}</Button>
        </div>
      )}
    </div>
  );
}
