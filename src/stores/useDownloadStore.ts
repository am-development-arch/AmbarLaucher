import { create } from 'zustand';
import { listen } from '@tauri-apps/api/event';
import { DownloadProgressEvent, DownloadErrorEvent, VersionManifest } from '../types';
import { invokeCommand } from '../hooks/useTauriCommand';

interface DownloadState {
  manifest: VersionManifest | null;
  activeDownload: DownloadProgressEvent | null;
  downloadError: string | null;
  isLoadingManifest: boolean;
  isDownloading: boolean;
  fetchManifest: () => Promise<void>;
  startDownloadVersion: (versionId: string, modLoader?: string, loaderVersion?: string) => Promise<void>;
  listenToEvents: () => () => void;
}

export const useDownloadStore = create<DownloadState>((set) => ({
  manifest: null,
  activeDownload: null,
  downloadError: null,
  isLoadingManifest: false,
  isDownloading: false,

  fetchManifest: async () => {
    set({ isLoadingManifest: true, downloadError: null });
    try {
      const data = await invokeCommand<VersionManifest>('get_version_manifest');
      set({ manifest: data, isLoadingManifest: false });
    } catch (err: unknown) {
      set({ downloadError: String(err), isLoadingManifest: false });
    }
  },

  startDownloadVersion: async (versionId: string, modLoader?: string, loaderVersion?: string) => {
    set({ isDownloading: true, downloadError: null });
    try {
      await invokeCommand('download_version', { versionId, modLoader, loaderVersion });
      set({ isDownloading: false, activeDownload: null });
    } catch (err: unknown) {
      set({ downloadError: String(err), isDownloading: false, activeDownload: null });
    }
  },

  listenToEvents: () => {
    const unlistenProgress = listen<DownloadProgressEvent>('ambar:download:progress', (event) => {
      set({ activeDownload: event.payload, isDownloading: true });
    });

    const unlistenComplete = listen<string>('ambar:download:complete', () => {
      set({ isDownloading: false, activeDownload: null });
    });

    const unlistenError = listen<DownloadErrorEvent>('ambar:download:error', (event) => {
      set({ downloadError: event.payload.message, isDownloading: false, activeDownload: null });
    });

    return () => {
      unlistenProgress.then((u) => u());
      unlistenComplete.then((u) => u());
      unlistenError.then((u) => u());
    };
  },
}));
