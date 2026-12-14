import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type Theme = 'light' | 'dark';

interface ThemeState {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
}

/** Clair par défaut, quel que soit le réglage de l'ordinateur ; sombre seulement sur demande. */
export const DEFAULT_THEME: Theme = 'light';

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      theme: DEFAULT_THEME,
      toggleTheme: () => set((state) => ({ theme: state.theme === 'light' ? 'dark' : 'light' })),
      setTheme: (theme) => set({ theme }),
    }),
    {
      name: 'theme-storage',
      // Version 0 : le thème initial suivait le système et était enregistré tel
      // quel. On repart donc du thème clair une fois pour tout le monde.
      version: 1,
      migrate: () => ({ theme: DEFAULT_THEME }),
    },
  ),
);
