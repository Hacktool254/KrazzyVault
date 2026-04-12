// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
pub mod vault;
pub mod ipc;
pub mod native_host;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(vault::db::VaultState::new())
        .invoke_handler(tauri::generate_handler![
            ipc::commands::unlock_vault,
            ipc::commands::lock_vault,
            ipc::commands::get_vault_status,
            ipc::commands::list_entries,
            ipc::commands::get_entry_detail,
            ipc::commands::create_entry,
            ipc::commands::update_entry,
            ipc::commands::delete_entry,
            ipc::commands::generate_password,
            ipc::commands::generate_passphrase,
            ipc::commands::get_totp_code,
            ipc::commands::get_health_report,
            ipc::commands::get_audit_logs,
            ipc::commands::export_vault_json,
            ipc::commands::import_vault_json
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
