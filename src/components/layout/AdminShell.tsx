import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import type { IconType } from "react-icons";
import {
  LuActivity,
  LuRocket,
  LuScrollText,
  LuSquareTerminal,
  LuBuilding2,
  LuChevronRight,
  LuCornerDownLeft,
  LuGauge,
  LuLayoutDashboard,
  LuLayoutGrid,
  LuLogOut,
  LuMenu,
  LuPackage,
  LuPanelLeftClose,
  LuPanelLeftOpen,
  LuRefreshCw,
  LuSearch,
  LuUsers,
} from "react-icons/lu";
import { matchPath, Outlet, useLocation, useNavigate } from "react-router";

import { useAuth } from "@/auth/AuthProvider";
import { cn } from "@/lib/cn";
import { hideSplash } from "@/lib/splash";

/**
 * Khung trang quản trị nền tảng — tham khảo AdminShell của reMini (kiểu Jira / Figma):
 *   TopBar 48px (logo + thu gọn · Breadcrumbs ⟷ ô tìm nhanh Ctrl K · tài khoản)
 *   Sidebar trái 240px / 56px khi thu gọn, nhóm mục, khối nền xanh trượt tới mục đang chọn
 *   PageContent nền xám nhạt. Điện thoại: menu trái thành ngăn kéo.
 * Mỗi phần có data-ui="<Tên>" để F12 → Elements tìm đúng chỗ.
 */

type NavItem = { to: string; label: string; icon: IconType };
type NavGroup = { title: string; items: NavItem[]; superuser?: boolean };

const GROUPS: NavGroup[] = [
  { title: "Tổng quan", items: [{ to: "/", label: "Bảng điều khiển", icon: LuLayoutDashboard }] },
  {
    title: "Khách hàng",
    items: [
      { to: "/cong-ty", label: "Công ty", icon: LuBuilding2 },
      { to: "/tai-khoan", label: "Tài khoản", icon: LuUsers },
    ],
  },
  {
    title: "Cấu hình",
    items: [
      { to: "/goi-dich-vu", label: "Gói dịch vụ", icon: LuPackage },
      { to: "/ung-dung", label: "Ứng dụng", icon: LuLayoutGrid },
    ],
  },
];

GROUPS.push({
  title: "Hệ thống",
  superuser: true,
  items: [
    { to: "/he-thong", label: "Tình trạng & dịch vụ", icon: LuActivity },
    { to: "/he-thong/cap-nhat", label: "Cập nhật code", icon: LuRocket },
    { to: "/he-thong/nhat-ky", label: "Log hệ thống", icon: LuScrollText },
    { to: "/he-thong/terminal", label: "Terminal", icon: LuSquareTerminal },
  ],
});

/** Nhóm "Hệ thống" chỉ hiện với superuser nền tảng. */
function useGroups() {
  const { me } = useAuth();
  const superuser = !!me?.is_superuser;
  return useMemo(() => GROUPS.filter((g) => !g.superuser || superuser), [superuser]);
}

const COLLAPSE_KEY = "autojob-admin:sidebar-collapsed";

function useActive() {
  const { pathname } = useLocation();
  for (const g of GROUPS)
    for (const i of g.items)
      if (i.to === "/" || i.to === "/he-thong" ? pathname === i.to : matchPath({ path: i.to, end: false }, pathname))
        return { group: g, item: i, pathname };
  return { group: null, item: null, pathname };
}

