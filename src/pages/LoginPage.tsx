import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent } from "react";
import { LuBuilding2, LuEye, LuEyeOff, LuGauge, LuLockKeyhole, LuLogIn, LuShieldCheck, LuUser } from "react-icons/lu";
import { Navigate, useNavigate, useSearchParams } from "react-router";

import { hasSession, passwordLogin, rememberedUsername } from "@/auth/session";
import { Button, ErrorBox, Field, Input } from "@/components/ui";
import { hideSplash } from "@/lib/splash";

const ERRORS: Record<string, string> = {
  "not-admin":
    "Tài khoản này không phải quản trị nền tảng. Tài khoản công ty hãy đăng nhập ở trang người dùng.",
};

/** Đăng nhập quản trị nền tảng — bố cục tham khảo trang đăng nhập quản trị reMini (thẻ 2 cột). */
export default function LoginPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [username, setUsername] = useState(rememberedUsername);
  const [remember, setRemember] = useState(() => rememberedUsername() !== "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const error = params.get("error");
  const redirecting = hasSession() && !error;
  useEffect(() => {
    if (!redirecting) hideSplash();
  }, [redirecting]);
  if (redirecting) return <Navigate to="/" replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setFormError(null);
    try {
      await passwordLogin(username.trim(), password, remember);
      await qc.invalidateQueries({ queryKey: ["me"] });
      navigate("/", { replace: true });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : String(err));
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-br from-slate-50 via-brand-50/40 to-slate-100 text-slate-900">
      <header className="flex h-16 w-full items-center px-4 bg-white shadow">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm">
            <LuGauge size={18} />
          </span>
          <div className="leading-tight">
            <div className="text-base font-bold tracking-tight">AutoJob</div>
            <div className="text-xs text-slate-500">Cổng quản trị nền tảng</div>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-4xl flex-1 items-center justify-center px-4 py-8">
        <div className="grid w-full overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-xl shadow-slate-200/60 md:grid-cols-12">
          <div className="hidden flex-col justify-between bg-gradient-to-br from-brand-700 via-brand-600 to-sky-600 p-8 text-white md:col-span-5 md:flex">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                <LuShieldCheck size={13} /> Quản trị nền tảng
              </div>
              <h1 className="mt-5 text-2xl font-bold leading-snug">
                Quản lý toàn bộ công ty khách hàng
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-white/85">
                Tạo công ty, cấp gói dịch vụ và hạn mức, quản lý tài khoản, vào
                trang công ty ở chế độ quản trị.
              </p>
            </div>
            <div className="space-y-2.5 rounded-2xl bg-white/10 p-4 text-xs">
              <div className="flex items-center gap-2 font-semibold">
                <LuBuilding2 size={14} /> Phiên đăng nhập tách riêng với trang
                công ty
              </div>
              <div className="flex items-center gap-2 font-semibold">
                <LuShieldCheck size={14} /> Mỗi lần vào công ty đều được ghi
                nhật ký
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-center p-7 sm:p-10 md:col-span-7">
            <div className="mx-auto w-full max-w-sm">
              <div className="text-xs font-semibold uppercase tracking-wider text-brand-600">
                Đăng nhập quản trị
              </div>
              <h2 className="mt-1.5 text-2xl font-bold tracking-tight">
                Chào mừng trở lại
              </h2>
              <p className="mt-1.5 text-sm text-slate-500">
                Chỉ dành cho tài khoản quản trị nền tảng. Tài khoản công ty
                không đăng nhập được ở đây.
              </p>
              <form onSubmit={submit} className="mt-6 space-y-3.5">
                {(formError || error) && <ErrorBox error={formError ?? ERRORS[error!] ?? error} />}
                <Field label="Tên đăng nhập">
                  <div className="relative">
                    <LuUser className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      className="h-10 pl-9 text-base"
                      name="username"
                      autoComplete="username"
                      autoFocus={!username}
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                    />
                  </div>
                </Field>
                <Field label="Mật khẩu">
                  <div className="relative">
                    <LuLockKeyhole className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      className="h-10 px-9 text-base"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      autoFocus={!!username}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
                      aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                    >
                      {showPassword ? <LuEyeOff className="size-4" /> : <LuEye className="size-4" />}
                    </button>
                  </div>
                </Field>
                <label className="flex cursor-pointer select-none items-center gap-2 text-sm text-slate-600">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="size-4 rounded border-slate-300 accent-brand-600"
                  />
                  Ghi nhớ tài khoản và mật khẩu
                </label>
                <Button type="submit" className="!mt-5 h-10 w-full text-base" icon={<LuLogIn />} loading={loading}>
                  Đăng nhập
                </Button>
              </form>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
