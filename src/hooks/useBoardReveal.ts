import { useEffect, useState } from 'react';
import { SPEED_FACTOR, useSettings } from '../store/settings';
import { nextVisible } from '../components/table/runout';

/** Time between board cards appearing, before the game-speed setting is applied. */
export const REVEAL_MS = 450;

/**
 * How many board cards to show. When the board grows (a runout dealt at once by the engine), the
 * new cards are revealed one at a time. A new hand clears the board straight away.
 */
export function useBoardReveal(target: number): number {
  const speed = useSettings((s) => s.speed);
  const [visible, setVisible] = useState(target);

  useEffect(() => {
    if (visible === target) return;
    if (visible > target) {
      setVisible(target);
      return;
    }
    const timer = setTimeout(() => {
      setVisible((v) => nextVisible(v, target));
    }, REVEAL_MS * SPEED_FACTOR[speed]);
    return () => {
      clearTimeout(timer);
    };
  }, [visible, target, speed]);

  return visible;
}
