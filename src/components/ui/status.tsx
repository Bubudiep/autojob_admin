import { Badge, type Tone } from "./index";

export const ROLE_LABEL: Record<string, string> = {
  owner: "Chủ công ty",
  admin: "Quản trị",
  staff: "Nhân viên",
  worker: "Người lao động",
};
export const ROLE_OPTIONS = (["owner", "admin", "staff", "worker"] as const).map((r) => ({ value: r, label: ROLE_LABEL[r] }));

export function RoleBadge({ role }: { role: string }) {
  const tone: Tone = role === "owner" ? "indigo" : role === "admin" ? "blue" : role === "staff" ? "green" : "slate";
  return <Badge tone={tone}>{ROLE_LABEL[role] ?? role}</Badge>;
}

export function ActiveBadge({ active, on = "Hoạt động", off = "Đã khoá" }: { active: boolean; on?: string; off?: string }) {
  return active ? <Badge tone="green">{on}</Badge> : <Badge tone="red">{off}</Badge>;
}

/** Thanh dung lượng / số tài khoản so với hạn mức gói. */
export function Meter({ used, max, label }: { used: number; max: number | null; label: string }) {
  const pct = max ? Math.min(100, (used / max) * 100) : 0;
  const tone = pct >= 90 ? "bg-[#c9372c]" : pct >= 70 ? "bg-[#e56910]" : "bg-brand-600";
  return (
    <div className="min-w-32">
      <div className="mb-1 text-xs text-slate-600 tabular-nums">{label}</div>
      {max ? (
        <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
          <div className={`h-full rounded-full ${tone}`} style={{ width: `${pct}%` }} />
        </div>
      ) : (
        <div className="text-2xs text-slate-400">không giới hạn</div>
      )}
    </div>
  );
}
