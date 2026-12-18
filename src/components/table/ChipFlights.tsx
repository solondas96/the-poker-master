import { motion } from 'framer-motion';
import { SPEED_FACTOR, useSettings } from '../../store/settings';
import { ChipStack } from './ChipStack';
import type { Flight } from './flights';

/** How long one stack of chips takes to slide, before the game-speed setting is applied. */
export const FLIGHT_MS = 600;

/** Chip stacks sliding between seats, bet spots and the pot. Purely decorative: it never blocks clicks. */
export function ChipFlights({ flights }: { readonly flights: readonly Flight[] }) {
  const speed = useSettings((s) => s.speed);
  const factor = SPEED_FACTOR[speed];
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-10">
      {flights.map((f) => (
        <motion.div
          key={f.id}
          className="absolute -translate-x-1/2 -translate-y-1/2"
          initial={{ left: `${String(f.from.left)}%`, top: `${String(f.from.top)}%`, opacity: 0 }}
          animate={{
            left: `${String(f.to.left)}%`,
            top: `${String(f.to.top)}%`,
            opacity: [0, 1, 1, 0],
          }}
          transition={{
            duration: (FLIGHT_MS * factor) / 1000,
            delay: (f.delay * factor) / 1000,
            ease: 'easeInOut',
          }}
        >
          <ChipStack amount={f.amount} maxDiscs={2} />
        </motion.div>
      ))}
    </div>
  );
}
