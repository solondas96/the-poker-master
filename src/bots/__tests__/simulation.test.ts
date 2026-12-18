import { describe, expect, it } from 'vitest';
import { createRng } from '../../engine/rng';
import { createGame, gameReducer, potTotal } from '../../engine/reducer';
import type { GameState } from '../../engine/types';
import { BOT_ROSTER, PERSONALITIES } from '../personalities';
import { botDecision, needsEquity, type BotDecisionContext } from '../index';
import { estimateEquity } from '../equity';

/**
 * Bot-vs-bot play. Every bot decision must be accepted by the engine (a rejected action would
 * return the same state), and chips must be conserved. Equity is either skipped (the bots use
 * their made-hand fallback) or estimated with a small iteration count to keep the run fast.
 */

const seats: BotDecisionContext[] = BOT_ROSTER.slice(0, 6).map((b) => ({
  personality: PERSONALITIES[b.personality],
  difficulty: b.difficulty,
}));

function chipsIn(state: GameState): number {
  return state.players.reduce((s, p) => s + p.stack, 0) + (state.hand ? potTotal(state.hand) : 0);
}

interface SimOptions {
  readonly hands: number;
  readonly seed: string;
  readonly equityIterations: number;
}

function runBots({ hands, seed, equityIterations }: SimOptions) {
  let game = createGame(
    seats.map((_, i) => ({ id: `b${String(i)}`, name: `B${String(i)}`, stack: 1000 })),
    { small: 5, big: 10 },
    0,
  );
  const initial = chipsIn(game);
  let minted = 0;
  let played = 0;
  let rejected = 0;
  let decisions = 0;
  const errors: string[] = [];

  for (let h = 0; h < hands; h++) {
    game = {
      ...game,
      players: game.players.map((p) => {
        if (p.stack > 0) return p;
        minted += 1000;
        return { ...p, stack: 1000 };
      }),
    };
    const expected = initial + minted;
    game = gameReducer(game, { type: 'START_HAND', seed: `${seed}-${String(h)}` });
    if (game.hand?.status !== 'betting') continue;
    played++;

    let guard = 0;
    while (game.hand?.status === 'betting') {
      if (++guard > 400) {
        errors.push(`hand ${String(h)} did not terminate`);
        break;
      }
      const seat = game.hand.toAct;
      if (seat === null) {
        errors.push(`hand ${String(h)} betting with no actor`);
        break;
      }
      const ctx = seats[seat];
      if (!ctx) throw new Error(`no bot for seat ${String(seat)}`);

      const equity =
        equityIterations > 0 && needsEquity(game, seat, ctx)
          ? estimateEquity({
              hole: game.hand.seats[seat]?.hole ?? [],
              board: game.hand.board,
              opponents: Math.max(
                1,
                game.hand.seats.filter((s, i) => s.inHand && !s.folded && i !== seat).length,
              ),
              iterations: equityIterations,
              rand: createRng(`${game.hand.seed}:eq:${String(seat)}`),
            })
          : null;

      const decision = botDecision(game, seat, ctx, equity);
      if (!decision) {
        errors.push(`hand ${String(h)} no decision for seat ${String(seat)}`);
        break;
      }
      decisions++;
      const next = gameReducer(game, { type: 'PLAYER_ACTION', seat, action: decision.action });
      if (next === game) {
        rejected++;
        if (errors.length < 5) errors.push(`rejected ${decision.action.type} (${decision.reason})`);
        break;
      }
      game = next;
    }

    if (game.players.some((p) => p.stack < 0)) errors.push(`hand ${String(h)} negative stack`);
    if (chipsIn(game) !== expected) {
      errors.push(`hand ${String(h)} chips ${String(chipsIn(game))} != ${String(expected)}`);
      break;
    }
  }
  return { played, rejected, decisions, errors: errors.slice(0, 5) };
}

describe('bot-vs-bot simulation', () => {
  it('plays 300 hands with equity estimates, with every decision accepted', () => {
    const r = runBots({ hands: 300, seed: 'bots-mc', equityIterations: 60 });
    expect(r.errors).toEqual([]);
    expect(r.rejected).toBe(0);
    expect(r.played).toBeGreaterThan(200);
    expect(r.decisions).toBeGreaterThan(1000);
  }, 300_000);

  it('plays 100,000 hands with every decision accepted and chips conserved', () => {
    const r = runBots({ hands: 100_000, seed: 'bots-100k', equityIterations: 0 });
    expect(r.errors).toEqual([]);
    expect(r.rejected).toBe(0);
    expect(r.played).toBeGreaterThan(90_000);
  }, 900_000);
});
