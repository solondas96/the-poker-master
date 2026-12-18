import type { HandEvent } from '../engine/types';

export type Cue = 'deal' | 'chip' | 'check' | 'fold' | 'allIn' | 'win';

/**
 * Sounds for a batch of events. Each cue plays once per batch, so a board runout of four
 * streets does not make four card sounds at the same instant.
 */
export function cuesForEvents(events: readonly HandEvent[]): Cue[] {
  const cues = new Set<Cue>();
  for (const e of events) {
    switch (e.kind) {
      case 'deal':
      case 'street':
        cues.add('deal');
        break;
      case 'blind':
        cues.add('chip');
        break;
      case 'action':
        if (e.verb === 'fold') cues.add('fold');
        else if (e.verb === 'check') cues.add('check');
        else cues.add('chip');
        if (e.allIn) cues.add('allIn');
        break;
      case 'award':
        cues.add('win');
        break;
      default:
        break;
    }
  }
  return [...cues];
}

/** Maps a cue to its generated file in public/audio. */
export const CUE_FILE: Record<Cue, string> = {
  deal: 'deal.wav',
  chip: 'chip.wav',
  check: 'check.wav',
  fold: 'fold.wav',
  allIn: 'allin.wav',
  win: 'win.wav',
};
