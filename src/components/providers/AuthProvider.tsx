"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { UserRole } from "@prisma/client";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl?: string | null;
  candidateProfile?: {
    id: string;
    headline?: string | null;
    location?: string | null;
    isOpenToWork?: boolean;
  } | null;
  recruiterProfile?: {
    id: string;
    companyId?: string | null;
    jobTitle?: string | null;
    isVerified?: boolean;
    company?: { id: string; name: string; slug: string; logoUrl?: string | null } | null;
  } | null;
}

interface AuthContextValue {
  user: AuthUser | null;
  unreadNotifications: number;
  loading: boolean;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
  setUnreadNotifications: (n: number) => void;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  unreadNotifications: 0,
  loading: true,
  refresh: async () => undefined,
  logout: async () => undefined,
  setUnreadNotifications: () => undefined,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store", credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user || null);
        setUnreadNotifications(data.unreadNotifications || 0);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    setUser(null);
    setUnreadNotifications(0);
    window.location.href = "/";
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <AuthContext.Provider
      value={{ user, unreadNotifications, loading, refresh, logout, setUnreadNotifications }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