export function AdminShell() {
  const navigate = useNavigate();
  const { group, item, pathname } = useActive();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSE_KEY) === "1");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem(COLLAPSE_KEY, collapsed ? "1" : "0");
  }, [collapsed]);

  // Ctrl / ⌘ + K → tìm nhanh mục
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Khung đã vẽ (đã qua RequirePlatformAdmin) → tắt splash điện thoại
  useEffect(hideSplash, []);

  const breadcrumb: ReactNode[] = ["Quản trị nền tảng"];
  if (group && group.title !== item?.label) breadcrumb.push(group.title);
  if (item) breadcrumb.push(item.label);
  if (item && pathname !== item.to) breadcrumb.push("Chi tiết");

  const go = (to: string) => navigate(to);

  return (
    <div data-ui="AdminShell" className="min-h-screen bg-white text-slate-900">
      <TopBar
        collapsed={collapsed}
        breadcrumb={breadcrumb}
        onToggleCollapsed={() => setCollapsed((c) => !c)}
        onOpenMenu={() => setMobileOpen(true)}
        onOpenSearch={() => setPaletteOpen(true)}
      />

      {mobileOpen && (
        <MobileDrawer active={item?.to} onClose={() => setMobileOpen(false)} onSelect={go} onOpenSearch={() => { setMobileOpen(false); setPaletteOpen(true); }} />
      )}

      <div className="flex">
        <aside
          data-ui="Sidebar"
          className={cn(
            "sticky top-12 hidden h-[calc(100vh-48px)] shrink-0 flex-col border-r border-slate-200 bg-white transition-[width] duration-150 lg:flex",
            collapsed ? "w-14" : "w-50",
          )}
        >
          <div className={cn("min-h-0 flex-1 overflow-y-auto py-3", collapsed ? "px-2" : "px-3")}>
            <SidebarNav active={item?.to} mini={collapsed} onSelect={go} />
          </div>
          <div data-ui="SidebarFooter" className={cn("border-t border-slate-200", collapsed ? "p-2" : "p-3")}>
            <UserBox mini={collapsed} />
          </div>
        </aside>

        <main data-ui="PageContent" className="min-h-[calc(100vh-48px)] min-w-0 flex-1 bg-slate-50 px-3 py-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:px-5 lg:px-8 lg:py-5 max-sm:mobile:px-4">
          <div className="mb-1.5 md:hidden mobile:hidden">
            <Breadcrumbs items={breadcrumb} />
          </div>
          <Outlet />
        </main>
      </div>

      {paletteOpen && <CommandPalette onClose={() => setPaletteOpen(false)} onSelect={go} />}
    </div>
  );
}

function Logo() {
  return (
    <div data-ui="TopBarLogo" className="flex min-w-0 items-center gap-2 overflow-hidden whitespace-nowrap">
      <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-slate-900 text-white">
        <LuGauge size={15} />
      </span>
      <span className="text-sm font-semibold text-slate-900">AutoJob</span>
      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-2xs font-semibold text-amber-800">Quản trị nền tảng</span>
    </div>
  );
}

function IconButton({ label, onClick, className, children }: { label: string; onClick: () => void; className?: string; children: ReactNode }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className={cn("inline-flex size-7 shrink-0 items-center justify-center rounded-md text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 mobile:size-9 mobile:rounded-full mobile:[&_svg]:size-[17px]", className)}
    >
      {children}
    </button>
  );
}

/** TopBar — TopBarBrand (rộng bằng Sidebar) · TopBarCenter (Breadcrumbs ⟷ QuickSearchButton) · TopBarRight */
function TopBar({
  collapsed,
  breadcrumb,
  onToggleCollapsed,
  onOpenMenu,
  onOpenSearch,
}: {
  collapsed: boolean;
  breadcrumb: ReactNode[];
  onToggleCollapsed: () => void;
  onOpenMenu: () => void;
  onOpenSearch: () => void;
}) {
  return (
    <header data-ui="TopBar" className="sticky top-0 z-40 flex h-12 items-center border-b border-slate-200 bg-white mobile:h-14 mobile:pt-[env(safe-area-inset-top)] mobile:box-content">
      <div
        data-ui="TopBarBrand"
        className={cn(
          "flex h-full shrink-0 items-center gap-2 px-2 sm:px-3 lg:border-r lg:border-slate-200 lg:transition-[width] lg:duration-150",
          collapsed ? "lg:w-14 lg:justify-center lg:px-0" : "lg:w-50",
        )}
      >
        <IconButton label="Mở menu" onClick={onOpenMenu} className="lg:hidden">
          <LuMenu size={16} />
        </IconButton>
        <div className={cn("min-w-0 flex-1", collapsed && "lg:hidden")}>
          <Logo />
        </div>
        <IconButton label={collapsed ? "Mở rộng menu" : "Thu gọn menu"} onClick={onToggleCollapsed} className="hidden lg:inline-flex">
          {collapsed ? <LuPanelLeftOpen size={16} /> : <LuPanelLeftClose size={16} />}
        </IconButton>
      </div>

      <div data-ui="TopBarCenter" className="flex min-w-0 flex-1 items-center gap-4 px-2 sm:px-5 lg:px-8">
        <div className="hidden min-w-0 flex-1 md:block">
          <Breadcrumbs items={breadcrumb} />
        </div>
        <div data-ui="QuickSearchButton" className="hidden w-64 shrink-0 md:block xl:w-80">
          <button
            type="button"
            onClick={onOpenSearch}
            className="flex h-7 w-full items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-2.5 text-left text-xs text-slate-400 transition hover:border-slate-300 hover:bg-white"
          >
            <LuSearch size={14} />
            <span className="flex-1 truncate">Tìm mục, chuyển trang…</span>
            <kbd className="rounded border border-slate-200 bg-white px-1.5 font-sans text-2xs font-semibold text-slate-500">Ctrl K</kbd>
          </button>
        </div>
      </div>

      <div data-ui="TopBarRight" className="ml-auto flex shrink-0 items-center gap-1.5 pr-2 sm:pr-3">
        <IconButton label="Tìm nhanh" onClick={onOpenSearch} className="md:hidden">
          <LuSearch size={16} />
        </IconButton>
      </div>
    </header>
  );
}

