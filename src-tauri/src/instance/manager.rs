use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};
use std::fs;
use chrono::Utc;
use crate::utils::paths::get_instances_dir;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Resolution {
    pub width: u32,
    pub height: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct JavaArgs {
    pub min_memory_mb: u32,
    pub max_memory_mb: u32,
    pub resolution: Resolution,
    pub extra_jvm_args: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GameArgs {
    pub server: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InstanceConfig {
    pub name: String,
    pub version: String,
    pub mod_loader: Option<String>,
    pub loader_version: Option<String>,
    pub created_at: String,
    pub last_played: Option<String>,
    pub total_time_played_seconds: u64,
    pub java_args: JavaArgs,
    pub game_args: GameArgs,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InstanceSummary {
    pub name: String,
    pub version: String,
    pub mod_loader: Option<String>,
    pub loader_version: Option<String>,
    pub last_played: Option<String>,
    pub total_time_played_seconds: u64,
    pub is_running: bool,
}

#[derive(Debug, Deserialize)]
pub struct CreateInstanceRequest {
    pub name: String,
    pub version: String,
    pub mod_loader: Option<String>,
    pub loader_version: Option<String>,
    pub max_memory_mb: u32,
    pub width: u32,
    pub height: u32,
    pub extra_jvm_args: Option<String>,
}

pub struct InstanceManager;

impl InstanceManager {
    pub fn get_instance_dir(name: &str) -> PathBuf {
        get_instances_dir().join(name)
    }

    pub fn get_game_dir(name: &str) -> PathBuf {
        Self::get_instance_dir(name).join(".minecraft")
    }

    pub fn get_config_path(name: &str) -> PathBuf {
        Self::get_instance_dir(name).join("instance.json")
    }

    pub fn get_instance_versions_dir(name: &str) -> PathBuf {
        Self::get_instance_dir(name).join("versions")
    }

    pub fn get_instance_libraries_dir(name: &str) -> PathBuf {
        Self::get_instance_dir(name).join("libraries")
    }

    pub fn get_instance_assets_dir(name: &str) -> PathBuf {
        Self::get_instance_dir(name).join("assets")
    }

    pub fn get_instance_natives_dir(name: &str, version_id: &str) -> PathBuf {
        Self::get_instance_versions_dir(name).join(version_id).join("natives")
    }

    pub fn create_instance(req: CreateInstanceRequest) -> Result<InstanceConfig, String> {
        let instance_dir = Self::get_instance_dir(&req.name);
        if instance_dir.exists() {
            return Err(format!("Ya existe una instancia con el nombre '{}'", req.name));
        }

        fs::create_dir_all(&instance_dir)
            .map_err(|e| format!("Error creando carpeta de instancia: {}", e))?;

        let game_dir = Self::get_game_dir(&req.name);
        fs::create_dir_all(&game_dir)
            .map_err(|e| format!("Error creando carpeta .minecraft: {}", e))?;

        let config = InstanceConfig {
            name: req.name.clone(),
            version: req.version,
            mod_loader: req.mod_loader,
            loader_version: req.loader_version,
            created_at: Utc::now().to_rfc3339(),
            last_played: None,
            total_time_played_seconds: 0,
            java_args: JavaArgs {
                min_memory_mb: 512,
                max_memory_mb: req.max_memory_mb,
                resolution: Resolution {
                    width: req.width,
                    height: req.height,
                },
                extra_jvm_args: req.extra_jvm_args.unwrap_or_default(),
            },
            game_args: GameArgs { server: None },
        };

        Self::save_config(&config)?;
        tracing::info!("Instancia '{}' creada correctamente", req.name);
        Ok(config)
    }

    pub fn save_config(config: &InstanceConfig) -> Result<(), String> {
        let path = Self::get_config_path(&config.name);
        let json = serde_json::to_string_pretty(config)
            .map_err(|e| format!("Error serializando instance.json: {}", e))?;
        fs::write(path, json)
            .map_err(|e| format!("Error guardando instance.json: {}", e))
    }

    pub fn load_config(name: &str) -> Result<InstanceConfig, String> {
        let path = Self::get_config_path(name);
        if !path.exists() {
            return Err(format!("Configuración de la instancia '{}' no encontrada", name));
        }
        let content = fs::read_to_string(&path)
            .map_err(|e| format!("Error leyendo instance.json: {}", e))?;
        serde_json::from_str(&content)
            .map_err(|e| format!("Error deserializando instance.json: {}", e))
    }

    pub fn list_instances() -> Result<Vec<InstanceSummary>, String> {
        let base_dir = get_instances_dir();
        let mut list = Vec::new();

        if !base_dir.exists() {
            return Ok(list);
        }

        let entries = fs::read_dir(&base_dir)
            .map_err(|e| format!("Error leyendo directorio de instancias: {}", e))?;

        for entry in entries.flatten() {
            if entry.path().is_dir() {
                let name = entry.file_name().to_string_lossy().to_string();
                if let Ok(cfg) = Self::load_config(&name) {
                    list.push(InstanceSummary {
                        name: cfg.name,
                        version: cfg.version,
                        mod_loader: cfg.mod_loader,
                        loader_version: cfg.loader_version,
                        last_played: cfg.last_played,
                        total_time_played_seconds: cfg.total_time_played_seconds,
                        is_running: false,
                    });
                }
            }
        }

        // Ordenar por última jugada o fecha de creación
        list.sort_by(|a, b| b.last_played.cmp(&a.last_played));
        Ok(list)
    }

    pub fn rename_instance(old_name: &str, new_name: &str) -> Result<(), String> {
        let old_dir = Self::get_instance_dir(old_name);
        let new_dir = Self::get_instance_dir(new_name);

        if !old_dir.exists() {
            return Err(format!("La instancia '{}' no existe", old_name));
        }
        if new_dir.exists() {
            return Err(format!("Ya existe una instancia con el nombre '{}'", new_name));
        }

        fs::rename(&old_dir, &new_dir)
            .map_err(|e| format!("Error al renombrar directorio de la instancia: {}", e))?;

        let mut config = Self::load_config(new_name)?;
        config.name = new_name.to_string();
        Self::save_config(&config)?;

        tracing::info!("Instancia '{}' renombrada a '{}'", old_name, new_name);
        Ok(())
    }

    pub fn duplicate_instance(name: &str, new_name: &str) -> Result<(), String> {
        let src_dir = Self::get_instance_dir(name);
        let dst_dir = Self::get_instance_dir(new_name);

        if !src_dir.exists() {
            return Err(format!("La instancia origen '{}' no existe", name));
        }
        if dst_dir.exists() {
            return Err(format!("La instancia destino '{}' ya existe", new_name));
        }

        copy_dir_recursive(&src_dir, &dst_dir)?;

        let mut config = Self::load_config(new_name)?;
        config.name = new_name.to_string();
        config.created_at = Utc::now().to_rfc3339();
        config.last_played = None;
        config.total_time_played_seconds = 0;
        Self::save_config(&config)?;

        tracing::info!("Instancia '{}' duplicada como '{}'", name, new_name);
        Ok(())
    }

    pub fn delete_instance(name: &str) -> Result<(), String> {
        let dir = Self::get_instance_dir(name);
        if dir.exists() {
            fs::remove_dir_all(&dir)
                .map_err(|e| format!("Error eliminando la instancia '{}': {}", name, e))?;
            tracing::info!("Instancia '{}' eliminada", name);
        }
        Ok(())
    }

    pub fn update_play_stats(name: &str, played_seconds: u64) -> Result<(), String> {
        let mut config = Self::load_config(name)?;
        config.last_played = Some(Utc::now().to_rfc3339());
        config.total_time_played_seconds += played_seconds;
        Self::save_config(&config)
    }
}

fn copy_dir_recursive(src: &Path, dst: &Path) -> Result<(), String> {
    fs::create_dir_all(dst).map_err(|e| e.to_string())?;
    for entry in fs::read_dir(src).map_err(|e| e.to_string())?.flatten() {
        let path = entry.path();
        let name = entry.file_name();
        let target = dst.join(&name);

        // Omitir carpeta logs/ en duplicados
        if name == "logs" {
            continue;
        }

        if path.is_dir() {
            copy_dir_recursive(&path, &target)?;
        } else {
            fs::copy(&path, &target).map_err(|e| e.to_string())?;
        }
    }
    Ok(())
}
