import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { LuArrowDown, LuArrowUp, LuRotateCcw } from "react-icons/lu";
import { Link } from "react-router";

import { api, type Company, type CompanyAppRow } from "@/api";
import { Badge, Button, Card, ErrorBox, Input, Spinner } from "@/components/ui";
import { ROLE_LABEL } from "@/components/ui/status";
import { appIcon } from "@/lib/appIcons";
import { cn } from "@/lib/cn";

/**
 * App công ty dùng trên sidebar NewFrontend: bật / tắt, đổi thứ tự, đổi tên hiển thị và nhóm riêng.
 * Bên phải là sidebar xem trước (theo màu của công ty).
 */
export function CompanyAppsTab({ company }: { company: Company }) {
  const qc = useQueryClient();
  const key = [api.companies.key, "apps", company.id];
  const q = useQuery({ queryKey: key, queryFn: () => api.companies.apps(company.id) });
  const [rows, setRows] = useState<CompanyAppRow[]>([]);
  useEffect(() => {
    if (q.data) setRows(q.data);
  }, [q.data]);

  const onSaved = (data: CompanyAppRow[]) => {
    qc.setQueryData(key, data);
    void qc.invalidateQueries({ queryKey: [api.apps.key] });
  };
  // Lưu theo vị trí hiện tại trong danh sách (order = 10, 20, …)
  const save = useMutation({
    mutationFn: () =>
      api.companies.saveApps(
        company.id,
        rows.map((r, i) => ({ app: r.app, enabled: r.enabled, order: (i + 1) * 10, label: r.label, group: r.group })),
      ),
    onSuccess: onSaved,
  });
  const reset = useMutation({ mutationFn: () => api.companies.resetApps(company.id), onSuccess: onSaved });

  const dirty = JSON.stringify(rows) !== JSON.stringify(q.data ?? []);
  const configured = (q.data ?? []).some((r) => r.configured);
  const enabledCount = rows.filter((r) => r.enabled).length;

  const patch = (i: number, p: Partial<CompanyAppRow>) => setRows((rs) => rs.map((r, n) => (n === i ? { ...r, ...p } : r)));
  const move = (i: number, d: -1 | 1) =>
    setRows((rs) => {
      const j = i + d;
      if (j < 0 || j >= rs.length) return rs;
      const out = [...rs];
      [out[i], out[j]] = [out[j], out[i]];
      return out;
    });

  if (q.isLoading) return <Spinner />;
  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_280px]">
      <Card>
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 px-3 py-2">
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-semibold text-slate-900">Ứng dụng trên sidebar</h2>
            <p className="text-xs text-slate-500">
              {enabledCount}/{rows.length} app đang bật ·{" "}
              {configured ? "đã cấu hình riêng" : "đang theo mặc định của danh mục"} ·{" "}
              <Link to="/ung-dung" className="text-brand-600 hover:underline">Sửa danh mục app</Link>
            </p>
          </div>
          {configured && (
            <Button
              variant="ghost"
              size="sm"
              icon={<LuRotateCcw />}
              loading={reset.isPending}
              onClick={() => confirm("Bỏ cấu hình riêng, dùng lại app bật sẵn của danh mục?") && reset.mutate()}
            >
              Về mặc định
            </Button>
          )}
          <Button size="sm" disabled={!dirty} loading={save.isPending} onClick={() => save.mutate()}>
            Lưu thay đổi
          </Button>
        </div>
        <div className="px-3 pt-2">
          <ErrorBox error={q.error ?? save.error ?? reset.error} />
          {save.isSuccess && !dirty && <p className="text-sm text-[#216e4e]">Đã lưu. Người dùng thấy thay đổi khi tải lại trang.</p>}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs text-slate-500">
              <tr>
                <th className="w-14 px-2.5 py-2 font-semibold">Bật</th>
                <th className="px-2.5 py-2 font-semibold">App</th>
                <th className="px-2.5 py-2 font-semibold">Tên hiển thị riêng</th>
                <th className="px-2.5 py-2 font-semibold">Nhóm riêng</th>
                <th className="w-16 px-2.5 py-2 font-semibold">Thứ tự</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e6e8ec]">
              {rows.map((r, i) => {
                const Icon = appIcon(r.icon);
                return (
                  <tr key={r.app} className={cn("transition-colors hover:bg-slate-50", !r.enabled && "text-slate-400")}>
                    <td className="px-2.5 py-1.5">
                      <Toggle checked={r.enabled} disabled={r.is_core} onChange={(v) => patch(i, { enabled: v })} />
                    </td>
                    <td className="px-2.5 py-1.5">
                      <div className="flex items-center gap-2" title={r.description}>
                        <Icon size={16} className={r.enabled ? "text-brand-600" : "text-slate-300"} />
                        <div className="min-w-0">
                          <div className={cn("font-medium", r.enabled ? "text-slate-800" : "text-slate-400")}>{r.name}</div>
                          <div className="flex flex-wrap gap-1">
                            {r.is_core && <Badge tone="indigo">Lõi</Badge>}
                            <span className="text-2xs text-slate-400">
                              {r.roles.length ? r.roles.map((x) => ROLE_LABEL[x]).join(", ") : "Mọi vai trò"}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-2.5 py-1.5">
                      <Input value={r.label} placeholder={r.name} onChange={(e) => patch(i, { label: e.target.value })} className="min-w-32" />
                    </td>
                    <td className="px-2.5 py-1.5">
                      <Input value={r.group} placeholder={r.default_group || "(không nhóm)"} onChange={(e) => patch(i, { group: e.target.value })} className="min-w-28" />
                    </td>
                    <td className="whitespace-nowrap px-2.5 py-1.5">
                      <Button size="sm" variant="ghost" icon={<LuArrowUp />} disabled={i === 0} onClick={() => move(i, -1)} title="Lên" />
                      <Button size="sm" variant="ghost" icon={<LuArrowDown />} disabled={i === rows.length - 1} onClick={() => move(i, 1)} title="Xuống" />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <SidebarPreview company={company} rows={rows} />
    </div>
  );
}

function Toggle({ checked, disabled, onChange }: { checked: boolean; disabled?: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      title={disabled ? "App lõi luôn bật" : undefined}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-60",
        checked ? "bg-brand-600" : "bg-slate-300",
      )}
    >
      <span className={cn("inline-block size-3 rounded-full bg-white shadow transition-transform", checked ? "translate-x-3.5" : "translate-x-0.5")} />
    </button>
  );
}

