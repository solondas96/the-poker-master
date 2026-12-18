import { colors } from '../../design/tokens';

/** Chip denominations, largest first. Play money only. */
export const CHIP_DENOMINATIONS = [1000, 500, 100, 25, 5, 1] as const;

export interface ChipCount {
  readonly value: number;
  readonly count: number;
}

/** Greedy split of an amount into the fewest chips. The chip counts always sum back to the amount. */
export function chipBreakdown(amount: number): ChipCount[] {
  let remaining = Math.max(0, Math.floor(amount));
  const out: ChipCount[] = [];
  for (const value of CHIP_DENOMINATIONS) {
    const count = Math.floor(remaining / value);
    if (count > 0) {
      out.push({ value, count });
      remaining -= count * value;
    }
  }
  return out;
}

export function chipColour(value: number): string {
  switch (value) {
    case 1:
      return colors.chip['1'];
    case 5:
      return colors.chip['5'];
    case 25:
      return colors.chip['25'];
    case 100:
      return colors.chip['100'];
    case 500:
      return colors.chip['500'];
    default:
      return colors.chip['1000'];
  }
}

/** Chip amounts as text with thousands separators, e.g. 1250 -> "1,250". */
export function formatChips(amount: number): string {
  return Math.round(amount).toLocaleString('en-US');
}
