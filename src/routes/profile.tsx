import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Bell, ChevronRight, LogOut, Package, Settings, Sparkles, Sprout, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "โปรไฟล์ — Campus Green" },
      { name: "description", content: "จัดการข้อมูลส่วนตัว คำสั่งซื้อ ต้นไม้ของฉัน แต้มสะสม และการแจ้งเตือน" },
      { property: "og:title", content: "โปรไฟล์ — Campus Green" },
      { property: "og:description", content: "จัดการบัญชี คำสั่งซื้อ และแต้มสะสมของคุณ" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const navigate = useNavigate();
  const { user, notifications, signOut, signIn } = useStore();
  const unread = notifications.filter((n) => !n.read).length;

  if (!user) {
    return (
      <div className="card-soft mx-auto max-w-sm space-y-3 border border-border/60 p-6 text-center">
        <h1 className="text-xl font-bold">เข้าสู่ระบบ</h1>
        <p className="text-sm text-muted-foreground">เข้าสู่ระบบเพื่อจัดการต้นไม้และคำสั่งซื้อของคุณ</p>
        <Button className="w-full rounded-xl" onClick={() => signIn("customer")}>
          เข้าสู่ระบบ (นักศึกษา)
        </Button>
        <Button variant="outline" className="w-full rounded-xl" onClick={() => signIn("admin")}>
          เข้าสู่ระบบ (ผู้ดูแลร้าน)
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold tracking-tight">โปรไฟล์</h1>

      <section className="card-soft flex items-center gap-4 border border-border/60 p-4">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-secondary text-lg font-bold text-secondary-foreground">
          {user.name.slice(0, 1)}
        </span>
        <div className="min-w-0">
          <p className="truncate font-semibold">{user.name}</p>
          <p className="truncate text-sm text-muted-foreground">{user.email}</p>
          <p className="text-sm text-primary">แต้มสะสม {user.points} แต้ม</p>
        </div>
      </section>

      <section className="card-soft divide-y divide-border border border-border/60">
        <Item icon={<User className="size-4" />} label="ข้อมูลส่วนตัว" onClick={() => toast("เร็ว ๆ นี้")} />
        <Item icon={<Package className="size-4" />} label="คำสั่งซื้อของฉัน" to="/orders" />
        <Item icon={<Sprout className="size-4" />} label="ต้นไม้ของฉัน" to="/my-plants" />
        <Item icon={<Sparkles className="size-4" />} label="AI วิเคราะห์ต้นไม้" to="/ai" />
        <Item
          icon={<Bell className="size-4" />}
          label={unread > 0 ? `การแจ้งเตือน (${unread})` : "การแจ้งเตือน"}
          onClick={() => toast("เร็ว ๆ นี้")}
        />
        <Item icon={<Settings className="size-4" />} label="ตั้งค่า" onClick={() => toast("เร็ว ๆ นี้")} />
      </section>

      <Separator />

      <Button
        variant="outline"
        className="w-full rounded-xl text-destructive"
        onClick={() => {
          signOut();
          toast.success("ออกจากระบบแล้ว");
          navigate({ to: "/" });
        }}
      >
        <LogOut className="size-4" /> ออกจากระบบ
      </Button>
    </div>
  );
}

function Item({
  icon,
  label,
  to,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  to?: "/orders" | "/my-plants" | "/ai";
  onClick?: () => void;
}) {
  const inner = (
    <>
      <span className="text-primary">{icon}</span>
      <span className="flex-1 text-sm font-medium">{label}</span>
      <ChevronRight className="size-4 text-muted-foreground" />
    </>
  );
  if (to)
    return (
      <Link to={to} className="flex items-center gap-3 p-4 transition-colors hover:bg-muted">
        {inner}
      </Link>
    );
  return (
    <button type="button" onClick={onClick} className="flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-muted">
      {inner}
    </button>
  );
}
