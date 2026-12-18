import { HAND_RANKINGS } from '../../content/rankings';
import { parseCard } from '../../engine/cards';
import { PlayingCard } from '../cards/PlayingCard';
import { Button, Modal } from '../ui';

export interface HandRankingsProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

/** Cheat sheet: every hand from best to worst, with an example of each. */
export function HandRankings({ open, onClose }: HandRankingsProps) {
  return (
    <Modal open={open} onClose={onClose} title="Hand rankings">
      <ol className="space-y-3">
        {HAND_RANKINGS.map((h, i) => (
          <li key={h.name} className="flex flex-wrap items-center gap-3">
            <span className="w-6 text-right text-sm text-ink-muted">{String(i + 1)}</span>
            <div className="flex gap-0.5" aria-hidden>
              {h.example.map((c) => (
                <PlayingCard key={c} card={parseCard(c)} faceUp size="sm" />
              ))}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-ink-primary">{h.name}</p>
              <p className="text-xs text-ink-secondary">{h.meaning}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="mt-6 flex justify-end">
        <Button variant="ghost" onClick={onClose}>
          Close
        </Button>
      </div>
    </Modal>
  );
}
