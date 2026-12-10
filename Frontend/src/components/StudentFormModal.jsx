import { useEffect, useState } from "react";
import { AlertCircle } from "lucide-react";
import Modal from "./Modal";
import { getCourses } from "../api/courses.api";
import { createStudent, updateStudent } from "../api/students.api";
import { getErrorMessage } from "../api/axios";
import { useToast } from "../context/ToastContext";

function StudentFormBody({ student, defaultCourseId, onClose, onSaved }) {
  const { showToast } = useToast();
  const isEditing = Boolean(student);

  const initialCourseIds = (() => {
    if (Array.isArray(student?.enrolled_courses) && student.enrolled_courses.length > 0) {
      return student.enrolled_courses.map((c) => c.course_id);
    }
    if (student?.course_id) return [student.course_id];
    if (defaultCourseId) return [Number(defaultCourseId)];
    return [];
  })();

  const [courses, setCourses] = useState([]);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    first_name: student?.first_name || "",
    last_name: student?.last_name || "",
    email: student?.email || "",
    phone: student?.phone || "",
    course_ids: initialCourseIds,
  });

  useEffect(() => {
    let active = true;
    getCourses()
      .then((res) => {
        if (active) setCourses(res.data.data || []);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, "Unable to load available courses."));
      })
      .finally(() => {
        if (active) setLoadingCourses(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (error) setError("");
  };

  const toggleCourse = (courseId) => {
    setForm((prev) => {
      const exists = prev.course_ids.includes(courseId);
      const nextIds = exists
        ? prev.course_ids.filter((id) => id !== courseId)
        : [...prev.course_ids, courseId];
      return { ...prev, course_ids: nextIds };
    });
    if (error) setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.first_name.trim() || !form.last_name.trim()) {
      setError("First name and last name are required.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    if (form.course_ids.length === 0) {
      setError("Please select at least one course.");
      return;
    }

    const payload = {
      first_name: form.first_name.trim(),
      last_name: form.last_name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim() || null,
      course_ids: form.course_ids,
    };

    setSubmitting(true);
    try {
      if (isEditing) {
        await updateStudent(student.student_id, payload);
        showToast("Student updated and course enrollments saved.");
      } else {
        await createStudent(payload);
        showToast("Student registered and enrolled.");
      }
      onSaved?.();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-zinc-400">
            First Name *
          </label>
          <input
            type="text"
            name="first_name"
            value={form.first_name}
            onChange={handleChange}
            placeholder="e.g. Meera"
            maxLength={80}
            required
            className={inputClass}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-zinc-400">
            Last Name *
          </label>
          <input
            type="text"
            name="last_name"
            value={form.last_name}
            onChange={handleChange}
            placeholder="e.g. Kulkarni"
            maxLength={80}
            required
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-zinc-400">
          Email Address *
        </label>
        <input
          type="email"
          name="email"
          value={form.email}
          onChange={handleChange}
          placeholder="meera@example.com"
          maxLength={255}
          required
          className={inputClass}
        />
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-zinc-400">
          Phone Number
        </label>
        <input
          type="text"
          name="phone"
          value={form.phone}
          onChange={handleChange}
          placeholder="e.g. 9876543210"
          maxLength={20}
          className={inputClass}
        />
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-zinc-400">
          Enrolled Courses * (Select one or more)
        </label>
        <div className="mt-1.5 max-h-44 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100 dark:border-zinc-800 dark:bg-zinc-900 dark:divide-zinc-800">
          {loadingCourses ? (
            <p className="p-3 text-xs text-slate-500 dark:text-zinc-400">Loading courses...</p>
          ) : courses.length === 0 ? (
            <p className="p-3 text-xs text-amber-600 dark:text-amber-400">
              No courses available yet. Create a course first.
            </p>
          ) : (
            courses.map((course) => {
              const checked = form.course_ids.includes(course.course_id);
              return (
                <label
                  key={course.course_id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm cursor-pointer hover:bg-slate-50 dark:hover:bg-zinc-800/70"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleCourse(course.course_id)}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="font-mono text-xs font-bold text-indigo-700 dark:text-indigo-400">
                      {course.course_code}
                    </span>
                    <span className="truncate text-slate-800 dark:text-zinc-200">
                      {course.course_name}
                    </span>
                  </div>
                  <span className="shrink-0 text-xs text-slate-500 dark:text-zinc-400">
                    {course.course_duration} mo
                  </span>
                </label>
              );
            })
          )}
        </div>
      </div>

      <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-zinc-800">
        <button
          type="button"
          onClick={onClose}
          disabled={submitting}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting || loadingCourses}
          className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
        >
          {submitting
            ? "Saving..."
            : isEditing
            ? "Save Changes"
            : "Register Student"}
        </button>
      </div>
    </form>
  );
}

export default function StudentFormModal({
  isOpen,
  onClose,
  student = null,
  defaultCourseId = "",
  onSaved,
}) {
  const isEditing = Boolean(student);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? "Edit Student & Courses" : "Register New Student"}
      subtitle={
        isEditing
          ? "Update student profile or enroll them in multiple courses."
          : "Enroll a student into one or more active courses."
      }
    >
      {isOpen && (
        <StudentFormBody
          key={`${student?.student_id || "new"}-${defaultCourseId}`}
          student={student}
          defaultCourseId={defaultCourseId}
          onClose={onClose}
          onSaved={onSaved}
        />
      )}
    </Modal>
  );
}
