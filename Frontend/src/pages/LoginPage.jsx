import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, ArrowRight, GraduationCap, Lock, Shield, UserCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { getCourses } from "../api/courses.api";
import { getErrorMessage } from "../api/axios";
import { useToast } from "../context/ToastContext";
import ThemeToggle from "../components/ThemeToggle";

export default function LoginPage() {
  const { login, register, isAuthenticated, isAdmin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [mode, setMode] = useState("login"); // 'login' | 'register'
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [courses, setCourses] = useState([]);

  const [loginForm, setLoginForm] = useState({ email: "", password: "" });
  const [regForm, setRegForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    course_id: "",
    password: "",
  });

  useEffect(() => {
    if (isAuthenticated) {
      navigate(isAdmin ? "/" : "/my-enrollment", { replace: true });
    }
  }, [isAuthenticated, isAdmin, navigate]);

  useEffect(() => {
    if (mode === "register" && courses.length === 0) {
      getCourses()
        .then((res) => setCourses(res.data.data || []))
        .catch(() => {});
    }
  }, [mode, courses.length]);

  const fillDemo = (role) => {
    setMode("login");
    setError("");
    if (role === "admin") {
      setLoginForm({ email: "admin@coursepilot.edu", password: "Admin@123" });
    } else {
      setLoginForm({ email: "aarav@example.com", password: "Student@123" });
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const user = await login(loginForm);
      showToast(`Welcome back, ${user.full_name}`);
      navigate(user.role === "admin" ? "/" : "/my-enrollment", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, "Invalid credentials"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!regForm.course_id) {
      setError("Please select a course to enroll in.");
      return;
    }
    setSubmitting(true);
    try {
      const user = await register({
        ...regForm,
        course_id: Number(regForm.course_id),
      });
      showToast(`Account created! Welcome, ${user.full_name}`);
      navigate("/my-enrollment", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, "Registration failed"));
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500";

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row dark:bg-black">
      {/* Left Brand / Architecture Panel */}
      <div className="lg:w-5/12 bg-slate-900 text-white p-8 sm:p-12 flex flex-col justify-between dark:bg-zinc-950 dark:border-r dark:border-zinc-900">
        <div>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500 text-white shadow-lg shadow-indigo-500/30">
                <GraduationCap className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-tight">CoursePilot</h1>
                <p className="text-xs text-slate-400">Student &amp; Course Management Platform</p>
              </div>
            </div>
            <div className="lg:hidden">
              <ThemeToggle compact />
            </div>
          </div>

          <div className="mt-12 space-y-5">
            <span className="inline-flex items-center rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
              Full-Stack Relational Architecture
            </span>
            <h2 className="text-3xl font-bold tracking-tight leading-tight">
              Manage enrollments, courses, and role-based access cleanly.
            </h2>
            <p className="text-sm leading-relaxed text-slate-300">
              Backed by live PostgreSQL on Supabase with foreign-key referential integrity,
              PL/pgSQL stored functions, atomic transactions, and JWT role enforcement.
            </p>
          </div>

          <div className="mt-10 space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-800/50 p-4 dark:border-zinc-800 dark:bg-zinc-900/70">
              <Shield className="mt-0.5 h-5 w-5 shrink-0 text-indigo-400" />
              <div>
                <p className="text-sm font-semibold">Admin Role</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Full CRUD over courses &amp; students, course reassignment, roster analytics, and safe/restricted deletion.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-800/50 p-4 dark:border-zinc-800 dark:bg-zinc-900/70">
              <UserCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
              <div>
                <p className="text-sm font-semibold">Student Role</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  View personal enrollment details, browse the course catalog, and self-enroll or switch courses.
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="mt-10 text-xs text-slate-500">
          PostgreSQL 17 &bull; Express.js &bull; React 19 &bull; Tailwind CSS
        </p>
      </div>

      {/* Right Auth Panel */}
      <div className="relative flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="hidden lg:block absolute top-6 right-6">
          <ThemeToggle />
        </div>

        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
          {/* Tabs */}
          <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1 dark:bg-zinc-900">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
              }}
              className={`rounded-lg py-2 text-sm font-semibold transition-all ${
                mode === "login"
                  ? "bg-white text-slate-900 shadow-sm dark:bg-zinc-800 dark:text-white"
                  : "text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError("");
              }}
              className={`rounded-lg py-2 text-sm font-semibold transition-all ${
                mode === "register"
                  ? "bg-white text-slate-900 shadow-sm dark:bg-zinc-800 dark:text-white"
                  : "text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200"
              }`}
            >
              Student Sign Up
            </button>
          </div>

          {error && (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          {mode === "login" ? (
            <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-zinc-400">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={loginForm.email}
                  onChange={(e) => setLoginForm((p) => ({ ...p, email: e.target.value }))}
                  placeholder="admin@coursepilot.edu"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-zinc-400">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={loginForm.password}
                  onChange={(e) => setLoginForm((p) => ({ ...p, password: e.target.value }))}
                  placeholder="••••••••"
                  className={inputClass}
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
              >
                <Lock className="h-4 w-4" />
                {submitting ? "Signing in..." : "Sign In"}
              </button>

              {/* Quick Demo Credentials */}
              <div className="mt-6 border-t border-slate-100 pt-5 dark:border-zinc-800">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-zinc-500">
                  Quick Demo Credentials
                </p>
                <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => fillDemo("admin")}
                    className="flex flex-col items-start rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left hover:border-indigo-300 hover:bg-indigo-50/40 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-indigo-700 transition-colors"
                  >
                    <span className="text-xs font-bold text-indigo-700 dark:text-indigo-400">
                      Admin Demo
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-zinc-400 truncate w-full">
                      admin@coursepilot.edu
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fillDemo("student")}
                    className="flex flex-col items-start rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left hover:border-emerald-300 hover:bg-emerald-50/40 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-emerald-700 transition-colors"
                  >
                    <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                      Student Demo
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-zinc-400 truncate w-full">
                      aarav@example.com
                    </span>
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="mt-6 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-zinc-400">
                    First Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={regForm.first_name}
                    onChange={(e) => setRegForm((p) => ({ ...p, first_name: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-zinc-400">
                    Last Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={regForm.last_name}
                    onChange={(e) => setRegForm((p) => ({ ...p, last_name: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-zinc-400">
                  Email *
                </label>
                <input
                  type="email"
                  required
                  value={regForm.email}
                  onChange={(e) => setRegForm((p) => ({ ...p, email: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-zinc-400">
                  Phone
                </label>
                <input
                  type="text"
                  value={regForm.phone}
                  onChange={(e) => setRegForm((p) => ({ ...p, phone: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-zinc-400">
                  Select Course *
                </label>
                <select
                  required
                  value={regForm.course_id}
                  onChange={(e) => setRegForm((p) => ({ ...p, course_id: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
                >
                  <option value="">Choose a course...</option>
                  {courses.map((c) => (
                    <option key={c.course_id} value={c.course_id}>
                      {c.course_code} — {c.course_name} ({c.course_duration} mo)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-zinc-400">
                  Password (min 6 chars) *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={regForm.password}
                  onChange={(e) => setRegForm((p) => ({ ...p, password: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
              >
                {submitting ? "Creating Account..." : "Register & Enroll"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
