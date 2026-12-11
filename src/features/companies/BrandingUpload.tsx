import { LuImagePlus, LuTrash2 } from "react-icons/lu";
import { useRef } from "react";

import { Button } from "@/components/ui";

/** 1 ô ảnh thương hiệu (logo / ảnh đại diện / ảnh nền): chọn file → upload multipart ngay. */
export function BrandingUpload({
  label, url, wide, busy, onUpload, onClear,
}: {
  label: string;
  url: string | null;
  wide?: boolean;
  busy?: boolean;
  onUpload: (file: File) => void;
  onClear: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div>
      <p className="mb-1.5 text-sm font-medium text-slate-700">{label}</p>
      <div className={`grid place-items-center overflow-hidden rounded-lg border border-dashed border-slate-300 bg-slate-50 ${wide ? "h-32 w-full" : "size-32"}`}>
        {url ? <img src={url} alt={label} className="size-full object-cover" /> : <span className="text-xs text-slate-400">Chưa có ảnh</span>}
      </div>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => {
        const f = e.target.files?.[0];
        if (f) onUpload(f);
        e.target.value = "";
      }} />
      <div className="mt-2 flex gap-1">
        <Button size="sm" variant="secondary" loading={busy} icon={<LuImagePlus />} onClick={() => input.current?.click()}>Chọn ảnh</Button>
        {url && <Button size="sm" variant="ghost" icon={<LuTrash2 />} onClick={onClear} />}
      </div>
    </div>
  );
}
