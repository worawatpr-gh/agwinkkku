import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  Bell,
  Info,
  LogOut,
  Mail,
  Shield,
  User,
} from "lucide-react";

import { BackofficeShell } from "@/components/BackofficeShell";
import { Button } from "@/components/ui/button";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/staff/settings")({
  component: StaffSettings,
});

function StaffSettings() {
  const navigate = useNavigate();
  const { user, signOut } = useStore();

  const handleSignOut = async () => {
    await signOut();
    navigate({ to: "/login" });
  };

  return (
    <BackofficeShell title="ตั้งค่า">
      <div className="space-y-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10">
              <Shield className="size-5 text-primary" />
            </div>

            <div>
              <h1 className="text-2xl font-semibold">
                ตั้งค่า
              </h1>
              <p className="text-sm text-muted-foreground">
                จัดการข้อมูลบัญชีและการตั้งค่าระบบ
              </p>
            </div>
          </div>
        </div>

        <section className="rounded-2xl border bg-card p-5">
          <div className="mb-5">
            <h2 className="font-semibold">ข้อมูลบัญชี</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              ข้อมูลบัญชีที่กำลังใช้งานในระบบ
            </p>
          </div>

          <div className="space-y-4">
            <InfoRow
              icon={User}
              label="ชื่อ"
              value={user?.name || "-"}
            />

            <InfoRow
              icon={Mail}
              label="อีเมล"
              value={user?.email || "-"}
            />

            <InfoRow
              icon={Shield}
              label="สิทธิ์การใช้งาน"
              value={
                user?.role === "staff"
                  ? "พนักงาน"
                  : user?.role === "admin"
                    ? "ผู้ดูแลระบบ"
                    : "ลูกค้า"
              }
            />
          </div>
        </section>

        <section className="rounded-2xl border bg-card p-5">
          <div className="mb-5">
            <h2 className="font-semibold">การแจ้งเตือน</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              ตรวจสอบการแจ้งเตือนของระบบ
            </p>
          </div>

          <div className="flex items-center gap-4 rounded-xl border p-4">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10">
              <Bell className="size-5 text-primary" />
            </div>

            <div>
              <p className="font-medium">การแจ้งเตือนในระบบ</p>
              <p className="text-sm text-muted-foreground">
                ระบบรองรับการแจ้งเตือนสำหรับกิจกรรมต่าง ๆ
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border bg-card p-5">
          <div className="mb-5">
            <h2 className="font-semibold">ข้อมูลระบบ</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              ข้อมูลพื้นฐานของระบบ Campus Green
            </p>
          </div>

          <div className="space-y-4">
            <InfoRow
              icon={Info}
              label="ชื่อระบบ"
              value="Campus Green"
            />

            <InfoRow
              icon={Info}
              label="สถานะระบบ"
              value="พร้อมใช้งาน"
            />
          </div>
        </section>

        <section className="rounded-2xl border border-destructive/20 bg-card p-5">
          <div className="mb-4">
            <h2 className="font-semibold">บัญชีผู้ใช้งาน</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              ออกจากบัญชีพนักงานที่กำลังใช้งาน
            </p>
          </div>

          <Button
            variant="destructive"
            className="rounded-xl"
            onClick={() => void handleSignOut()}
          >
            <LogOut className="size-4" />
            ออกจากระบบ
          </Button>
        </section>
      </div>
    </BackofficeShell>
  );
}

function InfoRow({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof User;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-4 rounded-xl border p-4">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10">
        <Icon className="size-5 text-primary" />
      </div>

      <div className="min-w-0">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="truncate font-medium">{value}</p>
      </div>
    </div>
  );
}