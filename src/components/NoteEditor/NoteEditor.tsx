import { useEffect, useRef, useState, useCallback } from "react";
import { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { markdown } from "@codemirror/lang-markdown";
import ReactMarkdown from "react-markdown";
import { StorageService } from "../../services/storage";
import { Eye, EyeOff } from "lucide-react";
import styles from "./NoteEditor.module.css";

const AUTOSAVE_MS = 600;

interface NoteEditorProps {
  path: string;
  notesRoot: string | null;
}

export function NoteEditor({ path, notesRoot }: NoteEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const [content, setContent] = useState<string>("");
  const [showPreview, setShowPreview] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const saveContent = useCallback(
    async (text: string) => {
      setSaving(true);
      setError(null);
      try {
        await StorageService.writeNote(path, text, notesRoot);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to save");
      } finally {
        setSaving(false);
      }
    },
    [path, notesRoot]
  );

  const scheduleSave = useCallback(
    (text: string) => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = setTimeout(() => {
        saveTimeoutRef.current = null;
        saveContent(text);
      }, AUTOSAVE_MS);
    },
    [saveContent]
  );

  useEffect(() => {
    let cancelled = false;
    const mount = async () => {
      setLoading(true);
      setError(null);
      try {
        const initial = await StorageService.readNote(path, notesRoot);
        if (cancelled) return;
        setContent(initial);

        const updateListener = EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            const text = update.state.doc.toString();
            setContent(text);
            scheduleSave(text);
          }
        });

        const state = EditorState.create({
          doc: initial,
          extensions: [markdown(), updateListener],
        });

        if (cancelled || !editorRef.current) return;
        const view = new EditorView({
          state,
          parent: editorRef.current,
        });
        if (cancelled) {
          view.destroy();
          return;
        }
        viewRef.current = view;
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load note");
        if (!cancelled) setContent("");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    mount();
    return () => {
      cancelled = true;
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
        saveTimeoutRef.current = null;
      }
      viewRef.current?.destroy();
      viewRef.current = null;
    };
  }, [path, notesRoot, scheduleSave]);

  if (error && !loading && !content) {
    return (
      <div className={styles.wrapper}>
        <p className={styles.error}>{error}</p>
      </div>
    );
  }

  return (
    <div className={styles.wrapper}>
      {loading && (
        <div className={styles.loadingOverlay} aria-busy>
          Loading…
        </div>
      )}
      <div className={styles.toolbar}>
        {error && <span className={styles.errorInline}>{error}</span>}
        <button
          type="button"
          className={styles.toolbarBtn}
          onClick={() => setShowPreview((p) => !p)}
          title={showPreview ? "Hide preview" : "Show preview"}
        >
          {showPreview ? <EyeOff size={16} /> : <Eye size={16} />}
          <span>{showPreview ? "Hide preview" : "Preview"}</span>
        </button>
        {saving && <span className={styles.saving}>Saving…</span>}
      </div>
      <div className={styles.split}>
        <div className={styles.editorPane}>
          <div ref={editorRef} className={styles.editor} />
        </div>
        {showPreview && (
          <div className={styles.previewPane}>
            <div className={styles.preview}>
              <ReactMarkdown>{content}</ReactMarkdown>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
