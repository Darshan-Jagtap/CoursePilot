/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { fetchCurrentUser, loginUser, registerStudentAccount } from "../api/auth.api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("scms_token"));
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem("scms_user");
    try {
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [studentProfile, setStudentProfile] = useState(null);
  const [enrolledCourses, setEnrolledCourses] = useState([]);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem("scms_token")));

  const logout = useCallback(() => {
    localStorage.removeItem("scms_token");
    localStorage.removeItem("scms_user");
    setToken(null);
    setUser(null);
    setStudentProfile(null);
    setEnrolledCourses([]);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!localStorage.getItem("scms_token")) return;
    try {
      const res = await fetchCurrentUser();
      const { user: fetchedUser, student, enrolled_courses } = res.data.data;
      setUser(fetchedUser);
      setStudentProfile(student);
      setEnrolledCourses(enrolled_courses || student?.enrolled_courses || []);
      localStorage.setItem("scms_user", JSON.stringify(fetchedUser));
    } catch {
      logout();
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    if (!localStorage.getItem("scms_token")) return;
    let active = true;
    fetchCurrentUser()
      .then((res) => {
        if (!active) return;
        const { user: fetchedUser, student, enrolled_courses } = res.data.data;
        setUser(fetchedUser);
        setStudentProfile(student);
        setEnrolledCourses(enrolled_courses || student?.enrolled_courses || []);
        localStorage.setItem("scms_user", JSON.stringify(fetchedUser));
      })
      .catch(() => {
        if (active) logout();
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [logout]);

  useEffect(() => {
    const handleUnauthorized = () => logout();
    window.addEventListener("scms:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("scms:unauthorized", handleUnauthorized);
  }, [logout]);

  const login = async (credentials) => {
    const res = await loginUser(credentials);
    const { token: newToken, user: loggedUser } = res.data.data;
    localStorage.setItem("scms_token", newToken);
    localStorage.setItem("scms_user", JSON.stringify(loggedUser));
    setToken(newToken);
    setUser(loggedUser);
    await refreshProfile();
    return loggedUser;
  };

  const register = async (payload) => {
    const res = await registerStudentAccount(payload);
    const { token: newToken, user: createdUser } = res.data.data;
    localStorage.setItem("scms_token", newToken);
    localStorage.setItem("scms_user", JSON.stringify(createdUser));
    setToken(newToken);
    setUser(createdUser);
    await refreshProfile();
    return createdUser;
  };

  const value = {
    token,
    user,
    studentProfile,
    enrolledCourses,
    loading,
    isAuthenticated: Boolean(token && user),
    isAdmin: user?.role === "admin",
    isStudent: user?.role === "student",
    login,
    register,
    logout,
    refreshProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
