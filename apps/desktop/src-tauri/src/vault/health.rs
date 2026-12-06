use sqlx::SqlitePool;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use crate::vault::entries::{get_entries, get_entry_detail};

#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct HealthIssue {
    pub entry_id: String,
    pub title: String,
    pub kind: String, // "weak" | "reused" | "breached"
}

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HealthReport {
    pub total_entries: usize,
    pub issue_count: usize,
    pub score: u8,          // 0–100
    pub issues: Vec<HealthIssue>,
}

/// Password entropy in bits (approximate)
fn entropy_bits(pw: &str) -> f64 {
    let mut pool = 0usize;
    if pw.chars().any(|c| c.is_ascii_uppercase()) { pool += 26; }
    if pw.chars().any(|c| c.is_ascii_lowercase()) { pool += 26; }
    if pw.chars().any(|c| c.is_ascii_digit())     { pool += 10; }
    if pw.chars().any(|c| !c.is_alphanumeric())   { pool += 32; }
    if pool == 0 { pool = 26; }
    (pw.len() as f64) * (pool as f64).log2()
}

pub async fn analyze_health(
    pool: &SqlitePool,
    key: &[u8; 32],
) -> Result<HealthReport, crate::vault::entries::EntryError> {
    let entries = get_entries(pool).await?;
    let total = entries.len();

    let mut issues: Vec<HealthIssue> = Vec::new();
    let mut password_map: HashMap<String, Vec<(String, String)>> = HashMap::new(); // pw -> [(id, title)]

    for meta in &entries {
        let detail = get_entry_detail(pool, key, &meta.id).await?;

        // Weak: entropy < 50 bits or length < 10
        if entropy_bits(&detail.password) < 50.0 || detail.password.len() < 10 {
            issues.push(HealthIssue {
                entry_id: meta.id.clone(),
                title: meta.title.clone(),
                kind: "weak".to_string(),
            });
        }

        password_map
            .entry(detail.password.clone())
            .or_default()
            .push((meta.id.clone(), meta.title.clone()));
    }

    // Reused: same password in >1 entry
    for (_, group) in &password_map {
        if group.len() > 1 {
            for (id, title) in group {
                // Only add if not already marked weak
                if !issues.iter().any(|i| &i.entry_id == id) {
                    issues.push(HealthIssue {
                        entry_id: id.clone(),
                        title: title.clone(),
                        kind: "reused".to_string(),
                    });
                }
            }
        }
    }

    let issue_count = issues.len();
    // Score: 100 minus 10 per issue, floor 0
    let score = if total == 0 {
        100u8
    } else {
        let penalty = (issue_count * 10).min(100);
        (100 - penalty) as u8
    };

    Ok(HealthReport { total_entries: total, issue_count, score, issues })
}

/// Check a single password against HIBP k-anonymity API.
/// Returns number of times breached (0 = not breached).
/// Only called on explicit user opt-in.
pub async fn check_hibp(password: &str) -> Result<u32, String> {
    use sha1::{Sha1, Digest};

    let mut hasher = Sha1::new();
    hasher.update(password.as_bytes());
    let hash = format!("{:X}", hasher.finalize());

    let prefix = &hash[..5];
    let suffix = &hash[5..];

    let url = format!("https://api.pwnedpasswords.com/range/{}", prefix);
    let resp = reqwest::get(&url).await.map_err(|e| e.to_string())?;
    let body = resp.text().await.map_err(|e| e.to_string())?;

    for line in body.lines() {
        let mut parts = line.splitn(2, ':');
        if let (Some(s), Some(count)) = (parts.next(), parts.next()) {
            if s.eq_ignore_ascii_case(suffix) {
                return count.trim().parse::<u32>().map_err(|e| e.to_string());
            }
        }
    }

    Ok(0)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_entropy_weak() {
        // Short, lowercase-only password
        let bits = entropy_bits("abc");
        assert!(bits < 50.0, "Short password should be weak: {}", bits);
    }

    #[test]
    fn test_entropy_strong() {
        let bits = entropy_bits("Tr0ub4dor&3XkP#9");
        assert!(bits >= 50.0, "Strong password should pass: {}", bits);
    }
}
