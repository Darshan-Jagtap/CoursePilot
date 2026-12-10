import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, CheckCircle2, Clock, Pencil, Plus, Search, Trash2, Users, XCircle } from "lucide-react";
import { deleteCourse, getCourses } from "../api/courses.api";
import { dropMyCourse, enrollMyCourse } from "../api/students.api";
import { getErrorMessage } from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import CourseFormModal from "../components/CourseFormModal";
import ConfirmDialog from "../components/ConfirmDialog";
import EmptyState from "../components/EmptyState";

export default function CoursesPage() {
  const { isAdmin, isStudent, enrolledCourses, refreshProfile } = useAuth();
  const { showToast } = useToast();

  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [busyCourseId, setBusyCourseId] = useState(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const enrolledCourseIds = useMemo(
    () => new Set((enrolledCourses || []).map((c) => c.course_id)),
    [enrolledCourses]
  );

  const loadCourses = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = search.trim() ? { search: search.trim() } : {};
      const res = await getCourses(params);
      setCourses(res.data.data || []);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load courses."));
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const timer = setTimeout(loadCourses, 200);
    return () => clearTimeout(timer);
  }, [loadCourses]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteCourse(deleteTarget.course_id);
      showToast(`Course "${deleteTarget.course_name}" deleted.`);
      setDeleteTarget(null);
      loadCourses();
    } catch (err) {
      showToast(getErrorMessage(err), "error", 6000);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleEnroll = async (course) => {
    setBusyCourseId(course.course_id);
    try {
      await enrollMyCourse(course.course_id);
      await refreshProfile();
      await loadCourses();
      showToast(`Enrolled in ${course.course_code} — ${course.course_name}!`);
    } catch (err) {
      showToast(getErrorMessage(err, "Failed to enroll in course."), "error");
    } finally {
      setBusyCourseId(null);
    }
  };

  const handleDrop = async (course) => {
    setBusyCourseId(course.course_id);
    try {
      await dropMyCourse(course.course_id);
      await refreshProfile();
      await loadCourses();
      showToast(`Dropped ${course.course_code} — ${course.course_name}.`, "info");
    } catch (err) {
      showToast(getErrorMessage(err, "Failed to drop course."), "error");
    } finally {
      setBusyCourseId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Courses Catalog
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
            {isAdmin
              ? "Create academic programs, track enrollment counts, and inspect course rosters."
              : "Browse available programs and enroll in as many courses as you want."}
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setEditingCourse(null);
              setFormOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add Course
          </button>
        )}
      </div>

      {/* Search */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-zinc-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by course name or code (e.g. CS101)..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-10 pr-4 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:bg-zinc-900"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-zinc-800 dark:bg-zinc-950"
            />
          ))}
        </div>
      ) : courses.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No courses found"
          description={
            search
              ? "No courses match your search query."
              : "Create your first course before enrolling students."
          }
          action={
            isAdmin && !search ? (
              <button
                type="button"
                onClick={() => {
                  setEditingCourse(null);
                  setFormOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                <Plus className="h-4 w-4" />
                Add Course
              </button>
            ) : null
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => {
            const isEnrolledHere = isStudent && enrolledCourseIds.has(course.course_id);
            const isBusy = busyCourseId === course.course_id;

            return (
              <div
                key={course.course_id}
                className={`flex flex-col justify-between rounded-2xl border p-6 shadow-xs transition-colors ${
                  isEnrolledHere
                    ? "border-emerald-300 bg-emerald-50/40 dark:border-emerald-800/80 dark:bg-emerald-950/20"
                    : "border-slate-200 bg-white hover:border-slate-300 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-zinc-700"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="inline-flex rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 font-mono text-xs font-bold text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300">
                      {course.course_code}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 dark:bg-zinc-900 dark:text-zinc-300">
                      <Clock className="h-3.5 w-3.5" />
                      {course.course_duration} mo
                    </span>
                  </div>

                  <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
                    {course.course_name}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-500 dark:text-zinc-400 line-clamp-2">
                    {course.description ||
                      "Structured academic program with relational enrollment tracking."}
                  </p>
                </div>

                <div className="mt-6 border-t border-slate-100 pt-4 dark:border-zinc-800">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-zinc-300">
                      <Users className="h-4 w-4 text-slate-400 dark:text-zinc-500" />
                      {course.student_count} {course.student_count === 1 ? "Student" : "Students"}
                    </span>

                    {isAdmin && (
                      <Link
                        to={`/courses/${course.course_id}/students`}
                        className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
                      >
                        View Roster &rarr;
                      </Link>
                    )}
                  </div>

                  {isStudent && (
                    <div className="mt-3">
                      {isEnrolledHere ? (
                        <div className="flex items-center gap-2">
                          <div className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                            <CheckCircle2 className="h-4 w-4" />
                            Enrolled
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDrop(course)}
                            disabled={Boolean(busyCourseId)}
                            className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-rose-600 hover:border-rose-200 hover:bg-rose-50 disabled:opacity-60 dark:border-zinc-800 dark:bg-zinc-900 dark:text-rose-400 dark:hover:border-rose-900 dark:hover:bg-rose-950/40 transition-colors"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            {isBusy ? "..." : "Drop"}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleEnroll(course)}
                          disabled={Boolean(busyCourseId)}
                          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 transition-colors"
                        >
                          {isBusy ? "Enrolling..." : "Enroll in Course"}
                        </button>
                      )}
                    </div>
                  )}

                  {isAdmin && (
                    <div className="mt-3 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCourse(course);
                          setFormOpen(true);
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(course)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 hover:border-rose-200 hover:bg-rose-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-rose-400 dark:hover:border-rose-900 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <CourseFormModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        course={editingCourse}
        onSaved={loadCourses}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Course"
        confirmLabel="Delete Course"
        loading={deleting}
        message={
          deleteTarget
            ? `Delete "${deleteTarget.course_name}" (${deleteTarget.course_code})? Note: PostgreSQL ON DELETE RESTRICT prevents deleting courses with assigned students (${deleteTarget.student_count} currently enrolled).`
            : ""
        }
      />
    </div>
  );
}
