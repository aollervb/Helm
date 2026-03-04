import { useEffect, useState } from "react";
import {
  Receipt,
  Plus,
  RefreshCw,
  ShoppingCart,
  Briefcase,
  Home,
  Tv,
  Car,
  UtensilsCrossed,
  Globe,
  Pencil,
  Trash2,
} from "lucide-react";
import type { Expense } from "../../services/finance.types";
import { useFinanceStore } from "../../store/finance";
import {
  AddAccountModal,
  AddTransactionModal,
  EditTransactionModal,
  AddGoalModal,
  AddBudgetModal,
  SetIncomeModal,
} from "./FinanceModals";
import styles from "./FinancePanel.module.css";
import panelStyles from "./Panel.module.css";

function formatMoney(n: number, currency: string = "USD"): string {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
}

function formatDate(s: string): string {
  const d = new Date(s);
  const today = new Date();
  if (d.toDateString() === today.toDateString()) return "Today";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  groceries: <ShoppingCart size={14} />,
  food: <UtensilsCrossed size={14} />,
  income: <Briefcase size={14} />,
  housing: <Home size={14} />,
  subscriptions: <Tv size={14} />,
  transport: <Car size={14} />,
  dining: <UtensilsCrossed size={14} />,
  default: <Receipt size={14} />,
};

function getCategoryIcon(category: string) {
  const key = category.toLowerCase().replace(/\s+/g, "");
  return CATEGORY_ICONS[key] ?? CATEGORY_ICONS.default;
}

const BUDGET_COLORS = ["#d9685a", "#5fb88a", "#6e9fcf", "#c8a96e", "#9b8bb5"];

