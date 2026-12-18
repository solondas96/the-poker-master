import { ChipStack } from './ChipStack';
import { formatChips } from './chips';

export interface PotProps {
  readonly amount: number;
}

/** The pot in the middle of the table. Announced politely when it changes. */
export function Pot({ amount }: PotProps) {
  return (
    <div className="glass flex items-center gap-3 px-4 py-2" aria-live="polite">
      <ChipStack amount={amount} maxDiscs={5} />
      <div>
        <div className="text-caption uppercase tracking-[0.25em] text-ink-secondary">Pot</div>
        <div className="chip-amount text-lg text-gold-light">{formatChips(amount)}</div>
      </div>
    </div>
  );
}
