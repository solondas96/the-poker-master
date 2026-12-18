import { payoutFor } from '../modes/blinds';
import { makeRecord } from '../stats/record';
import type { GameState } from '../engine/types';
import { useGameStore } from './game';
import { useProfile } from './profile';

/**
 * Watches the game and writes each finished hand, and each finished Sit & Go, into the profile.
 * It works from state changes alone, so the game logic stays free of storage code.
 * Returns a function that stops watching.
 */
export function startRecorder(): () => void {
  let tracked: { handNumber: number; start: GameState } | null = null;
  let nextId = Date.now();

  return useGameStore.subscribe((state, prev) => {
    const hand = state.game.hand;
    const prevHand = prev.game.hand;

    // A hand has just been dealt: remember the table as it was before the deal.
    if (hand && hand.status === 'betting' && prevHand?.handNumber !== hand.handNumber) {
      tracked = { handNumber: hand.handNumber, start: prev.game };
    }

    // A tracked hand has just finished: record it.
    if (
      tracked &&
      hand?.status === 'complete' &&
      hand.handNumber === tracked.handNumber &&
      prevHand?.status === 'betting'
    ) {
      const record = makeRecord(tracked.start, state.game, state.config.mode, Date.now(), nextId++);
      tracked = null;
      if (record) useProfile.getState().recordHand(record);
    }

    // A Sit & Go has just ended with the hero's place known.
    if (state.match.over && !prev.match.over && state.config.mode === 'sitAndGo') {
      const place = state.match.place;
      if (place !== null) {
        useProfile.getState().recordSng(place, payoutFor(place, state.config.size));
      }
    }
  });
}
