use std::path::{Path, PathBuf};
use std::fs;
use zip::ZipArchive;

/// Extrae de forma segura SOLO archivos `.dll` (Windows) del JAR de natives a versions/<version>/natives/ (REGLA 5)
pub fn extract_win_natives(jar_path: &Path, output_dir: &Path) -> Result<(), String> {
    if !jar_path.exists() {
        return Err(format!("El jar de natives no existe: {:?}", jar_path));
    }

    fs::create_dir_all(output_dir)
        .map_err(|e| format!("Error creando carpeta de natives {:?}: {}", output_dir, e))?;

    let file = fs::File::open(jar_path)
        .map_err(|e| format!("Error abriendo jar de natives: {}", e))?;
    let mut archive = ZipArchive::new(file)
        .map_err(|e| format!("Error leyendo zip de natives: {}", e))?;

    for i in 0..archive.len() {
        let mut entry = archive.by_index(i).map_err(|e| e.to_string())?;
        let name = entry.name().to_string();

        // Filtrar estrictamente solo archivos .dll y ignorar META-INF
        if name.ends_with(".dll") && !name.contains("META-INF") {
            let file_name = Path::new(&name)
                .file_name()
                .ok_or_else(|| "Nombre de archivo inválido en natives".to_string())?;
            let dest_path: PathBuf = output_dir.join(file_name);

            let mut out_file = fs::File::create(&dest_path)
                .map_err(|e| format!("Error creando native dll {:?}: {}", dest_path, e))?;
            std::io::copy(&mut entry, &mut out_file)
                .map_err(|e| format!("Error extrayendo native dll {:?}: {}", dest_path, e))?;
            
            tracing::debug!("Native DLL extraída: {:?}", dest_path);
        }
    }

    Ok(())
}
