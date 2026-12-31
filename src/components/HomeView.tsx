import {
  ArrowRight,
  CalendarDays,
  Check,
  Clock,
  GraduationCap,
  Plus,
  RotateCcw,
  Wallet,
} from 'lucide-react';
import {
  ActiveTab,
  Assignment,
  Goal,
  Task,
  Transaction,
  UserProfile,
} from '../types';
import {
  formatCurrency,
  formatLongDate,
  formatMinutes,
  formatShortDate,
  getGreeting,
  getMonthKey,
  getTodayKey,
} from '../lib/constants';
import { FolderCard } from './FolderCard';
import { FocusTimer, ProgressRing, WaterGlass } from './Widgets';

interface HomeViewProps {
  profile: UserProfile;
  goals: Goal[];
  tasks: Task[];
  transactions: Transaction[];
  assignments: Assignment[];
  onNavigate: (tab: ActiveTab) => void;
  onToggleTask: (task: Task) => void;
  onUpdateWater: (next: number) => void;
  onOpenQuickAdd: (kind: 'task' | 'expense' | 'assignment') => void;
  onRetakeInterview: () => void;
}

export function HomeView({
  profile,
  goals,
  tasks,
  transactions,
  assignments,
  onNavigate,
  onToggleTask,
  onUpdateWater,
  onOpenQuickAdd,
  onRetakeInterview,
}: HomeViewProps) {
  const today = getTodayKey();
  const thisMonth = getMonthKey(today);

  const thisWeekTasks = tasks.filter(
    (t) => t.scope === 'this_week' || t.scope === 'daily',
  );
  const completedCount = thisWeekTasks.filter((t) => t.completed).length;
  const totalCount = thisWeekTasks.length;
  const donePct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const fallbackTask = thisWeekTasks.find((t) => t.isFallback);
  const rolledOverCount = thisWeekTasks.filter(
    (t) => !t.completed && t.rolledOverFrom,
  ).length;

  const activeGoals = goals.filter((g) => !g.postponed);
  const milestoneDone = goals.reduce(
    (sum, g) =>
      sum + (g.q1Done ? 1 : 0) + (g.q2Done ? 1 : 0) + (g.q3Done ? 1 : 0) + (g.q4Done ? 1 : 0),
    0,
  );
  const milestoneTotal = Math.max(1, goals.length * 4);
  const goalsPct = Math.round((milestoneDone / milestoneTotal) * 100);

  const monthExpenses = transactions
    .filter((t) => t.type === 'expense' && t.monthKey === thisMonth)
    .reduce((sum, t) => sum + t.amount, 0);
  const monthIncome = transactions
    .filter((t) => t.type === 'income' && t.monthKey === thisMonth)
    .reduce((sum, t) => sum + t.amount, 0);
  const budgetLeft = Math.max(0, profile.monthlyBudget - monthExpenses);

  const fourWeekTasks = tasks.filter((t) => t.scope === 'four_weeks');
  const fourWeekDone = fourWeekTasks.filter((t) => t.completed).length;

  const upcomingRadar = [
    ...assignments
      .filter((a) => !a.completed && a.dueDate)
      .map((a) => ({
        id: `a-${a.id}`,
        title: a.title,
        subtitle: a.courseName || a.kind,
        date: a.dueDate,
        type: 'study' as const,
      })),
    ...goals
      .filter((g) => !g.postponed && g.deadline)
      .map((g) => ({
        id: `g-${g.id}`,
        title: g.title,
        subtitle: g.category,
        date: g.deadline,
        type: 'goal' as const,
      })),
  ]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 4);

  const firstName = profile.name?.trim().split(' ')[0] || 'Vanessa';

  return (
    <div className="space-y-8">
      {/* Editorial Greeting matching the video */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div>
          <h1
            className="font-editorial italic text-[var(--ink)] leading-tight"
            style={{ fontSize: 'clamp(2.1rem, 4vw, 3.25rem)' }}
          >
            {getGreeting()}, {firstName}
          </h1>
          <p className="text-sm text-[var(--ink-muted)] mt-1">
            Creating a life I love, one day at a time ·{' '}
            <span className="tabular-nums">{formatLongDate()}</span>
          </p>
        </div>

        {/* Quick actions strip matching "+ Plan today, + Task, + Event" */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenQuickAdd('task')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--primary)] text-white text-xs font-medium hover:bg-[var(--primary-hover)] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Plan task
          </button>
          <button
            type="button"
            onClick={() => onOpenQuickAdd('expense')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--surface)] border border-[var(--line-strong)] text-[var(--ink)] text-xs font-medium hover:bg-[var(--primary-soft)] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Wallet className="w-3.5 h-3.5 text-[var(--primary)]" />
            Add expense
          </button>
          <button
            type="button"
            onClick={() => onOpenQuickAdd('assignment')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--surface)] border border-[var(--line-strong)] text-[var(--ink)] text-xs font-medium hover:bg-[var(--primary-soft)] transition-colors cursor-pointer whitespace-nowrap"
          >
            <GraduationCap className="w-3.5 h-3.5 text-[var(--primary)]" />
            Add exam / task
          </button>
          <button
            type="button"
            onClick={() => onNavigate('wrapped')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--primary-soft)] text-[var(--primary)] text-xs font-medium hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
          >
            Weekly Wrap
          </button>
          <button
            type="button"
            onClick={onRetakeInterview}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs text-[var(--ink-muted)] hover:text-[var(--primary)] transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Re-plan 2027
          </button>
        </div>
      </section>

      {/* My Workspaces — Iconic tactile patterned folder grid */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-editorial italic text-2xl text-[var(--ink)]">My workspaces</h2>
          <span className="text-xs text-[var(--ink-muted)] tabular-nums">
            Week {profile.weekNumber} · {profile.weeklyHours}h/wk plan
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <FolderCard
            coverKey="hearts"
            title="2027 Goals"
            meta={`${activeGoals.length} active · ${goalsPct}%`}
            progress={goalsPct}
            onClick={() => onNavigate('goals')}
          />
          <FolderCard
            coverKey="burgundy"
            title="First 4 Weeks"
            meta={`${fourWeekDone}/${fourWeekTasks.length || 0} done`}
            progress={fourWeekTasks.length ? (fourWeekDone / fourWeekTasks.length) * 100 : 0}
            onClick={() => onNavigate('planner')}
          />
          <FolderCard
            coverKey="polka"
            title="This Week"
            meta={`${completedCount}/${totalCount || 0} ticked`}
            progress={donePct}
            onClick={() => onNavigate('planner')}
          />
          <FolderCard
            coverKey="leopard"
            title="Money"
            meta={`${formatCurrency(monthExpenses, profile.currency)} spent`}
            progress={
              profile.monthlyBudget > 0 ? (monthExpenses / profile.monthlyBudget) * 100 : 0
            }
            onClick={() => onNavigate('expenses')}
          />
          <FolderCard
            coverKey="zebra"
            title="Academics"
            meta={`${assignments.filter((a) => !a.completed).length} upcoming`}
            onClick={() => onNavigate('academics')}
          />
          <FolderCard
            coverKey="floral"
            title="Weekly Wrap"
            meta="Wins & notes"
            onClick={() => onNavigate('wrapped')}
          />
        </div>
      </section>

      {/* My Day at a Glance — Ring, Water Glass, Focus Timer, Money & Radar */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-editorial italic text-2xl text-[var(--ink)]">My day at a glance</h2>
          {rolledOverCount > 0 && (
            <span className="text-xs text-[var(--primary)] font-medium tabular-nums">
              {rolledOverCount} rolled over from earlier
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch">
          {/* Tasks Done */}
          <div className="bg-[var(--surface)] rounded-3xl border border-[var(--line)] p-6 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-[var(--ink-muted)]">Tasks done</span>
              <button
                type="button"
                onClick={() => onNavigate('planner')}
                className="text-xs text-[var(--primary)] hover:underline cursor-pointer"
              >
                Open
              </button>
            </div>
            <ProgressRing
              percent={donePct}
              label={`${donePct}%`}
              sublabel={`${completedCount} of ${totalCount} checked`}
            />
            <p className="text-xs text-center text-[var(--ink-faint)] mt-3 tabular-nums">
              Streak: {profile.streakCount} {profile.streakCount === 1 ? 'day' : 'days'}
            </p>
          </div>

          {/* Focus Timer */}
          <div className="bg-[var(--surface)] rounded-3xl border border-[var(--line)] p-6 flex flex-col justify-between">
            <span className="text-xs font-medium text-[var(--ink-muted)] mb-2">Focus timer</span>
            <FocusTimer />
          </div>

          {/* Hydration / Daily Habit Glass */}
          <div className="bg-[var(--surface)] rounded-3xl border border-[var(--line)] p-6 flex flex-col justify-between">
            <span className="text-xs font-medium text-[var(--ink-muted)] mb-3">Hydration</span>
            <WaterGlass
              cups={profile.dailyWater}
              goal={profile.waterGoal}
              onChange={onUpdateWater}
            />
            <p className="text-xs text-[var(--ink-faint)] mt-4">
              Resets softly each morning.
            </p>
          </div>

          {/* Money Snapshot */}
          <div className="bg-[var(--surface)] rounded-3xl border border-[var(--line)] p-6 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-[var(--ink-muted)]">Money this month</span>
              <button
                type="button"
                onClick={() => onNavigate('expenses')}
                className="text-xs text-[var(--primary)] hover:underline cursor-pointer"
              >
                Details
              </button>
            </div>
            <div>
              <p className="font-editorial italic text-3xl text-[var(--ink)] tabular-nums">
                {formatCurrency(monthExpenses, profile.currency)}
              </p>
              <p className="text-xs text-[var(--ink-muted)] mt-1 tabular-nums">
                {formatCurrency(budgetLeft, profile.currency)} left of{' '}
                {formatCurrency(profile.monthlyBudget, profile.currency)} budget
              </p>
              <div className="mt-3 h-2 w-full rounded-full bg-[var(--primary-soft)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--primary)] transition-all duration-300"
                  style={{
                    width: `${Math.min(
                      100,
                      profile.monthlyBudget > 0 ? (monthExpenses / profile.monthlyBudget) * 100 : 0,
                    )}%`,
                  }}
                />
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-[var(--line)] flex items-center justify-between text-xs text-[var(--ink-muted)] tabular-nums">
              <span>Income logged</span>
              <span className="font-medium text-[var(--ink)]">
                {formatCurrency(monthIncome, profile.currency)}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Split: This Week Preview + On My Radar */}
      <section className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-[var(--surface)] rounded-3xl border border-[var(--line)] p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-editorial italic text-xl text-[var(--ink)]">This week’s checklist</h3>
            <button
              type="button"
              onClick={() => onNavigate('planner')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--primary)] hover:underline cursor-pointer"
            >
              Manage all
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {fallbackTask && (
            <div className="mb-4 rounded-2xl bg-[var(--primary-soft)]/60 p-4 flex items-start gap-3">
              <button
                type="button"
                aria-label={fallbackTask.completed ? 'Mark fallback incomplete' : 'Mark fallback done'}
                onClick={() => onToggleTask(fallbackTask)}
                className={`mt-0.5 w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                  fallbackTask.completed
                    ? 'bg-[var(--primary)] border-[var(--primary)] text-white'
                    : 'border-[var(--primary)] bg-white'
                }`}
              >
                {fallbackTask.completed && <Check className="w-3 h-3" />}
              </button>
              <div className="min-w-0">
                <p className="text-xs font-medium text-[var(--primary)]">
                  10-minute fallback for busy days
                </p>
                <p
                  className={`text-sm font-medium mt-0.5 ${
                    fallbackTask.completed
                      ? 'line-through text-[var(--ink-faint)]'
                      : 'text-[var(--ink)]'
                  }`}
                >
                  {fallbackTask.title}
                </p>
              </div>
            </div>
          )}

          {thisWeekTasks.filter((t) => !t.isFallback).length === 0 ? (
            <p className="text-sm text-[var(--ink-muted)] py-6 text-center">
              No tasks scheduled yet. Add one to get your week rolling.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--line)]">
              {thisWeekTasks
                .filter((t) => !t.isFallback)
                .slice(0, 6)
                .map((task) => (
                  <li key={task.id} className="py-3 flex items-start gap-3">
                    <button
                      type="button"
                      aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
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
                        className={`text-sm ${
                          task.completed
                            ? 'line-through text-[var(--ink-faint)]'
                            : 'text-[var(--ink)]'
                        }`}
                      >
                        {task.title}
                      </p>
                      <p className="text-xs text-[var(--ink-muted)] mt-0.5 tabular-nums flex items-center gap-1.5">
                        <span>{task.category}</span>
                        <span aria-hidden="true">·</span>
                        <Clock className="w-3 h-3" />
                        <span>{formatMinutes(task.estimateMins)}</span>
                        {task.rolledOverFrom && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[var(--primary)]">Rolled over</span>
                          </>
                        )}
                      </p>
                    </div>
                  </li>
                ))}
            </ul>
          )}
        </div>

        <div className="lg:col-span-5 bg-[var(--surface)] rounded-3xl border border-[var(--line)] p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-editorial italic text-xl text-[var(--ink)]">On my radar</h3>
            <CalendarDays className="w-4 h-4 text-[var(--primary)]" />
          </div>

          {upcomingRadar.length === 0 ? (
            <p className="text-sm text-[var(--ink-muted)] py-6 text-center">
              All clear for now. Deadlines from your goals and academics appear here.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--line)]">
              {upcomingRadar.map((item) => (
                <li key={item.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--ink)] truncate">{item.title}</p>
                    <p className="text-xs text-[var(--ink-muted)]">{item.subtitle}</p>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-[var(--primary)] whitespace-nowrap shrink-0">
                    {formatShortDate(item.date)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
