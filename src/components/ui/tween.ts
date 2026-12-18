/** Eased value between two numbers. progress is 0 at the start and 1 at the end. */
export function tweenValue(from: number, to: number, progress: number): number {
  const t = Math.min(1, Math.max(0, progress));
  const eased = 1 - Math.pow(1 - t, 3);
  return Math.round(from + (to - from) * eased);
}
