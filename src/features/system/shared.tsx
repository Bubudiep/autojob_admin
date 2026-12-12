import type { OpsAction } from "@/api";
import { Badge, type Tone } from "@/components/ui";

export function duration(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined) return "—";
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return d ? `${d} ngày ${h} giờ` : h ? `${h} giờ ${m} phút` : `${m} phút`;
}

export function percent(used: number | undefined, total: number | undefined): number {
  return used !== undefined && total ? Math.round((used / total) * 100) : 0;
}

export function Meter({ value }: { value: number }) {
  const tone = value >= 90 ? "bg-red-500" : value >= 75 ? "bg-amber-500" : "bg-emerald-500";
  return (
    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
      <div className={`h-full ${tone}`} style={{ width: `${Math.min(100, value)}%` }} />
    </div>
  );
}

const STATE: Record<string, { label: string; tone: Tone }> = {
  active: { label: "Đang chạy", tone: "green" },
  activating: { label: "Đang bật", tone: "amber" },
  deactivating: { label: "Đang tắt", tone: "amber" },
  reloading: { label: "Đang nạp lại", tone: "amber" },
  inactive: { label: "Đã tắt", tone: "slate" },
  failed: { label: "Lỗi", tone: "red" },
  exited: { label: "Đã dừng", tone: "slate" },
  unknown: { label: "Không rõ", tone: "slate" },
};

export function ServiceState({ state }: { state: string }) {
  const s = STATE[state] ?? { label: state || "—", tone: "slate" as Tone };
  return <Badge tone={s.tone}>{s.label}</Badge>;
}

const ACTION_STATUS: Record<OpsAction["status"], { label: string; tone: Tone }> = {
  running: { label: "Đang chạy", tone: "amber" },
  success: { label: "Thành công", tone: "green" },
  failed: { label: "Lỗi", tone: "red" },
};

export function ActionStatus({ status }: { status: OpsAction["status"] }) {
  const s = ACTION_STATUS[status];
  return <Badge tone={s.tone}>{s.label}</Badge>;
}

export const ACTION_LABEL: Record<string, string> = {
  restart: "Khởi động lại",
  reload: "Nạp lại cấu hình",
  start: "Bật",
  stop: "Tắt",
  deploy: "Cập nhật",
  open: "Mở phiên",
};
