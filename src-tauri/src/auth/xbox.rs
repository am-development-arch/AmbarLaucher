use serde::{Deserialize, Serialize};
use reqwest::Client;

#[derive(Debug, Serialize)]
struct XboxLiveProperties<'a> {
    #[serde(rename = "AuthMethod")]
    auth_method: &'a str,
    #[serde(rename = "SiteName")]
    site_name: &'a str,
    #[serde(rename = "RpsTicket")]
    rps_ticket: String,
}

#[derive(Debug, Serialize)]
struct XboxLiveRequest<'a> {
    #[serde(rename = "Properties")]
    properties: XboxLiveProperties<'a>,
    #[serde(rename = "RelyingParty")]
    relying_party: &'a str,
    #[serde(rename = "TokenType")]
    token_type: &'a str,
}

#[derive(Debug, Deserialize)]
struct DisplayClaims {
    xui: Vec<XuiClaim>,
}

#[derive(Debug, Deserialize)]
struct XuiClaim {
    uhs: String,
}

#[derive(Debug, Deserialize)]
pub struct XboxAuthResponse {
    #[serde(rename = "Token")]
    pub token: String,
    #[serde(rename = "DisplayClaims")]
    display_claims: DisplayClaims,
}

impl XboxAuthResponse {
    pub fn get_user_hash(&self) -> Result<String, String> {
        self.display_claims
            .xui
            .first()
            .map(|claim| claim.uhs.clone())
            .ok_or_else(|| "No se encontró UserHash (uhs) en la respuesta de Xbox Live".to_string())
    }
}

pub async fn xbox_live_auth(client: &Client, ms_access_token: &str) -> Result<(String, String), String> {
    let url = "https://user.auth.xboxlive.com/user/authenticate";
    let body = XboxLiveRequest {
        properties: XboxLiveProperties {
            auth_method: "RPS",
            site_name: "user.auth.xboxlive.com",
            rps_ticket: format!("d={}", ms_access_token),
        },
        relying_party: "http://auth.xboxlive.com",
        token_type: "JWT",
    };

    let res = client
        .post(url)
        .header("Content-Type", "application/json")
        .header("Accept", "application/json")
        .json(&body)
        .send()
        .await
        .map_err(|e| format!("Error en conexión Xbox Live: {}", e))?;

    if !res.status().is_success() {
        return Err(format!("Error en autenticación Xbox Live ({})", res.status()));
    }

    let auth_resp: XboxAuthResponse = res
        .json()
        .await
        .map_err(|e| format!("Error deserializando respuesta Xbox Live: {}", e))?;

    let uhs = auth_resp.get_user_hash()?;
    tracing::info!("Autenticación Xbox Live exitosa. UserHash obtenido.");

    Ok((auth_resp.token, uhs))
}

#[derive(Debug, Serialize)]
struct XstsProperties<'a> {
    #[serde(rename = "SandboxId")]
    sandbox_id: &'a str,
    #[serde(rename = "UserTokens")]
    user_tokens: Vec<&'a str>,
}

#[derive(Debug, Serialize)]
struct XstsRequest<'a> {
    #[serde(rename = "Properties")]
    properties: XstsProperties<'a>,
    #[serde(rename = "RelyingParty")]
    relying_party: &'a str,
    #[serde(rename = "TokenType")]
    token_type: &'a str,
}

pub async fn xsts_auth(client: &Client, xbl_token: &str) -> Result<(String, String), String> {
    let url = "https://xsts.auth.xboxlive.com/xsts/authorize";
    let body = XstsRequest {
        properties: XstsProperties {
            sandbox_id: "RETAIL",
            user_tokens: vec![xbl_token],
        },
        relying_party: "rp://api.minecraftservices.com/",
        token_type: "JWT",
    };

    let res = client
        .post(url)
        .header("Content-Type", "application/json")
        .header("Accept", "application/json")
        .json(&body)
        .send()
        .await
        .map_err(|e| format!("Error en conexión XSTS: {}", e))?;

    let status = res.status();
    if !status.is_success() {
        if status.as_u16() == 401 {
            return Err("Cuenta de Xbox no válida o bloqueada. Verifica tu cuenta.".to_string());
        }
        return Err(format!("Error en autorización XSTS ({})", status));
    }

    let auth_resp: XboxAuthResponse = res
        .json()
        .await
        .map_err(|e| format!("Error deserializando respuesta XSTS: {}", e))?;

    let uhs = auth_resp.get_user_hash()?;
    tracing::info!("Autorización XSTS exitosa.");

    Ok((auth_resp.token, uhs))
}
