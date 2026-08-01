export interface ModrinthSearchResponse {
  hits: ModrinthProjectHit[];
  offset: number;
  limit: number;
  total_hits: number;
}

export interface ModrinthProjectHit {
  project_id: string;
  slug: string;
  title: string;
  description: string;
  categories?: string[];
  display_categories?: string[];
  client_side: string;
  server_side: string;
  project_type: string;
  downloads: number;
  icon_url?: string;
  author: string;
  versions?: string[];
  latest_version?: string;
  license: string;
}

export interface ModrinthProject {
  id: string;
  slug: string;
  title: string;
  description: string;
  body: string;
  client_side: string;
  server_side: string;
  project_type: string;
  downloads: number;
  icon_url?: string;
  issues_url?: string;
  source_url?: string;
  wiki_url?: string;
  discord_url?: string;
  donation_urls?: any[];
}

export interface ModrinthDependency {
  version_id?: string | null;
  project_id?: string | null;
  file_name?: string | null;
  dependency_type: 'required' | 'optional' | 'incompatible' | 'embedded';
}

export interface ModrinthVersion {
  id: string;
  project_id: string;
  author_id: string;
  featured: boolean;
  name: string;
  version_number: string;
  changelog?: string;
  dependencies?: ModrinthDependency[];
  game_versions: string[];
  version_type: string;
  loaders: string[];
  featured_version?: boolean;
  files: ModrinthFile[];
}

export interface ModrinthFile {
  hashes: {
    sha1: string;
    sha512: string;
  };
  url: string;
  filename: string;
  primary: boolean;
  size: number;
  file_type?: string;
}

export interface WorldInfo {
  name: string;
  path: string;
}
