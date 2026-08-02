pub mod manager;
pub mod content;
pub mod modpack;

pub use manager::{InstanceManager, InstanceConfig, InstanceSummary, CreateInstanceRequest};
pub use content::{get_instance_content, toggle_instance_content, delete_instance_content};
pub use modpack::import_modpack;

#[tauri::command]
pub async fn create_instance(config: CreateInstanceRequest) -> Result<InstanceConfig, String> {
    InstanceManager::create_instance(config)
}

#[tauri::command]
pub async fn list_instances() -> Result<Vec<InstanceSummary>, String> {
    InstanceManager::list_instances()
}

#[tauri::command]
pub async fn get_instance_config(name: String) -> Result<InstanceConfig, String> {
    InstanceManager::load_config(&name)
}

#[tauri::command]
pub async fn update_instance_config(config: InstanceConfig) -> Result<(), String> {
    InstanceManager::save_config(&config)
}

#[tauri::command]
pub async fn rename_instance(old_name: String, new_name: String) -> Result<(), String> {
    InstanceManager::rename_instance(&old_name, &new_name)
}

#[tauri::command]
pub async fn duplicate_instance(name: String, new_name: String) -> Result<(), String> {
    InstanceManager::duplicate_instance(&name, &new_name)
}

#[tauri::command]
pub async fn delete_instance(name: String) -> Result<(), String> {
    InstanceManager::delete_instance(&name)
}

#[tauri::command]
pub async fn open_instance_folder(name: String) -> Result<(), String> {
    let game_dir = InstanceManager::get_game_dir(&name);
    if !game_dir.exists() {
        let instance_dir = InstanceManager::get_instance_dir(&name);
        if instance_dir.exists() {
            let _ = std::fs::create_dir_all(&game_dir);
        } else {
            return Err(format!("La instancia '{}' no existe", name));
        }
    }

    #[cfg(target_os = "windows")]
    {
        std::process::Command::new("explorer")
            .arg(&game_dir)
            .spawn()
            .map_err(|e| e.to_string())?;
    }
    #[cfg(target_os = "macos")]
    {
        std::process::Command::new("open")
            .arg(&game_dir)
            .spawn()
            .map_err(|e| e.to_string())?;
    }
    #[cfg(target_os = "linux")]
    {
        std::process::Command::new("xdg-open")
            .arg(&game_dir)
            .spawn()
            .map_err(|e| e.to_string())?;
    }

    Ok(())
}
