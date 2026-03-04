import { getDbWithRetry, getLastLoadError, setDbFailed } from "./database";
import { isTauri } from "../platform/detection";

export interface Todo {
  id: number;
  title: string;
  completed: number;
  tags: string;
  due_date: string | null;
  project: string | null;
  created_at: string;
}

function parseTags(tags: string): string[] {
  try {
    const a = JSON.parse(tags);
    return Array.isArray(a) ? a : [];
  } catch {
    return [];
  }
}

function tagsJson(arr: string[]): string {
  return JSON.stringify(arr);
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

export type ListTodosSource = "sqlite" | "error";

export interface ListTodosResult {
  items: Todo[];
  source: ListTodosSource;
}

function dbUnavailableMessage(): string {
  if (!isTauri()) return "Todos require the desktop app (SQLite).";
  const err = getLastLoadError();
  return err
    ? `Database isn't available: ${err}`
    : "Database isn't available. Try again or restart the app.";
}

export async function listTodos(): Promise<ListTodosResult> {
  try {
    const db = await getDbWithRetry();
    if (!db) {
      console.info("Helm: listTodos() — no DB (browser or failed), returning empty");
      return { items: [], source: "error" };
    }
    const raw = await db.select<unknown>("SELECT * FROM todos ORDER BY completed ASC, created_at DESC");
    const rows = normalizeSelectResult<Todo>(raw);
    console.info("Helm: listTodos() from SQLite", { count: rows.length });
    return { items: rows, source: "sqlite" };
  } catch (err) {
    console.warn("Helm: listTodos() failed", err);
    setDbFailed();
    return { items: [], source: "error" };
  }
}

export async function addTodo(
  title: string,
  options?: { tags?: string[]; due_date?: string | null; project?: string | null }
): Promise<Todo> {
  const tags = options?.tags ?? [];
  const due_date = options?.due_date ?? null;
  const project = options?.project ?? null;

  const db = await getDbWithRetry();
  if (!db) throw new Error(dbUnavailableMessage());

  try {
    await db.execute(
      "INSERT INTO todos (title, completed, tags, due_date, project) VALUES ($1, 0, $2, $3, $4)",
      [title, tagsJson(tags), due_date, project]
    );
    const raw = await db.select<unknown>("SELECT * FROM todos ORDER BY id DESC LIMIT 1");
    const rows = normalizeSelectResult<Todo>(raw);
    const row = rows[0];
    if (row && typeof row === "object") return row as Todo;
    return { id: 0, title, completed: 0, tags: tagsJson(tags), due_date, project, created_at: new Date().toISOString() };
  } catch (err) {
    setDbFailed();
    throw err;
  }
}

export async function setTodoCompleted(id: number, completed: boolean): Promise<void> {
  const db = await getDbWithRetry();
  if (!db) throw new Error(dbUnavailableMessage());
  try {
    await db.execute("UPDATE todos SET completed = $1 WHERE id = $2", [completed ? 1 : 0, id]);
  } catch (err) {
    setDbFailed();
    throw err;
  }
}

export async function deleteTodo(id: number): Promise<void> {
  const db = await getDbWithRetry();
  if (!db) throw new Error(dbUnavailableMessage());
  try {
    await db.execute("DELETE FROM todos WHERE id = $1", [id]);
  } catch (err) {
    setDbFailed();
    throw err;
  }
}

export async function updateTodoTags(id: number, tags: string[]): Promise<void> {
  const db = await getDbWithRetry();
  if (!db) throw new Error(dbUnavailableMessage());
  try {
    await db.execute("UPDATE todos SET tags = $1 WHERE id = $2", [tagsJson(tags), id]);
  } catch (err) {
    setDbFailed();
    throw err;
  }
}

export { parseTags };