/** Sidebar xem trước — nhóm theo (nhóm riêng || nhóm mặc định), giữ thứ tự hiện tại. Không lọc theo vai trò. */
function SidebarPreview({ company, rows }: { company: Company; rows: CompanyAppRow[] }) {
  const t = company.effective_theme;
  const colors = sidebarColors(t.primary, t.sidebar);
  const groups = useMemo(() => {
    const out: { title: string; items: CompanyAppRow[] }[] = [];
    for (const r of rows.filter((x) => x.enabled)) {
      const title = r.group || r.default_group;
      const g = out.find((x) => x.title === title);
      if (g) g.items.push(r);
      else out.push({ title, items: [r] });
    }
    return out;
  }, [rows]);
  return (
    <div>
      <p className="mb-1.5 text-3xs font-semibold uppercase tracking-[0.08em] text-slate-500">Xem trước sidebar</p>
      <div className="overflow-hidden rounded-lg border border-slate-200" style={{ background: colors.bg }}>
        <div className="flex items-center gap-2 border-b px-3 py-2" style={{ borderColor: colors.border, color: colors.fg }}>
          <span className="size-5 rounded" style={{ background: t.primary }} />
          <span className="truncate text-sm font-semibold">{company.short_name || company.name}</span>
        </div>
        <div className="max-h-[520px] space-y-3 overflow-y-auto p-3">
          {groups.map((g, gi) => (
            <div key={`${g.title}-${gi}`}>
              {g.title && <div className="mb-1 px-2 text-xs font-medium" style={{ color: colors.muted }}>{g.title}</div>}
              {g.items.map((r, n) => {
                const Icon = appIcon(r.icon);
                const active = gi === 0 && n === 0;
                return (
                  <div
                    key={r.app}
                    className="flex h-8 items-center gap-2.5 rounded-md px-2 text-sm"
                    style={active ? { background: colors.activeBg, color: colors.activeFg, fontWeight: 600 } : { color: colors.fg }}
                  >
                    <Icon size={16} style={{ color: active ? colors.indicator : colors.icon }} />
                    <span className="truncate">{r.label || r.name}</span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Màu sidebar theo theme — giống biến --sb-* trong NewFrontend/src/index.css. */
export function sidebarColors(primary: string, mode: string) {
  if (mode === "dark")
    return { bg: "#1d2125", fg: "#c7d1db", muted: "#8c9bab", icon: "#8c9bab", border: "#2c333a", activeBg: "rgb(255 255 255 / 0.12)", activeFg: "#fff", indicator: `color-mix(in oklab, ${primary} 70%, white)` };
  if (mode === "brand")
    return { bg: `color-mix(in oklab, ${primary} 80%, black)`, fg: "rgb(255 255 255 / 0.88)", muted: "rgb(255 255 255 / 0.6)", icon: "rgb(255 255 255 / 0.7)", border: "rgb(255 255 255 / 0.12)", activeBg: "rgb(255 255 255 / 0.18)", activeFg: "#fff", indicator: "#fff" };
  return { bg: "#fff", fg: "#2c3e5d", muted: "#626f86", icon: "#7a869a", border: "#dcdfe4", activeBg: `color-mix(in oklab, ${primary} 9%, white)`, activeFg: `color-mix(in oklab, ${primary} 82%, black)`, indicator: primary };
}
