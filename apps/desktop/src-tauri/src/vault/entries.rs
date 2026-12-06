use sqlx::SqlitePool;
use uuid::Uuid;
use zeroize::{Zeroize, ZeroizeOnDrop};
use crate::vault::encryption::{encrypt, decrypt};
use crate::ipc::types::{EntryMetadata, EntryDetail, CreateEntryRequest};

pub type Result<T> = std::result::Result<T, EntryError>;

#[derive(Debug, thiserror::Error)]
pub enum EntryError {
    #[error("Database error")]
    DatabaseError(#[from] sqlx::Error),
    #[error("Encryption error")]
    EncryptionError,
    #[error("Entry not found")]
    NotFound,
}

/// Internal DB representation of an entry
#[derive(Debug, sqlx::FromRow, Zeroize, ZeroizeOnDrop)]
pub struct DbEntry {
    pub id: String,
    pub title: String,
    pub urls: Option<String>,
    pub username: Option<String>,
    pub password_enc: Vec<u8>,
    pub notes_enc: Option<Vec<u8>>,
    pub totp_secret_enc: Option<Vec<u8>>,
    pub tags: Option<String>,
    pub folder_id: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

async fn log_event(
    pool: &SqlitePool,
    event_type: &str,
    entry_id: Option<&str>,
    description: &str,
) -> Result<()> {
    let id = Uuid::new_v4().to_string();
    sqlx::query(
        "INSERT INTO audit_logs (id, event_type, entry_id, description) VALUES (?, ?, ?, ?)"
    )
    .bind(id)
    .bind(event_type)
    .bind(entry_id)
    .bind(description)
    .execute(pool)
    .await?;
    Ok(())
}

/// Creates a new vault entry
pub async fn create_entry(pool: &SqlitePool, key: &[u8; 32], req: CreateEntryRequest) -> Result<String> {
    let id = Uuid::new_v4().to_string();
    
    let password_enc = encrypt(key, req.password.as_bytes()).map_err(|_| EntryError::EncryptionError)?;
    let notes_enc = req.notes.as_ref().map(|n| {
        encrypt(key, n.as_bytes()).map_err(|_| EntryError::EncryptionError)
    }).transpose()?;
    let totp_secret_enc = req.totp_secret.as_ref().map(|t| {
        encrypt(key, t.as_bytes()).map_err(|_| EntryError::EncryptionError)
    }).transpose()?;

    let log_title = req.title.clone();
    sqlx::query(
        "INSERT INTO entries (id, title, urls, username, password_enc, notes_enc, totp_secret_enc, tags, folder_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
    )
    .bind(&id)
    .bind(&req.title)
    .bind(&req.urls)
    .bind(&req.username)
    .bind(&password_enc)
    .bind(&notes_enc)
    .bind(&totp_secret_enc)
    .bind(&req.tags)
    .bind(&req.folder_id)
    .execute(pool)
    .await?;

    log_event(pool, "CREATE", Some(&id), &format!("Created entry: {}", log_title)).await?;

    Ok(id)
}

/// Fetches all entry metadata (no passwords/notes)
pub async fn get_entries(pool: &SqlitePool) -> Result<Vec<EntryMetadata>> {
    let rows = sqlx::query_as::<_, EntryMetadata>(
        "SELECT id, title, urls, username, tags, folder_id, created_at, updated_at FROM entries ORDER BY title ASC"
    )
    .fetch_all(pool)
    .await?;

    Ok(rows)
}

/// Fetches full entry details including decrypted password
pub async fn get_entry_detail(pool: &SqlitePool, key: &[u8; 32], id: &str) -> Result<EntryDetail> {
    let db_entry = sqlx::query_as::<_, DbEntry>("SELECT * FROM entries WHERE id = ?")
        .bind(id)
        .fetch_optional(pool)
        .await?
        .ok_or(EntryError::NotFound)?;

    let password = String::from_utf8(
        decrypt(key, &db_entry.password_enc).map_err(|_| EntryError::EncryptionError)?
    ).map_err(|_| EntryError::EncryptionError)?;

    let notes = db_entry.notes_enc.as_ref().map(|n| {
        decrypt(key, n).map_err(|_| EntryError::EncryptionError)
            .and_then(|p| String::from_utf8(p).map_err(|_| EntryError::EncryptionError))
    }).transpose()?;

    let totp_secret = db_entry.totp_secret_enc.as_ref().map(|t| {
        decrypt(key, t).map_err(|_| EntryError::EncryptionError)
            .and_then(|p| String::from_utf8(p).map_err(|_| EntryError::EncryptionError))
    }).transpose()?;

    log_event(pool, "VIEW", Some(id), &format!("Viewed entry: {}", db_entry.title)).await?;

    Ok(EntryDetail {
        id: db_entry.id.clone(),
        title: db_entry.title.clone(),
        urls: db_entry.urls.clone(),
        username: db_entry.username.clone(),
        password,
        notes,
        totp_secret,
        tags: db_entry.tags.clone(),
        folder_id: db_entry.folder_id.clone(),
    })
}

/// Updates an existing entry and saves old password to history if changed
pub async fn update_entry(
    pool: &SqlitePool, 
    key: &[u8; 32], 
    id: &str, 
    req: CreateEntryRequest
) -> Result<()> {
    // 1. Fetch current password to check for changes
    let current = get_entry_detail(pool, key, id).await?;
    
    if current.password != req.password {
        // Save to history
        let history_id = Uuid::new_v4().to_string();
        let old_password_enc = encrypt(key, current.password.as_bytes()).map_err(|_| EntryError::EncryptionError)?;
        
        sqlx::query(
            "INSERT INTO password_history (id, entry_id, password_enc) VALUES (?, ?, ?)"
        )
        .bind(&history_id)
        .bind(id)
        .bind(&old_password_enc)
        .execute(pool)
        .await?;

        // Truncate history to max 10
        sqlx::query(
            "DELETE FROM password_history WHERE entry_id = ? AND id NOT IN (
                SELECT id FROM password_history WHERE entry_id = ? ORDER BY changed_at DESC LIMIT 10
            )"
        )
        .bind(id)
        .bind(id)
        .execute(pool)
        .await?;
    }

