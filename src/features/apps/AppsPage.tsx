import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { LuPlus, LuSearch, LuTrash2 } from "react-icons/lu";

import { api, type AppModule, type Role } from "@/api";
import { Badge, Button, Card, EmptyState, ErrorBox, Field, Input, Modal, PageHeader, Spinner, Textarea } from "@/components/ui";
import { ROLE_LABEL, ROLE_OPTIONS } from "@/components/ui/status";
import { APP_ICONS, appIcon } from "@/lib/appIcons";
import { cn } from "@/lib/cn";

/**
 * Danh mục app của nền tảng: mỗi app là 1 mục trên sidebar của NewFrontend.
 * Công ty nào dùng app nào → tab "Ứng dụng" trong chi tiết công ty.
 */
export default function AppsPage() {
  const apps = useQuery({ queryKey: [api.apps.key], queryFn: api.apps.list });
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<AppModule | "new" | null>(null);

  const groups = useMemo(() => {
    const k = search.trim().toLowerCase();
    const list = (apps.data ?? []).filter((a) => !k || `${a.name} ${a.key} ${a.group} ${a.description}`.toLowerCase().includes(k));
    const out: { title: string; items: AppModule[] }[] = [];
    for (const a of list) {
      const title = a.group || "Không nhóm";
      const g = out.find((x) => x.title === title);
      if (g) g.items.push(a);
      else out.push({ title, items: [a] });
    }
    return out;
  }, [apps.data, search]);

  return (
    <div>
      <PageHeader
        title="Ứng dụng"
        description="Danh mục app trên sidebar của app công ty mới (NewFrontend). Bật / tắt cho từng công ty ở Công ty → Ứng dụng."
      />
      <div data-ui="FilterBar" className="mb-3 flex flex-wrap items-center gap-2 sm:flex-nowrap">
        <div className="relative w-full sm:w-auto sm:min-w-48 sm:max-w-sm sm:flex-1">
          <LuSearch className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" />
          <Input className="pl-8" placeholder="Tìm app theo tên, mã, nhóm…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Button icon={<LuPlus />} onClick={() => setEditing("new")} className="order-last sm:ml-auto">
          Thêm app
        </Button>
      </div>
      <ErrorBox error={apps.error} />
      {apps.isLoading && <Spinner />}
      {apps.data && groups.length === 0 && <Card><EmptyState title="Không có app nào" /></Card>}

      <div className="space-y-5">
        {groups.map((g) => (
          <section key={g.title}>
            <h2 className="mb-2 text-3xs font-semibold uppercase tracking-[0.08em] text-slate-500">{g.title}</h2>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {g.items.map((a) => (
                <AppCard key={a.id} app={a} onClick={() => setEditing(a)} />
              ))}
            </div>
          </section>
        ))}
      </div>

      {editing && <AppForm app={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function AppCard({ app, onClick }: { app: AppModule; onClick: () => void }) {
  const Icon = appIcon(app.icon);
  return (
    <button
      type="button"
      onClick={onClick}
      data-ui="AppCard"
      className={cn(
        "flex min-w-0 gap-3 rounded-lg border border-slate-200 bg-white p-3 text-left transition hover:border-slate-300 hover:shadow-card-hover",
        !app.is_active && "opacity-60",
      )}
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
        <Icon size={18} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className="truncate text-base font-semibold text-slate-900">{app.name}</span>
          <span className="font-mono text-2xs text-slate-400">{app.key}</span>
        </span>
        <span className="mt-0.5 line-clamp-2 block text-xs text-slate-500">{app.description || "Chưa có mô tả."}</span>
        <span className="mt-2 flex flex-wrap items-center gap-1">
          {app.is_core && <Badge tone="indigo">Lõi · luôn bật</Badge>}
          {!app.is_core && (app.is_default ? <Badge tone="green">Bật sẵn</Badge> : <Badge>Tắt sẵn</Badge>)}
          {!app.is_active && <Badge tone="red">Ngừng cung cấp</Badge>}
          <Badge tone="blue">{app.roles.length ? app.roles.map((r) => ROLE_LABEL[r]).join(", ") : "Mọi vai trò"}</Badge>
          <span className="ml-auto text-2xs tabular-nums text-slate-400">{app.companies_count} công ty</span>
        </span>
      </span>
    </button>
  );
}

type Draft = Pick<AppModule, "key" | "name" | "description" | "icon" | "group" | "roles" | "order" | "is_core" | "is_default" | "is_active">;
const EMPTY: Draft = { key: "", name: "", description: "", icon: "LuLayoutGrid", group: "", roles: [], order: 0, is_core: false, is_default: false, is_active: true };

function AppForm({ app, onClose }: { app: AppModule | null; onClose: () => void }) {
  const qc = useQueryClient();
  const [d, setD] = useState<Draft>(app ?? EMPTY);
  useEffect(() => setD(app ?? EMPTY), [app]);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  const done = () => {
    void qc.invalidateQueries({ queryKey: [api.apps.key] });
    onClose();
  };
  const save = useMutation({
    mutationFn: () => (app ? api.apps.update(app.id, d) : api.apps.create(d)),
    onSuccess: done,
  });
  const remove = useMutation({ mutationFn: () => api.apps.remove(app!.id), onSuccess: done });
  const toggleRole = (r: Role) => set("roles", d.roles.includes(r) ? d.roles.filter((x) => x !== r) : [...d.roles, r]);

  function submit(e: FormEvent) {
    e.preventDefault();
    save.mutate();
  }

  return (
    <Modal
      open
      size="lg"
      title={app ? `Sửa app: ${app.name}` : "Thêm app"}
      onClose={onClose}
      footer={
        <>
          {app && !app.is_core && (
            <Button
              variant="ghost"
              className="mr-auto text-[#c9372c] hover:bg-[#ffeceb]"
              icon={<LuTrash2 />}
              loading={remove.isPending}
              onClick={() => confirm(`Xoá app "${app.name}"? Cấu hình của các công ty cho app này cũng bị xoá.`) && remove.mutate()}
            >
              Xoá
            </Button>
          )}
          <Button variant="secondary" onClick={onClose}>Huỷ</Button>
          <Button type="submit" form="app-form" loading={save.isPending}>Lưu</Button>
        </>
      }
    >
      <form id="app-form" onSubmit={submit} className="space-y-3">
        <ErrorBox error={save.error ?? remove.error} />
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Mã app" hint="Khớp registry của NewFrontend (src/apps/registry.tsx). Không đổi sau khi tạo.">
            <Input value={d.key} required disabled={!!app} pattern="[a-z0-9]+(-[a-z0-9]+)*" onChange={(e) => set("key", e.target.value.toLowerCase())} />
          </Field>
          <Field label="Tên app">
            <Input value={d.name} required onChange={(e) => set("name", e.target.value)} />
          </Field>
          <Field label="Nhóm mặc định" hint="Tiêu đề nhóm trên sidebar. Công ty có thể đổi riêng.">
            <Input value={d.group} onChange={(e) => set("group", e.target.value)} />
          </Field>
          <Field label="Thứ tự mặc định">
            <Input type="number" value={d.order} onChange={(e) => set("order", Number(e.target.value) || 0)} />
          </Field>
        </div>
        <Field label="Mô tả" hint="Hiện ở trang quản trị và khi rê chuột vào mục trên sidebar.">
          <Textarea rows={3} value={d.description} onChange={(e) => set("description", e.target.value)} />
        </Field>

        <div>
          <span className="mb-1 block text-xs font-medium text-slate-700">Icon</span>
          <div className="grid grid-cols-8 gap-1 rounded-md border border-slate-200 p-1.5 sm:grid-cols-12">
            {Object.entries(APP_ICONS).map(([name, Icon]) => (
              <button
                key={name}
                type="button"
                title={name}
                onClick={() => set("icon", name)}
                className={cn(
                  "flex h-8 items-center justify-center rounded-md transition-colors",
                  d.icon === name ? "bg-brand-600 text-white" : "text-slate-600 hover:bg-slate-100",
                )}
              >
                <Icon size={16} />
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="mb-1 block text-xs font-medium text-slate-700">Vai trò được dùng</span>
          <div className="flex flex-wrap gap-3">
            {ROLE_OPTIONS.map((r) => (
              <label key={r.value} className="inline-flex items-center gap-1.5 text-sm text-slate-700">
                <input type="checkbox" className="size-3.5 accent-brand-600" checked={d.roles.includes(r.value)} onChange={() => toggleRole(r.value)} />
                {r.label}
              </label>
            ))}
          </div>
          <p className="mt-1 text-2xs text-slate-500">Không chọn vai trò nào = mọi vai trò đều thấy.</p>
        </div>

        <div className="grid gap-2 sm:grid-cols-3">
          <Check label="App lõi" hint="Luôn bật, công ty không tắt được" checked={d.is_core} onChange={(v) => set("is_core", v)} />
          <Check label="Bật sẵn" hint="Bật cho công ty chưa chọn riêng" checked={d.is_default} onChange={(v) => set("is_default", v)} />
          <Check label="Đang cung cấp" hint="Tắt = ẩn khỏi mọi công ty" checked={d.is_active} onChange={(v) => set("is_active", v)} />
        </div>
      </form>
    </Modal>
  );
}

function Check({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer gap-2 rounded-md border border-slate-200 p-2 hover:bg-slate-50">
      <input type="checkbox" className="mt-0.5 size-3.5 accent-brand-600" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>
        <span className="block text-sm font-medium text-slate-800">{label}</span>
        <span className="block text-2xs text-slate-500">{hint}</span>
      </span>
    </label>
  );
}
