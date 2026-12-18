import type { Blinds } from '../engine/types';

export type GameMode = 'cash' | 'sitAndGo';
export type TableSize = 2 | 6 | 9;

export interface TableConfig {
  readonly mode: GameMode;
  readonly size: TableSize;
  /** Chips each player starts with: the cash buy-in, or the Sit & Go starting stack. */
  readonly buyIn: number;
  /** Cash blinds. Sit & Go blinds follow the schedule in blinds.ts instead. */
  readonly blinds: Blinds;
}

export const SNG_STARTING_STACK = 1000;
export const CASH_SIZES: readonly TableSize[] = [2, 6, 9];
export const SNG_SIZES: readonly TableSize[] = [6, 9];
export const CASH_STAKES: readonly Blinds[] = [
  { small: 5, big: 10 },
  { small: 10, big: 20 },
  { small: 25, big: 50 },
];
export const CASH_BUY_INS: readonly number[] = [500, 1000, 2000];
/** A buy-in must cover at least this many big blinds, so a player can always act. */
export const MIN_BUY_IN_BIG_BLINDS = 20;

export const DEFAULT_CASH: TableConfig = {
  mode: 'cash',
  size: 6,
  buyIn: 1000,
  blinds: { small: 5, big: 10 },
};

export function buyInOptions(blinds: Blinds): number[] {
  return CASH_BUY_INS.filter((b) => b >= MIN_BUY_IN_BIG_BLINDS * blinds.big);
}

export function sizeLabel(size: TableSize): string {
  if (size === 2) return 'Heads-up';
  return `${String(size)}-max`;
}

/** Short description for headers, e.g. "Cash · 5/10 · 6-max". */
export function describeTable(config: TableConfig): string {
  if (config.mode === 'sitAndGo') return `Sit & Go · ${sizeLabel(config.size)}`;
  return `Cash · ${String(config.blinds.small)}/${String(config.blinds.big)} · ${sizeLabel(config.size)}`;
}
