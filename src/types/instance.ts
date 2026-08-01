export interface Resolution {
  width: number;
  height: number;
}

export interface JavaArgs {
  min_memory_mb: number;
  max_memory_mb: number;
  resolution: Resolution;
  extra_jvm_args: string;
}

export interface GameArgs {
  server: string | null;
}

export interface Instance {
  name: string;
  version: string;
  mod_loader?: string;
  loader_version?: string;
  created_at: string;
  last_played: string | null;
  total_time_played_seconds: number;
  java_args: JavaArgs;
  game_args: GameArgs;
  icon?: string;
}

export type InstanceConfig = Instance;

export interface InstanceSummary {
  name: string;
  version: string;
  mod_loader?: string;
  loader_version?: string;
  last_played: string | null;
  total_time_played_seconds: number;
  is_running?: boolean;
}

export interface CreateInstanceRequest {
  name: string;
  version: string;
  mod_loader?: string;
  loader_version?: string;
  max_memory_mb: number;
  width: number;
  height: number;
  extra_jvm_args?: string;
}

export interface FabricLoaderVersion {
  version: string;
  stable: boolean;
}

export interface FabricGameVersion {
  version: string;
  stable: boolean;
}

export interface ForgeVersionEntry {
  version: string;
  is_recommended: boolean;
}

export interface NeoForgeVersionEntry {
  version: string;
}
