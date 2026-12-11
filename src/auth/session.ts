/**
 * Phiên đăng nhập của app quản trị: OAuth2 token (client riêng `autojob-admin`).
 * Mặc định token ở sessionStorage (đóng tab là hết phiên); chọn "Ghi nhớ đăng nhập" thì ở localStorage
 * (giữ phiên tới khi đăng xuất / refresh token hết hạn). App này không dùng company key.
 * Không bao giờ lưu mật khẩu ở đây — mật khẩu do trình quản lý mật khẩu của trình duyệt giữ.
 */
import { API_URL, OAUTH_CLIENT_ID } from "@/lib/config";

const TOKEN_KEY = "autojob.admin.tokens";
const REMEMBER_KEY = "autojob.admin.remember"; // tên đăng nhập đã ghi nhớ

/** Phiên hiện tại đang ở kho nào (localStorage nếu đã chọn ghi nhớ). */
const store = () => (localStorage.getItem(TOKEN_KEY) ? localStorage : sessionStorage);

type Tokens = { access_token: string; refresh_token: string; expires_at: number };
type TokenResponse = { access_token: string; refresh_token: string; expires_in: number };

export function saveTokens(data: TokenResponse, remember?: boolean) {
  const tokens: Tokens = {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: Date.now() + (data.expires_in - 30) * 1000,
  };
  const target = remember === undefined ? store() : remember ? localStorage : sessionStorage;
  (target === localStorage ? sessionStorage : localStorage).removeItem(TOKEN_KEY);
  target.setItem(TOKEN_KEY, JSON.stringify(tokens));
}

function loadTokens(): Tokens | null {
  const raw = store().getItem(TOKEN_KEY);
  return raw ? (JSON.parse(raw) as Tokens) : null;
}

export const hasSession = () => loadTokens() !== null;

let refreshing: Promise<string | null> | null = null;

async function refresh(tokens: Tokens): Promise<string | null> {
  const res = await fetch(`${API_URL}/o/token/`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: tokens.refresh_token,
      client_id: OAUTH_CLIENT_ID,
    }),
  });
  if (!res.ok) {
    clearSession();
    return null;
  }
  const data = (await res.json()) as TokenResponse;
  saveTokens(data);
  return data.access_token;
}

/** Access token còn hạn (tự refresh). null = phải đăng nhập lại. */
export async function getAccessToken(): Promise<string | null> {
  const tokens = loadTokens();
  if (!tokens) return null;
  if (Date.now() < tokens.expires_at) return tokens.access_token;
  refreshing ??= refresh(tokens).finally(() => (refreshing = null));
  return refreshing;
}

export function clearSession() {
  sessionStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(TOKEN_KEY);
}

export const rememberedUsername = () => localStorage.getItem(REMEMBER_KEY) ?? "";

export async function revokeAndClear() {
  const tokens = loadTokens();
  clearSession();
  if (tokens) {
    await fetch(`${API_URL}/o/revoke_token/`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ token: tokens.access_token, client_id: OAUTH_CLIENT_ID }),
    }).catch(() => undefined);
  }
}

/** Đăng nhập ngay trên trang /login của app admin (POST /api/public/platform-login/). */
export async function passwordLogin(username: string, password: string, remember = false): Promise<void> {
  const res = await fetch(`${API_URL}/api/public/platform-login/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  const data = (await res.json().catch(() => ({}))) as Partial<TokenResponse> & { detail?: string };
  if (res.status === 429) throw new Error("Thử sai quá nhiều lần, vui lòng đợi một lát rồi thử lại.");
  if (!res.ok || !data.access_token) throw new Error(data.detail || "Không đăng nhập được, vui lòng thử lại.");
  saveTokens(data as TokenResponse, remember);
  if (remember) {
    localStorage.setItem(REMEMBER_KEY, username);
    // Nhờ trình duyệt lưu mật khẩu vào trình quản lý mật khẩu của nó (Chrome/Edge); trình duyệt khác tự hỏi sau khi gửi form.
    const PC = (window as unknown as { PasswordCredential?: new (d: { id: string; password: string; name?: string }) => Credential }).PasswordCredential;
    if (PC && navigator.credentials?.store) await navigator.credentials.store(new PC({ id: username, password, name: username })).catch(() => undefined);
  } else {
    localStorage.removeItem(REMEMBER_KEY);
  }
}
