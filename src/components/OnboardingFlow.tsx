import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  LayoutGrid,
  ListChecks,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  GoalCategory,
  InterviewDraftGoal,
  LayoutId,
  PaletteId,
  QuarterId,
} from '../types';
import {
  GOAL_CATEGORIES,
  PALETTE_OPTIONS,
  THROW_OFF_OPTIONS,
  formatBrandName,
} from '../lib/constants';

export interface OnboardingResult {
  name: string;
  goals: InterviewDraftGoal[];
  startingPoint: string;
  weeklyHours: number;
  weekdayHours: number;
  weekendHours: number;
  throwOffs: string[];
  palette: PaletteId;
  layout: LayoutId;
  currency: string;
  monthlyBudget: number;
}

interface EditableGoalDraft {
  localId: string;
  title: string;
  category: GoalCategory;
  target: string;
  startingPoint: string;
  deadline: string;
  weeklyHoursText: string;
  priority: 'high' | 'medium' | 'low';
  postponed: boolean;
  postponeQuarter: QuarterId;
}

interface OnboardingFlowProps {
  initialName: string;
  initialPalette: PaletteId;
  initialLayout: LayoutId;
  onPreviewPalette: (palette: PaletteId) => void;
  onComplete: (result: OnboardingResult) => Promise<void>;
  onCancel?: () => void;
}

const TOTAL_STEPS = 8;

