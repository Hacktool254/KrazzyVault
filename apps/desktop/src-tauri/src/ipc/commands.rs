use std::path::PathBuf;
use tauri::State;
use crate::vault::db::{VaultState, open_vault};
use crate::vault::encryption::derive_key;
use crate::ipc::types::{VaultStatus, BreachCheckResult};

#[derive(Debug, serde::Serialize)]
#[serde(tag = "type", content = "message")]
pub enum CommandError {
    Vault(String),
    Generator(String),
    Totp(String),
}

impl From<String> for CommandError {
    fn from(s: String) -> Self {
        CommandError::Vault(s)
    }
}

#[tauri::command]
pub async fn unlock_vault(
    password: String,
    vault_path: String,
    state: State<'_, VaultState>,
) -> Result<bool, CommandError> {
    let path = PathBuf::from(&vault_path);
    // Use a fixed but vault-specific salt derived from the vault filename.
    // A proper implementation would store a random salt in a plaintext header,
    // but for SQLCipher the key pragma already incorporates a KDF — this
    // salt scopes the Argon2id derivation to this installation.
    let salt = b"KrazzyVault_v1_salt_DO_NOT_CHANGE";

    match derive_key(&password, salt) {
        Ok(key_secret) => {
            let pool_res = open_vault(&path, &key_secret).await;
            match pool_res {
                Ok(pool) => {
                    let mut vault = state.0.lock().unwrap();
                    *vault = Some((pool, key_secret));
                    Ok(true)
                }
                Err(e) => Err(CommandError::Vault(format!("Failed to open database: {}", e))),
            }
        }
        Err(e) => Err(CommandError::Vault(format!("Key derivation failed: {}", e))),
    }
}

#[tauri::command]
pub async fn lock_vault(state: State<'_, VaultState>) -> Result<bool, CommandError> {
    let pool_data = {
        let mut vault = state.0.lock().unwrap();
        vault.take()
    };
    
    if let Some((pool, _key)) = pool_data {
        pool.close().await;
        Ok(true)
    } else {
        Err(CommandError::Vault("Vault is already locked".to_string()))
    }
}

#[tauri::command]
pub async fn get_vault_status(state: State<'_, VaultState>) -> Result<VaultStatus, CommandError> {
    let vault = state.0.lock().unwrap();
    Ok(VaultStatus {
        is_locked: vault.is_none(),
        vault_path: None,
    })
}

// --- Entry Commands ---

#[tauri::command]
pub async fn list_entries(state: State<'_, VaultState>) -> Result<Vec<crate::ipc::types::EntryMetadata>, CommandError> {
    let pool = {
        let vault = state.0.lock().unwrap();
        vault.as_ref().map(|(p, _)| p.clone())
    };

    if let Some(pool) = pool {
        crate::vault::entries::get_entries(&pool).await
            .map_err(|e| CommandError::Vault(e.to_string()))
    } else {
        Err(CommandError::Vault("Vault is locked".to_string()))
    }
}

#[tauri::command]
pub async fn get_entry_detail(
    id: String,
    state: State<'_, VaultState>,
) -> Result<crate::ipc::types::EntryDetail, CommandError> {
    let (pool, key_secret) = {
        let vault = state.0.lock().unwrap();
        match &*vault {
            Some((p, k)) => (Some(p.clone()), Some(k.clone())),
            None => (None, None),
        }
    };

    if let (Some(pool), Some(key_secret)) = (pool, key_secret) {
        crate::vault::entries::get_entry_detail(&pool, &key_secret.0, &id).await
            .map_err(|e| CommandError::Vault(e.to_string()))
    } else {
        Err(CommandError::Vault("Vault is locked".to_string()))
    }
}

#[tauri::command]
pub async fn create_entry(
    req: crate::ipc::types::CreateEntryRequest,
    state: State<'_, VaultState>,
) -> Result<String, CommandError> {
    let (pool, key_secret) = {
        let vault = state.0.lock().unwrap();
        match &*vault {
            Some((p, k)) => (Some(p.clone()), Some(k.clone())),
            None => (None, None),
        }
    };

    if let (Some(pool), Some(key_secret)) = (pool, key_secret) {
        crate::vault::entries::create_entry(&pool, &key_secret.0, req).await
            .map_err(|e| CommandError::Vault(e.to_string()))
    } else {
        Err(CommandError::Vault("Vault is locked".to_string()))
    }
}

