import {
  GoalCategory,
  InterviewDraftGoal,
  TaskScope,
} from '../types';
import {
  CATEGORY_COVER,
  clampNum,
  clampStr,
  getTodayKey,
  getWeekKey,
} from './constants';

export interface GeneratedGoalDraft {
  title: string;
  category: GoalCategory;
  target: string;
  startingPoint: string;
  priority: 'high' | 'medium' | 'low';
  weeklyHours: number;
  deadline: string;
  postponed: boolean;
  postponeQuarter: 'Q1' | 'Q2' | 'Q3' | 'Q4';
  q1: string;
  q1Done: boolean;
  q2: string;
  q2Done: boolean;
  q3: string;
  q3Done: boolean;
  q4: string;
  q4Done: boolean;
  coverKey: 'hearts' | 'burgundy' | 'leopard' | 'zebra' | 'polka' | 'floral';
}

export interface GeneratedTaskDraft {
  title: string;
  scope: TaskScope;
  weekNumber: number;
  weekKey: string;
  dueDate: string;
  estimateMins: number;
  category: string;
  isFallback: boolean;
  completed: boolean;
  rolledOverFrom: string;
  goalId: string;
  notes: string;
}

function buildQuarterMilestones(goal: InterviewDraftGoal): {
  q1: string;
  q2: string;
  q3: string;
  q4: string;
} {
  const short = goal.title.trim();
  switch (goal.category) {
    case 'Academics':
      return {
        q1: `Build study routine & syllabus map for ${short}`,
        q2: `Complete mid-year exams / milestone checkpoints`,
        q3: `Audit weak topics & boost practice consistency`,
        q4: `Achieve final target: ${goal.target}`,
      };
    case 'Finances':
      return {
        q1: `Track every expense & automate first 25% toward ${short}`,
        q2: `Reach 50% benchmark & trim recurring leaks`,
        q3: `Hit 75% milestone & review budget buffers`,
        q4: `Complete full goal: ${goal.target}`,
      };
    case 'Health':
      return {
        q1: `Lock in gentle baseline routine (3x/week) for ${short}`,
        q2: `Build steady endurance & track energy trends`,
        q3: `Maintain rhythm through busy weeks with fallback habits`,
        q4: `Sustain target milestone: ${goal.target}`,
      };
    case 'Career':
      return {
        q1: `Clarify roadmap, portfolio pieces & weekly focus block`,
        q2: `Ship tangible proof of work & collect feedback`,
        q3: `Expand reach, applications, or measurable traction`,
        q4: `Cross finish line: ${goal.target}`,
      };
    case 'Creative':
      return {
        q1: `Collect inspiration & complete 4 small practice drafts`,
        q2: `Finish first polished piece for ${short}`,
        q3: `Establish a repeatable monthly publishing rhythm`,
        q4: `Celebrate finished milestone: ${goal.target}`,
      };
    default:
      return {
        q1: `Define simple weekly ritual for ${short}`,
        q2: `Review first 90 days & tighten what works`,
        q3: `Deepen consistency & remove common friction`,
        q4: `Fully embody target: ${goal.target}`,
      };
  }
}

export function buildGeneratedGoals(drafts: InterviewDraftGoal[]): GeneratedGoalDraft[] {
  return drafts.map((d) => {
    const milestones = buildQuarterMilestones(d);
    return {
      title: clampStr(d.title, 120) || 'My 2027 Goal',
      category: d.category,
      target: clampStr(d.target, 200) || `Make measurable progress on ${d.title}`,
      startingPoint: clampStr(d.startingPoint, 300),
      priority: d.priority,
      weeklyHours: clampNum(d.weeklyHours, 0.5, 40, 2),
      deadline: clampStr(d.deadline, 20),
      postponed: d.postponed,
      postponeQuarter: d.postponeQuarter,
      q1: clampStr(milestones.q1, 200),
      q1Done: false,
      q2: clampStr(milestones.q2, 200),
      q2Done: false,
      q3: clampStr(milestones.q3, 200),
      q3Done: false,
      q4: clampStr(milestones.q4, 200),
      q4Done: false,
      coverKey: CATEGORY_COVER[d.category] || 'hearts',
    };
  });
}

