use serde::{Deserialize, Serialize};
use reqwest::Client;
use std::collections::HashMap;
use crate::download::downloader::{download_file_with_retry, emit_download_log};
use crate::instance::manager::InstanceManager;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ForgeVersionEntry {
    pub version: String,
    pub is_recommended: bool,
}

#[derive(Debug, Deserialize)]
struct ForgePromotionsSlim {
    pub promos: HashMap<String, String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NeoForgeVersionEntry {
    pub version: String,
}

/// Obtiene la lista de versiones de Forge disponibles para una versión de Minecraft
pub async fn fetch_forge_versions(client: &Client, game_version: &str) -> Result<Vec<ForgeVersionEntry>, String> {
    let url = "https://files.minecraftforge.net/net/minecraftforge/forge/promotions_slim.json";
    tracing::info!("Obteniendo lista de promociones Forge desde {}", url);

    let res = client.get(url).send().await.map_err(|e| format!("Error conectando a Forge: {}", e))?;
    if !res.status().is_success() {
        return Err(format!("Forge API devolvió status {}", res.status()));
    }

    let slim: ForgePromotionsSlim = res.json().await.map_err(|e| format!("Error deserializando Forge promos: {}", e))?;

    let rec_key = format!("{}-recommended", game_version);
    let latest_key = format!("{}-latest", game_version);

    let recommended_build = slim.promos.get(&rec_key);
    let latest_build = slim.promos.get(&latest_key);

    let mut result = Vec::new();

    if let Some(build) = recommended_build {
        result.push(ForgeVersionEntry {
            version: format!("{}-{}", game_version, build),
            is_recommended: true,
        });
    }

    if let Some(build) = latest_build {
        let full_ver = format!("{}-{}", game_version, build);
        if !result.iter().any(|r| r.version == full_ver) {
            result.push(ForgeVersionEntry {
                version: full_ver,
                is_recommended: false,
            });
        }
    }

    Ok(result)
}

/// Obtiene la lista de versiones de NeoForge dinámicamente incluyendo 26.2.x y posteriores
pub async fn fetch_neoforge_versions(client: &Client, game_version: &str) -> Result<Vec<NeoForgeVersionEntry>, String> {
    let url = "https://maven.neoforged.net/releases/net/neoforged/neoforge/maven-metadata.xml";
    tracing::info!("Obteniendo catálogo completo de NeoForge para MC {} desde {}", game_version, url);

    let res = client.get(url).send().await.map_err(|e| format!("Error conectando a NeoForge Maven: {}", e))?;
    if !res.status().is_success() {
        return Err(format!("NeoForge Maven devolvió status {}", res.status()));
    }

    let xml_text = res.text().await.map_err(|e| format!("Error leyendo XML NeoForge: {}", e))?;

    let prefix = if let Some(stripped) = game_version.strip_prefix("1.") {
        let parts: Vec<&str> = stripped.split('.').collect();
        if parts.len() == 1 {
            format!("{}.0", parts[0])
        } else {
            format!("{}.{}", parts[0], parts[1])
        }
    } else {
        game_version.to_string()
    };

    let mut all_versions = Vec::new();
    let mut matching_versions = Vec::new();

    for line in xml_text.lines() {
        if line.contains("<version>") && line.contains("</version>") {
            let v = line.trim()
                .replace("<version>", "")
                .replace("</version>", "");

            if v.starts_with(&prefix) {
                matching_versions.push(NeoForgeVersionEntry { version: v.clone() });
            }
            all_versions.push(NeoForgeVersionEntry { version: v });
        }
    }

    matching_versions.reverse();
    all_versions.reverse();

    if !matching_versions.is_empty() {
        Ok(matching_versions)
    } else {
        all_versions.truncate(30);
        Ok(all_versions)
    }
}

/// Extrae version.json o versionInfo desde el archivo JAR del instalador oficial de Forge
pub fn extract_forge_version_json(installer_bytes: &[u8]) -> Result<String, String> {
    let reader = std::io::Cursor::new(installer_bytes);
    let mut zip = zip::ZipArchive::new(reader)
        .map_err(|e| format!("Error abriendo paquete instalador de Forge: {}", e))?;

    // 1. Intentar extraer version.json directo de la raíz del zip
    if let Ok(mut file) = zip.by_name("version.json") {
        let mut content = String::new();
        std::io::Read::read_to_string(&mut file, &mut content)
            .map_err(|e| format!("Error leyendo version.json de installer: {}", e))?;
        return Ok(content);
    }

    // 2. Intentar extraer de install_profile.json -> versionInfo
    if let Ok(mut file) = zip.by_name("install_profile.json") {
        let mut content = String::new();
        std::io::Read::read_to_string(&mut file, &mut content)
            .map_err(|e| format!("Error leyendo install_profile.json: {}", e))?;
        let v: serde_json::Value = serde_json::from_str(&content)
            .map_err(|e| format!("Error parseando install_profile.json: {}", e))?;
        if let Some(v_info) = v.get("versionInfo") {
            return Ok(v_info.to_string());
        }
        if let Some(v_info) = v.get("version") {
            return Ok(v_info.to_string());
        }
    }

    Err("El instalador de Forge no contiene version.json ni versionInfo válido".to_string())
}

/// Garantiza que todas las librerías requeridas de Forge estén descargadas interpretando fielmente su version.json
pub async fn ensure_forge_libraries(
    client: &Client,
    game_version: &str,
    forge_version: &str,
    app_handle: Option<&tauri::AppHandle>,
    instance_name: &str,
) -> Result<Vec<String>, String> {
    let lib_base = InstanceManager::get_instance_libraries_dir(instance_name);
    let mut downloaded_files = Vec::new();

    let f_ver = if forge_version.is_empty() {
        format!("{}-latest", game_version)
    } else {
        forge_version.to_string()
    };

    let build_number = f_ver.split('.').last().unwrap_or(&f_ver);
    emit_download_log(app_handle, &format!("Obteniendo metadatos oficiales del instalador Forge {} (Build {})...", f_ver, build_number));

    let installer_urls = vec![
        format!("https://bmclapi2.bangbang93.com/forge/download/{}", build_number),
        format!("https://maven.minecraftforge.net/net/minecraftforge/forge/{}-{}/forge-{}-{}-installer.jar", f_ver, game_version, f_ver, game_version),
        format!("https://maven.minecraftforge.net/net/minecraftforge/forge/{}/forge-{}-installer.jar", f_ver, f_ver),
        format!("https://bmclapi2.bangbang93.com/maven/net/minecraftforge/forge/{}/forge-{}-installer.jar", f_ver, f_ver),
    ];

    let mut installer_bytes = None;
    for url in &installer_urls {
        if let Ok(res) = client.get(url).send().await {
            if res.status().is_success() {
                if let Ok(b) = res.bytes().await {
                    if b.len() > 1000 {
                        installer_bytes = Some(b);
                        break;
                    }
                }
            }
        }
    }

    if let Some(bytes) = installer_bytes {
        if let Ok(json_str) = extract_forge_version_json(&bytes) {
            tracing::info!("[PRISM SPEC] Extraído version.json oficial desde instalador Forge {} ({} bytes)", f_ver, json_str.len());
            if let Ok(v_val) = serde_json::from_str::<serde_json::Value>(&json_str) {
                if let Some(libs) = v_val.get("libraries").and_then(|l| l.as_array()) {
                    for lib_val in libs {
                        if let Some(name_str) = lib_val.get("name").and_then(|n| n.as_str()) {
                            let parts: Vec<&str> = name_str.split(':').collect();
                            if parts.len() >= 3 {
                                let group_path = parts[0].replace('.', "/");
                                let artifact_name = parts[1];
                                let artifact_ver = parts[2];
                                let classifier = if parts.len() >= 4 { format!("-{}", parts[3]) } else { "".to_string() };
                                let jar_filename = format!("{}-{}{}.jar", artifact_name, artifact_ver, classifier);
                                let rel_path = format!("{}/{}/{}/{}", group_path, artifact_name, artifact_ver, jar_filename);
                                let target_path = lib_base.join(&rel_path);

                                let lib_urls = if let Some(url_str) = lib_val.get("url").and_then(|u| u.as_str()) {
                                    vec![
                                        format!("{}{}", url_str, rel_path),
                                        format!("https://bmclapi2.bangbang93.com/maven/{}", rel_path),
                                        format!("https://maven.minecraftforge.net/{}", rel_path),
                                    ]
                                } else {
                                    vec![
                                        format!("https://bmclapi2.bangbang93.com/maven/{}", rel_path),
                                        format!("https://maven.minecraftforge.net/{}", rel_path),
                                        format!("https://repo1.maven.org/maven2/{}", rel_path),
                                        format!("https://libraries.minecraft.net/{}", rel_path),
                                    ]
                                };

                                for lurl in lib_urls {
                                    if download_file_with_retry(
                                        client,
                                        &lurl,
                                        &target_path,
                                        None,
                                        &jar_filename,
                                        Some(game_version),
                                        app_handle,
                                    ).await.is_ok() {
                                        downloaded_files.push(target_path.to_string_lossy().to_string());
                                        break;
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    // Fallback directo para garantizar dependencias clave de Forge
    let lw_target = lib_base.join("net/minecraft/launchwrapper/1.12/launchwrapper-1.12.jar");
    if !lw_target.exists() {
        let _ = download_file_with_retry(client, "https://repo1.maven.org/maven2/net/minecraft/launchwrapper/1.12/launchwrapper-1.12.jar", &lw_target, None, "launchwrapper-1.12.jar", Some(game_version), app_handle).await;
    }
    if lw_target.exists() && !downloaded_files.contains(&lw_target.to_string_lossy().to_string()) {
        downloaded_files.push(lw_target.to_string_lossy().to_string());
    }

    Ok(downloaded_files)
}

/// Garantiza que todas las librerías requeridas de NeoForge estén descargadas
pub async fn ensure_neoforge_libraries(
    client: &Client,
    game_version: &str,
    neoforge_version: &str,
    app_handle: Option<&tauri::AppHandle>,
    instance_name: &str,
) -> Result<Vec<String>, String> {
    let lib_base = InstanceManager::get_instance_libraries_dir(instance_name);
    let mut downloaded_files = Vec::new();

    emit_download_log(app_handle, &format!("Verificando librerías de NeoForge para MC {}...", game_version));

    let nf_ver = if neoforge_version.is_empty() {
        format!("{}.0-latest", game_version)
    } else {
        neoforge_version.to_string()
    };

    let neoforge_jar_name = format!("neoforge-{}.jar", nf_ver);
    let neoforge_target = lib_base.join(format!("net/neoforged/neoforge/{}/{}", nf_ver, neoforge_jar_name));

    let neoforge_urls = vec![
        format!("https://maven.neoforged.net/releases/net/neoforged/neoforge/{}/{}", nf_ver, neoforge_jar_name),
        format!("https://bmclapi2.bangbang93.com/maven/net/neoforged/neoforge/{}/{}", nf_ver, neoforge_jar_name),
        format!("https://maven.neoforged.net/releases/net/neoforged/neoforge/{}/neoforge-{}-universal.jar", nf_ver, nf_ver),
    ];

    for url in neoforge_urls {
        if download_file_with_retry(
            client,
            &url,
            &neoforge_target,
            None,
            &neoforge_jar_name,
            Some(game_version),
            app_handle,
        ).await.is_ok() {
            downloaded_files.push(neoforge_target.to_string_lossy().to_string());
            break;
        }
    }

    Ok(downloaded_files)
}
