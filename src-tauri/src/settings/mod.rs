pub mod config;

use config::{load_settings, save_settings, Settings};
use crate::instance::manager::InstanceManager;
use std::fs;

#[tauri::command]
pub async fn get_settings() -> Result<Settings, String> {
    Ok(load_settings())
}

#[tauri::command]
pub async fn save_settings_command(settings: Settings) -> Result<(), String> {
    save_settings(&settings)
}

#[tauri::command]
pub async fn clear_cache() -> Result<(), String> {
    tracing::info!("Iniciando limpieza de caché de assets y librerías");
    if let Ok(instances) = InstanceManager::list_instances() {
        for instance in instances {
            let lib_dir = InstanceManager::get_instance_libraries_dir(&instance.name);
            let assets_dir = InstanceManager::get_instance_assets_dir(&instance.name);

            if lib_dir.exists() {
                let _ = fs::remove_dir_all(&lib_dir);
                let _ = fs::create_dir_all(&lib_dir);
            }
            if assets_dir.exists() {
                let _ = fs::remove_dir_all(&assets_dir);
                let _ = fs::create_dir_all(&assets_dir);
            }
        }
    }
    tracing::info!("Caché de assets y librerías limpiada con éxito");
    Ok(())
}
