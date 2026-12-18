import { describe, expect, it } from 'vitest';
import { colors, motion } from '../tokens';

const hex = /^#[0-9A-Fa-f]{6}$/;

describe('design tokens', () => {
  it('uses valid 6-digit hex colours for the core palette', () => {
    const core = [
      colors.night[900],
      colors.felt.light,
      colors.felt.dark,
      colors.gold.base,
      colors.gold.light,
      colors.status.danger,
      colors.status.success,
      colors.status.info,
      colors.card.face,
      colors.card.red,
      colors.card.black,
    ];
    for (const value of core) expect(value).toMatch(hex);
  });

  it('keeps motion durations positive and ordered', () => {
    expect(motion.instant).toBeGreaterThan(0);
    expect(motion.instant).toBeLessThan(motion.fast);
    expect(motion.fast).toBeLessThan(motion.base);
    expect(motion.base).toBeLessThan(motion.slow);
  });
});
