export * from './auth';
export * from './instance';
export * from './download';
export * from './settings';

export interface GameLogEntry {
  level: 'INFO' | 'WARN' | 'ERROR' | 'UNKNOWN';
  message: string;
  timestamp: string;
}
