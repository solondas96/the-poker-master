import { motion } from 'framer-motion';

export interface EquityEntry {
  readonly seat: number;
  readonly name: string;
  /** Share of the pot, from 0 to 1. */
  readonly share: number;
  readonly isHero: boolean;
}

/** Chance to win for each all-in player, updated as the board runs out. */
export function EquityBars({ entries }: { readonly entries: readonly EquityEntry[] }) {
  return (
    <section aria-label="Chance to win" className="glass mx-auto w-full max-w-xl space-y-2 p-3">
      <p className="text-xs uppercase tracking-widest text-ink-secondary">All-in: chance to win</p>
      {entries.map((e) => {
        const pct = Math.round(e.share * 100);
        const name = e.isHero ? 'You' : e.name;
        return (
          <div key={e.seat} className="flex items-center gap-3 text-sm">
            <span className="w-20 truncate text-ink-primary">{name}</span>
            <div
              role="meter"
              aria-label={`${name} chance to win`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={pct}
              className="relative h-3 flex-1 overflow-hidden rounded-full bg-white/10"
            >
              <motion.div
                className="absolute inset-y-0 left-0 rounded-full bg-gold-base"
                animate={{ width: `${String(pct)}%` }}
                transition={{ duration: 0.4 }}
              />
            </div>
            <span className="chip-amount w-12 text-right text-gold-light">{String(pct)}%</span>
          </div>
        );
      })}
    </section>
  );
}
