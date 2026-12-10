import { useState } from "react";
import { AlertCircle } from "lucide-react";
import Modal from "./Modal";
import { createCourse, updateCourse } from "../api/courses.api";
import { getErrorMessage } from "../api/axios";
import { useToast } from "../context/ToastContext";

function CourseFormBody({ course, onClose, onSaved }) {
  const { showToast } = useToast();
  const isEditing = Boolean(course);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    course_name: course?.course_name || "",
    course_code: course?.course_code || "",
    course_duration: course?.course_duration ? String(course.course_duration) : "12",
    description: course?.description || "",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: name === "course_code" ? value.toUpperCase() : value,
    }));
    if (error) setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const durationNum = Number(form.course_duration);
    if (!form.course_name.trim() || !form.course_code.trim()) {
      setError("Course name and unique course code are required.");
      return;
    }
    if (!Number.isInteger(durationNum) || durationNum <= 0) {
      setError("Course duration must be a positive whole number (in months).");
      return;
    }

    const payload = {
      course_name: form.course_name.trim(),
      course_code: form.course_code.trim().toUpperCase(),
      course_duration: durationNum,
      description: form.description.trim() || null,
    };

    setSubmitting(true);
    try {
      if (isEditing) {
        await updateCourse(course.course_id, payload);
        showToast("Course updated successfully.");
      } else {
        await createCourse(payload);
        showToast("Course created successfully.");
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

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-zinc-400">
          Course Name *
        </label>
        <input
          type="text"
          name="course_name"
          value={form.course_name}
          onChange={handleChange}
          placeholder="e.g. Cloud Architecture"
          maxLength={150}
          required
          className={inputClass}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-zinc-400">
            Course Code *
          </label>
          <input
            type="text"
            name="course_code"
            value={form.course_code}
            onChange={handleChange}
            placeholder="e.g. CA201"
            maxLength={30}
            required
            className={`${inputClass} font-mono uppercase`}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-zinc-400">
            Duration (Months) *
          </label>
          <input
            type="number"
            name="course_duration"
            value={form.course_duration}
            onChange={handleChange}
            min={1}
            max={120}
            required
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-zinc-400">
          Description
        </label>
        <textarea
          name="description"
          rows={3}
          value={form.description}
          onChange={handleChange}
          maxLength={500}
          placeholder="Brief syllabus or program overview..."
          className={inputClass}
        />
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
          disabled={submitting}
          className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
        >
          {submitting
            ? "Saving..."
            : isEditing
            ? "Update Course"
            : "Create Course"}
        </button>
      </div>
    </form>
  );
}

export default function CourseFormModal({ isOpen, onClose, course = null, onSaved }) {
  const isEditing = Boolean(course);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? "Edit Course" : "Create New Course"}
      subtitle="Define course metadata, unique code, and duration in months."
    >
      {isOpen && (
        <CourseFormBody
          key={course?.course_id || "new"}
          course={course}
          onClose={onClose}
          onSaved={onSaved}
        />
      )}
    </Modal>
  );
}
