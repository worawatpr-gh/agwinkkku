import { Link, useRouterState } from "@tanstack/react-router";
import { Home, ShoppingBag, Sprout, User, ShoppingCart, Leaf } from "lucide-react";
import { cn } from "@/lib/utils";
import { useStore } from "@/lib/store";
import type { ReactNode } from "react";

const NAV = [
  { to: "/", label: "หน้าแรก", icon: Home },
  { to: "/shop", label: "ร้านต้นไม้", icon: ShoppingBag },
  { to: "/my-plants", label: "ต้นไม้ของฉัน", icon: Sprout },
  { to: "/profile", label: "โปรไฟล์", icon: User },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { cartCount, user } = useStore();
  const isActive = (to: string) => (to === "/" ? pathname === "/" : pathname.startsWith(to));

  return (
    <div className="min-h-screen bg-background">
      {/* Sidebar — desktop */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-border bg-sidebar p-5 lg:flex">
        <Link to="/" className="mb-8 flex items-center gap-2">
          <span className="flex size-10 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <Leaf className="size-5" />
          </span>
          <span className="text-lg font-bold tracking-tight">AG winkkku</span>
        </Link>
        <nav className="flex flex-1 flex-col gap-1">
          {NAV.filter(({ to }) => to !== "/my-plants" || !!user).map(
            ({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive(to)
                    ? "bg-secondary text-secondary-foreground"
                    : "text-muted-foreground hover:bg-muted",
                )}
              >
                <Icon className="size-5" />
                {label}
              </Link>
            ),
          )}
          {user && (
            <Link
              to="/cart"
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                isActive("/cart")
                  ? "bg-secondary text-secondary-foreground"
                  : "text-muted-foreground hover:bg-muted",
              )}
            >
              <ShoppingCart className="size-5" />
              ตะกร้า
              {cartCount > 0 && (
                <span className="ml-auto rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground">
                  {cartCount}
                </span>
              )}
            </Link>
          )}
        </nav>
      </aside>

      <div className="lg:pl-64">
        <main className="mx-auto w-full max-w-3xl px-4 pb-28 pt-4 lg:max-w-5xl lg:pb-12 lg:pt-8">
          {children}
        </main>
      </div>

      {/* Bottom nav — mobile */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-lg items-stretch justify-between px-2 py-1.5">
          {NAV.filter(({ to }) => to !== "/my-plants" || !!user).map(
            ({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                className={cn(
                  "flex flex-1 flex-col items-center gap-1 rounded-xl px-1 py-1.5 text-[11px] font-medium transition-all",
                  isActive(to) ? "text-primary" : "text-muted-foreground",
                )}
              >
                <span
                  className={cn(
                    "relative flex size-9 items-center justify-center rounded-xl transition-all",
                    isActive(to) && "bg-secondary scale-105",
                  )}
                >
                  <Icon className="size-5" />
                </span>
                {label}
              </Link>
            ),
          )}
          {user && (
            <Link
              to="/cart"
              className={cn(
                "flex flex-1 flex-col items-center gap-1 rounded-xl px-1 py-1.5 text-[11px] font-medium transition-all",
                isActive("/cart") ? "text-primary" : "text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "relative flex size-9 items-center justify-center rounded-xl transition-all",
                  isActive("/cart") && "bg-secondary scale-105",
                )}
              >
                <ShoppingCart className="size-5" />
                {cartCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 min-w-4 rounded-full bg-primary px-1 text-center text-[9px] leading-4 text-primary-foreground">
                    {cartCount > 99 ? "99+" : cartCount}
                  </span>
                )}
              </span>
              ตะกร้า
            </Link>
          )}
        </div>
      </nav>
    </div>
  );
}
