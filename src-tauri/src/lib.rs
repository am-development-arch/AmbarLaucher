pub mod utils;
pub mod settings;
pub mod auth;
pub mod download;
pub mod instance;
pub mod launch;
pub mod modrinth;

use utils::logger::init_logging;
use settings::{get_settings, save_settings_command, clear_cache};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    init_logging();
    tracing::info!("Inicializando Ambar Launcher v3.0 Backend...");

    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_http::init())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_stronghold::Builder::new(|password| {
            // Genera hash determinista para cifrar el almacén de credenciales
            let salt = b"ambar-launcher-salt-2026";
            let mut key = vec![0u8; 32];
            let password_bytes = password.as_bytes();
            for (i, b) in password_bytes.iter().enumerate() {
                key[i % 32] ^= b ^ salt[i % salt.len()];
            }
            key
        }).build())
        .invoke_handler(tauri::generate_handler![
            get_settings,
            save_settings_command,
            clear_cache,
            auth::auth_request_device_code,
            auth::auth_poll_token,
            auth::auth_list_accounts,
            auth::auth_remove_account,
            auth::auth_set_active_account,
            auth::auth_get_active_account,
            download::get_version_manifest,
            download::get_fabric_game_versions,
            download::get_fabric_versions,
            download::get_forge_versions,
            download::get_neoforge_versions,
            download::download_version,
            instance::create_instance,
            instance::list_instances,
            instance::get_instance_config,
            instance::update_instance_config,
            instance::open_instance_folder,
            instance::rename_instance,
            instance::duplicate_instance,
            instance::delete_instance,
            instance::content::get_instance_content,
            instance::content::toggle_instance_content,
            instance::content::delete_instance_content,
            instance::modpack::import_modpack,
            launch::launch_instance,
            launch::stop_instance,
            utils::window::window_minimize,
            utils::window::window_toggle_maximize,
            utils::window::window_close,
            modrinth::modrinth_search,
            modrinth::modrinth_get_project,
            modrinth::modrinth_get_versions,
            modrinth::modrinth_install_version,
            modrinth::get_instance_worlds,
        ])
        .run(tauri::generate_context!())
        .expect("Error al iniciar el runtime de Tauri");
}
