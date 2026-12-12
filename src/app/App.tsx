import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { lazy, Suspense, type ReactNode } from "react";
import { BrowserRouter, Route, Routes } from "react-router";

import { ApiError } from "@/api";
import { AuthProvider } from "@/auth/AuthProvider";
import { RequirePlatformAdmin } from "@/auth/guards";
import { AdminShell } from "@/components/layout/AdminShell";
import { Spinner } from "@/components/ui";
import LoginPage from "@/pages/LoginPage";
import NotFoundPage from "@/pages/NotFoundPage";

const Dashboard = lazy(() => import("@/features/dashboard/DashboardPage"));
const Companies = lazy(() => import("@/features/companies/CompaniesPage"));
const CompanyDetail = lazy(() => import("@/features/companies/CompanyDetailPage"));
const Accounts = lazy(() => import("@/features/accounts/AccountsPage"));
const Plans = lazy(() => import("@/features/plans/PlansPage"));
const Apps = lazy(() => import("@/features/apps/AppsPage"));
const SystemStatus = lazy(() => import("@/features/system/SystemStatusPage"));
const Deploy = lazy(() => import("@/features/system/DeployPage"));
const SystemLogs = lazy(() => import("@/features/system/LogsPage"));
const Terminal = lazy(() => import("@/features/system/TerminalPage"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (n, err) => !(err instanceof ApiError && err.status < 500) && n < 2,
      refetchOnWindowFocus: false,
    },
  },
});

const L = ({ children }: { children: ReactNode }) => <Suspense fallback={<Spinner className="m-8" />}>{children}</Suspense>;

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<RequirePlatformAdmin><AdminShell /></RequirePlatformAdmin>}>
              <Route index element={<L><Dashboard /></L>} />
              <Route path="cong-ty" element={<L><Companies /></L>} />
              <Route path="cong-ty/:id" element={<L><CompanyDetail /></L>} />
              <Route path="tai-khoan" element={<L><Accounts /></L>} />
              <Route path="goi-dich-vu" element={<L><Plans /></L>} />
              <Route path="ung-dung" element={<L><Apps /></L>} />
              <Route path="he-thong" element={<L><SystemStatus /></L>} />
              <Route path="he-thong/cap-nhat" element={<L><Deploy /></L>} />
              <Route path="he-thong/nhat-ky" element={<L><SystemLogs /></L>} />
              <Route path="he-thong/terminal" element={<L><Terminal /></L>} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
