import { useEffect, useRef, useState } from 'react';
import { HERO_TIME_MS } from '../../store/game';

export interface ActionTimerProps {
  /** When the turn expires, in epoch ms. Null hides the timer. */
  readonly deadline: number | null;
  readonly totalMs?: number;
  /** Called once when the time runs out. */
  readonly onExpire: () => void;
}

const RADIUS = 18;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** Countdown ring for the hero's turn. Turns red in the last five seconds. */
export function ActionTimer({ deadline, totalMs = HERO_TIME_MS, onExpire }: ActionTimerProps) {
  const [now, setNow] = useState(() => Date.now());
  const firedFor = useRef<number | null>(null);

  useEffect(() => {
    if (deadline === null) return;
    const tick = () => {
      setNow(Date.now());
    };
    tick();
    const id = setInterval(tick, 200);
    return () => {
      clearInterval(id);
    };
  }, [deadline]);

  const remaining = deadline === null ? 0 : Math.max(0, deadline - now);

  // Fire the expiry once per turn. Done in an effect, never during render.
  useEffect(() => {
    if (deadline !== null && remaining === 0 && firedFor.current !== deadline) {
      firedFor.current = deadline;
      onExpire();
    }
  }, [deadline, remaining, onExpire]);

  if (deadline === null) return null;
  const fraction = Math.min(1, remaining / totalMs);
  const seconds = Math.ceil(remaining / 1000);
  const urgent = remaining <= 5000;

  return (
    <div
      className="flex items-center justify-center gap-2"
      role="timer"
      aria-label={`${String(seconds)} seconds to act`}
    >
      <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden>
        <circle
          cx="22"
          cy="22"
          r={RADIUS}
          fill="none"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth="4"
        />
        <circle
          cx="22"
          cy="22"
          r={RADIUS}
          fill="none"
          stroke={urgent ? '#E5484D' : '#F5D67B'}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - fraction)}
          transform="rotate(-90 22 22)"
        />
      </svg>
      <span className="chip-amount text-sm text-ink-primary">{String(seconds)}s</span>
    </div>
  );
}
