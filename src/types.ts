export type PaletteId =
  | 'burgundy-blush'
  | 'rosewater-espresso'
  | 'plum-champagne'
  | 'cherry-cream';

export type LayoutId = 'cards' | 'planner';

export type GoalCategory =
  | 'Career'
  | 'Academics'
  | 'Finances'
  | 'Health'
  | 'Personal'
  | 'Creative';

export type PriorityLevel = 'high' | 'medium' | 'low';
export type QuarterId = 'Q1' | 'Q2' | 'Q3' | 'Q4';
export type CoverKey = 'hearts' | 'burgundy' | 'leopard' | 'zebra' | 'polka' | 'floral';

export type TaskScope = 'this_week' | 'four_weeks' | 'daily';

export type TransactionType = 'expense' | 'income';
export type PlanItemKind = 'bill' | 'savings';
export type AssignmentKind = 'assignment' | 'exam' | 'quiz' | 'project';

export type ActiveTab =
  | 'home'
  | 'planner'
  | 'goals'
  | 'expenses'
  | 'academics'
  | 'wrapped';

export interface UserProfile {
  ownerId: string;
  name: string;
  onboardingCompleted: boolean;
  palette: PaletteId;
  layout: LayoutId;
  weeklyHours: number;
  weekdayHours: number;
  weekendHours: number;
  startingPoint: string;
  throwOffs: string[];
  currency: string;
  monthlyBudget: number;
  lastActiveDate: string;
  currentWeekKey: string;
  weekNumber: number;
  dailyWater: number;
  waterGoal: number;
  streakCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Goal {
  id: string;
  ownerId: string;
  title: string;
  category: GoalCategory;
  target: string;
  startingPoint: string;
  priority: PriorityLevel;
  weeklyHours: number;
  deadline: string;
  postponed: boolean;
  postponeQuarter: QuarterId;
  q1: string;
  q1Done: boolean;
  q2: string;
  q2Done: boolean;
  q3: string;
  q3Done: boolean;
  q4: string;
  q4Done: boolean;
  coverKey: CoverKey;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Task {
  id: string;
  ownerId: string;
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
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Transaction {
  id: string;
  ownerId: string;
  title: string;
  type: TransactionType;
  amount: number;
  category: string;
  date: string;
  monthKey: string;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FinancialPlanItem {
  id: string;
  ownerId: string;
  kind: PlanItemKind;
  title: string;
  amount: number;
  targetAmount: number;
  dueDate: string;
  paid: boolean;
  category: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Course {
  id: string;
  ownerId: string;
  code: string;
  name: string;
  credits: number;
  currentGrade: number;
  targetGrade: number;
  instructor: string;
  studyHours: number;
  targetWeeklyHours: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Assignment {
  id: string;
  ownerId: string;
  courseId: string;
  courseName: string;
  title: string;
  kind: AssignmentKind;
  dueDate: string;
  weight: number;
  completed: boolean;
  score: string;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WeeklyWrap {
  id: string;
  ownerId: string;
  weekKey: string;
  achievedCount: number;
  missedCount: number;
  achievedTitles: string[];
  missedTitles: string[];
  studyHours: number;
  spentTotal: number;
  encouragementNote: string;
  reflectionNote: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DailyLog {
  id: string;
  ownerId: string;
  dateKey: string;
  waterCups: number;
  waterGoal: number;
  completedCount: number;
  fallbackDone: boolean;
  note: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InterviewDraftGoal {
  localId: string;
  title: string;
  category: GoalCategory;
  target: string;
  startingPoint: string;
  deadline: string;
  weeklyHours: number;
  priority: PriorityLevel;
  postponed: boolean;
  postponeQuarter: QuarterId;
}
