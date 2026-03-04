import styles from "./Panel.module.css";

export function NewsPanel() {
  return (
    <div className={styles.panel}>
      <h2 className={styles.title}>News</h2>
      <p className={styles.placeholder}>
        RSS feeds and read-later. Phase 2.
      </p>
    </div>
  );
}
