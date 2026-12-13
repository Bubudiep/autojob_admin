import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LuArrowLeft, LuCopy, LuExternalLink, LuKeyRound, LuTrash2 } from "react-icons/lu";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";

import { api, useAll, useItem, type Account, type Company } from "@/api";
import { ResourcePage } from "@/components/resource/ResourcePage";
import { Button, Card, ErrorBox, Field, Input, PageHeader, Select, Spinner, Tabs, Textarea } from "@/components/ui";
import { ActiveBadge, Meter, ROLE_LABEL, ROLE_OPTIONS, RoleBadge } from "@/components/ui/status";
import { bytes, dateTime } from "@/lib/format";

import { BrandingUpload } from "./BrandingUpload";
import { CompanyLogo } from "./CompaniesPage";
import { CompanyAppsTab } from "./CompanyAppsTab";
import { CompanyThemeTab } from "./CompanyThemeTab";

type Tab = "info" | "apps" | "theme" | "accounts" | "usage";
type Draft = Partial<Company>;

const TEXT_FIELDS: [keyof Company, string][] = [
  ["name", "Tên công ty"], ["short_name", "Tên viết tắt"], ["tax_code", "Mã số thuế"], ["representative", "Người đại diện"],
  ["phone", "Điện thoại"], ["email", "Email"], ["website", "Website"], ["address", "Địa chỉ"],
];

