import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { LuRefreshCw } from "react-icons/lu";

import { api } from "@/api";
import { Button, Card, ErrorBox, Input, PageHeader, Select } from "@/components/ui";

const LINES = [100, 200, 500, 1000, 2000];
const SINCE = [
  { value: "", label: "Mọi lúc" },
  { value: "10 min ago", label: "10 phút qua" },
  { value: "1 hour ago", label: "1 giờ qua" },
  { value: "today", label: "Hôm nay" },
];

function lineClass(line: string) {
  if (/\b(error|exception|traceback|critical|failed|emerg|crit)\b/i.test(line)) return "text-red-300";
  if (/\b(warn|warning)\b/i.test(line)) return "text-amber-300";
  return "";
}

export default function LogsPage() {
  const sources = useQuery({ queryKey: ["ops", "log-sources"], queryFn: api.ops.logSources });
  const [source, setSource] = useState("");
  const [lines, setLines] = useState(200);
  const [since, setSince] = useState("");
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [live, setLive] = useState(false);
  const current = source || sources.data?.sources[0]?.key || "";
  const log = useQuery({
    queryKey: ["ops", "log", current, lines, query, since],
    queryFn: () => api.ops.log(current, lines, query, since),
    enabled: !!current,
    refetchInterval: live ? 5000 : false,
  });
  const pre = useRef<HTMLPreElement>(null);
  useEffect(() => {
    pre.current?.scrollTo({ top: pre.current.scrollHeight });
  }, [log.data?.text]);

  return (
    <div className="space-y-4">
      <PageHeader title="Log hệ thống" description="journalctl của dịch vụ, log container, log nginx." />
      <Card className="p-4">
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setQuery(q);
          }}
        >
          <label className="text-xs text-slate-600">
            Nguồn
            <Select value={current} onChange={(e) => setSource(e.target.value)} className="mt-1 w-56">
              {sources.data?.sources.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </Select>
          </label>
          <label className="text-xs text-slate-600">
            Số dòng
            <Select value={lines} onChange={(e) => setLines(Number(e.target.value))} className="mt-1 w-24">
              {LINES.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </Select>
          </label>
          {current.startsWith("unit:") && (
            <label className="text-xs text-slate-600">
              Thời gian
              <Select value={since} onChange={(e) => setSince(e.target.value)} className="mt-1 w-32">
                {SINCE.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </Select>
            </label>
          )}
          <label className="min-w-48 flex-1 text-xs text-slate-600">
            Lọc chữ (Enter)
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="vd: error, 500, /api/…" className="mt-1" />
          </label>
          <label className="flex items-center gap-1.5 pb-2 text-xs text-slate-600">
            <input type="checkbox" checked={live} onChange={(e) => setLive(e.target.checked)} /> Tự làm mới 5 giây
          </label>
          <Button type="button" variant="secondary" icon={<LuRefreshCw />} loading={log.isFetching} onClick={() => log.refetch()}>
            Tải lại
          </Button>
        </form>
      </Card>
      {(sources.error || log.error) && <ErrorBox error={sources.error ?? log.error} />}
      {log.data && !log.data.ok && <p className="text-sm text-amber-700">Lệnh đọc log báo lỗi — xem nội dung bên dưới.</p>}
      <pre
        ref={pre}
        className="h-[65vh] overflow-auto rounded-lg bg-slate-950 p-3 font-mono text-[11px] leading-4 whitespace-pre-wrap break-all text-slate-200 sm:text-xs sm:leading-5"
      >
        {(log.data?.text || (log.isLoading ? "Đang tải…" : "(trống)")).split("\n").map((line, i) => (
          <div key={i} className={lineClass(line)}>
            {line || " "}
          </div>
        ))}
      </pre>
    </div>
  );
}
