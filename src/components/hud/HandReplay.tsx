import { useState } from 'react';
import { describeEvents, speakerOf } from '../../store/announce';
import { PlayingCard } from '../cards/PlayingCard';
import type { HandRecord } from '../../stats/history';
import { Button, Modal } from '../ui';

export interface HandReplayProps {
  readonly record: HandRecord;
  readonly onClose: () => void;
}

/** Steps through a stored hand one event at a time, showing the hero's cards and the board so far. */
/** The caller keys this by hand id, so each hand opens at its first event. */
export function HandReplay({ record, onClose }: HandReplayProps) {
  const total = record.events.length;
  const [step, setStep] = useState(0);

  const events = record.events.slice(0, step);
  const speaker = speakerOf(record.players, 0);
  const lines = describeEvents(events, speaker);
  const board = events.flatMap((e) => (e.kind === 'street' ? [...e.cards] : []));

  return (
    <Modal open onClose={onClose} title={`Hand ${record.handNumber.toString()} replay`}>
      <div className="space-y-4">
        <div className="flex flex-wrap items-end justify-center gap-6">
          <div className="space-y-1 text-center">
            <p className="text-xs uppercase tracking-widest text-ink-secondary">Your cards</p>
            <div className="flex gap-1">
              {record.summary.hole.map((c, i) => (
                <PlayingCard key={i} card={c} faceUp size="sm" />
              ))}
            </div>
          </div>
          <div className="space-y-1 text-center">
            <p className="text-xs uppercase tracking-widest text-ink-secondary">Board</p>
            <div className="flex min-h-[3.5rem] gap-1">
              {board.map((c, i) => (
                <PlayingCard key={i} card={c} faceUp size="sm" />
              ))}
            </div>
          </div>
        </div>

        <div className="min-h-[7rem] space-y-1 rounded-xl bg-night-800/60 p-3 text-sm">
          {lines.length === 0 ? (
            <p className="text-ink-muted">Press Next to start the hand.</p>
          ) : (
            lines.slice(-6).map((line, i, arr) => (
              <p
                key={`${String(i)}-${line}`}
                className={i === arr.length - 1 ? 'text-ink-primary' : 'opacity-60'}
              >
                {line}
              </p>
            ))
          )}
        </div>

        <div className="flex items-center justify-between gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setStep(0);
            }}
            disabled={step === 0}
          >
            Start
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setStep((s) => Math.max(0, s - 1));
            }}
            disabled={step === 0}
          >
            Back
          </Button>
          <span className="text-xs text-ink-secondary">
            {String(step)} / {String(total)}
          </span>
          <Button
            size="sm"
            onClick={() => {
              setStep((s) => Math.min(total, s + 1));
            }}
            disabled={step >= total}
          >
            Next
          </Button>
        </div>
      </div>
    </Modal>
  );
}
