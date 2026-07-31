use serde::{Deserialize, Serialize};
use reqwest::Client;
use std::sync::Mutex;
use std::time::{Duration, Instant};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LatestVersions {
    pub release: String,
    pub snapshot: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VersionManifestEntry {
    pub id: String,
    pub r#type: String,
    pub url: String,
    pub time: String,
    #[serde(rename = "releaseTime")]
    pub release_time: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VersionManifest {
    pub latest: LatestVersions,
    pub versions: Vec<VersionManifestEntry>,
}

struct ManifestCache {
    data: Option<VersionManifest>,
    last_fetched: Option<Instant>,
}

static CACHE: Mutex<ManifestCache> = Mutex::new(ManifestCache {
    data: None,
    last_fetched: None,
});

pub async fn fetch_version_manifest(client: &Client) -> Result<VersionManifest, String> {
    // Verificar cache (5 minutos de validez)
    {
        let cache = CACHE.lock().unwrap();
        if let (Some(data), Some(last_fetched)) = (&cache.data, cache.last_fetched) {
            if last_fetched.elapsed() < Duration::from_secs(300) {
                tracing::debug!("Retornando manifest de versiones desde caché");
                return Ok(data.clone());
            }
        }
    }

    let url = "https://launchermeta.mojang.com/mc/game/version_manifest_v2.json";
    tracing::info!("Descargando manifest de versiones de Mojang desde: {}", url);

    let res = client
        .get(url)
        .send()
        .await
        .map_err(|e| format!("Error conectando con Mojang Version Manifest: {}", e))?;

    if !res.status().is_success() {
        return Err(format!("Error en el manifest de Mojang ({})", res.status()));
    }

    let manifest: VersionManifest = res
        .json()
        .await
        .map_err(|e| format!("Error al deserializar manifest de versiones: {}", e))?;

    // Actualizar caché
    {
        let mut cache = CACHE.lock().unwrap();
        cache.data = Some(manifest.clone());
        cache.last_fetched = Some(Instant::now());
    }

    Ok(manifest)
}
