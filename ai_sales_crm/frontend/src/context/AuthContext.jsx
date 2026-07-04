"use client";

import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { usersAPI, authAPI } from "@/services/api";
import { setTokens, clearTokens, getAccessToken } from "@/services/api";
import { useRouter } from "next/navigation";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const fetchUser = useCallback(async () => {
    if (!getAccessToken()) { setLoading(false); return; }
    try {
      const data = await usersAPI.getMe();
      setUser(data);
    } catch {
      clearTokens();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchUser(); }, [fetchUser]);

  const login = async (email, password) => {
    const data = await authAPI.login({ email, password });
    setTokens(data.access_token, data.refresh_token);
    const me = await usersAPI.getMe();
    setUser(me);
    router.push("/dashboard");
  };

  const register = async (formData) => {
    const data = await authAPI.register(formData);
    setTokens(data.access_token, data.refresh_token);
    const me = await usersAPI.getMe();
    setUser(me);
    router.push("/dashboard");
  };

  const logout = () => {
    clearTokens();
    setUser(null);
    router.push("/login");
  };

  const updateUser = (updates) => setUser((prev) => ({ ...prev, ...updates }));

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateUser, fetchUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};