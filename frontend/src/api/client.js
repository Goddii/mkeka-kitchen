import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "/api";

export const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("mkeka_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    // Only auto-logout on 401s from protected endpoints. A failed login
    // attempt (wrong password) must NOT wipe an existing session.
    const url = error.config?.url || "";
    const isAuthCall = url.startsWith("/auth/");
    if (error.response?.status === 401 && !isAuthCall && localStorage.getItem("mkeka_token")) {
      localStorage.removeItem("mkeka_token");
      localStorage.removeItem("mkeka_user");
      window.dispatchEvent(new Event("mkeka:unauthorized"));
    }
    return Promise.reject(error);
  }
);

export function apiError(error, fallback = "Something went wrong. Please try again.") {
  return error?.response?.data?.error || error?.message || fallback;
}
