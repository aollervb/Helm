import { isTauri } from "../platform/detection";

const DB_PATH = "sqlite:helm.db";

let dbInstance: InstanceType<typeof import("@tauri-apps/plugin-sql").default> | null = null;
let dbFailed = false;

/** Last error from Database.load() for UI/debugging. */
let lastLoadError: string | null = null;

/** Single in-flight load promise so concurrent getDb() callers all wait for the same load. */
let loadPromise: Promise<InstanceType<typeof import("@tauri-apps/plugin-sql").default> | null> | null = null;

/**
 * Call this when a DB operation throws; subsequent getDb() will return null for the rest of the session.
 */
export function setDbFailed(): void {
  dbFailed = true;
  dbInstance = null;
  loadPromise = null;
}

/**
 * Load the app SQLite database (Tauri only). Cached after first load.
 * Concurrent callers share the same load promise so no one gets null while the DB is still loading.
 */
export async function getDb(): Promise<InstanceType<typeof import("@tauri-apps/plugin-sql").default> | null> {
  if (!isTauri()) {
    console.debug("Helm: getDb() skipped (not Tauri)");
    return null;
  }
  if (dbFailed) {
    console.debug("Helm: getDb() skipped (DB failed earlier)");
    return null;
  }
  if (dbInstance) return dbInstance;
  if (!loadPromise) {
    console.debug("Helm: Loading SQLite database…");
    loadPromise = (async () => {
      try {
        const Database = (await import("@tauri-apps/plugin-sql")).default;
        const db = await Database.load(DB_PATH);
        dbInstance = db;
        lastLoadError = null;
        console.info("Helm: SQLite loaded (helm.db)");
        return db;
      } catch (err) {
        lastLoadError = err instanceof Error ? err.message : String(err);
        console.warn("Helm: SQLite load failed (will retry on next use)", err);
        loadPromise = null;
        return null;
      }
    })();
  }
  return loadPromise;
}

const RETRY_DELAY_MS = 600;

/**
 * Same as getDb(), but in Tauri if the first call returns null, waits briefly and tries once more.
 * Use for write operations so the DB has a chance to finish loading.
 */
export async function getDbWithRetry(): Promise<InstanceType<typeof import("@tauri-apps/plugin-sql").default> | null> {
  const db = await getDb();
  if (db) return db;
  if (!isTauri()) return null;
  await new Promise((r) => setTimeout(r, RETRY_DELAY_MS));
  return getDb();
}

/** Last error from Database.load() when load failed. Use in UI to explain why DB is unavailable. */
export function getLastLoadError(): string | null {
  return lastLoadError;
}

/** Resolves to whether SQLite is available. Use to show "SQLite" vs "—" in the UI. */
export async function getStorageBackend(): Promise<"sqlite" | "unavailable"> {
  if (!isTauri()) return "unavailable";
  if (dbFailed) return "unavailable";
  if (dbInstance) return "sqlite";
  const db = await getDb();
  return db ? "sqlite" : "unavailable";
}
