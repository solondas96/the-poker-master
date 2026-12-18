import { useState } from 'react';
import { HandReplay } from '../components/hud/HandReplay';
import { PlayingCard } from '../components/cards/PlayingCard';
import { Button, GroupedSection, Icon, Row } from '../components/ui';
import { ACHIEVEMENTS } from '../stats/achievements';
import { percent } from '../stats/aggregate';
import type { HandRecord } from '../stats/history';
import { useProfile } from '../store/profile';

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
    <div className="space-y-1 rounded-lg bg-night-800 p-4">
      <p className="text-footnote text-ink-secondary">{label}</p>
      <p className="text-title2 text-ink-primary">{value}</p>
      {sub && <p className="text-caption text-ink-muted">{sub}</p>}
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
  const outcome = record.summary.label ?? (record.summary.won ? 'Won uncontested' : 'Folded');
  return (
    <Row
      label={`Hand ${record.handNumber.toString()} · ${outcome}`}
      description={record.mode === 'cash' ? 'Cash game' : 'Sit & Go'}
    >
      <div className="flex items-center gap-3">
        <div className="flex gap-0.5" aria-hidden>
          {record.summary.hole.map((c, i) => (
            <PlayingCard key={i} card={c} faceUp size="sm" />
          ))}
        </div>
        <span
          className={
            net >= 0
              ? 'chip-amount w-14 text-right text-subhead text-status-success'
              : 'chip-amount w-14 text-right text-subhead text-status-danger'
          }
        >
          {signed(net)}
        </span>
        <Button variant="secondary" size="sm" onClick={onReplay}>
          Replay
        </Button>
      </div>
    </Row>
  );
}

/** Progress so far: summary tiles, achievements and recent hands to replay. */
export function StatsScreen() {
  const stats = useProfile((s) => s.stats);
  const history = useProfile((s) => s.history);
  const achievements = useProfile((s) => s.achievements);
  const [selected, setSelected] = useState<HandRecord | null>(null);
  const newest = [...history].reverse();

  return (
    <main className="mx-auto flex min-h-full w-full max-w-xl flex-col gap-6 px-4 pb-28 pt-8 sm:pt-12">
      <h1 className="px-1 text-large-title text-ink-primary">Stats</h1>

      {stats.hands === 0 ? (
        <p className="rounded-lg bg-night-800 p-6 text-center text-callout text-ink-secondary">
          No hands yet. Sit down at a table and your results will appear here.
        </p>
      ) : (
        <section aria-label="Summary" className="grid grid-cols-2 gap-3">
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
            sub="Hands you put money in"
          />
          <Tile label="Raised preflop" value={pctText(percent(stats.pfrHands, stats.hands))} />
          <Tile
            label="Showdown wins"
            value={pctText(percent(stats.showdownsWon, stats.showdowns))}
            sub={`${stats.showdownsWon.toString()} of ${stats.showdowns.toString()}`}
          />
          <Tile label="Best hand" value={stats.bestLabel ?? '—'} />
          <div className="col-span-2">
            <Tile
              label="Sit & Go"
              value={`${stats.sngFirst.toString()} ${stats.sngFirst === 1 ? 'win' : 'wins'}`}
              sub={`${stats.sngPlayed.toString()} played · ${stats.sngTopThree.toString()} in the money`}
            />
          </div>
        </section>
      )}

      <GroupedSection title="Achievements">
        {ACHIEVEMENTS.map((a) => {
          const at = achievements[a.id];
          const unlocked = at !== undefined;
          return (
            <div key={a.id} className="flex min-h-11 items-center gap-3 px-4 py-2.5">
              <span
                aria-hidden
                className={
                  unlocked
                    ? 'flex h-7 w-7 items-center justify-center rounded-pill bg-gold-base text-night-900'
                    : 'flex h-7 w-7 items-center justify-center rounded-pill bg-night-600 text-ink-muted'
                }
              >
                <Icon name="rankings" size={14} />
              </span>
              <div className="min-w-0 flex-1">
                <p
                  className={
                    unlocked ? 'text-body text-ink-primary' : 'text-body text-ink-secondary'
                  }
                >
                  {a.title}
                </p>
                <p className="text-footnote text-ink-secondary">{a.description}</p>
              </div>
              <span className="text-footnote text-ink-muted">
                {unlocked ? new Date(at).toLocaleDateString('en-GB') : 'Locked'}
              </span>
            </div>
          );
        })}
      </GroupedSection>

      <GroupedSection
        title="Recent hands"
        footer={
          newest.length === 0 ? 'Hands you play will be listed here, newest first.' : undefined
        }
      >
        {newest.slice(0, 50).map((r) => (
          <HistoryRow
            key={r.id}
            record={r}
            onReplay={() => {
              setSelected(r);
            }}
          />
        ))}
      </GroupedSection>

      {selected && (
        <HandReplay
          key={selected.id}
          record={selected}
          onClose={() => {
            setSelected(null);
          }}
        />
      )}
    </main>
  );
}
