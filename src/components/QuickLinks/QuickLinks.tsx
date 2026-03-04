import { useEffect, useState } from "react";
import { ExternalLink, Plus, Pencil, Trash2, Link as LinkIcon } from "lucide-react";
import { useLinksStore } from "../../store/links";
import { ShellService } from "../../services/shell";
import styles from "./QuickLinks.module.css";

export function QuickLinks() {
  const { items, load, add, update, remove } = useLinksStore();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [url, setUrl] = useState("");
  const [label, setLabel] = useState("");
  const [category, setCategory] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    load();
  }, [load]);

  const byCategory = items.reduce<Record<string, typeof items>>((acc, link) => {
    const c = link.category || "General";
    if (!acc[c]) acc[c] = [];
    acc[c].push(link);
    return acc;
  }, {});
  const categories = Object.keys(byCategory).sort();

  const resetForm = () => {
    setUrl("");
    setLabel("");
    setCategory("");
    setShowForm(false);
    setEditingId(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    let u = url.trim();
    if (u && !/^https?:\/\//i.test(u)) u = `https://${u}`;
    const l = label.trim() || u;
    if (!u) return;
    setError(null);
    try {
      if (editingId != null) {
        await update(editingId, { url: u, label: l, category: category.trim() });
      } else {
        await add(u, l, { category: category.trim() });
      }
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save link");
    }
  };

  const startEdit = (link: { id: number; url: string; label: string; category: string }) => {
    setEditingId(link.id);
    setUrl(link.url);
    setLabel(link.label);
    setCategory(link.category || "");
    setShowForm(true);
  };

  return (
    <div className={styles.wrapper}>
      <div className={styles.header}>
        <h3 className={styles.title}>Quick Links</h3>
        {!showForm ? (
          <button
            type="button"
            className={styles.addBtn}
            onClick={() => setShowForm(true)}
            aria-label="Add link"
          >
            <Plus size={16} /> Add
          </button>
        ) : null}
      </div>

      {error && <p className={styles.error}>{error}</p>}
      {showForm && (
        <form className={styles.form} onSubmit={handleSubmit}>
          <input
            type="text"
            className={styles.input}
            placeholder="URL (e.g. https://example.com)"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            required
          />
          <input
            type="text"
            className={styles.input}
            placeholder="Label"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
          />
          <input
            type="text"
            className={styles.input}
            placeholder="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          />
          <div className={styles.formActions}>
            <button type="submit" className={styles.saveBtn}>
              {editingId != null ? "Update" : "Add"}
            </button>
            <button type="button" className={styles.cancelBtn} onClick={resetForm}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className={styles.grid}>
        {categories.map((cat) => (
          <div key={cat} className={styles.category}>
            <span className={styles.categoryLabel}>{cat}</span>
            <div className={styles.links}>
              {byCategory[cat].map((link) => (
                <div key={link.id} className={styles.card}>
                  <a
                    href={link.url}
                    className={styles.cardLink}
                    onClick={(e) => {
                      e.preventDefault();
                      ShellService.openUrl(link.url);
                    }}
                    rel="noopener noreferrer"
                  >
                    <span className={styles.cardIcon}>
                      {link.icon ? (
                        <span className={styles.cardIconText}>{link.icon}</span>
                      ) : (
                        <LinkIcon size={18} />
                      )}
                    </span>
                    <span className={styles.cardLabel}>{link.label}</span>
                    <ExternalLink size={12} className={styles.cardExternal} />
                  </a>
                  <div className={styles.cardActions}>
                    <button
                      type="button"
                      className={styles.iconBtn}
                      onClick={() => startEdit(link)}
                      aria-label="Edit"
                    >
                      <Pencil size={12} />
                    </button>
                    <button
                      type="button"
                      className={styles.iconBtn}
                      onClick={() => remove(link.id)}
                      aria-label="Delete"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      {items.length === 0 && !showForm && (
        <p className={styles.empty}>No links yet. Click Add to create one.</p>
      )}
    </div>
  );
}
