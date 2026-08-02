use serde::{Deserialize, Serialize};
use std::process::{Command, Stdio};
use std::io::{BufRead, BufReader};
use std::fs;
use std::time::Instant;
use chrono::Utc;
use tauri::Emitter;
use reqwest::Client;
use encoding_rs::WINDOWS_1252;
use sha1::Digest;

use crate::instance::manager::InstanceManager;
use crate::auth::store::AccountStore;
use crate::auth::get_valid_mc_token;
use crate::download::downloader::{MojangVersionDetails, is_library_allowed_on_windows};
use crate::download::java::{ensure_java_runtime};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GameLogEvent {
    pub level: String,
    pub message: String,
    pub timestamp: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GameStoppedEvent {
    pub instance_name: String,
    pub total_time_seconds: u64,
}

static RUNNING_PIDS: std::sync::Mutex<Vec<(String, u32)>> = std::sync::Mutex::new(Vec::new());

pub fn is_instance_running(name: &str) -> bool {
    let list = RUNNING_PIDS.lock().unwrap();
    list.iter().any(|(n, _)| n == name)
}

fn is_legacy_minecraft_version(version: &str) -> bool {
    let stripped = version.strip_prefix("1.").unwrap_or(version);
    let parts: Vec<&str> = stripped.split('.').collect();
    if let Ok(minor) = parts[0].parse::<u32>() {
        return minor < 13;
    }
    false
}

fn find_jars_in_dir(dir: &std::path::Path, acc: &mut Vec<String>) {
    if let Ok(entries) = std::fs::read_dir(dir) {
        for entry in entries.flatten() {
            let path = entry.path();
            if path.is_dir() {
                find_jars_in_dir(&path, acc);
            } else if path.extension().and_then(|s| s.to_str()) == Some("jar") {
                let p_str = path.to_string_lossy().to_string();
                if !acc.contains(&p_str) {
                    acc.push(p_str);
                }
            }
        }
    }
}

fn get_artifact_key(path_str: &str) -> Option<(String, String)> {
    let norm = path_str.replace('\\', "/");
    if let Some(idx) = norm.find("/libraries/") {
        let rel = &norm[idx + 11..];
        let parts: Vec<&str> = rel.split('/').collect();
        if parts.len() >= 4 {
            let artifact_name = parts[parts.len() - 3].to_string();
            let group_name = parts[..parts.len() - 3].join(".");
            return Some((group_name, artifact_name));
        }
    }
    None
}

fn build_deduplicated_classpath(
    client_jar: String,
    base_libs: &[String],
    loader_libs: &[String],
) -> Vec<String> {
    let mut final_classpath = vec![client_jar];
    let mut loader_keys: std::collections::HashSet<(String, String)> = std::collections::HashSet::new();

    for lib in loader_libs {
        if let Some(key) = get_artifact_key(lib) {
            loader_keys.insert(key);
        }
        if !final_classpath.contains(lib) {
            final_classpath.push(lib.clone());
        }
    }

    for lib in base_libs {
        if let Some(key) = get_artifact_key(lib) {
            if loader_keys.contains(&key) {
                tracing::debug!("Resolución de conflictos de Classpath: Omitiendo librería Vanilla sustituida {:?}", key);
                continue;
            }
        }
        if !final_classpath.contains(lib) {
            final_classpath.push(lib.clone());
        }
    }

    final_classpath
}

#[derive(Debug, Serialize, Deserialize)]
pub struct AuditLibraryItem {
    pub position: usize,
    pub path: String,
    pub maven_coordinate: String,
    pub sha1: String,
}

fn compute_sha1_file(path: &std::path::Path) -> String {
    if let Ok(bytes) = fs::read(path) {
        let mut hasher = sha1::Sha1::new();
        hasher.update(&bytes);
        return hex::encode(hasher.finalize());
    }
    "sha1_error".to_string()
}

fn parse_maven_coordinate_from_path(path_str: &str) -> String {
    let norm = path_str.replace('\\', "/");
    if let Some(idx) = norm.find("/libraries/") {
        let rel = &norm[idx + 11..];
        let parts: Vec<&str> = rel.split('/').collect();
        if parts.len() >= 4 {
            let file_name = parts.last().unwrap_or(&"");
            let artifact_ver = parts[parts.len() - 2];
            let artifact_name = parts[parts.len() - 3];
            let group_name = parts[..parts.len() - 3].join(".");

            let prefix = format!("{}-{}-", artifact_name, artifact_ver);
            let classifier = if file_name.starts_with(&prefix) && file_name.ends_with(".jar") {
                let rest = &file_name[prefix.len()..file_name.len() - 4];
                if !rest.is_empty() {
                    format!(":{}", rest)
                } else {
                    "".to_string()
                }
            } else {
                "".to_string()
            };

            return format!("{}:{}:{}{}", group_name, artifact_name, artifact_ver, classifier);
        }
    }
    path_str.to_string()
}

pub fn generate_classpath_audit(
    classpath_entries: &[String],
    game_dir: &std::path::Path,
    main_class: &str,
    tweak_class: Option<&str>,
) {
    let mut audit_items = Vec::new();
    let mut txt_lines = Vec::new();

    txt_lines.push(format!("# ÁMBAR LAUNCHER CLASSPATH AUDIT LOG"));
    txt_lines.push(format!("# MainClass: {}", main_class));
    txt_lines.push(format!("# TweakClass: {:?}", tweak_class));
    txt_lines.push(format!("# Total Entries: {}", classpath_entries.len()));
    txt_lines.push("--------------------------------------------------------------------------------".to_string());

    for (idx, entry) in classpath_entries.iter().enumerate() {
        let p = std::path::Path::new(entry);
        let sha1 = compute_sha1_file(p);
        let maven = parse_maven_coordinate_from_path(entry);

        let item = AuditLibraryItem {
            position: idx + 1,
            path: entry.clone(),
            maven_coordinate: maven.clone(),
            sha1: sha1.clone(),
        };

        txt_lines.push(format!(
            "[{:03}] Maven: {} | SHA1: {} | Path: {}",
            idx + 1, maven, sha1, entry
        ));
        audit_items.push(item);
    }

    let _ = fs::create_dir_all(game_dir);
    let _ = fs::write(game_dir.join("classpath-ambar.txt"), txt_lines.join("\n"));
    if let Ok(json_str) = serde_json::to_string_pretty(&audit_items) {
        let _ = fs::write(game_dir.join("libraries-ambar.json"), json_str);
    }

    // COMPARACIÓN CONTRA PRISM LAUNCHER (si el usuario provee classpath-prism.txt)
    let prism_file = game_dir.join("classpath-prism.txt");
    if prism_file.exists() {
        tracing::info!("=== AUDITORÍA COMPARATIVA CONTRA PRISM LAUNCHER DETECTADA ===");
        if let Ok(prism_content) = fs::read_to_string(&prism_file) {
            let prism_lines: Vec<&str> = prism_content.lines()
                .map(|l| l.trim())
                .filter(|l| !l.is_empty() && !l.starts_with('#'))
                .collect();

            tracing::info!("Entradas Ámbar: {} | Entradas Prism: {}", classpath_entries.len(), prism_lines.len());

            let max_len = std::cmp::max(classpath_entries.len(), prism_lines.len());
            for i in 0..max_len {
                let ambar_entry = classpath_entries.get(i).map(|s| parse_maven_coordinate_from_path(s));
                let prism_entry = prism_lines.get(i);

                if ambar_entry.as_deref() != prism_entry.copied() {
                    tracing::warn!(
                        "  [DISCREPANCIA EN POSICIÓN {:03}] Ámbar: {:?} <---> Prism: {:?}",
                        i + 1, ambar_entry, prism_entry
                    );
                } else {
                    tracing::info!(
                        "  [COINCIDENCIA EN POSICIÓN {:03}] {}",
                        i + 1, ambar_entry.unwrap_or_default()
                    );
                }
            }
        }
        tracing::info!("============================================================");
    }
}

pub fn mark_instance_running(name: &str, pid: Option<u32>) {
    let mut list = RUNNING_PIDS.lock().unwrap();
    list.retain(|(n, _)| n != name);
    if let Some(p) = pid {
        list.push((name.to_string(), p));
    }
}

pub fn stop_minecraft_instance(instance_name: &str) -> Result<(), String> {
    let pid = {
        let list = RUNNING_PIDS.lock().unwrap();
        list.iter().find(|(n, _)| n == instance_name).map(|(_, p)| *p)
    };

    if let Some(p) = pid {
        #[cfg(target_os = "windows")]
        {
            let _ = Command::new("taskkill")
                .args(["/F", "/PID", &p.to_string()])
                .output();
        }

        mark_instance_running(instance_name, None);
        tracing::info!("Proceso de la instancia '{}' (PID {}) detenido por el usuario.", instance_name, p);
        Ok(())
    } else {
        Err(format!("No hay ningún proceso activo para la instancia '{}'", instance_name))
    }
}

/// Decodifica una línea de log probando primero UTF-8 y con fallback a CP1252 (REGLA 7)
pub fn decode_log_line(bytes: &[u8]) -> String {
    match std::str::from_utf8(bytes) {
        Ok(s) => s.trim_end().to_string(),
        Err(_) => {
            let (cow, _, _) = WINDOWS_1252.decode(bytes);
            cow.trim_end().to_string()
        }
    }
}

/// Detecta el nivel de log ([INFO], [WARN], [ERROR])
pub fn detect_log_level(line: &str) -> String {
    let upper = line.to_uppercase();
    if upper.contains("[ERROR]") || upper.contains("[FATAL]") || upper.contains("EXCEPTION") {
        "ERROR".to_string()
    } else if upper.contains("[WARN]") || upper.contains("[WARNING]") {
        "WARN".to_string()
    } else if upper.contains("[INFO]") {
        "INFO".to_string()
    } else {
        "UNKNOWN".to_string()
    }
}

pub async fn launch_minecraft_instance(
    instance_name: &str,
    app_handle: tauri::AppHandle,
) -> Result<(), String> {
    if is_instance_running(instance_name) {
        return Err(format!("La instancia '{}' ya está en ejecución.", instance_name));
    }

    // 1. Cargar configuración de la instancia y cuenta activa (con fallback a MODO OFFLINE)
    let config = InstanceManager::load_config(instance_name)?;
    let maybe_account = AccountStore::get_active_account().unwrap_or(None);

    let client = Client::builder()
        .timeout(std::time::Duration::from_secs(10))
        .build()
        .unwrap_or_else(|_| Client::new());

    let (username, uuid, mc_token, is_offline_session) = match maybe_account {
        Some(mut account) => {
            match get_valid_mc_token(&client, &mut account).await {
                Ok(token) => (account.username, account.uuid, token, false),
                Err(e) => {
                    tracing::warn!("Fallo al renovar sesión de Microsoft ({}). Iniciando en MODO OFFLINE con perfil guardado.", e);
                    (
                        account.username, 
                        account.uuid, 
                        account.mc_access_token.unwrap_or_else(|| "0".to_string()),
                        true
                    )
                }
            }
        }
        None => {
            tracing::warn!("No hay cuenta activa seleccionada. Iniciando en MODO OFFLINE como 'Jugador'");
            ("Jugador".to_string(), "00000000-0000-0000-0000-000000000000".to_string(), "0".to_string(), true)
        }
    };

    if is_offline_session {
        tracing::info!("=== MODO OFFLINE ACTIVO PARA INSTANCIA '{}' (Usuario: {}) ===", instance_name, username);
    }

    // 2. Garantizar Java adecuado (con fallback offline si ya existe en runtime)
    let java_exe = match ensure_java_runtime(&client, &config.version, Some(&app_handle)).await {
        Ok(exe) => exe,
        Err(err_msg) => {
            if is_offline_session {
                // Intentar buscar Java existente en la carpeta runtime de la app
                let runtime_dir = crate::utils::paths::get_app_dir().join("runtime");
                let java_cmd = if cfg!(target_os = "windows") { "java.exe" } else { "java" };
                
                // Buscar recursivamente cualquier java.exe descargado previamente
                let mut found_java = None;
                if let Ok(entries) = fs::read_dir(&runtime_dir) {
                    for entry in entries.flatten() {
                        let candidate = entry.path().join("bin").join(java_cmd);
                        if candidate.exists() {
                            found_java = Some(candidate);
                            break;
                        }
                    }
                }

                if let Some(exe) = found_java {
                    tracing::info!("Usando Java ejecutable local guardado para modo offline: {:?}", exe);
                    exe
                } else {
                    return Err(format!("Modo Offline: No hay conexión a internet y no se encontró Java preinstalado. {}", err_msg));
                }
            } else {
                return Err(err_msg);
            }
        }
    };

    // 3. Garantizar que la versión esté descargada (omitir chequeo remoto si existen archivos locales)
    let version_dir = InstanceManager::get_instance_versions_dir(instance_name).join(&config.version);
    let version_json_path = version_dir.join(format!("{}.json", config.version));
    let client_jar_path = version_dir.join(format!("{}.jar", config.version));

    if !version_json_path.exists() || !client_jar_path.exists() {
        if is_offline_session {
            return Err(format!(
                "Modo Offline: La versión {} no está descargada localmente en tu PC. Conéctate a internet una vez para descargarla.",
                config.version
            ));
        }

        tracing::info!("La versión {} no está descargada. Iniciando descarga automática...", config.version);
        let manifest = crate::download::manifest::fetch_version_manifest(&client).await?;
        let entry = manifest
            .versions
            .iter()
            .find(|v| v.id == config.version)
            .ok_or_else(|| format!("La versión {} no existe en el catálogo de Mojang.", config.version))?;

        crate::download::downloader::download_minecraft_version(
            &client,
            &config.version,
            &entry.url,
            8,
            Some(&app_handle),
            instance_name,
        ).await?;
    }

    let json_content = fs::read_to_string(&version_json_path)
        .map_err(|e| format!("Error leyendo version.json: {}", e))?;
    let version_details: MojangVersionDetails = serde_json::from_str(&json_content)
        .map_err(|e| format!("Error parseando version.json: {}", e))?;

    let client_jar_path = version_dir.join(format!("{}.jar", config.version));
    let lib_base_dir = InstanceManager::get_instance_libraries_dir(instance_name);
    let mut base_libraries = Vec::new();
    for lib in &version_details.libraries {
        if !is_library_allowed_on_windows(lib.rules.as_deref()) {
            continue;
        }
        if let Some(downloads) = &lib.downloads {
            if let Some(artifact) = &downloads.artifact {
                let rel_path = artifact.path.clone().unwrap_or_else(|| lib.name.replace(':', "/"));
                let full_path = lib_base_dir.join(rel_path);
                if full_path.exists() {
                    base_libraries.push(full_path.to_string_lossy().to_string());
                }
            }
        }
    }

    // Main Class predeterminada
    let mut main_class = json_content
        .as_str()
        .get(json_content.find("\"mainClass\":").unwrap_or(0)..)
        .and_then(|s| {
            let start = s.find(':')? + 1;
            let val = s[start..].trim();
            let end = val.find(',')?;
            Some(val[..end].trim_matches('"').trim().to_string())
        })
        .unwrap_or_else(|| "net.minecraft.client.main.Main".to_string());

    let mut loader_libraries = Vec::new();

    if let Some(loader) = &config.mod_loader {
        if loader == "fabric" {
            let loader_ver = config.loader_version.as_deref().unwrap_or("0.15.11");
            tracing::info!("Preparando entorno Fabric Loader {} para MC {}...", loader_ver, config.version);
            if let Ok(profile) = crate::download::fabric::fetch_fabric_profile_json(&client, &config.version, loader_ver).await {
                if let Ok(fabric_libs) = crate::download::fabric::download_fabric_libraries(&client, &profile, Some(&app_handle), instance_name).await {
                    loader_libraries.extend(fabric_libs);
                }
                main_class = profile.main_class;
            }
        } else if loader == "forge" {
            let loader_ver = config.loader_version.as_deref().unwrap_or("");
            tracing::info!("Preparando entorno Forge {} para MC {}...", loader_ver, config.version);

            if let Ok(forge_libs) = crate::download::forge::ensure_forge_libraries(&client, &config.version, loader_ver, Some(&app_handle), instance_name).await {
                loader_libraries.extend(forge_libs);
            }

            let subfolders = ["net/minecraft/launchwrapper", "org/ow2/asm", "net/sf/jopt-simple", "net/minecraftforge"];
            for sub in &subfolders {
                let folder = lib_base_dir.join(sub);
                if folder.exists() {
                    let mut found = Vec::new();
                    find_jars_in_dir(&folder, &mut found);
                    for jar_path in found {
                        if !loader_libraries.contains(&jar_path) {
                            loader_libraries.push(jar_path);
                        }
                    }
                }
            }

            if is_legacy_minecraft_version(&config.version) {
                main_class = "net.minecraft.launchwrapper.Launch".to_string();
            } else {
                main_class = "cpw.mods.bootstraplauncher.BootstrapLauncher".to_string();
            }
        } else if loader == "neoforge" {
            let loader_ver = config.loader_version.as_deref().unwrap_or("");
            tracing::info!("Preparando entorno NeoForge {} para MC {}...", loader_ver, config.version);
            if let Ok(neoforge_libs) = crate::download::forge::ensure_neoforge_libraries(&client, &config.version, loader_ver, Some(&app_handle), instance_name).await {
                loader_libraries.extend(neoforge_libs);
            }

            let folder = lib_base_dir.join("net/neoforged");
            if folder.exists() {
                let mut found = Vec::new();
                find_jars_in_dir(&folder, &mut found);
                for jar_path in found {
                    if !loader_libraries.contains(&jar_path) {
                        loader_libraries.push(jar_path);
                    }
                }
            }

            main_class = "net.neoforged.neoforge.bootstrap.NeoForgeBootstrap".to_string();
        }
    }

    // 4. Construir Classpath Limpio, Determinista y Desduplicado (ESPECIFICACIÓN MOJANG / PRISM LAUNCHER)
    let client_jar_str = client_jar_path.to_string_lossy().to_string();
    let classpath_entries = build_deduplicated_classpath(client_jar_str, &base_libraries, &loader_libraries);

    // MODO DE DIAGNÓSTICO: Registrar detalles completos del entorno de ejecución antes de lanzar
    tracing::info!("=== ÁMBAR LAUNCHER ENGINE DIAGNOSTICS ===");
    tracing::info!("Instancia: {}", instance_name);
    tracing::info!("Versión de Minecraft: {}", config.version);
    tracing::info!("Mod Loader: {:?}", config.mod_loader);
    tracing::info!("Loader Version: {:?}", config.loader_version);
    tracing::info!("Java Executable: {:?}", java_exe);
    tracing::info!("Main Class: {}", main_class);
    tracing::info!("Total Classpath Entries: {}", classpath_entries.len());
    for (idx, entry) in classpath_entries.iter().enumerate() {
        tracing::info!("  [{:03}] {}", idx + 1, entry);
    }
    tracing::info!("==========================================");

    let tweak_class = if is_legacy_minecraft_version(&config.version) && config.mod_loader.as_deref() == Some("forge") {
        Some("net.minecraftforge.fml.common.launcher.FMLTweaker")
    } else {
        None
    };

    let natives_dir = version_dir.join("natives");
    let game_dir = InstanceManager::get_game_dir(instance_name);
    let assets_dir = InstanceManager::get_instance_assets_dir(instance_name);

    // GENERAR EXPORTACIÓN Y AUDITORÍA DE CLASSPATH (classpath-ambar.txt & libraries-ambar.json)
    generate_classpath_audit(&classpath_entries, &game_dir, &main_class, tweak_class);

    // 5. Construir argumentos del proceso Java
    let mut args: Vec<String> = Vec::new();

    // RAM
    args.push(format!("-Xms{}M", config.java_args.min_memory_mb));
    args.push(format!("-Xmx{}M", config.java_args.max_memory_mb));

    // Natives path
    args.push(format!(
        "-Djava.library.path={}",
        natives_dir.to_string_lossy()
    ));

    // Extra JVM Args
    if !config.java_args.extra_jvm_args.trim().is_empty() {
        for arg in config.java_args.extra_jvm_args.split_whitespace() {
            args.push(arg.to_string());
        }
    }

    // Classpath argument (REGLA 6)
    let raw_classpath = classpath_entries.join(";");
    args.push("-cp".to_string());
    args.push(raw_classpath);

    args.push(main_class);

    // Variables locales para lifetimes de replacements
    let game_dir_str = game_dir.to_string_lossy().to_string();
    let assets_dir_str = assets_dir.to_string_lossy().to_string();
    let width_str = config.java_args.resolution.width.to_string();
    let height_str = config.java_args.resolution.height.to_string();
    let natives_dir_str = natives_dir.to_string_lossy().to_string();

    let user_type_str = if is_offline_session { "legacy" } else { "msa" };

    let replacements = [
        ("${auth_player_name}", username.as_str()),
        ("${version_name}", config.version.as_str()),
        ("${game_directory}", game_dir_str.as_str()),
        ("${assets_root}", assets_dir_str.as_str()),
        ("${assets_index_name}", version_details.asset_index.id.as_str()),
        ("${auth_uuid}", uuid.as_str()),
        ("${auth_access_token}", mc_token.as_str()),
        ("${user_type}", user_type_str),
        ("${version_type}", "Ambar Launcher v3.0"),
        ("${resolution_width}", width_str.as_str()),
        ("${resolution_height}", height_str.as_str()),
        ("${natives_directory}", natives_dir_str.as_str()),
    ];

    let default_game_args = vec![
        "--username", "${auth_player_name}",
        "--version", "${version_name}",
        "--gameDir", "${game_directory}",
        "--assetsDir", "${assets_root}",
        "--assetIndex", "${assets_index_name}",
        "--uuid", "${auth_uuid}",
        "--accessToken", "${auth_access_token}",
        "--userType", "${user_type}",
        "--versionType", "${version_type}",
        "--width", "${resolution_width}",
        "--height", "${resolution_height}",
    ];

    for arg_template in default_game_args {
        let mut final_arg = arg_template.to_string();
        for (placeholder, val) in &replacements {
            final_arg = final_arg.replace(placeholder, val);
        }
        args.push(final_arg);
    }

    if let Some(loader) = &config.mod_loader {
        if loader == "forge" && is_legacy_minecraft_version(&config.version) {
            args.push("--tweakClass".to_string());
            args.push("net.minecraftforge.fml.common.launcher.FMLTweaker".to_string());
        }
    }

    tracing::info!(
        "Lanzando Minecraft {} con Java {:?}",
        config.version,
        java_exe
    );

    // 6. Lanzar proceso hijo en su directorio aislado .minecraft
    let mut child = Command::new(&java_exe)
        .current_dir(&game_dir)
        .args(&args)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|e| format!("Error ejecutando Java ({:?}): {}", java_exe, e))?;

    let pid = child.id();
    mark_instance_running(instance_name, Some(pid));
    let _ = app_handle.emit("ambar:game:started", instance_name);

    let stdout = child.stdout.take();
    let stderr = child.stderr.take();
    let app_h1 = app_handle.clone();
    let app_h2 = app_handle.clone();

    // Hilo de captura de stdout
    if let Some(out) = stdout {
        tokio::spawn(async move {
            let reader = BufReader::new(out);
            for line in reader.split(b'\n').flatten() {
                let msg = decode_log_line(&line);
                let level = detect_log_level(&msg);
                let _ = app_h1.emit(
                    "ambar:game:log",
                    GameLogEvent {
                        level,
                        message: msg,
                        timestamp: Utc::now().format("%H:%M:%S").to_string(),
                    },
                );
            }
        });
    }

    // Hilo de captura de stderr
    if let Some(err) = stderr {
        tokio::spawn(async move {
            let reader = BufReader::new(err);
            for line in reader.split(b'\n').flatten() {
                let msg = decode_log_line(&line);
                let level = detect_log_level(&msg);
                let _ = app_h2.emit(
                    "ambar:game:log",
                    GameLogEvent {
                        level: if level == "UNKNOWN" { "ERROR".to_string() } else { level },
                        message: msg,
                        timestamp: Utc::now().format("%H:%M:%S").to_string(),
                    },
                );
            }
        });
    }

    // Hilo de monitoreo de finalización del juego
    let start_time = Instant::now();
    let instance_name_c = instance_name.to_string();

    tokio::spawn(async move {
        let _ = child.wait();
        let elapsed_secs = start_time.elapsed().as_secs();

        mark_instance_running(&instance_name_c, None);
        let _ = InstanceManager::update_play_stats(&instance_name_c, elapsed_secs);

        let _ = app_handle.emit(
            "ambar:game:stopped",
            GameStoppedEvent {
                instance_name: instance_name_c,
                total_time_seconds: elapsed_secs,
            },
        );

        tracing::info!("Juego cerrado. Tiempo jugado: {}s", elapsed_secs);
    });

    Ok(())
}
