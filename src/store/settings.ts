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
  setSpeed: (speed: GameSpeed) => void;
}

export const useSettings = create<SettingsStore>()((set) => ({
  speed: 'normal',
  setSpeed: (speed) => {
    set({ speed });
  },
}));
