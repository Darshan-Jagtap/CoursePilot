import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Pencil, Search, Trash2, UserPlus, Users } from "lucide-react";
import { deleteStudent, getStudents } from "../api/students.api";
import { getCourses } from "../api/courses.api";
import { getErrorMessage } from "../api/axios";
import { useToast } from "../context/ToastContext";
import StudentFormModal from "../components/StudentFormModal";
import ConfirmDialog from "../components/ConfirmDialog";
import EmptyState from "../components/EmptyState";

export default function StudentsPage() {
  const { showToast } = useToast();
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [courseFilter, setCourseFilter] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [restrictMode, setRestrictMode] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (courseFilter) params.courseId = courseFilter;

      const [studentsRes, coursesRes] = await Promise.all([
        getStudents(params),
        getCourses(),
      ]);
      setStudents(studentsRes.data.data || []);
      setCourses(coursesRes.data.data || []);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to fetch students."));
    } finally {
      setLoading(false);
    }
  }, [search, courseFilter]);

  useEffect(() => {
    const timer = setTimeout(loadData, 200);
    return () => clearTimeout(timer);
  }, [loadData]);

  const handleOpenCreate = () => {
    setEditingStudent(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (student) => {
    setEditingStudent(student);
    setFormOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteStudent(deleteTarget.student_id, restrictMode ? "restrict" : "safe");
      showToast(`${deleteTarget.first_name} ${deleteTarget.last_name} removed.`);
      setDeleteTarget(null);
      setRestrictMode(false);
      loadData();
    } catch (err) {
      showToast(getErrorMessage(err), "error", 5000);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Students Directory
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
            Register students, inspect course assignments, and manage enrollments.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
        >
          <UserPlus className="h-4 w-4" />
          Register Student
        </button>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center dark:border-zinc-800 dark:bg-zinc-950">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-zinc-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student name, email, or course..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-10 pr-4 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500"
          />
        </div>

        <div className="sm:w-64">
          <select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
          >
            <option value="">All Courses</option>
            {courses.map((c) => (
              <option key={c.course_id} value={c.course_id}>
                {c.course_code} — {c.course_name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
          {error}
        </div>
      )}

      {/* Table / Loading / Empty State */}
      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3 dark:border-zinc-800 dark:bg-zinc-950">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-12 animate-pulse rounded-xl bg-slate-100 dark:bg-zinc-900" />
          ))}
        </div>
      ) : students.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No students found"
          description={
            search || courseFilter
              ? "Try clearing your search or course filter to view all students."
              : "Register your first student and assign them to an existing course."
          }
          action={
            !search && !courseFilter ? (
              <button
                type="button"
                onClick={handleOpenCreate}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                <UserPlus className="h-4 w-4" />
                Register Student
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setCourseFilter("");
                }}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                Reset Filters
              </button>
            )
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-950">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-400">
                <tr>
                  <th className="px-6 py-3.5">Student</th>
                  <th className="px-6 py-3.5">Contact</th>
                  <th className="px-6 py-3.5">Enrolled Courses</th>
                  <th className="px-6 py-3.5">Count</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                {students.map((s) => (
                  <tr
                    key={s.student_id}
                    className="hover:bg-slate-50/70 dark:hover:bg-zinc-900/50 transition-colors"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                          {s.first_name[0]}
                          {s.last_name[0]}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {s.first_name} {s.last_name}
                          </p>
                          <p className="font-mono text-xs text-slate-400 dark:text-zinc-500">
                            ID #{s.student_id}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-slate-700 dark:text-zinc-200">{s.email}</p>
                      <p className="text-xs text-slate-500 dark:text-zinc-400">
                        {s.phone || "No phone"}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-1.5">
                        {(s.enrolled_courses && s.enrolled_courses.length > 0
                          ? s.enrolled_courses
                          : s.course_id
                          ? [{ course_id: s.course_id, course_code: s.course_code, course_name: s.course_name }]
                          : []
                        ).map((c) => (
                          <Link
                            key={c.course_id}
                            to={`/courses/${c.course_id}/students`}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-800 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-indigo-700 dark:hover:text-indigo-300 transition-colors"
                          >
                            <span className="font-mono font-semibold text-indigo-700 dark:text-indigo-400">
                              {c.course_code}
                            </span>
                            <span>{c.course_name}</span>
                          </Link>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-4 tabular-nums text-slate-600 dark:text-zinc-300">
                      {(s.enrolled_courses?.length || (s.course_id ? 1 : 0))} course(s)
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(s)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:text-indigo-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-indigo-700 dark:hover:text-indigo-300 transition-colors"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRestrictMode(false);
                            setDeleteTarget(s);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:border-rose-300 hover:bg-rose-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-rose-400 dark:hover:border-rose-800 dark:hover:bg-rose-950/40 transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-slate-100 bg-slate-50/50 px-6 py-3 text-xs text-slate-500 dark:border-zinc-800 dark:bg-zinc-900/50 dark:text-zinc-400">
            Showing <span className="font-semibold text-slate-700 dark:text-zinc-200">{students.length}</span>{" "}
            {students.length === 1 ? "student" : "students"}
          </div>
        </div>
      )}

      <StudentFormModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        student={editingStudent}
        onSaved={loadData}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Student Record"
        confirmLabel="Delete Student"
        loading={deleting}
        message={
          deleteTarget
            ? `Are you sure you want to remove ${deleteTarget.first_name} ${deleteTarget.last_name} (${deleteTarget.course_code})? The associated course will remain intact.`
            : ""
        }
      >
        <label className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600 cursor-pointer dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
          <input
            type="checkbox"
            checked={restrictMode}
            onChange={(e) => setRestrictMode(e.target.checked)}
            className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          <span>
            <strong className="text-slate-800 dark:text-white">Enforce strict policy:</strong> Block
            deletion if student is currently assigned to an active course (demonstrates{" "}
            <code className="font-mono">?mode=restrict</code>).
          </span>
        </label>
      </ConfirmDialog>
    </div>
  );
}
