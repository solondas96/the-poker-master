import { describe, expect, it } from 'vitest';
import { parseCard } from '../../engine/cards';
import { createRng } from '../../engine/rng';
import { estimateEquity } from '../equity';

const hole = (...c: string[]) => c.map(parseCard);

describe('estimateEquity', () => {
  it('pocket aces against one random hand is about 85%', () => {
    const e = estimateEquity({
      hole: hole('Ah', 'Ac'),
      board: [],
      opponents: 1,
      iterations: 4000,
      rand: createRng('aa'),
    });
    expect(e).toBeGreaterThan(0.82);
    expect(e).toBeLessThan(0.88);
  });

  it('7-2 offsuit against one random hand is about 35%', () => {
    const e = estimateEquity({
      hole: hole('7h', '2c'),
      board: [],
      opponents: 1,
      iterations: 4000,
      rand: createRng('72'),
    });
    expect(e).toBeGreaterThan(0.3);
    expect(e).toBeLessThan(0.4);
  });

  it('equity falls as opponents are added', () => {
    const one = estimateEquity({
      hole: hole('Kh', 'Kc'),
      board: [],
      opponents: 1,
      iterations: 2000,
      rand: createRng('k'),
    });
    const four = estimateEquity({
      hole: hole('Kh', 'Kc'),
      board: [],
      opponents: 4,
      iterations: 2000,
      rand: createRng('k'),
    });
    expect(four).toBeLessThan(one);
  });

  it('a made nut hand on the river is near certain', () => {
    const e = estimateEquity({
      hole: hole('Ah', 'Kh'),
      board: hole('Qh', 'Jh', 'Th', '2c', '3d'),
      opponents: 1,
      iterations: 500,
      rand: createRng('nuts'),
    });
    expect(e).toBeGreaterThan(0.98);
  });

  it('is reproducible for the same seed', () => {
    const args = {
      hole: hole('Qs', 'Jd'),
      board: hole('2h', '7c', 'Kd'),
      opponents: 2,
      iterations: 300,
    };
    const a = estimateEquity({ ...args, rand: createRng('same') });
    const b = estimateEquity({ ...args, rand: createRng('same') });
    expect(a).toBe(b);
  });

  it('returns 1 with no opponents', () => {
    expect(
      estimateEquity({
        hole: hole('2h', '3c'),
        board: [],
        opponents: 0,
        iterations: 10,
        rand: createRng('x'),
      }),
    ).toBe(1);
  });
});
