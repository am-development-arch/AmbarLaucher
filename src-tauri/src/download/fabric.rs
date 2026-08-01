use serde::{Deserialize, Serialize};
use reqwest::Client;
use crate::download::downloader::download_file_with_retry;
use crate::instance::manager::InstanceManager;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FabricGameVersion {
    pub version: String,
    pub stable: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FabricLoaderVersion {
    pub version: String,
    pub stable: bool,
}

#[derive(Debug, Deserialize)]
struct FabricMetaLoaderEntry {
    pub loader: FabricLoaderVersion,
}

#[derive(Debug, Deserialize)]
pub struct FabricProfileLibrary {
    pub name: String,
    pub url: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FabricProfileJson {
    pub id: String,
    pub inherits_from: Option<String>,
    pub main_class: String,
    pub libraries: Vec<FabricProfileLibrary>,
}

/// Obtiene las versiones de juego de Minecraft soportadas oficialmente por Fabric
pub async fn fetch_fabric_game_versions(client: &Client) -> Result<Vec<FabricGameVersion>, String> {
    let url = "https://meta.fabricmc.net/v2/versions/game";
    tracing::info!("Obteniendo versiones de juego soportadas por Fabric desde {}", url);

    let res = client.get(url).send().await.map_err(|e| format!("Error conectando a Fabric Meta: {}", e))?;
    if !res.status().is_success() {
        return Err(format!("Fabric Meta devolvió status {}", res.status()));
    }

    let list: Vec<FabricGameVersion> = res.json().await.map_err(|e| format!("Error parseando versiones de juego Fabric: {}", e))?;
    Ok(list)
}

/// Obtiene la lista de versiones del loader de Fabric para una versión de Minecraft dada
pub async fn fetch_fabric_loader_versions(client: &Client, game_version: &str) -> Result<Vec<FabricLoaderVersion>, String> {
    let url = format!("https://meta.fabricmc.net/v2/versions/loader/{}", game_version);
    tracing::info!("Obteniendo versiones de Fabric loader desde {}", url);

    let res = client.get(&url).send().await.map_err(|e| format!("Error conectando a Fabric Meta: {}", e))?;
    if !res.status().is_success() {
        return Err(format!("Fabric Meta devolvió status {}", res.status()));
    }

    let entries: Vec<FabricMetaLoaderEntry> = res.json().await.map_err(|e| format!("Error parseando versiones Fabric: {}", e))?;
    Ok(entries.into_iter().map(|e| e.loader).collect())
}

/// Obtiene el profile.json de Fabric para una versión de Minecraft y Fabric Loader dada
pub async fn fetch_fabric_profile_json(client: &Client, game_version: &str, loader_version: &str) -> Result<FabricProfileJson, String> {
    let url = format!(
        "https://meta.fabricmc.net/v2/versions/loader/{}/{}/profile/json",
        game_version, loader_version
    );
    tracing::info!("Descargando Fabric profile.json desde {}", url);

    let res = client.get(&url).send().await.map_err(|e| format!("Error solicitando Fabric profile: {}", e))?;
    if !res.status().is_success() {
        return Err(format!("Error obteniendo profile Fabric ({})", res.status()));
    }

    let profile: FabricProfileJson = res.json().await.map_err(|e| format!("Error deserializando Fabric profile JSON: {}", e))?;
    Ok(profile)
}

/// Descarga las librerías necesarias de Fabric a la carpeta libraries/ de Ámbar
pub async fn download_fabric_libraries(
    client: &Client,
    profile: &FabricProfileJson,
    app_handle: Option<&tauri::AppHandle>,
    instance_name: &str,
) -> Result<Vec<String>, String> {
    let lib_base_dir = InstanceManager::get_instance_libraries_dir(instance_name);
    let mut downloaded_paths = Vec::new();

    for lib in &profile.libraries {
        let parts: Vec<&str> = lib.name.split(':').collect();
        if parts.len() >= 3 {
            let domain = parts[0].replace('.', "/");
            let name = parts[1];
            let version = parts[2];
            let jar_filename = format!("{}-{}.jar", name, version);
            let full_rel_path = format!("{}/{}/{}/{}", domain, name, version, jar_filename);
            let target_path = lib_base_dir.join(&full_rel_path);

            let download_url = if lib.url.ends_with('/') {
                format!("{}{}", lib.url, full_rel_path)
            } else {
                format!("{}/{}", lib.url, full_rel_path)
            };

            download_file_with_retry(
                client,
                &download_url,
                &target_path,
                None,
                &jar_filename,
                Some(&profile.id),
                app_handle,
            ).await?;

            downloaded_paths.push(target_path.to_string_lossy().to_string());
        }
    }

    Ok(downloaded_paths)
}
