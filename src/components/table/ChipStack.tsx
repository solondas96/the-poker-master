import { chipBreakdown, chipColour, formatChips } from './chips';
import { cn } from '../ui/cn';

export interface ChipStackProps {
  readonly amount: number;
  /** Maximum discs drawn. Large amounts show a stack that stays readable. */
  readonly maxDiscs?: number;
  readonly className?: string;
}

/** Stacked 3D-looking chips for an amount. Each disc uses its denomination colour and an edge stripe. */
export function ChipStack({ amount, maxDiscs = 8, className }: ChipStackProps) {
  const discs: number[] = [];
  for (const { value, count } of chipBreakdown(amount)) {
    for (let i = 0; i < count && discs.length < maxDiscs; i++) discs.push(value);
  }

  return (
    <div
      className={cn('relative flex flex-col-reverse items-center', className)}
      role="img"
      aria-label={`${formatChips(amount)} in chips`}
    >
      {discs.map((value, i) => (
        <span
          key={i}
          aria-hidden
          className="block h-3 w-8 rounded-[50%] border-2 border-dashed shadow-sm"
          style={{
            backgroundColor: chipColour(value),
            borderColor: 'rgba(255,255,255,0.55)',
            marginBottom: i === 0 ? 0 : -8,
          }}
        />
      ))}
    </div>
  );
}
