import { invoke } from '@tauri-apps/api/core';

/**
 * Helper tipado para invocar comandos de Tauri con manejo limpio de errores
 */
export async function invokeCommand<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  try {
    return await invoke<T>(cmd, args);
  } catch (error) {
    console.error(`[Tauri Command Error - ${cmd}]:`, error);
    throw typeof error === 'string' ? error : JSON.stringify(error);
  }
}
