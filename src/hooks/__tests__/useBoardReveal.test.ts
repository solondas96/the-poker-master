import { describe, expect, it } from 'vitest';
import { nextVisible } from '../../components/table/runout';

describe('board reveal stepping', () => {
  it('reaches the full board one card at a time', () => {
    let v = 0;
    const seen: number[] = [];
    for (let i = 0; i < 6; i++) {
      v = nextVisible(v, 5);
      seen.push(v);
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 5]);
  });
});
