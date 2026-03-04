import styles from "./Panel.module.css";

export function CalendarPanel() {
  return (
    <div className={styles.panel}>
      <h2 className={styles.title}>Calendar</h2>
      <p className={styles.placeholder}>
        Month / week / day view with manual events. Phase 2.
      </p>
    </div>
  );
}
