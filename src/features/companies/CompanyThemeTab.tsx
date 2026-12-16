import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { LuCheck, LuRotateCcw } from "react-icons/lu";

import { api, type Company, type ThemeVars } from "@/api";
import { Button, Card, ErrorBox, Input } from "@/components/ui";
import { cn } from "@/lib/cn";

import { sidebarColors } from "./CompanyAppsTab";

/**
 * Giao diện của công ty trên NewFrontend: màu chính, kiểu sidebar, bo góc, phông, cỡ chữ, nền.
 * Lưu vào Company.theme; NewFrontend đọc qua /api/workspace/ và áp thành biến CSS.
 */
const DEFAULT: ThemeVars = {
  primary: "#0c66e4",
  sidebar: "light",
  radius: "default",
  font: "be-vietnam-pro",
  density: "compact",
  page_bg: "#f7f8f9",
  style: "classic",
};

const PRIMARY_PRESETS = ["#0c66e4", "#1f845a", "#0f9a95", "#6e5dc6", "#c9372c", "#e56910", "#a54800", "#172b4d"];
const BG_PRESETS = ["#f7f8f9", "#ffffff", "#f4f5f7", "#f0f7f7", "#faf8f5"];

const OPTIONS = {
  style: [
    ["classic", "Thường"],
    ["glass", "Liquid Glass"],
  ],
  sidebar: [
    ["light", "Sáng"],
    ["dark", "Tối"],
    ["brand", "Theo màu chính"],
  ],
  radius: [
    ["sharp", "Vuông"],
    ["default", "Vừa"],
    ["round", "Tròn"],
  ],
  font: [
    ["be-vietnam-pro", "Be Vietnam Pro"],
    ["inter", "Inter"],
    ["system", "Phông hệ thống"],
  ],
  density: [
    ["compact", "Gọn (như trang quản trị)"],
    ["comfortable", "Thoáng (chữ to hơn, hợp điện thoại)"],
  ],
} as const;

const RADIUS_PX = { sharp: 2, default: 6, round: 12 } as const;
const FONT_CSS = {
  "be-vietnam-pro": '"Be Vietnam Pro", system-ui, sans-serif',
  inter: "Inter, system-ui, sans-serif",
  system: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
} as const;

export function CompanyThemeTab({ company }: { company: Company }) {
  const qc = useQueryClient();
  const [t, setT] = useState<ThemeVars>(company.effective_theme ?? DEFAULT);
  useEffect(() => setT(company.effective_theme ?? DEFAULT), [company]);
  const set = <K extends keyof ThemeVars>(k: K, v: ThemeVars[K]) => setT((x) => ({ ...x, [k]: v }));

  const onSaved = (c: Company) => {
    qc.setQueryData([api.companies.key, "item", c.id], c);
    void qc.invalidateQueries({ queryKey: [api.companies.key, "list"] });
  };
  // primary_color đi cùng để app cũ (frontend/) và logo dự phòng dùng chung màu
  const save = useMutation({
    mutationFn: () => api.companies.update(company.id, { theme: t, primary_color: t.primary }),
    onSuccess: onSaved,
  });
  const reset = useMutation({
    mutationFn: () => api.companies.update(company.id, { theme: {}, primary_color: "" }),
    onSuccess: onSaved,
  });
  const glassAvailable = company.features?.includes("liquid_glass") ?? false;
  const dirty = JSON.stringify(t) !== JSON.stringify(company.effective_theme);

  return (
    <div className="grid gap-4 xl:grid-cols-[380px_1fr]">
      <Card className="p-4">
        <div className="mb-3 flex items-center gap-2">
          <h2 className="flex-1 text-base font-semibold text-slate-900">Giao diện app công ty</h2>
          <Button
            variant="ghost"
            size="sm"
            icon={<LuRotateCcw />}
            loading={reset.isPending}
            onClick={() => confirm("Đưa giao diện về mặc định?") && reset.mutate()}
          >
            Mặc định
          </Button>
        </div>
        <div className="space-y-4">
          <ErrorBox error={save.error ?? reset.error} />

          <Section
            label="Kiểu giao diện"
            hint={
              glassAvailable
                ? "Gói của công ty có Liquid Glass: mặc định bật. Chọn Thường nếu công ty không muốn dùng."
                : "Liquid Glass chỉ có ở gói Cao cấp / Siêu cấp (hoặc gói có bật tính năng này)."
            }
          >
            <Segmented value={glassAvailable ? t.style : "classic"} options={OPTIONS.style} onChange={(v) => set("style", v)} disabled={!glassAvailable} />
          </Section>
          <Section label="Màu chính" hint="Nút, mục đang chọn, liên kết. Các sắc độ đậm / nhạt tự sinh từ màu này.">
            <ColorPicker value={t.primary} presets={PRIMARY_PRESETS} onChange={(v) => set("primary", v)} />
          </Section>
          <Section label="Nền vùng nội dung">
            <ColorPicker value={t.page_bg} presets={BG_PRESETS} onChange={(v) => set("page_bg", v)} />
          </Section>
          <Section label="Kiểu sidebar">
            <Segmented value={t.sidebar} options={OPTIONS.sidebar} onChange={(v) => set("sidebar", v)} />
          </Section>
          <Section label="Bo góc">
            <Segmented value={t.radius} options={OPTIONS.radius} onChange={(v) => set("radius", v)} />
          </Section>
          <Section label="Phông chữ">
            <Segmented value={t.font} options={OPTIONS.font} onChange={(v) => set("font", v)} />
          </Section>
          <Section label="Cỡ chữ">
            <Segmented value={t.density} options={OPTIONS.density} onChange={(v) => set("density", v)} vertical />
          </Section>

          <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-3">
            {save.isSuccess && !dirty && <span className="mr-auto text-sm text-[#216e4e]">Đã lưu.</span>}
            <Button variant="secondary" disabled={!dirty} onClick={() => setT(company.effective_theme)}>
              Hoàn tác
            </Button>
            <Button disabled={!dirty} loading={save.isPending} onClick={() => save.mutate()}>
              Lưu giao diện
            </Button>
          </div>
        </div>
      </Card>

      <div>
        <p className="mb-1.5 text-3xs font-semibold uppercase tracking-[0.08em] text-slate-500">Xem trước</p>
        <ThemePreview company={company} t={t} />
      </div>
    </div>
  );
}

