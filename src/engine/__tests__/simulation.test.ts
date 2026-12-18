import { describe, expect, it } from 'vitest';
import { legalActions } from '../betting';
import { createRng } from '../rng';
import { createGame, gameReducer, potTotal } from '../reducer';
import type { Action, GameState } from '../types';

/**
 * Random legal play over many hands. This checks the engine's invariants, not play strength.
 * Bot-vs-bot play arrives in phase 3.
 */

function pickAction(state: GameState, seat: number, rand: () => number): Action | null {
  const legal = legalActions(state, seat);
  if (!legal) return null;
  const r = rand();
  if (legal.canCheck && r < 0.45) return { type: 'check' };
  if (legal.canCall && r < 0.6) return { type: 'call' };
  if (r < 0.66 && legal.toCall > 0) return { type: 'fold' };
  if (r < 0.72) return { type: 'allIn' };
  if (legal.canBet && r < 0.85) {
    const span = legal.maxTo - legal.minTo;
    const to = legal.minTo + Math.floor(rand() * Math.max(1, span));
    return { type: 'bet', to: Math.min(to, legal.maxTo) };
  }
  if (legal.canRaise && r < 0.92) {
    const span = legal.maxTo - legal.minTo;
    const to = legal.minTo + Math.floor(rand() * Math.max(1, span));
    return { type: 'raise', to: Math.min(to, legal.maxTo) };
  }
  if (legal.canCheck) return { type: 'check' };
  if (legal.canCall) return { type: 'call' };
  return { type: 'fold' };
}

function chipsIn(state: GameState): number {
  const stacks = state.players.reduce((sum, p) => sum + p.stack, 0);
  return stacks + (state.hand ? potTotal(state.hand) : 0);
}

function runHands(hands: number, seed: string): { hands: number; invariantErrors: string[] } {
  const rand = createRng(seed);
  const errors: string[] = [];
  let game = createGame(
    [0, 1, 2, 3, 4, 5].map((i) => ({ id: `p${String(i)}`, name: `P${String(i)}`, stack: 1000 })),
    { small: 5, big: 10 },
    0,
  );
  const initialTotal = chipsIn(game);
  let minted = 0; // chips added when a busted seat is topped up
  let played = 0;

  for (let h = 0; h < hands; h++) {
    // Top up busted seats so the table keeps playing. Minted chips are tracked explicitly.
    game = {
      ...game,
      players: game.players.map((p) => {
        if (p.stack > 0) return p;
        minted += 1000;
        return { ...p, stack: 1000 };
      }),
    };
    const expected = initialTotal + minted;

    game = gameReducer(game, { type: 'START_HAND', seed: `${seed}-${String(h)}` });
    if (game.hand?.status !== 'betting') continue;
    played++;

    let guard = 0;
    while (game.hand?.status === 'betting') {
      if (++guard > 500) {
        errors.push(`hand ${String(h)} did not terminate`);
        break;
      }
      const seat = game.hand.toAct;
      if (seat === null) {
        errors.push(`hand ${String(h)} betting with no one to act`);
        break;
      }
      const action = pickAction(game, seat, rand);
      if (!action) {
        errors.push(`hand ${String(h)} no action for seat ${String(seat)}`);
        break;
      }
      game = gameReducer(game, { type: 'PLAYER_ACTION', seat, action });
    }

    if (game.players.some((p) => p.stack < 0)) errors.push(`hand ${String(h)} negative stack`);
    if (chipsIn(game) !== expected) {
      errors.push(
        `hand ${String(h)} chips changed: ${String(chipsIn(game))} vs ${String(expected)}`,
      );
      break;
    }
    if (game.hand?.status === 'complete' && game.hand.toAct !== null) {
      errors.push(`hand ${String(h)} complete with a pending actor`);
    }
  }
  return { hands: played, invariantErrors: errors.slice(0, 5) };
}

describe('engine simulation (random legal play)', () => {
  it('keeps chips conserved and never reaches an illegal state over 2,000 hands', () => {
    const result = runHands(2000, 'sim-small');
    expect(result.invariantErrors).toEqual([]);
    expect(result.hands).toBeGreaterThan(1500);
  }, 60_000);

  it('keeps chips conserved over 100,000 hands', () => {
    const result = runHands(100_000, 'sim-100k');
    expect(result.invariantErrors).toEqual([]);
    expect(result.hands).toBeGreaterThan(90_000);
  }, 600_000);
});
