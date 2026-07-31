import { create } from 'zustand';
import { GameLogEntry } from '../types';
import { invokeCommand } from '../hooks/useTauriCommand';

interface GameState {
  isGameRunning: boolean;
  runningInstanceName: string | null;
  isLaunching: boolean;
  launchingInstanceName: string | null;
  logs: GameLogEntry[];
  launchError: string | null;
  launchInstance: (name: string) => Promise<void>;
  stopInstance: (name: string) => Promise<void>;
  addLog: (log: GameLogEntry) => void;
  clearLogs: () => void;
  setGameRunning: (name: string, running: boolean) => void;
}

export const useGameStore = create<GameState>((set) => ({
  isGameRunning: false,
  runningInstanceName: null,
  isLaunching: false,
  launchingInstanceName: null,
  logs: [],
  launchError: null,

  launchInstance: async (name: string) => {
    set({ isLaunching: true, launchingInstanceName: name, launchError: null });
    try {
      await invokeCommand('launch_instance', { name });
      set({ isLaunching: false, launchingInstanceName: null });
    } catch (err: unknown) {
      set({ launchError: String(err), isLaunching: false, launchingInstanceName: null, isGameRunning: false, runningInstanceName: null });
      throw err;
    }
  },

  stopInstance: async (name: string) => {
    try {
      await invokeCommand('stop_instance', { name });
      set({ isGameRunning: false, runningInstanceName: null, isLaunching: false, launchingInstanceName: null });
    } catch (err: unknown) {
      console.error('Error deteniendo la instancia:', err);
    }
  },

  addLog: (log: GameLogEntry) => {
    set((state) => ({
      logs: [...state.logs.slice(-1000), log], // Mantener últimos 1000 logs para rendimiento
    }));
  },

  clearLogs: () => set({ logs: [] }),

  setGameRunning: (name: string, running: boolean) => {
    set({
      isGameRunning: running,
      runningInstanceName: running ? name : null,
      isLaunching: false,
      launchingInstanceName: null,
    });
  },
}));
