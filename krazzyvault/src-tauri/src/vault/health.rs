use sqlx::SqlitePool;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use crate::vault::entries::{get_entries, get_entry_detail};

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HealthReport {
    pub weak_entries: Vec<String>, // Entry IDs
    pub reused_entries: Vec<Vec<String>>, // Groups of Entry IDs with same password
    pub stale_entries: Vec<String>, // Entry IDs older than 90 days
}

pub async fn analyze_health(pool: &SqlitePool, key: &[u8; 32]) -> Result<HealthReport, crate::vault::entries::EntryError> {
    let entries = get_entries(pool).await?;
    
    let mut weak_entries = Vec::new();
    let mut stale_entries = Vec::new();
    let mut password_map: HashMap<String, Vec<String>> = HashMap::new();

    for entry in &entries {
        // Fetch full detail for password comparison
        let detail = get_entry_detail(pool, key, &entry.id).await?;
        
        // 1. Check Weak (length < 12 as a simple rule)
        if detail.password.len() < 12 {
            weak_entries.push(entry.id.clone());
        }

        // 2. Track for Reuse
        password_map.entry(detail.password.clone())
            .or_default()
            .push(entry.id.clone());

        // 3. Check Stale (simplistic check for demo - in real would parse updated_at)
        // For now, let's assume if it contains '2023' or older it's stale (stub logic)
        if entry.updated_at.contains("2023") || entry.updated_at.contains("2022") {
            stale_entries.push(entry.id.clone());
        }
    }

    // Filter reused
    let mut reused_entries = Vec::new();
    for (_, ids) in password_map {
        if ids.len() > 1 {
            reused_entries.push(ids);
        }
    }

    Ok(HealthReport {
        weak_entries,
        reused_entries,
        stale_entries,
    })
}
