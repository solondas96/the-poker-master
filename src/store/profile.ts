import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { safeStorage } from '../persistence/storage';
import {
  applyHand,
  applySng,
  EMPTY_PROFILE,
  isProfileData,
  type ProfileData,
} from '../stats/profile';
import type { HandRecord } from '../stats/history';

export const PROFILE_KEY = 'royal-flush:profile';
const PROFILE_VERSION = 1;

export interface ProfileStore extends ProfileData {
  recordHand: (record: HandRecord) => void;
  recordSng: (place: number, prize: number) => void;
  /** Wipes all saved progress. */
  reset: () => void;
}

export const useProfile = create<ProfileStore>()(
  persist(
    (set) => ({
      ...EMPTY_PROFILE,
      recordHand: (record) => {
        set((s) => applyHand(s, record));
      },
      recordSng: (place, prize) => {
        set((s) => applySng(s, place, prize, Date.now()));
      },
      reset: () => {
        set({ ...EMPTY_PROFILE });
      },
    }),
    {
      name: PROFILE_KEY,
      version: PROFILE_VERSION,
      storage: safeStorage<ProfileData>(isProfileData),
      partialize: (s) => ({ stats: s.stats, history: s.history, achievements: s.achievements }),
    },
  ),
);
