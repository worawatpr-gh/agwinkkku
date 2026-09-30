import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Bell,
  ChevronRight,
  LogOut,
  Mail,
  MapPin,
  Package,
  Phone,
  Save,
  Settings,
  ShoppingCart,
  Sparkles,
  Sprout,
  User,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "โปรไฟล์ — AG winkkku" },
      {
        name: "description",
        content: "จัดการข้อมูลส่วนตัว บัญชี การแจ้งเตือน และข้อมูลการใช้งาน AG winkkku",
      },
      { property: "og:title", content: "โปรไฟล์ — AG winkkku" },
      {
        property: "og:description",
        content: "จัดการข้อมูลส่วนตัวและบัญชีของคุณบน AG winkkku",
      },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const navigate = useNavigate();

  const {
    user,
    notifications,
    signOut,
    updateProfile,
  } = useStore();

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");

  const unread = notifications.filter((notification) => !notification.read).length;

  useEffect(() => {
    if (!user) return;

    setName(user.name ?? "");
    setEmail(user.email ?? "");
    setPhone(user.phone ?? "");
    setAddress(user.address ?? "");
    setAvatarUrl(user.avatar_url ?? "");
  }, [user]);

  if (!user) {
    return (
      <div className="card-soft mx-auto max-w-sm space-y-3 border border-border/60 p-6 text-center">
        <h1 className="text-xl font-bold">เข้าสู่ระบบ</h1>

        <p className="text-sm text-muted-foreground">
          เข้าสู่ระบบเพื่อจัดการบัญชี ต้นไม้ และคำสั่งซื้อของคุณ
        </p>

        <Button
          className="w-full rounded-xl"
          onClick={() => navigate({ to: "/login" })}
        >
          เข้าสู่ระบบ
        </Button>
      </div>
    );
  }

  const isCustomer = user.role === "customer";

  const roleLabel =
    user.role === "admin"
      ? "ผู้ดูแลระบบ"
      : user.role === "staff"
        ? "เจ้าหน้าที่"
        : "ลูกค้า";

  const handleOpenEdit = () => {
    setName(user.name ?? "");
    setEmail(user.email ?? "");
    setPhone(user.phone ?? "");
    setAddress(user.address ?? "");
    setAvatarUrl(user.avatar_url ?? "");
    setEditing(true);
  };

  const handleSaveProfile = async () => {
    if (!name.trim()) {
      toast.error("กรุณากรอกชื่อ");
      return;
    }

    if (!email.trim()) {
      toast.error("กรุณากรอกอีเมล");
      return;
    }

    try {
      setSaving(true);

      await updateProfile({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        address: address.trim(),
        avatar_url: avatarUrl.trim(),
      });

      toast.success("บันทึกข้อมูลโปรไฟล์แล้ว");
      setEditing(false);
    } catch (error) {
      console.error("Update profile error:", error);

      const message =
        error instanceof Error
          ? error.message
          : "ไม่สามารถบันทึกข้อมูลโปรไฟล์ได้";

      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = () => {
    signOut();
    toast.success("ออกจากระบบแล้ว");
    navigate({ to: "/" });
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">โปรไฟล์</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          จัดการข้อมูลส่วนตัวและบัญชีของคุณ
        </p>
      </div>

      {/* Profile summary */}
      <section className="card-soft border border-border/60 p-5">
        <div className="flex items-center gap-4">
          {user.avatar_url ? (
            <img
              src={user.avatar_url}
              alt={user.name}
              className="size-16 rounded-2xl object-cover"
            />
          ) : (
            <span className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-secondary text-xl font-bold text-secondary-foreground">
              {user.name?.slice(0, 1).toUpperCase() || "U"}
            </span>
          )}

          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-semibold">{user.name}</p>

            <p className="truncate text-sm text-muted-foreground">
              {user.email}
            </p>

            <div className="mt-1 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                {roleLabel}
              </span>

              {isCustomer && (
                <span className="text-sm text-primary">
                  แต้มสะสม {user.points} แต้ม
                </span>
              )}
            </div>
          </div>

          <Button
            variant="outline"
            className="shrink-0 rounded-xl"
            onClick={handleOpenEdit}
          >
            แก้ไข
          </Button>
        </div>
      </section>

      {/* Personal information */}
      <section className="card-soft border border-border/60">
        <div className="flex items-center justify-between p-4">
          <div>
            <h2 className="font-semibold">ข้อมูลส่วนตัว</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              ข้อมูลที่ใช้สำหรับบัญชี AG winkkku
            </p>
          </div>
        </div>

        <Separator />

        <div className="grid gap-4 p-4 sm:grid-cols-2">
          <InfoRow
            icon={<User className="size-4" />}
            label="ชื่อ"
            value={user.name || "-"}
          />

          <InfoRow
            icon={<Mail className="size-4" />}
            label="อีเมล"
            value={user.email || "-"}
          />

          <InfoRow
            icon={<Phone className="size-4" />}
            label="เบอร์โทรศัพท์"
            value={user.phone || "-"}
          />

          <InfoRow
            icon={<MapPin className="size-4" />}
            label="ที่อยู่"
            value={user.address || "-"}
          />
        </div>
      </section>

      {/* Customer-only menu */}
      {isCustomer && (
        <section className="card-soft divide-y divide-border border border-border/60">
          <Item
            icon={<Package className="size-4" />}
            label="คำสั่งซื้อของฉัน"
            to="/orders"
          />

          <Item
            icon={<ShoppingCart className="size-4" />}
            label="ตะกร้าสินค้า"
            to="/cart"
          />

          <Item
            icon={<Sprout className="size-4" />}
            label="ต้นไม้ของฉัน"
            to="/my-plants"
          />

          <Item
            icon={<Sparkles className="size-4" />}
            label="AI วิเคราะห์ต้นไม้"
            to="/ai"
          />
        </section>
      )}

      {/* Common account menu */}
      <section className="card-soft divide-y divide-border border border-border/60">
        <Item
          icon={<Bell className="size-4" />}
          label={
            unread > 0
              ? `การแจ้งเตือน (${unread})`
              : "การแจ้งเตือน"
          }
          onClick={() => toast("ระบบการแจ้งเตือนกำลังพัฒนา")}
        />

        <Item
          icon={<Settings className="size-4" />}
          label="ตั้งค่าบัญชี"
          onClick={() => toast("การตั้งค่าบัญชีกำลังพัฒนา")}
        />
      </section>

      <Separator />

      <Button
        variant="outline"
        className="w-full rounded-xl text-destructive hover:text-destructive"
        onClick={handleSignOut}
      >
        <LogOut className="size-4" />
        ออกจากระบบ
      </Button>

      {/* Edit profile dialog */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-background p-5 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold">แก้ไขข้อมูลส่วนตัว</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  แก้ไขข้อมูลที่ใช้ในบัญชีของคุณ
                </p>
              </div>

              <Button
                variant="ghost"
                size="icon"
                className="rounded-xl"
                onClick={() => setEditing(false)}
                disabled={saving}
              >
                <X className="size-5" />
              </Button>
            </div>

            <div className="space-y-4">
              <FormField
                label="ชื่อ"
                value={name}
                onChange={setName}
                placeholder="ชื่อของคุณ"
              />

              <FormField
                label="อีเมล"
                type="email"
                value={email}
                onChange={setEmail}
                placeholder="example@email.com"
              />

              <FormField
                label="เบอร์โทรศัพท์"
                value={phone}
                onChange={setPhone}
                placeholder="08x-xxx-xxxx"
              />

              <div className="space-y-1.5">
                <label className="text-sm font-medium">ที่อยู่</label>

                <textarea
                  value={address}
                  onChange={(event) => setAddress(event.target.value)}
                  placeholder="ที่อยู่สำหรับการติดต่อหรือจัดส่ง"
                  rows={3}
                  className="w-full resize-none rounded-xl border border-input bg-background px-3 py-2 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <FormField
                label="URL รูปโปรไฟล์"
                value={avatarUrl}
                onChange={setAvatarUrl}
                placeholder="https://..."
              />
            </div>

            <div className="mt-6 flex gap-3">
              <Button
                variant="outline"
                className="flex-1 rounded-xl"
                onClick={() => setEditing(false)}
                disabled={saving}
              >
                ยกเลิก
              </Button>

              <Button
                className="flex-1 rounded-xl"
                onClick={handleSaveProfile}
                disabled={saving}
              >
                <Save className="size-4" />
                {saving ? "กำลังบันทึก..." : "บันทึก"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex min-w-0 gap-3">
      <span className="mt-0.5 text-primary">{icon}</span>

      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="break-words text-sm font-medium">{value}</p>
      </div>
    </div>
  );
}

function FormField({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium">{label}</label>

      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
      />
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
  to?: "/orders" | "/my-plants" | "/ai" | "/cart";
  onClick?: () => void;
}) {
  const inner = (
    <>
      <span className="text-primary">{icon}</span>

      <span className="flex-1 text-sm font-medium">{label}</span>

      <ChevronRight className="size-4 text-muted-foreground" />
    </>
  );

  if (to) {
    return (
      <Link
        to={to}
        className="flex items-center gap-3 p-4 transition-colors hover:bg-muted"
      >
        {inner}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-muted"
    >
      {inner}
    </button>
  );
}