function Section({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <div className="mb-1 text-xs font-medium text-slate-700">{label}</div>
      {children}
      {hint && <p className="mt-1 text-2xs text-slate-500">{hint}</p>}
    </div>
  );
}

function ColorPicker({ value, presets, onChange }: { value: string; presets: readonly string[]; onChange: (v: string) => void }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {presets.map((c) => (
        <button
          key={c}
          type="button"
          title={c}
          onClick={() => onChange(c)}
          className="flex size-6 items-center justify-center rounded-md border border-black/10"
          style={{ background: c }}
        >
          {c === value && <LuCheck size={12} className={c.startsWith("#f") ? "text-slate-700" : "text-white"} />}
        </button>
      ))}
      <input
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-6 w-8 cursor-pointer rounded border border-[#d0d4db] bg-white p-0.5"
        title="Chọn màu khác"
      />
      <Input
        className="w-24 font-mono"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          if (/^#[0-9a-fA-F]{6}$/.test(e.target.value)) onChange(e.target.value.toLowerCase());
        }}
      />
    </div>
  );
}

function Segmented<V extends string>({
  value,
  options,
  onChange,
  vertical,
  disabled,
}: {
  value: V;
  options: readonly (readonly [V, string])[];
  onChange: (v: V) => void;
  vertical?: boolean;
  disabled?: boolean;
}) {
  return (
    <div className={cn("inline-flex gap-1 rounded-md bg-slate-100 p-0.5", vertical && "flex w-full flex-col", disabled && "opacity-50")}>
      {options.map(([v, label]) => (
        <button
          key={v}
          type="button"
          disabled={disabled}
          onClick={() => onChange(v)}
          className={cn(
            "rounded px-2.5 py-1 text-left text-xs font-medium transition-colors",
            value === v ? "bg-white text-slate-900 shadow-card" : "text-slate-600 hover:text-slate-900",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

/** Ảnh thu nhỏ app công ty với theme đang chọn (màu tính giống NewFrontend/src/index.css). */
function ThemePreview({ company, t }: { company: Company; t: ThemeVars }) {
  const sb = sidebarColors(t.primary, t.sidebar);
  const r = RADIUS_PX[t.radius];
  const big = t.density === "comfortable";
  const fs = (compact: number) => (big ? compact + 2 : compact);
  const brand50 = `color-mix(in oklab, ${t.primary} 9%, white)`;
  const items = ["Tổng quan", "Người lao động", "Chấm công", "Tạm ứng", "Trò chuyện"];
  const root: CSSProperties = { fontFamily: FONT_CSS[t.font], fontSize: fs(11) };
  const glass = t.style === "glass";
  // Liquid Glass: nền loang màu chính, khối kính mờ trong suốt (giống NewFrontend html[data-style=glass])
  const pane: CSSProperties = glass
    ? { background: "rgb(255 255 255 / 0.55)", backdropFilter: "blur(18px) saturate(180%)", borderColor: "rgb(255 255 255 / 0.7)", borderRadius: 16, boxShadow: "0 8px 24px rgb(15 23 42 / 0.08), inset 0 1px 0 rgb(255 255 255 / 0.9)" }
    : { borderRadius: r + 2 };
  const wallpaper = `radial-gradient(60% 70% at 10% 10%, color-mix(in oklab, ${t.primary} 45%, white), transparent), radial-gradient(50% 60% at 90% 20%, color-mix(in oklab, ${t.primary} 25%, #f0abfc), transparent), radial-gradient(70% 70% at 60% 100%, color-mix(in oklab, ${t.primary} 30%, #5eead4), transparent), #eef2f7`;
  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white" style={glass ? { ...root, background: wallpaper } : root}>
      <div className="flex h-10 items-center border-b border-slate-200" style={glass ? { background: "rgb(255 255 255 / 0.5)", backdropFilter: "blur(18px)" } : undefined}>
        <div className="flex h-full w-44 items-center gap-2 border-r px-3" style={{ background: glass ? "transparent" : sb.bg, borderColor: sb.border, color: glass ? undefined : sb.fg }}>
          <span className="size-5 shrink-0" style={{ background: t.primary, borderRadius: r }} />
          <span className="truncate font-semibold">{company.short_name || company.name}</span>
        </div>
        <div className="flex-1 px-4 text-slate-400" style={{ fontSize: fs(10) }}>
          {company.short_name || company.name} › Lao động › <span className="font-medium text-slate-600">Tạm ứng</span>
        </div>
      </div>
      <div className="flex" style={{ minHeight: 300 }}>
        <div className="w-44 shrink-0 space-y-px border-r p-2" style={glass ? { background: `color-mix(in oklab, ${sb.bg} 45%, transparent)`, backdropFilter: "blur(18px)", borderColor: "rgb(255 255 255 / 0.6)" } : { background: sb.bg, borderColor: sb.border }}>
          <div className="mb-1 px-2" style={{ color: sb.muted, fontSize: fs(10) }}>Công & lương</div>
          {items.map((it, i) => (
            <div
              key={it}
              className="relative flex h-7 items-center px-2"
              style={{
                borderRadius: r,
                background: i === 3 ? sb.activeBg : undefined,
                color: i === 3 ? sb.activeFg : sb.fg,
                fontWeight: i === 3 ? 600 : 500,
                fontSize: fs(11),
              }}
            >
              {i === 3 && <span className="absolute inset-y-1.5 left-0 w-[3px] rounded-r" style={{ background: sb.indicator }} />}
              {it}
            </div>
          ))}
        </div>
        <div className="flex-1 p-4" style={{ background: glass ? "transparent" : t.page_bg }}>
          <div className="mb-3 flex items-center justify-between">
            <div>
              <div className="font-semibold text-slate-900" style={{ fontSize: fs(14) }}>Tạm ứng</div>
              <div className="text-slate-500" style={{ fontSize: fs(10) }}>Đề nghị tạm ứng của người lao động</div>
            </div>
            <span className="px-3 py-1.5 font-medium text-white" style={{ background: t.primary, borderRadius: glass ? 999 : r, fontSize: fs(11), boxShadow: glass ? "inset 0 1px 0 rgb(255 255 255 / 0.4), 0 4px 12px -4px " + t.primary : undefined }}>
              + Tạo đề nghị
            </span>
          </div>
          <div className="border border-slate-200 bg-white" style={pane}>
            {["Nguyễn Văn A", "Trần Thị B", "Lê Văn C"].map((n, i) => (
              <div key={n} className="flex items-center justify-between border-b border-slate-100 px-3 py-2 last:border-0">
                <span className="text-slate-700">{n}</span>
                <span
                  className="px-1.5 font-semibold"
                  style={{
                    borderRadius: Math.max(2, r - 2),
                    fontSize: fs(9),
                    background: i === 0 ? brand50 : "#dcfff1",
                    color: i === 0 ? `color-mix(in oklab, ${t.primary} 82%, black)` : "#216e4e",
                  }}
                >
                  {i === 0 ? "Chờ duyệt" : "Đã chi"}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-3" style={{ color: t.primary, fontSize: fs(11) }}>Xem tất cả →</div>
        </div>
      </div>
    </div>
  );
}
