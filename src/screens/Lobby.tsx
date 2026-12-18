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
import { Button, Choice, GroupedSection, Icon, Row } from '../components/ui';
import type { Blinds } from '../engine/types';

export interface LobbyProps {
  readonly onPlay: (config: TableConfig) => void;
  readonly onRules: () => void;
}

/** Choose a game type, table size, stakes or buy-in, then sit down. */
export function Lobby({ onPlay, onRules }: LobbyProps) {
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
    <main className="mx-auto flex min-h-full w-full max-w-xl flex-col gap-6 px-4 pb-28 pt-8 sm:pt-12">
      <header className="space-y-1 px-1">
        <p className="text-caption font-semibold uppercase tracking-[0.2em] text-ink-secondary">
          Play money
        </p>
        <h1 className="text-large-title text-ink-primary">Royal Flush</h1>
      </header>

      <GroupedSection title="Game">
        <Row label="Format">
          <Choice<GameMode>
            label="Game type"
            options={['cash', 'sitAndGo']}
            value={mode}
            format={(m) => (m === 'cash' ? 'Cash' : 'Sit & Go')}
            onChange={setMode}
          />
        </Row>
        <Row label="Table">
          <Choice<TableSize>
            label="Table size"
            options={sizes}
            value={tableSize}
            format={sizeLabel}
            onChange={setSize}
          />
        </Row>
        {mode === 'cash' && (
          <>
            <Row label="Stakes">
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
            </Row>
            <Row label="Buy-in">
              <Choice<number>
                label="Buy-in"
                options={buyIns}
                value={chosenBuyIn}
                format={(b) => b.toLocaleString('en-US')}
                onChange={setBuyIn}
              />
            </Row>
          </>
        )}
      </GroupedSection>

      {mode === 'sitAndGo' && (
        <GroupedSection
          title="Tournament"
          footer={`Everyone starts with ${SNG_STARTING_STACK.toLocaleString('en-US')} chips. Entry is ${String(SNG_ENTRY_FEE)} chips, so the prize pool is ${prizePool(tableSize).toLocaleString('en-US')}. Blinds rise every ${String(SNG_LEVEL_MS / 60_000)} minutes. The top three are paid 50%, 30% and 20%.`}
        >
          <Row label="Prize pool" description="Shared by the top three">
            <span className="chip-amount text-headline text-gold-base">
              {prizePool(tableSize).toLocaleString('en-US')}
            </span>
          </Row>
        </GroupedSection>
      )}

      <Button size="lg" className="w-full" onClick={sit}>
        {mode === 'cash' ? 'Sit down' : 'Register'}
      </Button>

      <GroupedSection title="Reference">
        <button
          type="button"
          onClick={onRules}
          className="flex min-h-11 w-full items-center justify-between gap-4 px-4 py-2.5 text-left text-body text-ink-primary hover:bg-white/[0.03]"
        >
          Hand rankings
          <Icon name="chevron" size={18} className="text-ink-secondary" />
        </button>
      </GroupedSection>
    </main>
  );
}
