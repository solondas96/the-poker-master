import { describe, expect, it } from 'vitest';
import { hapticFor } from '../useTableAudio';
import type { HandEvent } from '../../engine/types';

describe('hapticFor', () => {
  it('gives a long pattern when the hero wins', () => {
    const events: HandEvent[] = [
      { kind: 'award', seat: 0, amount: 50, potIndex: 0, reason: 'pot' },
    ];
    expect(hapticFor(events)).toEqual([30, 60, 30]);
  });

  it('gives a short tap for the hero acting, and nothing for bots', () => {
    const hero: HandEvent[] = [
      { kind: 'action', seat: 0, verb: 'call', to: 10, added: 10, allIn: false },
    ];
    const bot: HandEvent[] = [
      { kind: 'action', seat: 3, verb: 'call', to: 10, added: 10, allIn: false },
    ];
    expect(hapticFor(hero)).toBe(12);
    expect(hapticFor(bot)).toBeNull();
  });
});
