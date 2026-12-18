import { addHand, addSng, EMPTY_STATS, type Stats } from './aggregate';
import { newlyUnlocked } from './achievements';
import { addToHistory, type HandRecord } from './history';
import { isRecord } from '../persistence/storage';

/** Everything saved for the player's progress. */
export interface ProfileData {
  readonly stats: Stats;
  readonly history: readonly HandRecord[];
  /** Unlock time in ms, by achievement id. */
  readonly achievements: Readonly<Record<string, number>>;
}

export const EMPTY_PROFILE: ProfileData = { stats: EMPTY_STATS, history: [], achievements: {} };

function unlockAll(stats: Stats, achievements: ProfileData['achievements'], at: number) {
  const fresh = newlyUnlocked(stats, achievements);
  return { ...achievements, ...Object.fromEntries(fresh.map((id) => [id, at])) };
}

export function applyHand(p: ProfileData, record: HandRecord): ProfileData {
  const stats = addHand(p.stats, record.summary);
  return {
    stats,
    history: addToHistory(p.history, record),
    achievements: unlockAll(stats, p.achievements, record.at),
  };
}

export function applySng(p: ProfileData, place: number, prize: number, at: number): ProfileData {
  const stats = addSng(p.stats, place, prize);
  return { ...p, stats, achievements: unlockAll(stats, p.achievements, at) };
}

/** Checks a saved profile's shape. Anything that does not fit is discarded rather than loaded. */
export function isProfileData(v: unknown): boolean {
  return (
    isRecord(v) &&
    isRecord(v.stats) &&
    typeof v.stats.hands === 'number' &&
    Array.isArray(v.history) &&
    isRecord(v.achievements)
  );
}
