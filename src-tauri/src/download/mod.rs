pub mod manifest;
pub mod java;
pub mod natives;
pub mod downloader;

use reqwest::Client;
pub use manifest::{fetch_version_manifest, VersionManifest};
pub use downloader::{download_minecraft_version, DownloadProgressEvent, DownloadErrorEvent};
pub use java::{ensure_java_runtime, get_required_java_version};
use crate::settings::config::load_settings;

#[tauri::command]
pub async fn get_version_manifest() -> Result<VersionManifest, String> {
    let client = Client::new();
    fetch_version_manifest(&client).await
}

#[tauri::command]
pub async fn download_version(
    version_id: String,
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
    let _ = ensure_java_runtime(&client, &version_id).await?;

    // 3. Descargar versión completa (Client, Librerías, Assets, Natives)
    download_minecraft_version(
        &client,
        &version_id,
        &entry.url,
        settings.max_concurrent_downloads,
        Some(&app_handle),
    ).await
}
