import { create } from 'zustand';

export type GameSpeed = 'normal' | 'fast' | 'turbo';

/** Multiplier on bot thinking time and pauses. Lower is faster. */
export const SPEED_FACTOR: Record<GameSpeed, number> = {
  normal: 1,
  fast: 0.5,
  turbo: 0.15,
};

export interface SettingsStore {
  speed: GameSpeed;
  sfxOn: boolean;
  sfxVolume: number;
  musicOn: boolean;
  haptics: boolean;
  reactions: boolean;
  reducedMotion: boolean;
  setSpeed: (speed: GameSpeed) => void;
  setSfxOn: (on: boolean) => void;
  setSfxVolume: (volume: number) => void;
  setMusicOn: (on: boolean) => void;
  setHaptics: (on: boolean) => void;
  setReactions: (on: boolean) => void;
  setReducedMotion: (on: boolean) => void;
}

export const useSettings = create<SettingsStore>()((set) => ({
  speed: 'normal',
  sfxOn: true,
  sfxVolume: 0.8,
  musicOn: false,
  haptics: true,
  reactions: true,
  reducedMotion: false,
  setSpeed: (speed) => {
    set({ speed });
  },
  setSfxOn: (sfxOn) => {
    set({ sfxOn });
  },
  setSfxVolume: (volume) => {
    set({ sfxVolume: Math.min(1, Math.max(0, volume)) });
  },
  setMusicOn: (musicOn) => {
    set({ musicOn });
  },
  setHaptics: (haptics) => {
    set({ haptics });
  },
  setReactions: (reactions) => {
    set({ reactions });
  },
  setReducedMotion: (reducedMotion) => {
    set({ reducedMotion });
  },
}));
