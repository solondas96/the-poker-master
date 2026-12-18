import type { Card } from '../engine/cards';
import type { EquityJob, EquityResult } from './equity.worker';

/**
 * Main-thread client for the equity worker. Each request resolves with its own result.
 * Create one client per app and reuse it.
 */
export interface EquityRequestParams {
  readonly hole: readonly Card[];
  readonly board: readonly Card[];
  readonly opponents: number;
  readonly iterations: number;
  readonly seed: string;
}

export class EquityClient {
  private readonly worker: Worker;
  private nextId = 1;
  private readonly pending = new Map<number, (equity: number) => void>();

  constructor(worker?: Worker) {
    this.worker =
      worker ?? new Worker(new URL('./equity.worker.ts', import.meta.url), { type: 'module' });
    this.worker.onmessage = (event: MessageEvent<EquityResult>) => {
      const resolve = this.pending.get(event.data.id);
      if (resolve) {
        this.pending.delete(event.data.id);
        resolve(event.data.equity);
      }
    };
  }

  estimate(params: EquityRequestParams): Promise<number> {
    const id = this.nextId++;
    const job: EquityJob = { id, ...params };
    return new Promise((resolve) => {
      this.pending.set(id, resolve);
      this.worker.postMessage(job);
    });
  }

  terminate(): void {
    this.worker.terminate();
    this.pending.clear();
  }
}
