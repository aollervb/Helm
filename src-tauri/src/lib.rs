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

/// Resolve a relative path under base, rejecting traversal. Returns the full path.
fn resolve_under_base(base_canon: &std::path::Path, path: &str) -> Result<std::path::PathBuf, String> {
    let mut full = base_canon.to_path_buf();
    for comp in std::path::Path::new(path).components() {
        match comp {
            std::path::Component::Normal(s) => full.push(s),
            std::path::Component::ParentDir => {
                full.pop();
                if !full.starts_with(base_canon) {
                    return Err("Path traversal not allowed".to_string());
                }
            }
            _ => {}
        }
    }
    Ok(full)
}

/// Create a directory under the custom notes root.
#[tauri::command]
fn create_notes_dir(base: String, path: String) -> Result<(), String> {
    let base_canon = std::path::Path::new(&base).canonicalize().map_err(|e| e.to_string())?;
    let full = resolve_under_base(&base_canon, &path)?;
    std::fs::create_dir_all(&full).map_err(|e| e.to_string())
}

/// Move a file or directory under the custom notes root.
#[tauri::command]
fn move_notes_entry(base: String, from_path: String, to_path: String) -> Result<(), String> {
    let base_canon = std::path::Path::new(&base).canonicalize().map_err(|e| e.to_string())?;
    let from_full = resolve_under_base(&base_canon, &from_path)?;
    let to_full = resolve_under_base(&base_canon, &to_path)?;
    if !from_full.exists() {
        return Err("Source does not exist".to_string());
    }
    if let Some(parent) = to_full.parent() {
        std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    std::fs::rename(&from_full, &to_full).map_err(|e| e.to_string())
}

/// Remove a file or directory under the custom notes root.
#[tauri::command]
fn remove_notes_entry(base: String, path: String) -> Result<(), String> {
    let base_canon = std::path::Path::new(&base).canonicalize().map_err(|e| e.to_string())?;
    let full = resolve_under_base(&base_canon, &path)?;
    if full == base_canon {
        return Err("Cannot remove notes root".to_string());
    }
    if !full.starts_with(&base_canon) {
        return Err("Path traversal not allowed".to_string());
    }
    if full.is_dir() {
        std::fs::remove_dir_all(&full).map_err(|e| e.to_string())
    } else {
        std::fs::remove_file(&full).map_err(|e| e.to_string())
    }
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
        Migration {
            version: 2,
            description: "create_finance_tables",
            sql: "
                CREATE TABLE IF NOT EXISTS bank_accounts (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    account_type TEXT NOT NULL DEFAULT 'checking',
                    balance REAL NOT NULL DEFAULT 0,
                    currency TEXT NOT NULL DEFAULT 'USD',
                    created_at TEXT NOT NULL DEFAULT (datetime('now'))
                );
                CREATE TABLE IF NOT EXISTS recurring_expenses (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    amount REAL NOT NULL,
                    frequency TEXT NOT NULL DEFAULT 'monthly',
                    category TEXT NOT NULL DEFAULT '',
                    next_due TEXT,
                    created_at TEXT NOT NULL DEFAULT (datetime('now'))
                );
                CREATE TABLE IF NOT EXISTS expenses (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    description TEXT NOT NULL,
                    amount REAL NOT NULL,
                    category TEXT NOT NULL DEFAULT '',
                    account_id INTEGER,
                    expense_date TEXT NOT NULL,
                    created_at TEXT NOT NULL DEFAULT (datetime('now')),
                    FOREIGN KEY (account_id) REFERENCES bank_accounts(id)
                );
                CREATE TABLE IF NOT EXISTS stock_holdings (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    symbol TEXT NOT NULL,
                    shares REAL NOT NULL,
                    avg_cost REAL NOT NULL DEFAULT 0,
                    notes TEXT,
                    created_at TEXT NOT NULL DEFAULT (datetime('now'))
                );
                CREATE TABLE IF NOT EXISTS budgets (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    category TEXT NOT NULL,
                    amount_limit REAL NOT NULL,
                    period TEXT NOT NULL DEFAULT 'monthly',
                    created_at TEXT NOT NULL DEFAULT (datetime('now'))
                );
                CREATE TABLE IF NOT EXISTS saving_goals (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    target_amount REAL NOT NULL,
                    current_amount REAL NOT NULL DEFAULT 0,
                    deadline TEXT,
                    created_at TEXT NOT NULL DEFAULT (datetime('now'))
                );
                CREATE TABLE IF NOT EXISTS monthly_income (
                    id INTEGER PRIMARY KEY CHECK (id = 1),
                    amount REAL NOT NULL DEFAULT 0,
                    label TEXT NOT NULL DEFAULT 'Monthly income'
                );
                INSERT OR IGNORE INTO monthly_income (id, amount, label) VALUES (1, 0, 'Monthly income'                );
            ",
            kind: MigrationKind::Up,
        },
        Migration {
            version: 3,
            description: "add_monthly_income",
            sql: "
                CREATE TABLE IF NOT EXISTS monthly_income (
                    id INTEGER PRIMARY KEY CHECK (id = 1),
                    amount REAL NOT NULL DEFAULT 0,
                    label TEXT NOT NULL DEFAULT 'Monthly income'
                );
                INSERT OR IGNORE INTO monthly_income (id, amount, label) VALUES (1, 0, 'Monthly income');
            ",
            kind: MigrationKind::Up,
        },
        Migration {
            version: 4,
            description: "expenses_balance_applied",
            sql: "ALTER TABLE expenses ADD COLUMN balance_applied INTEGER NOT NULL DEFAULT 0;",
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
            create_notes_dir,
            move_notes_entry,
            remove_notes_entry,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
