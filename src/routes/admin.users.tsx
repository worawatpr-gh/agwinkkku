import { createFileRoute } from "@tanstack/react-router";
import {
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
import type { AppUser, UserRole, UserStatus } from "@/lib/types";

export const Route = createFileRoute("/admin/users")({
  component: AdminUsersPage,
});

function AdminUsersPage() {
  const {
    user,
    setUserRole,
    setUserStatus,
  } = useStore();

  const [users, setUsers] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");

  const [roleFilter, setRoleFilter] = useState<
    "ทั้งหมด" | UserRole
  >("ทั้งหมด");

  const [statusFilter, setStatusFilter] = useState<
    "ทั้งหมด" | UserStatus
  >("ทั้งหมด");

  const loadUsers = async () => {
    try {
      setRefreshing(true);

      const data = await loadAdminUsers();

      setUsers(data);
    } catch (error) {
      console.error("ADMIN USERS LOAD ERROR:", error);
      toast.error("ไม่สามารถโหลดข้อมูลผู้ใช้ได้");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void loadUsers();
  }, []);

  const filteredUsers = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return users.filter((member) => {
      const matchesSearch =
        !keyword ||
        member.name.toLowerCase().includes(keyword) ||
        member.email.toLowerCase().includes(keyword) ||
        member.id.toLowerCase().includes(keyword);

      const matchesRole =
        roleFilter === "ทั้งหมด" ||
        member.role === roleFilter;

      const matchesStatus =
        statusFilter === "ทั้งหมด" ||
        member.status === statusFilter;

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, search, roleFilter, statusFilter]);

  const totalUsers = users.length;

  const customerCount = users.filter(
    (member) => member.role === "customer",
  ).length;

  const staffCount = users.filter(
    (member) => member.role === "staff",
  ).length;

  const adminCount = users.filter(
    (member) => member.role === "admin",
  ).length;

  const activeCount = users.filter(
    (member) => member.status === "ใช้งาน",
  ).length;

  const suspendedCount = users.filter(
    (member) => member.status === "ระงับ",
  ).length;

  const roleLabel: Record<UserRole, string> = {
    customer: "ลูกค้า",
    staff: "พนักงาน",
    admin: "ผู้ดูแลระบบ",
  };

  const roleIcon: Record<UserRole, typeof Users> = {
    customer: Users,
    staff: UserCog,
    admin: ShieldCheck,
  };

  /**
   * เปลี่ยน Role ของผู้ใช้
   */
  const handleRoleChange = async (
    member: AppUser,
    role: UserRole,
  ) => {
    if (member.id === user?.id) {
      toast.error("ไม่สามารถเปลี่ยน Role ของตัวเองได้");
      return;
    }

    if (member.role === role) {
      return;
    }

    try {
      await setUserRole(member.id, role);

      setUsers((current) =>
        current.map((item) =>
          item.id === member.id
            ? { ...item, role }
            : item,
        ),
      );

      toast.success(
        `เปลี่ยน Role ของ ${member.name} เป็น ${roleLabel[role]} แล้ว`,
      );
    } catch (error) {
      console.error(
        "ADMIN USER ROLE CHANGE ERROR:",
        error,
      );

      toast.error(
        error instanceof Error
          ? error.message
          : "ไม่สามารถเปลี่ยน Role ได้",
      );
    }
  };

  /**
   * เปลี่ยนสถานะผู้ใช้
   */
  const handleStatusChange = async (
    member: AppUser,
    status: UserStatus,
  ) => {
    if (member.id === user?.id) {
      toast.error(
        "ไม่สามารถเปลี่ยนสถานะบัญชีของตัวเองได้",
      );
      return;
    }

    if (member.status === status) {
      return;
    }

    try {
      await setUserStatus(member.id, status);

      setUsers((current) =>
        current.map((item) =>
          item.id === member.id
            ? { ...item, status }
            : item,
        ),
      );

      toast.success(
        status === "ใช้งาน"
          ? `เปิดใช้งาน ${member.name} แล้ว`
          : `ระงับ ${member.name} แล้ว`,
      );
    } catch (error) {
      console.error(
        "ADMIN USER STATUS CHANGE ERROR:",
        error,
      );

      toast.error(
        error instanceof Error
          ? error.message
          : "ไม่สามารถเปลี่ยนสถานะผู้ใช้ได้",
      );
    }
  };

  return (
    <BackofficeShell
      title="ผู้ใช้ทั้งหมด"
      description="จัดการและตรวจสอบบัญชีผู้ใช้ทั้งหมดในระบบ"
    >
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm text-muted-foreground">
              ผู้ดูแลระบบ
            </p>

            <h1 className="text-2xl font-bold tracking-tight">
              ผู้ใช้ทั้งหมด
            </h1>

            <p className="mt-1 text-sm text-muted-foreground">
              จัดการและตรวจสอบบัญชีผู้ใช้ทุกประเภทในระบบ
            </p>
          </div>

          <Button
            variant="outline"
            onClick={() => void loadUsers()}
            disabled={refreshing}
          >
            <RefreshCw
              className={`mr-2 h-4 w-4 ${
                refreshing ? "animate-spin" : ""
              }`}
            />

            รีเฟรช
          </Button>
        </div>

        {/* Summary */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <SummaryCard
            icon={Users}
            label="ผู้ใช้ทั้งหมด"
            value={totalUsers}
            description="ทุกบทบาทในระบบ"
          />

          <SummaryCard
            icon={Users}
            label="ลูกค้า"
            value={customerCount}
            description="บัญชีลูกค้า"
          />

          <SummaryCard
            icon={UserCog}
            label="พนักงาน"
            value={staffCount}
            description="บัญชีพนักงาน"
          />

          <SummaryCard
            icon={ShieldCheck}
            label="ผู้ดูแลระบบ"
            value={adminCount}
            description="บัญชีผู้ดูแลระบบ"
          />
        </div>

        {/* Status overview */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border bg-card p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-emerald-100 p-2 text-emerald-700">
                <CheckCircle2 className="h-5 w-5" />
              </div>

              <div>
                <p className="text-sm text-muted-foreground">
                  บัญชีที่ใช้งาน
                </p>

                <p className="text-2xl font-bold">
                  {activeCount}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-red-100 p-2 text-red-700">
                <XCircle className="h-5 w-5" />
              </div>

              <div>
                <p className="text-sm text-muted-foreground">
                  บัญชีที่ถูกระงับ
                </p>

                <p className="text-2xl font-bold">
                  {suspendedCount}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <div className="grid gap-4 lg:grid-cols-[1fr_180px_180px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

              <Input
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="ค้นหาชื่อ อีเมล หรือ User ID..."
                className="pl-9"
              />
            </div>

            <select
              value={roleFilter}
              onChange={(event) =>
                setRoleFilter(
                  event.target.value as
                    | "ทั้งหมด"
                    | UserRole,
                )
              }
              className="h-10 rounded-md border bg-background px-3 text-sm"
            >
              <option value="ทั้งหมด">
                ทุกบทบาท
              </option>

              <option value="customer">
                ลูกค้า
              </option>

              <option value="staff">
                พนักงาน
              </option>

              <option value="admin">
                ผู้ดูแลระบบ
              </option>
            </select>

            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(
                  event.target.value as
                    | "ทั้งหมด"
                    | UserStatus,
                )
              }
              className="h-10 rounded-md border bg-background px-3 text-sm"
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

          <div className="mt-4 text-sm text-muted-foreground">
            แสดง {filteredUsers.length} จาก{" "}
            {users.length} ผู้ใช้
          </div>
        </div>

        {/* User list */}
        <div className="rounded-xl border bg-card shadow-sm">
          <div className="border-b px-5 py-4">
            <h2 className="font-semibold">
              รายชื่อผู้ใช้
            </h2>

            <p className="text-sm text-muted-foreground">
              ผู้ใช้ทุกประเภทที่ลงทะเบียนในระบบ
            </p>
          </div>

          {loading ? (
            <div className="flex min-h-40 items-center justify-center text-sm text-muted-foreground">
              กำลังโหลดข้อมูลผู้ใช้...
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="flex min-h-40 items-center justify-center text-sm text-muted-foreground">
              ไม่พบผู้ใช้ตามเงื่อนไขที่เลือก
            </div>
          ) : (
            <div className="divide-y">
              {filteredUsers.map((member) => {
                const Icon = roleIcon[member.role];

                const isCurrentUser =
                  member.id === user?.id;

                return (
                  <div
                    key={member.id}
                    className="flex flex-col gap-4 px-5 py-5 lg:flex-row lg:items-center lg:justify-between"
                  >
                    {/* User information */}
                    <div className="flex min-w-0 items-start gap-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-muted">
                        <Icon className="h-5 w-5" />
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold">
                            {member.name}
                          </p>

                          <span className="rounded-full bg-muted px-2.5 py-1 text-xs">
                            {roleLabel[member.role]}
                          </span>

                          <span
                            className={`rounded-full px-2.5 py-1 text-xs ${
                              member.status === "ใช้งาน"
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-red-100 text-red-700"
                            }`}
                          >
                            {member.status}
                          </span>

                          {isCurrentUser && (
                            <span className="rounded-full bg-blue-100 px-2.5 py-1 text-xs text-blue-700">
                              บัญชีของคุณ
                            </span>
                          )}
                        </div>

                        <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                          <Mail className="h-4 w-4" />

                          <span className="truncate">
                            {member.email}
                          </span>
                        </div>

                        <p className="mt-1 break-all text-xs text-muted-foreground">
                          ID: {member.id}
                        </p>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {/* Role */}
                      <select
                        value={member.role}
                        disabled={isCurrentUser}
                        onChange={(event) =>
                          void handleRoleChange(
                            member,
                            event.target.value as UserRole,
                          )
                        }
                        title={
                          isCurrentUser
                            ? "ไม่สามารถเปลี่ยน Role ของตัวเองได้"
                            : "เปลี่ยน Role"
                        }
                        className="h-9 rounded-md border bg-background px-3 text-sm disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <option value="customer">
                          ลูกค้า
                        </option>

                        <option value="staff">
                          พนักงาน
                        </option>

                        <option value="admin">
                          ผู้ดูแลระบบ
                        </option>
                      </select>

                      {/* Status */}
                      {member.status === "ใช้งาน" ? (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={isCurrentUser}
                          onClick={() =>
                            void handleStatusChange(
                              member,
                              "ระงับ",
                            )
                          }
                        >
                          <XCircle className="mr-2 h-4 w-4" />
                          ระงับ
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={isCurrentUser}
                          onClick={() =>
                            void handleStatusChange(
                              member,
                              "ใช้งาน",
                            )
                          }
                        >
                          <CheckCircle2 className="mr-2 h-4 w-4" />
                          เปิดใช้งาน
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </BackofficeShell>
  );
}

function SummaryCard({
  icon: Icon,
  label,
  value,
  description,
}: {
  icon: typeof Users;
  label: string;
  value: number;
  description: string;
}) {
  return (
    <div className="rounded-xl border bg-card p-5 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="rounded-lg bg-muted p-2">
          <Icon className="h-5 w-5" />
        </div>

        <div>
          <p className="text-sm text-muted-foreground">
            {label}
          </p>

          <p className="text-2xl font-bold">
            {value}
          </p>

          <p className="text-xs text-muted-foreground">
            {description}
          </p>
        </div>
      </div>
    </div>
  );
}