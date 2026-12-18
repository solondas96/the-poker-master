/**
 * Deterministic randomness for the engine.
 *
 * The engine never calls Math.random. Every hand is shuffled with a PRNG seeded by a string,
 * so a hand can be replayed exactly from its seed and action log. Seeds for live play come from
 * crypto.getRandomValues (see createSecureSeed), which keeps the deck unpredictable.
 */

/** FNV-1a hash of a string into an unsigned 32-bit integer. */
function hashSeed(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash >>> 0;
}

/** Returns a function producing floats in [0, 1) from a string seed (mulberry32 core). */
export function createRng(seed: string): () => number {
  let state = hashSeed(seed);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher–Yates shuffle. Returns a new array; the input is not mutated. */
export function shuffle<T>(items: readonly T[], rand: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const a = out[i] as T;
    out[i] = out[j] as T;
    out[j] = a;
  }
  return out;
}

/** A 128-bit hex seed from the Web Crypto API. Generate this outside the engine and pass it in. */
export function createSecureSeed(): string {
  const words = new Uint32Array(4);
  crypto.getRandomValues(words);
  return Array.from(words, (w) => w.toString(16).padStart(8, '0')).join('');
}
