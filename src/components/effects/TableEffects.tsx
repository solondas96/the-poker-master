import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { CATEGORY_NAME, type Category } from '../../engine/evaluator';
import { HERO_SEAT, useGameStore } from '../../store/game';
import { useSettings } from '../../store/settings';
import { celebrationsFor, reactionFor } from './rules';

const BANNER_MS = 2600;
const REACTION_MS = 1800;

const PARTICLES = Array.from({ length: 14 }, (_, i) => ({
  id: i,
  x: (i / 14) * 360 - 180,
  delay: (i % 5) * 0.03,
}));

/**
 * Listens for each new batch of events and shows a celebration for a straight or better, and an
 * occasional reaction after a big bot pot. Both clear themselves after a short time.
 */
export function TableEffects() {
  const batch = useGameStore((s) => s.batch);
  const reactions = useSettings((s) => s.reactions);
  const reducedMotion = useSettings((s) => s.reducedMotion);
  const [banner, setBanner] = useState<{ id: number; text: string } | null>(null);
  const [reaction, setReaction] = useState<{ id: number; emoji: string } | null>(null);

  useEffect(() => {
    if (batch.id === 0) return;
    const wins = celebrationsFor(batch.events);
    const top = wins[wins.length - 1];
    if (top) {
      const name = CATEGORY_NAME[top.category as Category];
      setBanner({ id: batch.id, text: name });
    }
    const emoji = reactionFor(batch.events, HERO_SEAT, reactions, Math.random());
    if (emoji) setReaction({ id: batch.id, emoji });
  }, [batch, reactions]);

  useEffect(() => {
    if (!banner) return;
    const t = setTimeout(() => {
      setBanner(null);
    }, BANNER_MS);
    return () => {
      clearTimeout(t);
    };
  }, [banner]);

  useEffect(() => {
    if (!reaction) return;
    const t = setTimeout(() => {
      setReaction(null);
    }, REACTION_MS);
    return () => {
      clearTimeout(t);
    };
  }, [reaction]);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-24 z-40 flex flex-col items-center gap-2"
    >
      <AnimatePresence>
        {banner && (
          <motion.div
            key={banner.id}
            initial={{ opacity: 0, y: -12, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8 }}
            className="relative rounded-pill border border-gold-base/60 bg-night-900/90 px-6 py-2 font-display text-xl text-gold-light shadow-glowGold"
          >
            {banner.text}!
            {!reducedMotion &&
              PARTICLES.map((p) => (
                <motion.span
                  key={p.id}
                  className="absolute left-1/2 top-1/2 h-1.5 w-1.5 rounded-full bg-gold-light"
                  initial={{ x: 0, y: 0, opacity: 1 }}
                  animate={{ x: p.x, y: -60 - (p.id % 4) * 18, opacity: 0 }}
                  transition={{ duration: 1.2, delay: p.delay, ease: 'easeOut' }}
                />
              ))}
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {reaction && (
          <motion.div
            key={reaction.id}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="text-4xl"
          >
            {reaction.emoji}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
