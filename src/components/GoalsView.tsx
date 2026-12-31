import { useState } from 'react';
import {
  Check,
  Edit3,
  LayoutGrid,
  ListChecks,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  Goal,
  GoalCategory,
  LayoutId,
  PriorityLevel,
  QuarterId,
} from '../types';
import {
  CATEGORY_COVER,
  COVER_FALLBACK_BG,
  COVER_IMAGES,
  GOAL_CATEGORIES,
  formatShortDate,
} from '../lib/constants';
import { ModalSheet } from './Widgets';

interface GoalsViewProps {
  goals: Goal[];
  layout: LayoutId;
  weeklyHoursBudget: number;
  onChangeLayout: (layout: LayoutId) => void;
  onSaveGoal: (goal: Omit<Goal, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<void>;
  onToggleMilestone: (goal: Goal, quarter: QuarterId) => Promise<void>;
  onDeleteGoal: (goalId: string) => Promise<void>;
}

const EMPTY_FORM: Omit<Goal, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> = {
  title: '',
  category: 'Personal',
  target: '',
  startingPoint: '',
  priority: 'high',
  weeklyHours: 2,
  deadline: '2027-12-31',
  postponed: false,
  postponeQuarter: 'Q1',
  q1: '',
  q1Done: false,
  q2: '',
  q2Done: false,
  q3: '',
  q3Done: false,
  q4: '',
  q4Done: false,
  coverKey: 'floral',
};

export function GoalsView({
  goals,
  layout,
  weeklyHoursBudget,
  onChangeLayout,
  onSaveGoal,
  onToggleMilestone,
  onDeleteGoal,
}: GoalsViewProps) {
  const [filter, setFilter] = useState<'all' | 'active' | 'postponed'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const activeHours = goals
    .filter((g) => !g.postponed)
    .reduce((sum, g) => sum + Number(g.weeklyHours || 0), 0);

  const filtered = goals.filter((g) => {
    if (filter === 'active') return !g.postponed;
    if (filter === 'postponed') return g.postponed;
    return true;
  });

  const openNew = () => {
    setEditingId(undefined);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (g: Goal) => {
    setEditingId(g.id);
    setForm({
      title: g.title,
      category: g.category,
      target: g.target,
      startingPoint: g.startingPoint,
      priority: g.priority,
      weeklyHours: g.weeklyHours,
      deadline: g.deadline,
      postponed: g.postponed,
      postponeQuarter: g.postponeQuarter,
      q1: g.q1,
      q1Done: g.q1Done,
      q2: g.q2,
      q2Done: g.q2Done,
      q3: g.q3,
      q3Done: g.q3Done,
      q4: g.q4,
      q4Done: g.q4Done,
      coverKey: g.coverKey,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      await onSaveGoal(
        {
          ...form,
          target: form.target.trim() || `Complete measurable target for ${form.title}`,
          coverKey: CATEGORY_COVER[form.category] || 'hearts',
        },
        editingId,
      );
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const getGoalPct = (g: Goal) => {
    const done = (g.q1Done ? 1 : 0) + (g.q2Done ? 1 : 0) + (g.q3Done ? 1 : 0) + (g.q4Done ? 1 : 0);
    return Math.round((done / 4) * 100);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-editorial italic text-3xl sm:text-4xl text-[var(--ink)]">
            My 2027 Goals
          </h1>
          <p className="text-sm text-[var(--ink-muted)] mt-1 tabular-nums">
            {activeHours.toFixed(1)} hrs/wk allocated of {weeklyHoursBudget} hrs/wk available
            {activeHours > weeklyHoursBudget ? ' · Consider postponing one to Q2+' : ' · Fits your week'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--surface-soft)]">
            {(['all', 'active', 'postponed'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors cursor-pointer whitespace-nowrap ${
                  filter === f
                    ? 'bg-white text-[var(--primary)] shadow-xs'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--surface-soft)]">
            <button
              type="button"
              aria-label="Visual goal cards layout"
              onClick={() => onChangeLayout('cards')}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                layout === 'cards' ? 'bg-white text-[var(--primary)] shadow-xs' : 'text-[var(--ink-muted)]'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Planner-style layout"
              onClick={() => onChangeLayout('planner')}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                layout === 'planner' ? 'bg-white text-[var(--primary)] shadow-xs' : 'text-[var(--ink-muted)]'
              }`}
            >
              <ListChecks className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--primary)] text-white text-xs font-medium hover:bg-[var(--primary-hover)] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add goal
          </button>
        </div>
      </div>

      {/* Capacity bar */}
      <div className="bg-[var(--surface)] rounded-2xl border border-[var(--line)] p-4">
        <div className="flex items-center justify-between text-xs text-[var(--ink-muted)] mb-2 tabular-nums">
          <span>Q1 weekly capacity fit</span>
          <span>
            {activeHours.toFixed(1)}h / {weeklyHoursBudget}h
          </span>
        </div>
        <div className="h-2 w-full rounded-full bg-[var(--primary-soft)] overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${Math.min(100, (activeHours / Math.max(1, weeklyHoursBudget)) * 100)}%`,
              backgroundColor: activeHours > weeklyHoursBudget ? '#b91c1c' : 'var(--primary)',
            }}
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-[var(--surface)] rounded-3xl border border-[var(--line)] p-12 text-center">
          <p className="font-editorial italic text-2xl text-[var(--ink)] mb-2">
            No goals here yet
          </p>
          <p className="text-sm text-[var(--ink-muted)] mb-5">
            Add your first measurable 2027 goal with quarterly milestones.
          </p>
          <button
            type="button"
            onClick={openNew}
            className="px-5 py-2.5 rounded-full bg-[var(--primary)] text-white text-xs font-medium cursor-pointer"
          >
            Create 2027 goal
          </button>
        </div>
      ) : layout === 'cards' ? (
        /* Visual Goal Cards Layout */
        <div className="grid md:grid-cols-2 gap-5">
          {filtered.map((goal) => {
            const pct = getGoalPct(goal);
            const cover = COVER_IMAGES[goal.coverKey] || COVER_IMAGES.floral;
            const fallbackBg = COVER_FALLBACK_BG[goal.coverKey] || COVER_FALLBACK_BG.floral;
            const quarters: Array<{ id: QuarterId; label: string; text: string; done: boolean }> = [
              { id: 'Q1', label: 'Q1', text: goal.q1, done: goal.q1Done },
              { id: 'Q2', label: 'Q2', text: goal.q2, done: goal.q2Done },
              { id: 'Q3', label: 'Q3', text: goal.q3, done: goal.q3Done },
              { id: 'Q4', label: 'Q4', text: goal.q4, done: goal.q4Done },
            ];

            return (
              <article
                key={goal.id}
                className="bg-[var(--surface)] rounded-3xl border border-[var(--line)] overflow-hidden flex flex-col"
              >
                <div className="relative h-28" style={{ background: fallbackBg }}>
                  <img
                    src={cover}
                    alt={goal.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/25 to-transparent" />
                  <div className="absolute bottom-3 left-5 right-5 flex items-end justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-white/85">
                        {goal.category} · {goal.postponed ? `Starts ${goal.postponeQuarter}` : `${goal.weeklyHours}h/wk`}
                      </p>
                      <h3 className="font-editorial italic text-xl text-white truncate">
                        {goal.title}
                      </h3>
                    </div>
                    <span className="font-mono tabular-nums text-sm font-semibold text-white shrink-0">
                      {pct}%
                    </span>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <p className="text-xs text-[var(--ink-muted)] mb-1">Measurable target</p>
                    <p className="text-sm font-medium text-[var(--ink)]">{goal.target}</p>
                    {goal.deadline && (
                      <p className="text-xs text-[var(--ink-faint)] mt-1 tabular-nums">
                        Target date: {formatShortDate(goal.deadline)}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2 border-t border-[var(--line)] pt-4">
                    {quarters.map((q) => (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => onToggleMilestone(goal, q.id)}
                        className="w-full flex items-start gap-2.5 text-left group cursor-pointer"
                      >
                        <span
                          className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                            q.done
                              ? 'bg-[var(--primary)] border-[var(--primary)] text-white'
                              : 'border-[var(--line-strong)] group-hover:border-[var(--primary)]'
                          }`}
                        >
                          {q.done && <Check className="w-2.5 h-2.5" />}
                        </span>
                        <span className="text-xs leading-snug">
                          <strong className="font-mono text-[var(--primary)] mr-1.5">{q.label}</strong>
                          <span className={q.done ? 'line-through text-[var(--ink-faint)]' : 'text-[var(--ink)]'}>
                            {q.text || 'Tap edit to add milestone'}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--line)]">
                    <button
                      type="button"
                      onClick={() => openEdit(goal)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs text-[var(--ink-muted)] hover:text-[var(--primary)] hover:bg-[var(--surface-soft)] cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteGoal(goal.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs text-[var(--ink-muted)] hover:text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        /* Planner-Style Ruled Table View */
        <div className="bg-[var(--surface)] rounded-3xl border border-[var(--line)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[760px]">
              <thead>
                <tr className="border-b border-[var(--line)] bg-[var(--surface-soft)]/70 text-xs text-[var(--ink-muted)]">
                  <th className="py-3 px-5 font-medium">Goal & Target</th>
                  <th className="py-3 px-3 font-medium">Q1</th>
                  <th className="py-3 px-3 font-medium">Q2</th>
                  <th className="py-3 px-3 font-medium">Q3</th>
                  <th className="py-3 px-3 font-medium">Q4</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)] text-xs">
                {filtered.map((goal) => (
                  <tr key={goal.id} className="hover:bg-[var(--surface-soft)]/40">
                    <td className="py-4 px-5 align-top max-w-[230px]">
                      <p className="font-semibold text-sm text-[var(--ink)]">{goal.title}</p>
                      <p className="text-[var(--ink-muted)] mt-0.5">{goal.target}</p>
                      <p className="text-[var(--ink-faint)] mt-1 tabular-nums">
                        {goal.category} · {goal.weeklyHours}h/wk
                        {goal.postponed ? ` · Starts ${goal.postponeQuarter}` : ''}
                      </p>
                    </td>
                    {(['Q1', 'Q2', 'Q3', 'Q4'] as QuarterId[]).map((q) => {
                      const text =
                        q === 'Q1' ? goal.q1 : q === 'Q2' ? goal.q2 : q === 'Q3' ? goal.q3 : goal.q4;
                      const done =
                        q === 'Q1'
                          ? goal.q1Done
                          : q === 'Q2'
                            ? goal.q2Done
                            : q === 'Q3'
                              ? goal.q3Done
                              : goal.q4Done;
                      return (
                        <td key={q} className="py-4 px-3 align-top max-w-[140px]">
                          <button
                            type="button"
                            onClick={() => onToggleMilestone(goal, q)}
                            className="flex items-start gap-2 text-left cursor-pointer"
                          >
                            <span
                              className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                                done
                                  ? 'bg-[var(--primary)] border-[var(--primary)] text-white'
                                  : 'border-[var(--line-strong)]'
                              }`}
                            >
                              {done && <Check className="w-2.5 h-2.5" />}
                            </span>
                            <span className={done ? 'line-through text-[var(--ink-faint)]' : 'text-[var(--ink)]'}>
                              {text || '—'}
                            </span>
                          </button>
                        </td>
                      );
                    })}
                    <td className="py-4 px-4 align-top text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEdit(goal)}
                        className="p-2 text-[var(--ink-muted)] hover:text-[var(--primary)] cursor-pointer"
                        aria-label="Edit goal"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteGoal(goal.id)}
                        className="p-2 text-[var(--ink-muted)] hover:text-red-600 cursor-pointer"
                        aria-label="Delete goal"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ModalSheet
        open={modalOpen}
        title={editingId ? 'Edit 2027 Goal' : 'New 2027 Goal'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">Title</label>
            <input
              required
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as GoalCategory })}
                className="w-full px-3 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm"
              >
                {GOAL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as PriorityLevel })}
                className="w-full px-3 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">
              Measurable target
            </label>
            <input
              type="text"
              value={form.target}
              onChange={(e) => setForm({ ...form, target: e.target.value })}
              placeholder="e.g., Save $2,000 by December"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">Hrs/week</label>
              <input
                type="number"
                min={0.5}
                max={40}
                step={0.5}
                value={form.weeklyHours}
                onChange={(e) => setForm({ ...form, weeklyHours: Number(e.target.value) })}
                className="w-full px-3 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">Start Qtr</label>
              <select
                value={form.postponed ? form.postponeQuarter : 'Q1'}
                onChange={(e) => {
                  const val = e.target.value as QuarterId;
                  setForm({ ...form, postponed: val !== 'Q1', postponeQuarter: val });
                }}
                className="w-full px-3 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm"
              >
                <option value="Q1">Q1 (Now)</option>
                <option value="Q2">Q2</option>
                <option value="Q3">Q3</option>
                <option value="Q4">Q4</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">Deadline</label>
              <input
                type="date"
                value={form.deadline}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                className="w-full px-2.5 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-xs font-mono"
              />
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-[var(--line)]">
            <p className="text-xs font-medium text-[var(--ink-muted)]">Quarterly milestones</p>
            {(['q1', 'q2', 'q3', 'q4'] as const).map((k) => (
              <div key={k} className="flex items-center gap-2">
                <span className="text-xs font-mono uppercase text-[var(--primary)] w-7">{k}</span>
                <input
                  type="text"
                  value={form[k]}
                  onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                  placeholder={`${k.toUpperCase()} milestone`}
                  className="flex-1 px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-xs"
                />
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-full text-sm text-[var(--ink-muted)] hover:bg-[var(--surface-soft)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2 rounded-full bg-[var(--primary)] text-white text-sm font-medium hover:bg-[var(--primary-hover)] cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save goal'}
            </button>
          </div>
        </form>
      </ModalSheet>
    </div>
  );
}
