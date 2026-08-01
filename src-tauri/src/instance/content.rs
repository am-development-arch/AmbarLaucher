use std::fs;
use std::path::PathBuf;
use serde::{Deserialize, Serialize};
use crate::instance::manager::InstanceManager;

#[derive(Debug, Serialize, Deserialize)]
pub struct ContentItem {
    pub name: String,
    pub path: String,
    pub item_type: String, // "mod", "shader", "resourcepack", "datapack"
    pub enabled: bool,
    pub size_bytes: u64,
}

fn get_target_directory(instance_name: &str, content_type: &str, world_name: Option<&str>) -> Result<PathBuf, String> {
    let game_dir = InstanceManager::get_game_dir(instance_name);
    // Asegurarse de que el directorio del juego exista, ya que aquí se instalarán los mods
    if !game_dir.exists() {
        // En caso de que la instancia exista pero no se haya lanzado aún, creamos .minecraft
        let instance_dir = InstanceManager::get_instance_dir(instance_name);
        if !instance_dir.exists() {
             return Err(format!("La instancia '{}' no existe", instance_name));
        }
        let _ = std::fs::create_dir_all(&game_dir);
    }

    match content_type {
        "mod" => Ok(game_dir.join("mods")),
        "shader" => Ok(game_dir.join("shaderpacks")),
        "resourcepack" => Ok(game_dir.join("resourcepacks")),
        "datapack" => {
            if let Some(world) = world_name {
                Ok(game_dir.join("saves").join(world).join("datapacks"))
            } else {
                Err("Se requiere el nombre del mundo para datapacks".to_string())
            }
        },
        _ => Err(format!("Tipo de contenido no soportado: {}", content_type)),
    }
}

#[tauri::command]
pub async fn get_instance_content(
    instance_name: String,
    content_type: String,
    world_name: Option<String>,
) -> Result<Vec<ContentItem>, String> {
    let dir = get_target_directory(&instance_name, &content_type, world_name.as_deref())?;
    let mut items = Vec::new();

    if !dir.exists() {
        return Ok(items);
    }

    if let Ok(entries) = fs::read_dir(&dir) {
        for entry in entries.flatten() {
            let path = entry.path();
            if path.is_file() {
                let file_name = path.file_name().unwrap_or_default().to_string_lossy().to_string();
                
                // Ignorar archivos ocultos
                if file_name.starts_with('.') {
                    continue;
                }

                let enabled = !file_name.ends_with(".disabled");
                let size_bytes = entry.metadata().map(|m| m.len()).unwrap_or(0);

                items.push(ContentItem {
                    name: file_name,
                    path: path.to_string_lossy().to_string(),
                    item_type: content_type.clone(),
                    enabled,
                    size_bytes,
                });
            }
        }
    }

    // Sort by name
    items.sort_by(|a, b| a.name.to_lowercase().cmp(&b.name.to_lowercase()));
    Ok(items)
}

#[tauri::command]
pub async fn toggle_instance_content(
    instance_name: String,
    content_type: String,
    file_name: String,
    enable: bool,
    world_name: Option<String>,
) -> Result<(), String> {
    let dir = get_target_directory(&instance_name, &content_type, world_name.as_deref())?;
    let current_path = dir.join(&file_name);
    
    if !current_path.exists() {
        return Err(format!("El archivo no existe: {}", file_name));
    }

    let is_currently_enabled = !file_name.ends_with(".disabled");
    
    if is_currently_enabled == enable {
        return Ok(()); // Ya está en el estado deseado
    }

    let new_file_name = if enable {
        file_name.strip_suffix(".disabled").unwrap_or(&file_name).to_string()
    } else {
        format!("{}.disabled", file_name)
    };

    let new_path = dir.join(new_file_name);

    fs::rename(&current_path, &new_path)
        .map_err(|e| format!("Error al renombrar archivo: {}", e))?;

    Ok(())
}

#[tauri::command]
pub async fn delete_instance_content(
    instance_name: String,
    content_type: String,
    file_name: String,
    world_name: Option<String>,
) -> Result<(), String> {
    let dir = get_target_directory(&instance_name, &content_type, world_name.as_deref())?;
    let current_path = dir.join(&file_name);
    
    if !current_path.exists() {
        return Err(format!("El archivo no existe: {}", file_name));
    }

    fs::remove_file(&current_path)
        .map_err(|e| format!("Error al eliminar archivo: {}", e))?;

    Ok(())
}
