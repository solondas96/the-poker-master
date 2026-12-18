import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { tweenValue } from './tween';

export interface AnimatedNumberProps {
  readonly value: number;
  readonly format?: (n: number) => string;
  readonly duration?: number;
  readonly className?: string;
}

/** Counts from the old value to the new one, so chip stacks visibly rise and fall. Jumps straight there under reduced motion. */
export function AnimatedNumber({
  value,
  format = (n) => n.toLocaleString('en-US'),
  duration = 500,
  className,
}: AnimatedNumberProps) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(value);
  const shownRef = useRef(value);

  useEffect(() => {
    const from = shownRef.current;
    if (from === value) return;
    if (reduced) {
      shownRef.current = value;
      setShown(value);
      return;
    }
    const start = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const progress = (now - start) / duration;
      const next = tweenValue(from, value, progress);
      shownRef.current = next;
      setShown(next);
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [value, duration, reduced]);

  return <span className={className}>{format(shown)}</span>;
}
