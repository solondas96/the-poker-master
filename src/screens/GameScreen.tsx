import { useEffect, useState } from 'react';
import { Coach } from '../components/tutorial/Coach';
import { HandRankings } from '../components/rankings/HandRankings';
import { EquityBars, type EquityEntry } from '../components/table/EquityBars';
import { useBoardReveal } from '../hooks/useBoardReveal';
import { useLiveEquity } from '../hooks/useLiveEquity';
import type { Lesson } from '../tutorial/lessons';
import { ActionBar } from '../components/controls/ActionBar';
import { TableEffects } from '../components/effects/TableEffects';
import { ActionTimer } from '../components/hud/ActionTimer';
import { HandResult } from '../components/hud/HandResult';
import { Table } from '../components/table';
import { Button } from '../components/ui';
import { useAutoNextHand } from '../hooks/useAutoNextHand';
import { useTableAudio } from '../hooks/useTableAudio';
import { useBotDriver } from '../hooks/useBotDriver';
import { useHeroTurn } from '../hooks/useHeroTurn';
import { MatchEnd } from '../components/hud/MatchEnd';
import { describeTable } from '../modes/config';
import { speakerOf, summarizeResult } from '../store/announce';
import { HERO_SEAT, useGameStore } from '../store/game';
import { type GameSpeed, useSettings } from '../store/settings';

const SPEEDS: readonly { readonly key: GameSpeed; readonly label: string }[] = [
  { key: 'normal', label: 'Normal' },
  { key: 'fast', label: 'Fast' },
  { key: 'turbo', label: 'Turbo' },
];

export interface GameScreenProps {
  readonly onBack: () => void;
  /** Set when this screen is a tutorial lesson rather than a normal game. */
  readonly lesson?: Lesson;
  readonly isLastLesson?: boolean;
  readonly onNextLesson?: () => void;
}

/** A live game against the bots: the table, the hero's controls, the timer and the log. */
export function GameScreen({
  onBack,
  lesson,
  isLastLesson = false,
  onNextLesson,
}: GameScreenProps) {
  const game = useGameStore((s) => s.game);
  const heroDeadline = useGameStore((s) => s.heroDeadline);
  const log = useGameStore((s) => s.log);
  const startHand = useGameStore((s) => s.startHand);
  const heroTimeout = useGameStore((s) => s.heroTimeout);
  const rebuy = useGameStore((s) => s.rebuy);
  const config = useGameStore((s) => s.config);
  const match = useGameStore((s) => s.match);
  const setupTable = useGameStore((s) => s.setupTable);
  const speed = useSettings((s) => s.speed);
  const setSpeed = useSettings((s) => s.setSpeed);

  useBotDriver();
  useHeroTurn();
  useAutoNextHand(lesson === undefined);
  useTableAudio();

  const [rankingsOpen, setRankingsOpen] = useState(false);

  useEffect(() => {
    startHand(lesson?.seed);
  }, [startHand, lesson]);

  const hand = game.hand;
  const boardTarget = hand?.board.length ?? 0;
  const visibleBoard = useBoardReveal(boardTarget);
  const revealDone = visibleBoard >= boardTarget;
  const equity = useLiveEquity(hand, visibleBoard);
  const equityEntries: EquityEntry[] = equity
    ? [...equity].map(([seat, share]) => ({
        seat,
        share,
        name: game.players[seat]?.name ?? '',
        isHero: seat === HERO_SEAT,
      }))
    : [];
  const speaker = speakerOf(game.players, HERO_SEAT);
  const heroStack = game.players[HERO_SEAT]?.stack ?? 0;
  const recent = log.slice(-3);

  return (
    <div className="flex min-h-full flex-col gap-4 p-3 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={onBack}>
          {lesson ? 'Exit tutorial' : '← Lobby'}
        </Button>
        <div className="text-center">
          <h1 className="text-2xl text-gold-light">Royal Flush</h1>
          <p className="text-xs text-ink-secondary">{describeTable(config)}</p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setRankingsOpen(true);
          }}
        >
          Rankings
        </Button>
        <div role="group" aria-label="Game speed" className="flex gap-1">
          {SPEEDS.map((s) => (
            <button
              key={s.key}
              type="button"
              aria-pressed={speed === s.key}
              onClick={() => {
                setSpeed(s.key);
              }}
              className={
                speed === s.key
                  ? 'rounded-pill bg-gold-base/25 px-3 py-1 text-xs font-semibold text-gold-light'
                  : 'rounded-pill px-3 py-1 text-xs font-semibold text-ink-secondary hover:text-ink-primary'
              }
            >
              {s.label}
            </button>
          ))}
        </div>
      </header>

      <Table state={game} heroSeat={HERO_SEAT} visibleBoard={visibleBoard} />

      {equityEntries.length > 0 && <EquityBars entries={equityEntries} />}

      {lesson && <Coach title={lesson.title} intro={lesson.intro} advice={lesson.advice(game)} />}

      <div
        aria-live="polite"
        className="mx-auto min-h-[2.5rem] max-w-xl text-center text-sm text-ink-secondary"
      >
        {recent.map((line, i) => (
          <p
            key={`${String(i)}-${line}`}
            className={i === recent.length - 1 ? 'text-ink-primary' : 'opacity-60'}
          >
            {line}
          </p>
        ))}
      </div>

      {hand?.status === 'complete' && revealDone && (
        <HandResult
          hand={hand}
          lines={summarizeResult(hand, speaker)}
          heroBusted={heroStack === 0 && config.mode === 'cash'}
          onRebuy={rebuy}
          rebuyAmount={config.buyIn}
        />
      )}

      {lesson && hand?.status === 'complete' && revealDone && onNextLesson && (
        <div className="flex justify-center">
          <Button onClick={onNextLesson}>{isLastLesson ? 'Finish tutorial' : 'Next lesson'}</Button>
        </div>
      )}

      <ActionTimer deadline={heroDeadline} onExpire={heroTimeout} />
      <ActionBar />
      <TableEffects />
      <HandRankings
        open={rankingsOpen}
        onClose={() => {
          setRankingsOpen(false);
        }}
      />

      {match.over && match.place !== null && (
        <MatchEnd
          open
          place={match.place}
          size={config.size}
          onLobby={onBack}
          onAgain={() => {
            setupTable(config);
            startHand();
          }}
        />
      )}
    </div>
  );
}
