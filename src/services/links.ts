import { getDbWithRetry, getLastLoadError, setDbFailed } from "./database";
import { isTauri } from "../platform/detection";

export interface Link {
  id: number;
  url: string;
  label: string;
  icon: string | null;
  category: string;
  sort_order: number;
  created_at: string;
}

function normalizeSelectResult<T>(raw: unknown): T[] {
  if (Array.isArray(raw)) return raw as T[];
  if (raw && typeof raw === "object") {
    const o = raw as Record<string, unknown>;
    if (Array.isArray(o.rows)) return o.rows as T[];
    if (Array.isArray(o.values)) return o.values as T[];
    return [raw as unknown as T];
  }
  return [];
}

export type ListLinksSource = "sqlite" | "error";

export interface ListLinksResult {
  items: Link[];
  source: ListLinksSource;
}

function dbUnavailableMessage(): string {
  if (!isTauri()) return "Quick links require the desktop app (SQLite).";
  const err = getLastLoadError();
  return err
    ? `Database isn't available: ${err}`
    : "Database isn't available. Try again or restart the app.";
}

export async function listLinks(): Promise<ListLinksResult> {
  try {
    const db = await getDbWithRetry();
    if (!db) {
      console.info("Helm: listLinks() — no DB (browser or failed), returning empty");
      return { items: [], source: "error" };
    }
    const raw = await db.select<unknown>("SELECT * FROM links ORDER BY category ASC, sort_order ASC");
    const rows = normalizeSelectResult<Link>(raw);
    console.info("Helm: listLinks() from SQLite", { count: rows.length });
    return { items: rows, source: "sqlite" };
  } catch (err) {
    console.warn("Helm: listLinks() failed", err);
    setDbFailed();
    return { items: [], source: "error" };
  }
}

export async function addLink(
  url: string,
  label: string,
  options?: { icon?: string | null; category?: string }
): Promise<Link> {
  const icon = options?.icon ?? null;
  const category = options?.category ?? "";
  const sort_order = 0;

  const db = await getDbWithRetry();
  if (!db) throw new Error(dbUnavailableMessage());

  try {
    await db.execute(
      "INSERT INTO links (url, label, icon, category, sort_order) VALUES ($1, $2, $3, $4, $5)",
      [url, label, icon, category, sort_order]
    );
    const raw = await db.select<unknown>("SELECT * FROM links ORDER BY id DESC LIMIT 1");
    const rows = normalizeSelectResult<Link>(raw);
    const row = rows[0];
    if (row && typeof row === "object") return row as Link;
    return { id: 0, url, label, icon, category, sort_order, created_at: new Date().toISOString() };
  } catch (err) {
    setDbFailed();
    throw err;
  }
}

export async function updateLink(
  id: number,
  updates: { url?: string; label?: string; icon?: string | null; category?: string; sort_order?: number }
): Promise<void> {
  const db = await getDbWithRetry();
  if (!db) throw new Error(dbUnavailableMessage());
  try {
    if (updates.url != null) await db.execute("UPDATE links SET url = $1 WHERE id = $2", [updates.url, id]);
    if (updates.label != null) await db.execute("UPDATE links SET label = $1 WHERE id = $2", [updates.label, id]);
    if (updates.icon != null) await db.execute("UPDATE links SET icon = $1 WHERE id = $2", [updates.icon, id]);
    if (updates.category != null) await db.execute("UPDATE links SET category = $1 WHERE id = $2", [updates.category, id]);
    if (updates.sort_order != null) await db.execute("UPDATE links SET sort_order = $1 WHERE id = $2", [updates.sort_order, id]);
  } catch (err) {
    setDbFailed();
    throw err;
  }
}

export async function deleteLink(id: number): Promise<void> {
  const db = await getDbWithRetry();
  if (!db) throw new Error(dbUnavailableMessage());
  try {
    await db.execute("DELETE FROM links WHERE id = $1", [id]);
  } catch (err) {
    setDbFailed();
    throw err;
  }
}

export async function reorderLinks(orderedIds: number[]): Promise<void> {
  const db = await getDbWithRetry();
  if (!db) throw new Error(dbUnavailableMessage());
  try {
    for (let i = 0; i < orderedIds.length; i++) {
      await db.execute("UPDATE links SET sort_order = $1 WHERE id = $2", [i, orderedIds[i]]);
    }
  } catch (err) {
    setDbFailed();
    throw err;
  }
}
