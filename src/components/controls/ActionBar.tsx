import { useEffect, useState } from 'react';
import { legalActions, type LegalActions } from '../../engine/betting';
import { potTotal } from '../../engine/reducer';
import { HERO_SEAT, turnKeyOf, useGameStore, type PreAction } from '../../store/game';
import { formatChips } from '../table/chips';
import { cn } from '../ui/cn';
import { amountToAction, clampTo, PRESET_LABEL, presetTarget, type PresetKey } from './betMath';

const PRESETS: readonly PresetKey[] = ['min', 'half', 'threeQuarter', 'pot', 'allIn'];

const PRE_ACTIONS: readonly {
  readonly key: PreAction;
  readonly label: string;
  readonly hint: string;
}[] = [
  { key: 'checkFold', label: 'Check/Fold', hint: 'Check if free, otherwise fold' },
  { key: 'callAny', label: 'Call Any', hint: 'Call whatever is owed, or check' },
  { key: 'check', label: 'Check', hint: 'Check when it is free' },
];

/** The hero's controls. Pre-action choices show all the time. The rest enable on the hero's turn. */
export function ActionBar() {
  const game = useGameStore((s) => s.game);
  const preAction = useGameStore((s) => s.preAction);
  const setPreAction = useGameStore((s) => s.setPreAction);
  const legal = legalActions(game, HERO_SEAT);
  const hand = game.hand;
  const actorName = hand?.toAct != null ? (game.players[hand.toAct]?.name ?? 'Opponent') : null;

  return (
    <section
      aria-label="Your actions"
      className="mx-auto w-full max-w-xl space-y-4 rounded-xl bg-night-800/90 p-4 shadow-panel backdrop-blur-2xl"
    >
      {legal && hand ? (
        <ActiveControls
          key={turnKeyOf(game)}
          legal={legal}
          potSize={potTotal(hand)}
          currentBet={hand.currentBet}
        />
      ) : (
        <p className="text-center text-subhead text-ink-secondary" aria-live="polite">
          {hand?.status === 'complete'
            ? 'Hand over. The next one is dealt shortly.'
            : actorName
              ? `Waiting for ${actorName}…`
              : 'Waiting for the next hand…'}
        </p>
      )}

      <div role="group" aria-label="Pre-action" className="flex flex-wrap justify-center gap-2">
        {PRE_ACTIONS.map((p) => {
          const on = preAction === p.key;
          return (
            <button
              key={p.key}
              type="button"
              aria-pressed={on}
              title={p.hint}
              onClick={() => {
                setPreAction(on ? null : p.key);
              }}
              className={cn(
                'rounded-pill px-3 py-1.5 text-footnote font-medium transition-colors',
                on
                  ? 'bg-gold-base/20 text-gold-light'
                  : 'bg-night-700 text-ink-secondary hover:text-ink-primary',
              )}
            >
              {p.label}
            </button>
          );
        })}
      </div>
    </section>
  );
}

interface ActiveProps {
  readonly legal: LegalActions;
  readonly potSize: number;
  readonly currentBet: number;
}

/** Controls for a live decision. Remounted for every decision, so the bet amount resets. */
function ActiveControls({ legal, potSize, currentBet }: ActiveProps) {
  const heroAct = useGameStore((s) => s.heroAct);
  const canRaise = legal.canBet || legal.canRaise;
  const sliderOpen = canRaise && legal.minTo <= legal.maxTo;
  const [amount, setAmount] = useState(() => clampTo(legal.minTo, legal));
  const to = clampTo(amount, legal);

  const submitRaise = () => {
    if (!canRaise) return;
    const action = amountToAction(to, legal, currentBet);
    if (action) heroAct(action);
  };
  const fold = () => {
    heroAct({ type: 'fold' });
  };
  const checkOrCall = () => {
    if (legal.canCheck) heroAct({ type: 'check' });
    else if (legal.canCall) heroAct({ type: 'call' });
  };
  const allIn = () => {
    heroAct({ type: 'allIn' });
  };

  // Keyboard: F fold, C check or call, R or Enter raise, A all-in.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLInputElement && e.target.type !== 'range';
      if (e.key === 'Enter' && canRaise) {
        e.preventDefault();
        submitRaise();
        return;
      }
      if (typing) return;
      const key = e.key.toLowerCase();
      if (key === 'f') fold();
      else if (key === 'c') checkOrCall();
      else if (key === 'r' && canRaise) submitRaise();
      else if (key === 'a' && legal.canAllIn) allIn();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
    // The handlers read the current decision, which is fixed for this mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [legal, to]);

  const callLabel = legal.canCheck ? 'Check' : `Call ${formatChips(legal.callAmount)}`;
  const raiseLabel = legal.canBet ? `Bet ${formatChips(to)}` : `Raise to ${formatChips(to)}`;
  const toCall = legal.toCall;
  const potOdds = toCall > 0 ? Math.round((toCall / (potSize + toCall)) * 100) : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-footnote text-ink-secondary">
        <span>
          To call <span className="chip-amount text-ink-primary">{formatChips(toCall)}</span>
        </span>
        {potOdds !== null && <span>Pot odds {String(potOdds)}%</span>}
        <span>
          Pot <span className="chip-amount text-gold-light">{formatChips(potSize)}</span>
        </span>
      </div>

      {sliderOpen && (
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <input
              type="range"
              aria-label="Bet amount"
              min={legal.minTo}
              max={legal.maxTo}
              step={1}
              value={to}
              onChange={(e) => {
                setAmount(Number(e.target.value));
              }}
              className="w-full accent-[#D4AF37]"
            />
            <input
              type="number"
              aria-label="Exact amount"
              inputMode="numeric"
              value={to}
              min={legal.minTo}
              max={legal.maxTo}
              onChange={(e) => {
                setAmount(Number(e.target.value));
              }}
              className="chip-amount w-32 bg-transparent text-right text-title2 text-ink-primary outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((key) => {
              const target = presetTarget(key, legal, currentBet, potSize);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setAmount(target);
                  }}
                  className="rounded-pill bg-night-700 px-3 py-1 text-footnote font-medium text-ink-primary hover:bg-night-600"
                >
                  {PRESET_LABEL[key]}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={fold}
          className="h-12 rounded-md bg-night-700 text-headline font-semibold text-status-danger transition-colors hover:bg-night-600"
        >
          Fold
        </button>
        <button
          type="button"
          onClick={checkOrCall}
          disabled={!legal.canCheck && !legal.canCall}
          className="h-12 rounded-md bg-night-700 text-headline font-semibold text-ink-primary transition-colors hover:bg-night-600 disabled:opacity-40"
        >
          {callLabel}
        </button>
        <button
          type="button"
          onClick={submitRaise}
          disabled={!canRaise}
          className="h-12 rounded-md bg-gold-base text-headline font-semibold text-night-900 transition-colors hover:brightness-110 disabled:opacity-40"
        >
          {canRaise ? raiseLabel : 'Raise'}
        </button>
      </div>
      {legal.canAllIn && (
        <p className="hidden text-center text-caption text-ink-muted md:block">
          Keys: F fold · C check/call · R raise · A all-in · Enter confirms
        </p>
      )}
    </div>
  );
}