export function FinancePanel() {
  const [transactionModalOpen, setTransactionModalOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [incomeModalOpen, setIncomeModalOpen] = useState(false);
  const [viewAllTransactionsOpen, setViewAllTransactionsOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Expense | null>(null);
  const [transactionToDelete, setTransactionToDelete] = useState<Expense | null>(null);

  const store = useFinanceStore();
  const {
    accounts,
    expenses,
    budgets,
    savingGoals,
    monthlyIncome,
    loaded,
    load,
    addAccount,
    addExpense,
    updateExpense,
    removeExpense,
    addSavingGoal,
    addBudget,
    setMonthlyIncome,
  } = store;

  useEffect(() => {
    load();
  }, [load]);

  const totalCash = accounts.reduce((s, a) => s + a.balance, 0);
  const portfolioBookValue = store.holdings.reduce((s, h) => s + h.shares * h.avg_cost, 0);
  const netWorth = totalCash + portfolioBookValue;

  const now = new Date();
  const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const lastMonth =
    now.getMonth() === 0
      ? `${now.getFullYear() - 1}-12`
      : `${now.getFullYear()}-${String(now.getMonth()).padStart(2, "0")}`;

  const expensesThisMonth = expenses.filter((e) => e.expense_date.startsWith(thisMonth));
  const expensesLastMonth = expenses.filter((e) => e.expense_date.startsWith(lastMonth));
  const monthlySpend = expensesThisMonth.reduce((s, e) => s + e.amount, 0);
  const lastMonthSpend = expensesLastMonth.reduce((s, e) => s + e.amount, 0);
  const spendDiff = monthlySpend - lastMonthSpend;

  const savingsRate =
    monthlyIncome > 0 ? ((monthlyIncome - monthlySpend) / monthlyIncome) * 100 : 0;
  const netWorthChange = 0; // placeholder; could track previous month net worth

  const spentByCategory = new Map<string, number>();
  for (const e of expensesThisMonth) {
    const cat = e.category || "Other";
    spentByCategory.set(cat, (spentByCategory.get(cat) ?? 0) + e.amount);
  }

  const recentExpenses = expenses.slice(0, 5);

  const monthLabel = now.toLocaleDateString(undefined, { month: "long", year: "numeric" });

  return (
    <div className={panelStyles.panel}>
      <div className={styles.overviewHeader}>
        <div>
          <h2 className={styles.overviewTitle}>Financial Overview</h2>
          <p className={styles.overviewSubtitle}>{monthLabel} • All accounts</p>
        </div>
        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.btnConnect}
            disabled
            title="Plaid integration coming soon"
          >
            <RefreshCw size={14} />
            Connect Bank (Plaid)
          </button>
          <button
            type="button"
            className={styles.btnTransaction}
            onClick={() => setTransactionModalOpen(true)}
          >
            <Plus size={14} />
            Transaction
          </button>
        </div>
      </div>

      {!loaded && <p className={styles.placeholder}>Loading…</p>}

      {loaded && (
        <>
          {/* Key metrics */}
          <div className={styles.metricsGrid}>
            <div className={styles.metricCard}>
              <div className={styles.metricLabel}>NET WORTH</div>
              <div className={styles.metricValue}>{formatMoney(netWorth)}</div>
              {netWorthChange !== 0 && (
                <div className={netWorthChange >= 0 ? styles.metricChangePositive : styles.metricChangeNegative}>
                  {netWorthChange >= 0 ? "↑" : "↓"} {formatMoney(Math.abs(netWorthChange))} this month
                </div>
              )}
            </div>
            <div className={styles.metricCard} onClick={() => setIncomeModalOpen(true)} style={{ cursor: "pointer" }} title="Click to edit">
              <div className={styles.metricLabel}>MONTHLY INCOME</div>
              <div className={`${styles.metricValue} ${styles.positive}`}>{formatMoney(monthlyIncome)}</div>
              <div className={styles.metricDetail}>Salary + other</div>
            </div>
            <div className={styles.metricCard}>
              <div className={styles.metricLabel}>MONTHLY SPEND</div>
              <div className={`${styles.metricValue} ${styles.negative}`}>{formatMoney(monthlySpend)}</div>
              {lastMonthSpend > 0 && (
                <div className={spendDiff >= 0 ? styles.metricChangeNegative : styles.metricChangePositive}>
                  {spendDiff >= 0 ? "↑" : "↓"} {formatMoney(Math.abs(spendDiff))} vs last month
                </div>
              )}
            </div>
            <div className={styles.metricCard}>
              <div className={styles.metricLabel}>SAVINGS RATE</div>
              <div className={`${styles.metricValue} ${savingsRate >= 0 ? styles.positive : styles.negative}`}>
                {savingsRate.toFixed(1)}%
              </div>
              {monthlyIncome > 0 && savingsRate >= 40 && (
                <div className={styles.metricChangePositive}>above 40% goal</div>
              )}
            </div>
          </div>

          {/* Accounts */}
          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <h3 className={styles.sectionTitle}>Accounts</h3>
              <button type="button" className={styles.linkBtn} onClick={() => setAccountModalOpen(true)}>
                <Plus size={14} /> Add account
              </button>
            </div>
            {accounts.length === 0 ? (
              <p className={styles.placeholder}>No accounts. Add one to get started.</p>
            ) : (
              <div className={styles.accountsGrid}>
                {accounts.map((a) => (
                  <div key={a.id} className={styles.accountCard}>
                    <div className={styles.accountType}>{a.account_type.toUpperCase()}</div>
                    <div className={styles.accountName}>{a.name}</div>
                    <div className={styles.accountDetail}>{a.currency}</div>
                    <div className={`${styles.accountBalance} ${styles.positive}`}>{formatMoney(a.balance, a.currency)}</div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Recent transactions + Budget + Goals in a row */}
          <div className={styles.threeCol}>
            <section className={styles.section}>
              <div className={styles.sectionHeader}>
                <h3 className={styles.sectionTitle}>Recent transactions</h3>
                <button type="button" className={styles.linkBtn} onClick={() => setViewAllTransactionsOpen(true)}>
                  View all
                </button>
              </div>
              {recentExpenses.length === 0 ? (
                <p className={styles.placeholder}>No transactions yet.</p>
              ) : (
                <ul className={styles.transactionList}>
                  {recentExpenses.map((e) => (
                    <li key={e.id} className={styles.transactionItem}>
                      <span className={styles.txnIcon}>{getCategoryIcon(e.category)}</span>
                      <div className={styles.txnMain}>
                        <span className={styles.txnDesc}>{e.description}</span>
                        <span className={styles.txnCategory}>{e.category || "Uncategorized"}</span>
                      </div>
                      <span className={styles.txnDate}>{formatDate(e.expense_date)}</span>
                      <span className={styles.txnAmount}>−{formatMoney(e.amount)}</span>
                      <button
                        type="button"
                        className={styles.txnEditBtn}
                        onClick={() => setEditingTransaction(e)}
                        aria-label="Edit transaction"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        className={styles.txnDeleteBtn}
                        onClick={(ev) => {
                          ev.preventDefault();
                          ev.stopPropagation();
                          setTransactionToDelete(e);
                        }}
                        aria-label="Delete transaction"
                      >
                        <Trash2 size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className={styles.section}>
              <div className={styles.sectionHeader}>
                <h3 className={styles.sectionTitle}>Budget • {now.toLocaleDateString(undefined, { month: "short" })}</h3>
                <button type="button" className={styles.linkBtn} onClick={() => setBudgetModalOpen(true)}>
                  Edit
                </button>
              </div>
              {budgets.length === 0 ? (
                <p className={styles.placeholder}>No budgets. Add one to track spending.</p>
              ) : (
                <ul className={styles.budgetList}>
                  {budgets.map((b, i) => {
                    const spent = spentByCategory.get(b.category) ?? 0;
                    const pct = b.amount_limit > 0 ? (spent / b.amount_limit) * 100 : 0;
                    const color = BUDGET_COLORS[i % BUDGET_COLORS.length];
                    return (
                      <li key={b.id} className={styles.budgetItem}>
                        <span className={styles.budgetIcon}>{getCategoryIcon(b.category)}</span>
                        <div className={styles.budgetMain}>
                          <div className={styles.budgetCategory}>{b.category}</div>
                          <div className={styles.budgetBar}>
                            <div
                              className={styles.budgetBarFill}
                              style={{ width: `${Math.min(100, pct)}%`, background: color }}
                            />
                          </div>
                        </div>
                        <div className={styles.budgetAmount}>
                          {formatMoney(spent)} / {formatMoney(b.amount_limit)}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section className={styles.section}>
              <div className={styles.sectionHeader}>
                <h3 className={styles.sectionTitle}>Savings goals</h3>
                <button type="button" className={styles.linkBtn} onClick={() => setGoalModalOpen(true)}>
                  <Plus size={14} /> Goal
                </button>
              </div>
              {savingGoals.length === 0 ? (
                <p className={styles.placeholder}>No goals yet.</p>
              ) : (
                <ul className={styles.goalsList}>
                  {savingGoals.map((g) => {
                    const pct = g.target_amount > 0 ? (g.current_amount / g.target_amount) * 100 : 0;
                    return (
                      <li key={g.id} className={styles.goalItem}>
                        <span className={styles.goalIcon}><Globe size={16} /></span>
                        <div className={styles.goalMain}>
                          <div className={styles.goalName}>{g.name}</div>
                          <div className={styles.goalPct}>{Math.round(pct)}%</div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
        </>
      )}

      <AddAccountModal
        open={accountModalOpen}
        onClose={() => setAccountModalOpen(false)}
        onAdd={async (name, type, balance, currency) => {
          await addAccount(name, type, balance, currency);
        }}
      />
      <AddTransactionModal
        open={transactionModalOpen}
        onClose={() => setTransactionModalOpen(false)}
        accounts={accounts}
        budgetCategories={[...new Set(budgets.map((b) => b.category).filter(Boolean))].sort()}
        onAdd={async (desc, amount, category, accountId, date) => {
          await addExpense(desc, amount, category, accountId, date);
        }}
      />
      <AddGoalModal
        open={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        onAdd={async (name, target, current, deadline) => {
          await addSavingGoal(name, target, current, deadline);
        }}
      />
      <AddBudgetModal
        open={budgetModalOpen}
        onClose={() => setBudgetModalOpen(false)}
        onAdd={async (category, amountLimit) => {
          await addBudget(category, amountLimit);
        }}
      />
      <SetIncomeModal
        open={incomeModalOpen}
        onClose={() => setIncomeModalOpen(false)}
        currentAmount={monthlyIncome}
        onSave={async (amount) => {
          await setMonthlyIncome(amount);
        }}
      />
      {viewAllTransactionsOpen && (
        <ViewAllTransactionsModal
          expenses={expenses}
          onClose={() => setViewAllTransactionsOpen(false)}
          onEdit={(exp) => {
            setViewAllTransactionsOpen(false);
            setEditingTransaction(exp);
          }}
          onDelete={(exp) => {
            setTransactionToDelete(exp);
          }}
          formatMoney={formatMoney}
          formatDate={formatDate}
          getCategoryIcon={getCategoryIcon}
        />
      )}
      <EditTransactionModal
        open={editingTransaction != null}
        onClose={() => setEditingTransaction(null)}
        expense={editingTransaction}
        accounts={accounts}
        budgetCategories={[...new Set(budgets.map((b) => b.category).filter(Boolean))].sort()}
        onSave={async (id, updates) => {
          await updateExpense(id, updates);
          setEditingTransaction(null);
        }}
      />
      {transactionToDelete && (
        <div className={styles.modalOverlay} onClick={() => setTransactionToDelete(null)} role="presentation">
          <div
            className={styles.modalDialog}
            onClick={(ev) => ev.stopPropagation()}
            role="dialog"
            aria-labelledby="confirm-delete-title"
          >
            <div className={styles.modalHeader}>
              <h2 id="confirm-delete-title" className={styles.modalTitle}>Delete transaction?</h2>
              <button type="button" className={styles.modalClose} onClick={() => setTransactionToDelete(null)} aria-label="Cancel">×</button>
            </div>
            <div className={styles.modalBody}>
              <p className={styles.confirmDeleteText}>
                “{transactionToDelete.description}” — {formatMoney(transactionToDelete.amount)}. This cannot be undone.
              </p>
              <div className={styles.confirmDeleteActions}>
                <button type="button" className={styles.btnSecondary} onClick={() => setTransactionToDelete(null)}>
                  Cancel
                </button>
                <button
                  type="button"
                  className={styles.confirmDeleteBtn}
                  onClick={() => {
                    removeExpense(transactionToDelete.id);
                    setTransactionToDelete(null);
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ViewAllTransactionsModal({
  expenses,
  onClose,
  onEdit,
  onDelete,
  formatMoney,
  formatDate,
  getCategoryIcon,
}: {
  expenses: Expense[];
  onClose: () => void;
  onEdit: (expense: Expense) => void;
  onDelete: (expense: Expense) => void;
  formatMoney: (n: number) => string;
  formatDate: (d: string) => string;
  getCategoryIcon: (c: string) => React.ReactNode;
}) {
  return (
    <div className={styles.modalOverlay} onClick={onClose} role="presentation">
      <div className={styles.modalDialog} onClick={(e) => e.stopPropagation()} role="dialog">
        <div className={styles.modalHeader}>
          <h2 className={styles.modalTitle}>All transactions</h2>
          <button type="button" className={styles.modalClose} onClick={onClose} aria-label="Close">×</button>
        </div>
        <div className={styles.modalBody}>
          {expenses.length === 0 ? (
            <p className={styles.placeholder}>No transactions.</p>
          ) : (
            <ul className={styles.transactionList}>
              {expenses.map((e) => (
                <li key={e.id} className={styles.transactionItem}>
                  <span className={styles.txnIcon}>{getCategoryIcon(e.category)}</span>
                  <div className={styles.txnMain}>
                    <span className={styles.txnDesc}>{e.description}</span>
                    <span className={styles.txnCategory}>{e.category || "Uncategorized"}</span>
                  </div>
                  <span className={styles.txnDate}>{formatDate(e.expense_date)}</span>
                  <span className={styles.txnAmount}>−{formatMoney(e.amount)}</span>
                  <button
                    type="button"
                    className={styles.txnEditBtn}
                    onClick={() => onEdit(e)}
                    aria-label="Edit transaction"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    type="button"
                    className={styles.txnDeleteBtn}
                    onClick={() => onDelete(e)}
                    aria-label="Delete transaction"
                  >
                    <Trash2 size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
