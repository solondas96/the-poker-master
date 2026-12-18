import { BOT_ROSTER } from '../bots/personalities';
import { createGame, gameReducer } from '../engine/reducer';
import { createSecureSeed } from '../engine/rng';
import type { GameState } from '../engine/types';

/** Seat the human plays from. Phase 5 turns this into a live game. */
export const HERO_SEAT = 0;

/** Deals one hand at a six-handed table. The button moves on each deal. */
export function dealPreviewHand(dealNumber: number): GameState {
  const players = [
    { id: 'hero', name: 'You', stack: 1000 },
    ...BOT_ROSTER.slice(0, 5).map((b) => ({ id: b.name, name: b.name, stack: 1000 })),
  ];
  const game = createGame(players, { small: 5, big: 10 }, dealNumber % players.length);
  return gameReducer(game, { type: 'START_HAND', seed: createSecureSeed() });
}
