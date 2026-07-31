use std::path::PathBuf;
use std::fs;
use reqwest::Client;
use zip::ZipArchive;
use crate::utils::paths::get_java_dir;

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
pub async fn ensure_java_runtime(client: &Client, mc_version: &str) -> Result<PathBuf, String> {
    let java_ver = get_required_java_version(mc_version);
    let target_dir = get_java_dir().join(java_ver.folder_name());
    let java_exe = target_dir.join("bin").join("java.exe");

    if java_exe.exists() {
        tracing::info!("Runtime Java {} ya existente en {:?}", java_ver.folder_name(), java_exe);
        return Ok(java_exe);
    }

    tracing::info!(
        "Descargando runtime Java {} para Minecraft {}...",
        java_ver.folder_name(),
        mc_version
    );

    // Endpoint de Adoptium API v3 para Windows x64 JDK/JRE zip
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

    let bytes = res
        .bytes()
        .await
        .map_err(|e| format!("Error leyendo zip de Java: {}", e))?;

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
                // Stripar el primer componente del path para colocarlo directamente en target_dir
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
        tracing::info!("Runtime Java {} instalado exitosamente en {:?}", java_ver.folder_name(), java_exe);
        Ok(java_exe)
    } else {
        Err(format!("No se encontró java.exe tras extraer Java {} en {:?}", java_ver.folder_name(), target_dir))
    }
}
