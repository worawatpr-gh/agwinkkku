import { Link, useRouterState } from "@tanstack/react-router";
import {
  BarChart3,
  Bell,
  Boxes,
  ClipboardList,
  LayoutDashboard,
  Leaf,
  QrCode,
  Settings,
  ShieldCheck,
  Sprout,
  UserCog,
  Users,
  Store,
} from "lucide-react";
import type { ComponentType, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useStore } from "@/lib/store";
import { ROLE_LABEL } from "@/lib/roles";

type NavItem = { to: string; label: string; icon: ComponentType<{ className?: string }> };

const STAFF_NAV: NavItem[] = [
  { to: "/staff/dashboard", label: "แดชบอร์ด", icon: LayoutDashboard },
  { to: "/staff/orders", label: "คำสั่งซื้อ", icon: ClipboardList },
  { to: "/staff/products", label: "สินค้า", icon: Sprout },
  { to: "/staff/inventory", label: "คลังสินค้า", icon: Boxes },
  { to: "/staff/customers", label: "ลูกค้า", icon: Users },
  { to: "/staff/qr", label: "QR Code", icon: QrCode },
  { to: "/staff/analytics", label: "วิเคราะห์ข้อมูล", icon: BarChart3 },
  { to: "/staff/settings", label: "ตั้งค่า", icon: Settings },
];

const ADMIN_NAV: NavItem[] = [
  { to: "/admin/dashboard", label: "แดชบอร์ด", icon: LayoutDashboard },
  { to: "/staff/orders", label: "คำสั่งซื้อ", icon: ClipboardList },
  { to: "/staff/products", label: "สินค้า", icon: Sprout },
  { to: "/staff/inventory", label: "คลังสินค้า", icon: Boxes },
  { to: "/staff/customers", label: "ลูกค้า", icon: Users },
  { to: "/admin/staff", label: "พนักงาน", icon: UserCog },
  { to: "/admin/users", label: "ผู้ใช้ทั้งหมด", icon: ShieldCheck },
  { to: "/admin/shops", label: "คำขอเปิดร้าน", icon: Store },
  { to: "/staff/qr", label: "QR Code", icon: QrCode },
  { to: "/admin/analytics", label: "วิเคราะห์เชิงลึก", icon: BarChart3 },
  { to: "/admin/settings", label: "ตั้งค่าระบบ", icon: Settings },
];

/** Layout สำหรับหลังร้าน (Staff/Admin) — Desktop-first, รองรับแท็บเล็ต */
export function BackofficeShell({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { user, notifications } = useStore();
  const isAdmin = user?.role === "admin";
  const nav = isAdmin ? ADMIN_NAV : STAFF_NAV;
  const unread = notifications.filter((n) => !n.read).length;

  return (
    <div className="min-h-screen bg-muted/40">
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-border bg-sidebar p-4 md:flex">
        <div className="mb-6 flex items-center gap-2 px-1">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Leaf className="size-5" />
          </span>
          <div className="leading-tight">
            <p className="text-sm font-bold">AG winkkku</p>
            <p className="text-xs text-muted-foreground">
              {isAdmin ? "Admin Console" : "Staff Console"}
            </p>
          </div>
        </div>
        <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto">
          {nav.map(({ to, label, icon: Icon }) => (
            <a
              key={to + label}
              href={to}
              className={cn(
                "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                pathname === to
                  ? "bg-secondary text-secondary-foreground"
                  : "text-muted-foreground hover:bg-muted",
              )}
            >
              <Icon className="size-4" />
              {label}
            </a>
          ))}
        </nav>
        <Link
          to="/"
          className="mt-3 rounded-lg px-3 py-2 text-xs text-muted-foreground hover:bg-muted"
        >
          ← กลับหน้าร้านลูกค้า
        </Link>
      </aside>

      <div className="md:pl-60">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-border bg-card/95 px-4 py-3 backdrop-blur">
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-bold tracking-tight">{title}</h1>
            {description && <p className="truncate text-xs text-muted-foreground">{description}</p>}
          </div>
          {actions}
          <button
            type="button"
            aria-label="การแจ้งเตือน"
            className="relative rounded-lg p-2 text-muted-foreground hover:bg-muted"
          >
            <Bell className="size-5" />
            {unread > 0 && (
              <span className="absolute right-1 top-1 size-2 rounded-full bg-destructive" />
            )}
          </button>
          <div className="flex items-center gap-2 rounded-xl border border-border px-2.5 py-1.5">
            <span className="flex size-7 items-center justify-center rounded-lg bg-secondary text-xs font-bold text-secondary-foreground">
              {user?.name.slice(0, 1) ?? "?"}
            </span>
            <div className="hidden leading-tight sm:block">
              <p className="text-xs font-semibold">{user?.name}</p>
              <p className="text-[11px] text-muted-foreground">
                {user ? ROLE_LABEL[user.role] : ""}
              </p>
            </div>
          </div>
        </header>

        {/* เมนูแบบเลื่อนแนวนอนสำหรับแท็บเล็ต/มือถือ */}
        <div className="flex gap-1 overflow-x-auto border-b border-border bg-card px-3 py-2 md:hidden">
          {nav.map(({ to, label }) => (
            <a
              key={to + label}
              href={to}
              className={cn(
                "whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium",
                pathname === to
                  ? "bg-secondary text-secondary-foreground"
                  : "text-muted-foreground",
              )}
            >
              {label}
            </a>
          ))}
        </div>

        <main className="mx-auto w-full max-w-7xl p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