    // 2. Encrypt new data
    let password_enc = encrypt(key, req.password.as_bytes()).map_err(|_| EntryError::EncryptionError)?;
    let notes_enc = req.notes.as_ref().map(|n| {
        encrypt(key, n.as_bytes()).map_err(|_| EntryError::EncryptionError)
    }).transpose()?;
    let totp_secret_enc = req.totp_secret.as_ref().map(|t| {
        encrypt(key, t.as_bytes()).map_err(|_| EntryError::EncryptionError)
    }).transpose()?;

    let log_title = req.title.clone();

    // 3. Update entry
    sqlx::query(
        "UPDATE entries SET title = ?, urls = ?, username = ?, password_enc = ?, notes_enc = ?, totp_secret_enc = ?, tags = ?, folder_id = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?"
    )
    .bind(&req.title)
    .bind(&req.urls)
    .bind(&req.username)
    .bind(&password_enc)
    .bind(&notes_enc)
    .bind(&totp_secret_enc)
    .bind(&req.tags)
    .bind(&req.folder_id)
    .bind(id)
    .execute(pool)
    .await?;

    log_event(pool, "UPDATE", Some(id), &format!("Updated entry: {}", log_title)).await?;

    Ok(())
}

/// Deletes an entry
pub async fn delete_entry(pool: &SqlitePool, id: &str) -> Result<()> {
    let result = sqlx::query("DELETE FROM entries WHERE id = ?")
        .bind(id)
        .execute(pool)
        .await?;

    if result.rows_affected() == 0 {
        return Err(EntryError::NotFound);
    }

    log_event(pool, "DELETE", Some(id), "Deleted entry").await?;

    Ok(())
}

#[derive(Debug, serde::Serialize, sqlx::FromRow)]
#[serde(rename_all = "camelCase")]
pub struct AuditLog {
    pub id: String,
    pub event_type: String,
    pub entry_id: Option<String>,
    pub description: Option<String>,
    pub timestamp: String,
}

pub async fn get_audit_logs(pool: &SqlitePool) -> Result<Vec<AuditLog>> {
    let rows = sqlx::query_as::<_, AuditLog>(
        "SELECT id, event_type, entry_id, description, timestamp FROM audit_logs ORDER BY timestamp DESC LIMIT 100"
    )
    .fetch_all(pool)
    .await?;

    Ok(rows)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::vault::db::open_vault;
    use crate::vault::encryption::derive_key;
    use tempfile::tempdir;

    #[tokio::test]
    async fn test_entry_crud_lifecycle() {
        let dir = tempdir().unwrap();
        let db_path = dir.path().join("test.db");
        let key_data = derive_key("test", b"salty123").unwrap();
        let key = key_data.0;
        let pool = open_vault(&db_path, &key_data).await.unwrap();

        let req = CreateEntryRequest {
            title: "Test Site".to_string(),
            urls: Some("https://test.com".to_string()),
            username: Some("tester".to_string()),
            password: "super-secret".to_string(),
            notes: Some("Secret notes".to_string()),
            folder_id: None,
            tags: None,
        };

        // Create
        let id = create_entry(&pool, &key, req).await.expect("Failed to create entry");

        // Read List
        let entries = get_entries(&pool).await.unwrap();
        assert_eq!(entries.len(), 1);
        assert_eq!(entries[0].title, "Test Site");

        // Read Detail
        let detail = get_entry_detail(&pool, &key, &id).await.expect("Failed to get detail");
        assert_eq!(detail.password, "super-secret");
        assert_eq!(detail.notes, Some("Secret notes".to_string()));

        // Delete
        delete_entry(&pool, &id).await.expect("Failed to delete");
        let entries_after = get_entries(&pool).await.unwrap();
        assert_eq!(entries_after.len(), 0);
    }
}
