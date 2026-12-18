import { useEffect } from 'react';
import { audio } from '../audio/engine';
import { cuesForEvents } from '../audio/cues';
import { HERO_SEAT, useGameStore } from '../store/game';
import { useSettings } from '../store/settings';
import type { HandEvent } from '../engine/types';

/** Short vibration for the player's own actions and for winning. Ignored where unsupported. */
export function vibrate(pattern: number | number[]): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Some browsers refuse vibration outside a user gesture. That is fine.
  }
}

/** Haptic pattern for the events in one batch, or null if none apply. */
export function hapticFor(events: readonly HandEvent[]): number | number[] | null {
  for (const e of events) {
    if (e.kind === 'award' && e.seat === HERO_SEAT) return [30, 60, 30];
  }
  for (const e of events) {
    if (e.kind === 'action' && e.seat === HERO_SEAT) return 12;
  }
  return null;
}

/**
 * Plays sounds and haptics for each new batch of events. It listens only to the batch, so it
 * never replays old events.
 */
export function useTableAudio(): void {
  const batchId = useGameStore((s) => s.batch.id);

  useEffect(() => {
    const { batch } = useGameStore.getState();
    const { sfxOn, haptics } = useSettings.getState();
    if (batch.id === 0) return;
    if (sfxOn) for (const cue of cuesForEvents(batch.events)) audio().play(cue);
    if (haptics) {
      const pattern = hapticFor(batch.events);
      if (pattern !== null) vibrate(pattern);
    }
  }, [batchId]);

  const sfxVolume = useSettings((s) => s.sfxVolume);
  const sfxOn = useSettings((s) => s.sfxOn);
  const musicOn = useSettings((s) => s.musicOn);

  useEffect(() => {
    audio().setSfxVolume(sfxOn ? sfxVolume : 0);
  }, [sfxOn, sfxVolume]);

  useEffect(() => {
    audio().setMusic(musicOn);
  }, [musicOn]);
}
