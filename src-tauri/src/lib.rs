mod dialogs;
mod document;
mod error;
mod lang;
mod library;
mod pdf;

use tauri::Manager;

pub fn run() {
    tauri::Builder::default()
        // Drugie uruchomienie pokazuje istniejące okno, żeby dwa programy nie nadpisywały segregatora.
        .plugin(tauri_plugin_single_instance::init(|app, _, _| {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.unminimize();
                let _ = window.set_focus();
            }
        }))
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            lang::language,
            lang::set_language,
            library::load_library,
            library::save_library,
            document::read_doc,
            document::write_doc,
            document::read_image,
            dialogs::pick_open,
            dialogs::pick_save,
            dialogs::open_url,
            pdf::export_pdf,
        ])
        .run(tauri::generate_context!())
        .expect("nie udało się uruchomić mdWriter");
}
