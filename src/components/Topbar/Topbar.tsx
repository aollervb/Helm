import styles from "./Topbar.module.css";

export function Topbar() {
  const today = new Date().toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

  return (
    <header className={styles.topbar}>
      <span className={styles.wordmark}>Helm</span>
      <div className={styles.search}>
        <input
          type="search"
          placeholder="Search…"
          className={styles.searchInput}
          aria-label="Global search"
        />
      </div>
      <span className={styles.date}>{today}</span>
      <div className={styles.avatar} aria-hidden />
    </header>
  );
}
