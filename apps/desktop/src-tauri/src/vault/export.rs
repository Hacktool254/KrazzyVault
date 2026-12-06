use sqlx::SqlitePool;
use serde::{Deserialize, Serialize};
use crate::vault::entries::{get_entries, get_entry_detail, create_entry, EntryError};
use crate::ipc::types::CreateEntryRequest;

// ─── KrazzyVault native export ───────────────────────────────────────────────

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
            totp_secret: detail.totp_secret.clone(),
            folder_id: detail.folder_id.clone(),
            tags: detail.tags.clone(),
        });
    }

    let export = VaultExport { version: 1, entries };
    serde_json::to_string_pretty(&export).map_err(|_| EntryError::EncryptionError)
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

// ─── Bitwarden JSON import ────────────────────────────────────────────────────

#[derive(Debug, Deserialize)]
struct BitwardenExport {
    items: Vec<BitwardenItem>,
}

#[derive(Debug, Deserialize)]
struct BitwardenItem {
    name: String,
    #[serde(rename = "type")]
    item_type: u32,   // 1=login, 2=secure note, 3=card, 4=identity
    notes: Option<String>,
    login: Option<BitwardenLogin>,
}

#[derive(Debug, Deserialize)]
struct BitwardenLogin {
    username: Option<String>,
    password: Option<String>,
    uris: Option<Vec<BitwardenUri>>,
    totp: Option<String>,
}

#[derive(Debug, Deserialize)]
struct BitwardenUri {
    uri: Option<String>,
}

pub async fn import_bitwarden_json(pool: &SqlitePool, key: &[u8; 32], json_data: &str) -> Result<usize, EntryError> {
    let export: BitwardenExport = serde_json::from_str(json_data).map_err(|_| EntryError::EncryptionError)?;
    let mut count = 0;

    for item in export.items {
        if item.item_type != 1 { continue; } // Only login items

        let login = match item.login {
            Some(l) => l,
            None => continue,
        };

        let urls = login.uris.as_ref().map(|uris| {
            uris.iter()
                .filter_map(|u| u.uri.as_deref())
                .collect::<Vec<_>>()
                .join("|")
        });

        let notes = item.notes.clone();

        let req = CreateEntryRequest {
            title: item.name.clone(),
            urls,
            username: login.username.clone(),
            password: login.password.unwrap_or_default(),
            notes,
            totp_secret: login.totp.filter(|s| !s.is_empty()),
            folder_id: None,
            tags: None,
        };

        create_entry(pool, key, req).await?;
        count += 1;
    }

    Ok(count)
}

// ─── 1Password CSV import ─────────────────────────────────────────────────────

pub async fn import_1password_csv(pool: &SqlitePool, key: &[u8; 32], csv_data: &str) -> Result<usize, EntryError> {
    let mut count = 0;
    let mut lines = csv_data.lines();

    // Skip header
    let header = match lines.next() {
        Some(h) => h,
        None => return Ok(0),
    };

    // Build column index map
    let cols: Vec<&str> = header.split(',').collect();
    let idx = |name: &str| cols.iter().position(|c| c.trim_matches('"').eq_ignore_ascii_case(name));

    let title_i = idx("Title").or_else(|| idx("title"));
    let user_i = idx("Username").or_else(|| idx("username"));
    let pw_i = idx("Password").or_else(|| idx("password"));
    let url_i = idx("URL").or_else(|| idx("url")).or_else(|| idx("Website"));
    let notes_i = idx("Notes").or_else(|| idx("notes"));

    for line in lines {
        if line.trim().is_empty() { continue; }
        let fields = parse_csv_line(line);

        let get = |i: Option<usize>| -> Option<String> {
            i.and_then(|idx| fields.get(idx)).map(|s| s.trim_matches('"').to_string()).filter(|s| !s.is_empty())
        };

        let req = CreateEntryRequest {
            title: get(title_i).unwrap_or_else(|| "Imported".to_string()),
            urls: get(url_i),
            username: get(user_i),
            password: get(pw_i).unwrap_or_default(),
            notes: get(notes_i),
            totp_secret: None,
            folder_id: None,
            tags: Some("imported,1password".to_string()),
        };

        create_entry(pool, key, req).await?;
        count += 1;
    }

    Ok(count)
}

