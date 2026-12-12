import "@xterm/xterm/css/xterm.css";

import { useQuery } from "@tanstack/react-query";
import { FitAddon } from "@xterm/addon-fit";
import { Terminal } from "@xterm/xterm";
import { useEffect, useRef, useState } from "react";
import { LuPlugZap, LuUnplug } from "react-icons/lu";

import { api } from "@/api";
import { getAccessToken } from "@/auth/session";
import { Badge, Button, Card, ErrorBox, PageHeader, Spinner } from "@/components/ui";
import { WS_URL } from "@/lib/config";

type State = "idle" | "connecting" | "open" | "closed";

const CLOSE_REASON: Record<number, string> = {
  4401: "Phiên đăng nhập hết hạn — đăng nhập lại.",
  4403: "Tài khoản không phải superuser nền tảng.",
  4404: "Máy chủ chưa bật terminal (OPS_TERMINAL_ENABLED).",
};

export default function TerminalPage() {
  const status = useQuery({ queryKey: ["ops", "status"], queryFn: api.ops.status });
  const box = useRef<HTMLDivElement>(null);
  const term = useRef<Terminal | null>(null);
  const fit = useRef<FitAddon | null>(null);
  const ws = useRef<WebSocket | null>(null);
  const [state, setState] = useState<State>("idle");
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (!box.current) return;
    const t = new Terminal({
      cursorBlink: true,
      fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
      fontSize: 13,
      theme: { background: "#020617" },
      scrollback: 5000,
    });
    const f = new FitAddon();
    t.loadAddon(f);
    t.open(box.current);
    f.fit();
    t.onData((data) => ws.current?.readyState === WebSocket.OPEN && ws.current.send(JSON.stringify({ type: "input", data })));
    t.onResize(({ cols, rows }) => ws.current?.readyState === WebSocket.OPEN && ws.current.send(JSON.stringify({ type: "resize", cols, rows })));
    const ro = new ResizeObserver(() => f.fit());
    ro.observe(box.current);
    term.current = t;
    fit.current = f;
    return () => {
      ro.disconnect();
      ws.current?.close();
      t.dispose();
    };
  }, [status.data?.terminal_enabled]);

  const connect = async () => {
    const token = await getAccessToken();
    if (!token || !term.current) return;
    setState("connecting");
    setReason("");
    term.current.reset();
    const sock = new WebSocket(`${WS_URL}/ws/ops/terminal/`, ["autojob.v1", `bearer.${token}`]);
    ws.current = sock;
    sock.onopen = () => {
      setState("open");
      const t = term.current!;
      sock.send(JSON.stringify({ type: "resize", cols: t.cols, rows: t.rows }));
      t.focus();
    };
    sock.onmessage = (e) => term.current?.write(typeof e.data === "string" ? e.data : "");
    sock.onclose = (e) => {
      setState("closed");
      setReason(CLOSE_REASON[e.code] ?? (e.code === 4000 ? "Shell đã thoát." : `Mất kết nối (mã ${e.code}).`));
      term.current?.write("\r\n\x1b[33m[Đã ngắt kết nối]\x1b[0m\r\n");
    };
  };

  if (status.isLoading) return <Spinner className="m-8" />;
  if (status.error) return <ErrorBox error={status.error} />;
  const enabled = status.data?.terminal_enabled;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Terminal"
        description="Shell trên máy chủ, chạy dưới user của backend (có cả quyền sudo của user đó). Mỗi phiên được ghi nhật ký."
        actions={
          enabled ? (
            state === "open" || state === "connecting" ? (
              <Button variant="secondary" icon={<LuUnplug />} onClick={() => ws.current?.close()}>
                Ngắt
              </Button>
            ) : (
              <Button icon={<LuPlugZap />} onClick={connect}>
                Kết nối
              </Button>
            )
          ) : null
        }
      />
      {!enabled ? (
        <Card className="p-5 text-sm text-slate-700">
          <p className="font-medium">Terminal đang tắt trên máy chủ.</p>
          <p className="mt-1">
            Bật bằng cách thêm <code className="rounded bg-slate-100 px-1">OPS_TERMINAL_ENABLED=True</code> vào <code className="rounded bg-slate-100 px-1">backend/.env</code>{" "}
            rồi khởi động lại backend. Nên tắt lại khi không dùng.
          </p>
        </Card>
      ) : (
        <>
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <Badge tone={state === "open" ? "green" : state === "connecting" ? "amber" : "slate"}>
              {state === "open" ? "Đã kết nối" : state === "connecting" ? "Đang kết nối" : "Chưa kết nối"}
            </Badge>
            {reason && <span>{reason}</span>}
          </div>
          <div className="rounded-lg bg-[#020617] p-2">
            <div ref={box} className="h-[65vh]" />
          </div>
        </>
      )}
    </div>
  );
}
