import { useMemo, useState } from 'react';
import { ArrowRight, Check, Heart } from 'lucide-react';
import {
  Assignment,
  Course,
  Task,
  Transaction,
  UserProfile,
  WeeklyWrap,
} from '../types';
import {
  COVER_FALLBACK_BG,
  COVER_IMAGES,
  formatCurrency,
  getMonthKey,
} from '../lib/constants';
import { generateEncouragementNote } from '../lib/planGenerator';
import { ProgressRing } from './Widgets';

interface WrappedViewProps {
  profile: UserProfile;
  tasks: Task[];
  courses: Course[];
  assignments: Assignment[];
  transactions: Transaction[];
  wraps: WeeklyWrap[];
  onSaveWrap: (wrap: Omit<WeeklyWrap, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onMoveUnfinishedNextWeek: () => Promise<number>;
}

export function WrappedView({
  profile,
  tasks,
  courses,
  assignments,
  transactions,
  wraps,
  onSaveWrap,
  onMoveUnfinishedNextWeek,
}: WrappedViewProps) {
  const [reflection, setReflection] = useState('');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const thisWeekTasks = tasks.filter(
    (t) => t.scope === 'this_week' || t.scope === 'daily',
  );
  const achieved = thisWeekTasks.filter((t) => t.completed);
  const missed = thisWeekTasks.filter((t) => !t.completed);
  const pct =
    thisWeekTasks.length > 0
      ? Math.round((achieved.length / thisWeekTasks.length) * 100)
      : 0;

  const studyHours = courses.reduce((sum, c) => sum + Number(c.studyHours || 0), 0);
  const completedAssignments = assignments.filter((a) => a.completed).length;

  const thisMonth = getMonthKey();
  const spentTotal = transactions
    .filter((t) => t.type === 'expense' && t.monthKey === thisMonth)
    .reduce((sum, t) => sum + t.amount, 0);

  const encouragement = useMemo(
    () =>
      generateEncouragementNote({
        name: profile.name,
        achievedCount: achieved.length,
        missedCount: missed.length,
        studyHours,
        throwOffs: profile.throwOffs,
      }),
    [profile.name, profile.throwOffs, achieved.length, missed.length, studyHours],
  );

  const handleSaveWrap = async () => {
    setSaving(true);
    try {
      await onSaveWrap({
        weekKey: profile.currentWeekKey,
        achievedCount: achieved.length,
        missedCount: missed.length,
        achievedTitles: achieved.slice(0, 40).map((t) => t.title),
        missedTitles: missed.slice(0, 40).map((t) => t.title),
        studyHours: Math.round(studyHours * 10) / 10,
        spentTotal: Math.round(spentTotal * 100) / 100,
        encouragementNote: encouragement,
        reflectionNote: reflection.trim(),
      });
      setReflection('');
      setSavedNotice('Your Weekly Wrap has been saved.');
      window.setTimeout(() => setSavedNotice(null), 4000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-editorial italic text-3xl sm:text-4xl text-[var(--ink)]">
            Weekly Wrap
          </h1>
          <p className="text-sm text-[var(--ink-muted)] mt-1 tabular-nums">
            Round-up for Week {profile.weekNumber} · {profile.currentWeekKey}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {missed.length > 0 && (
            <button
              type="button"
              onClick={async () => {
                const count = await onMoveUnfinishedNextWeek();
                setSavedNotice(`Carried ${count} unfinished items gently into next week.`);
                window.setTimeout(() => setSavedNotice(null), 4000);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[var(--line-strong)] bg-[var(--surface)] text-xs font-medium text-[var(--ink)] hover:bg-[var(--primary-soft)] cursor-pointer whitespace-nowrap"
            >
              Roll unfinished forward
              <ArrowRight className="w-3.5 h-3.5 text-[var(--primary)]" />
            </button>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={handleSaveWrap}
            className="px-5 py-2 rounded-full bg-[var(--primary)] text-white text-xs font-medium hover:bg-[var(--primary-hover)] cursor-pointer whitespace-nowrap disabled:opacity-60"
          >
            {saving ? 'Saving wrap...' : 'Save this wrap'}
          </button>
        </div>
      </div>

      {savedNotice && (
        <div className="rounded-2xl bg-[var(--primary-soft)] border border-[var(--primary)]/20 px-4 py-3 text-sm text-[var(--primary)]">
          {savedNotice}
        </div>
      )}

      {/* Hero Editorial Wrapped Summary Card */}
      <section className="relative rounded-3xl overflow-hidden border border-[var(--line)]">
        <div
          className="relative p-7 sm:p-10 text-white"
          style={{ background: COVER_FALLBACK_BG.burgundy }}
        >
          <img
            src={COVER_IMAGES.burgundy}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-[#3a0d1d]/85 via-[#581a2e]/78 to-[#2c121b]/88" />

          <div className="relative z-10 grid md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-8 space-y-3">
              <p className="text-xs tracking-wide text-white/80">
                Your week in review · {profile.name || 'Vanessa'}
              </p>
              <h2 className="font-editorial italic text-3xl sm:text-4xl leading-tight">
                {pct >= 75
                  ? 'You moved through this week with real grace.'
                  : pct >= 40
                    ? 'Steady progress still counts as showing up.'
                    : 'A soft reset is always allowed.'}
              </h2>
              <div className="pt-2 flex flex-wrap gap-6 text-sm tabular-nums">
                <div>
                  <span className="block text-2xl font-editorial italic">{achieved.length}</span>
                  <span className="text-xs text-white/75">wins achieved</span>
                </div>
                <div>
                  <span className="block text-2xl font-editorial italic">{missed.length}</span>
                  <span className="text-xs text-white/75">to carry forward</span>
                </div>
                <div>
                  <span className="block text-2xl font-editorial italic">
                    {studyHours.toFixed(1)}h
                  </span>
                  <span className="text-xs text-white/75">
                    study · {completedAssignments} done
                  </span>
                </div>
                <div>
                  <span className="block text-2xl font-editorial italic">
                    {formatCurrency(spentTotal, profile.currency)}
                  </span>
                  <span className="text-xs text-white/75">spent this month</span>
                </div>
              </div>
            </div>

            <div className="md:col-span-4 flex justify-start md:justify-end">
              <div className="bg-white/95 rounded-3xl p-5 shadow-md">
                <ProgressRing
                  percent={pct}
                  size={104}
                  stroke={8}
                  label={`${pct}%`}
                  sublabel="of this week’s tasks"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Achieved vs Fell Short */}
      <div className="grid md:grid-cols-2 gap-5">
        <section className="bg-[var(--surface)] rounded-3xl border border-[var(--line)] p-6">
          <h3 className="font-editorial italic text-xl text-[var(--ink)] mb-4">
            What you achieved ({achieved.length})
          </h3>
          {achieved.length === 0 ? (
            <p className="text-sm text-[var(--ink-muted)]">
              Check off tasks in This Week and they’ll be celebrated right here.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {achieved.map((t) => (
                <li key={t.id} className="flex items-start gap-2.5 text-sm text-[var(--ink)]">
                  <span className="mt-0.5 w-4 h-4 rounded-full bg-[var(--primary)] text-white flex items-center justify-center shrink-0">
                    <Check className="w-2.5 h-2.5" />
                  </span>
                  <span>{t.title}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="bg-[var(--surface)] rounded-3xl border border-[var(--line)] p-6">
          <h3 className="font-editorial italic text-xl text-[var(--ink)] mb-4">
            Where you fell short ({missed.length})
          </h3>
          {missed.length === 0 ? (
            <p className="text-sm text-[var(--ink-muted)]">
              Nothing left undone! Every intention for this week is checked off.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {missed.map((t) => (
                <li
                  key={t.id}
                  className="flex items-start gap-2.5 text-sm text-[var(--ink-muted)]"
                >
                  <span className="mt-1.5 w-2 h-2 rounded-full bg-[var(--primary-muted)] shrink-0" />
                  <span>{t.title}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Encouragement Note at the End of Wrapped */}
      <section className="rounded-3xl bg-[var(--primary-soft)]/70 border border-[var(--primary)]/15 p-7 sm:p-8 space-y-4">
        <div className="flex items-center gap-2 text-[var(--primary)]">
          <Heart className="w-4 h-4 fill-current" />
          <span className="text-xs font-medium">A note for you at the end of this week</span>
        </div>
        <p className="font-editorial italic text-xl sm:text-2xl text-[var(--ink)] leading-relaxed">
          “{encouragement}”
        </p>

        <div className="pt-3 border-t border-[var(--primary)]/15">
          <label className="block text-xs font-medium text-[var(--ink-muted)] mb-2">
            Add your own reflection note to save with this wrap
          </label>
          <textarea
            rows={2}
            value={reflection}
            onChange={(e) => setReflection(e.target.value)}
            placeholder="One thing I’m proud of, and one thing I’ll keep gentle next week..."
            className="w-full px-4 py-3 rounded-2xl border border-[var(--line-strong)] bg-white/90 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
          />
        </div>
      </section>

      {/* Saved Archive */}
      {wraps.length > 0 && (
        <section className="bg-[var(--surface)] rounded-3xl border border-[var(--line)] p-6">
          <h3 className="font-editorial italic text-xl text-[var(--ink)] mb-4">
            Past weekly wraps
          </h3>
          <div className="divide-y divide-[var(--line)]">
            {wraps.map((w) => (
              <div key={w.id} className="py-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-[var(--ink-muted)] tabular-nums">
                  <span className="font-mono font-medium text-[var(--primary)]">{w.weekKey}</span>
                  <span>
                    {w.achievedCount} done · {w.missedCount} carried forward · {w.studyHours}h study
                  </span>
                </div>
                <p className="text-sm italic text-[var(--ink)]">“{w.encouragementNote}”</p>
                {w.reflectionNote && (
                  <p className="text-xs text-[var(--ink-muted)]">Note: {w.reflectionNote}</p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
