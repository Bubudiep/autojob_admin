import type { ReactNode } from "react";
import { Navigate } from "react-router";

import { FullPageSpinner } from "@/components/ui/Spinner";

import { useAuth } from "./AuthProvider";
import { hasSession } from "./session";

/** Chỉ quản trị nền tảng (tài khoản không thuộc công ty, is_staff) mới vào được. */
export function RequirePlatformAdmin({ children }: { children: ReactNode }) {
  const { me, loading, error } = useAuth();
  if (!hasSession()) return <Navigate to="/login" replace />;
  if (loading) return <FullPageSpinner />;
  if (error || !me) return <Navigate to="/login" replace />;
  if (!me.is_platform_admin) return <Navigate to="/login?error=not-admin" replace />;
  return children;
}
