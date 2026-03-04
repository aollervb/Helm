import { useState } from "react";
import { Plus } from "lucide-react";
import { isTauri } from "../../platform/detection";
import { useUIStore } from "../../store/ui";
import { useNotesStore } from "../../store/notes";
import { StorageService } from "../../services/storage";
import { NoteEditor } from "../NoteEditor/NoteEditor";
import type { Tab } from "../TabBar/TabBar";
import styles from "./Panel.module.css";

const NOTE_TAB_PREFIX = "note:";

export function NotesPanel() {
  const tabs = useUIStore((s) => s.tabs);
  const activeTabId = useUIStore((s) => s.activeTabId);
  const setActivePanel = useUIStore((s) => s.setActivePanel);
  const openTab = useUIStore((s) => s.openTab);
  const notesRoot = useNotesStore((s) => s.notesRoot);
  const incrementRefreshTrigger = useNotesStore((s) => s.incrementRefreshTrigger);

  const [createError, setCreateError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const activeTab = activeTabId ? tabs.find((t) => t.id === activeTabId) : null;
  const notePath =
    activeTab && activeTab.id.startsWith(NOTE_TAB_PREFIX)
      ? activeTab.id.slice(NOTE_TAB_PREFIX.length)
      : null;

  const handleNewNote = async () => {
    if (!isTauri()) {
      setCreateError("Notes require the desktop app. Run: npm run tauri dev");
      return;
    }
    setCreateError(null);
    setCreating(true);
    try {
      let path = "New note.md";
      let i = 1;
      while (await StorageService.noteExists(path, notesRoot)) {
        path = `New note ${++i}.md`;
      }
      await StorageService.writeNote(path, "", notesRoot);
      incrementRefreshTrigger();
      setActivePanel("notes");
      const tab: Tab = {
        id: `${NOTE_TAB_PREFIX}${path}`,
        panelId: "notes",
        label: path.split("/").pop() ?? path,
        dotColor: "var(--color-accent)",
      };
      openTab(tab);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : "Failed to create note");
    } finally {
      setCreating(false);
    }
  };

  if (notePath) {
    return (
      <div className={`${styles.panel} ${styles.panelEditor}`}>
        <NoteEditor path={notePath} notesRoot={notesRoot} />
      </div>
    );
  }

  return (
    <div className={styles.panel}>
      <h2 className={styles.title}>Notes</h2>
      {createError && <p className={styles.error}>{createError}</p>}
      <p className={styles.placeholder}>
        Select a note from the sidebar or create a new one.
      </p>
      <button
        type="button"
        className={styles.newNoteBtn}
        onClick={handleNewNote}
        disabled={creating}
      >
        <Plus size={18} />
        {creating ? "Creating…" : "New note"}
      </button>
      {!isTauri() && (
        <p className={styles.hint}>File-based notes work in the desktop app (Tauri).</p>
      )}
    </div>
  );
}
