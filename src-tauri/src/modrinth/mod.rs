pub mod api;
pub mod installer;

use std::fs;
use serde::{Deserialize, Serialize};
use crate::instance::manager::InstanceManager;
use api::{search_projects, get_project, get_project_versions, ModrinthSearchResponse, ModrinthProject, ModrinthVersion};
use installer::install_version;

#[derive(Debug, Serialize, Deserialize)]
pub struct WorldInfo {
    pub name: String,
    pub path: String,
}

#[tauri::command]
pub async fn modrinth_search(
    query: String,
    project_type: String,
    game_version: Option<String>,
    loader: Option<String>,
    limit: Option<u32>,
    offset: Option<u32>,
    index: Option<String>,
) -> Result<ModrinthSearchResponse, String> {
    search_projects(
        &query,
        &project_type,
        game_version.as_deref(),
        loader.as_deref(),
        limit.unwrap_or(20),
        offset.unwrap_or(0),
        index.as_deref(),
    ).await
}

#[tauri::command]
pub async fn modrinth_get_project(project_id: String) -> Result<ModrinthProject, String> {
    get_project(&project_id).await
}

#[tauri::command]
pub async fn modrinth_get_versions(
    project_id: String,
    game_version: Option<String>,
    loader: Option<String>,
) -> Result<Vec<ModrinthVersion>, String> {
    get_project_versions(&project_id, game_version.as_deref(), loader.as_deref()).await
}

#[tauri::command]
pub async fn modrinth_install_version(
    version_id: String,
    instance_name: String,
    project_type: String,
    world_name: Option<String>,
) -> Result<String, String> {
    install_version(
        &version_id,
        &instance_name,
        &project_type,
        world_name.as_deref(),
    ).await
}

#[tauri::command]
pub async fn get_instance_worlds(instance_name: String) -> Result<Vec<WorldInfo>, String> {
    let instance_dir = InstanceManager::get_instance_dir(&instance_name);
    if !instance_dir.exists() {
        return Err(format!("La instancia '{}' no existe", instance_name));
    }

    let saves_dir = instance_dir.join("saves");
    let mut worlds = Vec::new();

    if saves_dir.exists() {
        if let Ok(entries) = fs::read_dir(&saves_dir) {
            for entry in entries.flatten() {
                if entry.path().is_dir() {
                    let name = entry.file_name().to_string_lossy().to_string();
                    worlds.push(WorldInfo {
                        name,
                        path: entry.path().to_string_lossy().to_string(),
                    });
                }
            }
        }
    }

    Ok(worlds)
}
