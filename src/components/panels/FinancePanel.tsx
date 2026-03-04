import styles from "./Panel.module.css";

export function FinancePanel() {
  return (
    <div className={styles.panel}>
      <h2 className={styles.title}>Finance</h2>
      <p className={styles.placeholder}>
        Net worth, cashflow, budgets, and savings goals. Phase 2.
      </p>
    </div>
  );
}
