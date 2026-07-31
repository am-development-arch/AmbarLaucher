import { create } from 'zustand';
import { Settings } from '../types';
import { invokeCommand } from '../hooks/useTauriCommand';

interface SettingsState {
  settings: Settings;
  isLoading: boolean;
  error: string | null;
  fetchSettings: () => Promise<void>;
  updateSettings: (newSettings: Partial<Settings>) => Promise<void>;
  setTheme: (theme: 'light' | 'dark' | 'system') => Promise<void>;
  clearCache: () => Promise<void>;
}

const defaultSettings: Settings = {
  theme: 'dark',
  language: 'es',
  max_concurrent_downloads: 8,
  close_on_game_launch: false,
  show_snapshot_versions: false,
  java_directory: null,
  game_directory: null,
};

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: defaultSettings,
  isLoading: false,
  error: null,

  fetchSettings: async () => {
    set({ isLoading: true, error: null });
    try {
      const data = await invokeCommand<Settings>('get_settings');
      set({ settings: data, isLoading: false });
      get().setTheme(data.theme);
    } catch (err: unknown) {
      console.warn('Usando configuración por defecto:', err);
      set({ isLoading: false });
    }
  },

  updateSettings: async (newSettings: Partial<Settings>) => {
    const updated = { ...get().settings, ...newSettings };
    set({ settings: updated });
    try {
      await invokeCommand('save_settings_command', { settings: updated });
      if (newSettings.theme) {
        get().setTheme(newSettings.theme);
      }
    } catch (err: unknown) {
      set({ error: String(err) });
    }
  },

  setTheme: async (theme: 'light' | 'dark' | 'system') => {
    let activeTheme = theme;
    if (theme === 'system') {
      activeTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    document.documentElement.setAttribute('data-theme', activeTheme);
  },

  clearCache: async () => {
    set({ isLoading: true });
    try {
      await invokeCommand('clear_cache');
      set({ isLoading: false });
    } catch (err: unknown) {
      set({ error: String(err), isLoading: false });
    }
  },
}));
