import type { Card } from '../engine/cards';
import { createRng } from '../engine/rng';
import { estimateEquity } from './equity';
import { EquityClient } from './equityClient';

export interface EquityParams {
  readonly hole: readonly Card[];
  readonly board: readonly Card[];
  readonly opponents: number;
  readonly seed: string;
}

export interface EquitySource {
  estimate: (params: EquityParams) => Promise<number>;
}

/** Iterations for the live game. The worker can afford more than the main thread. */
const WORKER_ITERATIONS = 1200;
const MAIN_THREAD_ITERATIONS = 300;

let client: EquityClient | null = null;

/**
 * Equity for a bot decision. Uses the Web Worker when the browser has one, and otherwise falls
 * back to a smaller estimate on the main thread, so the game still works in tests and old browsers.
 */
export const equitySource: EquitySource = {
  estimate: (params) => {
    if (typeof Worker !== 'undefined') {
      client ??= new EquityClient();
      return client.estimate({ ...params, iterations: WORKER_ITERATIONS });
    }
    return Promise.resolve(
      estimateEquity({
        hole: params.hole,
        board: params.board,
        opponents: params.opponents,
        iterations: MAIN_THREAD_ITERATIONS,
        rand: createRng(params.seed),
      }),
    );
  },
};
