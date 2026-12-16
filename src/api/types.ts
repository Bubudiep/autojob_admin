/** Kiểu dữ liệu API quản trị nền tảng (/api/console/*) — khớp `apps/console/serializers.py`. */
export type ID = number;
export type Role = "owner" | "admin" | "staff" | "worker";
export type Paginated<T> = { count: number; next: string | null; previous: string | null; results: T[] };

export type Me = {
  id: ID;
  username: string;
  login_id: string;
  full_name: string;
  email: string;
  is_platform_admin: boolean;
  is_superuser: boolean;
  must_change_password: boolean;
};

// --- Vận hành máy chủ (/api/console/ops/) ---
export type OpsService = {
  name: string;
  kind: "systemd" | "container";
  description: string;
  state: string;
  sub_state: string;
  pid: number | null;
  since: string;
  memory: number | null;
  error: string;
  actions: string[];
};

export type OpsStatus = {
  host: {
    hostname: string;
    os: string;
    python: string;
    django: string;
    cpu_count: number | null;
    load: number[] | null;
    uptime: number | null;
    memory: { total?: number; available?: number; swap_total?: number; swap_free?: number };
    disk: { total: number; used: number; free: number; path: string };
    files_disk: { total: number; used: number; free: number; path: string } | null;
    server_time: string;
  };
  checks: { name: string; ok: boolean | null; detail: string; ms?: number }[];
  services: OpsService[];
  terminal_enabled: boolean;
};

export type OpsRepo = {
  name: string;
  path: string;
  exists: boolean;
  error?: string;
  fetch_error?: string;
  branch?: string;
  head?: { hash: string; subject: string; date: string; author: string };
  dirty?: number;
  ahead?: number;
  behind?: number;
  incoming?: { hash: string; subject: string; author: string; date: string }[];
  running_job?: number | null;
};

export type OpsAction = {
  id: number;
  kind: "deploy" | "service" | "terminal";
  target: string;
  action: string;
  status: "running" | "success" | "failed";
  actor: ID | null;
  actor_name: string;
  ip: string | null;
  detail: string;
  exit_code: number | null;
  started_at: string;
  finished_at: string | null;
};

export type Plan = {
  id: ID;
  code: string;
  name: string;
  description: string;
  max_users: number | null;
  max_storage_mb: number | null;
  max_workers: number | null;
  max_factories: number | null;
  max_partners: number | null;
  price_per_month: string;
  features: string[];
  feature_liquid_glass: boolean;
  feature_desktop_client: boolean;
  is_active: boolean;
  order: number;
  companies_count: number;
  created_at: string;
  updated_at: string;
};

export type Company = {
  id: ID;
  code: string;
  api_key: string;
  name: string;
  short_name: string;
  tax_code: string;
  representative: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  description: string;
  primary_color: string;
  logo_url: string | null;
  avatar_url: string | null;
  background_url: string | null;
  plan: ID | null;
  plan_name: string | null;
  plan_started_at: string | null;
  plan_expires_at: string | null;
  max_users_override: number | null;
  max_storage_mb_override: number | null;
  max_users: number | null;
  max_storage_bytes: number | null;
  max_workers_override: number | null;
  max_workers: number | null;
  workers_count: number;
  max_factories_override: number | null;
  max_factories: number | null;
  factories_count: number;
  max_partners_override: number | null;
  max_partners: number | null;
  partners_count: number;
  users_count: number;
  storage_used_bytes: number;
  is_active: boolean;
  note: string;
  /** Biến giao diện riêng của công ty cho NewFrontend (chỉ các khoá đã đặt). */
  theme: Partial<ThemeVars>;
  /** Theme đang áp dụng = mặc định + primary_color + theme. */
  effective_theme: ThemeVars;
  /** Tính năng gói đang mở khoá (còn hạn): liquid_glass, desktop_client */
  features: string[];
  created_at: string;
  updated_at: string;
};

export type ThemeVars = {
  primary: string;
  sidebar: "light" | "dark" | "brand";
  radius: "sharp" | "default" | "round";
  font: "be-vietnam-pro" | "inter" | "system";
  density: "compact" | "comfortable";
  page_bg: string;
  /** classic: giao diện thường · glass: Liquid Glass (chỉ khi gói có tính năng liquid_glass) */
  style: "classic" | "glass";
};

/** App trong danh mục của nền tảng (mục menu của NewFrontend). */
export type AppModule = {
  id: ID;
  key: string;
  name: string;
  description: string;
  icon: string;
  group: string;
  roles: Role[];
  order: number;
  is_core: boolean;
  is_default: boolean;
  is_active: boolean;
  companies_count: number;
  created_at: string;
  updated_at: string;
};

/** App của 1 công ty: danh mục + cấu hình riêng đã gộp. */
export type CompanyAppRow = {
  app: ID;
  key: string;
  name: string;
  description: string;
  icon: string;
  default_group: string;
  roles: Role[];
  is_core: boolean;
  is_default: boolean;
  configured: boolean;
  enabled: boolean;
  order: number;
  label: string;
  group: string;
};

export type Profile = {
  gender: string;
  date_of_birth: string | null;
  address: string;
  hometown: string;
  cccd: string;
  cccd_issue_date: string | null;
  position: string;
  department: string;
  bank_name: string;
  bank_account_number: string;
  bank_account_name: string;
  note: string;
};

export type Account = {
  id: ID;
  company: ID;
  company_code: string | null;
  company_name: string | null;
  username: string;
  login_id: string;
  role: Role;
  full_name: string;
  email: string;
  phone: string;
  is_active: boolean;
  must_change_password: boolean;
  last_login: string | null;
  date_joined: string;
  password?: string;
  profile?: Partial<Profile>;
};

export type CompanyUsage = {
  users: { total: number; active: number } & Record<Role, number>;
  max_users: number | null;
  workers: number;
  max_workers: number | null;
  factories: number;
  max_factories: number | null;
  partners: number;
  max_partners: number | null;
  storage_used_bytes: number;
  storage_on_disk_bytes: number;
  max_storage_bytes: number | null;
  files_by_category: { category: string; files: number }[];
};

export type ConsoleStats = {
  companies: { total: number; active: number; expiring: number };
  users_total: number;
  plans: { id: ID; name: string; n: number }[];
};
