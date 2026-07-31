pub mod engine;

pub use engine::{launch_minecraft_instance, stop_minecraft_instance, is_instance_running, GameLogEvent, GameStoppedEvent};

#[tauri::command]
pub async fn launch_instance(
    name: String,
    app_handle: tauri::AppHandle,
) -> Result<(), String> {
    launch_minecraft_instance(&name, app_handle).await
}

#[tauri::command]
pub async fn stop_instance(
    name: String,
) -> Result<(), String> {
    stop_minecraft_instance(&name)
}
