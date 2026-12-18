import { useEffect } from 'react';
import { legalActions } from '../engine/betting';
import type { Action } from '../engine/types';
import { HERO_SEAT, heroToAct, turnKeyOf, useGameStore } from '../store/game';

/**
 * Applies the hero's pre-action choice when their turn starts.
 * "Check/Fold" checks when it is free and folds otherwise. "Call Any" calls whatever is owed,
 * or checks. "Check" checks only when it is free and otherwise waits for the hero.
 */
export function useHeroTurn(): void {
  const isHeroTurn = useGameStore((s) => heroToAct(s.game));
  const turnKey = useGameStore((s) => turnKeyOf(s.game));
  const preAction = useGameStore((s) => s.preAction);

  useEffect(() => {
    if (!isHeroTurn || preAction === null) return;
    const game = useGameStore.getState().game;
    const legal = legalActions(game, HERO_SEAT);
    if (!legal) return;

    let action: Action | null = null;
    if (preAction === 'checkFold') {
      action = legal.canCheck ? { type: 'check' } : { type: 'fold' };
    } else if (preAction === 'callAny') {
      if (legal.canCheck) action = { type: 'check' };
      else if (legal.canCall) action = { type: 'call' };
      else action = { type: 'fold' };
    } else if (legal.canCheck) {
      action = { type: 'check' };
    }

    if (action) {
      useGameStore.getState().setPreAction(null);
      useGameStore.getState().heroAct(action);
    }
  }, [isHeroTurn, turnKey, preAction]);
}
