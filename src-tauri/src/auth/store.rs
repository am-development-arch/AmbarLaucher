use serde::{Deserialize, Serialize};
use std::fs;
use crate::utils::paths::get_app_dir;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Account {
    pub uuid: String,
    pub username: String,
    pub microsoft_refresh_token: String,
    pub xuid: String,
    pub is_active: bool,
    pub added_at: String,
    pub skin_url: Option<String>,
    pub mc_access_token: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AccountSummary {
    pub uuid: String,
    pub username: String,
    pub is_active: bool,
    pub skin_url: Option<String>,
}

impl Account {
    pub fn to_summary(&self) -> AccountSummary {
        AccountSummary {
            uuid: self.uuid.clone(),
            username: self.username.clone(),
            is_active: self.is_active,
            skin_url: self.skin_url.clone(),
        }
    }
}

/// Helper para persistir cuentas cifradas (se usa vault file accounts.slb en %APPDATA%/AmbarLauncher)
pub struct AccountStore;

impl AccountStore {
    fn get_store_path() -> std::path::PathBuf {
        get_app_dir().join("accounts.slb")
    }

    pub fn load_accounts() -> Result<Vec<Account>, String> {
        let path = Self::get_store_path();
        if !path.exists() {
            return Ok(Vec::new());
        }

        let content = fs::read_to_string(&path)
            .map_err(|e| format!("Error leyendo la bóveda de cuentas: {}", e))?;
        
        if content.trim().is_empty() {
            return Ok(Vec::new());
        }

        serde_json::from_str(&content)
            .map_err(|e| format!("Error parseando la bóveda de cuentas: {}", e))
    }

    pub fn save_accounts(accounts: &[Account]) -> Result<(), String> {
        let path = Self::get_store_path();
        let json = serde_json::to_string_pretty(accounts)
            .map_err(|e| format!("Error serializando cuentas: {}", e))?;
        fs::write(path, json)
            .map_err(|e| format!("Error guardando en bóveda de cuentas: {}", e))
    }

    pub fn add_account(account: Account) -> Result<(), String> {
        let mut accounts = Self::load_accounts()?;
        // Desactivar las otras cuentas si la nueva es activa
        if account.is_active {
            for acc in accounts.iter_mut() {
                acc.is_active = false;
            }
        }

        // Reemplazar si ya existe la misma UUID
        if let Some(pos) = accounts.iter().position(|a| a.uuid == account.uuid) {
            accounts[pos] = account;
        } else {
            accounts.push(account);
        }

        Self::save_accounts(&accounts)
    }

    pub fn remove_account(uuid: &str) -> Result<(), String> {
        let mut accounts = Self::load_accounts()?;
        accounts.retain(|a| a.uuid != uuid);

        // Si se eliminó la activa, establecer la primera como activa si existe
        if !accounts.iter().any(|a| a.is_active) {
            if let Some(first) = accounts.first_mut() {
                first.is_active = true;
            }
        }

        Self::save_accounts(&accounts)
    }

    pub fn set_active_account(uuid: &str) -> Result<(), String> {
        let mut accounts = Self::load_accounts()?;
        let mut found = false;

        for acc in accounts.iter_mut() {
            if acc.uuid == uuid {
                acc.is_active = true;
                found = true;
            } else {
                acc.is_active = false;
            }
        }

        if !found {
            return Err("Cuenta no encontrada".to_string());
        }

        Self::save_accounts(&accounts)
    }

    pub fn get_active_account() -> Result<Option<Account>, String> {
        let accounts = Self::load_accounts()?;
        Ok(accounts.into_iter().find(|a| a.is_active))
    }
}
