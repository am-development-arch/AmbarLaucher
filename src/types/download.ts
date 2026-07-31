export interface VersionManifestEntry {
  id: string;
  type: 'release' | 'snapshot' | 'old_alpha' | 'old_beta';
  url: string;
  time: string;
  releaseTime: string;
}

export interface VersionManifest {
  latest: {
    release: string;
    snapshot: string;
  };
  versions: VersionManifestEntry[];
}

export interface DownloadProgressEvent {
  version_id?: string;
  file_name: string;
  current: number;
  total: number;
  percentage: number;
  speed_kbps: number;
}

export interface DownloadErrorEvent {
  file_name: string;
  message: string;
}
