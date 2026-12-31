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
  clampNum,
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

interface OnboardingFlowProps {
  initialName: string;
  initialPalette: PaletteId;
  initialLayout: LayoutId;
  onPreviewPalette: (palette: PaletteId) => void;
  onComplete: (result: OnboardingResult) => Promise<void>;
  onCancel?: () => void;
}

const TOTAL_STEPS = 8;

const GOAL_SUGGESTIONS: Array<{ title: string; category: GoalCategory; target: string; hours: number }> = [
  { title: 'Boost my GPA & stay ahead of exams', category: 'Academics', target: '3.7+ GPA & zero missed deadlines', hours: 5 },
  { title: 'Build a personal emergency fund', category: 'Finances', target: 'Save $2,000 by December 2027', hours: 1 },
  { title: 'Consistent gentle fitness routine', category: 'Health', target: 'Move 3x every week all year', hours: 3 },
  { title: 'Launch my portfolio or side project', category: 'Career', target: 'Publish 4 polished case studies', hours: 4 },
  { title: 'Read more for fun & calm nights', category: 'Personal', target: 'Finish 12 books in 2027', hours: 2 },
  { title: 'Grow a creative habit', category: 'Creative', target: 'Share 1 piece each month', hours: 2 },
];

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

  const [name, setName] = useState(initialName || '');
  const [currency, setCurrency] = useState('$');
  const [monthlyBudget, setMonthlyBudget] = useState(800);
  const [goals, setGoals] = useState<InterviewDraftGoal[]>([
    {
      localId: 'g-1',
      title: 'Stay consistent with my top 2027 priority',
      category: 'Personal',
      target: 'Show up 3 times a week with a calm system',
      startingPoint: '',
      deadline: '2027-06-30',
      weeklyHours: 3,
      priority: 'high',
      postponed: false,
      postponeQuarter: 'Q1',
    },
  ]);

  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [newGoalCategory, setNewGoalCategory] = useState<GoalCategory>('Academics');
  const [newGoalTarget, setNewGoalTarget] = useState('');
  const [newGoalHours, setNewGoalHours] = useState(3);

  const [startingPoint, setStartingPoint] = useState('');
  const [weeklyHours, setWeeklyHours] = useState(8);
  const [weekdayHours, setWeekdayHours] = useState(5);
  const [weekendHours, setWeekendHours] = useState(3);

  const [throwOffs, setThrowOffs] = useState<string[]>(['Low energy & burnout']);
  const [customThrowOff, setCustomThrowOff] = useState('');

  const [palette, setPalette] = useState<PaletteId>(initialPalette);
  const [layout, setLayout] = useState<LayoutId>(initialLayout);

  const activeHoursNeeded = goals
    .filter((g) => !g.postponed)
    .reduce((sum, g) => sum + Number(g.weeklyHours || 0), 0);
  const isOverbooked = activeHoursNeeded > weeklyHours;
  const overflowHours = Math.max(0, activeHoursNeeded - weeklyHours);

  const addGoal = (preset?: { title: string; category: GoalCategory; target: string; hours: number }) => {
    const title = (preset ? preset.title : newGoalTitle).trim();
    if (!title) return;
    const category = preset ? preset.category : newGoalCategory;
    const target = (preset ? preset.target : newGoalTarget).trim() || `Complete measurable milestone for ${title}`;
    const hours = clampNum(preset ? preset.hours : newGoalHours, 0.5, 25, 2);

    setGoals((prev) => [
      ...prev,
      {
        localId: `g-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title,
        category,
        target,
        startingPoint: '',
        deadline: '2027-12-31',
        weeklyHours: hours,
        priority: prev.length < 2 ? 'high' : 'medium',
        postponed: false,
        postponeQuarter: 'Q1',
      },
    ]);
    if (!preset) {
      setNewGoalTitle('');
      setNewGoalTarget('');
      setNewGoalHours(3);
    }
  };

  const removeGoal = (localId: string) => {
    setGoals((prev) => (prev.length > 1 ? prev.filter((g) => g.localId !== localId) : prev));
  };

  const updateGoal = (localId: string, patch: Partial<InterviewDraftGoal>) => {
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

  const handleWeeklyChange = (val: number) => {
    setWeeklyHours(val);
    const wd = Math.round(val * 0.625);
    setWeekdayHours(wd);
    setWeekendHours(Math.max(0, val - wd));
  };

  const canAdvance = () => {
    if (step === 0) return name.trim().length >= 1 && goals.length >= 1;
    return true;
  };

  const handleFinish = async () => {
    setSubmitting(true);
    try {
      await onComplete({
        name: name.trim() || 'Vanessa',
        goals,
        startingPoint: startingPoint.trim(),
        weeklyHours,
        weekdayHours,
        weekendHours,
        throwOffs,
        palette,
        layout,
        currency: currency.trim() || '$',
        monthlyBudget: clampNum(monthlyBudget, 0, 10000000, 800),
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
                <p className="text-xs text-[var(--primary-muted)] mb-1">Welcome home</p>
                <h1 className="font-editorial italic text-3xl sm:text-4xl text-[var(--ink)]">
                  What do you want to achieve in 2027?
                </h1>
                <p className="text-sm text-[var(--ink-muted)] mt-2">
                  First, tell me what to call you on your daily greeting, then add the goals that matter most.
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
                    placeholder="Vanessa"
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
                      type="number"
                      min={0}
                      value={monthlyBudget}
                      onChange={(e) => setMonthlyBudget(Number(e.target.value))}
                      className="w-full px-3 py-3 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm font-mono tabular-nums"
                    />
                  </div>
                </div>
              </div>

              {/* Active goal list */}
              <div className="space-y-3">
                <p className="text-xs font-medium text-[var(--ink-muted)]">
                  Your 2027 goals ({goals.length})
                </p>
                {goals.map((g) => (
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
                          placeholder="Goal title"
                          className="sm:col-span-5 px-3 py-2 rounded-lg border border-[var(--line)] bg-white text-sm font-medium"
                        />
                        <select
                          aria-label="Goal category"
                          value={g.category}
                          onChange={(e) =>
                            updateGoal(g.localId, { category: e.target.value as GoalCategory })
                          }
                          className="sm:col-span-3 px-2.5 py-2 rounded-lg border border-[var(--line)] bg-white text-xs"
                        >
                          {GOAL_CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                        <div className="sm:col-span-4 flex items-center gap-2 bg-white border border-[var(--line)] rounded-lg px-3 py-1.5">
                          <span className="text-xs text-[var(--ink-muted)] whitespace-nowrap">
                            hrs/wk
                          </span>
                          <input
                            type="number"
                            min={0.5}
                            max={25}
                            step={0.5}
                            value={g.weeklyHours}
                            onChange={(e) =>
                              updateGoal(g.localId, {
                                weeklyHours: clampNum(Number(e.target.value), 0.5, 25, 2),
                              })
                            }
                            className="w-full text-sm font-mono tabular-nums text-right focus:outline-none"
                          />
                        </div>
                        <input
                          type="text"
                          value={g.target}
                          onChange={(e) => updateGoal(g.localId, { target: e.target.value })}
                          placeholder="Measurable target (e.g., Save $2,000 or 3.8 GPA)"
                          className="sm:col-span-12 px-3 py-2 rounded-lg border border-[var(--line)] bg-white text-xs"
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
                    className="sm:col-span-5 px-3 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm"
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
                    type="number"
                    min={0.5}
                    max={25}
                    step={0.5}
                    value={newGoalHours}
                    onChange={(e) => setNewGoalHours(Number(e.target.value))}
                    placeholder="hrs/wk"
                    className="sm:col-span-2 px-3 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm font-mono tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => addGoal()}
                    className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-3 py-2.5 rounded-xl bg-[var(--primary)] text-white text-xs font-medium hover:bg-[var(--primary-hover)] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add
                  </button>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {GOAL_SUGGESTIONS.slice(0, 4).map((s) => (
                    <button
                      key={s.title}
                      type="button"
                      onClick={() => addGoal(s)}
                      className="text-xs px-3 py-1.5 rounded-full border border-[var(--line)] text-[var(--ink-muted)] hover:bg-[var(--primary-soft)] hover:text-[var(--primary)] transition-colors cursor-pointer"
                    >
                      + {s.category}: {s.title.split('&')[0].trim()}
                    </button>
                  ))}
                </div>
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
                rows={3}
                value={startingPoint}
                onChange={(e) => setStartingPoint(e.target.value)}
                placeholder="e.g., Just finished exams, saving from scratch, feeling a little behind on routines but excited for a fresh start..."
                className="w-full px-4 py-3 rounded-2xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
              />

              <div className="space-y-3">
                <p className="text-xs font-medium text-[var(--ink-muted)]">
                  Optional: note your starting line per goal
                </p>
                {goals.map((g) => (
                  <div key={g.localId} className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <span className="text-sm font-medium text-[var(--ink)] sm:w-56 truncate">
                      {g.title}
                    </span>
                    <input
                      type="text"
                      value={g.startingPoint}
                      onChange={(e) => updateGoal(g.localId, { startingPoint: e.target.value })}
                      placeholder="Current baseline (e.g., $200 saved, 3.2 GPA)"
                      className="flex-1 px-3.5 py-2.5 rounded-xl border border-[var(--line)] bg-[var(--surface-soft)]/50 text-xs"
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
                  Pick target dates for exams, launches, savings checkpoints, or leave them at year-end.
                </p>
              </div>

              <div className="space-y-3">
                {goals.map((g) => (
                  <div
                    key={g.localId}
                    className="rounded-2xl border border-[var(--line)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[var(--ink)]">{g.title}</p>
                      <p className="text-xs text-[var(--ink-muted)]">
                        {g.category} · {g.target}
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
                  Be kind and realistic — account for classes, work, rest, and life. We’ll check your goals against this before building.
                </p>
              </div>

              <div className="rounded-2xl bg-[var(--surface-soft)] p-6 text-center">
                <div className="font-editorial italic text-5xl text-[var(--primary)] tabular-nums">
                  {weeklyHours} hrs
                </div>
                <p className="text-xs text-[var(--ink-muted)] mt-1">
                  focused hours per week outside fixed commitments
                </p>
                <input
                  type="range"
                  min={2}
                  max={35}
                  step={1}
                  value={weeklyHours}
                  onChange={(e) => handleWeeklyChange(Number(e.target.value))}
                  className="w-full mt-5 accent-[var(--primary)]"
                />
                <div className="flex justify-between text-xs text-[var(--ink-faint)] mt-1 tabular-nums">
                  <span>2 hrs (gentle)</span>
                  <span>12 hrs (steady)</span>
                  <span>35 hrs (intense)</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-2xl border border-[var(--line)] p-4">
                  <label className="text-xs text-[var(--ink-muted)]">Weekdays (Mon–Fri)</label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={weekdayHours}
                    onChange={(e) => setWeekdayHours(Number(e.target.value))}
                    className="mt-1 w-full text-2xl font-editorial text-[var(--ink)] tabular-nums bg-transparent focus:outline-none"
                  />
                  <span className="text-xs text-[var(--ink-faint)]">hours total</span>
                </div>
                <div className="rounded-2xl border border-[var(--line)] p-4">
                  <label className="text-xs text-[var(--ink-muted)]">Weekends (Sat–Sun)</label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={weekendHours}
                    onChange={(e) => setWeekendHours(Number(e.target.value))}
                    className="mt-1 w-full text-2xl font-editorial text-[var(--ink)] tabular-nums bg-transparent focus:outline-none"
                  />
                  <span className="text-xs text-[var(--ink-faint)]">hours total</span>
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
                  Pick everything that applies. I’ll tailor your 10-minute fallback days and Weekly Wrap encouragement notes around these.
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

              <div className="flex gap-2">
                <input
                  type="text"
                  value={customThrowOff}
                  onChange={(e) => setCustomThrowOff(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCustomThrowOff())}
                  placeholder="Add something else..."
                  className="flex-1 px-4 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm"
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
                    : 'Your 2027 plan fits your week beautifully'}
                </h1>
                <p className="text-sm text-[var(--ink-muted)] mt-2">
                  Active Q1 goals need{' '}
                  <strong className="font-mono tabular-nums text-[var(--ink)]">
                    {activeHoursNeeded.toFixed(1)} hrs/wk
                  </strong>{' '}
                  out of your{' '}
                  <strong className="font-mono tabular-nums text-[var(--ink)]">
                    {weeklyHours} hrs/wk
                  </strong>{' '}
                  available.
                </p>
              </div>

              {isOverbooked && (
                <div className="rounded-2xl bg-[var(--primary-soft)]/70 border border-[var(--primary)]/20 p-4 flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-[var(--primary)] shrink-0 mt-0.5" />
                  <div className="text-xs sm:text-sm text-[var(--ink)] leading-relaxed">
                    You’re over by{' '}
                    <strong className="font-mono tabular-nums">{overflowHours.toFixed(1)} hrs/week</strong>.
                    Postpone one or two goals to Q2–Q4 below (or bump your weekly hours) so your first four weeks feel calm and doable — not overwhelming.
                  </div>
                </div>
              )}

              <div className="w-full h-3 rounded-full bg-[var(--surface-soft)] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.min(100, (activeHoursNeeded / Math.max(1, weeklyHours)) * 100)}%`,
                    backgroundColor: isOverbooked ? '#b91c1c' : 'var(--primary)',
                  }}
                />
              </div>

              <div className="space-y-3">
                {goals.map((g) => (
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
                        {g.category} · {g.weeklyHours} hrs/wk · {g.deadline || 'Year-end 2027'}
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
                ))}
              </div>

              <p className="text-xs text-[var(--ink-muted)]">
                I’ll create three connected sections: <strong>My 2027 Goals</strong> (with Q1–Q4 milestones), <strong>My First Four Weeks</strong> (scaled to {weeklyHours}h/wk), and <strong>This Week</strong> (including your 10-minute busy-day fallback).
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
                {submitting ? 'Creating my planner...' : 'Build my 2027 dashboard'}
                <Check className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
