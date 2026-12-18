import { useState } from 'react';
import { HandReplay } from '../components/hud/HandReplay';
import { PlayingCard } from '../components/cards/PlayingCard';
import { Button } from '../components/ui';
import { ACHIEVEMENTS } from '../stats/achievements';
import { percent } from '../stats/aggregate';
import type { HandRecord } from '../stats/history';
import { useProfile } from '../store/profile';

export interface StatsScreenProps {
  readonly onBack: () => void;
}

function signed(n: number): string {
  const text = Math.abs(n).toLocaleString('en-US');
  if (n > 0) return `+${text}`;
  if (n < 0) return `-${text}`;
  return '0';
}

function pctText(v: number | null): string {
  return v === null ? '—' : `${String(v)}%`;
}

function Tile({
  label,
  value,
  sub,
}: {
  readonly label: string;
  readonly value: string;
  readonly sub?: string;
}) {
  return (
    <div className="glass space-y-1 p-4">
      <p className="text-xs uppercase tracking-widest text-ink-secondary">{label}</p>
      <p className="text-2xl font-semibold text-gold-light">{value}</p>
      {sub && <p className="text-xs text-ink-muted">{sub}</p>}
    </div>
  );
}

function HistoryRow({
  record,
  onReplay,
}: {
  readonly record: HandRecord;
  readonly onReplay: () => void;
}) {
  const net = record.summary.net;
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-night-800/60 px-3 py-2">
      <div className="flex items-center gap-3">
        <span className="w-16 text-sm text-ink-secondary">#{record.handNumber.toString()}</span>
        <div className="flex gap-1">
          {record.summary.hole.map((c, i) => (
            <PlayingCard key={i} card={c} faceUp size="sm" />
          ))}
        </div>
        <span className="text-xs text-ink-muted">
          {record.mode === 'cash' ? 'Cash' : 'Sit & Go'} ·{' '}
          {record.summary.label ?? (record.summary.won ? 'won uncontested' : 'folded')}
        </span>
      </div>
      <div className="flex items-center gap-3">
        <span
          className={
            net >= 0 ? 'font-semibold text-status-success' : 'font-semibold text-status-danger'
          }
        >
          {signed(net)}
        </span>
        <Button variant="secondary" size="sm" onClick={onReplay}>
          Replay
        </Button>
      </div>
    </li>
  );
}

/** Progress so far: the dashboard tiles, achievements and a list of recent hands to replay. */
export function StatsScreen({ onBack }: StatsScreenProps) {
  const stats = useProfile((s) => s.stats);
  const history = useProfile((s) => s.history);
  const achievements = useProfile((s) => s.achievements);
  const [selected, setSelected] = useState<HandRecord | null>(null);
  const newest = [...history].reverse();

  return (
    <div className="mx-auto flex min-h-full w-full max-w-4xl flex-col gap-6 p-4 sm:p-6">
      <header className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={onBack}>
          ← Lobby
        </Button>
        <h1 className="text-2xl text-gold-light">Your stats</h1>
        <span className="w-16" aria-hidden />
      </header>

      {stats.hands === 0 ? (
        <p className="glass p-6 text-center text-ink-secondary">
          No hands yet. Sit down at a table and your results will appear here.
        </p>
      ) : (
        <>
          <section aria-label="Summary" className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Tile label="Hands" value={stats.hands.toLocaleString('en-US')} />
            <Tile
              label="Win rate"
              value={pctText(percent(stats.handsWon, stats.hands))}
              sub={`${stats.handsWon.toString()} won`}
            />
            <Tile label="Net chips" value={signed(stats.net)} />
            <Tile label="Biggest pot won" value={stats.biggestWin.toLocaleString('en-US')} />
            <Tile
              label="Voluntary play"
              value={pctText(percent(stats.vpipHands, stats.hands))}
              sub="hands you put money in"
            />
            <Tile label="Raised preflop" value={pctText(percent(stats.pfrHands, stats.hands))} />
            <Tile
              label="Showdown wins"
              value={pctText(percent(stats.showdownsWon, stats.showdowns))}
              sub={`${stats.showdownsWon.toString()} of ${stats.showdowns.toString()}`}
            />
            <Tile label="Best hand" value={stats.bestLabel ?? '—'} />
            <Tile
              label="Sit & Go"
              value={`${stats.sngFirst.toString()} wins`}
              sub={`${stats.sngPlayed.toString()} played · ${stats.sngTopThree.toString()} in the money`}
            />
          </section>
        </>
      )}

      <section aria-labelledby="achievements-heading" className="space-y-3">
        <h2 id="achievements-heading" className="text-lg text-gold-light">
          Achievements
        </h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {ACHIEVEMENTS.map((a) => {
            const at = achievements[a.id];
            return (
              <li
                key={a.id}
                className={
                  at === undefined ? 'glass p-3 opacity-50' : 'glass border-gold-base/50 p-3'
                }
              >
                <p className="font-semibold text-ink-primary">{a.title}</p>
                <p className="text-xs text-ink-secondary">{a.description}</p>
                <p className="text-xs text-gold-light">
                  {at === undefined
                    ? 'Locked'
                    : `Unlocked ${new Date(at).toLocaleDateString('en-GB')}`}
                </p>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="history-heading" className="space-y-3">
        <h2 id="history-heading" className="text-lg text-gold-light">
          Recent hands
        </h2>
        {newest.length === 0 ? (
          <p className="text-sm text-ink-secondary">
            Hands you play will be listed here, newest first.
          </p>
        ) : (
          <ul className="max-h-[60vh] space-y-2 overflow-y-auto pr-1">
            {newest.map((r) => (
              <HistoryRow
                key={r.id}
                record={r}
                onReplay={() => {
                  setSelected(r);
                }}
              />
            ))}
          </ul>
        )}
      </section>

      {selected && (
        <HandReplay
          key={selected.id}
          record={selected}
          onClose={() => {
            setSelected(null);
          }}
        />
      )}
    </div>
  );
}
