use std::path::PathBuf;
use std::fs;

/// Devuelve el directorio raíz del launcher: %APPDATA%/AmbarLauncher en Windows
/// o ~/.config/AmbarLauncher en Linux/macOS.
pub fn get_app_dir() -> PathBuf {
    let base_dir = dirs::data_dir().unwrap_or_else(|| PathBuf::from("."));
    let app_dir = base_dir.join("AmbarLauncher");
    if !app_dir.exists() {
        let _ = fs::create_dir_all(&app_dir);
    }
    app_dir
}

/// Devuelve el directorio de logs del launcher: %APPDATA%/AmbarLauncher/logs
pub fn get_logs_dir() -> PathBuf {
    let dir = get_app_dir().join("logs");
    if !dir.exists() {
        let _ = fs::create_dir_all(&dir);
    }
    dir
}

/// Devuelve el directorio de runtimes Java: %APPDATA%/AmbarLauncher/java
pub fn get_java_dir() -> PathBuf {
    let dir = get_app_dir().join("java");
    if !dir.exists() {
        let _ = fs::create_dir_all(&dir);
    }
    dir
}

/// Devuelve el directorio de versiones descargadas: %APPDATA%/AmbarLauncher/versions
pub fn get_versions_dir() -> PathBuf {
    let dir = get_app_dir().join("versions");
    if !dir.exists() {
        let _ = fs::create_dir_all(&dir);
    }
    dir
}

/// Devuelve el directorio de librerías descargadas: %APPDATA%/AmbarLauncher/libraries
pub fn get_libraries_dir() -> PathBuf {
    let dir = get_app_dir().join("libraries");
    if !dir.exists() {
        let _ = fs::create_dir_all(&dir);
    }
    dir
}

/// Devuelve el directorio de assets: %APPDATA%/AmbarLauncher/assets
pub fn get_assets_dir() -> PathBuf {
    let dir = get_app_dir().join("assets");
    if !dir.exists() {
        let _ = fs::create_dir_all(&dir);
    }
    dir
}

/// Devuelve el directorio de instancias: %APPDATA%/AmbarLauncher/instances
pub fn get_instances_dir() -> PathBuf {
    let dir = get_app_dir().join("instances");
    if !dir.exists() {
        let _ = fs::create_dir_all(&dir);
    }
    dir
}

/// Devuelve la ruta del archivo de configuración global: %APPDATA%/AmbarLauncher/settings.json
pub fn get_settings_file() -> PathBuf {
    get_app_dir().join("settings.json")
}
