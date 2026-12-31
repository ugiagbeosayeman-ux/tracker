import { useMemo, useState } from 'react';
import {
  Check,
  Edit3,
  Plus,
  Trash2,
} from 'lucide-react';
import { Assignment, AssignmentKind, Course } from '../types';
import { formatShortDate, getTodayKey, gradeToGpa } from '../lib/constants';
import { ModalSheet } from './Widgets';

interface AcademicsViewProps {
  courses: Course[];
  assignments: Assignment[];
  onSaveCourse: (
    course: Omit<Course, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => Promise<void>;
  onDeleteCourse: (courseId: string) => Promise<void>;
  onSaveAssignment: (
    item: Omit<Assignment, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => Promise<void>;
  onDeleteAssignment: (itemId: string) => Promise<void>;
}

export function AcademicsView({
  courses,
  assignments,
  onSaveCourse,
  onDeleteCourse,
  onSaveAssignment,
  onDeleteAssignment,
}: AcademicsViewProps) {
  const [filter, setFilter] = useState<'upcoming' | 'completed' | 'all'>('upcoming');
  const [courseModal, setCourseModal] = useState(false);
  const [editingCourseId, setEditingCourseId] = useState<string | undefined>(undefined);
  const [courseForm, setCourseForm] = useState({
    code: '',
    name: '',
    credits: 3,
    currentGrade: 88,
    targetGrade: 92,
    instructor: '',
    studyHours: 0,
    targetWeeklyHours: 4,
  });

  const [assignmentModal, setAssignmentModal] = useState(false);
  const [editingAssignmentId, setEditingAssignmentId] = useState<string | undefined>(undefined);
  const [assignmentForm, setAssignmentForm] = useState({
    courseId: '',
    courseName: '',
    title: '',
    kind: 'assignment' as AssignmentKind,
    dueDate: getTodayKey(),
    weight: 10,
    completed: false,
    score: '',
    notes: '',
  });

  const { gpa, avgGrade, totalStudy, totalTargetStudy } = useMemo(() => {
    let weightedGpa = 0;
    let weightedGrade = 0;
    let creditsSum = 0;
    let study = 0;
    let targetStudy = 0;
    courses.forEach((c) => {
      const cr = Math.max(0, Number(c.credits) || 0);
      weightedGpa += gradeToGpa(c.currentGrade) * cr;
      weightedGrade += c.currentGrade * cr;
      creditsSum += cr;
      study += Number(c.studyHours) || 0;
      targetStudy += Number(c.targetWeeklyHours) || 0;
    });
    return {
      gpa: creditsSum > 0 ? weightedGpa / creditsSum : 0,
      avgGrade: creditsSum > 0 ? weightedGrade / creditsSum : 0,
      totalStudy: study,
      totalTargetStudy: targetStudy,
    };
  }, [courses]);

  const filteredAssignments = assignments
    .filter((a) => {
      if (filter === 'upcoming') return !a.completed;
      if (filter === 'completed') return a.completed;
      return true;
    })
    .sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'));

  const openCourseNew = () => {
    setEditingCourseId(undefined);
    setCourseForm({
      code: '',
      name: '',
      credits: 3,
      currentGrade: 88,
      targetGrade: 92,
      instructor: '',
      studyHours: 0,
      targetWeeklyHours: 4,
    });
    setCourseModal(true);
  };

  const openCourseEdit = (c: Course) => {
    setEditingCourseId(c.id);
    setCourseForm({
      code: c.code,
      name: c.name,
      credits: c.credits,
      currentGrade: c.currentGrade,
      targetGrade: c.targetGrade,
      instructor: c.instructor,
      studyHours: c.studyHours,
      targetWeeklyHours: c.targetWeeklyHours,
    });
    setCourseModal(true);
  };

  const submitCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseForm.name.trim() || !courseForm.code.trim()) return;
    await onSaveCourse(courseForm, editingCourseId);
    setCourseModal(false);
  };

  const openAssignmentNew = () => {
    setEditingAssignmentId(undefined);
    const first = courses[0];
    setAssignmentForm({
      courseId: first?.id || '',
      courseName: first ? `${first.code}` : '',
      title: '',
      kind: 'assignment',
      dueDate: getTodayKey(),
      weight: 10,
      completed: false,
      score: '',
      notes: '',
    });
    setAssignmentModal(true);
  };

