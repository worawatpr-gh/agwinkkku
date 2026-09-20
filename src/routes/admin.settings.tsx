import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  Bell,
  Check,
  Info,
  Leaf,
  LogOut,
  PackageCheck,
  QrCode,
  RotateCcw,
  Save,
  Settings2,
  ShieldCheck,
  Store,
  Wrench,
} from "lucide-react";
import { useEffect, useState } from "react";

import { BackofficeShell } from "@/components/BackofficeShell";
import { RoleGuard } from "@/components/RoleGuard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/admin/settings")({
  component: AdminSettingsPage,
});

type AdminSettings = {
  storeName: string;
  storeLocation: string;
  contactPhone: string;
  contactEmail: string;
  pickupEnabled: boolean;
  deliveryEnabled: boolean;
  qrEnabled: boolean;
  autoOrderNotification: boolean;
  maintenanceMode: boolean;
};

const DEFAULT_SETTINGS: AdminSettings = {
  storeName: "Campus Green",
  storeLocation: "มหาวิทยาลัยขอนแก่น",
  contactPhone: "",
  contactEmail: "",
  pickupEnabled: true,
  deliveryEnabled: true,
  qrEnabled: true,
  autoOrderNotification: true,
  maintenanceMode: false,
};

type SaveStatus = "idle" | "saving" | "saved" | "error";

