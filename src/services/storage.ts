/**
 * Platform-agnostic storage service for notes (.md files).
 * Components call this; the implementation is Tauri or browser depending on the environment.
 * When notesRoot is set (from directory picker), use it; otherwise use default (Documents/Helm).
 */
import { isTauri } from "../platform/detection";
import * as tauriStorage from "../platform/tauri/storage";
import * as browserStorage from "../platform/browser/storage";
import type { StorageDirEntry } from "./storage.types";

const impl = isTauri() ? tauriStorage : browserStorage;

export const StorageService = {
  /**
   * Read a note as UTF-8 text. Path is relative to the notes root (e.g. "Work/project.md").
   * notesRoot: optional custom folder path from directory picker; null = default Documents/Helm.
   */
  readNote: (path: string, notesRoot?: string | null): Promise<string> =>
    impl.readNote(path, notesRoot),

  /**
   * Write a note. Creates parent directories if needed.
   */
  writeNote: (path: string, content: string, notesRoot?: string | null): Promise<void> =>
    impl.writeNote(path, content, notesRoot),

  /**
   * List entries in a notes directory. Use "" for the root notes folder.
   */
  listDir: (path: string, notesRoot?: string | null): Promise<StorageDirEntry[]> =>
    impl.listDir(path, notesRoot),

  /**
   * Check if a note (file) exists at the given relative path.
   */
  noteExists: (path: string, notesRoot?: string | null): Promise<boolean> =>
    impl.noteExists(path, notesRoot),

  /**
   * Create a folder at the given relative path (e.g. "Work" or "Work/Projects").
   */
  createFolder: (relativePath: string, notesRoot?: string | null): Promise<void> =>
    impl.createFolder(relativePath, notesRoot),

  /**
   * Move a file or folder from one relative path to another (e.g. "a.md" → "Folder/a.md").
   */
  moveEntry: (fromPath: string, toPath: string, notesRoot?: string | null): Promise<void> =>
    impl.moveEntry(fromPath, toPath, notesRoot),

  /**
   * Delete a file or folder at the given relative path.
   */
  deleteEntry: (relativePath: string, notesRoot?: string | null): Promise<void> =>
    impl.deleteEntry(relativePath, notesRoot),
};