  const openAssignmentEdit = (a: Assignment) => {
    setEditingAssignmentId(a.id);
    setAssignmentForm({
      courseId: a.courseId,
      courseName: a.courseName,
      title: a.title,
      kind: a.kind,
      dueDate: a.dueDate,
      weight: a.weight,
      completed: a.completed,
      score: a.score,
      notes: a.notes,
    });
    setAssignmentModal(true);
  };

  const submitAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignmentForm.title.trim()) return;
    await onSaveAssignment(assignmentForm, editingAssignmentId);
    setAssignmentModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-editorial italic text-3xl sm:text-4xl text-[var(--ink)]">
            My studies
          </h1>
          <p className="text-sm text-[var(--ink-muted)] mt-1">
            Courses, weighted GPA, study hours, assignments, and exam deadlines.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openCourseNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[var(--line-strong)] bg-[var(--surface)] text-xs font-medium text-[var(--ink)] hover:bg-[var(--primary-soft)] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 text-[var(--primary)]" />
            Add course
          </button>
          <button
            type="button"
            onClick={openAssignmentNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--primary)] text-white text-xs font-medium hover:bg-[var(--primary-hover)] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add exam / task
          </button>
        </div>
      </div>

      {/* Academic KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[var(--surface)] rounded-3xl border border-[var(--line)] p-6">
          <p className="text-xs text-[var(--ink-muted)]">Estimated GPA</p>
          <p className="font-editorial italic text-4xl text-[var(--primary)] tabular-nums mt-1">
            {courses.length > 0 ? gpa.toFixed(2) : '—'}
          </p>
          <p className="text-xs text-[var(--ink-faint)] mt-1 tabular-nums">
            {courses.length > 0 ? `${avgGrade.toFixed(1)}% weighted average` : 'Add courses to calculate'}
          </p>
        </div>
        <div className="bg-[var(--surface)] rounded-3xl border border-[var(--line)] p-6">
          <p className="text-xs text-[var(--ink-muted)]">Study hours logged</p>
          <p className="font-editorial italic text-4xl text-[var(--ink)] tabular-nums mt-1">
            {totalStudy.toFixed(1)}h
          </p>
          <p className="text-xs text-[var(--ink-faint)] mt-1 tabular-nums">
            Target: {totalTargetStudy.toFixed(1)}h / week
          </p>
        </div>
        <div className="bg-[var(--surface)] rounded-3xl border border-[var(--line)] p-6">
          <p className="text-xs text-[var(--ink-muted)]">Upcoming deliverables</p>
          <p className="font-editorial italic text-4xl text-[var(--ink)] tabular-nums mt-1">
            {assignments.filter((a) => !a.completed).length}
          </p>
          <p className="text-xs text-[var(--ink-faint)] mt-1 tabular-nums">
            {assignments.filter((a) => a.completed).length} completed
          </p>
        </div>
      </div>

      {/* Courses Grid */}
      <section>
        <h2 className="font-editorial italic text-2xl text-[var(--ink)] mb-4">Courses</h2>
        {courses.length === 0 ? (
          <div className="bg-[var(--surface)] rounded-3xl border border-[var(--line)] p-10 text-center">
            <p className="text-sm text-[var(--ink-muted)] mb-4">
              Add your classes to track grades, credits, and weekly study hours.
            </p>
            <button
              type="button"
              onClick={openCourseNew}
              className="px-5 py-2.5 rounded-full bg-[var(--primary)] text-white text-xs font-medium cursor-pointer"
            >
              Add first course
            </button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {courses.map((c) => {
              const studyPct =
                c.targetWeeklyHours > 0
                  ? Math.min(100, Math.round((c.studyHours / c.targetWeeklyHours) * 100))
                  : 0;
              return (
                <article
                  key={c.id}
                  className="bg-[var(--surface)] rounded-3xl border border-[var(--line)] p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-mono text-[var(--primary)]">{c.code}</p>
                        <h3 className="font-semibold text-base text-[var(--ink)] mt-0.5">
                          {c.name}
                        </h3>
                        {c.instructor && (
                          <p className="text-xs text-[var(--ink-muted)]">{c.instructor}</p>
                        )}
                      </div>
                      <span className="font-mono tabular-nums text-lg font-semibold text-[var(--ink)]">
                        {c.currentGrade}%
                      </span>
                    </div>

                    <div className="mt-4">
                      <div className="flex items-center justify-between text-xs text-[var(--ink-muted)] mb-1 tabular-nums">
                        <span>Study time</span>
                        <span>
                          {c.studyHours.toFixed(1)}h / {c.targetWeeklyHours}h
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[var(--primary-soft)] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[var(--primary)] transition-all duration-300"
                          style={{ width: `${studyPct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-[var(--line)]">
                    <button
                      type="button"
                      onClick={() =>
                        onSaveCourse(
                          {
                            code: c.code,
                            name: c.name,
                            credits: c.credits,
                            currentGrade: c.currentGrade,
                            targetGrade: c.targetGrade,
                            instructor: c.instructor,
                            studyHours: Math.round((c.studyHours + 0.5) * 10) / 10,
                            targetWeeklyHours: c.targetWeeklyHours,
                          },
                          c.id,
                        )
                      }
                      className="text-xs font-medium text-[var(--primary)] hover:underline cursor-pointer"
                    >
                      + Log 30m study
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openCourseEdit(c)}
                        className="p-1.5 text-[var(--ink-muted)] hover:text-[var(--primary)] cursor-pointer"
                        aria-label="Edit course"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteCourse(c.id)}
                        className="p-1.5 text-[var(--ink-muted)] hover:text-red-600 cursor-pointer"
                        aria-label="Delete course"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Assignments & Exams */}
      <section className="bg-[var(--surface)] rounded-3xl border border-[var(--line)] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <h2 className="font-editorial italic text-2xl text-[var(--ink)]">
            Assignments & exams
          </h2>
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[var(--surface-soft)] self-start">
            {(['upcoming', 'completed', 'all'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`px-3 py-1 rounded-md text-xs capitalize cursor-pointer ${
                  filter === f
                    ? 'bg-white text-[var(--primary)] font-medium shadow-xs'
                    : 'text-[var(--ink-muted)]'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {filteredAssignments.length === 0 ? (
          <p className="text-sm text-[var(--ink-muted)] py-8 text-center">
            No items in this view.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--line)]">
            {filteredAssignments.map((a) => (
              <li key={a.id} className="py-3.5 flex items-start gap-3">
                <button
                  type="button"
                  onClick={() =>
                    onSaveAssignment(
                      {
                        courseId: a.courseId,
                        courseName: a.courseName,
                        title: a.title,
                        kind: a.kind,
                        dueDate: a.dueDate,
                        weight: a.weight,
                        completed: !a.completed,
                        score: a.score,
                        notes: a.notes,
                      },
                      a.id,
                    )
                  }
                  className={`mt-0.5 w-5 h-5 rounded-full border flex items-center justify-center shrink-0 cursor-pointer ${
                    a.completed
                      ? 'bg-[var(--primary)] border-[var(--primary)] text-white'
                      : 'border-[var(--line-strong)]'
                  }`}
                >
                  {a.completed && <Check className="w-3 h-3" />}
                </button>
                <div className="flex-1 min-w-0">
                  <p
                    className={`text-sm font-medium ${
                      a.completed ? 'line-through text-[var(--ink-faint)]' : 'text-[var(--ink)]'
                    }`}
                  >
                    {a.title}
                  </p>
                  <p className="text-xs text-[var(--ink-muted)] mt-0.5 tabular-nums">
                    {a.courseName || 'General'} · {a.kind} · {a.weight}% weight
                    {a.score ? ` · Score: ${a.score}` : ''}
                  </p>
                </div>
                <span className="text-xs font-mono tabular-nums text-[var(--primary)] whitespace-nowrap shrink-0 mt-0.5">
                  {formatShortDate(a.dueDate)}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openAssignmentEdit(a)}
                    className="p-1.5 text-[var(--ink-muted)] hover:text-[var(--primary)] cursor-pointer"
                    aria-label="Edit assignment"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteAssignment(a.id)}
                    className="p-1.5 text-[var(--ink-muted)] hover:text-red-600 cursor-pointer"
                    aria-label="Delete assignment"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Course Modal */}
      <ModalSheet
        open={courseModal}
        title={editingCourseId ? 'Edit course' : 'Add course'}
        onClose={() => setCourseModal(false)}
      >
        <form onSubmit={submitCourse} className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">Code</label>
              <input
                required
                type="text"
                value={courseForm.code}
                onChange={(e) => setCourseForm({ ...courseForm, code: e.target.value })}
                placeholder="BIO 201"
                className="w-full px-3 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm font-mono"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">
                Course name
              </label>
              <input
                required
                type="text"
                value={courseForm.name}
                onChange={(e) => setCourseForm({ ...courseForm, name: e.target.value })}
                placeholder="Cell Biology"
                className="w-full px-3 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">Credits</label>
              <input
                type="number"
                min={0}
                max={20}
                value={courseForm.credits}
                onChange={(e) => setCourseForm({ ...courseForm, credits: Number(e.target.value) })}
                className="w-full px-3 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">
                Current %
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={courseForm.currentGrade}
                onChange={(e) =>
                  setCourseForm({ ...courseForm, currentGrade: Number(e.target.value) })
                }
                className="w-full px-3 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">
                Target hrs/wk
              </label>
              <input
                type="number"
                min={0}
                max={40}
                value={courseForm.targetWeeklyHours}
                onChange={(e) =>
                  setCourseForm({ ...courseForm, targetWeeklyHours: Number(e.target.value) })
                }
                className="w-full px-3 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm font-mono tabular-nums"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">
              Instructor (optional)
            </label>
            <input
              type="text"
              value={courseForm.instructor}
              onChange={(e) => setCourseForm({ ...courseForm, instructor: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCourseModal(false)}
              className="px-4 py-2 rounded-full text-sm text-[var(--ink-muted)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2 rounded-full bg-[var(--primary)] text-white text-sm font-medium cursor-pointer"
            >
              Save course
            </button>
          </div>
        </form>
      </ModalSheet>

      {/* Assignment Modal */}
      <ModalSheet
        open={assignmentModal}
        title={editingAssignmentId ? 'Edit deliverable' : 'Add exam or assignment'}
        onClose={() => setAssignmentModal(false)}
      >
        <form onSubmit={submitAssignment} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">Title</label>
            <input
              required
              type="text"
              value={assignmentForm.title}
              onChange={(e) => setAssignmentForm({ ...assignmentForm, title: e.target.value })}
              placeholder="e.g., Midterm Essay or Chapter 5 Quiz"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">Course</label>
              <select
                value={assignmentForm.courseId}
                onChange={(e) => {
                  const found = courses.find((c) => c.id === e.target.value);
                  setAssignmentForm({
                    ...assignmentForm,
                    courseId: e.target.value,
                    courseName: found ? found.code : '',
                  });
                }}
                className="w-full px-3 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm"
              >
                <option value="">General</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} · {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">Type</label>
              <select
                value={assignmentForm.kind}
                onChange={(e) =>
                  setAssignmentForm({ ...assignmentForm, kind: e.target.value as AssignmentKind })
                }
                className="w-full px-3 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm capitalize"
              >
                <option value="assignment">Assignment</option>
                <option value="exam">Exam</option>
                <option value="quiz">Quiz</option>
                <option value="project">Project</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">
                Due date
              </label>
              <input
                type="date"
                value={assignmentForm.dueDate}
                onChange={(e) => setAssignmentForm({ ...assignmentForm, dueDate: e.target.value })}
                className="w-full px-2 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">
                Weight %
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={assignmentForm.weight}
                onChange={(e) =>
                  setAssignmentForm({ ...assignmentForm, weight: Number(e.target.value) })
                }
                className="w-full px-3 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">Score</label>
              <input
                type="text"
                value={assignmentForm.score}
                onChange={(e) => setAssignmentForm({ ...assignmentForm, score: e.target.value })}
                placeholder="94%"
                className="w-full px-3 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--canvas)] text-sm font-mono"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAssignmentModal(false)}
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