function AdminSettingsPage() {
  const navigate = useNavigate();

  const {
    user,
    signOut,
    getSystemSettings,
    saveSystemSettings,
  } = useStore();

  const [settings, setSettings] =
    useState<AdminSettings>(DEFAULT_SETTINGS);

  const [saveStatus, setSaveStatus] =
    useState<SaveStatus>("idle");

  /* =============================================================
     LOAD SETTINGS FROM SUPABASE
  ============================================================= */

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      try {
        const data = await getSystemSettings();

        if (!mounted) return;

        if (!data) {
          setSettings(DEFAULT_SETTINGS);
          setSaveStatus("idle");
          return;
        }

        setSettings({
          storeName: data.storeName,
          storeLocation: data.storeLocation,
          contactPhone: data.contactPhone,
          contactEmail: data.contactEmail,
          pickupEnabled: data.pickupEnabled,
          deliveryEnabled: data.deliveryEnabled,
          qrEnabled: data.qrEnabled,
          autoOrderNotification:
            data.autoOrderNotification,
          maintenanceMode: data.maintenanceMode,
        });

        setSaveStatus("idle");
      } catch (error) {
        console.error(
          "ADMIN SETTINGS LOAD ERROR:",
          error,
        );

        if (mounted) {
          setSaveStatus("error");
        }
      }
    };

    void load();

    return () => {
      mounted = false;
    };
  }, []);

  /* =============================================================
     UPDATE LOCAL FORM STATE
  ============================================================= */

  const update = <K extends keyof AdminSettings>(
    key: K,
    value: AdminSettings[K],
  ) => {
    setSettings((current) => ({
      ...current,
      [key]: value,
    }));

    setSaveStatus("idle");
  };

  /* =============================================================
     SAVE SETTINGS TO SUPABASE
  ============================================================= */

  const handleSave = async () => {
  if (saveStatus === "saving") return;

  console.log("1. SAVE BUTTON CLICKED");

  setSaveStatus("saving");

  try {
    console.log("2. BEFORE SUPABASE SAVE");

    const savedSettings =
      await saveSystemSettings(settings);

    console.log(
      "3. SUPABASE SAVE SUCCESS:",
      savedSettings,
    );

    if (savedSettings) {
      setSettings({
        storeName: savedSettings.storeName,
        storeLocation: savedSettings.storeLocation,
        contactPhone: savedSettings.contactPhone,
        contactEmail: savedSettings.contactEmail,
        pickupEnabled: savedSettings.pickupEnabled,
        deliveryEnabled: savedSettings.deliveryEnabled,
        qrEnabled: savedSettings.qrEnabled,
        autoOrderNotification:
          savedSettings.autoOrderNotification,
        maintenanceMode:
          savedSettings.maintenanceMode,
      });
    }

    console.log("4. SETTING SAVED");

    setSaveStatus("saved");

    console.log("5. SAVE STATUS = SAVED");

    window.setTimeout(() => {
      setSaveStatus((current) =>
        current === "saved" ? "idle" : current,
      );
    }, 3000);
  } catch (error) {
    console.error("SAVE ERROR:", error);

    setSaveStatus("error");

    alert(
      "บันทึกไม่สำเร็จ กรุณาตรวจสอบ Console",
    );
  }
};

  /* =============================================================
     RESET SETTINGS
  ============================================================= */

  const handleReset = async () => {
    if (saveStatus === "saving") return;

    const confirmed = window.confirm(
      "ต้องการคืนค่าการตั้งค่าทั้งหมดเป็นค่าเริ่มต้นหรือไม่?",
    );

    if (!confirmed) return;

    setSaveStatus("saving");

    try {
      const savedSettings =
        await saveSystemSettings(DEFAULT_SETTINGS);

      if (savedSettings) {
        setSettings({
          storeName: savedSettings.storeName,
          storeLocation: savedSettings.storeLocation,
          contactPhone: savedSettings.contactPhone,
          contactEmail: savedSettings.contactEmail,
          pickupEnabled: savedSettings.pickupEnabled,
          deliveryEnabled: savedSettings.deliveryEnabled,
          qrEnabled: savedSettings.qrEnabled,
          autoOrderNotification:
            savedSettings.autoOrderNotification,
          maintenanceMode:
            savedSettings.maintenanceMode,
        });
      } else {
        setSettings(DEFAULT_SETTINGS);
      }

      setSaveStatus("saved");

      window.setTimeout(() => {
        setSaveStatus((current) =>
          current === "saved" ? "idle" : current,
        );
      }, 2500);
    } catch (error) {
      console.error(
        "ADMIN SETTINGS RESET ERROR:",
        error,
      );

      setSaveStatus("error");

      alert(
        "ไม่สามารถคืนค่าการตั้งค่าได้ กรุณาตรวจสอบ Supabase และ RLS Policy",
      );
    }
  };

  /* =============================================================
     SIGN OUT
  ============================================================= */

  const handleSignOut = async () => {
    await signOut();

    navigate({
      to: "/login",
    });
  };

  /* =============================================================
     SAVE STATUS UI
  ============================================================= */

  const renderSaveStatus = () => {
    if (saveStatus === "saving") {
      return (
        <div className="flex items-center gap-2 rounded-xl bg-muted px-4 py-2.5 text-sm font-medium text-muted-foreground">
          <Save className="size-4 animate-pulse" />
          กำลังบันทึกการตั้งค่า...
        </div>
      );
    }

    if (saveStatus === "saved") {
      return (
        <div className="flex items-center gap-2 rounded-xl bg-primary/10 px-4 py-2.5 text-sm font-medium text-primary">
          <Check className="size-4" />
          บันทึกการตั้งค่าแล้ว
        </div>
      );
    }

    if (saveStatus === "error") {
      return (
        <div className="flex items-center gap-2 rounded-xl bg-destructive/10 px-4 py-2.5 text-sm font-medium text-destructive">
          <Info className="size-4" />
          ไม่สามารถบันทึกการตั้งค่าได้
        </div>
      );
    }

    return (
      <div className="flex items-center gap-2 rounded-xl bg-muted px-4 py-2.5 text-sm text-muted-foreground">
        <Bell className="size-4" />
        มีการเปลี่ยนแปลงที่ยังไม่ได้บันทึก
      </div>
    );
  };

  return (
    <RoleGuard allow={["admin"]}>
      <BackofficeShell
        title="ตั้งค่าระบบ"
        description="กำหนดค่าการทำงานของ Campus Green ในระดับผู้ดูแลระบบ"
        actions={
          <Button
  size="sm"
  className="rounded-xl"
  onClick={() => void handleSave()}
  disabled={saveStatus === "saving"}
>
  {saveStatus === "saving" ? (
    <>
      <Save className="size-4 animate-pulse" />
      กำลังบันทึก...
    </>
  ) : saveStatus === "saved" ? (
    <>
      <Check className="size-4" />
      บันทึกสำเร็จ
    </>
  ) : (
    <>
      <Save className="size-4" />
      บันทึกการตั้งค่า
    </>
  )}
</Button>
        }
      >
        <div className="space-y-6">
          {/* =====================================================
              SYSTEM CONTROL
          ====================================================== */}

          <section className="rounded-2xl border bg-card p-5">
            <div className="flex items-start gap-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                <Settings2 className="size-5 text-primary" />
              </div>

              <div>
                <h2 className="text-lg font-semibold">
                  ศูนย์ควบคุมระบบ
                </h2>

                <p className="mt-1 text-sm text-muted-foreground">
                  หน้านี้สำหรับ Admin เท่านั้น
                  ใช้จัดการค่าที่มีผลต่อภาพรวมของร้านและระบบ
                </p>
              </div>
            </div>
          </section>

          {/* =====================================================
              STORE INFORMATION
          ====================================================== */}

          <section className="rounded-2xl border bg-card p-5">
            <SectionHeader
              icon={Store}
              title="ข้อมูลร้าน"
              description="ข้อมูลพื้นฐานที่ใช้แสดงในระบบ Campus Green"
            />

            <div className="grid gap-4 md:grid-cols-2">
              <Field
                label="ชื่อร้าน"
                value={settings.storeName}
                onChange={(value) =>
                  update("storeName", value)
                }
              />

              <Field
                label="สถานที่"
                value={settings.storeLocation}
                onChange={(value) =>
                  update("storeLocation", value)
                }
              />

              <Field
                label="เบอร์โทรศัพท์"
                value={settings.contactPhone}
                onChange={(value) =>
                  update("contactPhone", value)
                }
                placeholder="เช่น 043-xxx-xxx"
              />

              <Field
                label="อีเมลติดต่อ"
                value={settings.contactEmail}
                onChange={(value) =>
                  update("contactEmail", value)
                }
                placeholder="example@campusgreen.local"
              />
            </div>
          </section>

          {/* =====================================================
              ORDER SETTINGS
          ====================================================== */}

          <section className="rounded-2xl border bg-card p-5">
            <SectionHeader
              icon={PackageCheck}
              title="การรับคำสั่งซื้อ"
              description="กำหนดช่องทางที่ลูกค้าสามารถเลือกได้"
            />

            <div className="grid gap-3 md:grid-cols-2">
              <ToggleRow
                title="รับที่ร้าน"
                description="อนุญาตให้ลูกค้าเลือกมารับต้นไม้ที่ร้าน"
                enabled={settings.pickupEnabled}
                onChange={(value) =>
                  update("pickupEnabled", value)
                }
              />

              <ToggleRow
                title="ส่งภายในมหาวิทยาลัย"
                description="อนุญาตให้ลูกค้าเลือกจัดส่งภายในมหาวิทยาลัย"
                enabled={settings.deliveryEnabled}
                onChange={(value) =>
                  update("deliveryEnabled", value)
                }
              />

              <ToggleRow
                title="แจ้งเตือนคำสั่งซื้ออัตโนมัติ"
                description="เปิดการแจ้งเตือนเมื่อมีคำสั่งซื้อหรือกิจกรรมสำคัญ"
                enabled={settings.autoOrderNotification}
                onChange={(value) =>
                  update(
                    "autoOrderNotification",
                    value,
                  )
                }
              />
            </div>
          </section>

          {/* =====================================================
              QR SETTINGS
          ====================================================== */}

          <section className="rounded-2xl border bg-card p-5">
            <SectionHeader
              icon={QrCode}
              title="ระบบ Plant QR"
              description="ควบคุมการใช้งาน QR ที่เชื่อมกับต้นไม้แต่ละต้น"
            />

            <ToggleRow
              title="เปิดใช้งาน Plant QR"
              description="อนุญาตให้ระบบสร้างและใช้งาน QR สำหรับต้นไม้"
              enabled={settings.qrEnabled}
              onChange={(value) =>
                update("qrEnabled", value)
              }
            />

            <div className="mt-4 flex gap-3 rounded-xl border border-primary/15 bg-primary/5 p-4">
              <Info className="mt-0.5 size-5 shrink-0 text-primary" />

              <p className="text-sm leading-6 text-muted-foreground">
                QR ของต้นไม้ควรเก็บ URL หรือรหัสต้นไม้แบบถาวร
                ส่วนข้อมูลเจ้าของ สถานะ และประวัติการดูแล
                ควรดึงจากฐานข้อมูลเมื่อมีการสแกน
              </p>
            </div>
          </section>

          {/* =====================================================
              SECURITY / SYSTEM
          ====================================================== */}

          <section className="rounded-2xl border bg-card p-5">
            <SectionHeader
              icon={ShieldCheck}
              title="ความปลอดภัยและการดูแลระบบ"
              description="การตั้งค่าที่มีผลต่อสถานะของระบบโดยรวม"
            />

            <div className="space-y-3">
              <ToggleRow
                title="โหมดปิดปรับปรุงระบบ"
                description="ใช้เมื่อต้องการหยุดการใช้งานระบบชั่วคราวเพื่อบำรุงรักษา"
                enabled={settings.maintenanceMode}
                onChange={(value) =>
                  update("maintenanceMode", value)
                }
                danger
              />

              {settings.maintenanceMode && (
                <div className="flex gap-3 rounded-xl border border-amber-300/40 bg-amber-50 p-4 text-amber-900">
                  <Wrench className="mt-0.5 size-5 shrink-0" />

                  <div>
                    <p className="font-medium">
                      เปิดโหมดปรับปรุงระบบ
                    </p>

                    <p className="mt-1 text-sm">
                      ระบบจะใช้ค่านี้เป็นสถานะ Maintenance
                      สำหรับควบคุมการใช้งานของระบบ
                    </p>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* =====================================================
              SETTINGS STATUS
          ====================================================== */}

          <section className="rounded-2xl border bg-card p-5">
            <SectionHeader
              icon={Leaf}
              title="สถานะการตั้งค่า"
              description="ตรวจสอบว่าการเปลี่ยนแปลงล่าสุดถูกบันทึกแล้วหรือยัง"
            />

            <div className="flex flex-wrap items-center gap-3">
  {saveStatus === "saved" && (
    <div className="flex items-center gap-2 rounded-xl bg-primary/10 px-4 py-2.5 text-sm font-medium text-primary">
      <Check className="size-4" />
      บันทึกการตั้งค่าแล้ว
    </div>
  )}

  {saveStatus === "saving" && (
    <div className="flex items-center gap-2 rounded-xl bg-muted px-4 py-2.5 text-sm font-medium text-muted-foreground">
      <Save className="size-4 animate-pulse" />
      กำลังบันทึกการตั้งค่า...
    </div>
  )}

  {saveStatus === "error" && (
    <div className="flex items-center gap-2 rounded-xl bg-destructive/10 px-4 py-2.5 text-sm font-medium text-destructive">
      <Info className="size-4" />
      ไม่สามารถบันทึกการตั้งค่าได้
    </div>
  )}

  {saveStatus === "idle" && (
    <div className="flex items-center gap-2 rounded-xl bg-muted px-4 py-2.5 text-sm text-muted-foreground">
      <Bell className="size-4" />
      มีการเปลี่ยนแปลงที่ยังไม่ได้บันทึก
    </div>
  )}

  <Button
                variant="outline"
                className="rounded-xl"
                onClick={() => void handleReset()}
                disabled={saveStatus === "saving"}
              >
                <RotateCcw className="size-4" />
                คืนค่าเริ่มต้น
              </Button>
            </div>
          </section>

          {/* =====================================================
              ADMIN ACCOUNT
          ====================================================== */}

          <section className="rounded-2xl border border-destructive/20 bg-card p-5">
            <SectionHeader
              icon={LogOut}
              title="บัญชีผู้ดูแลระบบ"
              description={
                user?.email
                  ? `กำลังใช้งานด้วย ${user.email}`
                  : "บัญชีผู้ดูแลระบบที่กำลังใช้งาน"
              }
            />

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
    </RoleGuard>
  );
}

