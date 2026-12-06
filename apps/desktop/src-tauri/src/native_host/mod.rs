/**
 * Chrome Native Messaging host.
 *
 * Protocol: each message is a 4-byte little-endian length prefix followed by
 * a UTF-8 JSON body. Reads from stdin, writes to stdout.
 *
 * Registration: write the host manifest to:
 *   Linux:   ~/.config/google-chrome/NativeMessagingHosts/com.krazzyvault.nativehost.json
 *   macOS:   ~/Library/Application Support/Google/Chrome/NativeMessagingHosts/...
 *   Windows: HKCU\Software\Google\Chrome\NativeMessagingHosts\...
 */

use serde::{Deserialize, Serialize};
use std::io::{self, Read, Write};

#[derive(Debug, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum NativeRequest {
    QueryEntries {
        domain: String,
        #[serde(rename = "requestId")]
        request_id: u32,
    },
    Unlock {
        password: String,
        #[serde(rename = "vaultPath")]
        vault_path: String,
        #[serde(rename = "requestId")]
        request_id: u32,
    },
    CreateEntry {
        entry: serde_json::Value,
        #[serde(rename = "requestId")]
        request_id: u32,
    },
    GeneratePassword {
        opts: serde_json::Value,
        #[serde(rename = "requestId")]
        request_id: u32,
    },
    GetStatus {
        #[serde(rename = "requestId")]
        request_id: u32,
    },
}

#[derive(Debug, Serialize)]
pub struct NativeResponse {
    #[serde(rename = "requestId")]
    pub request_id: u32,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub entries: Option<Vec<serde_json::Value>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub success: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub password: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub locked: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
}

/// Read one native messaging frame from stdin.
pub fn read_message(stdin: &mut impl Read) -> io::Result<Vec<u8>> {
    let mut len_buf = [0u8; 4];
    stdin.read_exact(&mut len_buf)?;
    let len = u32::from_le_bytes(len_buf) as usize;
    let mut buf = vec![0u8; len];
    stdin.read_exact(&mut buf)?;
    Ok(buf)
}

/// Write one native messaging frame to stdout.
pub fn write_message(stdout: &mut impl Write, json: &[u8]) -> io::Result<()> {
    let len = (json.len() as u32).to_le_bytes();
    stdout.write_all(&len)?;
    stdout.write_all(json)?;
    stdout.flush()
}

/// Register the native messaging host manifest on the user's system.
/// `extension_id` should be the Chrome extension ID (e.g. "abcdefghij...").
pub fn register_host_manifest(extension_id: &str) -> Result<(), String> {
    let exe_path = std::env::current_exe()
        .map_err(|e| e.to_string())?
        .to_string_lossy()
        .to_string();

    let origin = format!("chrome-extension://{}/", extension_id);

    let manifest = serde_json::json!({
        "name": "com.krazzyvault.nativehost",
        "description": "KrazzyVault native messaging host",
        "path": exe_path,
        "type": "stdio",
        "allowed_origins": [origin]
    });

    let manifest_str = serde_json::to_string_pretty(&manifest).map_err(|e| e.to_string())?;

    #[cfg(target_os = "linux")]
    {
        let base = std::env::var("HOME").unwrap_or_default();
        let path = std::path::PathBuf::from(&base)
            .join(".config/google-chrome/NativeMessagingHosts/com.krazzyvault.nativehost.json");
        if let Some(parent) = path.parent() {
            std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
        }
        std::fs::write(&path, &manifest_str).map_err(|e| e.to_string())?;
    }

    #[cfg(target_os = "macos")]
    {
        let base = std::env::var("HOME").unwrap_or_default();
        let path = std::path::PathBuf::from(&base)
            .join("Library/Application Support/Google/Chrome/NativeMessagingHosts/com.krazzyvault.nativehost.json");
        if let Some(parent) = path.parent() {
            std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
        }
        std::fs::write(&path, &manifest_str).map_err(|e| e.to_string())?;
    }

    Ok(())
}
