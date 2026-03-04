// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

/// Read a note file when using a custom notes root (path from directory picker).
#[tauri::command]
fn read_notes_file(base: String, path: String) -> Result<String, String> {
    let full = std::path::Path::new(&base).join(&path);
    let full = full.canonicalize().map_err(|e| e.to_string())?;
    let base_canon = std::path::Path::new(&base).canonicalize().map_err(|e| e.to_string())?;
    if !full.starts_with(&base_canon) {
        return Err("Path traversal not allowed".to_string());
    }
    std::fs::read_to_string(&full).map_err(|e| e.to_string())
}

/// Write a note file when using a custom notes root.
#[tauri::command]
fn write_notes_file(base: String, path: String, content: String) -> Result<(), String> {
    let base_canon = std::path::Path::new(&base).canonicalize().map_err(|e| e.to_string())?;
    let mut full = base_canon.clone();
    for comp in std::path::Path::new(&path).components() {
        match comp {
            std::path::Component::Normal(s) => full.push(s),
            std::path::Component::ParentDir => {
                full.pop();
                if !full.starts_with(&base_canon) {
                    return Err("Path traversal not allowed".to_string());
                }
            }
            _ => {}
        }
    }
    if let Some(parent) = full.parent() {
        std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    std::fs::write(&full, content).map_err(|e| e.to_string())
}

#[derive(serde::Serialize)]
struct DirEntryDto {
    name: String,
    is_directory: bool,
    is_file: bool,
}

/// List directory when using a custom notes root.
#[tauri::command]
fn list_notes_dir(base: String, path: String) -> Result<Vec<DirEntryDto>, String> {
    let full = std::path::Path::new(&base).join(&path);
    let full = if full.exists() {
        full.canonicalize().map_err(|e| e.to_string())?
    } else {
        return Ok(Vec::new());
    };
    let base_canon = std::path::Path::new(&base).canonicalize().map_err(|e| e.to_string())?;
    if !full.starts_with(&base_canon) {
        return Err("Path traversal not allowed".to_string());
    }
    let mut entries = Vec::new();
    for e in std::fs::read_dir(&full).map_err(|e| e.to_string())? {
        let e = e.map_err(|e| e.to_string())?;
        let meta = e.metadata().map_err(|e| e.to_string())?;
        entries.push(DirEntryDto {
            name: e.file_name().to_string_lossy().to_string(),
            is_directory: meta.is_dir(),
            is_file: meta.is_file(),
        });
    }
    Ok(entries)
}

fn helm_migrations() -> Vec<tauri_plugin_sql::Migration> {
    use tauri_plugin_sql::{Migration, MigrationKind};
    vec![
        Migration {
            version: 1,
            description: "create_todos_and_links",
            sql: "
                CREATE TABLE IF NOT EXISTS todos (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    title TEXT NOT NULL,
                    completed INTEGER NOT NULL DEFAULT 0,
                    tags TEXT NOT NULL DEFAULT '[]',
                    due_date TEXT,
                    project TEXT,
                    created_at TEXT NOT NULL DEFAULT (datetime('now'))
                );
                CREATE TABLE IF NOT EXISTS links (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    url TEXT NOT NULL,
                    label TEXT NOT NULL,
                    icon TEXT,
                    category TEXT NOT NULL DEFAULT '',
                    sort_order INTEGER NOT NULL DEFAULT 0,
                    created_at TEXT NOT NULL DEFAULT (datetime('now'))
                );
            ",
            kind: MigrationKind::Up,
        },
    ]
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_shell::init())
        .plugin(
            tauri_plugin_sql::Builder::default()
                .add_migrations("sqlite:helm.db", helm_migrations())
                .build(),
        )
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            greet,
            read_notes_file,
            write_notes_file,
            list_notes_dir,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
