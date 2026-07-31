pub mod manager;

pub use manager::{InstanceManager, InstanceConfig, InstanceSummary, CreateInstanceRequest};

#[tauri::command]
pub async fn create_instance(config: CreateInstanceRequest) -> Result<InstanceConfig, String> {
    InstanceManager::create_instance(config)
}

#[tauri::command]
pub async fn list_instances() -> Result<Vec<InstanceSummary>, String> {
    InstanceManager::list_instances()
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
