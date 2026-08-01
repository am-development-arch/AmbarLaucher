use std::path::PathBuf;
use std::fs;
use reqwest::Client;
use zip::ZipArchive;
use tauri::Emitter;
use crate::utils::paths::get_java_dir;
use crate::download::downloader::{emit_download_log, DownloadProgressEvent};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum JavaFeatureVersion {
    Java8 = 8,
    Java16 = 16,
    Java17 = 17,
    Java21 = 21,
}

impl JavaFeatureVersion {
    pub fn folder_name(&self) -> &'static str {
        match self {
            JavaFeatureVersion::Java8 => "jdk-8",
            JavaFeatureVersion::Java16 => "jdk-16",
            JavaFeatureVersion::Java17 => "jdk-17",
            JavaFeatureVersion::Java21 => "jdk-21",
        }
    }
}

/// Mapea de forma estricta la versión de Minecraft a la versión de Java requerida (REGLA 3)
pub fn get_required_java_version(mc_version: &str) -> JavaFeatureVersion {
    if mc_version.starts_with("1.20.5") || mc_version.starts_with("1.20.6") || mc_version.starts_with("1.21") {
        JavaFeatureVersion::Java21
    } else if mc_version.starts_with("1.18") || mc_version.starts_with("1.19") || mc_version.starts_with("1.20") {
        JavaFeatureVersion::Java17
    } else if mc_version == "1.17" || mc_version.starts_with("1.17.") {
        JavaFeatureVersion::Java16
    } else {
        JavaFeatureVersion::Java8
    }
}

/// Garantiza que el runtime de Java adecuado esté disponible en AmbarLauncher/java/
pub async fn ensure_java_runtime(
    client: &Client,
    mc_version: &str,
    app_handle: Option<&tauri::AppHandle>,
) -> Result<PathBuf, String> {
    let java_ver = get_required_java_version(mc_version);
    let target_dir = get_java_dir().join(java_ver.folder_name());
    let java_exe = target_dir.join("bin").join("java.exe");

    if java_exe.exists() {
        tracing::info!("Runtime Java {} ya existente en {:?}", java_ver.folder_name(), java_exe);
        return Ok(java_exe);
    }

    let log_msg = format!("Iniciando descarga de runtime Java JDK {} para Minecraft {}...", java_ver.folder_name(), mc_version);
    tracing::info!("{}", log_msg);
    emit_download_log(app_handle, &log_msg);

    let adoptium_feature = match java_ver {
        JavaFeatureVersion::Java8 => "8",
        JavaFeatureVersion::Java16 => "16",
        JavaFeatureVersion::Java17 => "17",
        JavaFeatureVersion::Java21 => "21",
    };

    let url = format!(
        "https://api.adoptium.net/v3/binary/latest/{}/ga/windows/x64/jdk/hotspot/normal/eclipse",
        adoptium_feature
    );

    if let Some(app) = app_handle {
        let _ = app.emit(
            "ambar:download:progress",
            DownloadProgressEvent {
                version_id: Some(mc_version.to_string()),
                file_name: format!("Java JDK {} (Descargando)", java_ver.folder_name()),
                current: 0,
                total: 50 * 1024 * 1024,
                percentage: 10.0,
                speed_kbps: 0.0,
            },
        );
    }

    let res = client
        .get(&url)
        .send()
        .await
        .map_err(|e| format!("Error conectando con Adoptium API para Java {}: {}", adoptium_feature, e))?;

    if !res.status().is_success() {
        return Err(format!(
            "Error al descargar Java de Adoptium API (Status {})",
            res.status()
        ));
    }

    let total_size = res.content_length().unwrap_or(50 * 1024 * 1024);

    if let Some(app) = app_handle {
        let size_mb = total_size as f64 / (1024.0 * 1024.0);
        emit_download_log(app_handle, &format!("Descargando paquete de Java JDK {} ({:.1} MB)...", java_ver.folder_name(), size_mb));
        let _ = app.emit(
            "ambar:download:progress",
            DownloadProgressEvent {
                version_id: Some(mc_version.to_string()),
                file_name: format!("Java JDK {} ({:.1} MB)", java_ver.folder_name(), size_mb),
                current: total_size / 2,
                total: total_size,
                percentage: 50.0,
                speed_kbps: 0.0,
            },
        );
    }

    let bytes = res
        .bytes()
        .await
        .map_err(|e| format!("Error leyendo zip de Java: {}", e))?;

    let extract_msg = format!("Extrayendo e instalando Java JDK {} en el disco...", java_ver.folder_name());
    tracing::info!("{}", extract_msg);
    emit_download_log(app_handle, &extract_msg);

    if let Some(app) = app_handle {
        let _ = app.emit(
            "ambar:download:progress",
            DownloadProgressEvent {
                version_id: Some(mc_version.to_string()),
                file_name: format!("Java JDK {} (Extrayendo en disco)", java_ver.folder_name()),
                current: total_size,
                total: total_size,
                percentage: 90.0,
                speed_kbps: 0.0,
            },
        );
    }

    let reader = std::io::Cursor::new(bytes);
    let mut archive = ZipArchive::new(reader)
        .map_err(|e| format!("Error al abrir archivo zip de Java: {}", e))?;

    fs::create_dir_all(&target_dir)
        .map_err(|e| format!("Error creando carpeta destino de Java: {}", e))?;

    // Extraer zip (normalmente contiene una carpeta raíz jdk-xx.x+x)
    for i in 0..archive.len() {
        let mut file = archive.by_index(i).map_err(|e| e.to_string())?;
        let outpath = match file.enclosed_name() {
            Some(path) => {
                let mut components = path.components();
                components.next(); // omitir directorio contenedor
                target_dir.join(components.as_path())
            }
            None => continue,
        };

        if file.is_dir() {
            let _ = fs::create_dir_all(&outpath);
        } else {
            if let Some(p) = outpath.parent() {
                if !p.exists() {
                    let _ = fs::create_dir_all(p);
                }
            }
            let mut outfile = fs::File::create(&outpath)
                .map_err(|e| format!("Error creando archivo de Java {:?}: {}", outpath, e))?;
            std::io::copy(&mut file, &mut outfile)
                .map_err(|e| format!("Error escribiendo archivo Java: {}", e))?;
        }
    }

    if java_exe.exists() {
        let done_msg = format!("¡Runtime Java JDK {} instalado exitosamente!", java_ver.folder_name());
        tracing::info!("{}", done_msg);
        emit_download_log(app_handle, &done_msg);
        if let Some(app) = app_handle {
            let _ = app.emit(
                "ambar:download:progress",
                DownloadProgressEvent {
                    version_id: Some(mc_version.to_string()),
                    file_name: format!("Java JDK {} (Instalado)", java_ver.folder_name()),
                    current: total_size,
                    total: total_size,
                    percentage: 100.0,
                    speed_kbps: 0.0,
                },
            );
        }
        Ok(java_exe)
    } else {
        Err(format!("No se encontró java.exe tras extraer Java {} en {:?}", java_ver.folder_name(), target_dir))
    }
}
