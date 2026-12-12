import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { LuGitBranch, LuRefreshCw, LuRocket } from "react-icons/lu";

import { api, type OpsAction, type OpsRepo } from "@/api";
import { Badge, Button, Card, ErrorBox, Modal, PageHeader, Spinner } from "@/components/ui";
import { dateTime } from "@/lib/format";

import { ActionStatus } from "./shared";

const STEPS: Record<string, string> = {
  backend: "git pull --rebase → pip install → migrate → collectstatic → restart backend",
  default: "git pull --rebase → npm install → npm run build",
};

/** Log của một lượt cập nhật, đọc nối tiếp (offset) tới khi xong. Backend đang restart thì thử lại. */
function JobLog({ id, onDone }: { id: number; onDone?: () => void }) {
  const [text, setText] = useState("");
  const [job, setJob] = useState<OpsAction | null>(null);
  const [lost, setLost] = useState(false);
  const pre = useRef<HTMLPreElement>(null);

  useEffect(() => {
    let offset = 0;
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      try {
        const r = await api.ops.action(id, offset);
        offset = r.offset;
        if (r.log) setText((t) => t + r.log);
        setJob(r);
        setLost(false);
        if (r.status !== "running") {
          onDone?.();
          return;
        }
      } catch {
        setLost(true); // backend đang khởi động lại
      }
      if (!stop) timer = setTimeout(tick, 1500);
    };
    tick();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [id, onDone]);

  useEffect(() => {
    pre.current?.scrollTo({ top: pre.current.scrollHeight });
  }, [text]);

  return (
    <div>
      <div className="mb-2 flex items-center gap-2 text-sm">
        {job && <ActionStatus status={job.status} />}
        {job?.status === "running" && <Spinner className="size-4" />}
        {lost && <span className="text-2xs text-amber-600">Mất kết nối tạm thời (backend có thể đang khởi động lại) — đang thử lại…</span>}
        {job?.detail && job.status === "failed" && <span className="text-2xs text-red-600">Lỗi ở bước: {job.detail}</span>}
      </div>
      <pre ref={pre} className="h-[55vh] overflow-auto rounded-lg bg-slate-950 p-3 font-mono text-xs leading-5 text-slate-100">
        {text || "Đang chờ…"}
      </pre>
    </div>
  );
}

function RepoCard({ repo, onDeploy, deploying }: { repo: OpsRepo; onDeploy: () => void; deploying: boolean }) {
  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-base font-semibold text-slate-900">{repo.name}</span>
            {repo.branch && (
              <Badge tone="slate">
                <LuGitBranch className="mr-1 inline size-3" />
                {repo.branch}
              </Badge>
            )}
            {repo.behind ? <Badge tone="amber">Chậm {repo.behind} commit</Badge> : repo.behind === 0 ? <Badge tone="green">Mới nhất</Badge> : null}
            {repo.ahead ? <Badge tone="red">Có {repo.ahead} commit chưa push</Badge> : null}
            {repo.dirty ? <Badge tone="red">{repo.dirty} file sửa tay trên máy chủ</Badge> : null}
          </div>
          <div className="mt-0.5 truncate text-2xs text-slate-500">{repo.path}</div>
          {repo.head && (
            <div className="mt-2 text-sm text-slate-700">
              <span className="font-mono text-xs text-slate-500">{repo.head.hash}</span> {repo.head.subject}
              <span className="text-2xs text-slate-500">
                {" "}
                · {repo.head.author} · {dateTime(repo.head.date)}
              </span>
            </div>
          )}
          {repo.error && <div className="mt-2 text-sm text-red-600">{repo.error}</div>}
          {repo.fetch_error && <div className="mt-2 text-2xs text-red-600">git fetch lỗi: {repo.fetch_error}</div>}
          {repo.incoming?.length ? (
            <ul className="mt-2 space-y-0.5 border-l-2 border-amber-300 pl-3 text-xs text-slate-600">
              {repo.incoming.map((c) => (
                <li key={c.hash}>
                  <span className="font-mono text-slate-500">{c.hash}</span> {c.subject} <span className="text-slate-400">· {c.author}</span>
                </li>
              ))}
            </ul>
          ) : null}
          <div className="mt-2 text-2xs text-slate-500">{STEPS[repo.name] ?? STEPS.default}</div>
        </div>
        <Button icon={<LuRocket />} loading={deploying} disabled={!!repo.error || !!repo.running_job} onClick={onDeploy}>
          {repo.running_job ? "Đang cập nhật…" : "Cập nhật"}
        </Button>
      </div>
    </Card>
  );
}

