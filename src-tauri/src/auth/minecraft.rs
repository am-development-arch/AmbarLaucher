use serde::{Deserialize, Serialize};
use reqwest::Client;

#[derive(Debug, Serialize)]
struct MinecraftAuthRequest {
    #[serde(rename = "identityToken")]
    identity_token: String,
}

#[derive(Debug, Deserialize)]
pub struct MinecraftAuthResponse {
    pub access_token: String,
    pub token_type: String,
    pub expires_in: u64,
}

#[derive(Debug, Deserialize, Serialize, Clone)]
pub struct Skin {
    pub id: String,
    pub state: String,
    pub url: String,
    pub variant: String,
}

#[derive(Debug, Deserialize, Serialize, Clone)]
pub struct MinecraftProfile {
    pub id: String,
    pub name: String,
    pub skins: Vec<Skin>,
}

pub async fn minecraft_auth(
    client: &Client,
    xsts_token: &str,
    user_hash: &str,
) -> Result<MinecraftAuthResponse, String> {
    let url = "https://api.minecraftservices.com/authentication/login_with_xbox";
    let body = MinecraftAuthRequest {
        identity_token: format!("XBL3.0 x={};{}", user_hash, xsts_token),
    };

    let res = client
        .post(url)
        .header("Content-Type", "application/json")
        .json(&body)
        .send()
        .await
        .map_err(|e| format!("Error conectando con Minecraft Services: {}", e))?;

    if !res.status().is_success() {
        return Err(format!("Error en autenticación Minecraft Services ({})", res.status()));
    }

    let auth_resp: MinecraftAuthResponse = res
        .json()
        .await
        .map_err(|e| format!("Error deserializando respuesta de Minecraft Services: {}", e))?;

    tracing::info!("Autenticación con Minecraft Services exitosa.");
    Ok(auth_resp)
}

pub async fn get_minecraft_profile(
    client: &Client,
    mc_access_token: &str,
) -> Result<MinecraftProfile, String> {
    let url = "https://api.minecraftservices.com/minecraft/profile";

    let res = client
        .get(url)
        .header("Authorization", format!("Bearer {}", mc_access_token))
        .send()
        .await
        .map_err(|e| format!("Error al consultar perfil de Minecraft: {}", e))?;

    let status = res.status();
    if status.as_u16() == 404 {
        return Err("Esta cuenta de Microsoft no tiene Minecraft Java comprado.".to_string());
    }

    if !status.is_success() {
        return Err(format!("Error consultando perfil de Minecraft ({})", status));
    }

    let profile: MinecraftProfile = res
        .json()
        .await
        .map_err(|e| format!("Error al procesar el perfil de Minecraft: {}", e))?;

    tracing::info!("Perfil de Minecraft obtenido: {} ({})", profile.name, profile.id);
    Ok(profile)
}
