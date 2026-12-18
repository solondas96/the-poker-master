import { CATEGORY } from '../../engine/evaluator';
import type { HandEvent } from '../../engine/types';

/** A hand worth a celebration: a straight or better, shown at showdown. */
export interface Celebration {
  seat: number;
  category: number;
  label: string;
}

export function celebrationsFor(events: readonly HandEvent[]): Celebration[] {
  const out: Celebration[] = [];
  for (const e of events) {
    if (e.kind === 'showdown' && e.category >= CATEGORY.STRAIGHT) {
      out.push({ seat: e.seat, category: e.category, label: e.label });
    }
  }
  return out;
}

/** Pots at least this large, won by a bot, may get a reaction from the table. */
export const REACTION_MIN_POT = 100;
export const REACTION_CHANCE = 0.6;
export const REACTION_EMOJI = ['😮', '👏', '🔥', '😬', '🎉'] as const;

/**
 * Chooses a reaction for a batch of events, or null. The random number is passed in so the
 * choice is repeatable in tests. A reaction is only shown when the player has enabled them.
 */
export function reactionFor(
  events: readonly HandEvent[],
  heroSeat: number,
  enabled: boolean,
  random: number,
): string | null {
  if (!enabled) return null;
  const bigBotWin = events.some(
    (e) => e.kind === 'award' && e.seat !== heroSeat && e.amount >= REACTION_MIN_POT,
  );
  if (!bigBotWin || random >= REACTION_CHANCE) return null;
  const index = Math.floor((random / REACTION_CHANCE) * REACTION_EMOJI.length);
  return REACTION_EMOJI[Math.min(index, REACTION_EMOJI.length - 1)] ?? null;
}