function InfoTab({ company }: { company: Company }) {
  const qc = useQueryClient();
  const plans = useAll(api.plans);
  const [draft, setDraft] = useState<Draft>(company);
  useEffect(() => setDraft(company), [company]);

  const refresh = (c: Company) => {
    qc.setQueryData([api.companies.key, "item", c.id], c);
    void qc.invalidateQueries({ queryKey: [api.companies.key, "list"] });
  };
  const save = useMutation({ mutationFn: (d: Draft) => api.companies.update(company.id, d), onSuccess: refresh });
  const image = useMutation({
    mutationFn: ({ field, file }: { field: "logo" | "avatar" | "background"; file: File | null }) => {
      const fd = new FormData();
      fd.append(field, file ?? "");
      return api.companies.update(company.id, fd);
    },
    onSuccess: refresh,
  });

  const set = (k: keyof Company, v: unknown) => setDraft((d) => ({ ...d, [k]: v }));
  const num = (v: string) => (v === "" ? null : Number(v));

  function submit(e: FormEvent) {
    e.preventDefault();
    const { name, short_name, tax_code, representative, phone, email, website, address, description, primary_color,
      plan, plan_started_at, plan_expires_at, max_users_override, max_storage_mb_override, max_workers_override,
      max_factories_override, max_partners_override, is_active, note } = draft;
    save.mutate({ name, short_name, tax_code, representative, phone, email, website, address, description, primary_color,
      plan, plan_started_at: plan_started_at || null, plan_expires_at: plan_expires_at || null,
      max_users_override, max_storage_mb_override, max_workers_override, max_factories_override, max_partners_override,
      is_active, note });
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_380px]">
      <Card className="p-4">
        <form onSubmit={submit} className="space-y-4">
          <ErrorBox error={save.error} />
          {save.isSuccess && <p className="text-sm text-[#216e4e]">Đã lưu.</p>}
          <div className="grid gap-3 sm:grid-cols-2">
            {TEXT_FIELDS.map(([k, label]) => (
              <Field key={k} label={label}>
                <Input value={String(draft[k] ?? "")} onChange={(e) => set(k, e.target.value)} required={k === "name"} />
              </Field>
            ))}
            <Field label="Màu chủ đạo">
              <div className="flex gap-2">
                <input type="color" value={draft.primary_color || "#4f46e5"} onChange={(e) => set("primary_color", e.target.value)} className="h-9 w-12 rounded border border-slate-300" />
                <Input value={draft.primary_color ?? ""} onChange={(e) => set("primary_color", e.target.value)} />
              </div>
            </Field>
            <Field label="Trạng thái">
              <Select value={draft.is_active ? "1" : "0"} onChange={(e) => set("is_active", e.target.value === "1")}>
                <option value="1">Hoạt động</option><option value="0">Khoá (nhân viên không đăng nhập được)</option>
              </Select>
            </Field>
          </div>
          <Field label="Giới thiệu"><Textarea rows={3} value={draft.description ?? ""} onChange={(e) => set("description", e.target.value)} /></Field>

          <h3 className="pt-2 text-base font-semibold text-slate-900">Gói dịch vụ & hạn mức</h3>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Gói">
              <Select value={draft.plan ?? ""} onChange={(e) => set("plan", e.target.value ? Number(e.target.value) : null)}>
                <option value="">— Không gói —</option>
                {plans.data?.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </Select>
            </Field>
            <Field label="Bắt đầu"><Input type="date" value={draft.plan_started_at ?? ""} onChange={(e) => set("plan_started_at", e.target.value)} /></Field>
            <Field label="Hết hạn"><Input type="date" value={draft.plan_expires_at ?? ""} onChange={(e) => set("plan_expires_at", e.target.value)} /></Field>
            <Field label="Số tài khoản tối đa (ghi đè)" hint="Trống = theo gói">
              <Input type="number" min={0} value={draft.max_users_override ?? ""} onChange={(e) => set("max_users_override", num(e.target.value))} />
            </Field>
            <Field label="Số người lao động tối đa (ghi đè)" hint="Trống = theo gói">
              <Input type="number" min={0} value={draft.max_workers_override ?? ""} onChange={(e) => set("max_workers_override", num(e.target.value))} />
            </Field>
            <Field label="Số nhà máy tối đa (ghi đè)" hint="Trống = theo gói">
              <Input type="number" min={0} value={draft.max_factories_override ?? ""} onChange={(e) => set("max_factories_override", num(e.target.value))} />
            </Field>
            <Field label="Số đối tác tối đa (ghi đè)" hint="Nhà chính / đối tác · trống = theo gói">
              <Input type="number" min={0} value={draft.max_partners_override ?? ""} onChange={(e) => set("max_partners_override", num(e.target.value))} />
            </Field>
            <Field label="Dung lượng tối đa MB (ghi đè)" hint="Trống = theo gói">
              <Input type="number" min={0} value={draft.max_storage_mb_override ?? ""} onChange={(e) => set("max_storage_mb_override", num(e.target.value))} />
            </Field>
          </div>
          <Field label="Ghi chú nội bộ"><Textarea rows={2} value={draft.note ?? ""} onChange={(e) => set("note", e.target.value)} /></Field>
          <Button type="submit" loading={save.isPending}>Lưu thông tin</Button>
        </form>
      </Card>

      <div className="space-y-4">
        <Card className="space-y-3 p-4">
          <h3 className="text-base font-semibold text-slate-900">Hình ảnh</h3>
          <ErrorBox error={image.error} />
          <div className="flex gap-4">
            <BrandingUpload label="Logo" url={company.logo_url} busy={image.isPending && image.variables?.field === "logo"}
              onUpload={(file) => image.mutate({ field: "logo", file })} onClear={() => image.mutate({ field: "logo", file: null })} />
            <BrandingUpload label="Ảnh đại diện" url={company.avatar_url} busy={image.isPending && image.variables?.field === "avatar"}
              onUpload={(file) => image.mutate({ field: "avatar", file })} onClear={() => image.mutate({ field: "avatar", file: null })} />
          </div>
          <BrandingUpload label="Ảnh nền (trang đăng nhập)" wide url={company.background_url} busy={image.isPending && image.variables?.field === "background"}
            onUpload={(file) => image.mutate({ field: "background", file })} onClear={() => image.mutate({ field: "background", file: null })} />
        </Card>
        <KeyCard company={company} onChange={refresh} />
      </div>
    </div>
  );
}

function KeyCard({ company, onChange }: { company: Company; onChange: (c: Company) => void }) {
  const [shown, setShown] = useState(false);
  const regen = useMutation({
    mutationFn: () => api.companies.regenerateKey(company.id),
    onSuccess: ({ api_key }) => onChange({ ...company, api_key }),
  });
  return (
    <Card className="space-y-3 p-4">
      <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900"><LuKeyRound className="size-3.5 text-slate-500" /> Company key</h3>
      <p className="text-xs text-slate-500">
        Client gửi header <code className="rounded bg-slate-100 px-1">X-Company-Key</code> để API biết đang thao tác ở công ty nào.
        Web app tự lấy key sau khi đăng nhập; key chỉ cần cho tích hợp bên ngoài.
      </p>
      <div className="flex gap-2">
        <Input readOnly value={shown ? company.api_key : "•".repeat(24)} className="font-mono text-xs" />
        <Button variant="secondary" size="sm" onClick={() => setShown((s) => !s)}>{shown ? "Ẩn" : "Hiện"}</Button>
        <Button variant="secondary" size="sm" icon={<LuCopy />} onClick={() => void navigator.clipboard.writeText(company.api_key)} />
      </div>
      <ErrorBox error={regen.error} />
      <Button variant="danger" size="sm" loading={regen.isPending}
        onClick={() => confirm("Tạo key mới? Các tích hợp dùng key cũ sẽ ngừng hoạt động, người đang đăng nhập cần tải lại trang.") && regen.mutate()}>
        Tạo key mới
      </Button>
    </Card>
  );
}

