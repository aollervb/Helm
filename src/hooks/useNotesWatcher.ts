import { useEffect } from "react";
import { isTauri } from "../platform/detection";
import { useNotesStore } from "../store/notes";

/**
 * When using the default notes path (Documents/Helm) in Tauri, watch for file changes
 * and trigger a refresh of the file tree so external edits (VS Code, Obsidian) are reflected.
 */
export function useNotesWatcher(): void {
  const notesRoot = useNotesStore((s) => s.notesRoot);
  const incrementRefreshTrigger = useNotesStore((s) => s.incrementRefreshTrigger);

  useEffect(() => {
    if (!isTauri() || notesRoot !== null) return;

    let unwatch: (() => void) | null = null;

    import("@tauri-apps/plugin-fs").then(({ watch, BaseDirectory }) => {
      watch(
        "Helm",
        () => {
          incrementRefreshTrigger();
        },
        {
          baseDir: BaseDirectory.Document,
          recursive: true,
          delayMs: 400,
        }
      )
        .then((fn) => {
          unwatch = fn;
        })
        .catch((err) => {
          console.warn("Helm: Notes watcher unavailable (fs.watch not allowed or failed)", err);
        });
    });

    return () => {
      unwatch?.();
    };
  }, [notesRoot, incrementRefreshTrigger]);
}
