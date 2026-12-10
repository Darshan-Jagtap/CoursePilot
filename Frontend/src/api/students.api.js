import api from "./axios";

export const getStudents = (params = {}) => api.get("/students", { params });
export const getStudent = (id) => api.get(`/students/${id}`);
export const createStudent = (student) => api.post("/students", student);
export const updateStudent = (id, student) => api.put(`/students/${id}`, student);
export const deleteStudent = (id, mode = "safe") =>
  api.delete(`/students/${id}`, { params: mode === "restrict" ? { mode: "restrict" } : {} });
export const enrollMyCourse = (courseId) => api.post("/students/me/enroll", { course_id: courseId });
export const dropMyCourse = (courseId) => api.delete(`/students/me/enroll/${courseId}`);
export const getDashboardStats = () => api.get("/dashboard/stats");
