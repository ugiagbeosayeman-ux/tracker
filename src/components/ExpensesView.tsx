import { useMemo, useState } from 'react';
import {
  Check,
  Edit3,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  FinancialPlanItem,
  PlanItemKind,
  Transaction,
  TransactionType,
  UserProfile,
} from '../types';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  formatCurrency,
  formatShortDate,
  getMonthKey,
  getTodayKey,
} from '../lib/constants';
import { ModalSheet } from './Widgets';

interface ExpensesViewProps {
  profile: UserProfile;
  transactions: Transaction[];
  planItems: FinancialPlanItem[];
  onSaveTransaction: (
    tx: Omit<Transaction, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => Promise<void>;
  onDeleteTransaction: (txId: string) => Promise<void>;
  onSavePlanItem: (
    item: Omit<FinancialPlanItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => Promise<void>;
  onDeletePlanItem: (itemId: string) => Promise<void>;
  onUpdateMonthlyBudget: (budget: number) => Promise<void>;
}

export function ExpensesView({
  profile,
  transactions,
  planItems,
  onSaveTransaction,
  onDeleteTransaction,
  onSavePlanItem,
  onDeletePlanItem,
  onUpdateMonthlyBudget,
}: ExpensesViewProps) {
  const [selectedMonth, setSelectedMonth] = useState(getMonthKey());
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'expense' | 'income'>('all');

  const [txModal, setTxModal] = useState(false);
  const [editingTxId, setEditingTxId] = useState<string | undefined>(undefined);
  const [txForm, setTxForm] = useState({
    title: '',
    type: 'expense' as TransactionType,
    amount: 0,
    category: EXPENSE_CATEGORIES[0],
    date: getTodayKey(),
    notes: '',
  });

  const [planModal, setPlanModal] = useState(false);
  const [editingPlanId, setEditingPlanId] = useState<string | undefined>(undefined);
  const [planForm, setPlanForm] = useState({
    kind: 'bill' as PlanItemKind,
    title: '',
    amount: 0,
    targetAmount: 100,
    dueDate: getTodayKey(),
    paid: false,
    category: 'Housing & Bills',
  });

  const [budgetEdit, setBudgetEdit] = useState(false);
  const [budgetDraft, setBudgetDraft] = useState(profile.monthlyBudget);

  const monthTxs = useMemo(
    () => transactions.filter((t) => t.monthKey === selectedMonth),
    [transactions, selectedMonth],
  );

  const totalIncome = monthTxs
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalExpenses = monthTxs
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);
  const leftOver = totalIncome - totalExpenses;
  const budgetLeft = profile.monthlyBudget - totalExpenses;

  const categoryTotals = useMemo(() => {
    const map = new Map<string, number>();
    monthTxs
      .filter((t) => t.type === 'expense')
      .forEach((t) => {
        map.set(t.category, (map.get(t.category) || 0) + t.amount);
      });
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [monthTxs]);

  const bills = planItems.filter((i) => i.kind === 'bill');
  const savings = planItems.filter((i) => i.kind === 'savings');

  const filteredTxs = monthTxs
    .filter((t) => (typeFilter === 'all' ? true : t.type === typeFilter))
    .filter((t) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return t.title.toLowerCase().includes(q) || t.category.toLowerCase().includes(q);
    })
    .sort((a, b) => b.date.localeCompare(a.date));

  const openTxNew = (type: TransactionType) => {
    setEditingTxId(undefined);
    setTxForm({
      title: '',
      type,
      amount: 0,
      category: type === 'expense' ? EXPENSE_CATEGORIES[0] : INCOME_CATEGORIES[0],
      date: getTodayKey(),
      notes: '',
    });
    setTxModal(true);
  };

  const openTxEdit = (t: Transaction) => {
    setEditingTxId(t.id);
    setTxForm({
      title: t.title,
      type: t.type,
      amount: t.amount,
      category: t.category,
      date: t.date,
      notes: t.notes,
    });
    setTxModal(true);
  };

  const submitTx = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!txForm.title.trim() || txForm.amount <= 0) return;
    await onSaveTransaction(
      {
        ...txForm,
        monthKey: getMonthKey(txForm.date),
      },
      editingTxId,
    );
    setTxModal(false);
  };

  const openPlanNew = (kind: PlanItemKind) => {
    setEditingPlanId(undefined);
    setPlanForm({
      kind,
      title: '',
      amount: kind === 'savings' ? 0 : 20,
      targetAmount: kind === 'savings' ? 500 : 20,
      dueDate: getTodayKey(),
      paid: false,
      category: kind === 'savings' ? 'Savings' : 'Housing & Bills',
    });
    setPlanModal(true);
  };

  const submitPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!planForm.title.trim()) return;
    await onSavePlanItem(planForm, editingPlanId);
    setPlanModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Header matching video's "Money overview" */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-editorial italic text-3xl sm:text-4xl text-[var(--ink)]">
            Money overview
          </h1>
          <p className="text-sm text-[var(--ink-muted)] mt-1">
            Track expenses, income, upcoming bills, and savings goals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="month"
            aria-label="Filter month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-3 py-2 rounded-full border border-[var(--line-strong)] bg-[var(--surface)] text-xs font-mono tabular-nums"
          />
          <button
            type="button"
            onClick={() => openTxNew('expense')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--primary)] text-white text-xs font-medium hover:bg-[var(--primary-hover)] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Expense
          </button>
          <button
            type="button"
            onClick={() => openTxNew('income')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[var(--line-strong)] bg-[var(--surface)] text-[var(--ink)] text-xs font-medium hover:bg-[var(--primary-soft)] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 text-[var(--primary)]" />
            Income
          </button>
        </div>
      </div>

      {/* Top Split: Monthly Summary + Where It Went */}
      <div className="grid lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-5 bg-[var(--surface)] rounded-3xl border border-[var(--line)] p-6 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[var(--ink-muted)]">Income</span>
              <span className="font-mono tabular-nums text-base font-medium text-[var(--ink)]">
                {formatCurrency(totalIncome, profile.currency)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-[var(--ink-muted)]">Expenses</span>
              <span className="font-mono tabular-nums text-base font-medium text-[var(--primary)]">
                {formatCurrency(totalExpenses, profile.currency)}
              </span>
            </div>
            <div className="pt-3 border-t border-[var(--line)] flex items-baseline justify-between">
              <span className="text-xs font-medium text-[var(--ink-muted)]">Net left over</span>
              <span className="font-editorial italic text-3xl text-[var(--ink)] tabular-nums">
                {formatCurrency(leftOver, profile.currency)}
              </span>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-[var(--line)]">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="text-[var(--ink-muted)]">
                Monthly budget:{' '}
                <strong className="font-mono tabular-nums text-[var(--ink)]">
                  {formatCurrency(profile.monthlyBudget, profile.currency)}
                </strong>
              </span>
              {!budgetEdit ? (
                <button
                  type="button"
                  onClick={() => {
                    setBudgetDraft(profile.monthlyBudget);
                    setBudgetEdit(true);
                  }}
                  className="text-[var(--primary)] hover:underline cursor-pointer"
                >
                  Edit
                </button>
              ) : (
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={0}
                    value={budgetDraft}
                    onChange={(e) => setBudgetDraft(Number(e.target.value))}
                    className="w-20 px-2 py-0.5 border border-[var(--line-strong)] rounded-lg text-xs font-mono tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      await onUpdateMonthlyBudget(Math.max(0, budgetDraft));
                      setBudgetEdit(false);
                    }}
                    className="text-[var(--primary)] font-medium cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              )}
            </div>
            <div className="h-2.5 w-full rounded-full bg-[var(--primary-soft)] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.min(
                    100,
                    profile.monthlyBudget > 0 ? (totalExpenses / profile.monthlyBudget) * 100 : 0,
                  )}%`,
                  backgroundColor: budgetLeft < 0 ? '#b91c1c' : 'var(--primary)',
                }}
              />
            </div>
            <p className="text-xs text-[var(--ink-muted)] mt-2 tabular-nums">
              {budgetLeft >= 0
                ? `${formatCurrency(budgetLeft, profile.currency)} remaining under budget`
                : `${formatCurrency(Math.abs(budgetLeft), profile.currency)} over budget this month`}
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 bg-[var(--surface)] rounded-3xl border border-[var(--line)] p-6">
          <h2 className="font-editorial italic text-xl text-[var(--ink)] mb-4">Where it went</h2>
          {categoryTotals.length === 0 ? (
            <p className="text-sm text-[var(--ink-muted)] py-8 text-center">
              Log your first expense to see your category breakdown.
            </p>
          ) : (
            <div className="space-y-3.5">
              {categoryTotals.map(([cat, amt]) => {
                const pct = totalExpenses > 0 ? Math.round((amt / totalExpenses) * 100) : 0;
                return (
                  <div key={cat}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-medium text-[var(--ink)]">{cat}</span>
                      <span className="font-mono tabular-nums text-[var(--ink-muted)]">
                        {formatCurrency(amt, profile.currency)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[var(--surface-soft)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--primary)] transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Upcoming Bills & Savings Goals */}
      <div className="grid md:grid-cols-2 gap-5">
        <section className="bg-[var(--surface)] rounded-3xl border border-[var(--line)] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-editorial italic text-xl text-[var(--ink)]">Upcoming bills</h2>
            <button
              type="button"
              onClick={() => openPlanNew('bill')}
              className="text-xs font-medium text-[var(--primary)] hover:underline cursor-pointer"
            >
              + Add bill
            </button>
          </div>
          {bills.length === 0 ? (
            <p className="text-xs text-[var(--ink-muted)] py-4">
              Track subscriptions, rent, tuition, or phone bills here.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--line)]">
              {bills.map((bill) => (
                <li key={bill.id} className="py-3 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      onSavePlanItem(
                        {
                          kind: bill.kind,
                          title: bill.title,
                          amount: bill.amount,
                          targetAmount: bill.targetAmount,
                          dueDate: bill.dueDate,
                          paid: !bill.paid,
                          category: bill.category,
                        },
                        bill.id,
                      )
                    }
                    className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 cursor-pointer ${
                      bill.paid
                        ? 'bg-[var(--primary)] border-[var(--primary)] text-white'
                        : 'border-[var(--line-strong)]'
                    }`}
                  >
                    {bill.paid && <Check className="w-3 h-3" />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <p
                      className={`text-sm font-medium truncate ${
                        bill.paid ? 'line-through text-[var(--ink-faint)]' : 'text-[var(--ink)]'
                      }`}
                    >
                      {bill.title}
                    </p>
                    <p className="text-xs text-[var(--ink-muted)] tabular-nums">
                      Due {formatShortDate(bill.dueDate)}
                    </p>
                  </div>
                  <span className="font-mono tabular-nums text-sm font-medium text-[var(--ink)]">
                    {formatCurrency(bill.amount, profile.currency)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeletePlanItem(bill.id)}
                    className="p-1 text-[var(--ink-faint)] hover:text-red-600 cursor-pointer"
                    aria-label="Delete bill"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="bg-[var(--surface)] rounded-3xl border border-[var(--line)] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-editorial italic text-xl text-[var(--ink)]">Savings goals</h2>
            <button
              type="button"
              onClick={() => openPlanNew('savings')}
              className="text-xs font-medium text-[var(--primary)] hover:underline cursor-pointer"
            >
              + Add goal
            </button>
          </div>
          {savings.length === 0 ? (
            <p className="text-xs text-[var(--ink-muted)] py-4">
              Create a soft savings target — travel, emergency fund, or tuition.
            </p>
          ) : (
            <div className="space-y-4">
              {savings.map((s) => {
                const pct =
                  s.targetAmount > 0 ? Math.min(100, Math.round((s.amount / s.targetAmount) * 100)) : 0;
                return (
                  <div key={s.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-[var(--ink)]">{s.title}</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono tabular-nums text-xs text-[var(--ink-muted)]">
                          {formatCurrency(s.amount, profile.currency)} /{' '}
                          {formatCurrency(s.targetAmount, profile.currency)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onSavePlanItem(
                              {
                                kind: s.kind,
                                title: s.title,
                                amount: s.amount + 25,
                                targetAmount: s.targetAmount,
                                dueDate: s.dueDate,
                                paid: s.amount + 25 >= s.targetAmount,
                                category: s.category,
                              },
                              s.id,
                            )
                          }
                          className="text-xs text-[var(--primary)] font-medium hover:underline cursor-pointer"
                        >
                          +{profile.currency}25
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePlanItem(s.id)}
                          className="p-1 text-[var(--ink-faint)] hover:text-red-600 cursor-pointer"
                          aria-label="Delete savings goal"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="h-2 rounded-full bg-[var(--primary-soft)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--primary)] transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Ledger Table */}
      <section className="bg-[var(--surface)] rounded-3xl border border-[var(--line)] overflow-hidden">
        <div className="p-5 border-b border-[var(--line)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-editorial italic text-xl text-[var(--ink)]">Transactions</h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--ink-faint)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search..."
                className="pl-8 pr-3 py-1.5 rounded-full border border-[var(--line)] bg-[var(--canvas)] text-xs"
              />
            </div>
            <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[var(--surface-soft)]">
              {(['all', 'expense', 'income'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`px-2.5 py-1 rounded-md text-xs capitalize cursor-pointer ${
                    typeFilter === t
                      ? 'bg-white text-[var(--primary)] font-medium shadow-xs'
                      : 'text-[var(--ink-muted)]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredTxs.length === 0 ? (
          <p className="text-sm text-[var(--ink-muted)] py-10 text-center">
            No entries recorded for {selectedMonth}.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[540px]">
              <thead>
                <tr className="border-b border-[var(--line)] text-xs text-[var(--ink-muted)] bg-[var(--surface-soft)]/50">
                  <th className="py-2.5 px-5 font-medium">Entry</th>
                  <th className="py-2.5 px-3 font-medium">Category</th>
                  <th className="py-2.5 px-3 font-medium">Date</th>
                  <th className="py-2.5 px-3 font-medium text-right">Amount</th>
                  <th className="py-2.5 px-5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)] text-sm">
                {filteredTxs.map((t) => (
                  <tr key={t.id} className="hover:bg-[var(--surface-soft)]/40">
                    <td className="py-3 px-5 font-medium text-[var(--ink)]">{t.title}</td>
                    <td className="py-3 px-3 text-xs text-[var(--ink-muted)]">{t.category}</td>
                    <td className="py-3 px-3 text-xs font-mono tabular-nums text-[var(--ink-muted)]">
                      {formatShortDate(t.date)}
                    </td>
                    <td
                      className={`py-3 px-3 font-mono tabular-nums text-right font-medium ${
                        t.type === 'income' ? 'text-emerald-700' : 'text-[var(--primary)]'
                      }`}
                    >
                      {t.type === 'income' ? '+' : '-'}
                      {formatCurrency(t.amount, profile.currency)}
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openTxEdit(t)}
                        className="p-1.5 text-[var(--ink-muted)] hover:text-[var(--primary)] cursor-pointer"
                        aria-label="Edit transaction"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTransaction(t.id)}
                        className="p-1.5 text-[var(--ink-muted)] hover:text-red-600 cursor-pointer"
                        aria-label="Delete transaction"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Transaction Modal */}
      <ModalSheet
        open={txModal}
        title={editingTxId ? 'Edit entry' : txForm.type === 'expense' ? 'Add expense' : 'Add income'}
        onClose={() => setTxModal(false)}
      >
        <form onSubmit={submitTx} className="space-y-4">
          <div className="flex gap-1 p-1 rounded-xl bg-[var(--surface-soft)]">
            {(['expense', 'income'] as TransactionType[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() =>
                  setTxForm({
                    ...txForm,
                    type: t,
                    category: t === 'expense' ? EXPENSE_CATEGORIES[0] : INCOME_CATEGORIES[0],
                  })
                }
                className={`flex-1 py-2 rounded-lg text-xs font-medium capitalize cursor-pointer ${
                  txForm.type === t
                    ? 'bg-white text-[var(--primary)] shadow-xs'
                    : 'text-[var(--ink-muted)]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">Description</label>
            <input
              required
              type="text"
              value={txForm.title}
              onChange={(e) => setTxForm({ ...txForm, title: e.target.value })}
              placeholder="e.g., Iced latte, Textbook, Monthly allowance"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">
                Amount ({profile.currency})
              </label>
              <input
                required
                type="number"
                step="0.01"
                min="0.01"
                value={txForm.amount || ''}
                onChange={(e) => setTxForm({ ...txForm, amount: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">Date</label>
              <input
                required
                type="date"
                value={txForm.date}
                onChange={(e) => setTxForm({ ...txForm, date: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-xs font-mono"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">Category</label>
            <select
              value={txForm.category}
              onChange={(e) => setTxForm({ ...txForm, category: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm"
            >
              {(txForm.type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setTxModal(false)}
              className="px-4 py-2 rounded-full text-sm text-[var(--ink-muted)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2 rounded-full bg-[var(--primary)] text-white text-sm font-medium cursor-pointer"
            >
              Save entry
            </button>
          </div>
        </form>
      </ModalSheet>

      {/* Bill / Savings Modal */}
      <ModalSheet
        open={planModal}
        title={planForm.kind === 'bill' ? 'Add upcoming bill' : 'Add savings goal'}
        onClose={() => setPlanModal(false)}
      >
        <form onSubmit={submitPlan} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">Title</label>
            <input
              required
              type="text"
              value={planForm.title}
              onChange={(e) => setPlanForm({ ...planForm, title: e.target.value })}
              placeholder={planForm.kind === 'bill' ? 'e.g., Music subscription' : 'e.g., Summer trip'}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">
                {planForm.kind === 'bill' ? 'Bill amount' : 'Saved so far'}
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={planForm.amount}
                onChange={(e) => setPlanForm({ ...planForm, amount: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm font-mono tabular-nums"
              />
            </div>
            {planForm.kind === 'savings' ? (
              <div>
                <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">
                  Target amount
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  value={planForm.targetAmount}
                  onChange={(e) =>
                    setPlanForm({ ...planForm, targetAmount: Number(e.target.value) })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm font-mono tabular-nums"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">
                  Due date
                </label>
                <input
                  type="date"
                  value={planForm.dueDate}
                  onChange={(e) => setPlanForm({ ...planForm, dueDate: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-xs font-mono"
                />
              </div>
            )}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPlanModal(false)}
              className="px-4 py-2 rounded-full text-sm text-[var(--ink-muted)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2 rounded-full bg-[var(--primary)] text-white text-sm font-medium cursor-pointer"
            >
              Save
            </button>
          </div>
        </form>
      </ModalSheet>
    </div>
  );
}