export function buildGeneratedTasks(
  goals: Array<{ id: string } & GeneratedGoalDraft>,
  weeklyHours: number,
  throwOffs: string[],
): GeneratedTaskDraft[] {
  const activeGoals = goals.filter((g) => !g.postponed);
  const chosenGoals = activeGoals.length > 0 ? activeGoals : goals.slice(0, 2);
  const today = getTodayKey();
  const weekKey = getWeekKey();
  const tasks: GeneratedTaskDraft[] = [];

  const totalBudgetMins = Math.max(120, Math.round(weeklyHours * 60));
  const perGoalWeeklyMins = Math.max(
    30,
    Math.min(180, Math.floor(totalBudgetMins / Math.max(1, chosenGoals.length))),
  );

  // This Week tasks (tickable + balanced to weeklyHours)
  chosenGoals.slice(0, 4).forEach((goal, idx) => {
    const mins = Math.min(90, Math.max(25, Math.round(perGoalWeeklyMins * 0.55)));
    tasks.push({
      title:
        idx === 0
          ? `Set up Q1 milestone checklist for "${goal.title}"`
          : `First focused session: ${goal.title}`,
      scope: 'this_week',
      weekNumber: 1,
      weekKey,
      dueDate: today,
      estimateMins: mins,
      category: goal.category,
      isFallback: false,
      completed: false,
      rolledOverFrom: '',
      goalId: goal.id,
      notes: clampStr(`Target: ${goal.target}`, 500),
    });
  });

  // Add a 10-minute busy-day fallback task personalized to their top throw-off
  const primaryGoal = chosenGoals[0];
  const topThrowOff = throwOffs[0] || '';
  const fallbackTitle = primaryGoal
    ? `10-min fallback: write 1 tiny next step for "${primaryGoal.title}"`
    : '10-min fallback: tidy workspace & pick tomorrow’s top 1 priority';

  tasks.push({
    title: clampStr(fallbackTitle, 180),
    scope: 'this_week',
    weekNumber: 1,
    weekKey,
    dueDate: today,
    estimateMins: 10,
    category: primaryGoal?.category || 'Personal',
    isFallback: true,
    completed: false,
    rolledOverFrom: '',
    goalId: primaryGoal?.id || '',
    notes: clampStr(
      topThrowOff
        ? `For busy days when "${topThrowOff.toLowerCase()}" shows up — counts as keeping your streak alive.`
        : 'Use on low-energy or busy days to protect your momentum.',
      500,
    ),
  });

  // Add daily essentials
  tasks.push({
    title: 'Check today’s budget & log any spend',
    scope: 'daily',
    weekNumber: 1,
    weekKey,
    dueDate: today,
    estimateMins: 5,
    category: 'Finances',
    isFallback: false,
    completed: false,
    rolledOverFrom: '',
    goalId: '',
    notes: 'Quick 5-minute money check-in before bed.',
  });

  // My First Four Weeks (4 weeks scaled neatly to available weeklyHours)
  const weekThemes = [
    { num: 1, label: 'Reset & Setup', action: 'Map baseline & clear friction' },
    { num: 2, label: 'Build Rhythm', action: 'First steady execution block' },
    { num: 3, label: 'Momentum Check', action: 'Deepen focus & catch up gently' },
    { num: 4, label: 'First Month Review', action: 'Measure progress & celebrate wins' },
  ];

  weekThemes.forEach((wk) => {
    const perTask = Math.max(
      20,
      Math.min(120, Math.round((totalBudgetMins * 0.85) / Math.max(2, chosenGoals.length))),
    );
    chosenGoals.slice(0, 3).forEach((goal) => {
      tasks.push({
        title: clampStr(`Week ${wk.num} · ${goal.title}: ${wk.action}`, 180),
        scope: 'four_weeks',
        weekNumber: wk.num,
        weekKey,
        dueDate: '',
        estimateMins: perTask,
        category: goal.category,
        isFallback: false,
        completed: false,
        rolledOverFrom: '',
        goalId: goal.id,
        notes: clampStr(`${wk.label} — fits your ${weeklyHours}h/week plan.`, 500),
      });
    });

    tasks.push({
      title: `Week ${wk.num} Sunday Weekly Wrap & reset`,
      scope: 'four_weeks',
      weekNumber: wk.num,
      weekKey,
      dueDate: '',
      estimateMins: 15,
      category: 'Personal',
      isFallback: true,
      completed: false,
      rolledOverFrom: '',
      goalId: '',
      notes: 'Review wins, roll over unfinished items, and read your encouragement note.',
    });
  });

  return tasks;
}

export function generateEncouragementNote(params: {
  name: string;
  achievedCount: number;
  missedCount: number;
  studyHours: number;
  throwOffs: string[];
}): string {
  const { name, achievedCount, missedCount, studyHours, throwOffs } = params;
  const total = achievedCount + missedCount;
  const ratio = total > 0 ? achievedCount / total : 0;
  const safeName = name.trim() || 'Vanessa';
  const obstacleHint = throwOffs[0]
    ? ` Remember, even when ${throwOffs[0].toLowerCase()} tries to slow you down, a 10-minute reset still counts as showing up.`
    : ' Even a gentle 10-minute fallback day keeps your promise to yourself intact.';

  if (total === 0) {
    return `${safeName}, every fresh chapter starts quietly. Add just two gentle tasks for next week and let consistency do the heavy lifting.${obstacleHint}`;
  }
  if (ratio >= 0.8) {
    return `You truly showed up for yourself this week, ${safeName}. Completing ${achievedCount} of ${total} intentions${studyHours > 0 ? ` and logging ${studyHours.toFixed(1)} study hours` : ''} proves your system is working. Take a breath, romanticize your progress, and carry this softness into next week.`;
  }
  if (ratio >= 0.5) {
    return `Solid, honest momentum, ${safeName}. You crossed off ${achievedCount} wins this week — that matters far more than perfection. Roll the remaining ${missedCount} gently into next week without guilt.${obstacleHint}`;
  }
  return `Weeks like this are not failures, ${safeName} — they are information. You still moved ${achievedCount} things forward while life was busy. Trim next week down to your top 2 priorities, lean on your 10-minute fallback, and start fresh tomorrow.${obstacleHint}`;
}
