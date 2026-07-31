use serde::{Deserialize, Serialize};
use std::process::{Command, Stdio};
use std::io::{BufRead, BufReader};
use std::fs;
use std::time::Instant;
use chrono::Utc;
use tauri::Emitter;
use reqwest::Client;
use encoding_rs::WINDOWS_1252;
use crate::utils::paths::{get_versions_dir, get_libraries_dir, get_assets_dir};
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

    // 1. Cargar configuración de la instancia y cuenta activa
    let config = InstanceManager::load_config(instance_name)?;
    let mut account = AccountStore::get_active_account()?
        .ok_or_else(|| "No hay ninguna cuenta Microsoft activa seleccionada.".to_string())?;

    let client = Client::new();
    let mc_token = get_valid_mc_token(&client, &mut account).await?;

    // 2. Garantizar Java adecuado (REGLA 3)
    let java_exe = ensure_java_runtime(&client, &config.version).await?;

    // 3. Garantizar que la versión esté descargada (auto-descarga si no existe)
    let version_dir = get_versions_dir().join(&config.version);
    let version_json_path = version_dir.join(format!("{}.json", config.version));
    let client_jar_path = version_dir.join(format!("{}.jar", config.version));

    if !version_json_path.exists() || !client_jar_path.exists() {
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
        ).await?;
    }

    let json_content = fs::read_to_string(&version_json_path)
        .map_err(|e| format!("Error leyendo version.json: {}", e))?;
    let version_details: MojangVersionDetails = serde_json::from_str(&json_content)
        .map_err(|e| format!("Error parseando version.json: {}", e))?;

    // 4. Construir Classpath con comillas y separador ; (REGLA 6)
    let client_jar_path = version_dir.join(format!("{}.jar", config.version));
    let lib_base_dir = get_libraries_dir();
    let mut classpath_entries = vec![client_jar_path.to_string_lossy().to_string()];

    for lib in &version_details.libraries {
        if !is_library_allowed_on_windows(lib.rules.as_deref()) {
            continue;
        }
        if let Some(downloads) = &lib.downloads {
            if let Some(artifact) = &downloads.artifact {
                let rel_path = artifact.path.clone().unwrap_or_else(|| lib.name.replace(':', "/"));
                let full_path = lib_base_dir.join(rel_path);
                if full_path.exists() {
                    classpath_entries.push(full_path.to_string_lossy().to_string());
                }
            }
        }
    }

    let raw_classpath = classpath_entries.join(";");
    let natives_dir = version_dir.join("natives");
    let game_dir = InstanceManager::get_game_dir(instance_name);
    let assets_dir = get_assets_dir();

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
    args.push("-cp".to_string());
    args.push(raw_classpath);

    // Main Class
    let main_class = json_content
        .as_str()
        .get(json_content.find("\"mainClass\":").unwrap_or(0)..)
        .and_then(|s| {
            let start = s.find(':')? + 1;
            let val = s[start..].trim();
            let end = val.find(',')?;
            Some(val[..end].trim_matches('"').trim().to_string())
        })
        .unwrap_or_else(|| "net.minecraft.client.main.Main".to_string());

    args.push(main_class);

    // Variables locales para lifetimes de replacements
    let game_dir_str = game_dir.to_string_lossy().to_string();
    let assets_dir_str = assets_dir.to_string_lossy().to_string();
    let width_str = config.java_args.resolution.width.to_string();
    let height_str = config.java_args.resolution.height.to_string();
    let natives_dir_str = natives_dir.to_string_lossy().to_string();

    let replacements = [
        ("${auth_player_name}", account.username.as_str()),
        ("${version_name}", config.version.as_str()),
        ("${game_directory}", game_dir_str.as_str()),
        ("${assets_root}", assets_dir_str.as_str()),
        ("${assets_index_name}", version_details.asset_index.id.as_str()),
        ("${auth_uuid}", account.uuid.as_str()),
        ("${auth_access_token}", mc_token.as_str()),
        ("${user_type}", "msa"),
        ("${version_type}", "Ambar Launcher v1.0"),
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

    tracing::info!(
        "Lanzando Minecraft {} con Java {:?}",
        config.version,
        java_exe
    );

    // 6. Lanzar proceso hijo
    let mut child = Command::new(&java_exe)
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
