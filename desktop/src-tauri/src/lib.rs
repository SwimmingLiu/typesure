use tauri_plugin_sql::{Migration, MigrationKind};

#[tauri::command]
fn export_local_data(file_name: String, contents: String) -> Result<String, String> {
    let sanitized_file_name = file_name.replace(['/', '\\'], "-");
    let output_dir = dirs::download_dir()
        .or_else(dirs::home_dir)
        .ok_or_else(|| "Could not resolve a writable output directory".to_string())?;

    let output_path = output_dir.join(sanitized_file_name);
    std::fs::write(&output_path, contents).map_err(|error| error.to_string())?;

    Ok(output_path.to_string_lossy().to_string())
}

fn sqlite_migrations() -> Vec<Migration> {
    vec![
        Migration {
            version: 1,
            description: "create_desktop_drafts",
            sql: r#"
              CREATE TABLE IF NOT EXISTS drafts (
                draft_id TEXT PRIMARY KEY,
                source_type TEXT NOT NULL,
                source_app TEXT,
                source_host TEXT,
                title_hint TEXT,
                current_text TEXT NOT NULL,
                last_non_empty_text TEXT,
                status TEXT NOT NULL,
                is_favorite INTEGER NOT NULL DEFAULT 0,
                created_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL
              );
            "#,
            kind: MigrationKind::Up,
        },
        Migration {
            version: 2,
            description: "create_draft_versions",
            sql: r#"
              CREATE TABLE IF NOT EXISTS draft_versions (
                version_id TEXT PRIMARY KEY,
                draft_id TEXT NOT NULL,
                text TEXT NOT NULL,
                reason TEXT NOT NULL,
                created_at INTEGER NOT NULL,
                FOREIGN KEY(draft_id) REFERENCES drafts(draft_id) ON DELETE CASCADE
              );
            "#,
            kind: MigrationKind::Up,
        },
    ]
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_store::Builder::default().build())
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(
            tauri_plugin_sql::Builder::default()
                .add_migrations("sqlite:typesure-desktop.db", sqlite_migrations())
                .build(),
        )
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .invoke_handler(tauri::generate_handler![export_local_data])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
