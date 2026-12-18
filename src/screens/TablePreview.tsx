import { useState } from 'react';
import { Table } from '../components/table';
import { Button, Toggle } from '../components/ui';
import { dealPreviewHand, HERO_SEAT } from './preview';
import type { GameState } from '../engine/types';

export interface TablePreviewProps {
  readonly onBack: () => void;
}

/** A static table showing the engine's state: deal a hand, flip cards, check the layout. */
export function TablePreview({ onBack }: TablePreviewProps) {
  const [deal, setDeal] = useState(0);
  const [state, setState] = useState<GameState>(() => dealPreviewHand(0));
  const [revealAll, setRevealAll] = useState(false);

  const newHand = () => {
    const next = deal + 1;
    setDeal(next);
    setState(dealPreviewHand(next));
  };

  return (
    <div className="flex h-full flex-col gap-4 p-4 sm:p-6">
      <header className="flex items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={onBack}>
          ← Back
        </Button>
        <h1 className="text-2xl text-gold-light">Table preview</h1>
        <span className="w-16" aria-hidden />
      </header>

      <div className="flex-1 overflow-auto">
        <Table state={state} heroSeat={HERO_SEAT} revealAll={revealAll} />
      </div>

      <div className="flex flex-wrap items-center justify-center gap-4">
        <Button onClick={newHand}>Deal new hand</Button>
        <div className="glass flex items-center gap-3 px-4 py-2">
          <span className="text-sm text-ink-secondary">Reveal all</span>
          <Toggle label="Reveal all cards" checked={revealAll} onChange={setRevealAll} />
        </div>
      </div>
    </div>
  );
}