// ─── LastPass CSV import ──────────────────────────────────────────────────────

pub async fn import_lastpass_csv(pool: &SqlitePool, key: &[u8; 32], csv_data: &str) -> Result<usize, EntryError> {
    // LastPass CSV format: url,username,password,totp,extra,name,grouping,fav
    let mut count = 0;
    let mut lines = csv_data.lines();
    lines.next(); // skip header

    for line in lines {
        if line.trim().is_empty() { continue; }
        let fields = parse_csv_line(line);
        if fields.len() < 6 { continue; }

        let url = fields[0].trim_matches('"').to_string();
        let username = fields[1].trim_matches('"').to_string();
        let password = fields[2].trim_matches('"').to_string();
        let totp = fields[3].trim_matches('"').to_string();
        let extra = fields[4].trim_matches('"').to_string();
        let name = fields[5].trim_matches('"').to_string();

        let req = CreateEntryRequest {
            title: if name.is_empty() { url.clone() } else { name },
            urls: if url.is_empty() { None } else { Some(url) },
            username: if username.is_empty() { None } else { Some(username) },
            password,
            notes: if extra.is_empty() { None } else { Some(extra) },
            totp_secret: if totp.is_empty() { None } else { Some(totp) },
            folder_id: None,
            tags: Some("imported,lastpass".to_string()),
        };

        create_entry(pool, key, req).await?;
        count += 1;
    }

    Ok(count)
}

// ─── Generic CSV import ────────────────────────────────────────────────────────

pub async fn import_generic_csv(
    pool: &SqlitePool,
    key: &[u8; 32],
    csv_data: &str,
    title_col: &str,
    url_col: Option<&str>,
    user_col: Option<&str>,
    pw_col: &str,
    notes_col: Option<&str>,
) -> Result<usize, EntryError> {
    let mut count = 0;
    let mut lines = csv_data.lines();
    let header = match lines.next() {
        Some(h) => h,
        None => return Ok(0),
    };

    let cols: Vec<&str> = header.split(',').collect();
    let idx = |name: &str| cols.iter().position(|c| c.trim_matches('"').eq_ignore_ascii_case(name));

    let ti = idx(title_col);
    let ui = url_col.and_then(|c| idx(c));
    let usi = user_col.and_then(|c| idx(c));
    let pi = idx(pw_col);
    let ni = notes_col.and_then(|c| idx(c));

    for line in lines {
        if line.trim().is_empty() { continue; }
        let fields = parse_csv_line(line);
        let get = |i: Option<usize>| -> Option<String> {
            i.and_then(|idx| fields.get(idx)).map(|s| s.trim_matches('"').to_string()).filter(|s| !s.is_empty())
        };

        let req = CreateEntryRequest {
            title: get(ti).unwrap_or_else(|| "Imported".to_string()),
            urls: get(ui),
            username: get(usi),
            password: get(pi).unwrap_or_default(),
            notes: get(ni),
            totp_secret: None,
            folder_id: None,
            tags: Some("imported".to_string()),
        };
        create_entry(pool, key, req).await?;
        count += 1;
    }

    Ok(count)
}

// ─── CSV line parser (handles quoted fields) ──────────────────────────────────

fn parse_csv_line(line: &str) -> Vec<String> {
    let mut fields = Vec::new();
    let mut field = String::new();
    let mut in_quotes = false;
    let mut chars = line.chars().peekable();

    while let Some(c) = chars.next() {
        match c {
            '"' => {
                if in_quotes && chars.peek() == Some(&'"') {
                    field.push('"');
                    chars.next();
                } else {
                    in_quotes = !in_quotes;
                }
            }
            ',' if !in_quotes => {
                fields.push(field.clone());
                field.clear();
            }
            _ => field.push(c),
        }
    }
    fields.push(field);
    fields
}

// ─── Expose new import commands in IPC ────────────────────────────────────────

pub use import_bitwarden_json as import_bitwarden;
pub use import_1password_csv as import_1password;
pub use import_lastpass_csv as import_lastpass;
