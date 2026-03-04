import { isTauri } from "../../platform/detection";
import { useUIStore } from "../../store/ui";
import { useNotesStore } from "../../store/notes";
import { NoteEditor } from "../NoteEditor/NoteEditor";
import { NotesFileExplorer } from "../NotesFileExplorer/NotesFileExplorer";
import type { Tab } from "../TabBar/TabBar";
import styles from "./Panel.module.css";

const NOTE_TAB_PREFIX = "note:";

export function NotesPanel() {
  const tabs = useUIStore((s) => s.tabs);
  const activeTabId = useUIStore((s) => s.activeTabId);
  const setActivePanel = useUIStore((s) => s.setActivePanel);
  const openTab = useUIStore((s) => s.openTab);
  const notesRoot = useNotesStore((s) => s.notesRoot);
  const refreshTrigger = useNotesStore((s) => s.refreshTrigger);
  const incrementRefreshTrigger = useNotesStore((s) => s.incrementRefreshTrigger);

  const activeTab = activeTabId ? tabs.find((t) => t.id === activeTabId) : null;
  const notePath =
    activeTab && activeTab.id.startsWith(NOTE_TAB_PREFIX)
      ? activeTab.id.slice(NOTE_TAB_PREFIX.length)
      : null;

  const handleOpenNote = (path: string, label: string) => {
    setActivePanel("notes");
    const tab: Tab = {
      id: `${NOTE_TAB_PREFIX}${path}`,
      panelId: "notes",
      label,
      dotColor: "var(--color-accent)",
    };
    openTab(tab);
  };

  return (
    <div className={`${styles.panel} ${styles.panelNotesSplit}`}>
      <aside className={styles.notesExplorer}>
        {isTauri() ? (
          <NotesFileExplorer
            notesRoot={notesRoot}
            refreshTrigger={refreshTrigger}
            onOpenNote={handleOpenNote}
            onRefresh={incrementRefreshTrigger}
          />
        ) : (
          <p className={styles.placeholder}>File explorer requires the desktop app.</p>
        )}
      </aside>
      <main className={styles.notesDetail}>
        {notePath ? (
          <NoteEditor path={notePath} notesRoot={notesRoot} />
        ) : (
          <p className={styles.placeholder}>Select a note from the list or create one from the explorer.</p>
        )}
      </main>
    </div>
  );
}
