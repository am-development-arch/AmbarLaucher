use serde::Deserialize;
use std::fs;
use std::io::Read;
use tauri::command;
use crate::instance::manager::{InstanceManager, CreateInstanceRequest};

#[derive(Deserialize, Debug)]
struct ModrinthIndex {
    name: String,
    dependencies: Dependencies,
    files: Vec<ModrinthFile>,
}

#[derive(Deserialize, Debug)]
struct Dependencies {
    minecraft: String,
    #[serde(rename = "fabric-loader")]
    fabric_loader: Option<String>,
    #[serde(rename = "forge")]
    forge: Option<String>,
    #[serde(rename = "neoforge")]
    neoforge: Option<String>,
}

#[derive(Deserialize, Debug)]
struct ModrinthFile {
    path: String,
    downloads: Vec<String>,
    env: Option<ModrinthEnv>,
}

#[derive(Deserialize, Debug)]
struct ModrinthEnv {
    client: String,
}

#[command]
pub async fn import_modpack(path: String) -> Result<(), String> {
    let local_path: std::path::PathBuf;
    let is_temp: bool;

    if path.starts_with("http://") || path.starts_with("https://") {
        tracing::info!("Descargando modpack desde URL: {}", path);
        let response = reqwest::get(&path).await.map_err(|e| format!("Error descargando el modpack: {}", e))?;
        let bytes = response.bytes().await.map_err(|e| format!("Error leyendo los bytes del modpack: {}", e))?;
        
        let temp_dir = std::env::temp_dir();
        let temp_file_path = temp_dir.join(format!("ambar_modpack_{}.mrpack", chrono::Utc::now().timestamp_millis()));
        fs::write(&temp_file_path, bytes).map_err(|e| format!("Error guardando archivo temporal: {}", e))?;
        
        local_path = temp_file_path;
        is_temp = true;
    } else {
        if !path.ends_with(".mrpack") && !path.ends_with(".zip") {
            return Err("El archivo debe ser un .mrpack o .zip válido.".to_string());
        }
        local_path = std::path::PathBuf::from(&path);
        is_temp = false;
    }

    let result = process_mrpack_file(&local_path).await;

    if is_temp {
        let _ = fs::remove_file(&local_path);
    }

    result
}

async fn process_mrpack_file(path: &std::path::Path) -> Result<(), String> {
    let file = fs::File::open(path).map_err(|e| format!("No se pudo abrir el archivo: {}", e))?;
    let mut archive = zip::ZipArchive::new(file).map_err(|e| format!("No es un archivo ZIP válido: {}", e))?;

    // Buscar y leer modrinth.index.json
    let index_str = {
        let mut index_file = archive.by_name("modrinth.index.json")
            .map_err(|_| "No se encontró modrinth.index.json en el paquete.".to_string())?;
        let mut content = String::new();
        index_file.read_to_string(&mut content).map_err(|e| format!("Error leyendo el index: {}", e))?;
        content
    };

    let index: ModrinthIndex = serde_json::from_str(&index_str)
        .map_err(|e| format!("Error parseando modrinth.index.json: {}", e))?;

    // Determinar loader
    let mut mod_loader = None;
    let mut loader_version = None;

    if let Some(fabric) = index.dependencies.fabric_loader {
        mod_loader = Some("fabric".to_string());
        loader_version = Some(fabric);
    } else if let Some(forge) = index.dependencies.forge {
        mod_loader = Some("forge".to_string());
        loader_version = Some(forge);
    } else if let Some(neoforge) = index.dependencies.neoforge {
        mod_loader = Some("neoforge".to_string());
        loader_version = Some(neoforge);
    }

    // Nombre de instancia basado en el modpack, pero asegurando que sea seguro
    let safe_name = index.name.replace(|c: char| !c.is_alphanumeric() && c != ' ' && c != '-', "_");
    
    // Crear la instancia base
    let req = CreateInstanceRequest {
        name: safe_name.clone(),
        version: index.dependencies.minecraft.clone(),
        mod_loader,
        loader_version,
        max_memory_mb: 4096, // Asignación por defecto recomendada para modpacks
        width: 854,
        height: 480,
        extra_jvm_args: None,
    };

    // Esto crea la carpeta .minecraft y el instance.json
    InstanceManager::create_instance(req)?;
    let game_dir = InstanceManager::get_game_dir(&safe_name);

    // Extraer archivos (overrides/ y client-overrides/)
    // Reabrimos el ZIP para evitar conflictos de mutabilidad
    let mut archive2 = zip::ZipArchive::new(fs::File::open(&path).unwrap()).unwrap();
    for i in 0..archive2.len() {
        let mut file = archive2.by_index(i).unwrap();
        let name = file.name().to_string();
        
        let target_path = if name.starts_with("overrides/") {
            game_dir.join(name.trim_start_matches("overrides/"))
        } else if name.starts_with("client-overrides/") {
            game_dir.join(name.trim_start_matches("client-overrides/"))
        } else {
            continue; // Saltar archivos que no son overrides (como el json mismo)
        };

        if name.ends_with('/') {
            let _ = fs::create_dir_all(&target_path);
        } else {
            if let Some(p) = target_path.parent() {
                let _ = fs::create_dir_all(p);
            }
            let mut outfile = fs::File::create(&target_path).map_err(|e| e.to_string())?;
            let _ = std::io::copy(&mut file, &mut outfile);
        }
    }

    // Descargar mods
    for mod_file in index.files {
        // Omitir si es solo de servidor
        if let Some(env) = mod_file.env {
            if env.client == "unsupported" { continue; }
        }

        if let Some(url) = mod_file.downloads.first() {
            let dest = game_dir.join(&mod_file.path);
            if let Some(p) = dest.parent() {
                let _ = fs::create_dir_all(p);
            }
            
            // Descarga asíncrona
            if let Ok(response) = reqwest::get(url).await {
                if let Ok(bytes) = response.bytes().await {
                    let _ = fs::write(&dest, bytes);
                }
            }
        }
    }

    tracing::info!("Modpack {} importado correctamente", safe_name);
    Ok(())
}
