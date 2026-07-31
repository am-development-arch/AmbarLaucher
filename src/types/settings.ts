export interface Settings {
  theme: 'light' | 'dark' | 'system';
  language: string;
  max_concurrent_downloads: number;
  close_on_game_launch: boolean;
  show_snapshot_versions: boolean;
  java_directory: string | null;
  game_directory: string | null;
}
