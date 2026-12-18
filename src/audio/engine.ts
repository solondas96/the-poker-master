import { Howl } from 'howler';
import { CUE_FILE, type Cue } from './cues';

/**
 * Plays sound effects and the lounge loop. Howler unlocks audio after the first user gesture,
 * so nothing plays before the player has interacted with the page. Missing or unplayable files
 * are ignored, so a sound problem never breaks the game.
 */
export class AudioEngine {
  private readonly sfx = new Map<Cue, Howl>();
  private music: Howl | null = null;
  private sfxVolume = 0.8;
  private musicOn = false;

  constructor(private readonly base = '/audio/') {}

  private effect(cue: Cue): Howl {
    let howl = this.sfx.get(cue);
    if (!howl) {
      howl = new Howl({
        src: [`${this.base}${CUE_FILE[cue]}`],
        volume: this.sfxVolume,
        preload: true,
      });
      this.sfx.set(cue, howl);
    }
    return howl;
  }

  play(cue: Cue): void {
    try {
      this.effect(cue).play();
    } catch {
      // A broken sound must never stop the game.
    }
  }

  setSfxVolume(volume: number): void {
    this.sfxVolume = clamp01(volume);
    for (const howl of this.sfx.values()) howl.volume(this.sfxVolume);
  }

  /** Starts or stops the lounge loop. */
  setMusic(on: boolean): void {
    this.musicOn = on;
    try {
      if (on) {
        this.music ??= new Howl({ src: [`${this.base}ambient.wav`], loop: true, volume: 0.35 });
        if (!this.music.playing()) this.music.play();
      } else {
        this.music?.stop();
      }
    } catch {
      // Ignore audio failures, as with effects.
    }
  }

  get isMusicOn(): boolean {
    return this.musicOn;
  }
}

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

/** The app's single audio engine. Created lazily, so tests never touch the Web Audio API. */
let shared: AudioEngine | null = null;
export function audio(): AudioEngine {
  shared ??= new AudioEngine();
  return shared;
}
