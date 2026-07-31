pub mod device_code;
pub mod xbox;
pub mod minecraft;
pub mod store;

use reqwest::Client;
use std::time::Duration;
use tokio::time::sleep;
use chrono::Utc;

pub use device_code::{request_device_code, poll_ms_token, refresh_ms_token, DeviceCodeResponse, PollResult};
pub use xbox::{xbox_live_auth, xsts_auth};
pub use minecraft::{minecraft_auth, get_minecraft_profile, MinecraftProfile};
pub use store::{Account, AccountStore, AccountSummary};

#[tauri::command]
pub async fn auth_request_device_code() -> Result<DeviceCodeResponse, String> {
    let client = Client::new();
    request_device_code(&client).await
}

#[tauri::command]
pub async fn auth_poll_token(device_code: String, interval: u64) -> Result<Account, String> {
    let client = Client::new();
    let poll_interval = if interval == 0 { 5 } else { interval };
    let start_time = std::time::Instant::now();
    let timeout = Duration::from_secs(900); // 15 minutos máximo

    loop {
        if start_time.elapsed() > timeout {
            return Err("El tiempo de autenticación ha expirado.".to_string());
        }

        match poll_ms_token(&client, &device_code).await {
            PollResult::Success(ms_tokens) => {
                tracing::info!("Token Microsoft obtenido exitosamente. Iniciando flujo Xbox Live...");
                
                // 1. Xbox Live Auth
                let (xbl_token, user_hash) = xbox_live_auth(&client, &ms_tokens.access_token).await?;

                // 2. XSTS Auth
                let (xsts_token, _) = xsts_auth(&client, &xbl_token).await?;

                // 3. Minecraft Auth
                let mc_auth = minecraft_auth(&client, &xsts_token, &user_hash).await?;

                // 4. Minecraft Profile
                let profile = get_minecraft_profile(&client, &mc_auth.access_token).await?;

                let skin_url = profile.skins.first().map(|s| s.url.clone());

                let account = Account {
                    uuid: profile.id,
                    username: profile.name,
                    microsoft_refresh_token: ms_tokens.refresh_token,
                    xuid: user_hash,
                    is_active: true,
                    added_at: Utc::now().to_rfc3339(),
                    skin_url,
                    mc_access_token: Some(mc_auth.access_token),
                };

                // Guardar en el almacén cifrado
                AccountStore::add_account(account.clone())?;
                tracing::info!("Cuenta de Minecraft guardada exitosamente: {}", account.username);

                return Ok(account);
            }
            PollResult::Pending => {
                sleep(Duration::from_secs(poll_interval)).await;
            }
            PollResult::Error(err_msg) => {
                return Err(err_msg);
            }
        }
    }
}

#[tauri::command]
pub async fn auth_list_accounts() -> Result<Vec<AccountSummary>, String> {
    let accounts = AccountStore::load_accounts()?;
    Ok(accounts.into_iter().map(|a| a.to_summary()).collect())
}

#[tauri::command]
pub async fn auth_remove_account(uuid: String) -> Result<(), String> {
    AccountStore::remove_account(&uuid)
}

#[tauri::command]
pub async fn auth_set_active_account(uuid: String) -> Result<(), String> {
    AccountStore::set_active_account(&uuid)
}

#[tauri::command]
pub async fn auth_get_active_account() -> Result<Option<AccountSummary>, String> {
    let active = AccountStore::get_active_account()?;
    Ok(active.map(|a| a.to_summary()))
}

/// Renueva el token de acceso de Minecraft para la cuenta activa si expira
pub async fn get_valid_mc_token(client: &Client, account: &mut Account) -> Result<String, String> {
    // Si ya tenemos un token cargado y guardado, usarlo directamente
    if let Some(token) = &account.mc_access_token {
        if !token.is_empty() {
            return Ok(token.clone());
        }
    }

    match refresh_ms_token(client, &account.microsoft_refresh_token).await {
        Ok(new_ms_tokens) => {
            account.microsoft_refresh_token = new_ms_tokens.refresh_token;
            let (xbl_token, user_hash) = xbox_live_auth(client, &new_ms_tokens.access_token).await?;
            let (xsts_token, _) = xsts_auth(client, &xbl_token).await?;
            let mc_auth = minecraft_auth(client, &xsts_token, &user_hash).await?;
            account.mc_access_token = Some(mc_auth.access_token.clone());
            let _ = AccountStore::add_account(account.clone());
            Ok(mc_auth.access_token)
        }
        Err(e) => Err(format!("No se pudo renovar la sesión de Microsoft: {}", e)),
    }
}
