import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from "react";
import { useNavigate } from "react-router";

import { api, type Me } from "@/api";
import { UNAUTHORIZED_EVENT } from "@/api/http";

import { hasSession, revokeAndClear } from "./session";

type AuthState = { me: Me | null; loading: boolean; error: Error | null; logout: () => Promise<void> };
const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const loggedIn = hasSession();
  const me = useQuery({ queryKey: ["me"], queryFn: api.me, enabled: loggedIn, staleTime: 5 * 60_000 });

  const logout = useCallback(async () => {
    await revokeAndClear();
    qc.clear();
    navigate("/login", { replace: true });
  }, [qc, navigate]);

  useEffect(() => {
    const on = () => void logout();
    window.addEventListener(UNAUTHORIZED_EVENT, on);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, on);
  }, [logout]);

  const value = useMemo<AuthState>(
    () => ({ me: me.data ?? null, loading: loggedIn && me.isLoading, error: (me.error as Error) ?? null, logout }),
    [me.data, me.isLoading, me.error, loggedIn, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth phải nằm trong AuthProvider");
  return ctx;
}
