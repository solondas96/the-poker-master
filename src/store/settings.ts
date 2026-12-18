import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { isRecord, safeStorage } from '../persistence/storage';
import type { CardBackName, FeltName } from '../design/themes';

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
  fourColour: boolean;
  cardBack: CardBackName;
  felt: FeltName;
  setSpeed: (speed: GameSpeed) => void;
  setSfxOn: (on: boolean) => void;
  setSfxVolume: (volume: number) => void;
  setMusicOn: (on: boolean) => void;
  setHaptics: (on: boolean) => void;
  setReactions: (on: boolean) => void;
  setReducedMotion: (on: boolean) => void;
  setFourColour: (on: boolean) => void;
  setCardBack: (back: CardBackName) => void;
  setFelt: (felt: FeltName) => void;
  resetSettings: () => void;
}

/** The part of the settings that is saved: the values, not the actions. */
type PersistedSettings = Pick<
  SettingsStore,
  | 'speed'
  | 'sfxOn'
  | 'sfxVolume'
  | 'musicOn'
  | 'haptics'
  | 'reactions'
  | 'reducedMotion'
  | 'fourColour'
  | 'cardBack'
  | 'felt'
>;

const DEFAULTS: PersistedSettings = {
  speed: 'normal',
  sfxOn: true,
  sfxVolume: 0.8,
  musicOn: false,
  haptics: true,
  reactions: true,
  reducedMotion: false,
  fourColour: false,
  cardBack: 'midnight',
  felt: 'green',
};

export const SETTINGS_KEY = 'royal-flush:settings';

export const useSettings = create<SettingsStore>()(
  persist(
    (set) => ({
      speed: 'normal',
      sfxOn: true,
      sfxVolume: 0.8,
      musicOn: false,
      haptics: true,
      reactions: true,
      reducedMotion: false,
      fourColour: false,
      cardBack: 'midnight',
      felt: 'green',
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
      setFourColour: (fourColour) => {
        set({ fourColour });
      },
      setCardBack: (cardBack) => {
        set({ cardBack });
      },
      setFelt: (felt) => {
        set({ felt });
      },
      resetSettings: () => {
        set({ ...DEFAULTS });
      },
    }),
    {
      name: SETTINGS_KEY,
      version: 1,
      storage: safeStorage<PersistedSettings>(isRecord),
      partialize: (s) => ({
        speed: s.speed,
        sfxOn: s.sfxOn,
        sfxVolume: s.sfxVolume,
        musicOn: s.musicOn,
        haptics: s.haptics,
        reactions: s.reactions,
        reducedMotion: s.reducedMotion,
        fourColour: s.fourColour,
        cardBack: s.cardBack,
        felt: s.felt,
      }),
    },
  ),
);
