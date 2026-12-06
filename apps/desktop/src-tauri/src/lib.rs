pub mod vault;
pub mod ipc;
pub mod native_host;

use tauri::Manager;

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
            ipc::commands::import_vault_json,
            ipc::commands::get_setting,
            ipc::commands::set_setting,
            ipc::commands::check_breach,
            ipc::commands::import_bitwarden,
            ipc::commands::import_lastpass,
            ipc::commands::import_1password,
            ipc::commands::register_native_host
        ])
        .on_window_event(|window, event| {
            // Minimise to tray on close (devrules §2.18)
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                let _ = window.hide();
            }
        })
        .setup(|app| {
            // System tray: right-click menu with Show / Lock / Quit
            use tauri::tray::{TrayIconBuilder, TrayIconEvent};
            use tauri::menu::{MenuBuilder, MenuItem};

            let show_item = MenuItem::with_id(app, "show", "Show KrazzyVault", true, None::<&str>)?;
            let lock_item = MenuItem::with_id(app, "lock", "Lock Vault", true, None::<&str>)?;
            let quit_item = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;

            let menu = MenuBuilder::new(app)
                .item(&show_item)
                .item(&lock_item)
                .separator()
                .item(&quit_item)
                .build()?;

            TrayIconBuilder::new()
                .icon(app.default_window_icon().unwrap().clone())
                .menu(&menu)
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click { .. } = event {
                        if let Some(window) = tray.app_handle().get_webview_window("main") {
                            let _ = window.show();
                            let _ = window.set_focus();
                        }
                    }
                })
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "show" => {
                        if let Some(window) = app.get_webview_window("main") {
                            let _ = window.show();
                            let _ = window.set_focus();
                        }
                    }
                    "lock" => {
                        // Lock the vault state — UI will react via get_vault_status
                        let state = app.state::<vault::db::VaultState>();
                        let mut vault = state.0.lock().unwrap();
                        *vault = None;
                        if let Some(window) = app.get_webview_window("main") {
                            let _ = window.show();
                        }
                    }
                    "quit" => std::process::exit(0),
                    _ => {}
                })
                .build(app)?;

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
