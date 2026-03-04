import { useEffect, useRef } from "react";
import { TodoList } from "../TodoList/TodoList";
import { useTodosStore } from "../../store/todos";
import { isTauri } from "../../platform/detection";
import styles from "./Panel.module.css";

const RETRY_DELAYS_MS = [400, 900, 2000];

export function TodosPanel() {
  const load = useTodosStore((s) => s.load);
  const items = useTodosStore((s) => s.items);
  const loadedOnce = useTodosStore((s) => s.loadedOnce);
  const retriesScheduled = useRef(false);

  useEffect(() => {
    console.debug("Helm: TodosPanel opened, loading todos");
    load();
  }, [load]);

  useEffect(() => {
    if (!loadedOnce || items.length > 0 || !isTauri() || retriesScheduled.current) return;
    retriesScheduled.current = true;
    const timeouts: ReturnType<typeof setTimeout>[] = [];
    RETRY_DELAYS_MS.forEach((delay) => {
      timeouts.push(
        setTimeout(() => {
          console.debug("Helm: TodosPanel retry load", { delay });
          load();
        }, delay)
      );
    });
    return () => timeouts.forEach((t) => clearTimeout(t));
  }, [loadedOnce, items.length, load]);

  return (
    <div className={styles.panel}>
      <h2 className={styles.title}>Todos</h2>
      <TodoList />
    </div>
  );
}