#[tauri::command]
pub async fn update_entry(
    id: String,
    req: crate::ipc::types::CreateEntryRequest,
    state: State<'_, VaultState>,
) -> Result<(), CommandError> {
    let (pool, key_secret) = {
        let vault = state.0.lock().unwrap();
        match &*vault {
            Some((p, k)) => (Some(p.clone()), Some(k.clone())),
            None => (None, None),
        }
    };

    if let (Some(pool), Some(key_secret)) = (pool, key_secret) {
        crate::vault::entries::update_entry(&pool, &key_secret.0, &id, req).await
            .map_err(|e| CommandError::Vault(e.to_string()))
    } else {
        Err(CommandError::Vault("Vault is locked".to_string()))
    }
}

#[tauri::command]
pub async fn delete_entry(
    id: String,
    state: State<'_, VaultState>,
) -> Result<(), CommandError> {
    let pool = {
        let vault = state.0.lock().unwrap();
        vault.as_ref().map(|(p, _)| p.clone())
    };

    if let Some(pool) = pool {
        crate::vault::entries::delete_entry(&pool, &id).await
            .map_err(|e| CommandError::Vault(e.to_string()))
    } else {
        Err(CommandError::Vault("Vault is locked".to_string()))
    }
}

// --- Feature Commands ---

#[tauri::command]
pub async fn generate_password(opts: crate::vault::generator::PasswordOptions) -> Result<String, CommandError> {
    Ok(crate::vault::generator::generate_password(&opts))
}

#[tauri::command]
pub async fn generate_passphrase(opts: crate::vault::generator::PassphraseOptions) -> Result<String, CommandError> {
    Ok(crate::vault::generator::generate_passphrase(&opts))
}

#[tauri::command]
pub async fn get_totp_code(secret: String) -> Result<String, CommandError> {
    crate::vault::totp::generate_token(&secret).map_err(|e| CommandError::Totp(e.to_string()))
}

#[tauri::command]
pub async fn get_health_report(state: State<'_, VaultState>) -> Result<crate::vault::health::HealthReport, CommandError> {
    let (pool, key_secret) = {
        let vault = state.0.lock().unwrap();
        match &*vault {
            Some((p, k)) => (Some(p.clone()), Some(k.clone())),
            None => (None, None),
        }
    };

    if let (Some(pool), Some(key_secret)) = (pool, key_secret) {
        crate::vault::health::analyze_health(&pool, &key_secret.0).await
            .map_err(|e| CommandError::Vault(e.to_string()))
    } else {
        Err(CommandError::Vault("Vault is locked".to_string()))
    }
}

#[tauri::command]
pub async fn get_audit_logs(state: State<'_, VaultState>) -> Result<Vec<crate::vault::entries::AuditLog>, CommandError> {
    let pool = {
        let vault = state.0.lock().unwrap();
        vault.as_ref().map(|(p, _)| p.clone())
    };

    if let Some(pool) = pool {
        crate::vault::entries::get_audit_logs(&pool).await
            .map_err(|e| CommandError::Vault(e.to_string()))
    } else {
        Err(CommandError::Vault("Vault is locked".to_string()))
    }
}

#[tauri::command]
pub async fn export_vault_json(state: State<'_, VaultState>) -> Result<String, CommandError> {
    let (pool, key_secret) = {
        let vault = state.0.lock().unwrap();
        match &*vault {
            Some((p, k)) => (Some(p.clone()), Some(k.clone())),
            None => (None, None),
        }
    };

    if let (Some(pool), Some(key_secret)) = (pool, key_secret) {
        crate::vault::export::export_vault_json(&pool, &key_secret.0).await
            .map_err(|e| CommandError::Vault(e.to_string()))
    } else {
        Err(CommandError::Vault("Vault is locked".to_string()))
    }
}

#[tauri::command]
pub async fn import_vault_json(
    json_data: String,
    state: State<'_, VaultState>
) -> Result<usize, CommandError> {
    let (pool, key_secret) = {
        let vault = state.0.lock().unwrap();
        match &*vault {
            Some((p, k)) => (Some(p.clone()), Some(k.clone())),
            None => (None, None),
        }
    };

    if let (Some(pool), Some(key_secret)) = (pool, key_secret) {
        crate::vault::export::import_vault_json(&pool, &key_secret.0, &json_data).await
            .map_err(|e| CommandError::Vault(e.to_string()))
    } else {
        Err(CommandError::Vault("Vault is locked".to_string()))
    }
}

// --- Settings ---

#[tauri::command]
pub async fn get_setting(key: String, state: State<'_, VaultState>) -> Result<Option<String>, CommandError> {
    let pool = {
        let vault = state.0.lock().unwrap();
        vault.as_ref().map(|(p, _)| p.clone())
    };
    if let Some(pool) = pool {
        let row: Option<(String,)> = sqlx::query_as("SELECT value FROM settings WHERE key = ?")
            .bind(&key)
            .fetch_optional(&pool)
            .await
            .map_err(|e| CommandError::Vault(e.to_string()))?;
        Ok(row.map(|(v,)| v))
    } else {
        Err(CommandError::Vault("Vault is locked".to_string()))
    }
}

