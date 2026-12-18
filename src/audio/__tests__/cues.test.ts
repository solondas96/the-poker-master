import { describe, expect, it } from 'vitest';
import { cuesForEvents } from '../cues';
import type { HandEvent } from '../../engine/types';

describe('cuesForEvents', () => {
  it('maps each kind of action to one sound', () => {
    const events: HandEvent[] = [
      { kind: 'action', seat: 0, verb: 'fold', to: 0, added: 0, allIn: false },
      { kind: 'action', seat: 1, verb: 'check', to: 0, added: 0, allIn: false },
      { kind: 'action', seat: 2, verb: 'call', to: 10, added: 10, allIn: false },
    ];
    expect(cuesForEvents(events).sort()).toEqual(['check', 'chip', 'fold']);
  });

  it('adds the all-in heartbeat when someone is all-in', () => {
    const events: HandEvent[] = [
      { kind: 'action', seat: 1, verb: 'raise', to: 500, added: 500, allIn: true },
    ];
    expect(cuesForEvents(events)).toContain('allIn');
  });

  it('plays each cue once per batch, so a runout does not stack sounds', () => {
    const events: HandEvent[] = [
      { kind: 'street', street: 'flop', cards: [] },
      { kind: 'street', street: 'turn', cards: [] },
      { kind: 'street', street: 'river', cards: [] },
    ];
    expect(cuesForEvents(events)).toEqual(['deal']);
  });

  it('plays the win chime for an award', () => {
    expect(
      cuesForEvents([{ kind: 'award', seat: 0, amount: 40, potIndex: 0, reason: 'pot' }]),
    ).toEqual(['win']);
  });
});
