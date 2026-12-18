import type { LegalActions } from '../../engine/betting';
import type { Action } from '../../engine/types';

export type PresetKey = 'min' | 'half' | 'threeQuarter' | 'pot' | 'allIn';

export const PRESET_LABEL: Record<PresetKey, string> = {
  min: 'Min',
  half: '½ Pot',
  threeQuarter: '¾ Pot',
  pot: 'Pot',
  allIn: 'All-in',
};

/** Total the street bet would reach for a pot fraction. Bets size off the pot after the call. */
export function targetForFraction(
  fraction: number,
  legal: LegalActions,
  currentBet: number,
  potSize: number,
): number {
  return Math.round(currentBet + fraction * (potSize + legal.toCall));
}

/** Clamps a requested total into the legal range. An all-in may go below the minimum. */
export function clampTo(to: number, legal: LegalActions): number {
  if (legal.maxTo < legal.minTo) return legal.maxTo;
  return Math.min(legal.maxTo, Math.max(legal.minTo, Math.round(to)));
}

/** The street total for a preset button. */
export function presetTarget(
  key: PresetKey,
  legal: LegalActions,
  currentBet: number,
  potSize: number,
): number {
  switch (key) {
    case 'min':
      return legal.minTo;
    case 'half':
      return clampTo(targetForFraction(0.5, legal, currentBet, potSize), legal);
    case 'threeQuarter':
      return clampTo(targetForFraction(0.75, legal, currentBet, potSize), legal);
    case 'pot':
      return clampTo(targetForFraction(1, legal, currentBet, potSize), legal);
    case 'allIn':
      return legal.maxTo;
  }
}

/** Turns a chosen street total into a bet or raise action. Null if no bet or raise is open. */
export function amountToAction(to: number, legal: LegalActions, currentBet: number): Action | null {
  if (to >= legal.maxTo) return { type: 'allIn' };
  if (legal.canBet && currentBet === 0) return { type: 'bet', to };
  if (legal.canRaise) return { type: 'raise', to };
  return null;
}
