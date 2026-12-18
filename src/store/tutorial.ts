import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { isRecord, safeStorage } from '../persistence/storage';

export const TUTORIAL_KEY = 'royal-flush:tutorial';

interface PersistedTutorial {
  completed: number;
}

export interface TutorialStore extends PersistedTutorial {
  /** Marks a lesson done. Finishing a lesson earlier never un-finishes a later one. */
  markDone: (index: number) => void;
  reset: () => void;
}

export const useTutorial = create<TutorialStore>()(
  persist(
    (set) => ({
      completed: 0,
      markDone: (index) => {
        set((s) => ({ completed: Math.max(s.completed, index + 1) }));
      },
      reset: () => {
        set({ completed: 0 });
      },
    }),
    {
      name: TUTORIAL_KEY,
      version: 1,
      storage: safeStorage<PersistedTutorial>(
        (v) => isRecord(v) && typeof v.completed === 'number',
      ),
      partialize: (s) => ({ completed: s.completed }),
    },
  ),
);
