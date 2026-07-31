import { create } from 'zustand';
import { AccountSummary, DeviceCodeResponse } from '../types';
import { invokeCommand } from '../hooks/useTauriCommand';

interface AuthState {
  accounts: AccountSummary[];
  activeAccount: AccountSummary | null;
  deviceCode: DeviceCodeResponse | null;
  isAuthenticating: boolean;
  error: string | null;
  fetchAccounts: () => Promise<void>;
  startDeviceCodeFlow: () => Promise<DeviceCodeResponse | null>;
  pollDeviceCodeFlow: (deviceCode: string, interval: number) => Promise<void>;
  setActiveAccount: (uuid: string) => Promise<void>;
  removeAccount: (uuid: string) => Promise<void>;
  resetAuthError: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  accounts: [],
  activeAccount: null,
  deviceCode: null,
  isAuthenticating: false,
  error: null,

  fetchAccounts: async () => {
    try {
      const list = await invokeCommand<AccountSummary[]>('auth_list_accounts');
      const active = await invokeCommand<AccountSummary | null>('auth_get_active_account');
      set({ accounts: list, activeAccount: active });
    } catch (err: unknown) {
      console.error('Error cargando cuentas:', err);
    }
  },

  startDeviceCodeFlow: async () => {
    set({ isAuthenticating: true, error: null });
    try {
      const resp = await invokeCommand<DeviceCodeResponse>('auth_request_device_code');
      set({ deviceCode: resp });
      return resp;
    } catch (err: unknown) {
      set({ error: String(err), isAuthenticating: false, deviceCode: null });
      return null;
    }
  },

  pollDeviceCodeFlow: async (deviceCode: string, interval: number) => {
    try {
      await invokeCommand('auth_poll_token', { deviceCode, interval });
      set({ isAuthenticating: false, deviceCode: null });
      await get().fetchAccounts();
    } catch (err: unknown) {
      set({ error: String(err), isAuthenticating: false, deviceCode: null });
    }
  },

  setActiveAccount: async (uuid: string) => {
    try {
      await invokeCommand('auth_set_active_account', { uuid });
      await get().fetchAccounts();
    } catch (err: unknown) {
      set({ error: String(err) });
    }
  },

  removeAccount: async (uuid: string) => {
    try {
      await invokeCommand('auth_remove_account', { uuid });
      await get().fetchAccounts();
    } catch (err: unknown) {
      set({ error: String(err) });
    }
  },

  resetAuthError: () => set({ error: null }),
}));
