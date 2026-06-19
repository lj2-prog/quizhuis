import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { PlayerProfile } from './types';
import { levelFromXp } from '../../lib/xp';

const STORAGE_KEY = 'quizhuis_profile';

function makeDefaultProfile(): PlayerProfile {
  return {
    id: crypto.randomUUID(),
    name: 'Speler',
    totalXp: 0,
    level: 1,
    quizzesCompleted: 0,
  };
}

interface PlayerProfileState extends PlayerProfile {
  _hasHydrated: boolean;

  setHasHydrated: (value: boolean) => void;
  setName: (name: string) => void;
  awardXp: (gain: number) => { didLevelUp: boolean };
}

export const usePlayerProfileStore = create<PlayerProfileState>()(
  persist(
    (set, get) => ({
      ...makeDefaultProfile(),
      _hasHydrated: false,

      setHasHydrated: (value) => set({ _hasHydrated: value }),

      setName: (name) => set({ name }),

      awardXp: (gain) => {
        const state = get();
        const newTotalXp = state.totalXp + gain;
        const newLevel = levelFromXp(newTotalXp);
        const didLevelUp = newLevel > state.level;
        set({
          totalXp: newTotalXp,
          level: newLevel,
          quizzesCompleted: state.quizzesCompleted + 1,
        });
        return { didLevelUp };
      },
    }),
    {
      name: STORAGE_KEY,
      // Exclude runtime-only flag from storage
      partialize: (state) => ({
        id: state.id,
        name: state.name,
        totalXp: state.totalXp,
        level: state.level,
        quizzesCompleted: state.quizzesCompleted,
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        // Guard: if stored object is missing id (legacy/corrupted), reset
        if (!state.id) {
          const fresh = makeDefaultProfile();
          state.id = fresh.id;
          state.name = fresh.name;
          state.totalXp = 0;
          state.level = 1;
          state.quizzesCompleted = 0;
        }
        state.setHasHydrated(true);
      },
    }
  )
);
