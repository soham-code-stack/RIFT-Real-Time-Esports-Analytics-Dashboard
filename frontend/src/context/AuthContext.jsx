import { createContext, useContext, useEffect, useState } from "react";
import api from "../api/axios";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedUser = localStorage.getItem("rift_user");
    if (savedUser) setUser(JSON.parse(savedUser));
    setLoading(false);
  }, []);

  async function login(emailOrUsername, password) {
    const { data } = await api.post("/auth/login", { emailOrUsername, password });
    persistSession(data);
  }

  async function register(payload) {
    const { data } = await api.post("/auth/register", payload);
    persistSession(data);
  }

  function persistSession(data) {
    localStorage.setItem("rift_token", data.token);
    localStorage.setItem("rift_user", JSON.stringify(data.user));
    setUser(data.user);
  }

  function logout() {
    localStorage.removeItem("rift_token");
    localStorage.removeItem("rift_user");
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
