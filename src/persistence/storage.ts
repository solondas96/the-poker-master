import type { PersistStorage, StorageValue } from 'zustand/middleware';

/**
 * localStorage wrapped for zustand's persist middleware. Every call is guarded: private mode,
 * a full quota, or corrupt JSON fall back to "no saved data" instead of breaking the app.
 * `isValid` checks the saved state's shape, so an old or damaged save is ignored, not loaded.
 */
export function safeStorage<S>(isValid: (state: unknown) => boolean): PersistStorage<S> {
  return {
    getItem: (name) => {
      try {
        const raw = window.localStorage.getItem(name);
        if (raw === null) return null;
        const parsed: unknown = JSON.parse(raw);
        if (typeof parsed !== 'object' || parsed === null || !('state' in parsed)) return null;
        const value = parsed as StorageValue<S>;
        return isValid(value.state) ? value : null;
      } catch {
        return null;
      }
    },
    setItem: (name, value) => {
      try {
        window.localStorage.setItem(name, JSON.stringify(value));
      } catch {
        // Storage full or unavailable. Progress is kept in memory for this session.
      }
    },
    removeItem: (name) => {
      try {
        window.localStorage.removeItem(name);
      } catch {
        // Nothing to remove, or storage is unavailable.
      }
    },
  };
}

export function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}
