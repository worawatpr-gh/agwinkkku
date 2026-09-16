import { Link } from "@tanstack/react-router";
import { ShieldAlert } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useStore } from "@/lib/store";
import { ROLE_HOME, ROLE_LABEL } from "@/lib/roles";
import type { UserRole } from "@/lib/types";

/** Route Guard ฝั่ง client — ป้องกันจริง ไม่ใช่แค่ซ่อนเมนู (ฝั่ง DB ใช้ RLS อีกชั้น) */
export function RoleGuard({ allow, children }: { allow: UserRole[]; children: ReactNode }) {
  const { user, loading } = useStore();

  if (loading) {
    return (
      <div className="p-10 text-center text-sm text-muted-foreground">กำลังตรวจสอบสิทธิ์…</div>
    );
  }

  if (!user || !allow.includes(user.role)) {
    return <Forbidden403 role={user?.role} />;
  }

  return <>{children}</>;
}

export function Forbidden403({ role }: { role?: UserRole | undefined }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="card-soft max-w-md space-y-3 border border-border/60 p-8 text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
          <ShieldAlert className="size-7" />
        </span>
        <h1 className="text-3xl font-bold">403</h1>
        <p className="font-semibold">คุณไม่มีสิทธิ์เข้าถึงหน้านี้</p>
        <p className="text-sm text-muted-foreground">
          {role ? `บัญชีของคุณเป็น “${ROLE_LABEL[role]}”` : "กรุณาเข้าสู่ระบบด้วยบัญชีที่มีสิทธิ์"}
        </p>
        <div className="flex justify-center gap-2 pt-1">
          <Button asChild className="rounded-xl">
            <a href={role ? ROLE_HOME[role] : "/"}>กลับหน้าหลักของคุณ</a>
          </Button>
          <Button asChild variant="outline" className="rounded-xl">
            <Link to="/profile">เข้าสู่ระบบ</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
