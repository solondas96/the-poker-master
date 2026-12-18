import { useEffect } from 'react';
import { botDecision, needsEquity } from '../bots';
import { equitySource } from '../bots/equityProvider';
import { HERO_SEAT, turnKeyOf, useGameStore } from '../store/game';
import { SPEED_FACTOR, useSettings } from '../store/settings';

/**
 * Plays the bots. When it is a bot's turn, this estimates equity if the decision needs it, waits
 * for the bot's thinking time, and then sends the action to the engine.
 *
 * Every step checks that the decision point is still current. A bot never acts on a stale state.
 */
export function useBotDriver(): void {
  const turnKey = useGameStore((s) => turnKeyOf(s.game));
  const toAct = useGameStore((s) => s.game.hand?.toAct ?? null);

  useEffect(() => {
    if (toAct === null || toAct === HERO_SEAT) return;
    const ctx = useGameStore.getState().botContexts[toAct];
    if (!ctx) return;

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const current = () => useGameStore.getState().game;

    const run = async () => {
      const game = current();
      const hand = game.hand;
      if (!hand || turnKeyOf(game) !== turnKey) return;

      const seat = toAct;
      const seed = `${hand.seed}:${String(hand.inputs.length)}:${String(seat)}`;
      const equity = needsEquity(game, seat, ctx)
        ? await equitySource.estimate({
            hole: hand.seats[seat]?.hole ?? [],
            board: hand.board,
            opponents: Math.max(
              1,
              hand.seats.filter((s, i) => s.inHand && !s.folded && i !== seat).length,
            ),
            seed: `${seed}:eq`,
          })
        : null;
      if (cancelled) return;

      const fresh = current();
      if (turnKeyOf(fresh) !== turnKey) return;
      const decision = botDecision(fresh, seat, ctx, equity);
      if (!decision) return;

      const wait = decision.delayMs * SPEED_FACTOR[useSettings.getState().speed];
      timer = setTimeout(() => {
        if (cancelled) return;
        if (turnKeyOf(current()) !== turnKey) return;
        useGameStore.getState().dispatch({ type: 'PLAYER_ACTION', seat, action: decision.action });
      }, wait);
    };

    void run();
    return () => {
      cancelled = true;
      if (timer !== undefined) clearTimeout(timer);
    };
  }, [turnKey, toAct]);
}
