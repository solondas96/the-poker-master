import { beforeEach, describe, expect, it } from 'vitest';
import { legalActions } from '../../engine/betting';
import { DEFAULT_CASH } from '../../modes/config';
import { HERO_SEAT, useGameStore } from '../game';
import { startRecorder } from '../recorder';
import { useProfile } from '../profile';

/** Plays the hero by checking or calling, and the bots the same way, until the hand is over. */
function playHandToEnd(): void {
  for (let i = 0; i < 300; i++) {
    const { game } = useGameStore.getState();
    const hand = game.hand;
    if (!hand || hand.status !== 'betting' || hand.toAct === null) return;
    const seat = hand.toAct;
    const legal = legalActions(game, seat);
    if (!legal) return;
    const action = legal.canCheck ? { type: 'check' as const } : { type: 'call' as const };
    useGameStore.getState().dispatch({ type: 'PLAYER_ACTION', seat, action });
  }
}

describe('recorder', () => {
  let stop: () => void = () => undefined;

  beforeEach(() => {
    stop();
    useProfile.getState().reset();
    useGameStore.getState().setupTable({ ...DEFAULT_CASH, size: 2 });
    stop = startRecorder();
  });

  it('records a finished hand the hero played, with its net result', () => {
    const before = useGameStore.getState().game.players[HERO_SEAT]?.stack ?? 0;
    useGameStore.getState().startHand();
    playHandToEnd();

    const { history, stats } = useProfile.getState();
    expect(history).toHaveLength(1);
    expect(stats.hands).toBe(1);
    const after = useGameStore.getState().game.players[HERO_SEAT]?.stack ?? 0;
    expect(history[0]?.summary.net).toBe(after - before);
    expect(history[0]?.events.length).toBeGreaterThan(0);
  });

  it('does not record the same hand twice', () => {
    useGameStore.getState().startHand();
    playHandToEnd();
    useGameStore
      .getState()
      .dispatch({ type: 'PLAYER_ACTION', seat: HERO_SEAT, action: { type: 'fold' } });
    expect(useProfile.getState().history).toHaveLength(1);
  });
});
