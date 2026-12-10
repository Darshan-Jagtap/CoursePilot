import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Clock, Plus, UserPlus, Users } from "lucide-react";
import { getDashboardStats } from "../api/students.api";
import { getErrorMessage } from "../api/axios";
import StudentFormModal from "../components/StudentFormModal";
import CourseFormModal from "../components/CourseFormModal";

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [studentModalOpen, setStudentModalOpen] = useState(false);
  const [courseModalOpen, setCourseModalOpen] = useState(false);

  const loadStats = useCallback(async () => {
    try {
      const res = await getDashboardStats();
      setStats(res.data.data);
      setError("");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load dashboard overview."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getDashboardStats()
      .then((res) => {
        if (active) {
          setStats(res.data.data);
          setError("");
        }
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, "Failed to load dashboard overview."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const summary = stats?.summary || {
    total_students: 0,
    total_courses: 0,
    avg_duration_months: 0,
  };
  const breakdown = stats?.courseBreakdown || [];
  const recentStudents = stats?.recentStudents || [];
  const maxEnrolled = Math.max(1, ...breakdown.map((b) => b.student_count));

  return (
    <div className="space-y-8">
      {/* Header + Quick Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Academic Overview
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
            Real-time student enrollments, course capacity, and relational database metrics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setCourseModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-xs hover:bg-slate-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 transition-colors"
          >
            <Plus className="h-4 w-4 text-slate-500 dark:text-zinc-400" />
            Add Course
          </button>
          <button
            type="button"
            onClick={() => setStudentModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
          >
            <UserPlus className="h-4 w-4" />
            Register Student
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-950">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Total Students
            </p>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
            {loading ? "—" : summary.total_students}
          </p>
          <Link
            to="/students"
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
          >
            Manage directory <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-950">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Active Courses
            </p>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
              <BookOpen className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
            {loading ? "—" : summary.total_courses}
          </p>
          <Link
            to="/courses"
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300"
          >
            View course catalog <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-950">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Avg. Course Duration
            </p>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
            {loading ? "—" : `${summary.avg_duration_months} mo`}
          </p>
          <p className="mt-3 text-xs text-slate-500 dark:text-zinc-400">
            Stored consistently in months
          </p>
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Course Distribution */}
        <section className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-950">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Course Enrollment
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Click any course to inspect its student roster
              </p>
            </div>
          </div>

          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-10 animate-pulse rounded-xl bg-slate-100 dark:bg-zinc-900" />
              ))}
            </div>
          ) : breakdown.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-zinc-400 py-6 text-center">
              No courses created yet.
            </p>
          ) : (
            <div className="space-y-4">
              {breakdown.map((course) => {
                const pct = Math.round((course.student_count / maxEnrolled) * 100);
                return (
                  <Link
                    key={course.course_id}
                    to={`/courses/${course.course_id}/students`}
                    className="block group rounded-xl p-2 -mx-2 hover:bg-slate-50 dark:hover:bg-zinc-900 transition-colors"
                  >
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700 dark:bg-zinc-900 dark:text-zinc-300">
                          {course.course_code}
                        </span>
                        <span className="truncate font-medium text-slate-800 group-hover:text-indigo-600 dark:text-zinc-200 dark:group-hover:text-indigo-400">
                          {course.course_name}
                        </span>
                      </div>
                      <span className="ml-2 shrink-0 font-semibold tabular-nums text-slate-700 dark:text-zinc-200">
                        {course.student_count}
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-zinc-900">
                      <div
                        className="h-full rounded-full bg-indigo-600 dark:bg-indigo-500 transition-all duration-500"
                        style={{ width: `${Math.max(pct, course.student_count > 0 ? 8 : 0)}%` }}
                      />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* Recently Registered Students */}
        <section className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-950">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Recently Registered Students
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Latest records joined with assigned course details
              </p>
            </div>
            <Link
              to="/students"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
            >
              View all
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-12 animate-pulse rounded-xl bg-slate-100 dark:bg-zinc-900" />
              ))}
            </div>
          ) : recentStudents.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-zinc-400 py-6 text-center">
              No students registered yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-zinc-800">
              {recentStudents.map((s) => (
                <div
                  key={s.student_id}
                  className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                      {s.first_name[0]}
                      {s.last_name[0]}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {s.first_name} {s.last_name}
                      </p>
                      <p className="truncate text-xs text-slate-500 dark:text-zinc-400">{s.email}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap justify-end gap-1.5">
                    {(s.enrolled_courses && s.enrolled_courses.length > 0
                      ? s.enrolled_courses
                      : s.course_id
                      ? [{ course_id: s.course_id, course_code: s.course_code, course_name: s.course_name }]
                      : []
                    ).map((c) => (
                      <Link
                        key={c.course_id}
                        to={`/courses/${c.course_id}/students`}
                        className="shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-indigo-800 dark:hover:text-indigo-300"
                      >
                        <span className="font-mono font-semibold">{c.course_code}</span> &middot;{" "}
                        {c.course_name}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <StudentFormModal
        isOpen={studentModalOpen}
        onClose={() => setStudentModalOpen(false)}
        onSaved={loadStats}
      />
      <CourseFormModal
        isOpen={courseModalOpen}
        onClose={() => setCourseModalOpen(false)}
        onSaved={loadStats}
      />
    </div>
  );
}
