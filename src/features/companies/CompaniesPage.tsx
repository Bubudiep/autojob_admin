import { useNavigate } from "react-router";

import { api, type Company, type Plan } from "@/api";
import { ResourcePage } from "@/components/resource/ResourcePage";
import { ActiveBadge, Meter } from "@/components/ui/status";
import { bytes, date } from "@/lib/format";

export function CompanyLogo({ c, size = "size-9" }: { c: Pick<Company, "logo_url" | "avatar_url" | "name" | "primary_color">; size?: string }) {
  const src = c.logo_url || c.avatar_url;
  return src ? (
    <img src={src} alt="" className={`${size} shrink-0 rounded-lg bg-white object-contain ring-1 ring-slate-200`} />
  ) : (
    <div className={`${size} grid shrink-0 place-items-center rounded-lg text-sm font-semibold text-white`} style={{ background: c.primary_color || "#4f46e5" }}>
      {c.name.slice(0, 1).toUpperCase()}
    </div>
  );
}

export default function CompaniesPage() {
  const navigate = useNavigate();
  return (
    <ResourcePage<Company>
      title="Công ty"
      description="Khách hàng dùng AutoJob — mỗi công ty có mã đăng nhập, key API và thư mục file riêng"
      resource={api.companies}
      defaultOrdering="name"
      searchPlaceholder="Tìm mã, tên, MST, SĐT…"
      filters={[
        { name: "is_active", label: "Trạng thái", options: [{ value: "true", label: "Hoạt động" }, { value: "false", label: "Đã khoá" }] },
        { name: "plan", label: "Gói", resource: api.plans, optionLabel: (p: Plan) => p.name },
      ]}
      columns={[
        { key: "name", header: "Công ty", sortable: true, render: (c) => (
          <div className="flex items-center gap-3">
            <CompanyLogo c={c} />
            <div>
              <p className="font-medium text-slate-900">{c.name}</p>
              <p className="font-mono text-xs text-slate-500">{c.code}</p>
            </div>
          </div>
        ) },
        { key: "plan_name", header: "Gói", render: (c) => c.plan_name ?? "—" },
        { key: "plan_expires_at", header: "Hết hạn", sortable: true, render: (c) => date(c.plan_expires_at) },
        { key: "users_count", header: "Tài khoản", render: (c) => (
          <Meter used={c.users_count} max={c.max_users} label={`${c.users_count}${c.max_users ? ` / ${c.max_users}` : ""}`} />
        ) },
        { key: "workers_count", header: "Người lao động", render: (c) => (
          <Meter used={c.workers_count} max={c.max_workers} label={`${c.workers_count}${c.max_workers ? ` / ${c.max_workers}` : ""}`} />
        ) },
        { key: "factories_count", header: "Nhà máy / đối tác", render: (c) => (
          <span className="text-sm tabular-nums">
            {c.factories_count}{c.max_factories != null ? `/${c.max_factories}` : ""} · {c.partners_count}{c.max_partners != null ? `/${c.max_partners}` : ""}
          </span>
        ) },
        { key: "storage", header: "Dung lượng", render: (c) => (
          <Meter used={c.storage_used_bytes} max={c.max_storage_bytes}
            label={`${bytes(c.storage_used_bytes)}${c.max_storage_bytes ? ` / ${bytes(c.max_storage_bytes)}` : ""}`} />
        ) },
        { key: "is_active", header: "Trạng thái", render: (c) => <ActiveBadge active={c.is_active} /> },
      ]}
      fields={[
        { name: "code", label: "Mã công ty", required: true, hint: "Dùng khi đăng nhập, không đổi được sau khi tạo (chữ thường, số, -)" },
        { name: "name", label: "Tên công ty", required: true },
        { name: "short_name", label: "Tên viết tắt" },
        { name: "plan", label: "Gói dịch vụ", type: "relation", resource: api.plans, optionLabel: (p: Plan) => p.name },
        { name: "plan_started_at", label: "Bắt đầu gói", type: "date" },
        { name: "plan_expires_at", label: "Hết hạn gói", type: "date" },
        { name: "phone", label: "Điện thoại" },
        { name: "email", label: "Email", type: "email" },
      ]}
      createDefaults={{ is_active: true, plan_started_at: new Date().toISOString().slice(0, 10) }}
      canCreate
      canEdit={false}
      canDelete={false}
      createLabel="Thêm công ty"
      onRowClick={(c) => navigate(`/cong-ty/${c.id}`)}
    />
  );
}
