import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "../api/client";

const AuthContext = createContext(null);

function readUser() {
  try {
    return JSON.parse(localStorage.getItem("mkeka_user") || "null");
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readUser);
  const [token, setToken] = useState(() => localStorage.getItem("mkeka_token"));

  // Global 401 handler (from api interceptor) clears the session.
  useEffect(() => {
    const clear = () => {
      setUser(null);
      setToken(null);
    };
    window.addEventListener("mkeka:unauthorized", clear);
    return () => window.removeEventListener("mkeka:unauthorized", clear);
  }, []);

  const persist = useCallback(({ access_token, user: u }) => {
    localStorage.setItem("mkeka_token", access_token);
    localStorage.setItem("mkeka_user", JSON.stringify(u));
    setToken(access_token);
    setUser(u);
  }, []);

  const login = useCallback(
    async (phone, password) => {
      const { data } = await api.post("/auth/login", { phone, password });
      persist(data);
      return data.user;
    },
    [persist]
  );

  const register = useCallback(
    async ({ phone, name, password }) => {
      const { data } = await api.post("/auth/register", { phone, name, password });
      persist(data);
      return data.user;
    },
    [persist]
  );

  const logout = useCallback(() => {
    localStorage.removeItem("mkeka_token");
    localStorage.removeItem("mkeka_user");
    setToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, token, isAuthed: !!token, isAdmin: !!user?.is_admin, login, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