function Breadcrumbs({ items }: { items: ReactNode[] }) {
  return (
    <div data-ui="Breadcrumbs" className="flex min-w-0 items-center gap-1 text-xs text-slate-400">
      {items.map((b, i) => (
        <Fragment key={i}>
          {i > 0 && <LuChevronRight size={10} className="shrink-0 text-slate-300" />}
          <span className={cn("truncate", i === items.length - 1 && "font-medium text-slate-600")}>{b}</span>
        </Fragment>
      ))}
    </div>
  );
}

/** SidebarNav — các nhóm (SidebarGroup = SidebarGroupLabel + SidebarItem) */
function SidebarNav({ active, mini, onSelect }: { active?: string; mini: boolean; onSelect: (to: string) => void }) {
  const navRef = useRef<HTMLElement>(null);
  const groups = useGroups();
  return (
    <nav ref={navRef} data-ui="SidebarNav" className="relative space-y-3">
      <SidebarActiveIndicator navRef={navRef} watch={`${active}|${mini}`} />
      {groups.map((g, gi) => (
        <div key={g.title} data-ui="SidebarGroup">
          {mini ? (
            gi > 0 && <div className="mx-auto mb-3 h-px w-6 bg-slate-300" />
          ) : (
            <div data-ui="SidebarGroupLabel" className="mb-1 px-2 text-xs font-medium leading-4 text-slate-500">
              {g.title}
            </div>
          )}
          <div className="space-y-px">
            {g.items.map((it) => {
              const on = it.to === active;
              const Icon = it.icon;
              return (
                <button
                  key={it.to}
                  type="button"
                  data-ui="SidebarItem"
                  title={mini ? it.label : undefined}
                  onClick={() => onSelect(it.to)}
                  aria-current={on ? "page" : undefined}
                  className={cn(
                    "group relative flex h-8 w-full items-center gap-2.5 rounded-md text-left text-base transition-colors",
                    mini ? "justify-center" : "px-2",
                    on ? "font-semibold text-brand-700" : "font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900",
                  )}
                >
                  <Icon size={16} className={cn("shrink-0", on ? "text-brand-600" : "text-slate-400 group-hover:text-slate-600")} />
                  {!mini && <span className="min-w-0 flex-1 truncate">{it.label}</span>}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

/** Khối nền xanh nhạt + vạch trái trượt tới mục đang chọn. */
function SidebarActiveIndicator({ navRef, watch }: { navRef: RefObject<HTMLElement | null>; watch: string }) {
  const [box, setBox] = useState<{ top: number; left: number; width: number; height: number } | null>(null);
  const [animate, setAnimate] = useState(false);
  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const measure = () => {
      const el = nav.querySelector<HTMLElement>('[data-ui="SidebarItem"][aria-current="page"]');
      if (!el) {
        setBox(null);
        return;
      }
      const n = nav.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      setBox({ top: r.top - n.top, left: r.left - n.left, width: r.width, height: r.height });
    };
    measure();
    const t = requestAnimationFrame(() => setAnimate(true));
    const ro = new ResizeObserver(measure);
    ro.observe(nav);
    return () => {
      cancelAnimationFrame(t);
      ro.disconnect();
    };
  }, [navRef, watch]);
  if (!box) return null;
  return (
    <span
      aria-hidden
      data-ui="SidebarActiveIndicator"
      className={cn("pointer-events-none absolute left-0 top-0 rounded-md bg-brand-50", animate && "transition-[transform,width,height] duration-200 ease-out")}
      style={{ transform: `translate(${box.left}px, ${box.top}px)`, width: box.width, height: box.height }}
    >
      <span className="absolute inset-y-1.5 left-0 w-[3px] rounded-r bg-brand-600" />
    </span>
  );
}

function UserBox({ mini }: { mini: boolean }) {
  const { me, logout } = useAuth();
  const name = me?.full_name || me?.username || "";
  const initial = name.trim().charAt(0).toUpperCase() || "A";
  if (mini)
    return (
      <div className="flex flex-col items-center gap-1">
        <span title={name} className="flex size-7 items-center justify-center rounded-full bg-brand-600 text-2xs font-semibold text-white">
          {initial}
        </span>
        <IconButton label="Đăng xuất" onClick={() => void logout()}>
          <LuLogOut size={15} />
        </IconButton>
      </div>
    );
  return (
    <div data-ui="UserBox" className="flex items-center gap-2">
      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-600 text-2xs font-semibold text-white">{initial}</span>
      <div className="min-w-0 flex-1 leading-tight">
        <div className="truncate text-sm font-semibold text-slate-900">{name}</div>
        <div className="truncate text-xs text-slate-500">Quản trị nền tảng</div>
      </div>
      <IconButton label="Đăng xuất" onClick={() => void logout()}>
        <LuLogOut size={15} />
      </IconButton>
    </div>
  );
}

/** CommandPalette — Ctrl K: gõ để lọc mục, ↑ ↓ chọn, Enter mở, Esc đóng */
function CommandPalette({ onClose, onSelect }: { onClose: () => void; onSelect: (to: string) => void }) {
  const [q, setQ] = useState("");
  const [idx, setIdx] = useState(0);
  const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase();
  const groups = useGroups();
  const list = useMemo(() => {
    const k = norm(q.trim());
    return groups.flatMap((g) => g.items.map((i) => ({ ...i, group: g.title }))).filter((i) => !k || norm(`${i.label} ${i.group}`).includes(k));
  }, [q, groups]);

  const pick = (to: string) => {
    onSelect(to);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/40 px-3 pt-[12vh] mobile:pt-[max(0.75rem,env(safe-area-inset-top))]" onMouseDown={onClose}>
      <div className="w-full max-w-[520px] overflow-hidden rounded-xl bg-white shadow-overlay mobile:rounded-2xl" onMouseDown={(e) => e.stopPropagation()}>
        <div data-ui="CommandPalette" className="flex items-center gap-2 border-b border-slate-200 px-3">
          <LuSearch size={15} className="text-slate-400" />
          <input
            autoFocus
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setIdx(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setIdx((i) => Math.min(list.length - 1, i + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setIdx((i) => Math.max(0, i - 1));
              } else if (e.key === "Enter" && list[idx]) pick(list[idx].to);
              else if (e.key === "Escape") onClose();
            }}
            placeholder="Tìm mục… (VD: công ty, gói, tài khoản)"
            className="h-10 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400 mobile:h-11"
          />
          <kbd className="rounded border border-slate-200 px-1.5 text-2xs font-semibold text-slate-500 mobile:hidden">Esc</kbd>
          <button type="button" onClick={onClose} className="hidden h-8 rounded-full px-3 text-xs font-medium text-brand-600 active:bg-brand-50 mobile:block">
            Đóng
          </button>
        </div>
        <div className="max-h-[360px] overflow-y-auto p-1.5 mobile:max-h-[60dvh]">
          {list.map((i, n) => {
            const Icon = i.icon;
            const on = n === idx;
            return (
              <button
                key={i.to}
                type="button"
                onMouseEnter={() => setIdx(n)}
                onClick={() => pick(i.to)}
                className={cn("flex h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-left text-xs mobile:h-10 mobile:rounded-lg", on ? "bg-brand-50 text-brand-700" : "text-slate-700")}
              >
                <Icon size={16} className={on ? "text-brand-600" : "text-slate-500"} />
                <span className="flex-1 font-medium">{i.label}</span>
                <span className="text-2xs text-slate-400">{i.group}</span>
                {on && <LuCornerDownLeft size={13} className="text-brand-600" />}
              </button>
            );
          })}
          {list.length === 0 && <div className="py-8 text-center text-sm text-slate-400">Không có mục phù hợp</div>}
        </div>
      </div>
    </div>
  );
}

/**
 * MobileDrawer — menu kéo trái trên điện thoại (kiểu sidebar Google AI Studio, giống NewFrontend):
 *   đầu (logo + tên · nút thu menu) · nhóm mục (nhãn CHỮ HOA giãn chữ, mục bo tròn)
 *   chân (hàng icon: tìm nhanh · tải lại · đăng xuất) · tài khoản. Máy tính (≥ lg) không dùng khối này.
 */
function MobileDrawer({
  active,
  onClose,
  onSelect,
  onOpenSearch,
}: {
  active?: string;
  onClose: () => void;
  onSelect: (to: string) => void;
  onOpenSearch: () => void;
}) {
  const { me, logout } = useAuth();
  const groups = useGroups();
  const name = me?.full_name || me?.username || "";
  const initial = name.trim().charAt(0).toLocaleUpperCase("vi-VN") || "A";

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  const tool = "flex size-9 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 active:bg-slate-100";

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <div className="absolute inset-0 animate-[m-fade-in_0.2s_ease] bg-slate-950/40" onClick={onClose} />
      <aside
        data-ui="MobileSidebar"
        className="absolute inset-y-0 left-0 flex w-[min(70vw,264px)] animate-[m-slide-in-left_0.2s_ease-out] flex-col bg-[#f7f8f9]"
      >
        <div data-ui="MobileDrawerHeader" className="flex shrink-0 items-center gap-3 pr-3 pl-5 pt-[max(1rem,env(safe-area-inset-top))] pb-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white">
              <LuGauge size={15} />
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-[14px] font-semibold tracking-tight text-slate-900">AutoJob</span>
              <span className="block text-[10px] font-semibold text-amber-700">Quản trị nền tảng</span>
            </span>
          </div>
          <button
            type="button"
            aria-label="Thu menu"
            title="Thu menu"
            onClick={onClose}
            className="ml-auto flex size-10 shrink-0 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <LuPanelLeftClose size={15} />
          </button>
        </div>

        <nav data-ui="MobileDrawerNav" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-4">
          {groups.map((g, gi) => (
            <div key={g.title} data-ui="MobileDrawerGroup" className={cn(gi > 0 && "mt-3.5")}>
              <div className="mb-1 px-4 text-[9px] font-medium uppercase leading-4 tracking-[0.08em] text-slate-500">{g.title}</div>
              {g.items.map((it) => {
                const on = it.to === active;
                const Icon = it.icon;
                return (
                  <button
                    key={it.to}
                    type="button"
                    data-ui="MobileDrawerItem"
                    aria-current={on ? "page" : undefined}
                    onClick={() => onSelect(it.to)}
                    className={cn(
                      "flex h-9 w-full items-center gap-3 rounded-full px-4 text-left text-[12px] transition-colors",
                      on ? "bg-brand-100/70 font-semibold text-brand-800" : "text-slate-700 active:bg-slate-200/60",
                    )}
                  >
                    <Icon size={15} className={cn("shrink-0", on ? "text-brand-600" : "text-slate-500")} />
                    <span className="min-w-0 flex-1 truncate">{it.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div data-ui="MobileDrawerFooter" className="shrink-0 border-t border-slate-200 px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-around">
            <button type="button" aria-label="Tìm nhanh" title="Tìm nhanh" onClick={onOpenSearch} className={tool}>
              <LuSearch size={15} />
            </button>
            <button type="button" aria-label="Tải lại trang" title="Tải lại trang" onClick={() => window.location.reload()} className={tool}>
              <LuRefreshCw size={14} />
            </button>
            <button type="button" aria-label="Đăng xuất" title="Đăng xuất" onClick={() => void logout()} className={cn(tool, "hover:text-[#ae2e24]")}>
              <LuLogOut size={15} />
            </button>
          </div>
          <div data-ui="MobileDrawerAccount" className="mt-1 flex w-full items-center gap-3 rounded-full px-2 py-2">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-600 text-[11px] font-semibold text-white">{initial}</span>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-[11px] font-medium text-slate-900">{name}</span>
              <span className="block truncate text-[9px] text-slate-500">{["Quản trị nền tảng", me?.username].filter(Boolean).join(" · ")}</span>
            </span>
          </div>
        </div>
      </aside>
    </div>
  );
}