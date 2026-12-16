import { api, type Plan } from "@/api";
import { ResourcePage } from "@/components/resource/ResourcePage";
import { ActiveBadge } from "@/components/ui/status";
import { money } from "@/lib/format";

export default function PlansPage() {
  return (
    <ResourcePage<Plan>
      title="Gói dịch vụ"
      description="Giới hạn số tài khoản, người lao động, nhà máy, đối tác và dung lượng của từng gói. Để trống = không giới hạn."
      resource={api.plans}
      searchable={false}
      defaultOrdering=""
      columns={[
        { key: "name", header: "Gói", render: (p) => <div><p className="font-medium">{p.name}</p><p className="font-mono text-xs text-slate-500">{p.code}</p></div> },
        { key: "price_per_month", header: "Giá / tháng", render: (p) => money(p.price_per_month) },
        { key: "max_users", header: "Tài khoản", render: (p) => p.max_users ?? "∞" },
        { key: "max_workers", header: "Người lao động", render: (p) => p.max_workers ?? "∞" },
        { key: "max_factories", header: "Nhà máy", render: (p) => p.max_factories ?? "∞" },
        { key: "max_partners", header: "Đối tác", render: (p) => p.max_partners ?? "∞" },
        { key: "max_storage_mb", header: "Dung lượng", render: (p) => (p.max_storage_mb ? `${p.max_storage_mb} MB` : "∞") },
        {
          key: "features",
          header: "Tính năng",
          render: (p) => [p.feature_liquid_glass && "Liquid Glass", p.feature_desktop_client && "App máy tính"].filter(Boolean).join(", ") || "—",
        },
        { key: "companies_count", header: "Công ty dùng" },
        { key: "is_active", header: "Bán", render: (p) => <ActiveBadge active={p.is_active} on="Đang bán" off="Ngừng bán" /> },
      ]}
      fields={[
        { name: "code", label: "Mã gói", required: true },
        { name: "name", label: "Tên gói", required: true },
        { name: "price_per_month", label: "Giá / tháng", type: "money" },
        { name: "order", label: "Thứ tự", type: "number" },
        { name: "max_users", label: "Số tài khoản tối đa", type: "number" },
        { name: "max_workers", label: "Số người lao động tối đa", type: "number" },
        { name: "max_factories", label: "Số nhà máy tối đa", type: "number" },
        { name: "max_partners", label: "Số nhà chính / đối tác tối đa", type: "number" },
        { name: "max_storage_mb", label: "Dung lượng tối đa (MB)", type: "number" },
        { name: "feature_liquid_glass", label: "Giao diện Liquid Glass", type: "checkbox" },
        { name: "feature_desktop_client", label: "App máy tính riêng", type: "checkbox" },
        { name: "is_active", label: "Đang bán", type: "checkbox" },
        { name: "description", label: "Mô tả", type: "textarea" },
      ]}
      createDefaults={{ is_active: true, order: 0 }}
      canCreate canEdit canDelete={(p) => p.companies_count === 0}
      createLabel="Thêm gói"
    />
  );
}
