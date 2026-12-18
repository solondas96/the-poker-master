import { describe, expect, it } from 'vitest';
import { suitColour } from '../themes';

describe('suit colours', () => {
  it('uses red and black by default', () => {
    expect(suitColour('h', false)).toBe(suitColour('d', false));
    expect(suitColour('s', false)).toBe(suitColour('c', false));
    expect(suitColour('h', false)).not.toBe(suitColour('s', false));
  });

  it('gives each suit its own colour on the four-colour deck', () => {
    const colours = new Set((['s', 'h', 'd', 'c'] as const).map((s) => suitColour(s, true)));
    expect(colours.size).toBe(4);
  });
});
