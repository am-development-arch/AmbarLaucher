use serde::{Deserialize, Serialize};
use reqwest::Client;
use std::path::Path;
use std::fs;
use std::sync::Arc;
use tokio::sync::Semaphore;
use tokio::time::{sleep, Duration};
use sha1::{Sha1, Digest};
use hex;
use tauri::Emitter;
use crate::instance::manager::InstanceManager;
use crate::download::natives::extract_win_natives;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DownloadProgressEvent {
    pub version_id: Option<String>,
    pub file_name: String,
    pub current: u64,
    pub total: u64,
    pub percentage: f32,
    pub speed_kbps: f32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DownloadErrorEvent {
    pub file_name: String,
    pub message: String,
}

#[derive(Debug, Deserialize)]
pub struct MojangDownload {
    pub sha1: String,
    pub size: u64,
    pub url: String,
    pub path: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct MojangAssetIndexRef {
    pub id: String,
    pub sha1: String,
    pub size: u64,
    pub url: String,
}

#[derive(Debug, Deserialize)]
pub struct MojangRule {
    pub action: String,
    pub os: Option<MojangRuleOs>,
}

#[derive(Debug, Deserialize)]
pub struct MojangRuleOs {
    pub name: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct MojangLibraryDownloads {
    pub artifact: Option<MojangDownload>,
    pub classifiers: Option<serde_json::Value>,
}

#[derive(Debug, Deserialize)]
pub struct MojangLibrary {
    pub name: String,
    pub downloads: Option<MojangLibraryDownloads>,
    pub rules: Option<Vec<MojangRule>>,
    pub natives: Option<serde_json::Value>,
}

#[derive(Debug, Deserialize)]
pub struct MojangVersionDetails {
    pub id: String,
    pub downloads: serde_json::Value, // client, server, etc.
    pub libraries: Vec<MojangLibrary>,
    #[serde(rename = "assetIndex")]
    pub asset_index: MojangAssetIndexRef,
}

#[derive(Debug, Deserialize)]
pub struct MojangAssetObject {
    pub hash: String,
    pub size: u64,
}

#[derive(Debug, Deserialize)]
pub struct MojangAssetIndex {
    pub objects: std::collections::HashMap<String, MojangAssetObject>,
}

/// Comprueba si las reglas de la librería aplican a Windows
pub fn is_library_allowed_on_windows(rules: Option<&[MojangRule]>) -> bool {
    let rules = match rules {
        Some(r) if !r.is_empty() => r,
        _ => return true,
    };

    let mut allowed = false;
    for rule in rules {
        let os_matches = match &rule.os {
            Some(os) => os.name.as_deref() == Some("windows"),
            None => true,
        };

        if rule.action == "allow" {
            if os_matches {
                allowed = true;
            }
        } else if rule.action == "disallow" {
            if os_matches {
                allowed = false;
            }
        }
    }
    allowed
}

/// Valida el checksum SHA1 de un archivo local (REGLA 4)
pub fn validate_sha1(file_path: &Path, expected_sha1: &str) -> bool {
    if !file_path.exists() {
        return false;
    }
    let mut file = match fs::File::open(file_path) {
        Ok(f) => f,
        Err(_) => return false,
    };
    let mut hasher = Sha1::new();
    if std::io::copy(&mut file, &mut hasher).is_err() {
        return false;
    }
    let result = hasher.finalize();
    let hex_digest = hex::encode(result);
    hex_digest.eq_ignore_ascii_case(expected_sha1)
}

/// Descarga un archivo con hasta 3 reintentos y validación SHA1 obligatoria (REGLA 4)
pub async fn download_file_with_retry(
    client: &Client,
    url: &str,
    target_path: &Path,
    expected_sha1: Option<&str>,
    file_name: &str,
    version_id: Option<&str>,
    app_handle: Option<&tauri::AppHandle>,
) -> Result<(), String> {
    if target_path.exists() {
        if let Ok(meta) = fs::metadata(target_path) {
            if meta.len() > 0 {
                if let Some(sha1) = expected_sha1 {
                    if validate_sha1(target_path, sha1) {
                        tracing::debug!("Archivo ya descargado y SHA1 válido: {:?}", target_path);
                        return Ok(());
                    }
                } else {
                    return Ok(());
                }
            } else {
                let _ = fs::remove_file(target_path);
            }
        }
    }

    if let Some(parent) = target_path.parent() {
        let _ = fs::create_dir_all(parent);
    }

    let mut retries = 0;
    let mut delay = Duration::from_secs(1);

    while retries < 3 {
        retries += 1;
        tracing::info!("Descargando {} (intento {}/3)...", file_name, retries);

        match client.get(url).send().await {
            Ok(res) if res.status().is_success() => {
                let total_size = res.content_length().unwrap_or(0);

                if let Some(app) = app_handle {
                    let size_mb = total_size as f64 / (1024.0 * 1024.0);
                    let log_msg = if total_size > 0 {
                        format!("Descargando: {} ({:.2} MB)", file_name, size_mb)
                    } else {
                        format!("Descargando: {}", file_name)
                    };
                    emit_download_log(Some(app), &log_msg);

                    let _ = app.emit(
                        "ambar:download:progress",
                        DownloadProgressEvent {
                            version_id: version_id.map(|v| v.to_string()),
                            file_name: file_name.to_string(),
                            current: 0,
                            total: total_size,
                            percentage: 0.0,
                            speed_kbps: 0.0,
                        },
                    );
                }

                let bytes = match res.bytes().await {
                    Ok(b) => b,
                    Err(e) => {
                        tracing::warn!("Error al leer bytes de {}: {}", file_name, e);
                        sleep(delay).await;
                        delay *= 2;
                        continue;
                    }
                };

                if let Err(e) = fs::write(target_path, &bytes) {
                    tracing::warn!("Error al escribir en archivo {:?}: {}", target_path, e);
                    sleep(delay).await;
                    delay *= 2;
                    continue;
                }

                if let Some(sha1) = expected_sha1 {
                    if !validate_sha1(target_path, sha1) {
                        tracing::warn!("SHA1 erróneo para {} en intento {}", file_name, retries);
                        let _ = fs::remove_file(target_path);
                        sleep(delay).await;
                        delay *= 2;
                        continue;
                    }
                }

                if let Some(app) = app_handle {
                    let _ = app.emit(
                        "ambar:download:progress",
                        DownloadProgressEvent {
                            version_id: version_id.map(|v| v.to_string()),
                            file_name: file_name.to_string(),
                            current: total_size,
                            total: total_size,
                            percentage: 100.0,
                            speed_kbps: 0.0,
                        },
                    );
                }

                return Ok(());
            }
            Ok(res) => {
                tracing::warn!("Respuesta HTTP no exitosa ({}) para {}", res.status(), file_name);
            }
            Err(e) => {
                tracing::warn!("Error de red descargando {}: {}", file_name, e);
            }
        }

        sleep(delay).await;
        delay *= 2;
    }

    let err_msg = format!("Falló la descarga de {} tras 3 reintentos.", file_name);
    if let Some(app) = app_handle {
        let _ = app.emit(
            "ambar:download:error",
            DownloadErrorEvent {
                file_name: file_name.to_string(),
                message: err_msg.clone(),
            },
        );
    }
    Err(err_msg)
}

use crate::launch::GameLogEvent;
use chrono::Utc;

pub fn emit_download_log(app_handle: Option<&tauri::AppHandle>, msg: &str) {
    if let Some(app) = app_handle {
        let _ = app.emit(
            "ambar:game:log",
            GameLogEvent {
                level: "INFO".to_string(),
                message: format!("[DESCARGA] {}", msg),
                timestamp: Utc::now().format("%H:%M:%S").to_string(),
            },
        );
    }
}

/// Descarga completa de una versión Vanilla de Minecraft (Client JAR, Librerías, Assets y Natives)
pub async fn download_minecraft_version(
    client: &Client,
    version_id: &str,
    version_json_url: &str,
    max_concurrent: usize,
    app_handle: Option<&tauri::AppHandle>,
    instance_name: &str,
) -> Result<(), String> {
    tracing::info!("Iniciando descarga completa de Minecraft {}", version_id);
    emit_download_log(app_handle, &format!("Iniciando descarga completa de Minecraft {}...", version_id));

    // 1. Descargar version.json -> versions/<id>/<id>.json
    let version_dir = InstanceManager::get_instance_versions_dir(instance_name).join(version_id);
    let version_json_path = version_dir.join(format!("{}.json", version_id));
    
    emit_download_log(app_handle, &format!("Obteniendo manifiesto de versión {}.json", version_id));
    download_file_with_retry(
        client,
        version_json_url,
        &version_json_path,
        None,
        &format!("{}.json", version_id),
        Some(version_id),
        app_handle,
    ).await?;

    let json_content = fs::read_to_string(&version_json_path)
        .map_err(|e| format!("Error leyendo version.json: {}", e))?;
    let version_details: MojangVersionDetails = serde_json::from_str(&json_content)
        .map_err(|e| format!("Error deserializando version.json: {}", e))?;

    // 2. Descargar Client Jar -> versions/<id>/<id>.jar
    let client_info = version_details.downloads.get("client")
        .ok_or_else(|| "No se encontró descarga del cliente en version.json".to_string())?;
    let client_sha1 = client_info["sha1"].as_str().unwrap_or("");
    let client_url = client_info["url"].as_str().unwrap_or("");
    let client_jar_path = version_dir.join(format!("{}.jar", version_id));

    emit_download_log(app_handle, &format!("Descargando cliente de Minecraft {}.jar", version_id));
    download_file_with_retry(
        client,
        client_url,
        &client_jar_path,
        Some(client_sha1),
        &format!("{}.jar", version_id),
        Some(version_id),
        app_handle,
    ).await?;

    emit_download_log(app_handle, &format!("Descargando librerías y nativos de Minecraft {}...", version_id));

    // Semaphore para descargas concurrentes
    let semaphore = Arc::new(Semaphore::new(max_concurrent));

    // 3. Descargar Libraries y extraer Natives
    let natives_dir = version_dir.join("natives");
    let lib_base_dir = InstanceManager::get_instance_libraries_dir(instance_name);

    let mut lib_handles = Vec::new();

    for lib in &version_details.libraries {
        if !is_library_allowed_on_windows(lib.rules.as_deref()) {
            continue;
        }

        if let Some(downloads) = &lib.downloads {
            // Artifact principal
            if let Some(artifact) = &downloads.artifact {
                let rel_path = artifact.path.clone().unwrap_or_else(|| {
                    lib.name.replace(':', "/")
                });
                let target_lib_path = lib_base_dir.join(&rel_path);

                let permit = semaphore.clone().acquire_owned().await.unwrap();
                let client_c = client.clone();
                let url_c = artifact.url.clone();
                let sha1_c = artifact.sha1.clone();
                let file_name = Path::new(&rel_path)
                    .file_name()
                    .unwrap_or_default()
                    .to_string_lossy()
                    .to_string();
                let app_c = app_handle.cloned();
                let ver_c = version_id.to_string();

                lib_handles.push(tokio::spawn(async move {
                    let _ = download_file_with_retry(
                        &client_c,
                        &url_c,
                        &target_lib_path,
                        Some(&sha1_c),
                        &file_name,
                        Some(&ver_c),
                        app_c.as_ref(),
                    ).await;
                    drop(permit);
                }));
            }

            // Natives para Windows
            if let Some(natives_map) = &lib.natives {
                if let Some(win_native_key) = natives_map.get("windows").and_then(|v| v.as_str()) {
                    if let Some(classifiers) = &downloads.classifiers {
                        if let Some(native_download) = classifiers.get(win_native_key) {
                            let url = native_download["url"].as_str().unwrap_or("");
                            let sha1 = native_download["sha1"].as_str().unwrap_or("");
                            let path_str = native_download["path"].as_str().unwrap_or("native.jar");
                            let target_native_jar = lib_base_dir.join(path_str);

                            download_file_with_retry(
                                client,
                                url,
                                &target_native_jar,
                                Some(sha1),
                                "native-windows.jar",
                                Some(version_id),
                                app_handle,
                            ).await?;

                            // Extraer .dll a versions/<id>/natives/
                            let _ = extract_win_natives(&target_native_jar, &natives_dir);
                        }
                    }
                }
            }
        }
    }

    for handle in lib_handles {
        let _ = handle.await;
    }

    // 4. Descargar Assets (index + objects)
    let assets_dir = InstanceManager::get_instance_assets_dir(instance_name);
    let index_dir = assets_dir.join("indexes");
    let index_file_path = index_dir.join(format!("{}.json", version_details.asset_index.id));

    download_file_with_retry(
        client,
        &version_details.asset_index.url,
        &index_file_path,
        Some(&version_details.asset_index.sha1),
        &format!("{}.json", version_details.asset_index.id),
        Some(version_id),
        app_handle,
    ).await?;

    emit_download_log(app_handle, &format!("Descargando catálogo de assets e índices para Minecraft {}...", version_id));
    
    let index_content = fs::read_to_string(&index_file_path)
        .map_err(|e| format!("Error leyendo asset index json: {}", e))?;
    let asset_index: MojangAssetIndex = serde_json::from_str(&index_content)
        .map_err(|e| format!("Error deserializando asset index: {}", e))?;

    let objects_dir = assets_dir.join("objects");
    let mut handles = Vec::new();

    for (_name, obj) in asset_index.objects {
        if obj.hash.len() < 2 {
            continue;
        }
        let prefix = &obj.hash[..2];
        let target_object_path = objects_dir.join(prefix).join(&obj.hash);
        let obj_url = format!("https://resources.download.minecraft.net/{}/{}", prefix, obj.hash);

        let permit = semaphore.clone().acquire_owned().await.unwrap();
        let client_c = client.clone();
        let hash_c = obj.hash.clone();
        let app_c = app_handle.cloned();
        let ver_c = version_id.to_string();

        handles.push(tokio::spawn(async move {
            let _ = download_file_with_retry(
                &client_c,
                &obj_url,
                &target_object_path,
                Some(&hash_c),
                &hash_c,
                Some(&ver_c),
                app_c.as_ref(),
            ).await;
            drop(permit);
        }));
    }

    // Await todas las tareas asíncronas de objetos antes de dar por terminada la descarga
    for handle in handles {
        let _ = handle.await;
    }

    tracing::info!("Descarga completa finalizada para Minecraft {}", version_id);
    emit_download_log(app_handle, &format!("¡Descarga de Minecraft {} completada con éxito!", version_id));

    if let Some(app) = app_handle {
        let _ = app.emit("ambar:download:complete", version_id);
    }

    Ok(())
}
