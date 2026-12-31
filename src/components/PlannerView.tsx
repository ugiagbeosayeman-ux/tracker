import { useState } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  Edit3,
  Plus,
  Trash2,
} from 'lucide-react';
import { Task, TaskScope, UserProfile } from '../types';
import {
  GOAL_CATEGORIES,
  formatMinutes,
  formatShortDate,
  getTodayKey,
  getWeekKey,
} from '../lib/constants';
import { ModalSheet } from './Widgets';

interface PlannerViewProps {
  profile: UserProfile;
  tasks: Task[];
  onToggleTask: (task: Task) => Promise<void>;
  onSaveTask: (
    task: Omit<Task, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => Promise<void>;
  onDeleteTask: (taskId: string) => Promise<void>;
  onMoveUnfinishedNextWeek: () => Promise<number>;
  onPromoteToThisWeek: (task: Task) => Promise<void>;
}

const EMPTY_TASK: Omit<Task, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> = {
  title: '',
  scope: 'this_week',
  weekNumber: 1,
  weekKey: getWeekKey(),
  dueDate: getTodayKey(),
  estimateMins: 30,
  category: 'Personal',
  isFallback: false,
  completed: false,
  rolledOverFrom: '',
  goalId: '',
  notes: '',
};

export function PlannerView({
  profile,
  tasks,
  onToggleTask,
  onSaveTask,
  onDeleteTask,
  onMoveUnfinishedNextWeek,
  onPromoteToThisWeek,
}: PlannerViewProps) {
  const [subTab, setSubTab] = useState<'this_week' | 'four_weeks'>('this_week');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [form, setForm] = useState(EMPTY_TASK);
  const [notice, setNotice] = useState<string | null>(null);
  const [moving, setMoving] = useState(false);

  const thisWeekTasks = tasks.filter(
    (t) => t.scope === 'this_week' || t.scope === 'daily',
  );
  const fallbackTasks = thisWeekTasks.filter((t) => t.isFallback);
  const regularThisWeek = thisWeekTasks.filter((t) => !t.isFallback);
  const unfinishedCount = thisWeekTasks.filter((t) => !t.completed).length;
  const scheduledMins = thisWeekTasks.reduce((sum, t) => sum + Number(t.estimateMins || 0), 0);
  const budgetMins = profile.weeklyHours * 60;

  const openNew = (scope: TaskScope = subTab, weekNumber = 1, isFallback = false) => {
    setEditingId(undefined);
    setForm({
      ...EMPTY_TASK,
      scope,
      weekNumber,
      weekKey: profile.currentWeekKey || getWeekKey(),
      isFallback,
      estimateMins: isFallback ? 10 : 30,
    });
    setModalOpen(true);
  };

  const openEdit = (t: Task) => {
    setEditingId(t.id);
    setForm({
      title: t.title,
      scope: t.scope,
      weekNumber: t.weekNumber,
      weekKey: t.weekKey,
      dueDate: t.dueDate,
      estimateMins: t.estimateMins,
      category: t.category,
      isFallback: t.isFallback,
      completed: t.completed,
      rolledOverFrom: t.rolledOverFrom,
      goalId: t.goalId,
      notes: t.notes,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    await onSaveTask(form, editingId);
    setModalOpen(false);
  };

  const handleRollover = async () => {
    if (unfinishedCount === 0) return;
    setMoving(true);
    try {
      const moved = await onMoveUnfinishedNextWeek();
      setNotice(`Moved ${moved} unfinished ${moved === 1 ? 'task' : 'tasks'} into next week.`);
      window.setTimeout(() => setNotice(null), 4500);
    } finally {
      setMoving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-editorial italic text-3xl sm:text-4xl text-[var(--ink)]">
            {subTab === 'this_week' ? 'This Week' : 'My First Four Weeks'}
          </h1>
          <p className="text-sm text-[var(--ink-muted)] mt-1 tabular-nums">
            Week {profile.weekNumber} ({profile.currentWeekKey}) ·{' '}
            {formatMinutes(scheduledMins)} planned of {profile.weeklyHours}h/wk
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--surface-soft)]">
            <button
              type="button"
              onClick={() => setSubTab('this_week')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                subTab === 'this_week'
                  ? 'bg-white text-[var(--primary)] shadow-xs'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              This Week
            </button>
            <button
              type="button"
              onClick={() => setSubTab('four_weeks')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                subTab === 'four_weeks'
                  ? 'bg-white text-[var(--primary)] shadow-xs'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              First Four Weeks
            </button>
          </div>

          {subTab === 'this_week' && unfinishedCount > 0 && (
            <button
              type="button"
              disabled={moving}
              onClick={handleRollover}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[var(--line-strong)] bg-[var(--surface)] text-xs font-medium text-[var(--ink)] hover:bg-[var(--primary-soft)] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              Move unfinished ({unfinishedCount})
              <ArrowRight className="w-3.5 h-3.5 text-[var(--primary)]" />
            </button>
          )}

          <button
            type="button"
            onClick={() => openNew(subTab)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--primary)] text-white text-xs font-medium hover:bg-[var(--primary-hover)] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add task
          </button>
        </div>
      </div>

      {notice && (
        <div className="rounded-2xl bg-[var(--primary-soft)] border border-[var(--primary)]/20 px-4 py-3 text-sm text-[var(--primary)]">
          {notice}
        </div>
      )}

      {/* Weekly capacity bar */}
      <div className="bg-[var(--surface)] rounded-2xl border border-[var(--line)] p-4">
        <div className="flex items-center justify-between text-xs text-[var(--ink-muted)] mb-2 tabular-nums">
          <span>This week’s time load</span>
          <span>
            {formatMinutes(scheduledMins)} / {formatMinutes(budgetMins)}
          </span>
        </div>
        <div className="h-2 w-full rounded-full bg-[var(--primary-soft)] overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${Math.min(100, (scheduledMins / Math.max(1, budgetMins)) * 100)}%`,
              backgroundColor: scheduledMins > budgetMins ? '#b91c1c' : 'var(--primary)',
            }}
          />
        </div>
      </div>

      {subTab === 'this_week' ? (
        <div className="space-y-5">
          {/* 10-minute fallback card */}
          <section className="rounded-3xl bg-[var(--primary-soft)]/60 border border-[var(--primary)]/15 p-6">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div>
                <h2 className="font-editorial italic text-xl text-[var(--primary)]">
                  10-minute fallback for busy days
                </h2>
                <p className="text-xs text-[var(--ink-muted)]">
                  Low energy or slammed schedule? Do just one of these to protect your momentum.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openNew('this_week', profile.weekNumber, true)}
                className="text-xs font-medium text-[var(--primary)] hover:underline whitespace-nowrap cursor-pointer"
              >
                + Add fallback
              </button>
            </div>

            {fallbackTasks.length === 0 ? (
              <p className="text-xs text-[var(--ink-muted)]">
                No fallback added yet — add a tiny 10-minute version of your main goal.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {fallbackTasks.map((task) => (
                  <li
                    key={task.id}
                    className="bg-white/90 rounded-2xl px-4 py-3 flex items-start gap-3 border border-[var(--line)]"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleTask(task)}
                      className={`mt-0.5 w-5 h-5 rounded-full border flex items-center justify-center shrink-0 cursor-pointer ${
                        task.completed
                          ? 'bg-[var(--primary)] border-[var(--primary)] text-white'
                          : 'border-[var(--primary)]'
                      }`}
                    >
                      {task.completed && <Check className="w-3 h-3" />}
                    </button>
                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-sm font-medium ${
                          task.completed
                            ? 'line-through text-[var(--ink-faint)]'
                            : 'text-[var(--ink)]'
                        }`}
                      >
                        {task.title}
                      </p>
                      {task.notes && (
                        <p className="text-xs text-[var(--ink-muted)] mt-0.5">{task.notes}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(task)}
                        className="p-1.5 text-[var(--ink-muted)] hover:text-[var(--primary)] cursor-pointer"
                        aria-label="Edit fallback task"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTask(task.id)}
                        className="p-1.5 text-[var(--ink-muted)] hover:text-red-600 cursor-pointer"
                        aria-label="Delete fallback task"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Main Ruled Notebook Task List */}
          <section className="bg-[var(--surface)] rounded-3xl border border-[var(--line)] p-6">
            <h2 className="font-editorial italic text-xl text-[var(--ink)] mb-4">
              Weekly & daily tasks
            </h2>

            {regularThisWeek.length === 0 ? (
              <p className="text-sm text-[var(--ink-muted)] py-8 text-center">
                Your week is clear. Add a task above or pull one from First Four Weeks.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--line)]">
                {regularThisWeek.map((task) => (
                  <li key={task.id} className="py-3.5 flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => onToggleTask(task)}
                      className={`mt-0.5 w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                        task.completed
                          ? 'bg-[var(--primary)] border-[var(--primary)] text-white'
                          : 'border-[var(--line-strong)] hover:border-[var(--primary)]'
                      }`}
                    >
                      {task.completed && <Check className="w-3 h-3" />}
                    </button>
                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-sm font-medium ${
                          task.completed
                            ? 'line-through text-[var(--ink-faint)]'
                            : 'text-[var(--ink)]'
                        }`}
                      >
                        {task.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--ink-muted)] mt-0.5 tabular-nums">
                        <span>{task.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatMinutes(task.estimateMins)}
                        </span>
                        {task.dueDate && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{formatShortDate(task.dueDate)}</span>
                          </>
                        )}
                        {task.rolledOverFrom && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[var(--primary)]">
                              Rolled from {task.rolledOverFrom}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(task)}
                        className="p-2 text-[var(--ink-muted)] hover:text-[var(--primary)] cursor-pointer"
                        aria-label="Edit task"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTask(task.id)}
                        className="p-2 text-[var(--ink-muted)] hover:text-red-600 cursor-pointer"
                        aria-label="Delete task"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : (
        /* My First Four Weeks — 4 Column Editorial Planner */
        <div className="grid md:grid-cols-2 gap-5">
          {[1, 2, 3, 4].map((wkNum) => {
            const wkTasks = tasks.filter(
              (t) => t.scope === 'four_weeks' && t.weekNumber === wkNum,
            );
            const wkMins = wkTasks.reduce((s, t) => s + Number(t.estimateMins || 0), 0);
            const wkDone = wkTasks.filter((t) => t.completed).length;

            return (
              <div
                key={wkNum}
                className="bg-[var(--surface)] rounded-3xl border border-[var(--line)] p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3 pb-3 border-b border-[var(--line)]">
                    <div>
                      <h3 className="font-editorial italic text-xl text-[var(--ink)]">
                        Week {wkNum}
                      </h3>
                      <p className="text-xs text-[var(--ink-muted)] tabular-nums">
                        {wkDone}/{wkTasks.length} done · {formatMinutes(wkMins)} total
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openNew('four_weeks', wkNum)}
                      className="text-xs font-medium text-[var(--primary)] hover:underline cursor-pointer"
                    >
                      + Add
                    </button>
                  </div>

                  {wkTasks.length === 0 ? (
                    <p className="text-xs text-[var(--ink-muted)] py-4">
                      No tasks scheduled for Week {wkNum} yet.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[var(--line)]">
                      {wkTasks.map((task) => (
                        <li key={task.id} className="py-3 flex items-start gap-2.5">
                          <button
                            type="button"
                            onClick={() => onToggleTask(task)}
                            className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 cursor-pointer ${
                              task.completed
                                ? 'bg-[var(--primary)] border-[var(--primary)] text-white'
                                : 'border-[var(--line-strong)]'
                            }`}
                          >
                            {task.completed && <Check className="w-2.5 h-2.5" />}
                          </button>
                          <div className="flex-1 min-w-0">
                            <p
                              className={`text-xs font-medium leading-snug ${
                                task.completed
                                  ? 'line-through text-[var(--ink-faint)]'
                                  : 'text-[var(--ink)]'
                              }`}
                            >
                              {task.title}
                            </p>
                            <p className="text-[11px] text-[var(--ink-muted)] mt-0.5 tabular-nums">
                              {task.category} · {formatMinutes(task.estimateMins)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onPromoteToThisWeek(task)}
                            title="Move to This Week"
                            className="text-[11px] text-[var(--primary)] hover:underline whitespace-nowrap cursor-pointer shrink-0"
                          >
                            To week
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ModalSheet
        open={modalOpen}
        title={editingId ? 'Edit task' : 'Add planner task'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">Task title</label>
            <input
              required
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="What do you want to finish?"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">Section</label>
              <select
                value={form.scope}
                onChange={(e) => setForm({ ...form, scope: e.target.value as TaskScope })}
                className="w-full px-3 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm"
              >
                <option value="this_week">This Week</option>
                <option value="daily">Daily habit / task</option>
                <option value="four_weeks">First Four Weeks</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">
                Time estimate (mins)
              </label>
              <input
                type="number"
                min={5}
                max={480}
                value={form.estimateMins}
                onChange={(e) => setForm({ ...form, estimateMins: Number(e.target.value) })}
                className="w-full px-3 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-2.5 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-xs"
              >
                {GOAL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">Week #</label>
              <input
                type="number"
                min={1}
                max={52}
                value={form.weekNumber}
                onChange={(e) => setForm({ ...form, weekNumber: Number(e.target.value) })}
                className="w-full px-3 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-xs font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">Due date</label>
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="w-full px-2 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-xs font-mono"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-[var(--ink)] cursor-pointer">
            <input
              type="checkbox"
              checked={form.isFallback}
              onChange={(e) =>
                setForm({
                  ...form,
                  isFallback: e.target.checked,
                  estimateMins: e.target.checked ? 10 : form.estimateMins,
                })
              }
              className="accent-[var(--primary)]"
            />
            Save as a 10-minute busy-day fallback task
          </label>

          <div>
            <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-full text-sm text-[var(--ink-muted)] hover:bg-[var(--surface-soft)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2 rounded-full bg-[var(--primary)] text-white text-sm font-medium hover:bg-[var(--primary-hover)] cursor-pointer"
            >
              Save task
            </button>
          </div>
        </form>
      </ModalSheet>
    </div>
  );
}
