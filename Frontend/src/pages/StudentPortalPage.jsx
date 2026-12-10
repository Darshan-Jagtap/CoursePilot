import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Clock, Mail, Phone, Plus, ShieldCheck, User, XCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { getCourses } from "../api/courses.api";
import { dropMyCourse, enrollMyCourse } from "../api/students.api";
import { getErrorMessage } from "../api/axios";
import Modal from "../components/Modal";
import EmptyState from "../components/EmptyState";

export default function StudentPortalPage() {
  const { user, studentProfile, enrolledCourses, refreshProfile } = useAuth();
  const { showToast } = useToast();

  const [enrollOpen, setEnrollOpen] = useState(false);
  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [droppingId, setDroppingId] = useState(null);

  useEffect(() => {
    if (!enrollOpen) return;
    getCourses()
      .then((res) => setCourses(res.data.data || []))
      .catch(() => {});
  }, [enrollOpen]);

  const enrolledIds = useMemo(
    () => new Set((enrolledCourses || []).map((c) => c.course_id)),
    [enrolledCourses]
  );

  const availableCourses = useMemo(
    () => courses.filter((c) => !enrolledIds.has(c.course_id)),
    [courses, enrolledIds]
  );

  const openEnrollModal = () => {
    setSelectedCourseId("");
    setEnrollOpen(true);
  };

  const handleEnrollSubmit = async (e) => {
    e.preventDefault();
    if (!selectedCourseId) return;
    setSubmitting(true);
    try {
      await enrollMyCourse(Number(selectedCourseId));
      await refreshProfile();
      showToast("Enrolled in course successfully!");
      setEnrollOpen(false);
    } catch (err) {
      showToast(getErrorMessage(err, "Failed to enroll in course."), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDropCourse = async (course) => {
    setDroppingId(course.course_id);
    try {
      await dropMyCourse(course.course_id);
      await refreshProfile();
      showToast(`Dropped ${course.course_code} — ${course.course_name}.`, "info");
    } catch (err) {
      showToast(getErrorMessage(err, "Failed to drop course."), "error");
    } finally {
      setDroppingId(null);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            My Enrollment
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
            Personal student record and all courses you are currently enrolled in.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Student Access
          </span>
          {studentProfile && (
            <button
              type="button"
              onClick={openEnrollModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              Enroll in Course
            </button>
          )}
        </div>
      </div>

      {studentProfile ? (
        <div className="space-y-6">
          {/* Student Profile Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-950">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-base font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                  {studentProfile.first_name[0]}
                  {studentProfile.last_name[0]}
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    {studentProfile.first_name} {studentProfile.last_name}
                  </h2>
                  <p className="font-mono text-xs text-slate-500 dark:text-zinc-400">
                    Student ID #{studentProfile.student_id}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-4 text-sm text-slate-700 dark:text-zinc-300">
                <span className="inline-flex items-center gap-2">
                  <Mail className="h-4 w-4 text-slate-400 dark:text-zinc-500" />
                  {studentProfile.email}
                </span>
                <span className="inline-flex items-center gap-2">
                  <Phone className="h-4 w-4 text-slate-400 dark:text-zinc-500" />
                  {studentProfile.phone || "No phone on file"}
                </span>
                <span className="inline-flex items-center gap-2">
                  <User className="h-4 w-4 text-slate-400 dark:text-zinc-500" />
                  {user?.role}
                </span>
              </div>
            </div>
          </div>

          {/* Enrolled Courses List */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Enrolled Courses ({enrolledCourses.length})
              </h2>
              <Link
                to="/courses"
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
              >
                Browse Course Catalog <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {enrolledCourses.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="Not enrolled in any courses yet"
                description="Browse the course catalog or click Enroll in Course to add courses to your schedule."
                action={
                  <button
                    type="button"
                    onClick={openEnrollModal}
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                  >
                    <Plus className="h-4 w-4" />
                    Enroll in Course
                  </button>
                }
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {enrolledCourses.map((course) => (
                  <div
                    key={course.course_id}
                    className="flex flex-col justify-between rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/70 to-white p-6 shadow-xs dark:border-indigo-900/70 dark:from-indigo-950/40 dark:to-zinc-950"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center rounded-lg bg-indigo-600 px-2.5 py-1 font-mono text-xs font-bold text-white">
                          {course.course_code}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-zinc-300">
                          <Clock className="h-3.5 w-3.5" />
                          {course.course_duration} months
                        </span>
                      </div>

                      <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
                        {course.course_name}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-zinc-400">
                        {course.course_description ||
                          "You are actively enrolled in this program."}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-end border-t border-indigo-100 pt-3 dark:border-zinc-800">
                      <button
                        type="button"
                        onClick={() => handleDropCourse(course)}
                        disabled={droppingId === course.course_id}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50 dark:text-rose-400 dark:hover:bg-rose-950/40 transition-colors"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        {droppingId === course.course_id ? "Dropping..." : "Drop Course"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
          No linked student enrollment record found for {user?.email}.
        </div>
      )}

      <Modal
        isOpen={enrollOpen}
        onClose={() => setEnrollOpen(false)}
        title="Enroll in a Course"
        subtitle="Add another course to your active enrollments."
      >
        <form onSubmit={handleEnrollSubmit} className="space-y-4">
          {availableCourses.length === 0 ? (
            <p className="text-sm text-slate-600 dark:text-zinc-300">
              You are already enrolled in all available courses!
            </p>
          ) : (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-zinc-400">
                Available Courses
              </label>
              <select
                required
                value={selectedCourseId}
                onChange={(e) => setSelectedCourseId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
              >
                <option value="">Select a course to add...</option>
                {availableCourses.map((c) => (
                  <option key={c.course_id} value={c.course_id}>
                    {c.course_code} — {c.course_name} ({c.course_duration} mo)
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => setEnrollOpen(false)}
              disabled={submitting}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Close
            </button>
            {availableCourses.length > 0 && (
              <button
                type="submit"
                disabled={submitting || !selectedCourseId}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
              >
                {submitting ? "Enrolling..." : "Enroll in Course"}
              </button>
            )}
          </div>
        </form>
      </Modal>
    </div>
  );
}
