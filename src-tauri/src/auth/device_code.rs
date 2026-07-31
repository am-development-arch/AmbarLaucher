use serde::{Deserialize, Serialize};
use reqwest::Client;

pub const CLIENT_ID: &str = "217cd942-f6bf-424e-b979-81cc078dfa43";

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DeviceCodeResponse {
    pub device_code: String,
    pub user_code: String,
    pub verification_uri: String,
    pub expires_in: u64,
    pub interval: u64,
}

#[derive(Debug, Deserialize)]
pub struct MicrosoftTokenResponse {
    pub access_token: String,
    pub refresh_token: String,
    pub expires_in: u64,
}

#[derive(Debug, Deserialize)]
pub struct MicrosoftErrorResponse {
    pub error: String,
    pub error_description: Option<String>,
}

pub async fn request_device_code(client: &Client) -> Result<DeviceCodeResponse, String> {
    let url = "https://login.microsoftonline.com/consumers/oauth2/v2.0/devicecode";
    let params = [
        ("client_id", CLIENT_ID),
        ("scope", "XboxLive.signin offline_access"),
    ];

    let res = client
        .post(url)
        .form(&params)
        .send()
        .await
        .map_err(|e| format!("Error de conexión con Microsoft: {}", e))?;

    let status = res.status();
    let body_text = res.text().await.unwrap_or_default();

    if status.is_success() {
        let code_resp: DeviceCodeResponse = serde_json::from_str(&body_text)
            .map_err(|e| format!("Error parseando código de dispositivo: {}", e))?;
        tracing::info!("Código de dispositivo obtenido. UserCode: {}", code_resp.user_code);
        Ok(code_resp)
    } else {
        if let Ok(err_res) = serde_json::from_str::<MicrosoftErrorResponse>(&body_text) {
            Err(err_res.error_description.unwrap_or(err_res.error))
        } else {
            Err(format!("Microsoft Error ({}) - {}", status, body_text))
        }
    }
}

pub enum PollResult {
    Success(MicrosoftTokenResponse),
    Pending,
    Error(String),
}

pub async fn poll_ms_token(client: &Client, device_code: &str) -> PollResult {
    let url = "https://login.microsoftonline.com/consumers/oauth2/v2.0/token";
    let params = [
        ("grant_type", "urn:ietf:params:oauth:grant-type:device_code"),
        ("client_id", CLIENT_ID),
        ("device_code", device_code),
    ];

    let res = match client.post(url).form(&params).send().await {
        Ok(r) => r,
        Err(e) => return PollResult::Error(format!("Error de red: {}", e)),
    };

    let status = res.status();

    if status.is_success() {
        match res.json::<MicrosoftTokenResponse>().await {
            Ok(tokens) => PollResult::Success(tokens),
            Err(e) => PollResult::Error(format!("Error parsing tokens: {}", e)),
        }
    } else if status.as_u16() == 429 {
        PollResult::Pending
    } else {
        match res.json::<MicrosoftErrorResponse>().await {
            Ok(err_res) => match err_res.error.as_str() {
                "authorization_pending" => PollResult::Pending,
                "slow_down" => PollResult::Pending,
                "authorization_declined" => {
                    PollResult::Error("Acceso denegado. Inténtalo de nuevo.".to_string())
                }
                "expired_token" => {
                    PollResult::Error("El tiempo expiró. Genera un nuevo código.".to_string())
                }
                "bad_verification_code" => {
                    PollResult::Error("Código inválido. Reinicia el proceso.".to_string())
                }
                "invalid_grant" => {
                    PollResult::Error("Sesión expirada. Inicia sesión de nuevo.".to_string())
                }
                _ => PollResult::Error(
                    err_res.error_description.unwrap_or(err_res.error),
                ),
            },
            Err(_) => PollResult::Error(format!("Error de autenticación Microsoft ({})", status)),
        }
    }
}

pub async fn refresh_ms_token(client: &Client, refresh_token: &str) -> Result<MicrosoftTokenResponse, String> {
    let url = "https://login.microsoftonline.com/consumers/oauth2/v2.0/token";
    let params = [
        ("grant_type", "refresh_token"),
        ("client_id", CLIENT_ID),
        ("refresh_token", refresh_token),
        ("scope", "XboxLive.signin offline_access"),
    ];

    let res = client
        .post(url)
        .form(&params)
        .send()
        .await
        .map_err(|e| format!("Error al renovar token: {}", e))?;

    if !res.status().is_success() {
        return Err("RefreshToken de Microsoft expirado o revocado".to_string());
    }

    res.json::<MicrosoftTokenResponse>()
        .await
        .map_err(|e| format!("Error parsing refresh token: {}", e))
}
