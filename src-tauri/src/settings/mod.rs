pub mod config;

use config::{load_settings, save_settings, Settings};
use crate::utils::paths::{get_libraries_dir, get_assets_dir};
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
    let lib_dir = get_libraries_dir();
    let assets_dir = get_assets_dir();

    if lib_dir.exists() {
        let _ = fs::remove_dir_all(&lib_dir);
        let _ = fs::create_dir_all(&lib_dir);
    }
    if assets_dir.exists() {
        let _ = fs::remove_dir_all(&assets_dir);
        let _ = fs::create_dir_all(&assets_dir);
    }
    tracing::info!("Caché de assets y librerías limpiada con éxito");
    Ok(())
}
