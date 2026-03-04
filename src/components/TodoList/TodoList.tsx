import { useState } from "react";
import { Check, Trash2, Plus, Tag } from "lucide-react";
import { useTodosStore } from "../../store/todos";
import { parseTags } from "../../services/todos";
import styles from "./TodoList.module.css";

export function TodoList() {
  const { items, tagFilter, loadedOnce, add, setCompleted, remove, updateTags, setTagFilter } = useTodosStore();
  const [newTitle, setNewTitle] = useState("");
  const [editingTags, setEditingTags] = useState<number | null>(null);
  const [tagInput, setTagInput] = useState("");
  const [error, setError] = useState<string | null>(null);

  const allTags = Array.from(
    new Set(items.flatMap((t) => parseTags(t.tags)))
  ).sort();
  const filtered = tagFilter
    ? items.filter((t) => parseTags(t.tags).includes(tagFilter))
    : items;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title) return;
    setError(null);
    try {
      await add(title);
      setNewTitle("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add todo");
    }
  };

  const handleAddTag = (todoId: number, tag: string) => {
    const t = items.find((x) => x.id === todoId);
    if (!t) return;
    const tags = parseTags(t.tags);
    if (tags.includes(tag)) return;
    updateTags(todoId, [...tags, tag]);
    setTagInput("");
    setEditingTags(null);
  };

  return (
    <div className={styles.wrapper}>
      {error && <p className={styles.error}>{error}</p>}
      {!loadedOnce && (
        <p className={styles.placeholder} aria-busy="true">
          Loading todos…
        </p>
      )}
      <form className={styles.addForm} onSubmit={handleAdd}>
        <input
          type="text"
          className={styles.input}
          placeholder="Add a todo…"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          aria-label="New todo"
        />
        <button type="submit" className={styles.addBtn} aria-label="Add todo">
          <Plus size={18} />
        </button>
      </form>

      {allTags.length > 0 && (
        <div className={styles.tagFilters}>
          <button
            type="button"
            className={!tagFilter ? styles.tagActive : styles.tagBtn}
            onClick={() => setTagFilter(null)}
          >
            All
          </button>
          {allTags.map((tag) => (
            <button
              key={tag}
              type="button"
              className={tagFilter === tag ? styles.tagActive : styles.tagBtn}
              onClick={() => setTagFilter(tag)}
            >
              {tag}
            </button>
          ))}
        </div>
      )}

      <ul className={styles.list}>
        {filtered.map((todo) => (
          <li
            key={todo.id}
            className={`${styles.item} ${todo.completed ? styles.completed : ""}`}
          >
            <button
              type="button"
              className={styles.check}
              onClick={() => setCompleted(todo.id, !todo.completed)}
              aria-label={todo.completed ? "Mark incomplete" : "Mark complete"}
            >
              {todo.completed ? <Check size={16} /> : null}
            </button>
            <span className={styles.title}>{todo.title}</span>
            <div className={styles.tags}>
              {parseTags(todo.tags).map((tag) => (
                <span
                  key={tag}
                  className={styles.tag}
                  onClick={() => setTagFilter(tag)}
                  role="button"
                  tabIndex={0}
                >
                  {tag}
                </span>
              ))}
              {editingTags === todo.id ? (
                <input
                  type="text"
                  className={styles.tagInput}
                  placeholder="Tag…"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      const tag = tagInput.trim();
                      if (tag) handleAddTag(todo.id, tag);
                    }
                    if (e.key === "Escape") setEditingTags(null);
                  }}
                  onBlur={() => {
                    if (tagInput.trim()) handleAddTag(todo.id, tagInput.trim());
                    setEditingTags(null);
                  }}
                  autoFocus
                />
              ) : (
                <button
                  type="button"
                  className={styles.tagAdd}
                  onClick={() => setEditingTags(todo.id)}
                  aria-label="Add tag"
                >
                  <Tag size={12} /> +
                </button>
              )}
            </div>
            <button
              type="button"
              className={styles.delete}
              onClick={() => remove(todo.id)}
              aria-label="Delete"
            >
              <Trash2 size={14} />
            </button>
          </li>
        ))}
      </ul>
      {loadedOnce && filtered.length === 0 && (
        <p className={styles.empty}>
          {tagFilter ? `No todos with tag "${tagFilter}".` : "No todos yet. Add one above."}
        </p>
      )}
    </div>
  );
}
