import { useQuery } from "@tanstack/react-query";
import { LuAlarmClock, LuBuilding2, LuCircleCheck, LuUsers } from "react-icons/lu";
import { Link } from "react-router";

import { api, useList } from "@/api";
import { Card, ErrorBox, PageHeader, Spinner, Stat } from "@/components/ui";
import { ActiveBadge } from "@/components/ui/status";
import { bytes, date } from "@/lib/format";

export default function DashboardPage() {
  const stats = useQuery({ queryKey: ["stats"], queryFn: api.stats });
  const expiring = useList(api.companies, { ordering: "plan_expires_at", page_size: 10, is_active: true });
  const s = stats.data;
  const soon = expiring.data?.results.filter((c) => c.plan_expires_at) ?? [];

  return (
    <div>
      <PageHeader title="Tổng quan" description="Tình hình các công ty khách hàng" />
      <ErrorBox error={stats.error} />
      {stats.isLoading && <Spinner />}
      {s && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 max-sm:mobile:grid-cols-2">
          <Stat label="Công ty" value={s.companies.total} icon={<LuBuilding2 />} />
          <Stat label="Đang hoạt động" value={s.companies.active} icon={<LuCircleCheck />} />
          <Stat label="Hết hạn trong 30 ngày" value={s.companies.expiring} icon={<LuAlarmClock />} />
          <Stat label="Tài khoản nhân viên" value={s.users_total} icon={<LuUsers />} />
        </div>
      )}
      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <Card className="p-4">
          <h2 className="mb-3 text-base font-semibold text-slate-900">Công ty theo gói</h2>
          <ul className="space-y-2 text-sm">
            {s?.plans.map((p) => (
              <li key={p.id} className="flex justify-between"><span>{p.name}</span><span className="font-medium">{p.n}</span></li>
            ))}
          </ul>
        </Card>
        <Card className="p-4">
          <h2 className="mb-3 text-base font-semibold text-slate-900">Sắp hết hạn gói</h2>
          {soon.length === 0 && <p className="text-sm text-slate-500">Không có.</p>}
          <ul className="divide-y divide-slate-100 text-sm">
            {soon.map((c) => (
              <li key={c.id} className="flex items-center gap-3 py-2 max-sm:mobile:flex-wrap max-sm:mobile:gap-x-2 max-sm:mobile:gap-y-0.5">
                <Link to={`/cong-ty/${c.id}`} className="font-medium text-brand-600 hover:underline">{c.name}</Link>
                <ActiveBadge active={c.is_active} />
                <span className="ml-auto text-slate-500 max-sm:mobile:ml-0 max-sm:mobile:w-full max-sm:mobile:text-xs">{c.plan_name} · {date(c.plan_expires_at)} · {bytes(c.storage_used_bytes)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
