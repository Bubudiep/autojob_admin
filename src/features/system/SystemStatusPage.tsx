import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { LuCpu, LuDatabase, LuHardDrive, LuMemoryStick, LuRefreshCw, LuTimer } from "react-icons/lu";

import { api, type OpsService } from "@/api";
import { Badge, Button, Card, ErrorBox, PageHeader, Spinner } from "@/components/ui";
import { bytes, dateTime } from "@/lib/format";

import { ACTION_LABEL, ActionStatus, duration, Meter, percent, ServiceState } from "./shared";

function Box({ label, icon, value, hint, meter }: { label: string; icon: React.ReactNode; value: React.ReactNode; hint?: string; meter?: number }) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between text-3xs font-semibold uppercase tracking-[0.08em] text-slate-500">
        {label}
        <span className="text-slate-400 [&_svg]:size-4">{icon}</span>
      </div>
      <div className="mt-1 text-xl font-semibold tabular-nums text-slate-900">{value}</div>
      {hint && <div className="mt-0.5 truncate text-2xs text-slate-500">{hint}</div>}
      {meter !== undefined && <Meter value={meter} />}
    </Card>
  );
}

function ServiceRow({ s }: { s: OpsService }) {
  const qc = useQueryClient();
  const [output, setOutput] = useState("");
  const act = useMutation({
    mutationFn: (action: string) => api.ops.service(s.name, action),
    onSuccess: (r) => setOutput(r.output),
    onError: (e) => setOutput(e instanceof Error ? e.message : String(e)),
    onSettled: () => setTimeout(() => qc.invalidateQueries({ queryKey: ["ops"] }), 1500),
  });
  return (
    <tr className="border-t border-slate-100 align-top">
      <td className="py-2.5 pr-3">
        <div className="font-medium text-slate-900">{s.name}</div>
        <div className="text-2xs text-slate-500">{s.kind === "container" ? `Container · ${s.description}` : s.description}</div>
        {s.error && <div className="mt-1 text-2xs text-red-600">{s.error}</div>}
        {output && <pre className="mt-1 max-w-xl whitespace-pre-wrap text-2xs text-slate-600">{output}</pre>}
      </td>
      <td className="py-2.5 pr-3">
        <ServiceState state={s.state} />
        <div className="mt-0.5 text-2xs text-slate-500">{s.sub_state}</div>
      </td>
      <td className="py-2.5 pr-3 text-xs text-slate-600">
        {s.pid ? `PID ${s.pid}` : "—"}
        {s.memory ? ` · ${bytes(s.memory)}` : ""}
        <div className="text-2xs text-slate-500">{s.since}</div>
      </td>
      <td className="py-2.5 text-right">
        <div className="flex flex-wrap justify-end gap-1.5">
          {s.actions.map((a) => (
            <Button
              key={a}
              size="sm"
              variant={a === "stop" ? "danger" : "secondary"}
              loading={act.isPending && act.variables === a}
              disabled={act.isPending}
              onClick={() => confirm(`${ACTION_LABEL[a] ?? a} ${s.name}?`) && act.mutate(a)}
            >
              {ACTION_LABEL[a] ?? a}
            </Button>
          ))}
        </div>
      </td>
    </tr>
  );
}

