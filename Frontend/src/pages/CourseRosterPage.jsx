import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Clock, Mail, Phone, UserPlus, Users } from "lucide-react";
import { getStudentsByCourse } from "../api/courses.api";
import { getErrorMessage } from "../api/axios";
import EmptyState from "../components/EmptyState";
import StudentFormModal from "../components/StudentFormModal";

export default function CourseRosterPage() {
  const { id } = useParams();
  const [course, setCourse] = useState(null);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [enrollOpen, setEnrollOpen] = useState(false);

  const loadRoster = useCallback(async () => {
    try {
      const res = await getStudentsByCourse(id);
      setCourse(res.data.data.course);
      setStudents(res.data.data.students || []);
      setError("");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load course roster."));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let active = true;
    getStudentsByCourse(id)
      .then((res) => {
        if (active) {
          setCourse(res.data.data.course);
          setStudents(res.data.data.students || []);
          setError("");
        }
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, "Failed to load course roster."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          to="/courses"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-indigo-600 dark:text-zinc-400 dark:hover:text-indigo-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Courses
        </Link>

        {course && (
          <button
            type="button"
            onClick={() => setEnrollOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            <UserPlus className="h-4 w-4" />
            Enroll Student
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-40 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-zinc-800 dark:bg-zinc-950" />
      ) : course ? (
        <>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-950">
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1 font-mono text-xs font-bold text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300">
                {course.course_code}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 dark:bg-zinc-900 dark:text-zinc-300">
                <Clock className="h-3.5 w-3.5" />
                {course.course_duration} months
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                <Users className="h-3.5 w-3.5" />
                {students.length} enrolled
              </span>
            </div>
            <h1 className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
              {course.course_name}
            </h1>
            {course.description && (
              <p className="mt-1.5 text-sm text-slate-600 dark:text-zinc-400">
                {course.description}
              </p>
            )}
          </div>

          {students.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No students enrolled in this course yet"
              description="Enroll a new student directly into this program."
              action={
                <button
                  type="button"
                  onClick={() => setEnrollOpen(true)}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  <UserPlus className="h-4 w-4" />
                  Enroll Student
                </button>
              }
            />
          ) : (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-950">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-400">
                    <tr>
                      <th className="px-6 py-3.5">Student ID</th>
                      <th className="px-6 py-3.5">Full Name</th>
                      <th className="px-6 py-3.5">Email</th>
                      <th className="px-6 py-3.5">Phone</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                    {students.map((s) => (
                      <tr key={s.student_id} className="hover:bg-slate-50/70 dark:hover:bg-zinc-900/50">
                        <td className="px-6 py-4 font-mono text-xs text-slate-500 dark:text-zinc-400">
                          #{s.student_id}
                        </td>
                        <td className="px-6 py-4 font-semibold text-slate-900 dark:text-white">
                          {s.first_name} {s.last_name}
                        </td>
                        <td className="px-6 py-4 text-slate-600 dark:text-zinc-300">
                          <span className="inline-flex items-center gap-1.5">
                            <Mail className="h-3.5 w-3.5 text-slate-400 dark:text-zinc-500" />
                            {s.email}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-slate-600 dark:text-zinc-300">
                          <span className="inline-flex items-center gap-1.5">
                            <Phone className="h-3.5 w-3.5 text-slate-400 dark:text-zinc-500" />
                            {s.phone || "—"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <StudentFormModal
            isOpen={enrollOpen}
            onClose={() => setEnrollOpen(false)}
            defaultCourseId={course.course_id}
            onSaved={loadRoster}
          />
        </>
      ) : null}
    </div>
  );
}
