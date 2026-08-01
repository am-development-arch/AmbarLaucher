export * from './auth';
export * from './instance';
export * from './download';
export * from './settings';

export interface GameLogEntry {
  level: 'INFO' | 'WARN' | 'ERROR' | 'UNKNOWN';
  message: string;
  timestamp: string;
}

export interface ContentItem {
  name: string;
  path: string;
  item_type: string;
  enabled: boolean;
  size_bytes: number;
}
