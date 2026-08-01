pub mod manifest;
pub mod java;
pub mod natives;
pub mod downloader;
pub mod fabric;
pub mod forge;

use reqwest::Client;
pub use manifest::{fetch_version_manifest, VersionManifest};
pub use downloader::{download_minecraft_version, DownloadProgressEvent, DownloadErrorEvent};
pub use java::{ensure_java_runtime, get_required_java_version};
pub use fabric::{fetch_fabric_loader_versions, fetch_fabric_game_versions, fetch_fabric_profile_json, download_fabric_libraries, FabricLoaderVersion, FabricGameVersion};
pub use forge::{fetch_forge_versions, fetch_neoforge_versions, ensure_forge_libraries, ForgeVersionEntry, NeoForgeVersionEntry};
use crate::settings::config::load_settings;

#[tauri::command]
pub async fn get_version_manifest() -> Result<VersionManifest, String> {
    let client = Client::new();
    fetch_version_manifest(&client).await
}

#[tauri::command]
pub async fn get_fabric_game_versions() -> Result<Vec<FabricGameVersion>, String> {
    let client = Client::new();
    fetch_fabric_game_versions(&client).await
}

#[tauri::command]
pub async fn get_fabric_versions(game_version: String) -> Result<Vec<FabricLoaderVersion>, String> {
    let client = Client::new();
    fetch_fabric_loader_versions(&client, &game_version).await
}

#[tauri::command]
pub async fn get_forge_versions(game_version: String) -> Result<Vec<ForgeVersionEntry>, String> {
    let client = Client::new();
    fetch_forge_versions(&client, &game_version).await
}

#[tauri::command]
pub async fn get_neoforge_versions(game_version: String) -> Result<Vec<NeoForgeVersionEntry>, String> {
    let client = Client::new();
    fetch_neoforge_versions(&client, &game_version).await
}

#[tauri::command]
pub async fn download_version(
    version_id: String,
    mod_loader: Option<String>,
    loader_version: Option<String>,
    instance_name: String,
    app_handle: tauri::AppHandle,
) -> Result<(), String> {
    let client = Client::new();
    let settings = load_settings();

    // 1. Obtener manifest para encontrar la URL del version.json
    let manifest = fetch_version_manifest(&client).await?;
    let entry = manifest
        .versions
        .iter()
        .find(|v| v.id == version_id)
        .ok_or_else(|| format!("La versión {} no existe en el manifest de Mojang.", version_id))?;

    // 2. Garantizar que Java adecuado esté disponible (REGLA 3)
    let _ = ensure_java_runtime(&client, &version_id, Some(&app_handle)).await?;

    // 3. Descargar versión completa base (Client, Librerías Vanilla, Assets, Natives)
    download_minecraft_version(
        &client,
        &version_id,
        &entry.url,
        settings.max_concurrent_downloads,
        Some(&app_handle),
        &instance_name,
    ).await?;

    // 4. Si la instancia tiene Mod Loader (Fabric / Forge / NeoForge), descargar sus librerías específicas
    if let Some(loader) = &mod_loader {
        let loader_ver = loader_version.as_deref().unwrap_or("");
        if loader == "fabric" {
            let profile = fabric::fetch_fabric_profile_json(&client, &version_id, loader_ver).await?;
            let _ = fabric::download_fabric_libraries(&client, &profile, Some(&app_handle), &instance_name).await?;
        } else if loader == "forge" {
            let _ = forge::ensure_forge_libraries(&client, &version_id, loader_ver, Some(&app_handle), &instance_name).await?;
        } else if loader == "neoforge" {
            let _ = forge::ensure_neoforge_libraries(&client, &version_id, loader_ver, Some(&app_handle), &instance_name).await?;
        }
    }

    Ok(())
}
