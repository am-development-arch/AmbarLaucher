use serde::{Deserialize, Serialize};
use reqwest::{Client, ClientBuilder, header};
use std::time::Duration;
const MODRINTH_API_URL: &str = "https://api.modrinth.com/v2";
const USER_AGENT: &str = "AmbarLauncher/1.0.0 (https://github.com/am-development-arch/AmbarLaucher.git mercado_adonis@outlook.com)";

pub fn build_modrinth_client() -> Result<Client, String> {
    let mut headers = header::HeaderMap::new();
    headers.insert(
        header::USER_AGENT,
        header::HeaderValue::from_static(USER_AGENT),
    );

    ClientBuilder::new()
        .default_headers(headers)
        .timeout(Duration::from_secs(30))
        .build()
        .map_err(|e| format!("Error creando cliente HTTP para Modrinth: {}", e))
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ModrinthSearchResponse {
    pub hits: Vec<ModrinthProjectHit>,
    pub offset: u32,
    pub limit: u32,
    pub total_hits: u32,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ModrinthProjectHit {
    pub project_id: String,
    pub slug: String,
    pub title: String,
    pub description: String,
    pub categories: Option<Vec<String>>,
    pub display_categories: Option<Vec<String>>,
    pub client_side: String,
    pub server_side: String,
    pub project_type: String,
    pub downloads: u32,
    pub icon_url: Option<String>,
    pub author: String,
    pub versions: Option<Vec<String>>,
    pub latest_version: Option<String>,
    pub license: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ModrinthProject {
    pub id: String,
    pub slug: String,
    pub title: String,
    pub description: String,
    pub body: String,
    pub client_side: String,
    pub server_side: String,
    pub project_type: String,
    pub downloads: u32,
    pub icon_url: Option<String>,
    pub issues_url: Option<String>,
    pub source_url: Option<String>,
    pub wiki_url: Option<String>,
    pub discord_url: Option<String>,
    pub donation_urls: Option<Vec<serde_json::Value>>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ModrinthVersion {
    pub id: String,
    pub project_id: String,
    pub author_id: String,
    pub featured: bool,
    pub name: String,
    pub version_number: String,
    pub changelog: Option<String>,
    pub dependencies: Option<Vec<serde_json::Value>>,
    pub game_versions: Vec<String>,
    pub version_type: String, // "release", "beta", "alpha"
    pub loaders: Vec<String>,
    pub featured_version: Option<bool>,
    pub files: Vec<ModrinthFile>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ModrinthFile {
    pub hashes: ModrinthHashes,
    pub url: String,
    pub filename: String,
    pub primary: bool,
    pub size: u64,
    pub file_type: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ModrinthHashes {
    pub sha1: String,
    pub sha512: String,
}

/// Realiza una búsqueda en Modrinth con filtros de versión, loader y tipo de proyecto
pub async fn search_projects(
    query: &str,
    project_type: &str,
    game_version: Option<&str>,
    loader: Option<&str>,
    limit: u32,
    offset: u32,
    index: Option<&str>,
) -> Result<ModrinthSearchResponse, String> {
    let client = build_modrinth_client()?;
    let mut facets = Vec::new();
    
    facets.push(format!("[\"project_type:{}\"]", project_type));
    
    if let Some(v) = game_version {
        if !v.is_empty() {
            facets.push(format!("[\"versions:{}\"]", v));
        }
    }
    
    if let Some(l) = loader {
        if !l.is_empty() && project_type != "resourcepack" && project_type != "shader" && project_type != "datapack" {
            facets.push(format!("[\"categories:{}\"]", l));
        }
    }

    let facets_str = format!("[{}]", facets.join(","));
    let mut params = vec![
        ("query".to_string(), query.to_string()),
        ("limit".to_string(), limit.to_string()),
        ("offset".to_string(), offset.to_string()),
    ];

    if let Some(idx) = index {
        if !idx.is_empty() {
            params.push(("index".to_string(), idx.to_string()));
        }
    }

    if !facets.is_empty() {
        params.push(("facets".to_string(), facets_str));
    }

    let url = format!("{}/search", MODRINTH_API_URL);
    let res = client.get(&url).query(&params).send().await.map_err(|e| e.to_string())?;

    if res.status().is_success() {
        let response: ModrinthSearchResponse = res.json().await.map_err(|e| e.to_string())?;
        Ok(response)
    } else {
        Err(format!("Error de Modrinth API: {}", res.status()))
    }
}

pub async fn get_project(project_id: &str) -> Result<ModrinthProject, String> {
    let client = build_modrinth_client()?;
    let url = format!("{}/project/{}", MODRINTH_API_URL, project_id);
    let res = client.get(&url).send().await.map_err(|e| e.to_string())?;

    if res.status().is_success() {
        let project: ModrinthProject = res.json().await.map_err(|e| e.to_string())?;
        Ok(project)
    } else {
        Err(format!("Error de Modrinth API obteniendo proyecto: {}", res.status()))
    }
}

pub async fn get_project_versions(
    project_id: &str,
    game_version: Option<&str>,
    loader: Option<&str>,
) -> Result<Vec<ModrinthVersion>, String> {
    let client = build_modrinth_client()?;
    let url = format!("{}/project/{}/version", MODRINTH_API_URL, project_id);
    
    let mut query = Vec::new();
    if let Some(v) = game_version {
        if !v.is_empty() {
            query.push(("game_versions", format!("[\"{}\"]", v)));
        }
    }
    if let Some(l) = loader {
        if !l.is_empty() {
            query.push(("loaders", format!("[\"{}\"]", l)));
        }
    }

    let req = client.get(&url);
    let req = if !query.is_empty() { req.query(&query) } else { req };

    let res = req.send().await.map_err(|e| e.to_string())?;

    if res.status().is_success() {
        let versions: Vec<ModrinthVersion> = res.json().await.map_err(|e| e.to_string())?;
        Ok(versions)
    } else {
        Err(format!("Error de Modrinth API obteniendo versiones: {}", res.status()))
    }
}

pub async fn get_version(version_id: &str) -> Result<ModrinthVersion, String> {
    let client = build_modrinth_client()?;
    let url = format!("{}/version/{}", MODRINTH_API_URL, version_id);
    let res = client.get(&url).send().await.map_err(|e| e.to_string())?;

    if res.status().is_success() {
        let version: ModrinthVersion = res.json().await.map_err(|e| e.to_string())?;
        Ok(version)
    } else {
        Err(format!("Error de Modrinth API obteniendo la versión {}: {}", version_id, res.status()))
    }
}