function UsageTab({ company }: { company: Company }) {
  const usage = useQuery({ queryKey: [api.companies.key, "usage", company.id], queryFn: () => api.companies.usage(company.id) });
  const u = usage.data;
  if (usage.isLoading) return <Spinner />;
  if (!u) return <ErrorBox error={usage.error} />;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card className="space-y-3 p-4">
        <h3 className="text-base font-semibold text-slate-900">Tài khoản</h3>
        <Meter used={u.users.total} max={u.max_users} label={`${u.users.total}${u.max_users ? ` / ${u.max_users}` : ""} tài khoản (${u.users.active} đang hoạt động)`} />
        <ul className="space-y-1 text-sm">
          {(["owner", "admin", "staff", "worker"] as const).map((r) => (
            <li key={r} className="flex justify-between"><span>{ROLE_LABEL[r]}</span><span className="font-medium">{u.users[r]}</span></li>
          ))}
        </ul>
      </Card>
      <Card className="space-y-3 p-4">
        <h3 className="text-base font-semibold text-slate-900">Lao động, nhà máy & đối tác</h3>
        <Meter used={u.workers} max={u.max_workers} label={`${u.workers}${u.max_workers != null ? ` / ${u.max_workers}` : ""} người lao động`} />
        <Meter used={u.factories} max={u.max_factories} label={`${u.factories}${u.max_factories != null ? ` / ${u.max_factories}` : ""} nhà máy`} />
        <Meter used={u.partners} max={u.max_partners} label={`${u.partners}${u.max_partners != null ? ` / ${u.max_partners}` : ""} nhà chính / đối tác`} />
        <p className="text-sm text-slate-600">Đạt giới hạn thì công ty không thêm mới được (sửa / xem vẫn bình thường).</p>
      </Card>
      <Card className="space-y-3 p-4">
        <h3 className="text-base font-semibold text-slate-900">Dung lượng</h3>
        <Meter used={u.storage_used_bytes} max={u.max_storage_bytes}
          label={`${bytes(u.storage_used_bytes)}${u.max_storage_bytes ? ` / ${bytes(u.max_storage_bytes)}` : ""} (tính theo file đã ghi nhận)`} />
        <p className="text-sm text-slate-600">Thực tế trên ổ đĩa (thư mục <code>files/{company.code}/</code>): <b>{bytes(u.storage_on_disk_bytes)}</b></p>
        <ul className="space-y-1 text-sm">
          {u.files_by_category.map((f) => (
            <li key={f.category} className="flex justify-between"><span>{f.category}</span><span className="font-medium">{f.files} file</span></li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

export function AccountsTable({ companyId }: { companyId?: number }) {
  return (
    <ResourcePage<Account>
      embedded={!!companyId}
      title="Tài khoản"
      description="Tài khoản nhân viên của các công ty. Tên đăng nhập chỉ cần duy nhất trong 1 công ty."
      resource={api.accounts}
      params={companyId ? { company: companyId } : undefined}
      defaultOrdering="username"
      searchPlaceholder="Tìm username, họ tên, SĐT…"
      filters={[
        ...(companyId ? [] : [{ name: "company", label: "Công ty", resource: api.companies, optionLabel: (c: Company) => `${c.code} — ${c.name}` }]),
        { name: "role", label: "Vai trò", options: ROLE_OPTIONS },
        { name: "is_active", label: "Trạng thái", options: [{ value: "true", label: "Hoạt động" }, { value: "false", label: "Đã khoá" }] },
      ]}
      columns={[
        { key: "username", header: "Đăng nhập", sortable: true, render: (a) => <span className="font-mono">{a.login_id}</span> },
        { key: "full_name", header: "Họ tên", sortable: true },
        ...(companyId ? [] : [{ key: "company", header: "Công ty", render: (a: Account) => a.company_name }]),
        { key: "role", header: "Vai trò", sortable: true, render: (a) => <RoleBadge role={a.role} /> },
        { key: "is_active", header: "Trạng thái", render: (a) => <ActiveBadge active={a.is_active} /> },
        { key: "last_login", header: "Đăng nhập cuối", sortable: true, render: (a) => dateTime(a.last_login) },
      ]}
      fields={[
        ...(companyId ? [] : [{ name: "company", label: "Công ty", type: "relation" as const, resource: api.companies, optionLabel: (c: Company) => `${c.code} — ${c.name}`, required: true, only: "create" as const }]),
        { name: "username", label: "Tên đăng nhập", required: true },
        { name: "password", label: "Mật khẩu", type: "password", hint: "Khi sửa: để trống nếu không đổi" },
        { name: "full_name", label: "Họ tên" },
        { name: "role", label: "Vai trò", type: "select", options: ROLE_OPTIONS, required: true },
        { name: "phone", label: "Số điện thoại" },
        { name: "email", label: "Email", type: "email" },
        { name: "is_active", label: "Đang hoạt động", type: "checkbox" },
        { name: "must_change_password", label: "Bắt đổi mật khẩu lần đăng nhập tới", type: "checkbox" },
      ]}
      createDefaults={{ role: "owner", is_active: true, must_change_password: true }}
      createExtra={companyId ? { company: companyId } : undefined}
      canCreate canEdit canDelete
      createLabel="Thêm tài khoản"
    />
  );
}

export default function CompanyDetailPage() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const company = useItem(api.companies, id);
  const [tab, setTab] = useState<Tab>("info");
  const remove = useMutation({ mutationFn: () => api.companies.remove(id), onSuccess: () => navigate("/cong-ty") });
  const enter = useMutation({ mutationFn: (target?: "new") => api.companies.enter(id, target) });
  const c = company.data;

  /** Mở tab mới ngay khi bấm (tránh bị chặn popup), rồi chuyển tab đó sang app công ty khi có mã. */
  function enterCompany(target?: "new") {
    const win = window.open("about:blank", "_blank");
    if (win) win.opener = null;
    enter.mutate(target, {
      onSuccess: ({ url }) => (win ? win.location.replace(url) : window.location.assign(url)),
      onError: () => win?.close(),
    });
  }

  if (company.isLoading) return <Spinner />;
  if (!c) return <ErrorBox error={company.error} />;
  return (
    <div>
      <Link to="/cong-ty" className="mb-3 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800"><LuArrowLeft className="size-3.5" /> Công ty</Link>
      <div className="mb-2 flex items-center gap-4">
        <CompanyLogo c={c} size="size-14" />
        <div className="flex-1">
          <PageHeader title={c.name} description={`Mã: ${c.code} · Gói: ${c.plan_name ?? "—"} · Tạo ${dateTime(c.created_at)}`}
            actions={
              <>
                <ActiveBadge active={c.is_active} />
                <Button size="sm" icon={<LuExternalLink />} loading={enter.isPending} disabled={!c.is_active}
                  title="Mở trang của công ty với quyền chủ công ty (token 2 giờ, có ghi nhật ký)" onClick={() => enterCompany()}>
                  Vào công ty
                </Button>
                <Button variant="secondary" size="sm" icon={<LuExternalLink />} loading={enter.isPending} disabled={!c.is_active}
                  title="Như 'Vào công ty' nhưng mở app công ty mới (NewFrontend) — xem giao diện và app đã cấu hình" onClick={() => enterCompany("new")}>
                  Vào app mới
                </Button>
                <Button variant="ghost" size="sm" icon={<LuTrash2 />} loading={remove.isPending}
                  onClick={() => confirm(`Xoá công ty "${c.name}"? Chỉ xoá được khi chưa có dữ liệu nghiệp vụ; thư mục file chuyển vào files/_deleted/.`) && remove.mutate()}>
                  Xoá
                </Button>
              </>
            } />
        </div>
      </div>
      <ErrorBox error={remove.error ?? enter.error} />
      <Tabs value={tab} onChange={setTab} items={[
        { value: "info", label: "Thông tin" },
        { value: "apps", label: "Ứng dụng" },
        { value: "theme", label: "Giao diện" },
        { value: "accounts", label: "Tài khoản", count: c.users_count },
        { value: "usage", label: "Sử dụng" },
      ]} />
      {tab === "info" && <InfoTab company={c} />}
      {tab === "apps" && <CompanyAppsTab company={c} />}
      {tab === "theme" && <CompanyThemeTab company={c} />}
      {tab === "accounts" && <AccountsTable companyId={c.id} />}
      {tab === "usage" && <UsageTab company={c} />}
    </div>
  );
}
