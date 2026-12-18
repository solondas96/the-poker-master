import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { safeStorage } from '../storage';

const isNumbers = (v: unknown): boolean =>
  typeof v === 'object' && v !== null && 'n' in v && typeof v.n === 'number';

describe('safeStorage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('round-trips a valid value', () => {
    const s = safeStorage<{ n: number }>(isNumbers);
    s.setItem('k', { state: { n: 3 }, version: 1 });
    expect(s.getItem('k')).toEqual({ state: { n: 3 }, version: 1 });
  });

  it('returns null for missing, corrupt or wrongly shaped data', () => {
    const s = safeStorage<{ n: number }>(isNumbers);
    expect(s.getItem('missing')).toBeNull();
    window.localStorage.setItem('bad-json', '{nope');
    expect(s.getItem('bad-json')).toBeNull();
    window.localStorage.setItem('bad-shape', JSON.stringify({ state: { n: 'x' } }));
    expect(s.getItem('bad-shape')).toBeNull();
  });

  it('does not throw when storage refuses to write', () => {
    const s = safeStorage<{ n: number }>(isNumbers);
    vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    expect(() => {
      s.setItem('k', { state: { n: 1 } });
    }).not.toThrow();
  });
});
