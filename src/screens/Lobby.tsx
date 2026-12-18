import { motion } from 'framer-motion';
import { useState } from 'react';
import { SNG_ENTRY_FEE, SNG_LEVEL_MS, prizePool } from '../modes/blinds';
import {
  CASH_SIZES,
  CASH_STAKES,
  SNG_SIZES,
  SNG_STARTING_STACK,
  buyInOptions,
  sizeLabel,
  type GameMode,
  type TableConfig,
  type TableSize,
} from '../modes/config';
import { Button } from '../components/ui';
import type { Blinds } from '../engine/types';

export interface LobbyProps {
  readonly onPlay: (config: TableConfig) => void;
  readonly onRules: () => void;
  readonly onStats: () => void;
}

interface ChoiceProps<T extends string | number> {
  readonly label: string;
  readonly options: readonly T[];
  readonly value: T;
  readonly format: (v: T) => string;
  readonly onChange: (v: T) => void;
}

/** A row of mutually exclusive choices. Each button announces whether it is pressed. */
function Choice<T extends string | number>({ label, options, value, format, onChange }: ChoiceProps<T>) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={String(o)}
          type="button"
          aria-pressed={o === value}
          onClick={() => {
            onChange(o);
          }}
          className={
            o === value
              ? 'rounded-pill border border-gold-base bg-gold-base/20 px-4 py-2 text-sm font-semibold text-gold-light'
              : 'rounded-pill border border-night-600 px-4 py-2 text-sm text-ink-secondary hover:text-ink-primary'
          }
        >
          {format(o)}
        </button>
      ))}
    </div>
  );
}

/** Choose a game type, table size, stakes or buy-in, then sit down. */
export function Lobby({ onPlay, onRules, onStats }: LobbyProps) {
  const [mode, setMode] = useState<GameMode>('cash');
  const [size, setSize] = useState<TableSize>(6);
  const [stakes, setStakes] = useState<Blinds>(CASH_STAKES[0] ?? { small: 5, big: 10 });
  const [buyIn, setBuyIn] = useState(1000);

  const sizes = mode === 'cash' ? CASH_SIZES : SNG_SIZES;
  const tableSize = sizes.includes(size) ? size : 6;
  const buyIns = buyInOptions(stakes);
  const chosenBuyIn = buyIns.includes(buyIn) ? buyIn : (buyIns[0] ?? 1000);

  const sit = () => {
    if (mode === 'sitAndGo') {
      onPlay({ mode, size: tableSize, buyIn: SNG_STARTING_STACK, blinds: stakes });
    } else {
      onPlay({ mode, size: tableSize, buyIn: chosenBuyIn, blinds: stakes });
    }
  };

  return (
    <main className="flex min-h-full flex-col items-center justify-center gap-6 p-6">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="text-center"
      >
        <p className="text-xs uppercase tracking-[0.4em] text-gold-base">Play-money hold&apos;em</p>
        <h1 className="mt-2 text-5xl font-bold text-gold-light sm:text-6xl">Royal Flush</h1>
      </motion.div>

      <section aria-labelledby="lobby-heading" className="glass w-full max-w-xl space-y-5 p-5">
        <h2 id="lobby-heading" className="sr-only">
          Choose your table
        </h2>

        <div className="space-y-2">
          <p className="text-xs uppercase tracking-widest text-ink-secondary">Game</p>
          <Choice<GameMode>
            label="Game type"
            options={['cash', 'sitAndGo']}
            value={mode}
            format={(m) => (m === 'cash' ? 'Cash game' : 'Sit & Go')}
            onChange={setMode}
          />
        </div>

        <div className="space-y-2">
          <p className="text-xs uppercase tracking-widest text-ink-secondary">Table</p>
          <Choice<TableSize>
            label="Table size"
            options={sizes}
            value={tableSize}
            format={sizeLabel}
            onChange={setSize}
          />
        </div>

        {mode === 'cash' ? (
          <>
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-widest text-ink-secondary">Stakes</p>
              <Choice<number>
                label="Stakes"
                options={CASH_STAKES.map((s) => s.big)}
                value={stakes.big}
                format={(big) => {
                  const s = CASH_STAKES.find((x) => x.big === big);
                  return s ? `${String(s.small)}/${String(s.big)}` : String(big);
                }}
                onChange={(big) => {
                  const s = CASH_STAKES.find((x) => x.big === big);
                  if (s) setStakes(s);
                }}
              />
            </div>
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-widest text-ink-secondary">Buy-in</p>
              <Choice<number>
                label="Buy-in"
                options={buyIns}
                value={chosenBuyIn}
                format={(b) => b.toLocaleString('en-US')}
                onChange={setBuyIn}
              />
            </div>
          </>
        ) : (
          <p className="text-sm text-ink-secondary">
            Everyone starts with {SNG_STARTING_STACK.toLocaleString('en-US')} chips. Entry is{' '}
            {String(SNG_ENTRY_FEE)} chips, so the prize pool is {prizePool(tableSize).toLocaleString('en-US')}.
            Blinds rise every {String(SNG_LEVEL_MS / 60_000)} minutes. The top three are paid 50%, 30% and
            20%. The match ends when you are out or one player is left.
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="flex gap-2">
            <Button variant="ghost" onClick={onRules}>
              Hand rankings
            </Button>
            <Button variant="ghost" onClick={onStats}>
              Your stats
            </Button>
          </div>
          <Button size="lg" onClick={sit}>
            {mode === 'cash' ? 'Sit down' : 'Register'}
          </Button>
        </div>
      </section>
    </main>
  );
}
