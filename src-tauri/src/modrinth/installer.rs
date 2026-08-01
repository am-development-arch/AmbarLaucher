use std::fs;
use std::path::{Path, PathBuf};
use crate::instance::manager::InstanceManager;
use crate::modrinth::api::{get_version, build_modrinth_client};
use sha1::{Sha1, Digest as Sha1Digest};
use sha2::{Sha512, Digest as Sha2Digest};
use hex;

pub fn get_content_dir(instance_name: &str, project_type: &str, world_name: Option<&str>) -> Result<PathBuf, String> {
    let game_dir = InstanceManager::get_game_dir(instance_name);
    if !game_dir.exists() {
        let instance_dir = InstanceManager::get_instance_dir(instance_name);
        if !instance_dir.exists() {
            return Err(format!("La instancia '{}' no existe.", instance_name));
        }
        let _ = std::fs::create_dir_all(&game_dir);
    }

    let target_dir = match project_type {
        "mod" => game_dir.join("mods"),
        "shader" => game_dir.join("shaderpacks"),
        "resourcepack" => game_dir.join("resourcepacks"),
        "datapack" => {
            if let Some(world) = world_name {
                game_dir.join("saves").join(world).join("datapacks")
            } else {
                return Err("Se requiere especificar el mundo destino para instalar un datapack.".to_string());
            }
        },
        _ => return Err(format!("Tipo de proyecto no soportado para instalación directa: {}", project_type)),
    };

    if !target_dir.exists() {
        fs::create_dir_all(&target_dir).map_err(|e| format!("Error creando directorio destino: {}", e))?;
    }

    Ok(target_dir)
}

pub fn validate_hash(path: &Path, expected_sha1: &str, expected_sha512: &str) -> bool {
    if let Ok(bytes) = fs::read(path) {
        // Prefer SHA-512 for Modrinth
        let mut hasher512 = Sha512::new();
        hasher512.update(&bytes);
        let hash512 = hex::encode(hasher512.finalize());
        if hash512 == expected_sha512 {
            return true;
        }

        let mut hasher1 = Sha1::new();
        hasher1.update(&bytes);
        let hash1 = hex::encode(hasher1.finalize());
        if hash1 == expected_sha1 {
            return true;
        }
    }
    false
}

pub async fn install_version(
    version_id: &str,
    instance_name: &str,
    project_type: &str,
    world_name: Option<&str>,
) -> Result<String, String> {
    let version = get_version(version_id).await?;
    
    // Buscar archivo primario o el primer archivo de la versión
    let file = version.files.iter().find(|f| f.primary).unwrap_or_else(|| &version.files[0]);
    
    let target_dir = get_content_dir(instance_name, project_type, world_name)?;
    let target_path = target_dir.join(&file.filename);

    if target_path.exists() {
        if validate_hash(&target_path, &file.hashes.sha1, &file.hashes.sha512) {
            return Ok(target_path.to_string_lossy().to_string());
        } else {
            let _ = fs::remove_file(&target_path);
        }
    }

    tracing::info!("Descargando {} desde Modrinth hacia {:?}", file.filename, target_path);

    let client = build_modrinth_client()?;
    let res = client.get(&file.url).send().await.map_err(|e| format!("Error de red descargando {}: {}", file.filename, e))?;
    
    if res.status().is_success() {
        let bytes = res.bytes().await.map_err(|e| format!("Error leyendo bytes de {}: {}", file.filename, e))?;
        fs::write(&target_path, &bytes).map_err(|e| format!("Error guardando {}: {}", file.filename, e))?;

        if validate_hash(&target_path, &file.hashes.sha1, &file.hashes.sha512) {
            Ok(target_path.to_string_lossy().to_string())
        } else {
            let _ = fs::remove_file(&target_path);
            Err(format!("El archivo descargado ({}) está corrupto (hash mismatch).", file.filename))
        }
    } else {
        Err(format!("Error HTTP {} descargando {}", res.status(), file.filename))
    }
}