export default function SystemStatusPage() {
  const status = useQuery({ queryKey: ["ops", "status"], queryFn: api.ops.status, refetchInterval: 10_000 });
  const actions = useQuery({ queryKey: ["ops", "actions", "recent"], queryFn: () => api.ops.actions(), refetchInterval: 15_000 });

  if (status.isLoading) return <Spinner className="m-8" />;
  if (status.error || !status.data) return <ErrorBox error={status.error} />;
  const { host, checks, services } = status.data;
  const mem = host.memory;
  const memUsed = mem.total !== undefined && mem.available !== undefined ? mem.total - mem.available : undefined;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Tình trạng hệ thống"
        description={`${host.hostname} · ${host.os} · Python ${host.python} · Django ${host.django}`}
        actions={
          <Button variant="secondary" icon={<LuRefreshCw />} loading={status.isFetching} onClick={() => status.refetch()}>
            Làm mới
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Box
          label="CPU (tải 1 / 5 / 15 phút)"
          icon={<LuCpu />}
          value={host.load ? host.load.map((n) => n.toFixed(2)).join(" / ") : "—"}
          hint={`${host.cpu_count ?? "?"} nhân`}
          meter={host.load && host.cpu_count ? Math.round((host.load[0] / host.cpu_count) * 100) : undefined}
        />
        <Box
          label="Bộ nhớ"
          icon={<LuMemoryStick />}
          value={mem.total ? `${bytes(memUsed)} / ${bytes(mem.total)}` : "—"}
          hint={mem.swap_total ? `Swap đã dùng ${bytes((mem.swap_total ?? 0) - (mem.swap_free ?? 0))}` : undefined}
          meter={mem.total ? percent(memUsed, mem.total) : undefined}
        />
        <Box
          label="Ổ đĩa"
          icon={<LuHardDrive />}
          value={`${bytes(host.disk.used)} / ${bytes(host.disk.total)}`}
          hint={`Còn trống ${bytes(host.disk.free)}`}
          meter={percent(host.disk.used, host.disk.total)}
        />
        <Box label="Đã chạy" icon={<LuTimer />} value={duration(host.uptime)} hint={`Giờ máy chủ ${dateTime(host.server_time)}`} />
      </div>

      <Card className="p-4">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
          <LuDatabase className="size-4 text-slate-400" /> Kết nối
        </h3>
        <div className="grid gap-3 sm:grid-cols-3">
          {checks.map((c) => (
            <div key={c.name} className="rounded-lg border border-slate-200 px-3 py-2">
              <div className="flex items-center gap-2">
                <span className="font-medium text-slate-900">{c.name}</span>
                <Badge tone={c.ok === null ? "slate" : c.ok ? "green" : "red"}>{c.ok === null ? "Không dùng" : c.ok ? "OK" : "Lỗi"}</Badge>
                {c.ms !== undefined && <span className="ml-auto text-2xs text-slate-500">{c.ms} ms</span>}
              </div>
              <div className="mt-0.5 truncate text-2xs text-slate-500" title={c.detail}>
                {c.detail}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="overflow-x-auto p-4">
        <h3 className="mb-2 text-sm font-semibold text-slate-900">Dịch vụ</h3>
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="text-left text-2xs uppercase tracking-wide text-slate-500">
              <th className="pb-2 font-medium">Tên</th>
              <th className="pb-2 font-medium">Trạng thái</th>
              <th className="pb-2 font-medium">Tiến trình</th>
              <th className="pb-2" />
            </tr>
          </thead>
          <tbody>
            {services.map((s) => (
              <ServiceRow key={s.name} s={s} />
            ))}
          </tbody>
        </table>
      </Card>

      <Card className="overflow-x-auto p-4">
        <h3 className="mb-2 text-sm font-semibold text-slate-900">Thao tác gần đây</h3>
        {actions.data?.length ? (
          <table className="w-full min-w-[640px] text-sm">
            <tbody>
              {actions.data.slice(0, 20).map((a) => (
                <tr key={a.id} className="border-t border-slate-100">
                  <td className="py-2 pr-3 text-xs text-slate-500">{dateTime(a.started_at)}</td>
                  <td className="py-2 pr-3">
                    {ACTION_LABEL[a.action] ?? a.action} <span className="font-medium">{a.target}</span>
                  </td>
                  <td className="py-2 pr-3 text-xs text-slate-600">
                    {a.actor_name} {a.ip && <span className="text-slate-400">· {a.ip}</span>}
                  </td>
                  <td className="py-2 pr-3">
                    <ActionStatus status={a.status} />
                  </td>
                  <td className="max-w-xs truncate py-2 text-2xs text-slate-500" title={a.detail}>
                    {a.detail}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="text-sm text-slate-500">Chưa có thao tác nào.</p>
        )}
      </Card>
    </div>
  );
}
