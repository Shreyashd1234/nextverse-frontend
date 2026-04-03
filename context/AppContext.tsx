"use client";

import { api, type AuthUser, type DashboardStats, type PriorityTask } from "@/lib/api";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type AppContextValue = {
  user: AuthUser | null;
  isAuthenticated: boolean;
  defaultRoute: string;
  initialized: boolean;
  authLoading: boolean;
  dashboardStats: DashboardStats | null;
  priorityTasks: PriorityTask[];
  dashboardLoading: boolean;
  dashboardError: string | null;
  login: (payload: { email: string; password: string; unique_code?: string }) => Promise<void>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
  refreshDashboard: () => Promise<void>;
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [initialized, setInitialized] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(null);
  const [priorityTasks, setPriorityTasks] = useState<PriorityTask[]>([]);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState<string | null>(null);

  const saveAuth = useCallback((nextUser: AuthUser) => {
    setUser(nextUser);
  }, []);

  const clearAuth = useCallback(() => {
    setUser(null);
    setDashboardStats(null);
    setPriorityTasks([]);
  }, []);

  const refreshMe = useCallback(async () => {
    setAuthLoading(true);
    try {
      const response = await api.me();
      setUser(response.user);
    } catch {
      clearAuth();
    } finally {
      setAuthLoading(false);
    }
  }, [clearAuth]);

  const login = useCallback(
    async (payload: { email: string; password: string; unique_code?: string }) => {
      setAuthLoading(true);
      try {
        const response = await api.login(payload);
        saveAuth(response.user);
      } finally {
        setAuthLoading(false);
      }
    },
    [saveAuth]
  );

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      // Ignore logout network errors and clear local state anyway.
    } finally {
      clearAuth();
    }
  }, [clearAuth]);

  const refreshDashboard = useCallback(async () => {
    if (!user) {
      setDashboardStats(null);
      setPriorityTasks([]);
      return;
    }

    setDashboardLoading(true);
    setDashboardError(null);

    try {
      const [stats, tasks] = await Promise.all([api.getDashboardStats(), api.getPriorityTasks()]);
      setDashboardStats(stats);
      setPriorityTasks(Array.isArray(tasks) ? tasks : []);
    } catch (error) {
      setDashboardError(error instanceof Error ? error.message : "Failed to load dashboard");
      setDashboardStats(null);
      setPriorityTasks([]);
    } finally {
      setDashboardLoading(false);
    }
  }, [user]);

  useEffect(() => {
    async function init() {
      try {
        await refreshMe();
      } catch {
        clearAuth();
      } finally {
        setInitialized(true);
      }
    }

    init();
  }, [clearAuth, refreshMe]);

  useEffect(() => {
    const onAuthExpired = () => {
      clearAuth();
    };

    window.addEventListener("nextverse:auth-expired", onAuthExpired as EventListener);

    return () => {
      window.removeEventListener("nextverse:auth-expired", onAuthExpired as EventListener);
    };
  }, [clearAuth]);

  const value = useMemo<AppContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      defaultRoute:
        user?.role === "client"
          ? "/client/dashboard"
          : user?.role === "growth"
            ? "/dashboard"
            : "/admin/dashboard",
      initialized,
      authLoading,
      dashboardStats,
      priorityTasks,
      dashboardLoading,
      dashboardError,
      login,
      logout,
      refreshMe,
      refreshDashboard,
    }),
    [
      user,
      initialized,
      authLoading,
      dashboardStats,
      priorityTasks,
      dashboardLoading,
      dashboardError,
      login,
      logout,
      refreshMe,
      refreshDashboard,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useAppContext must be used within AppProvider");
  }
  return context;
}
