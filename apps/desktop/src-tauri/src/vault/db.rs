use std::fs;
use std::io::Write;
use std::path::Path;
use sqlx::{ConnectOptions, sqlite::{SqliteConnectOptions, SqlitePool, SqlitePoolOptions}};
use std::sync::Mutex;
use crate::vault::encryption::SecretKey;
use hex;

pub type Result<T> = std::result::Result<T, sqlx::Error>;

/// Managed state for the vault pool
pub struct VaultState(pub Mutex<Option<(SqlitePool, SecretKey)>>);

impl VaultState {
    pub fn new() -> Self {
        Self(Mutex::new(None))
    }
}

/// Initializes or opens a vault database at the given path.
/// PRD §6.1 / TechStack §3.2
pub async fn open_vault(path: &Path, key: &SecretKey) -> Result<SqlitePool> {
    // 1. Prepare connection options with SQLCipher key
    // We use a hex-encoded key as recommended by SQLCipher for maximum safety
    // SQLCipher requires the key to be set via a raw PRAGMA after connection.
    // We open the pool with a connection hook that runs PRAGMA key = "x'...'" immediately.
    let key_hex = hex::encode(key.0);

    let opts = SqliteConnectOptions::new()
        .filename(path)
        .create_if_missing(true)
        .log_statements(tracing::log::LevelFilter::Off);

    // Pool with correctly quoted key pragma
    let pool = SqlitePoolOptions::new()
        .max_connections(5)
        .connect_with(
            SqliteConnectOptions::new()
                .filename(path)
                .create_if_missing(true)
                .log_statements(tracing::log::LevelFilter::Off)
                .pragma("key", format!("\"x'{}'\"", key_hex))
        )
        .await?;

    // 3. Initialize schema
    init_schema(&pool).await?;

    Ok(pool)
}

async fn init_schema(pool: &SqlitePool) -> Result<()> {
    // --- Core Tables ---
    
    // Entries table: stores metadata and encrypted pointers
    sqlx::query(
        "CREATE TABLE IF NOT EXISTS entries (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            urls TEXT,
            username TEXT,
            password_enc BLOB NOT NULL,
            notes_enc BLOB,
            totp_secret_enc BLOB,
            tags TEXT,
            folder_id TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );"
    ).execute(pool).await?;

    // Migration: add totp_secret_enc to existing vaults that predate this column.
    // Silently ignored if column already exists.
    let _ = sqlx::query("ALTER TABLE entries ADD COLUMN totp_secret_enc BLOB")
        .execute(pool)
        .await;

    // Password History table: stores old encrypted passwords
    sqlx::query(
        "CREATE TABLE IF NOT EXISTS password_history (
            id TEXT PRIMARY KEY,
            entry_id TEXT NOT NULL,
            password_enc BLOB NOT NULL,
            changed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(entry_id) REFERENCES entries(id) ON DELETE CASCADE
        );"
    ).execute(pool).await?;

    // Folders table
    sqlx::query(
        "CREATE TABLE IF NOT EXISTS folders (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            parent_id TEXT,
            FOREIGN KEY(parent_id) REFERENCES folders(id)
        );"
    ).execute(pool).await?;

    // Tags and Mapping
    sqlx::query(
        "CREATE TABLE IF NOT EXISTS tags (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL UNIQUE
        );"
    ).execute(pool).await?;

    sqlx::query(
        "CREATE TABLE IF NOT EXISTS entry_tags (
            entry_id TEXT NOT NULL,
            tag_id TEXT NOT NULL,
            PRIMARY KEY(entry_id, tag_id),
            FOREIGN KEY(entry_id) REFERENCES entries(id),
            FOREIGN KEY(tag_id) REFERENCES tags(id)
        );"
    ).execute(pool).await?;

    // Audit Log table (Renamed to audit_logs for consistency with IPC)
    sqlx::query(
        "CREATE TABLE IF NOT EXISTS audit_logs (
            id TEXT PRIMARY KEY,
            event_type TEXT NOT NULL,
            entry_id TEXT,
            description TEXT,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
        );"
    ).execute(pool).await?;

    // Settings table
    sqlx::query(
        "CREATE TABLE IF NOT EXISTS settings (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
        );"
    ).execute(pool).await?;

    Ok(())
}

/// Implements atomic write: temp file -> fsync -> rename.
/// PRD §NFR-10 / TechStack §3.2
pub fn atomic_write(path: &Path, data: &[u8]) -> Result<()> {
    let _parent = path.parent().ok_or_else(|| std::io::Error::new(std::io::ErrorKind::NotFound, "Invalid path"))?;
    let mut tmp_path = path.to_path_buf();
    tmp_path.set_extension("tmp");

    let mut file = fs::File::create(&tmp_path).map_err(sqlx::Error::Io)?; // Wrapping IO error
    file.write_all(data).map_err(sqlx::Error::Io)?;
    file.sync_all().map_err(sqlx::Error::Io)?;
    
    fs::rename(tmp_path, path).map_err(sqlx::Error::Io)?;
    
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::tempdir;
    use crate::vault::encryption::derive_key;

    #[tokio::test]
    async fn test_db_setup_and_migrations() {
        let dir = tempdir().unwrap();
        let db_path = dir.path().join("vault.db");
        let key = derive_key("test-password", b"salt-123").unwrap();
        
        let pool = open_vault(&db_path, &key).await.expect("Failed to open vault");
        
        // Check if a table exists
        let row: (i32,) = sqlx::query_as("SELECT count(*) FROM sqlite_master WHERE type='table' AND name='entries'")
            .fetch_one(&pool)
            .await
            .unwrap();
        
        assert_eq!(row.0, 1);
    }

    #[test]
    fn test_atomic_write() {
        let dir = tempdir().unwrap();
        let target = dir.path().join("file.txt");
        let data = b"Atomic content";
        
        atomic_write(&target, data).expect("Atomic write failed");
        
        assert!(target.exists());
        let content = fs::read(&target).unwrap();
        assert_eq!(content, data);
        
        let tmp = target.with_extension("tmp");
        assert!(!tmp.exists());
    }
}