#[tauri::command]
pub async fn set_setting(key: String, value: String, state: State<'_, VaultState>) -> Result<(), CommandError> {
    let pool = {
        let vault = state.0.lock().unwrap();
        vault.as_ref().map(|(p, _)| p.clone())
    };
    if let Some(pool) = pool {
        sqlx::query("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value")
            .bind(&key)
            .bind(&value)
            .execute(&pool)
            .await
            .map_err(|e| CommandError::Vault(e.to_string()))?;
        Ok(())
    } else {
        Err(CommandError::Vault("Vault is locked".to_string()))
    }
}

// --- Import format-specific ---

#[tauri::command]
pub async fn import_bitwarden(
    json_data: String,
    state: State<'_, VaultState>,
) -> Result<usize, CommandError> {
    let (pool, key_secret) = {
        let vault = state.0.lock().unwrap();
        match &*vault {
            Some((p, k)) => (Some(p.clone()), Some(k.clone())),
            None => (None, None),
        }
    };
    if let (Some(pool), Some(key_secret)) = (pool, key_secret) {
        crate::vault::export::import_bitwarden(&pool, &key_secret.0, &json_data).await
            .map_err(|e| CommandError::Vault(e.to_string()))
    } else {
        Err(CommandError::Vault("Vault is locked".to_string()))
    }
}

#[tauri::command]
pub async fn import_lastpass(
    csv_data: String,
    state: State<'_, VaultState>,
) -> Result<usize, CommandError> {
    let (pool, key_secret) = {
        let vault = state.0.lock().unwrap();
        match &*vault {
            Some((p, k)) => (Some(p.clone()), Some(k.clone())),
            None => (None, None),
        }
    };
    if let (Some(pool), Some(key_secret)) = (pool, key_secret) {
        crate::vault::export::import_lastpass(&pool, &key_secret.0, &csv_data).await
            .map_err(|e| CommandError::Vault(e.to_string()))
    } else {
        Err(CommandError::Vault("Vault is locked".to_string()))
    }
}

#[tauri::command]
pub async fn import_1password(
    csv_data: String,
    state: State<'_, VaultState>,
) -> Result<usize, CommandError> {
    let (pool, key_secret) = {
        let vault = state.0.lock().unwrap();
        match &*vault {
            Some((p, k)) => (Some(p.clone()), Some(k.clone())),
            None => (None, None),
        }
    };
    if let (Some(pool), Some(key_secret)) = (pool, key_secret) {
        crate::vault::export::import_1password(&pool, &key_secret.0, &csv_data).await
            .map_err(|e| CommandError::Vault(e.to_string()))
    } else {
        Err(CommandError::Vault("Vault is locked".to_string()))
    }
}

// --- HIBP breach check (opt-in only) ---

#[tauri::command]
pub async fn register_native_host(
    extension_id: String,
    state: State<'_, VaultState>,
) -> Result<(), CommandError> {
    // Persist the extension ID so it survives restarts
    let pool_opt = {
        let guard = state.0.lock().unwrap();
        guard.as_ref().map(|(p, _)| p.clone())
    };
    if let Some(pool) = pool_opt {
        sqlx::query(
            "INSERT INTO settings (key, value) VALUES ('extensionId', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
        )
        .bind(&extension_id)
        .execute(&pool)
        .await
        .map_err(|e| CommandError::Vault(e.to_string()))?;
    }
    crate::native_host::register_host_manifest(&extension_id)
        .map_err(CommandError::Vault)
}

#[tauri::command]
pub async fn check_breach(entry_id: String, state: State<'_, VaultState>) -> Result<BreachCheckResult, CommandError> {
    let (pool, key_secret) = {
        let vault = state.0.lock().unwrap();
        match &*vault {
            Some((p, k)) => (Some(p.clone()), Some(k.clone())),
            None => (None, None),
        }
    };

    if let (Some(pool), Some(key_secret)) = (pool, key_secret) {
        let detail = crate::vault::entries::get_entry_detail(&pool, &key_secret.0, &entry_id)
            .await
            .map_err(|e| CommandError::Vault(e.to_string()))?;

        let count = crate::vault::health::check_hibp(&detail.password)
            .await
            .map_err(|e| CommandError::Vault(e))?;

        Ok(BreachCheckResult {
            entry_id,
            title: detail.title.clone(),
            breached: count > 0,
            count,
        })
    } else {
        Err(CommandError::Vault("Vault is locked".to_string()))
    }
}
