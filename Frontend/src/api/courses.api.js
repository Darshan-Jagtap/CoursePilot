import api from "./axios";

export const getCourses = (params = {}) => api.get("/courses", { params });
export const getCourse = (id) => api.get(`/courses/${id}`);
export const createCourse = (course) => api.post("/courses", course);
export const updateCourse = (id, course) => api.put(`/courses/${id}`, course);
export const deleteCourse = (id) => api.delete(`/courses/${id}`);
export const getStudentsByCourse = (id) => api.get(`/courses/${id}/students`);
