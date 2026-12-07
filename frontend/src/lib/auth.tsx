"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { User, UserRole } from "@/types";
import { apiFetch } from "@/lib/api";
import { safeStorage } from "@/lib/storage";

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (loginId: string, password: string) => Promise<User>;
  registerUser: (data: {
    full_name: string;
    phone: string;
    email?: string;
    role?: string;
    password: string;
    custom_login_id?: string;
    course_interest?: string;
    batch_id?: string;
    academy_track?: string;
    admin_auth_login_id?: string;
    admin_auth_password?: string;
  }) => Promise<User>;
  forgotPassword: (
    loginIdOrPhone: string,
    newPassword?: string
  ) => Promise<{ message: string; login_id?: string; reset: boolean }>;
  updateSession: (newToken: string, newUser: User) => void;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    try {
      if (typeof window !== "undefined") {
        const savedToken =
          safeStorage.getItem("vaishnavi_token") ||
          safeStorage.getItem("feeflow_token");
        const savedUser =
          safeStorage.getItem("vaishnavi_user") ||
          safeStorage.getItem("feeflow_user");

        if (savedToken && savedUser) {
          try {
            const parsed = JSON.parse(savedUser);
            if (
              parsed &&
              typeof parsed === "object" &&
              !Array.isArray(parsed) &&
              parsed.role &&
              parsed.full_name
            ) {
              setToken(savedToken);
              setUser(parsed);
            } else {
              throw new Error("Corrupted or invalid user session");
            }
          } catch {
            safeStorage.removeItem("feeflow_token");
            safeStorage.removeItem("feeflow_user");
            safeStorage.removeItem("vaishnavi_token");
            safeStorage.removeItem("vaishnavi_user");
            setToken(null);
            setUser(null);
          }
        }
      }
    } catch {
      // Ignore storage access error in private browsing
    } finally {
      setIsLoading(false);
    }
  }, []);

  const login = async (loginId: string, password: string): Promise<User> => {
    const res = await apiFetch("/auth/login", {
      method: "POST",
      body: JSON.stringify({ login_id: loginId, password }),
    });

    const accessToken = res?.access_token;
    const userData = res?.user;
    if (!accessToken || !userData || !userData.role) {
      throw new Error("Invalid login response from server.");
    }

    safeStorage.setItem("feeflow_token", accessToken);
    safeStorage.setItem("feeflow_user", JSON.stringify(userData));
    safeStorage.setItem("vaishnavi_token", accessToken);
    safeStorage.setItem("vaishnavi_user", JSON.stringify(userData));

    setToken(accessToken);
    setUser(userData);
    return userData;
  };

  const registerUser = async (data: {
    full_name: string;
    phone: string;
    email?: string;
    role?: string;
    password: string;
    custom_login_id?: string;
    course_interest?: string;
    batch_id?: string;
    academy_track?: string;
    admin_auth_login_id?: string;
    admin_auth_password?: string;
  }): Promise<User> => {
    const res = await apiFetch("/auth/register", {
      method: "POST",
      body: JSON.stringify(data),
    });

    const accessToken = res?.access_token;
    const userData = res?.user;
    if (!accessToken || !userData || !userData.role) {
      throw new Error("Invalid registration response from server.");
    }

    safeStorage.setItem("feeflow_token", accessToken);
    safeStorage.setItem("feeflow_user", JSON.stringify(userData));
    safeStorage.setItem("vaishnavi_token", accessToken);
    safeStorage.setItem("vaishnavi_user", JSON.stringify(userData));

    setToken(accessToken);
    setUser(userData);
    return userData;
  };

  const forgotPassword = async (
    loginIdOrPhone: string,
    newPassword?: string
  ): Promise<{ message: string; login_id?: string; reset: boolean }> => {
    return await apiFetch("/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({
        login_id_or_phone: loginIdOrPhone,
        new_password: newPassword,
      }),
    });
  };

  const logout = async () => {
    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } catch (e) {
      // Ignore
    }
    safeStorage.removeItem("feeflow_token");
    safeStorage.removeItem("feeflow_user");
    safeStorage.removeItem("vaishnavi_token");
    safeStorage.removeItem("vaishnavi_user");
    setToken(null);
    setUser(null);
    window.location.href = "/login";
  };

  const updateSession = (newToken: string, newUser: User) => {
    if (newToken) {
      safeStorage.setItem("feeflow_token", newToken);
      safeStorage.setItem("vaishnavi_token", newToken);
      setToken(newToken);
    }
    if (newUser) {
      safeStorage.setItem("feeflow_user", JSON.stringify(newUser));
      safeStorage.setItem("vaishnavi_user", JSON.stringify(newUser));
      setUser(newUser);
    }
  };

  const refreshUser = async () => {
    try {
      const u = await apiFetch("/auth/me");
      if (u && typeof u === "object" && !Array.isArray(u) && u.role && u.full_name) {
        setUser(u);
        safeStorage.setItem("feeflow_user", JSON.stringify(u));
        safeStorage.setItem("vaishnavi_user", JSON.stringify(u));
      }
    } catch {
      // Ignore
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        login,
        registerUser,
        forgotPassword,
        updateSession,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
