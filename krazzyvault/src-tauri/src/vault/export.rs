use sqlx::SqlitePool;
use serde::{Deserialize, Serialize};
use crate::vault::entries::{get_entries, get_entry_detail, create_entry, EntryError};
use crate::ipc::types::CreateEntryRequest;

#[derive(Debug, Serialize, Deserialize)]
pub struct VaultExport {
    pub version: u32,
    pub entries: Vec<CreateEntryRequest>,
}

pub async fn export_vault_json(pool: &SqlitePool, key: &[u8; 32]) -> Result<String, EntryError> {
    let metadata = get_entries(pool).await?;
    let mut entries = Vec::new();

    for meta in metadata {
        let detail = get_entry_detail(pool, key, &meta.id).await?;
        entries.push(CreateEntryRequest {
            title: detail.title.clone(),
            urls: detail.urls.clone(),
            username: detail.username.clone(),
            password: detail.password.clone(),
            notes: detail.notes.clone(),
            folder_id: detail.folder_id.clone(),
            tags: detail.tags.clone(),
        });
    }

    let export = VaultExport {
        version: 1,
        entries,
    };

    serde_json::to_string_pretty(&export).map_err(|_| EntryError::EncryptionError) // Using EncryptionError as a generic serialisation error for now
}

pub async fn import_vault_json(pool: &SqlitePool, key: &[u8; 32], json_data: &str) -> Result<usize, EntryError> {
    let export: VaultExport = serde_json::from_str(json_data).map_err(|_| EntryError::EncryptionError)?;
    
    let mut count = 0;
    for req in export.entries {
        create_entry(pool, key, req).await?;
        count += 1;
    }

    Ok(count)
}
