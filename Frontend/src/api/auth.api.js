import api from "./axios";

export const loginUser = (credentials) => api.post("/auth/login", credentials);
export const registerStudentAccount = (payload) => api.post("/auth/register", payload);
export const fetchCurrentUser = () => api.get("/auth/me");
export const checkHealth = () => api.get("/health");