/* ===============================================================
   SECTION HEADER
================================================================ */

function SectionHeader({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof Store;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-5 flex items-start gap-3">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10">
        <Icon className="size-5 text-primary" />
      </div>

      <div>
        <h2 className="font-semibold">
          {title}
        </h2>

        <p className="mt-1 text-sm text-muted-foreground">
          {description}
        </p>
      </div>
    </div>
  );
}

/* ===============================================================
   INPUT FIELD
================================================================ */

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="space-y-2">
      <span className="text-sm font-medium">
        {label}
      </span>

      <Input
        value={value}
        placeholder={placeholder}
        onChange={(event) =>
          onChange(event.target.value)
        }
        className="rounded-xl"
      />
    </label>
  );
}

/* ===============================================================
   TOGGLE
================================================================ */

function ToggleRow({
  title,
  description,
  enabled,
  onChange,
  danger = false,
}: {
  title: string;
  description: string;
  enabled: boolean;
  onChange: (value: boolean) => void;
  danger?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border p-4">
      <div className="min-w-0">
        <p
          className={
            danger && enabled
              ? "font-medium text-destructive"
              : "font-medium"
          }
        >
          {title}
        </p>

        <p className="mt-1 text-sm leading-5 text-muted-foreground">
          {description}
        </p>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        onClick={() => onChange(!enabled)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
          enabled ? "bg-primary" : "bg-muted"
        }`}
      >
        <span
          className={`absolute top-1 size-4 rounded-full bg-white shadow-sm transition-transform ${
            enabled ? "left-6" : "left-1"
          }`}
        />
      </button>
    </div>
  );
}