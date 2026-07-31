use serde::{Deserialize, Serialize};
use std::fs;
use crate::utils::paths::get_settings_file;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Settings {
    pub theme: String,
    pub language: String,
    pub max_concurrent_downloads: usize,
    pub close_on_game_launch: bool,
    pub show_snapshot_versions: bool,
    pub java_directory: Option<String>,
    pub game_directory: Option<String>,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            theme: "dark".to_string(),
            language: "es".to_string(),
            max_concurrent_downloads: 8,
            close_on_game_launch: false,
            show_snapshot_versions: false,
            java_directory: None,
            game_directory: None,
        }
    }
}

pub fn load_settings() -> Settings {
    let path = get_settings_file();
    if !path.exists() {
        let settings = Settings::default();
        let _ = save_settings(&settings);
        return settings;
    }

    match fs::read_to_string(&path) {
        Ok(content) => serde_json::from_str(&content).unwrap_or_default(),
        Err(_) => Settings::default(),
    }
}

pub fn save_settings(settings: &Settings) -> Result<(), String> {
    let path = get_settings_file();
    let json = serde_json::to_string_pretty(settings)
        .map_err(|e| format!("Error al serializar ajustes: {}", e))?;
    fs::write(path, json)
        .map_err(|e| format!("Error al guardar settings.json: {}", e))?;
    Ok(())
}
