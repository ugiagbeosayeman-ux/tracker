import { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  CalendarCheck,
  GraduationCap,
  Home,
  LogOut,
  Palette,
  Plus,
  Target,
  Wallet,
} from 'lucide-react';
import {
  ActiveTab,
  Assignment,
  Course,
  FinancialPlanItem,
  Goal,
  LayoutId,
  PaletteId,
  QuarterId,
  Task,
  Transaction,
  UserProfile,
  WeeklyWrap,
} from './types';
import {
  EXPENSE_CATEGORIES,
  GOAL_CATEGORIES,
  PALETTE_OPTIONS,
  clampNum,
  clampStr,
  formatBrandName,
  getMonthKey,
  getNextWeekKey,
  getTodayKey,
  getWeekKey,
} from './lib/constants';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
  makeDocId,
  signInWithGoogle,
  signOutUser,
  testConnection,
} from './lib/firebase';
import { DebouncedWriteQueue } from './lib/debouncer';
import { buildGeneratedGoals, buildGeneratedTasks } from './lib/planGenerator';
import { SignInScreen } from './components/SignInScreen';
import { OnboardingFlow, OnboardingResult } from './components/OnboardingFlow';
import { HomeView } from './components/HomeView';
import { GoalsView } from './components/GoalsView';
import { PlannerView } from './components/PlannerView';
import { ExpensesView } from './components/ExpensesView';
import { AcademicsView } from './components/AcademicsView';
import { WrappedView } from './components/WrappedView';
import { ModalSheet } from './components/Widgets';

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [previewPalette, setPreviewPalette] = useState<PaletteId>('burgundy-blush');
  const [retakeInterview, setRetakeInterview] = useState(false);

  const [goals, setGoals] = useState<Goal[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [planItems, setPlanItems] = useState<FinancialPlanItem[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [wraps, setWraps] = useState<WeeklyWrap[]>([]);

  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [todayWater, setTodayWater] = useState(0);
  const todayLogExistsRef = useRef(false);
  const writeQueueRef = useRef<DebouncedWriteQueue | null>(null);
  if (!writeQueueRef.current) {
    writeQueueRef.current = new DebouncedWriteQueue(1500);
  }

  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddKind, setQuickAddKind] = useState<'task' | 'expense' | 'assignment'>('task');
  const [quickTitle, setQuickTitle] = useState('');
  const [quickAmount, setQuickAmount] = useState('');
  const [quickCategory, setQuickCategory] = useState('Personal');
  const [quickDate, setQuickDate] = useState(getTodayKey());
  const [quickMins, setQuickMins] = useState(25);

  const uid = user?.uid;
  const activePalette = profile?.palette || previewPalette;
  const brandTitle =
    user && profile?.name?.trim() ? formatBrandName(profile.name) : 'Personal Tracker 2027';

  useEffect(() => {
    document.title = `${brandTitle} — Personal Vision & Life Planner`;
  }, [brandTitle]);

  // Flush any pending debounced writes if the user hides or closes the tab
  useEffect(() => {
    const queue = writeQueueRef.current;
    if (!queue) return;
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        queue.flushAll();
      }
    };
    const handleBeforeUnload = () => {
      queue.flushAll();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-palette', activePalette);
  }, [activePalette]);

  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setProfile(null);
        setProfileLoaded(false);
        setGoals([]);
        setTasks([]);
        setTransactions([]);
        setPlanItems([]);
        setCourses([]);
        setAssignments([]);
        setWraps([]);
        setTodayWater(0);
        todayLogExistsRef.current = false;
        writeQueueRef.current?.clearAll();
      }
    });
    return unsub;
  }, []);

  // Subscribe to profile + user-scoped collections once signed in
  useEffect(() => {
    if (!authReady || !uid) return;

    const profileRef = doc(db, 'users', uid);
    const unsubProfile = onSnapshot(
      profileRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as UserProfile;
          setProfile(data);
          setPreviewPalette(data.palette || 'burgundy-blush');
        } else {
          setProfile(null);
        }
        setProfileLoaded(true);
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`),
    );

    const unsubGoals = onSnapshot(
      query(collection(db, 'users', uid, 'goals'), where('ownerId', '==', uid), limit(50)),
      (snap) => {
        setGoals(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Goal, 'id'>) })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/goals`),
    );

    const unsubTasks = onSnapshot(
      query(collection(db, 'users', uid, 'tasks'), where('ownerId', '==', uid), limit(150)),
      (snap) => {
        setTasks(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Task, 'id'>) })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/tasks`),
    );

    const unsubTx = onSnapshot(
      query(
        collection(db, 'users', uid, 'transactions'),
        where('ownerId', '==', uid),
        limit(200),
      ),
      (snap) => {
        setTransactions(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Transaction, 'id'>) })),
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/transactions`),
    );

    const unsubBills = onSnapshot(
      query(collection(db, 'users', uid, 'bills'), where('ownerId', '==', uid), limit(100)),
      (snap) => {
        setPlanItems(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<FinancialPlanItem, 'id'>),
          })),
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/bills`),
    );

    const unsubCourses = onSnapshot(
      query(collection(db, 'users', uid, 'courses'), where('ownerId', '==', uid), limit(40)),
      (snap) => {
        setCourses(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Course, 'id'>) })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/courses`),
    );

    const unsubAssignments = onSnapshot(
      query(
        collection(db, 'users', uid, 'assignments'),
        where('ownerId', '==', uid),
        limit(120),
      ),
      (snap) => {
        setAssignments(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Assignment, 'id'>) })),
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/assignments`),
    );

    // Load Weekly Wraps archive once (served from IndexedDB cache on reload)
    const loadWrapsOnce = async () => {
      try {
        const snap = await getDocs(
          query(collection(db, 'users', uid, 'wraps'), where('ownerId', '==', uid), limit(60)),
        );
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<WeeklyWrap, 'id'>),
        }));
        list.sort((a, b) => b.weekKey.localeCompare(a.weekKey));
        setWraps(list);
      } catch (err) {
        console.error('Could not load wraps archive:', err);
      }
    };
    loadWrapsOnce();

    // Load today's dedicated per-day log document (/users/{uid}/logs/YYYY-MM-DD)
    const todayKey = getTodayKey();
    const loadTodayLog = async () => {
      try {
        const snap = await getDoc(doc(db, 'users', uid, 'logs', todayKey));
        if (snap.exists()) {
          todayLogExistsRef.current = true;
          const data = snap.data() as { waterCups?: number };
          setTodayWater(typeof data.waterCups === 'number' ? data.waterCups : 0);
        } else {
          todayLogExistsRef.current = false;
          setTodayWater(0);
        }
      } catch (err) {
        console.error('Could not load daily log:', err);
      }
    };
    loadTodayLog();

    return () => {
      unsubProfile();
      unsubGoals();
      unsubTasks();
      unsubTx();
      unsubBills();
      unsubCourses();
      unsubAssignments();
    };
  }, [authReady, uid]);

  // Automatic Daily Rollover when reopening on a new day
  useEffect(() => {
    if (!uid || !profile || !profile.onboardingCompleted) return;
    const today = getTodayKey();
    if (!profile.lastActiveDate || profile.lastActiveDate === today) return;

    const prevDate = profile.lastActiveDate;
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayKey = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(
      2,
      '0',
    )}-${String(yesterday.getDate()).padStart(2, '0')}`;
    const nextStreak = prevDate === yesterdayKey ? profile.streakCount + 1 : 1;

    const runDailyRollover = async () => {
      try {
        await updateDoc(doc(db, 'users', uid), {
          lastActiveDate: today,
          dailyWater: 0,
          streakCount: Math.min(3660, Math.max(0, nextStreak)),
          updatedAt: serverTimestamp(),
        });
        const staleDaily = tasks.filter(
          (t) => t.scope === 'daily' && !t.completed && t.dueDate !== today,
        );
        if (staleDaily.length > 0) {
          const batch = writeBatch(db);
          staleDaily.forEach((t) => {
            batch.update(doc(db, 'users', uid, 'tasks', t.id), {
              dueDate: today,
              rolledOverFrom: prevDate,
              updatedAt: serverTimestamp(),
            });
          });
          await batch.commit();
        }
      } catch (err) {
        console.error('Daily rollover error:', err);
      }
    };
    runDailyRollover();
  }, [uid, profile?.lastActiveDate, profile?.onboardingCompleted]);

  const withSync = async <T,>(fn: () => Promise<T>): Promise<T> => fn();

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
      if (code === 'auth/unauthorized-domain') {
        setAuthError(
          `This domain (${host}) isn't authorized for Google Sign-In yet. Add "${host}" in Firebase Console → Authentication → Settings → Authorized domains, then try again.`,
        );
      } else if (code === 'auth/popup-blocked') {
        setAuthError(
          'Your browser blocked the Google Sign-In popup. Please allow popups for this site and tap again.',
        );
      } else if (code === 'auth/popup-closed-by-user') {
        setAuthError('Sign-in popup was closed before finishing. Please try again.');
      } else if (code === 'auth/network-request-failed') {
        setAuthError('Network error while connecting to Google. Please check your connection.');
      } else {
        setAuthError(
          err instanceof Error
            ? err.message
            : 'Could not complete Google sign-in. Please allow popups and try again.',
        );
      }
    }
  };

  // Complete Onboarding Interview & Seed Personal 2027 Plan
  const handleCompleteOnboarding = async (result: OnboardingResult) => {
    if (!uid) return;
    await withSync(async () => {
      const today = getTodayKey();
      const weekKey = getWeekKey();
      const profileRef = doc(db, 'users', uid);

      const profileData = {
        ownerId: uid,
        name: clampStr(result.name, 80) || 'Vanessa',
        onboardingCompleted: true,
        palette: result.palette,
        layout: result.layout,
        weeklyHours: clampNum(result.weeklyHours, 1, 80, 8),
        weekdayHours: clampNum(result.weekdayHours, 0, 60, 5),
        weekendHours: clampNum(result.weekendHours, 0, 40, 3),
        startingPoint: clampStr(result.startingPoint, 1000),
        throwOffs: result.throwOffs.slice(0, 12).map((s) => clampStr(s, 80)),
        currency: clampStr(result.currency, 6) || '$',
        monthlyBudget: clampNum(result.monthlyBudget, 0, 10000000, 800),
        lastActiveDate: today,
        currentWeekKey: weekKey,
        weekNumber: profile?.weekNumber || 1,
        dailyWater: profile?.dailyWater || 0,
        waterGoal: 8,
        streakCount: profile?.streakCount || 1,
        updatedAt: serverTimestamp(),
      };

      try {
        if (profile) {
          const { ownerId: _ignored, ...updatePayload } = profileData;
          await updateDoc(profileRef, updatePayload);
        } else {
          await setDoc(profileRef, {
            ...profileData,
            createdAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
      }

      const generatedGoals = buildGeneratedGoals(result.goals);
      const savedGoalsWithIds: Array<{ id: string } & (typeof generatedGoals)[number]> = [];
      const batch = writeBatch(db);

      generatedGoals.forEach((g) => {
        const gId = makeDocId('goal');
        savedGoalsWithIds.push({ id: gId, ...g });
        batch.set(doc(db, 'users', uid, 'goals', gId), {
          ownerId: uid,
          ...g,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      const generatedTasks = buildGeneratedTasks(
        savedGoalsWithIds,
        result.weeklyHours,
        result.throwOffs,
      );
      generatedTasks.forEach((t) => {
        const tId = makeDocId('task');
        batch.set(doc(db, 'users', uid, 'tasks', tId), {
          ownerId: uid,
          ...t,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}/batch-init`);
      }

      setRetakeInterview(false);
      setActiveTab('home');
    });
  };

  // Profile Updates
  const updateProfileFields = async (patch: Partial<UserProfile>) => {
    if (!uid || !profile) return;
    await withSync(async () => {
      try {
        await updateDoc(doc(db, 'users', uid), {
          ...patch,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
    });
  };

  // Goals CRUD
  const handleSaveGoal = async (
    data: Omit<Goal, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => {
    if (!uid) return;
    await withSync(async () => {
      const sanitized = {
        title: clampStr(data.title, 120) || 'Untitled Goal',
        category: data.category,
        target: clampStr(data.target, 200) || 'Complete milestone',
        startingPoint: clampStr(data.startingPoint, 300),
        priority: data.priority,
        weeklyHours: clampNum(data.weeklyHours, 0.25, 60, 2),
        deadline: clampStr(data.deadline, 20),
        postponed: Boolean(data.postponed),
        postponeQuarter: data.postponeQuarter,
        q1: clampStr(data.q1, 200),
        q1Done: Boolean(data.q1Done),
        q2: clampStr(data.q2, 200),
        q2Done: Boolean(data.q2Done),
        q3: clampStr(data.q3, 200),
        q3Done: Boolean(data.q3Done),
        q4: clampStr(data.q4, 200),
        q4Done: Boolean(data.q4Done),
        coverKey: data.coverKey,
      };
      const id = existingId || makeDocId('goal');
      const path = `users/${uid}/goals/${id}`;
      try {
        if (existingId) {
          await updateDoc(doc(db, path), { ...sanitized, updatedAt: serverTimestamp() });
        } else {
          await setDoc(doc(db, path), {
            ownerId: uid,
            ...sanitized,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(
          err,
          existingId ? OperationType.UPDATE : OperationType.CREATE,
          path,
        );
      }
    });
  };

  const handleToggleMilestone = async (goal: Goal, quarter: QuarterId) => {
    if (!uid) return;
    const field =
      quarter === 'Q1'
        ? 'q1Done'
        : quarter === 'Q2'
          ? 'q2Done'
          : quarter === 'Q3'
            ? 'q3Done'
            : 'q4Done';
    const nextVal = !goal[field];
    // Optimistic UI update immediately
    setGoals((prev) =>
      prev.map((g) => (g.id === goal.id ? { ...g, [field]: nextVal } : g)),
    );
    // Debounce write by 1.5s so rapid toggles collapse into a single write
    const path = `users/${uid}/goals/${goal.id}`;
    writeQueueRef.current?.schedule(`goal:${goal.id}:${field}`, async () => {
      try {
        await updateDoc(doc(db, path), {
          [field]: nextVal,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    });
  };

  const handleDeleteGoal = async (goalId: string) => {
    if (!uid) return;
    (['q1Done', 'q2Done', 'q3Done', 'q4Done'] as const).forEach((f) =>
      writeQueueRef.current?.cancel(`goal:${goalId}:${f}`),
    );
    await withSync(async () => {
      const path = `users/${uid}/goals/${goalId}`;
      try {
        await deleteDoc(doc(db, path));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    });
  };

  // Tasks CRUD & Rollover
  const handleSaveTask = async (
    data: Omit<Task, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => {
    if (!uid) return;
    await withSync(async () => {
      const sanitized = {
        title: clampStr(data.title, 180) || 'Untitled task',
        scope: data.scope,
        weekNumber: clampNum(data.weekNumber, 1, 53, 1),
        weekKey: clampStr(data.weekKey, 20) || getWeekKey(),
        dueDate: clampStr(data.dueDate, 20),
        estimateMins: clampNum(data.estimateMins, 1, 1440, 25),
        category: clampStr(data.category, 40) || 'Personal',
        isFallback: Boolean(data.isFallback),
        completed: Boolean(data.completed),
        rolledOverFrom: clampStr(data.rolledOverFrom, 20),
        goalId: clampStr(data.goalId, 128),
        notes: clampStr(data.notes, 500),
      };
      const id = existingId || makeDocId('task');
      const path = `users/${uid}/tasks/${id}`;
      try {
        if (existingId) {
          await updateDoc(doc(db, path), { ...sanitized, updatedAt: serverTimestamp() });
        } else {
          await setDoc(doc(db, path), {
            ownerId: uid,
            ...sanitized,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(
          err,
          existingId ? OperationType.UPDATE : OperationType.CREATE,
          path,
        );
      }
    });
  };

  const handleToggleTask = async (task: Task) => {
    if (!uid) return;
    const nextCompleted = !task.completed;
    // Optimistic UI update immediately
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, completed: nextCompleted } : t)),
    );
    // Debounce write by 1.5s to stay well under the 1-write/sec limit
    const path = `users/${uid}/tasks/${task.id}`;
    writeQueueRef.current?.schedule(`task:${task.id}`, async () => {
      try {
        await updateDoc(doc(db, path), {
          completed: nextCompleted,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    });
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!uid) return;
    writeQueueRef.current?.cancel(`task:${taskId}`);
    await withSync(async () => {
      const path = `users/${uid}/tasks/${taskId}`;
      try {
        await deleteDoc(doc(db, path));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    });
  };

  const handleMoveUnfinishedNextWeek = async (): Promise<number> => {
    if (!uid || !profile) return 0;
    writeQueueRef.current?.flushAll();
    const unfinished = tasks.filter(
      (t) => (t.scope === 'this_week' || t.scope === 'daily') && !t.completed,
    );
    if (unfinished.length === 0) return 0;

    return withSync(async () => {
      const nextWeekKey = getNextWeekKey(profile.currentWeekKey || getWeekKey());
      const nextWeekNum = Math.min(53, profile.weekNumber + 1);
      const batch = writeBatch(db);
      unfinished.forEach((t) => {
        batch.update(doc(db, 'users', uid, 'tasks', t.id), {
          weekKey: nextWeekKey,
          weekNumber: nextWeekNum,
          rolledOverFrom: profile.currentWeekKey || getTodayKey(),
          updatedAt: serverTimestamp(),
        });
      });
      batch.update(doc(db, 'users', uid), {
        currentWeekKey: nextWeekKey,
        weekNumber: nextWeekNum,
        updatedAt: serverTimestamp(),
      });
      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}/rollover`);
      }
      return unfinished.length;
    });
  };

  const handlePromoteToThisWeek = async (task: Task) => {
    if (!uid || !profile) return;
    await withSync(async () => {
      const path = `users/${uid}/tasks/${task.id}`;
      try {
        await updateDoc(doc(db, path), {
          scope: 'this_week',
          weekKey: profile.currentWeekKey || getWeekKey(),
          dueDate: getTodayKey(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    });
  };

  // Transactions CRUD
  const handleSaveTransaction = async (
    data: Omit<Transaction, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => {
    if (!uid) return;
    await withSync(async () => {
      const dateStr = clampStr(data.date, 20) || getTodayKey();
      const sanitized = {
        title: clampStr(data.title, 120) || 'Entry',
        type: data.type,
        amount: clampNum(data.amount, 0.01, 10000000, 1),
        category: clampStr(data.category, 40) || 'Other',
        date: dateStr,
        monthKey: clampStr(data.monthKey || getMonthKey(dateStr), 10),
        notes: clampStr(data.notes, 300),
      };
      const id = existingId || makeDocId('tx');
      const path = `users/${uid}/transactions/${id}`;
      try {
        if (existingId) {
          await updateDoc(doc(db, path), { ...sanitized, updatedAt: serverTimestamp() });
        } else {
          await setDoc(doc(db, path), {
            ownerId: uid,
            ...sanitized,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(
          err,
          existingId ? OperationType.UPDATE : OperationType.CREATE,
          path,
        );
      }
    });
  };

  const handleDeleteTransaction = async (txId: string) => {
    if (!uid) return;
    await withSync(async () => {
      const path = `users/${uid}/transactions/${txId}`;
      try {
        await deleteDoc(doc(db, path));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    });
  };

  // Financial Plan Items (Bills & Savings Goals)
  const handleSavePlanItem = async (
    data: Omit<FinancialPlanItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => {
    if (!uid) return;
    await withSync(async () => {
      const sanitized = {
        kind: data.kind,
        title: clampStr(data.title, 120) || 'Item',
        amount: clampNum(data.amount, 0, 10000000, 0),
        targetAmount: clampNum(data.targetAmount, 0, 10000000, 0),
        dueDate: clampStr(data.dueDate, 20),
        paid: Boolean(data.paid),
        category: clampStr(data.category, 40) || 'General',
      };
      const id = existingId || makeDocId('plan');
      const path = `users/${uid}/bills/${id}`;
      try {
        if (existingId) {
          await updateDoc(doc(db, path), { ...sanitized, updatedAt: serverTimestamp() });
        } else {
          await setDoc(doc(db, path), {
            ownerId: uid,
            ...sanitized,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(
          err,
          existingId ? OperationType.UPDATE : OperationType.CREATE,
          path,
        );
      }
    });
  };

  const handleDeletePlanItem = async (itemId: string) => {
    if (!uid) return;
    await withSync(async () => {
      const path = `users/${uid}/bills/${itemId}`;
      try {
        await deleteDoc(doc(db, path));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    });
  };

  // Academics CRUD
  const handleSaveCourse = async (
    data: Omit<Course, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => {
    if (!uid) return;
    await withSync(async () => {
      const sanitized = {
        code: clampStr(data.code, 24) || 'CRS',
        name: clampStr(data.name, 120) || 'Course',
        credits: clampNum(data.credits, 0, 30, 3),
        currentGrade: clampNum(data.currentGrade, 0, 100, 85),
        targetGrade: clampNum(data.targetGrade, 0, 100, 90),
        instructor: clampStr(data.instructor, 80),
        studyHours: clampNum(data.studyHours, 0, 1000, 0),
        targetWeeklyHours: clampNum(data.targetWeeklyHours, 0, 60, 4),
      };
      const id = existingId || makeDocId('crs');
      const path = `users/${uid}/courses/${id}`;
      try {
        if (existingId) {
          await updateDoc(doc(db, path), { ...sanitized, updatedAt: serverTimestamp() });
        } else {
          await setDoc(doc(db, path), {
            ownerId: uid,
            ...sanitized,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(
          err,
          existingId ? OperationType.UPDATE : OperationType.CREATE,
          path,
        );
      }
    });
  };

  const handleDeleteCourse = async (courseId: string) => {
    if (!uid) return;
    await withSync(async () => {
      const path = `users/${uid}/courses/${courseId}`;
      try {
        await deleteDoc(doc(db, path));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    });
  };

  const handleSaveAssignment = async (
    data: Omit<Assignment, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => {
    if (!uid) return;
    await withSync(async () => {
      const sanitized = {
        courseId: clampStr(data.courseId, 128),
        courseName: clampStr(data.courseName, 80),
        title: clampStr(data.title, 140) || 'Assignment',
        kind: data.kind,
        dueDate: clampStr(data.dueDate, 20),
        weight: clampNum(data.weight, 0, 100, 10),
        completed: Boolean(data.completed),
        score: clampStr(data.score, 20),
        notes: clampStr(data.notes, 400),
      };
      const id = existingId || makeDocId('asg');
      const path = `users/${uid}/assignments/${id}`;
      try {
        if (existingId) {
          await updateDoc(doc(db, path), { ...sanitized, updatedAt: serverTimestamp() });
        } else {
          await setDoc(doc(db, path), {
            ownerId: uid,
            ...sanitized,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(
          err,
          existingId ? OperationType.UPDATE : OperationType.CREATE,
          path,
        );
      }
    });
  };

  const handleDeleteAssignment = async (itemId: string) => {
    if (!uid) return;
    await withSync(async () => {
      const path = `users/${uid}/assignments/${itemId}`;
      try {
        await deleteDoc(doc(db, path));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    });
  };

  const handleUpdateWater = (next: number) => {
    if (!uid || !profile) return;
    const clamped = clampNum(next, 0, 30, 0);
    // Optimistic UI update immediately
    setTodayWater(clamped);
    // Write ONLY to today's split daily log doc (/users/{uid}/logs/YYYY-MM-DD), debounced 1.5s
    const todayKey = getTodayKey();
    const path = `users/${uid}/logs/${todayKey}`;
    const completedCount = tasks.filter(
      (t) => (t.scope === 'this_week' || t.scope === 'daily') && t.completed,
    ).length;
    const fallbackDone = tasks.some((t) => t.isFallback && t.completed);

    writeQueueRef.current?.schedule(`log:${todayKey}`, async () => {
      try {
        if (todayLogExistsRef.current) {
          await updateDoc(doc(db, path), {
            waterCups: clamped,
            waterGoal: profile.waterGoal || 8,
            completedCount,
            fallbackDone,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, path), {
            ownerId: uid,
            dateKey: todayKey,
            waterCups: clamped,
            waterGoal: profile.waterGoal || 8,
            completedCount,
            fallbackDone,
            note: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          todayLogExistsRef.current = true;
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    });
  };

  const handleSaveWrap = async (
    data: Omit<WeeklyWrap, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  ) => {
    if (!uid) return;
    await withSync(async () => {
      const id = makeDocId('wrap');
      const path = `users/${uid}/wraps/${id}`;
      const newWrap = {
        ownerId: uid,
        weekKey: clampStr(data.weekKey, 20) || getWeekKey(),
        achievedCount: clampNum(data.achievedCount, 0, 500, 0),
        missedCount: clampNum(data.missedCount, 0, 500, 0),
        achievedTitles: data.achievedTitles.slice(0, 40).map((s) => clampStr(s, 120)),
        missedTitles: data.missedTitles.slice(0, 40).map((s) => clampStr(s, 120)),
        studyHours: clampNum(data.studyHours, 0, 200, 0),
        spentTotal: clampNum(data.spentTotal, 0, 10000000, 0),
        encouragementNote: clampStr(data.encouragementNote, 600),
        reflectionNote: clampStr(data.reflectionNote, 1000),
      };
      try {
        await setDoc(doc(db, path), {
          ...newWrap,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setWraps((prev) => [{ id, ...newWrap }, ...prev]);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    });
  };

  const openQuickAdd = (kind: 'task' | 'expense' | 'assignment') => {
    setQuickAddKind(kind);
    setQuickTitle('');
    setQuickAmount('');
    setQuickCategory(kind === 'expense' ? EXPENSE_CATEGORIES[0] : GOAL_CATEGORIES[0]);
    setQuickDate(getTodayKey());
    setQuickMins(25);
    setQuickAddOpen(true);
  };

  const submitQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim() || !profile) return;
    if (quickAddKind === 'task') {
      await handleSaveTask({
        title: quickTitle,
        scope: 'this_week',
        weekNumber: profile.weekNumber,
        weekKey: profile.currentWeekKey || getWeekKey(),
        dueDate: quickDate,
        estimateMins: quickMins,
        category: quickCategory,
        isFallback: false,
        completed: false,
        rolledOverFrom: '',
        goalId: '',
        notes: '',
      });
    } else if (quickAddKind === 'expense') {
      const amt = Number(quickAmount);
      if (!amt || amt <= 0) return;
      await handleSaveTransaction({
        title: quickTitle,
        type: 'expense',
        amount: amt,
        category: quickCategory,
        date: quickDate,
        monthKey: getMonthKey(quickDate),
        notes: '',
      });
    } else {
      await handleSaveAssignment({
        courseId: courses[0]?.id || '',
        courseName: courses[0]?.code || 'General',
        title: quickTitle,
        kind: 'assignment',
        dueDate: quickDate,
        weight: 10,
        completed: false,
        score: '',
        notes: '',
      });
    }
    setQuickAddOpen(false);
  };

  // Loading Splash
  if (!authReady || (user && !profileLoaded)) {
    return (
      <div className="min-h-screen paper-grid flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <p className="font-editorial italic text-3xl text-[var(--primary)]">{brandTitle}</p>
          <p className="text-xs text-[var(--ink-muted)]">Opening your planner...</p>
        </div>
      </div>
    );
  }

  // Signed-out Landing
  if (!user) {
    return <SignInScreen onSignIn={handleSignIn} error={authError} />;
  }

  // Landing Interview (shown automatically for first-time users or when retaking)
  if (!profile || !profile.onboardingCompleted || retakeInterview) {
    return (
      <OnboardingFlow
        initialName={profile?.name || 'Vanessa'}
        initialPalette={profile?.palette || previewPalette}
        initialLayout={profile?.layout || 'cards'}
        onPreviewPalette={(p) => setPreviewPalette(p)}
        onComplete={handleCompleteOnboarding}
        onCancel={profile?.onboardingCompleted ? () => setRetakeInterview(false) : undefined}
      />
    );
  }

  const navLinks: Array<{ id: ActiveTab; label: string }> = [
    { id: 'home', label: 'Home' },
    { id: 'planner', label: 'Planner' },
    { id: 'goals', label: 'Goals' },
    { id: 'expenses', label: 'Expenses' },
    { id: 'academics', label: 'Academics' },
    { id: 'wrapped', label: 'Wrapped' },
  ];

  const mobileTabs: Array<{ id: ActiveTab; label: string; icon: typeof Home }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'planner', label: 'Planner', icon: CalendarCheck },
    { id: 'goals', label: 'Goals', icon: Target },
    { id: 'expenses', label: 'Money', icon: Wallet },
    { id: 'academics', label: 'Study', icon: GraduationCap },
  ];

  return (
    <div className="min-h-screen paper-grid flex flex-col">
      {/* Desktop & Mobile Top Bar (Clean 3-Zone Contract) */}
      <header className="sticky top-0 z-30 bg-[var(--canvas)]/92 backdrop-blur-md border-b border-[var(--line)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4 sm:gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="font-editorial italic text-xl font-semibold text-[var(--primary)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {brandTitle}
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {navLinks.map((link) => {
              const active = activeTab === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => setActiveTab(link.id)}
                  className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'border-[var(--primary)] text-[var(--primary)]'
                      : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              aria-label="Palette and layout"
              onClick={() => setAppearanceOpen(true)}
              className="p-2 rounded-full text-[var(--ink-muted)] hover:bg-[var(--surface-soft)] hover:text-[var(--primary)] transition-colors cursor-pointer"
            >
              <Palette className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Sign out"
              onClick={() => signOutUser()}
              className="p-2 rounded-full text-[var(--ink-muted)] hover:bg-[var(--surface-soft)] hover:text-[var(--primary)] transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => openQuickAdd('task')}
              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[var(--primary)] text-white text-xs font-medium hover:bg-[var(--primary-hover)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 pb-24 md:pb-12">
        {activeTab === 'home' && (
          <HomeView
            profile={{ ...profile, dailyWater: todayWater }}
            goals={goals}
            tasks={tasks}
            transactions={transactions}
            assignments={assignments}
            onNavigate={setActiveTab}
            onToggleTask={handleToggleTask}
            onUpdateWater={handleUpdateWater}
            onOpenQuickAdd={openQuickAdd}
            onRetakeInterview={() => setRetakeInterview(true)}
          />
        )}

        {activeTab === 'goals' && (
          <GoalsView
            goals={goals}
            layout={profile.layout}
            weeklyHoursBudget={profile.weeklyHours}
            onChangeLayout={(next: LayoutId) => updateProfileFields({ layout: next })}
            onSaveGoal={handleSaveGoal}
            onToggleMilestone={handleToggleMilestone}
            onDeleteGoal={handleDeleteGoal}
          />
        )}

        {activeTab === 'planner' && (
          <PlannerView
            profile={profile}
            tasks={tasks}
            onToggleTask={handleToggleTask}
            onSaveTask={handleSaveTask}
            onDeleteTask={handleDeleteTask}
            onMoveUnfinishedNextWeek={handleMoveUnfinishedNextWeek}
            onPromoteToThisWeek={handlePromoteToThisWeek}
          />
        )}

        {activeTab === 'expenses' && (
          <ExpensesView
            profile={profile}
            transactions={transactions}
            planItems={planItems}
            onSaveTransaction={handleSaveTransaction}
            onDeleteTransaction={handleDeleteTransaction}
            onSavePlanItem={handleSavePlanItem}
            onDeletePlanItem={handleDeletePlanItem}
            onUpdateMonthlyBudget={(b) => updateProfileFields({ monthlyBudget: b })}
          />
        )}

        {activeTab === 'academics' && (
          <AcademicsView
            courses={courses}
            assignments={assignments}
            onSaveCourse={handleSaveCourse}
            onDeleteCourse={handleDeleteCourse}
            onSaveAssignment={handleSaveAssignment}
            onDeleteAssignment={handleDeleteAssignment}
          />
        )}

        {activeTab === 'wrapped' && (
          <WrappedView
            profile={profile}
            tasks={tasks}
            courses={courses}
            assignments={assignments}
            transactions={transactions}
            wraps={wraps}
            onSaveWrap={handleSaveWrap}
            onMoveUnfinishedNextWeek={handleMoveUnfinishedNextWeek}
          />
        )}
      </main>

      {/* Mobile Fixed Bottom Navigation (compact <= 64px to stay under 15% cap) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[var(--surface)]/95 backdrop-blur-md border-t border-[var(--line)] pb-safe">
        <div className="grid grid-cols-5 h-14 items-center">
          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center h-full transition-colors cursor-pointer ${
                  active ? 'text-[var(--primary)]' : 'text-[var(--ink-faint)]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium mt-0.5 leading-none">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Quick Add Modal */}
      <ModalSheet open={quickAddOpen} title="Quick add" onClose={() => setQuickAddOpen(false)}>
        <form onSubmit={submitQuickAdd} className="space-y-4">
          <div className="flex gap-1 p-1 rounded-xl bg-[var(--surface-soft)]">
            {(['task', 'expense', 'assignment'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setQuickAddKind(k);
                  setQuickCategory(k === 'expense' ? EXPENSE_CATEGORIES[0] : GOAL_CATEGORIES[0]);
                }}
                className={`flex-1 py-2 rounded-lg text-xs font-medium capitalize cursor-pointer ${
                  quickAddKind === k
                    ? 'bg-white text-[var(--primary)] shadow-xs'
                    : 'text-[var(--ink-muted)]'
                }`}
              >
                {k === 'assignment' ? 'Study task' : k}
              </button>
            ))}
          </div>
          <input
            required
            type="text"
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
            placeholder={
              quickAddKind === 'expense'
                ? 'What did you spend on?'
                : quickAddKind === 'assignment'
                  ? 'Exam, quiz, or essay title'
                  : 'Task title'
            }
            className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            {quickAddKind === 'expense' ? (
              <input
                required
                type="number"
                step="0.01"
                min="0.01"
                value={quickAmount}
                onChange={(e) => setQuickAmount(e.target.value)}
                placeholder={`Amount (${profile.currency})`}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm font-mono tabular-nums"
              />
            ) : (
              <input
                type="number"
                min={5}
                max={480}
                value={quickMins}
                onChange={(e) => setQuickMins(Number(e.target.value))}
                placeholder="Minutes"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm font-mono tabular-nums"
              />
            )}
            <input
              type="date"
              value={quickDate}
              onChange={(e) => setQuickDate(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-xs font-mono"
            />
          </div>
          <select
            value={quickCategory}
            onChange={(e) => setQuickCategory(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm"
          >
            {(quickAddKind === 'expense' ? EXPENSE_CATEGORIES : GOAL_CATEGORIES).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setQuickAddOpen(false)}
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

      {/* Appearance Switcher Modal */}
      <ModalSheet
        open={appearanceOpen}
        title="Appearance & Preferences"
        onClose={() => setAppearanceOpen(false)}
      >
        <div className="space-y-5">
          <div>
            <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1.5">
              Greeting & logo name
            </label>
            <input
              type="text"
              maxLength={80}
              value={profile.name}
              onChange={(e) => {
                const nextName = e.target.value;
                setProfile((prev) => (prev ? { ...prev, name: nextName } : prev));
                if (!uid) return;
                const trimmed = clampStr(nextName, 80);
                if (!trimmed) return;
                writeQueueRef.current?.schedule('profile:name', async () => {
                  try {
                    await updateDoc(doc(db, 'users', uid), {
                      name: trimmed,
                      updatedAt: serverTimestamp(),
                    });
                  } catch (err) {
                    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
                  }
                });
              }}
              placeholder="Vanessa"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
            />
            <p className="text-[11px] text-[var(--ink-faint)] mt-1">
              Logo preview: <strong className="font-editorial italic text-[var(--primary)]">{brandTitle}</strong>
            </p>
          </div>

          <div>
            <p className="text-xs font-medium text-[var(--ink-muted)] mb-2.5">Colour palette</p>
            <div className="grid grid-cols-2 gap-3">
              {PALETTE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateProfileFields({ palette: opt.id })}
                  className={`p-3 rounded-2xl border text-left cursor-pointer ${
                    profile.palette === opt.id
                      ? 'border-[var(--primary)] bg-[var(--primary-soft)]/40'
                      : 'border-[var(--line)]'
                  }`}
                >
                  <div className="flex gap-1.5 mb-2">
                    {opt.swatches.map((hex) => (
                      <span
                        key={hex}
                        className="w-5 h-5 rounded-full border border-black/10"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <p className="text-xs font-semibold text-[var(--ink)]">{opt.name}</p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-[var(--ink-muted)] mb-2.5">Goals layout</p>
            <div className="flex gap-2">
              {(['cards', 'planner'] as LayoutId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => updateProfileFields({ layout: id })}
                  className={`flex-1 py-2.5 rounded-xl border text-xs font-medium cursor-pointer ${
                    profile.layout === id
                      ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]'
                      : 'border-[var(--line)] text-[var(--ink-muted)]'
                  }`}
                >
                  {id === 'cards' ? 'Visual goal cards' : 'Planner-style view'}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-[var(--line)] flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setAppearanceOpen(false);
                setRetakeInterview(true);
              }}
              className="text-xs font-medium text-[var(--primary)] hover:underline cursor-pointer"
            >
              Retake 2027 interview
            </button>
            <button
              type="button"
              onClick={() => setAppearanceOpen(false)}
              className="px-5 py-2 rounded-full bg-[var(--primary)] text-white text-xs font-medium cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </ModalSheet>
    </div>
  );
}