function parsePositiveFloat(text: string): number {
  const cleaned = text.replace(/[^0-9.]/g, '');
  if (!cleaned) return 0;
  const n = parseFloat(cleaned);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function makeEmptyGoal(index = 0): EditableGoalDraft {
  return {
    localId: `g-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: '',
    category: 'Personal',
    target: '',
    startingPoint: '',
    deadline: '',
    weeklyHoursText: '',
    priority: index < 2 ? 'high' : 'medium',
    postponed: false,
    postponeQuarter: 'Q1',
  };
}

export function OnboardingFlow({
  initialName,
  initialPalette,
  initialLayout,
  onPreviewPalette,
  onComplete,
  onCancel,
}: OnboardingFlowProps) {
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  // All inputs start empty (no demo strings or pre-filled numbers) unless editing an existing profile
  const [name, setName] = useState(initialName || '');
  const [currency, setCurrency] = useState('$');
  const [monthlyBudgetText, setMonthlyBudgetText] = useState('');
  const [goals, setGoals] = useState<EditableGoalDraft[]>([makeEmptyGoal(0)]);

  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [newGoalCategory, setNewGoalCategory] = useState<GoalCategory>('Academics');
  const [newGoalTarget, setNewGoalTarget] = useState('');
  const [newGoalHoursText, setNewGoalHoursText] = useState('');

  const [startingPoint, setStartingPoint] = useState('');
  const [weeklyHoursText, setWeeklyHoursText] = useState('');
  const [weekdayHoursText, setWeekdayHoursText] = useState('');
  const [weekendHoursText, setWeekendHoursText] = useState('');

  const [throwOffs, setThrowOffs] = useState<string[]>([]);
  const [customThrowOff, setCustomThrowOff] = useState('');

  const [palette, setPalette] = useState<PaletteId>(initialPalette);
  const [layout, setLayout] = useState<LayoutId>(initialLayout);

  const weeklyHoursNum = parsePositiveFloat(weeklyHoursText);
  const weekdayHoursNum = parsePositiveFloat(weekdayHoursText);
  const weekendHoursNum = parsePositiveFloat(weekendHoursText);
  const effectiveWeeklyHours =
    weeklyHoursNum > 0
      ? weeklyHoursNum
      : weekdayHoursNum + weekendHoursNum > 0
        ? weekdayHoursNum + weekendHoursNum
        : 0;

  const activeHoursNeeded = goals
    .filter((g) => !g.postponed && g.title.trim().length > 0)
    .reduce((sum, g) => sum + parsePositiveFloat(g.weeklyHoursText), 0);

  const hasCapacityComparison = effectiveWeeklyHours > 0 && activeHoursNeeded > 0;
  const isOverbooked = hasCapacityComparison && activeHoursNeeded > effectiveWeeklyHours;
  const overflowHours = Math.max(0, activeHoursNeeded - effectiveWeeklyHours);

  const addGoal = () => {
    const title = newGoalTitle.trim();
    if (!title) {
      setGoals((prev) => [...prev, makeEmptyGoal(prev.length)]);
      return;
    }
    setGoals((prev) => [
      ...prev,
      {
        localId: `g-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title,
        category: newGoalCategory,
        target: newGoalTarget.trim(),
        startingPoint: '',
        deadline: '',
        weeklyHoursText: newGoalHoursText,
        priority: prev.length < 2 ? 'high' : 'medium',
        postponed: false,
        postponeQuarter: 'Q1',
      },
    ]);
    setNewGoalTitle('');
    setNewGoalTarget('');
    setNewGoalHoursText('');
  };

  const removeGoal = (localId: string) => {
    setGoals((prev) => (prev.length > 1 ? prev.filter((g) => g.localId !== localId) : prev));
  };

  const updateGoal = (localId: string, patch: Partial<EditableGoalDraft>) => {
    setGoals((prev) => prev.map((g) => (g.localId === localId ? { ...g, ...patch } : g)));
  };

  const toggleThrowOff = (item: string) => {
    setThrowOffs((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : prev.length < 12 ? [...prev, item] : prev,
    );
  };

  const addCustomThrowOff = () => {
    const trimmed = customThrowOff.trim();
    if (!trimmed || throwOffs.includes(trimmed) || throwOffs.length >= 12) return;
    setThrowOffs((prev) => [...prev, trimmed]);
    setCustomThrowOff('');
  };

  const handlePaletteSelect = (id: PaletteId) => {
    setPalette(id);
    onPreviewPalette(id);
  };

  const validGoals = goals.filter((g) => g.title.trim().length > 0);
  const canAdvance = () => {
    if (step === 0) return name.trim().length > 0 && validGoals.length > 0;
    return true;
  };

  const handleFinish = async () => {
    setSubmitting(true);
    try {
      const preparedGoals: InterviewDraftGoal[] = validGoals.map((g) => ({
        localId: g.localId,
        title: g.title.trim(),
        category: g.category,
        target: g.target.trim() || `Make steady progress on ${g.title.trim()}`,
        startingPoint: g.startingPoint.trim(),
        deadline: g.deadline,
        weeklyHours: Math.max(0.25, parsePositiveFloat(g.weeklyHoursText) || 1),
        priority: g.priority,
        postponed: g.postponed,
        postponeQuarter: g.postponeQuarter,
      }));

      const finalWeekly =
        effectiveWeeklyHours > 0
          ? effectiveWeeklyHours
          : Math.max(1, Math.round(activeHoursNeeded) || 1);

      await onComplete({
        name: name.trim(),
        goals: preparedGoals,
        startingPoint: startingPoint.trim(),
        weeklyHours: finalWeekly,
        weekdayHours: weekdayHoursNum,
        weekendHours: weekendHoursNum,
        throwOffs,
        palette,
        layout,
        currency: currency.trim() || '$',
        monthlyBudget: parsePositiveFloat(monthlyBudgetText),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const progressPct = Math.round(((step + 1) / TOTAL_STEPS) * 100);

  return (
    <div className="min-h-screen paper-grid flex flex-col">
      {/* Top Progress Header */}
      <header className="w-full max-w-3xl mx-auto px-5 pt-6 pb-3 flex items-center justify-between gap-4">
        <span className="font-editorial italic text-lg font-semibold text-[var(--primary)] whitespace-nowrap">
          {formatBrandName(name)}
        </span>
        <div className="flex items-center gap-3 text-xs text-[var(--ink-muted)] tabular-nums">
          <span>
            Question {step + 1} of {TOTAL_STEPS}
          </span>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="text-[var(--primary)] hover:underline cursor-pointer"
            >
              Close
            </button>
          )}
        </div>
      </header>

      <div className="w-full max-w-3xl mx-auto px-5 mb-6">
        <div className="h-1.5 w-full rounded-full bg-[var(--primary-soft)] overflow-hidden">
          <div
            className="h-full rounded-full bg-[var(--primary)] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Main Question Card */}
      <main className="flex-1 w-full max-w-3xl mx-auto px-5 pb-12">
        <div className="bg-[var(--surface)] rounded-3xl border border-[var(--line)] shadow-xs p-6 sm:p-10">
          {/* Step 0: Name + What do you want to achieve */}
          {step === 0 && (
            <div className="space-y-6">
              <div>
                <p className="text-xs text-[var(--primary-muted)] mb-1">Getting started</p>
                <h1 className="font-editorial italic text-3xl sm:text-4xl text-[var(--ink)]">
                  What do you want to achieve in 2027?
                </h1>
                <p className="text-sm text-[var(--ink-muted)] mt-2">
                  Enter the name you’d like on your greeting and logo, then fill in the goals that matter most to you.
                </p>
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1.5">
                    Your greeting name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Type your name"
                    className="w-full px-4 py-3 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1.5">
                    Monthly budget ({currency})
                  </label>
                  <div className="flex gap-2">
                    <select
                      aria-label="Currency"
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value)}
                      className="px-2.5 py-3 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm"
                    >
                      <option value="$">$</option>
                      <option value="£">£</option>
                      <option value="€">€</option>
                      <option value="₦">₦</option>
                      <option value="CAD">C$</option>
                    </select>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={monthlyBudgetText}
                      onChange={(e) => setMonthlyBudgetText(e.target.value)}
                      placeholder="Amount"
                      className="w-full px-3 py-3 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
                    />
                  </div>
                </div>
              </div>

              {/* Editable goal list */}
              <div className="space-y-3">
                <p className="text-xs font-medium text-[var(--ink-muted)]">
                  Your 2027 goals ({goals.length})
                </p>
                {goals.map((g, idx) => (
                  <div
                    key={g.localId}
                    className="rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)]/60 p-4 space-y-2.5"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex-1 grid sm:grid-cols-12 gap-2.5">
                        <input
                          type="text"
                          value={g.title}
                          onChange={(e) => updateGoal(g.localId, { title: e.target.value })}
                          placeholder={`Goal ${idx + 1} title`}
                          className="sm:col-span-5 px-3 py-2.5 rounded-lg border border-[var(--line)] bg-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
                        />
                        <select
                          aria-label="Goal category"
                          value={g.category}
                          onChange={(e) =>
                            updateGoal(g.localId, { category: e.target.value as GoalCategory })
                          }
                          className="sm:col-span-3 px-2.5 py-2.5 rounded-lg border border-[var(--line)] bg-white text-xs"
                        >
                          {GOAL_CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                        <div className="sm:col-span-4 flex items-center gap-2 bg-white border border-[var(--line)] rounded-lg px-3 py-2 focus-within:ring-2 focus-within:ring-[var(--primary)]/30">
                          <span className="text-xs text-[var(--ink-muted)] whitespace-nowrap">
                            hrs/wk
                          </span>
                          <input
                            type="text"
                            inputMode="decimal"
                            value={g.weeklyHoursText}
                            onChange={(e) =>
                              updateGoal(g.localId, {
                                weeklyHoursText: e.target.value,
                              })
                            }
                            placeholder="Hours"
                            className="w-full text-sm font-mono tabular-nums text-right bg-transparent focus:outline-none"
                          />
                        </div>
                        <input
                          type="text"
                          value={g.target}
                          onChange={(e) => updateGoal(g.localId, { target: e.target.value })}
                          placeholder="Measurable target"
                          className="sm:col-span-12 px-3 py-2.5 rounded-lg border border-[var(--line)] bg-white text-xs focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
                        />
                      </div>
                      {goals.length > 1 && (
                        <button
                          type="button"
                          aria-label="Remove goal"
                          onClick={() => removeGoal(g.localId)}
                          className="p-2 text-[var(--ink-faint)] hover:text-red-600 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Add another goal */}
              <div className="border-t border-[var(--line)] pt-4 space-y-3">
                <p className="text-xs font-medium text-[var(--ink-muted)]">Add another goal</p>
                <div className="grid sm:grid-cols-12 gap-2">
                  <input
                    type="text"
                    value={newGoalTitle}
                    onChange={(e) => setNewGoalTitle(e.target.value)}
                    placeholder="New goal title"
                    className="sm:col-span-5 px-3 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
                  />
                  <select
                    aria-label="New goal category"
                    value={newGoalCategory}
                    onChange={(e) => setNewGoalCategory(e.target.value as GoalCategory)}
                    className="sm:col-span-3 px-2.5 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-xs"
                  >
                    {GOAL_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={newGoalHoursText}
                    onChange={(e) => setNewGoalHoursText(e.target.value)}
                    placeholder="hrs/wk"
                    className="sm:col-span-2 px-3 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
                  />
                  <button
                    type="button"
                    onClick={addGoal}
                    className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-3 py-2.5 rounded-xl bg-[var(--primary)] text-white text-xs font-medium hover:bg-[var(--primary-hover)] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add
                  </button>
                </div>
                <input
                  type="text"
                  value={newGoalTarget}
                  onChange={(e) => setNewGoalTarget(e.target.value)}
                  placeholder="Optional measurable target for the new goal"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--line)] bg-[var(--canvas)] text-xs focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
                />
              </div>
            </div>
          )}

          {/* Step 1: Where are you starting? */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <p className="text-xs text-[var(--primary-muted)] mb-1">Baseline check</p>
                <h1 className="font-editorial italic text-3xl sm:text-4xl text-[var(--ink)]">
                  Where are you starting from right now?
                </h1>
                <p className="text-sm text-[var(--ink-muted)] mt-2">
                  An honest starting line helps make your Q1 milestones gentle and achievable.
                </p>
              </div>

              <textarea
                rows={4}
                value={startingPoint}
                onChange={(e) => setStartingPoint(e.target.value)}
                placeholder="Write where you are right now..."
                className="w-full px-4 py-3 rounded-2xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
              />

              <div className="space-y-3">
                <p className="text-xs font-medium text-[var(--ink-muted)]">
                  Optional: note your starting line per goal
                </p>
                {validGoals.map((g) => (
                  <div key={g.localId} className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <span className="text-sm font-medium text-[var(--ink)] sm:w-56 truncate">
                      {g.title}
                    </span>
                    <input
                      type="text"
                      value={g.startingPoint}
                      onChange={(e) => updateGoal(g.localId, { startingPoint: e.target.value })}
                      placeholder="Current starting point"
                      className="flex-1 px-3.5 py-2.5 rounded-xl border border-[var(--line)] bg-[var(--surface-soft)]/50 text-xs focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Step 2: Any deadlines? */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <p className="text-xs text-[var(--primary-muted)] mb-1">Key dates</p>
                <h1 className="font-editorial italic text-3xl sm:text-4xl text-[var(--ink)]">
                  Do you have any deadlines in 2027?
                </h1>
                <p className="text-sm text-[var(--ink-muted)] mt-2">
                  Pick target dates for any goals that have one, or leave them blank.
                </p>
              </div>

              <div className="space-y-3">
                {validGoals.map((g) => (
                  <div
                    key={g.localId}
                    className="rounded-2xl border border-[var(--line)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[var(--ink)]">{g.title}</p>
                      <p className="text-xs text-[var(--ink-muted)]">
                        {g.category}
                        {g.target ? ` · ${g.target}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <CalendarDays className="w-4 h-4 text-[var(--primary)]" />
                      <input
                        type="date"
                        value={g.deadline}
                        onChange={(e) => updateGoal(g.localId, { deadline: e.target.value })}
                        className="px-3 py-2 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-xs font-mono tabular-nums"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Step 3: How much time do you actually have each week? */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <p className="text-xs text-[var(--primary-muted)] mb-1">Time reality</p>
                <h1 className="font-editorial italic text-3xl sm:text-4xl text-[var(--ink)]">
                  How much time do you actually have each week?
                </h1>
                <p className="text-sm text-[var(--ink-muted)] mt-2">
                  Type the hours you genuinely have outside classes, work, and rest.
                </p>
              </div>

              <div className="rounded-2xl bg-[var(--surface-soft)] p-6 text-center">
                <label className="block text-xs text-[var(--ink-muted)] mb-2">
                  Total focused hours per week
                </label>
                <div className="inline-flex items-baseline justify-center gap-2">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={weeklyHoursText}
                    onChange={(e) => setWeeklyHoursText(e.target.value)}
                    placeholder="Enter hours"
                    className="w-44 text-center font-editorial italic text-4xl sm:text-5xl text-[var(--primary)] tabular-nums bg-white/80 rounded-2xl border border-[var(--line-strong)] px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30 placeholder:text-xl placeholder:text-[var(--ink-faint)]"
                  />
                  <span className="font-editorial italic text-2xl text-[var(--ink-muted)]">
                    hrs/wk
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-[var(--line)] p-4">
                  <label className="block text-xs text-[var(--ink-muted)] mb-1">
                    Weekdays (Mon–Fri)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={weekdayHoursText}
                    onChange={(e) => setWeekdayHoursText(e.target.value)}
                    placeholder="Enter hours"
                    className="w-full text-2xl font-editorial text-[var(--ink)] tabular-nums bg-transparent focus:outline-none placeholder:text-sm placeholder:font-sans placeholder:text-[var(--ink-faint)]"
                  />
                  <span className="text-xs text-[var(--ink-faint)]">hours total (optional)</span>
                </div>
                <div className="rounded-2xl border border-[var(--line)] p-4">
                  <label className="block text-xs text-[var(--ink-muted)] mb-1">
                    Weekends (Sat–Sun)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={weekendHoursText}
                    onChange={(e) => setWeekendHoursText(e.target.value)}
                    placeholder="Enter hours"
                    className="w-full text-2xl font-editorial text-[var(--ink)] tabular-nums bg-transparent focus:outline-none placeholder:text-sm placeholder:font-sans placeholder:text-[var(--ink-faint)]"
                  />
                  <span className="text-xs text-[var(--ink-faint)]">hours total (optional)</span>
                </div>
              </div>
            </div>
          )}

          {/* Step 4: What usually throws you off? */}
          {step === 4 && (
            <div className="space-y-6">
              <div>
                <p className="text-xs text-[var(--primary-muted)] mb-1">Self-compassion planning</p>
                <h1 className="font-editorial italic text-3xl sm:text-4xl text-[var(--ink)]">
                  What usually throws you off?
                </h1>
                <p className="text-sm text-[var(--ink-muted)] mt-2">
                  Pick any that apply or write your own. I’ll tailor your fallback days and Weekly Wrap encouragement notes around these.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-2.5">
                {THROW_OFF_OPTIONS.map((item) => {
                  const selected = throwOffs.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleThrowOff(item)}
                      className={`px-4 py-3 rounded-2xl border text-left text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        selected
                          ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)] font-medium'
                          : 'border-[var(--line)] bg-[var(--canvas)] text-[var(--ink)] hover:bg-[var(--surface-soft)]'
                      }`}
                    >
                      <span>{item}</span>
                      {selected && <Check className="w-4 h-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {throwOffs.filter((t) => !THROW_OFF_OPTIONS.includes(t)).length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {throwOffs
                    .filter((t) => !THROW_OFF_OPTIONS.includes(t))
                    .map((custom) => (
                      <button
                        key={custom}
                        type="button"
                        onClick={() => toggleThrowOff(custom)}
                        className="px-3 py-1.5 rounded-full bg-[var(--primary-soft)] text-[var(--primary)] text-xs font-medium cursor-pointer"
                      >
                        {custom} ×
                      </button>
                    ))}
                </div>
              )}

              <div className="flex gap-2">
                <input
                  type="text"
                  value={customThrowOff}
                  onChange={(e) => setCustomThrowOff(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCustomThrowOff())}
                  placeholder="Write your own..."
                  className="flex-1 px-4 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
                />
                <button
                  type="button"
                  onClick={addCustomThrowOff}
                  className="px-4 py-2.5 rounded-xl bg-[var(--surface-soft)] text-[var(--primary)] text-sm font-medium hover:bg-[var(--primary-soft)] cursor-pointer"
                >
                  Add
                </button>
              </div>
            </div>
          )}

          {/* Step 5: Pick a colour palette */}
          {step === 5 && (
            <div className="space-y-6">
              <div>
                <p className="text-xs text-[var(--primary-muted)] mb-1">Aesthetic</p>
                <h1 className="font-editorial italic text-3xl sm:text-4xl text-[var(--ink)]">
                  Pick your colour palette
                </h1>
                <p className="text-sm text-[var(--ink-muted)] mt-2">
                  Tap any palette to preview it live across your stationery canvas. You can switch anytime later.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                {PALETTE_OPTIONS.map((opt) => {
                  const active = palette === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handlePaletteSelect(opt.id)}
                      className={`p-5 rounded-2xl border text-left transition-all cursor-pointer ${
                        active
                          ? 'border-[var(--primary)] ring-2 ring-[var(--primary)]/20 bg-[var(--surface-soft)]/50'
                          : 'border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-soft)]/40'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-4">
                        {opt.swatches.map((hex) => (
                          <span
                            key={hex}
                            className="w-8 h-8 rounded-full border border-black/10"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-sm text-[var(--ink)]">{opt.name}</p>
                          <p className="text-xs text-[var(--ink-muted)] mt-0.5">{opt.subtitle}</p>
                        </div>
                        {active && <Check className="w-5 h-5 text-[var(--primary)] shrink-0" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Step 6: Layout choice */}
          {step === 6 && (
            <div className="space-y-6">
              <div>
                <p className="text-xs text-[var(--primary-muted)] mb-1">Workspace style</p>
                <h1 className="font-editorial italic text-3xl sm:text-4xl text-[var(--ink)]">
                  Which layout feels most like you?
                </h1>
                <p className="text-sm text-[var(--ink-muted)] mt-2">
                  Choose visual folder cards for an editorial moodboard feel, or a structured planner list.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setLayout('cards')}
                  className={`p-5 rounded-2xl border text-left transition-all cursor-pointer ${
                    layout === 'cards'
                      ? 'border-[var(--primary)] ring-2 ring-[var(--primary)]/20 bg-[var(--primary-soft)]/35'
                      : 'border-[var(--line)] hover:bg-[var(--surface-soft)]/50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-4">
                    <LayoutGrid className="w-6 h-6 text-[var(--primary)]" />
                    {layout === 'cards' && <Check className="w-5 h-5 text-[var(--primary)]" />}
                  </div>
                  <div className="grid grid-cols-2 gap-2 mb-4">
                    <div className="h-10 rounded-lg bg-[var(--primary-soft)]" />
                    <div className="h-10 rounded-lg bg-[var(--primary)]/25" />
                    <div className="h-10 rounded-lg bg-[var(--surface-soft)]" />
                    <div className="h-10 rounded-lg bg-[var(--primary-soft)]/70" />
                  </div>
                  <p className="font-semibold text-sm text-[var(--ink)]">Visual goal cards</p>
                  <p className="text-xs text-[var(--ink-muted)] mt-1">
                    Tactile patterned folder covers with progress bars and roomy quarterly milestones.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setLayout('planner')}
                  className={`p-5 rounded-2xl border text-left transition-all cursor-pointer ${
                    layout === 'planner'
                      ? 'border-[var(--primary)] ring-2 ring-[var(--primary)]/20 bg-[var(--primary-soft)]/35'
                      : 'border-[var(--line)] hover:bg-[var(--surface-soft)]/50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-4">
                    <ListChecks className="w-6 h-6 text-[var(--primary)]" />
                    {layout === 'planner' && <Check className="w-5 h-5 text-[var(--primary)]" />}
                  </div>
                  <div className="space-y-2 mb-4">
                    <div className="h-5 rounded-md bg-[var(--primary-soft)]" />
                    <div className="h-5 rounded-md bg-[var(--surface-soft)]" />
                    <div className="h-5 rounded-md bg-[var(--primary-soft)]/70" />
                  </div>
                  <p className="font-semibold text-sm text-[var(--ink)]">Planner-style view</p>
                  <p className="text-xs text-[var(--ink-muted)] mt-1">
                    Ruled notebook rows with checkboxes, inline time estimates, and crisp weekly columns.
                  </p>
                </button>
              </div>
            </div>
          )}

          {/* Step 7: Capacity Reality Check before building! */}
          {step === 7 && (
            <div className="space-y-6">
              <div>
                <p className="text-xs text-[var(--primary-muted)] mb-1">Before we build your dashboard</p>
                <h1 className="font-editorial italic text-3xl sm:text-4xl text-[var(--ink)]">
                  {isOverbooked
                    ? 'Let’s make your 2027 plan actually fit your week'
                    : 'Ready to build your 2027 dashboard'}
                </h1>
                {hasCapacityComparison ? (
                  <p className="text-sm text-[var(--ink-muted)] mt-2">
                    Active Q1 goals need{' '}
                    <strong className="font-mono tabular-nums text-[var(--ink)]">
                      {activeHoursNeeded.toFixed(1)} hrs/wk
                    </strong>{' '}
                    out of your{' '}
                    <strong className="font-mono tabular-nums text-[var(--ink)]">
                      {effectiveWeeklyHours} hrs/wk
                    </strong>{' '}
                    available.
                  </p>
                ) : (
                  <p className="text-sm text-[var(--ink-muted)] mt-2">
                    Review your goals and choose which quarter you’d like to start each one.
                  </p>
                )}
              </div>

              {isOverbooked && (
                <div className="rounded-2xl bg-[var(--primary-soft)]/70 border border-[var(--primary)]/20 p-4 flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-[var(--primary)] shrink-0 mt-0.5" />
                  <div className="text-xs sm:text-sm text-[var(--ink)] leading-relaxed">
                    You’re over by{' '}
                    <strong className="font-mono tabular-nums">{overflowHours.toFixed(1)} hrs/week</strong>.
                    Postpone one or two goals to Q2–Q4 below so your first four weeks feel calm and doable.
                  </div>
                </div>
              )}

              {hasCapacityComparison && (
                <div className="w-full h-3 rounded-full bg-[var(--surface-soft)] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, (activeHoursNeeded / effectiveWeeklyHours) * 100)}%`,
                      backgroundColor: isOverbooked ? '#b91c1c' : 'var(--primary)',
                    }}
                  />
                </div>
              )}

              <div className="space-y-3">
                {validGoals.map((g) => {
                  const hrs = parsePositiveFloat(g.weeklyHoursText);
                  return (
                    <div
                      key={g.localId}
                      className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                        g.postponed
                          ? 'border-[var(--line)] bg-[var(--surface-soft)]/40 opacity-75'
                          : 'border-[var(--line-strong)] bg-white'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[var(--ink)] truncate">{g.title}</p>
                        <p className="text-xs text-[var(--ink-muted)] tabular-nums">
                          {g.category}
                          {hrs > 0 ? ` · ${hrs} hrs/wk` : ''}
                          {g.deadline ? ` · ${g.deadline}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <select
                          aria-label={`Schedule quarter for ${g.title}`}
                          value={g.postponed ? g.postponeQuarter : 'Q1'}
                          onChange={(e) => {
                            const val = e.target.value as QuarterId;
                            updateGoal(g.localId, {
                              postponed: val !== 'Q1',
                              postponeQuarter: val,
                            });
                          }}
                          className="px-3 py-2 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-xs font-medium"
                        >
                          <option value="Q1">Focus now (Q1)</option>
                          <option value="Q2">Postpone to Q2</option>
                          <option value="Q3">Postpone to Q3</option>
                          <option value="Q4">Postpone to Q4</option>
                        </select>
                      </div>
                    </div>
                  );
                })}
              </div>

              <p className="text-xs text-[var(--ink-muted)]">
                We’ll create three connected sections: <strong>My 2027 Goals</strong> (with Q1–Q4 milestones), <strong>My First Four Weeks</strong>, and <strong>This Week</strong> (including a 10-minute busy-day fallback).
              </p>
            </div>
          )}

          {/* Footer Navigation */}
          <div className="mt-10 pt-6 border-t border-[var(--line)] flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              disabled={step === 0 || submitting}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-sm text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-soft)] transition-colors disabled:opacity-40 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>

            {step < TOTAL_STEPS - 1 ? (
              <button
                type="button"
                disabled={!canAdvance()}
                onClick={() => setStep((s) => Math.min(TOTAL_STEPS - 1, s + 1))}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[var(--primary)] text-white text-sm font-medium hover:bg-[var(--primary-hover)] transition-colors cursor-pointer disabled:opacity-50"
              >
                Next question
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={handleFinish}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[var(--primary)] text-white text-sm font-medium hover:bg-[var(--primary-hover)] transition-colors cursor-pointer shadow-sm disabled:opacity-60"
              >
                {submitting ? 'Creating your planner...' : 'Build my 2027 dashboard'}
                <Check className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
