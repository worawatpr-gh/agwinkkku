import { createFileRoute } from "@tanstack/react-router";
import {
  BriefcaseBusiness,
  CheckCircle2,
  Mail,
  RefreshCw,
  Search,
  ShieldCheck,
  UserCog,
  Users,
  XCircle,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { BackofficeShell } from "@/components/BackofficeShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { loadAdminUsers } from "@/lib/supabase-data";
import { useStore } from "@/lib/store";
import type { AppUser, UserStatus } from "@/lib/types";

export const Route = createFileRoute("/admin/staff")({
  component: AdminStaffPage,
});

function AdminStaffPage() {
  const {
    user,
    setUserStatus,
  } = useStore();

  const [staff, setStaff] = useState<AppUser[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "ทั้งหมด" | UserStatus
  >("ทั้งหมด");

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState("");

  const loadStaff = async () => {
    try {
      setLoading(true);
      setError("");

      const users = await loadAdminUsers();

      const staffUsers = users.filter(
        (appUser) => appUser.role === "staff",
      );

      setStaff(staffUsers);
    } catch (err) {
      console.error("ADMIN STAFF LOAD ERROR:", err);

      setError("ไม่สามารถโหลดข้อมูลพนักงานได้");
      toast.error("ไม่สามารถโหลดข้อมูลพนักงานได้");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadStaff();
  }, []);

  const filteredStaff = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return staff.filter((member) => {
      const matchesSearch =
        !keyword ||
        member.name.toLowerCase().includes(keyword) ||
        member.email.toLowerCase().includes(keyword);

      const matchesStatus =
        statusFilter === "ทั้งหมด" ||
        member.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [staff, search, statusFilter]);

  const totalStaff = staff.length;

  const activeStaff = staff.filter(
    (member) => member.status === "ใช้งาน",
  ).length;

  const suspendedStaff = staff.filter(
    (member) => member.status === "ระงับ",
  ).length;

  const updateStatus = async (
    member: AppUser,
    status: UserStatus,
  ) => {
    if (member.id === user?.id) {
      toast.error("ไม่สามารถเปลี่ยนสถานะบัญชีของตัวเองจากหน้านี้ได้");
      return;
    }

    try {
      setActionLoading(member.id);

      /*
       * ตอนนี้ setUserStatus เป็นการอัปเดต Store
       * เมื่อระบบ User Management เชื่อม Supabase เต็มรูปแบบ
       * สามารถย้าย persistence มาไว้ใน function นี้ได้
       */
      setUserStatus(member.id, status);

      setStaff((current) =>
        current.map((item) =>
          item.id === member.id
            ? {
                ...item,
                status,
              }
            : item,
        ),
      );

      toast.success(
        status === "ใช้งาน"
          ? `เปิดใช้งาน ${member.name} แล้ว`
          : `ระงับ ${member.name} แล้ว`,
      );
    } catch (err) {
      console.error("ADMIN STAFF STATUS ERROR:", err);
      toast.error("ไม่สามารถเปลี่ยนสถานะพนักงานได้");
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <BackofficeShell title="พนักงาน">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex size-11 items-center justify-center rounded-2xl bg-muted">
                <BriefcaseBusiness className="size-5" />
              </div>

              <div>
                <h1 className="text-2xl font-bold">
                  จัดการพนักงาน
                </h1>

                <p className="mt-1 text-sm text-muted-foreground">
                  จัดการบัญชีและสถานะของพนักงาน Campus Green
                </p>
              </div>
            </div>
          </div>

          <Button
            variant="outline"
            className="rounded-xl"
            onClick={() => void loadStaff()}
            disabled={loading}
          >
            <RefreshCw
              className={`mr-2 size-4 ${
                loading ? "animate-spin" : ""
              }`}
            />

            {loading ? "กำลังโหลด..." : "รีเฟรชข้อมูล"}
          </Button>
        </div>

        {/* Error */}
        {error && (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
            {error}
          </div>
        )}

        {/* Summary */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-2xl border bg-card p-5 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm text-muted-foreground">
                  พนักงานทั้งหมด
                </p>

                <p className="mt-2 text-3xl font-bold">
                  {totalStaff.toLocaleString()}
                </p>

                <p className="mt-1 text-xs text-muted-foreground">
                  บัญชี Staff ในระบบ
                </p>
              </div>

              <div className="rounded-xl bg-muted p-3">
                <Users className="size-5" />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border bg-card p-5 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm text-muted-foreground">
                  กำลังใช้งาน
                </p>

                <p className="mt-2 text-3xl font-bold">
                  {activeStaff.toLocaleString()}
                </p>

                <p className="mt-1 text-xs text-muted-foreground">
                  สามารถเข้าใช้งานระบบ Staff
                </p>
              </div>

              <div className="rounded-xl bg-muted p-3">
                <CheckCircle2 className="size-5" />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border bg-card p-5 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm text-muted-foreground">
                  ถูกระงับ
                </p>

                <p className="mt-2 text-3xl font-bold">
                  {suspendedStaff.toLocaleString()}
                </p>

                <p className="mt-1 text-xs text-muted-foreground">
                  ต้องตรวจสอบก่อนเปิดใช้งาน
                </p>
              </div>

              <div className="rounded-xl bg-muted p-3">
                <XCircle className="size-5" />
              </div>
            </div>
          </div>
        </div>

        {/* Search / Filter */}
        <div className="rounded-2xl border bg-card p-5 shadow-sm">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

              <Input
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="ค้นหาชื่อหรืออีเมลพนักงาน..."
                className="rounded-xl pl-9"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(
                  event.target.value as
                    | "ทั้งหมด"
                    | UserStatus,
                )
              }
              className="h-10 rounded-xl border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="ทั้งหมด">
                ทุกสถานะ
              </option>

              <option value="ใช้งาน">
                ใช้งาน
              </option>

              <option value="ระงับ">
                ระงับ
              </option>
            </select>
          </div>

          <div className="mt-3 text-xs text-muted-foreground">
            แสดง {filteredStaff.length.toLocaleString()} จาก{" "}
            {totalStaff.toLocaleString()} คน
          </div>
        </div>

        {/* Staff List */}
        <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
          <div className="border-b p-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold">
                  รายชื่อพนักงาน
                </h2>

                <p className="mt-1 text-sm text-muted-foreground">
                  บัญชีที่มีบทบาทเป็นพนักงาน
                </p>
              </div>

              <div className="hidden rounded-xl bg-muted p-3 sm:block">
                <UserCog className="size-5" />
              </div>
            </div>
          </div>

          {loading ? (
            <div className="p-10 text-center">
              <RefreshCw className="mx-auto size-7 animate-spin text-muted-foreground" />

              <p className="mt-3 text-sm text-muted-foreground">
                กำลังโหลดข้อมูลพนักงาน...
              </p>
            </div>
          ) : filteredStaff.length === 0 ? (
            <div className="p-10 text-center">
              <Users className="mx-auto size-10 text-muted-foreground" />

              <p className="mt-3 font-medium">
                ไม่พบข้อมูลพนักงาน
              </p>

              <p className="mt-1 text-sm text-muted-foreground">
                ลองเปลี่ยนคำค้นหาหรือตัวกรองสถานะ
              </p>
            </div>
          ) : (
            <div className="divide-y">
              {filteredStaff.map((member) => {
                const isCurrentUser =
                  member.id === user?.id;

                const isActionLoading =
                  actionLoading === member.id;

                return (
                  <div
                    key={member.id}
                    className="flex flex-col gap-5 p-5 lg:flex-row lg:items-center lg:justify-between"
                  >
                    {/* User info */}
                    <div className="flex min-w-0 items-start gap-4">
                      <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-muted font-semibold">
                        {member.name
                          .trim()
                          .charAt(0)
                          .toUpperCase() || "S"}
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold">
                            {member.name || "ไม่ระบุชื่อ"}
                          </p>

                          {isCurrentUser && (
                            <span className="rounded-full border px-2 py-0.5 text-[11px] font-medium">
                              บัญชีของคุณ
                            </span>
                          )}
                        </div>

                        <div className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
                          <Mail className="size-4 shrink-0" />

                          <span className="truncate">
                            {member.email}
                          </span>
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium">
                            <ShieldCheck className="size-3.5" />
                            พนักงาน
                          </span>

                          <span
                            className={`rounded-full border px-2.5 py-1 text-xs font-medium ${
                              member.status === "ใช้งาน"
                                ? "bg-muted"
                                : "bg-destructive/5 text-destructive"
                            }`}
                          >
                            {member.status}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
                      {member.status === "ใช้งาน" ? (
                        <Button
                          variant="outline"
                          className="rounded-xl"
                          disabled={
                            isCurrentUser ||
                            isActionLoading
                          }
                          onClick={() =>
                            void updateStatus(
                              member,
                              "ระงับ",
                            )
                          }
                        >
                          {isActionLoading
                            ? "กำลังดำเนินการ..."
                            : "ระงับบัญชี"}
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          className="rounded-xl"
                          disabled={isActionLoading}
                          onClick={() =>
                            void updateStatus(
                              member,
                              "ใช้งาน",
                            )
                          }
                        >
                          {isActionLoading
                            ? "กำลังดำเนินการ..."
                            : "เปิดใช้งาน"}
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Permission note */}
        <div className="rounded-2xl border bg-muted/30 p-5">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 size-5 shrink-0" />

            <div>
              <h3 className="font-semibold">
                สิทธิ์การทำงานของพนักงาน
              </h3>

              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                พนักงานในระบบใช้สิทธิ์ตามบทบาท Staff
                ที่กำหนดไว้ในระบบ โดยสามารถเข้าถึงงานด้านคำสั่งซื้อ
                สินค้า คลังสินค้า ลูกค้า และ QR Code
                ตามสิทธิ์ของ Staff
              </p>

              <p className="mt-2 text-xs text-muted-foreground">
                การกำหนดสิทธิ์รายบุคคลสามารถเพิ่มได้ในภายหลัง
                หากต้องการให้พนักงานแต่ละคนมีสิทธิ์แตกต่างกัน
              </p>
            </div>
          </div>
        </div>
      </div>
    </BackofficeShell>
  );
}