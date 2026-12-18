import { MotionConfig } from 'framer-motion';
import type { ReactNode } from 'react';
import { useSettings } from '../store/settings';

/**
 * Applies the player's reduced-motion choice to every animation. "user" follows the OS setting
 * unless the player has turned motion off in the game settings.
 */
export function MotionSettings({ children }: { readonly children: ReactNode }) {
  const reducedMotion = useSettings((s) => s.reducedMotion);
  return (
    <MotionConfig reducedMotion={reducedMotion ? 'always' : 'user'}>{children}</MotionConfig>
  );
}
