import { useEffect, useState } from "react";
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
import {
  FinanceOverviewHeader,
  FinanceMetricsCards,
  FinanceAccountsSection,
  FinanceRecentTransactions,
  FinanceBudgetSection,
  FinanceGoalsSection,
  ViewAllTransactionsModal,
  ConfirmDeleteTransactionModal,
} from "./Finance";
import styles from "./FinancePanel.module.css";
import panelStyles from "./Panel.module.css";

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

  const savingsRate =
    monthlyIncome > 0 ? ((monthlyIncome - monthlySpend) / monthlyIncome) * 100 : 0;

  const spentByCategory = new Map<string, number>();
  for (const e of expensesThisMonth) {
    const cat = e.category || "Other";
    spentByCategory.set(cat, (spentByCategory.get(cat) ?? 0) + e.amount);
  }

  const recentExpenses = expenses.slice(0, 5);
  const monthLabel = now.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const budgetCategories = [...new Set(budgets.map((b) => b.category).filter(Boolean))].sort();

  return (
    <div className={panelStyles.panel}>
      <FinanceOverviewHeader
        monthLabel={monthLabel}
        onAddTransaction={() => setTransactionModalOpen(true)}
      />

      {!loaded && <p className={styles.placeholder}>Loading…</p>}

      {loaded && (
        <>
          <FinanceMetricsCards
            netWorth={netWorth}
            monthlyIncome={monthlyIncome}
            monthlySpend={monthlySpend}
            lastMonthSpend={lastMonthSpend}
            savingsRate={savingsRate}
            onEditIncome={() => setIncomeModalOpen(true)}
          />

          <FinanceAccountsSection
            accounts={accounts}
            onAddAccount={() => setAccountModalOpen(true)}
          />

          <div className={styles.threeCol}>
            <FinanceRecentTransactions
              expenses={recentExpenses}
              onViewAll={() => setViewAllTransactionsOpen(true)}
              onEdit={setEditingTransaction}
              onDelete={setTransactionToDelete}
            />
            <FinanceBudgetSection
              budgets={budgets}
              spentByCategory={spentByCategory}
              monthShort={now.toLocaleDateString(undefined, { month: "short" })}
              onEdit={() => setBudgetModalOpen(true)}
            />
            <FinanceGoalsSection
              goals={savingGoals}
              onAddGoal={() => setGoalModalOpen(true)}
            />
          </div>
        </>
      )}

      <AddAccountModal
        open={accountModalOpen}
        onClose={() => setAccountModalOpen(false)}
        onAdd={(name, type, balance, currency) => addAccount(name, type, balance, currency)}
      />
      <AddTransactionModal
        open={transactionModalOpen}
        onClose={() => setTransactionModalOpen(false)}
        accounts={accounts}
        budgetCategories={budgetCategories}
        onAdd={(desc, amount, category, accountId, date) =>
          addExpense(desc, amount, category, accountId, date)
        }
      />
      <AddGoalModal
        open={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        onAdd={(name, target, current, deadline) =>
          addSavingGoal(name, target, current, deadline)
        }
      />
      <AddBudgetModal
        open={budgetModalOpen}
        onClose={() => setBudgetModalOpen(false)}
        onAdd={(category, amountLimit) => addBudget(category, amountLimit)}
      />
      <SetIncomeModal
        open={incomeModalOpen}
        onClose={() => setIncomeModalOpen(false)}
        currentAmount={monthlyIncome}
        onSave={(amount) => setMonthlyIncome(amount)}
      />

      {viewAllTransactionsOpen && (
        <ViewAllTransactionsModal
          expenses={expenses}
          onClose={() => setViewAllTransactionsOpen(false)}
          onEdit={(exp) => {
            setViewAllTransactionsOpen(false);
            setEditingTransaction(exp);
          }}
          onDelete={setTransactionToDelete}
        />
      )}

      <EditTransactionModal
        open={editingTransaction != null}
        onClose={() => setEditingTransaction(null)}
        expense={editingTransaction}
        accounts={accounts}
        budgetCategories={budgetCategories}
        onSave={async (id, updates) => {
          await updateExpense(id, updates);
          setEditingTransaction(null);
        }}
      />

      {transactionToDelete && (
        <ConfirmDeleteTransactionModal
          expense={transactionToDelete}
          onConfirm={() => {
            removeExpense(transactionToDelete.id);
            setTransactionToDelete(null);
          }}
          onCancel={() => setTransactionToDelete(null)}
        />
      )}
    </div>
  );
}
