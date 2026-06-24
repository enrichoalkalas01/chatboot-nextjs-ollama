"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { API_URL } from "./api";

export type User = { username: string; role: string; tenant: string | null };

type AuthContextType = {
  user: User | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<User>;
  register: (username: string, password: string, tenant: string) => Promise<User>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

async function postAuth(path: string, body: Record<string, string>) {
  const r = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error || "Terjadi kesalahan");
  return j as { token: string; user: User };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      setLoading(false);
      return;
    }
    fetch(`${API_URL}/auth/me`, { headers: { Authorization: `Bearer ${token}` } })
      .then(async (r) => {
        if (r.ok) setUser((await r.json()).user);
        else localStorage.removeItem("token");
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function login(username: string, password: string) {
    const j = await postAuth("/auth/login", { username, password });
    localStorage.setItem("token", j.token);
    setUser(j.user);
    return j.user;
  }

  async function register(username: string, password: string, tenant: string) {
    const j = await postAuth("/auth/register", { username, password, tenant });
    localStorage.setItem("token", j.token);
    setUser(j.user);
    return j.user;
  }

  function logout() {
    localStorage.removeItem("token");
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
