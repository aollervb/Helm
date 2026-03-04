import { useEffect, useState } from "react";
import { LayoutDashboard, FileText, Wallet, Calendar, Rss, ListTodo, Settings, FolderOpen } from "lucide-react";
import { FileTree } from "../FileTree/FileTree";
import { useNotesStore } from "../../store/notes";
import { useNotesWatcher } from "../../hooks/useNotesWatcher";
import { getStorageBackend } from "../../services/database";
import { isTauri } from "../../platform/detection";
import { useTodosStore } from "../../store/todos";
import { useLinksStore } from "../../store/links";
import styles from "./Sidebar.module.css";

export type PanelId = "overview" | "notes" | "finance" | "calendar" | "news" | "todos";

const NAV_ITEMS: { id: PanelId; label: string; icon: React.ComponentType<{ size?: number; className?: string }> }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "notes", label: "Notes", icon: FileText },
  { id: "finance", label: "Finance", icon: Wallet },
  { id: "calendar", label: "Calendar", icon: Calendar },
  { id: "news", label: "News", icon: Rss },
  { id: "todos", label: "Todos", icon: ListTodo },
];

interface SidebarProps {
  activePanel: PanelId;
  onPanelChange: (panel: PanelId) => void;
}

export function Sidebar({ activePanel, onPanelChange }: SidebarProps) {
  const notesRoot = useNotesStore((s) => s.notesRoot);
  const defaultPath = useNotesStore((s) => s.defaultPath);
  const refreshTrigger = useNotesStore((s) => s.refreshTrigger);
  const pickAndSetNotesRoot = useNotesStore((s) => s.pickAndSetNotesRoot);
  const refreshDefaultPath = useNotesStore((s) => s.refreshDefaultPath);

  useNotesWatcher();

  useEffect(() => {
    refreshDefaultPath();
  }, [refreshDefaultPath]);

  const displayPath = notesRoot ?? defaultPath;
  const pathLabel = displayPath
    ? displayPath.replace(/^\/Users\/[^/]+/, "~")
    : "Choose folder…";

  const [storageBackend, setStorageBackend] = useState<"sqlite" | "unavailable" | null>(null);
  useEffect(() => {
    getStorageBackend().then(setStorageBackend);
  }, []);

  const todosLastSource = useTodosStore((s) => s.lastListSource);
  const todosLastCount = useTodosStore((s) => s.lastListCount);
  const linksLastSource = useLinksStore((s) => s.lastListSource);
  const linksLastCount = useLinksStore((s) => s.lastListCount);

  return (
    <aside className={styles.sidebar}>
      <nav className={styles.nav}>
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            className={activePanel === id ? styles.navItemActive : styles.navItem}
            onClick={() => onPanelChange(id)}
          >
            <Icon size={18} className={styles.navIcon} />
            <span>{label}</span>
          </button>
        ))}
      </nav>
      <div className={styles.fileTree}>
        <div className={styles.notesFolderHeader}>
          <span className={styles.notesFolderLabel} title={displayPath || undefined}>
            <FolderOpen size={12} />
            {pathLabel}
          </span>
          <button
            type="button"
            className={styles.changeFolderBtn}
            onClick={pickAndSetNotesRoot}
            title="Choose notes folder"
          >
            Change
          </button>
        </div>
        <FileTree notesRoot={notesRoot} refreshTrigger={refreshTrigger} />
      </div>
      <div className={styles.footer}>
        <div className={styles.debugLine} title="Debug: where data came from on last load">
          <span>{isTauri() ? "Tauri" : "Browser"}</span>
          <span> · </span>
          {storageBackend && <span>{storageBackend === "sqlite" ? "SQLite" : "—"}</span>}
          {todosLastSource != null && (
            <>
              <span> · </span>
              <span>Todos: {todosLastSource} {todosLastCount}</span>
            </>
          )}
          {linksLastSource != null && (
            <>
              <span> · </span>
              <span>Links: {linksLastSource} {linksLastCount}</span>
            </>
          )}
        </div>
        {storageBackend && (
          <span
            className={styles.storageBadge}
            title={storageBackend === "sqlite" ? "Todos & links saved to SQLite (helm.db)" : "Desktop app required for todos & links"}
          >
            {storageBackend === "sqlite" ? "SQLite" : "—"}
          </span>
        )}
        <button type="button" className={styles.navItem}>
          <Settings size={18} className={styles.navIcon} />
          <span>Settings</span>
        </button>
      </div>
    </aside>
  );
}
