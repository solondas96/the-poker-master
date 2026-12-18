// Generates the placeholder sound effects and the lounge loop in public/audio.
// Everything is synthesised here, so no third-party audio is bundled. Run: node scripts/gen-audio.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RATE = 22050;
const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, '..', 'public', 'audio');
mkdirSync(outDir, { recursive: true });

/** Small deterministic PRNG so the noise sounds are the same on every run. */
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function buffer(seconds, fn) {
  const n = Math.floor(seconds * RATE);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = fn(i / RATE, i);
  return out;
}

function wav(samples) {
  const data = Buffer.alloc(samples.length * 2);
  for (let i = 0; i < samples.length; i++) {
    const v = Math.max(-1, Math.min(1, samples[i] ?? 0));
    data.writeInt16LE(Math.round(v * 32767), i * 2);
  }
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(RATE, 24);
  header.writeUInt32LE(RATE * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}

const tone = (t, f, decay) => Math.sin(2 * Math.PI * f * t) * Math.exp(-t * decay);

function noiseBurst(seconds, seed, cutoff, decay) {
  const r = rng(seed);
  let lp = 0;
  return buffer(seconds, (t) => {
    lp += (r() * 2 - 1 - lp) * cutoff;
    return lp * Math.exp(-t * decay);
  });
}

const sounds = {
  // Card deal: a soft swish of filtered noise.
  deal: noiseBurst(0.14, 11, 0.25, 22),
  // Chip clink: two bright partials with a short ring.
  chip: buffer(0.22, (t) => 0.5 * tone(t, 2800, 26) + 0.3 * tone(t, 4300, 34)),
  // Check: a wooden knock on the felt.
  check: buffer(0.14, (t) => 0.8 * tone(t, 180, 30) + 0.3 * tone(t, 360, 45)),
  // Fold: a card slide that rises in pitch.
  fold: buffer(0.26, (t, i) => {
    const r = rng(i + 7)();
    return (r * 2 - 1) * 0.25 * Math.sin(Math.PI * Math.min(1, t / 0.26)) * Math.exp(-t * 4);
  }),
  // All-in: two low heartbeat thumps.
  allin: buffer(0.7, (t) => {
    const beat = (t0) => (t >= t0 && t < t0 + 0.2 ? tone(t - t0, 62, 14) : 0);
    return 0.9 * (beat(0) + 0.7 * beat(0.3));
  }),
  // Win: a rising major arpeggio.
  win: buffer(0.9, (t) => {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    let v = 0;
    notes.forEach((f, k) => {
      const t0 = k * 0.14;
      if (t >= t0) v += 0.35 * tone(t - t0, f, 5);
    });
    return v;
  }),
  // Lounge loop: slow detuned pad with a gentle swell. Loops seamlessly at 12 seconds.
  ambient: buffer(12, (t) => {
    const swell = 0.6 + 0.4 * Math.sin((2 * Math.PI * t) / 12);
    const pad =
      Math.sin(2 * Math.PI * 110 * t) * 0.5 +
      Math.sin(2 * Math.PI * 164.8 * t + 0.4) * 0.35 +
      Math.sin(2 * Math.PI * 220.5 * t + 1.1) * 0.25;
    return 0.09 * swell * pad;
  }),
};

for (const [name, samples] of Object.entries(sounds)) {
  writeFileSync(join(outDir, `${name}.wav`), wav(samples));
  console.log(`wrote public/audio/${name}.wav (${String(samples.length)} samples)`);
}
