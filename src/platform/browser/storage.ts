/**
 * Browser / non-Tauri fallback for the storage service.
 * Used when running in Vite dev server or future Capacitor web.
 * Throws for file operations; listDir returns empty so the UI can still render.
 */
import type { StorageDirEntry } from "../../services/storage.types";

function notAvailable(operation: string): never {
  throw new Error(
    `StorageService.${operation} is not available in browser. Run in Tauri (npm run tauri dev) for file access.`
  );
}

export async function readNote(
  _relativePath: string,
  _notesRoot?: string | null
): Promise<string> {
  notAvailable("readNote");
}

export async function writeNote(
  _relativePath: string,
  _content: string,
  _notesRoot?: string | null
): Promise<void> {
  notAvailable("writeNote");
}

export async function listDir(
  _relativePath: string,
  _notesRoot?: string | null
): Promise<StorageDirEntry[]> {
  return [];
}

export async function noteExists(
  _relativePath: string,
  _notesRoot?: string | null
): Promise<boolean> {
  return false;
}

export async function createFolder(
  _relativePath: string,
  _notesRoot?: string | null
): Promise<void> {
  notAvailable("createFolder");
}

export async function moveEntry(
  _fromPath: string,
  _toPath: string,
  _notesRoot?: string | null
): Promise<void> {
  notAvailable("moveEntry");
}

export async function deleteEntry(
  _relativePath: string,
  _notesRoot?: string | null
): Promise<void> {
  notAvailable("deleteEntry");
}
