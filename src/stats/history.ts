import type { Card } from '../engine/cards';
import type { ActionInput, Blinds, HandEvent, Player } from '../engine/types';
import type { HandSummary } from './hand';

/** A finished hand, stored so it can be replayed. The seed and inputs are enough to re-run it. */
export interface HandRecord {
  readonly id: number;
  readonly handNumber: number;
  readonly at: number;
  readonly tableSize: number;
  readonly mode: 'cash' | 'sitAndGo';
  readonly blinds: Blinds;
  readonly button: number;
  /** Hands started before this one. Replay restores this so it runs exactly as the original. */
  readonly handsStarted: number;
  /** Stacks before the hand, as the replay needs them. */
  readonly players: readonly Player[];
  readonly seed: string;
  readonly inputs: readonly ActionInput[];
  readonly events: readonly HandEvent[];
  readonly summary: HandSummary;
}

/** Keep the most recent hands only, so storage stays well inside browser limits. */
export const HISTORY_LIMIT = 200;

export function addToHistory(history: readonly HandRecord[], record: HandRecord): HandRecord[] {
  return [...history, record].slice(-HISTORY_LIMIT);
}

export function heroCards(record: HandRecord): readonly Card[] {
  return record.summary.hole;
}
