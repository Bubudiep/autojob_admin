import { http } from "./http";
import { createResource } from "./resource";
import type * as T from "./types";

const base = (k: string) => `/api/console/${k}/`;

export const api = {
  companies: {
    ...createResource<T.Company>("companies", base("companies")),
    regenerateKey: (id: T.ID) => http<{ api_key: string }>(`${base("companies")}${id}/regenerate-key/`, { method: "POST" }),
    usage: (id: T.ID) => http<T.CompanyUsage>(`${base("companies")}${id}/usage/`),
    /** Vào app công ty ở chế độ quản trị (quyền owner) → URL mở app kèm mã dùng một lần. target "new" = NewFrontend. */
    enter: (id: T.ID, target?: "new") =>
      http<{ url: string }>(`${base("companies")}${id}/enter/`, { method: "POST", body: target ? { target } : undefined }),
    /** App công ty dùng trên sidebar NewFrontend. */
    apps: (id: T.ID) => http<T.CompanyAppRow[]>(`${base("companies")}${id}/apps/`),
    saveApps: (id: T.ID, apps: { app: T.ID; enabled: boolean; order: number; label: string; group: string }[]) =>
      http<T.CompanyAppRow[]>(`${base("companies")}${id}/apps/`, { method: "PUT", body: { apps } }),
    resetApps: (id: T.ID) => http<T.CompanyAppRow[]>(`${base("companies")}${id}/apps/reset/`, { method: "POST" }),
  },
  /** Danh mục app của nền tảng (không phân trang). */
  apps: {
    key: "apps",
    list: () => http<T.AppModule[]>(base("apps")),
    create: (data: Partial<T.AppModule>) => http<T.AppModule>(base("apps"), { method: "POST", body: data }),
    update: (id: T.ID, data: Partial<T.AppModule>) => http<T.AppModule>(`${base("apps")}${id}/`, { method: "PATCH", body: data }),
    remove: (id: T.ID) => http<void>(`${base("apps")}${id}/`, { method: "DELETE" }),
  },
  /** Vận hành máy chủ — chỉ superuser, máy chủ bật OPS_ENABLED. */
  ops: {
    status: () => http<T.OpsStatus>(base("ops/status")),
    service: (name: string, action: string) =>
      http<{ ok: boolean; output: string }>(`${base("ops/services")}${name}/${action}/`, { method: "POST" }),
    repos: (fetch = false) => http<T.OpsRepo[]>(base("ops/repos"), { query: { fetch: fetch ? 1 : undefined } }),
    deploy: (name: string) => http<T.OpsAction>(`${base("ops/repos")}${name}/deploy/`, { method: "POST" }),
    actions: (kind?: string) => http<T.OpsAction[]>(base("ops/actions"), { query: { kind } }),
    action: (id: number, offset = 0) =>
      http<T.OpsAction & { log: string; offset: number }>(`${base("ops/actions")}${id}/`, { query: { offset } }),
    logSources: () => http<{ sources: { key: string; label: string }[] }>(base("ops/logs")),
    log: (source: string, lines: number, q: string, since: string) =>
      http<{ ok: boolean; text: string }>(base("ops/logs"), { query: { source, lines, q, since } }),
  },
  plans: createResource<T.Plan>("plans", base("plans")),
  accounts: createResource<T.Account>("accounts", base("accounts")),
  stats: () => http<T.ConsoleStats>("/api/console/stats/"),
  me: () => http<T.Me>("/api/me/"),
};
