import { useState, useEffect, useCallback } from "react";
import { ChevronRight, ChevronDown, FileText, Folder, FolderOpen } from "lucide-react";
import { StorageService } from "../../services/storage";
import type { StorageDirEntry } from "../../services/storage.types";
import { useUIStore } from "../../store/ui";
import type { PanelId } from "../Sidebar/Sidebar";
import type { Tab } from "../TabBar/TabBar";
import styles from "./FileTree.module.css";

interface FileTreeProps {
  notesRoot: string | null;
  /** When this value changes, the tree reloads (e.g. after watcher event). */
  refreshTrigger?: number;
}

interface TreeNode {
  path: string;
  name: string;
  isDirectory: boolean;
  isFile: boolean;
  children?: TreeNode[];
  loaded: boolean;
}

function buildNode(entry: StorageDirEntry, parentPath: string): TreeNode {
  const path = parentPath ? `${parentPath}/${entry.name}` : entry.name;
  return {
    path,
    name: entry.name,
    isDirectory: entry.isDirectory,
    isFile: entry.isFile,
    loaded: false,
  };
}

export function FileTree({ notesRoot, refreshTrigger = 0 }: FileTreeProps) {
  const [tree, setTree] = useState<TreeNode[]>([]);
  const [expanded, setExpanded] = useState<Set<string>>(new Set([""]));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const openTab = useUIStore((s) => s.openTab);
  const setActivePanel = useUIStore((s) => s.setActivePanel);

  const loadDir = useCallback(
    async (relativePath: string): Promise<TreeNode[]> => {
      const entries = await StorageService.listDir(relativePath, notesRoot);
      return entries
        .filter((e) => e.isDirectory || (e.isFile && e.name.endsWith(".md")))
        .sort((a, b) => {
          if (a.isDirectory && !b.isDirectory) return -1;
          if (!a.isDirectory && b.isDirectory) return 1;
          return a.name.localeCompare(b.name);
        })
        .map((e) => buildNode(e, relativePath));
    },
    [notesRoot]
  );

  const loadRoot = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const nodes = await loadDir("");
      setTree(nodes);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load notes");
      setTree([]);
    } finally {
      setLoading(false);
    }
  }, [loadDir]);

  useEffect(() => {
    loadRoot();
  }, [loadRoot, notesRoot, refreshTrigger]);

  const toggleExpand = async (node: TreeNode) => {
    if (!node.isDirectory) return;
    const next = new Set(expanded);
    if (next.has(node.path)) {
      next.delete(node.path);
    } else {
      next.add(node.path);
    }
    setExpanded(next);
  };

  const openNote = (node: TreeNode) => {
    if (!node.isFile) return;
    const tab: Tab = {
      id: `note:${node.path}`,
      panelId: "notes" as PanelId,
      label: node.name,
      dotColor: "var(--color-accent)",
    };
    setActivePanel("notes");
    openTab(tab);
  };

  if (error) {
    return (
      <div className={styles.wrapper}>
        <p className={styles.error}>{error}</p>
      </div>
    );
  }

  if (loading && tree.length === 0) {
    return (
      <div className={styles.wrapper}>
        <p className={styles.placeholder}>Loading…</p>
      </div>
    );
  }

  const renderNode = (node: TreeNode, depth: number) => {
    if (node.isFile) {
      return (
        <button
          key={node.path}
          type="button"
          className={styles.fileItem}
          style={{ paddingLeft: 12 + depth * 16 }}
          onClick={() => openNote(node)}
        >
          <FileText size={14} className={styles.fileIcon} />
          <span>{node.name}</span>
        </button>
      );
    }
    return (
      <div key={node.path}>
        <button
          type="button"
          className={styles.dirItem}
          style={{ paddingLeft: 8 + depth * 16 }}
          onClick={() => toggleExpand(node)}
        >
          {expanded.has(node.path) ? (
            <ChevronDown size={14} className={styles.chevron} />
          ) : (
            <ChevronRight size={14} className={styles.chevron} />
          )}
          {expanded.has(node.path) ? (
            <FolderOpen size={14} className={styles.folderIcon} />
          ) : (
            <Folder size={14} className={styles.folderIcon} />
          )}
          <span>{node.name}</span>
        </button>
        {expanded.has(node.path) && (
          <div className={styles.children}>
            <FileTreeChildren
              path={node.path}
              depth={depth + 1}
              expanded={expanded}
              onToggle={toggleExpand}
              onOpenNote={openNote}
              notesRoot={notesRoot}
              loadDir={loadDir}
            />
          </div>
        )}
      </div>
    );
  };

  return (
    <div className={styles.wrapper}>
      {tree.map((node) => renderNode(node, 0))}
      {tree.length === 0 && !loading && (
        <p className={styles.placeholder}>No notes folder. Choose a folder above.</p>
      )}
    </div>
  );
}

interface FileTreeChildrenProps {
  path: string;
  depth: number;
  expanded: Set<string>;
  onToggle: (node: TreeNode) => void;
  onOpenNote: (node: TreeNode) => void;
  notesRoot: string | null;
  loadDir: (relativePath: string) => Promise<TreeNode[]>;
}

function FileTreeChildren({
  path,
  depth,
  expanded,
  onToggle,
  onOpenNote,
  notesRoot,
  loadDir,
}: FileTreeChildrenProps) {
  const [children, setChildren] = useState<TreeNode[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadDir(path).then((nodes) => {
      if (!cancelled) setChildren(nodes);
    });
    return () => {
      cancelled = true;
    };
  }, [path, loadDir]);

  if (children === null) return <div className={styles.loading}>…</div>;
  return (
    <>
      {children.map((node) => {
        if (node.isFile) {
          return (
            <button
              key={node.path}
              type="button"
              className={styles.fileItem}
              style={{ paddingLeft: 12 + depth * 16 }}
              onClick={() => onOpenNote(node)}
            >
              <FileText size={14} className={styles.fileIcon} />
              <span>{node.name}</span>
            </button>
          );
        }
        return (
          <div key={node.path}>
            <button
              type="button"
              className={styles.dirItem}
              style={{ paddingLeft: 8 + depth * 16 }}
              onClick={() => onToggle(node)}
            >
              {expanded.has(node.path) ? (
                <ChevronDown size={14} className={styles.chevron} />
              ) : (
                <ChevronRight size={14} className={styles.chevron} />
              )}
              {expanded.has(node.path) ? (
                <FolderOpen size={14} className={styles.folderIcon} />
              ) : (
                <Folder size={14} className={styles.folderIcon} />
              )}
              <span>{node.name}</span>
            </button>
            {expanded.has(node.path) && (
              <div className={styles.children}>
                <FileTreeChildren
                  path={node.path}
                  depth={depth + 1}
                  expanded={expanded}
                  onToggle={onToggle}
                  onOpenNote={onOpenNote}
                  notesRoot={notesRoot}
                  loadDir={loadDir}
                />
              </div>
            )}
          </div>
        );
      })}
    </>
  );
}
