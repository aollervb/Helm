# How todos/links load (and where it can fail)

## Flow when you open the Todos tab

1. **TodosPanel mounts** → `useEffect` runs → calls `load()` from the store.

2. **Store `load()`** → calls `todosService.listTodos()` and then `set({ items, loadedOnce: true })`.

3. **`listTodos()`** (in `src/services/todos.ts`):
   - Calls `getDb()`. If not in Tauri, or DB previously failed → returns `null`.
   - If `getDb()` returns a **db**:
     - Runs `db.select("SELECT * FROM todos ...")`.
     - Returns the rows (and we log "listTodos() from SQLite", count).
   - If `getDb()` returns **null**:
     - Reads from `localStorage` key `helm_todos` (often empty).
     - Returns that (we log "listTodos() from localStorage", count).
   - If **any error** is thrown (e.g. select fails):
     - We call `setDbFailed()`, then return `localStorage` data (we log "listTodos() failed..." and "from localStorage (after error)").

4. **`getDb()`** (in `src/services/database.ts`):
   - If `!isTauri()` → returns `null` (we log "getDb() skipped (not Tauri)").
   - If `dbFailed` → returns `null` (we log "getDb() skipped (DB failed earlier)").
   - If we already have `dbInstance` → returns it.
   - Otherwise starts or awaits a single **loadPromise** that:
     - Imports the SQL plugin and runs `Database.load("sqlite:helm.db")`.
     - On success: saves the instance, logs "SQLite loaded (helm.db)", returns it.
     - On failure: sets `dbFailed`, logs "SQLite load failed...", returns `null`.

So the **first time** you open Todos, one of these is happening:

- **A)** `isTauri()` is false → we never use the DB, we only use localStorage (empty).
- **B)** `getDb()` is still loading and we’re not awaiting it correctly (we think we are, so this is less likely).
- **C)** `Database.load()` throws (e.g. plugin not ready, path wrong) → we set `dbFailed` and from then on always use localStorage.
- **D)** `getDb()` returns the db, but `db.select(...)` throws (e.g. table missing, migration not run) → we set `dbFailed` and fall back to localStorage.
- **E)** `db.select(...)` succeeds but returns **empty** (e.g. migrations run after first use, or wrong DB file) → we’d show 0 items from “SQLite”.

When you **add a todo**, we call `addTodo()` then `load()`. If the **add** goes to the DB, the next `load()` still uses the same DB and would return the full list. So if you then see “past” todos, the DB is working by then; the bug is that on **first** load we’re not getting that same DB or same data.

## What to check (with the new debug UI)

In the **Sidebar footer** you’ll see something like:

- **Storage:** SQLite | Local  
  (from `getStorageBackend()`: do we have a DB instance / did we give up?)

- **Todos last load:** from SQLite, 5 items | from localStorage, 0 items | (error), 0 items  
  (from the last `listTodos()`: which path we took and how many items we got)

If you open the Todos tab and it says:

- **Storage: Local** and **Todos last load: from localStorage, 0**  
  → We’re not using the DB at all. Either we’re not in Tauri, or the DB failed earlier (check console for “SQLite load failed” or “getDb() skipped”).

- **Storage: SQLite** but **Todos last load: from localStorage, 0**  
  → DB is available now, but when we ran `listTodos()` we still got null (e.g. race: first load ran before DB was ready, then `getStorageBackend()` ran after and saw the DB). So the first load can be “too early”.

- **Todos last load: from SQLite, 0 items**  
  → We hit the DB but the table is empty or the SELECT returned no rows (wrong file, or migrations not run yet).

- **Todos last load: (error), 0 items**  
  → `listTodos()` threw (e.g. select failed); we then set `dbFailed` and used localStorage.

## Console logs to look for

When you open the app and then open the Todos tab, check the console (filter by “Helm”):

1. **“Helm: getDb() skipped (not Tauri)”** → You’re in the browser; DB is never used.
2. **“Helm: Loading SQLite database…”** then **“Helm: SQLite loaded (helm.db)”** → DB opened successfully.
3. **“Helm: SQLite load failed, ...”** → DB open failed; we fall back to localStorage for the rest of the session.
4. **“Helm: listTodos() from SQLite”** with `count: N` → We read N todos from the DB.
5. **“Helm: listTodos() from localStorage”** with `count: 0` → We didn’t use the DB (or it failed) and localStorage had no todos.

Share what you see in the Sidebar debug line and these logs, and we can pinpoint which of A–E it is.
