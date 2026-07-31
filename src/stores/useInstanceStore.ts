import { create } from 'zustand';
import { InstanceSummary, CreateInstanceRequest } from '../types';
import { invokeCommand } from '../hooks/useTauriCommand';

interface InstanceState {
  instances: InstanceSummary[];
  selectedInstance: InstanceSummary | null;
  isLoading: boolean;
  error: string | null;
  fetchInstances: () => Promise<void>;
  createInstance: (req: CreateInstanceRequest) => Promise<void>;
  renameInstance: (oldName: string, newName: string) => Promise<void>;
  duplicateInstance: (name: string, newName: string) => Promise<void>;
  deleteInstance: (name: string) => Promise<void>;
  setSelectedInstance: (instance: InstanceSummary | null) => void;
  setInstanceRunningStatus: (name: string, isRunning: boolean) => void;
}

export const useInstanceStore = create<InstanceState>((set, get) => ({
  instances: [],
  selectedInstance: null,
  isLoading: false,
  error: null,

  fetchInstances: async () => {
    set({ isLoading: true, error: null });
    try {
      const data = await invokeCommand<InstanceSummary[]>('list_instances');
      set({
        instances: data,
        selectedInstance: get().selectedInstance || data[0] || null,
        isLoading: false,
      });
    } catch (err: unknown) {
      set({ error: String(err), isLoading: false });
    }
  },

  createInstance: async (req: CreateInstanceRequest) => {
    set({ isLoading: true, error: null });
    try {
      await invokeCommand('create_instance', { config: req });
      await get().fetchInstances();
    } catch (err: unknown) {
      set({ error: String(err), isLoading: false });
      throw err;
    }
  },

  renameInstance: async (oldName: string, newName: string) => {
    try {
      await invokeCommand('rename_instance', { oldName, newName });
      await get().fetchInstances();
    } catch (err: unknown) {
      set({ error: String(err) });
    }
  },

  duplicateInstance: async (name: string, newName: string) => {
    try {
      await invokeCommand('duplicate_instance', { name, newName });
      await get().fetchInstances();
    } catch (err: unknown) {
      set({ error: String(err) });
    }
  },

  deleteInstance: async (name: string) => {
    try {
      await invokeCommand('delete_instance', { name });
      if (get().selectedInstance?.name === name) {
        set({ selectedInstance: null });
      }
      await get().fetchInstances();
    } catch (err: unknown) {
      set({ error: String(err) });
    }
  },

  setSelectedInstance: (instance) => set({ selectedInstance: instance }),

  setInstanceRunningStatus: (name: string, isRunning: boolean) => {
    set((state) => ({
      instances: state.instances.map((i) =>
        i.name === name ? { ...i, is_running: isRunning } : i
      ),
      selectedInstance:
        state.selectedInstance?.name === name
          ? { ...state.selectedInstance, is_running: isRunning }
          : state.selectedInstance,
    }));
  },
}));
