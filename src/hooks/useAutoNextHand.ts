import { useEffect } from 'react';
import { seatedPlayers, useGameStore } from '../store/game';
import { SPEED_FACTOR, useSettings } from '../store/settings';

/** Pause after a finished hand before the next one is dealt. Scales with game speed. */
export const BETWEEN_HANDS_MS = 3500;

/** Deals the next hand once the current one is over, as long as two players can still play. */
export function useAutoNextHand(): void {
  const complete = useGameStore((s) => s.game.hand?.status === 'complete');
  const handNumber = useGameStore((s) => s.game.hand?.handNumber ?? 0);
  const speed = useSettings((s) => s.speed);

  useEffect(() => {
    if (!complete) return;
    if (seatedPlayers(useGameStore.getState().game) < 2) return;
    const timer = setTimeout(() => {
      useGameStore.getState().startHand();
    }, BETWEEN_HANDS_MS * SPEED_FACTOR[speed]);
    return () => {
      clearTimeout(timer);
    };
  }, [complete, handNumber, speed]);
}