export default function DeployPage() {
  const qc = useQueryClient();
  const [fetchRemote, setFetchRemote] = useState(true);
  const repos = useQuery({ queryKey: ["ops", "repos", fetchRemote], queryFn: () => api.ops.repos(fetchRemote) });
  const history = useQuery({ queryKey: ["ops", "actions", "deploy"], queryFn: () => api.ops.actions("deploy") });
  const [viewing, setViewing] = useState<number | null>(null);
  const deploy = useMutation({
    mutationFn: (name: string) => api.ops.deploy(name),
    onSuccess: (job) => {
      setViewing(job.id);
      qc.invalidateQueries({ queryKey: ["ops"] });
    },
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ["ops"] });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Cập nhật code"
        description="Kéo code mới từ GitHub rồi build (frontend) hoặc migrate + khởi động lại (backend) ngay trên máy chủ."
        actions={
          <Button
            variant="secondary"
            icon={<LuRefreshCw />}
            loading={repos.isFetching}
            onClick={() => {
              setFetchRemote(true);
              repos.refetch();
            }}
          >
            Kiểm tra bản mới
          </Button>
        }
      />
      {deploy.error && <ErrorBox error={deploy.error} />}
      {repos.isLoading ? (
        <Spinner className="m-6" />
      ) : repos.error ? (
        <ErrorBox error={repos.error} />
      ) : (
        <div className="space-y-3">
          {repos.data?.map((r) => (
            <RepoCard
              key={r.name}
              repo={r}
              deploying={deploy.isPending && deploy.variables === r.name}
              onDeploy={() => {
                const warn = r.dirty ? `\n\nCẢNH BÁO: có ${r.dirty} file bị sửa tay trên máy chủ, git pull có thể lỗi.` : "";
                const restart = r.name === "backend" ? "\nBackend sẽ khởi động lại (mất kết nối vài giây)." : "";
                if (confirm(`Cập nhật ${r.name}?${restart}${warn}`)) {
                  setFetchRemote(false);
                  deploy.mutate(r.name);
                }
              }}
            />
          ))}
        </div>
      )}

      <Card className="overflow-x-auto p-4">
        <h3 className="mb-2 text-sm font-semibold text-slate-900">Lịch sử cập nhật</h3>
        {history.data?.length ? (
          <table className="w-full min-w-[560px] text-sm">
            <tbody>
              {history.data.map((a) => (
                <tr key={a.id} className="cursor-pointer border-t border-slate-100 hover:bg-slate-50" onClick={() => setViewing(a.id)}>
                  <td className="py-2 pr-3 text-xs text-slate-500">#{a.id}</td>
                  <td className="py-2 pr-3 font-medium">{a.target}</td>
                  <td className="py-2 pr-3 text-xs text-slate-500">{dateTime(a.started_at)}</td>
                  <td className="py-2 pr-3 text-xs text-slate-600">{a.actor_name}</td>
                  <td className="py-2 pr-3">
                    <ActionStatus status={a.status} />
                  </td>
                  <td className="py-2 text-2xs text-red-600">{a.status === "failed" ? a.detail : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="text-sm text-slate-500">Chưa cập nhật lần nào.</p>
        )}
      </Card>

      {viewing !== null && (
        <Modal open title={`Lượt cập nhật #${viewing}`} size="lg" onClose={() => setViewing(null)}>
          <JobLog id={viewing} onDone={refresh} />
        </Modal>
      )}
    </div>
  );
}
