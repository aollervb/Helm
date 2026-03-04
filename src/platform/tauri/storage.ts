import { invoke } from "@tauri-apps/api/core";
import {
  readTextFile,
  writeTextFile,
  readDir,
  mkdir,
  exists,
  remove,
  rename,
  BaseDirectory,
} from "@tauri-apps/plugin-fs";
import type { StorageDirEntry } from "../../services/storage.types";

const NOTES_SUBDIR = "Helm";

function notesPath(relativePath: string): string {
  const trimmed = relativePath.replace(/^\/+/, "").replace(/\/+$/, "");
  return trimmed ? `${NOTES_SUBDIR}/${trimmed}` : NOTES_SUBDIR;
}

export async function readNote(
  relativePath: string,
  customBasePath?: string | null
): Promise<string> {
  if (customBasePath) {
    return invoke<string>("read_notes_file", {
      base: customBasePath,
      path: relativePath,
    });
  }
  const path = notesPath(relativePath);
  return readTextFile(path, { baseDir: BaseDirectory.Document });
}

export async function writeNote(
  relativePath: string,
  content: string,
  customBasePath?: string | null
): Promise<void> {
  if (customBasePath) {
    return invoke("write_notes_file", {
      base: customBasePath,
      path: relativePath,
      content,
    });
  }
  const path = notesPath(relativePath);
  const dirPath = path.split("/").slice(0, -1).join("/");
  if (dirPath && dirPath !== NOTES_SUBDIR) {
    const pathExists = await exists(dirPath, { baseDir: BaseDirectory.Document });
    if (!pathExists) {
      await mkdir(dirPath, { baseDir: BaseDirectory.Document, recursive: true });
    }
  }
  await writeTextFile(path, content, {
    baseDir: BaseDirectory.Document,
    create: true,
  });
}

export async function listDir(
  relativePath: string,
  customBasePath?: string | null
): Promise<StorageDirEntry[]> {
  if (customBasePath) {
    const raw = await invoke<{ name: string; is_directory: boolean; is_file: boolean }[]>(
      "list_notes_dir",
      { base: customBasePath, path: relativePath }
    );
    return raw.map((e) => ({
      name: e.name,
      isDirectory: e.is_directory,
      isFile: e.is_file,
    }));
  }
  const path = notesPath(relativePath);
  const pathExists = await exists(path, { baseDir: BaseDirectory.Document });
  if (!pathExists) {
    if (relativePath === "") {
      await mkdir(NOTES_SUBDIR, { baseDir: BaseDirectory.Document, recursive: true });
    }
    return [];
  }
  const entries = await readDir(path, { baseDir: BaseDirectory.Document });
  return entries.map((e) => ({
    name: e.name,
    isDirectory: e.isDirectory,
    isFile: e.isFile,
  }));
}

export async function noteExists(
  relativePath: string,
  customBasePath?: string | null
): Promise<boolean> {
  if (customBasePath) {
    const entries = await listDir(
      relativePath.replace(/\/[^/]+$/, ""),
      customBasePath
    );
    const name = relativePath.split("/").pop() ?? "";
    return entries.some((e) => e.name === name && e.isFile);
  }
  const path = notesPath(relativePath);
  return exists(path, { baseDir: BaseDirectory.Document });
}

export async function createFolder(
  relativePath: string,
  customBasePath?: string | null
): Promise<void> {
  const trimmed = relativePath.replace(/^\/+/, "").replace(/\/+$/, "");
  if (!trimmed) return;
  if (customBasePath) {
    return invoke("create_notes_dir", { base: customBasePath, path: trimmed });
  }
  const path = notesPath(trimmed);
  await mkdir(path, { baseDir: BaseDirectory.Document, recursive: true });
}

export async function moveEntry(
  fromPath: string,
  toPath: string,
  customBasePath?: string | null
): Promise<void> {
  const from = fromPath.replace(/^\/+/, "").replace(/\/+$/, "");
  const to = toPath.replace(/^\/+/, "").replace(/\/+$/, "");
  if (customBasePath) {
    return invoke("move_notes_entry", { base: customBasePath, from_path: from, to_path: to });
  }
  const fromFull = notesPath(from);
  const toFull = notesPath(to);
  await rename(fromFull, toFull, {
    oldPathBaseDir: BaseDirectory.Document,
    newPathBaseDir: BaseDirectory.Document,
  });
}

export async function deleteEntry(
  relativePath: string,
  customBasePath?: string | null
): Promise<void> {
  const trimmed = relativePath.replace(/^\/+/, "").replace(/\/+$/, "");
  if (!trimmed) return;
  if (customBasePath) {
    return invoke("remove_notes_entry", { base: customBasePath, path: trimmed });
  }
  const path = notesPath(trimmed);
  await remove(path, { baseDir: BaseDirectory.Document, recursive: true });
}
