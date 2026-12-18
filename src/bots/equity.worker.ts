/// <reference lib="webworker" />
import { estimateEquity, type EquityRequest } from './equity';
import { createRng } from '../engine/rng';
import type { Card } from '../engine/cards';

/**
 * Web Worker entry point. The main thread posts an equity job and gets back a number,
 * so Monte Carlo work never blocks rendering.
 */
export interface EquityJob {
  readonly id: number;
  readonly hole: readonly Card[];
  readonly board: readonly Card[];
  readonly opponents: number;
  readonly iterations: number;
  readonly seed: string;
}

export interface EquityResult {
  readonly id: number;
  readonly equity: number;
}

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<EquityJob>) => void) | null;
  postMessage: (message: EquityResult) => void;
};

scope.onmessage = (event: MessageEvent<EquityJob>) => {
  const job = event.data;
  const req: EquityRequest = {
    hole: job.hole,
    board: job.board,
    opponents: job.opponents,
    iterations: job.iterations,
    rand: createRng(job.seed),
  };
  scope.postMessage({ id: job.id, equity: estimateEquity(req) });
};
