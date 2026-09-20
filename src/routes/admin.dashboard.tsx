import { createFileRoute } from "@tanstack/react-router";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Boxes,
  ClipboardList,
  Eye,
  Leaf,
  PackageCheck,
  Search,
  ShieldCheck,
  ShoppingCart,
  TrendingUp,
  UserCog,
  Users,
  UserRound,
  Wallet,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { BackofficeShell } from "@/components/BackofficeShell";
import { RoleGuard } from "@/components/RoleGuard";
import { loadAdminUsers } from "@/lib/supabase-data";
import { useStore } from "@/lib/store";
import type {
  AppUser,
  Order,
  UserRole,
  UserStatus,
} from "@/lib/types";

export const Route = createFileRoute("/admin/dashboard")({
  component: AdminDashboardPage,
});

type UserFilter = "ทั้งหมด" | UserRole;
type StatusFilter = "ทั้งหมด" | UserStatus;

const statusLabels: Record<UserStatus, string> = {
  ใช้งาน: "ใช้งาน",
  ระงับ: "ระงับ",
};

const roleLabels: Record<UserRole, string> = {
  customer: "ลูกค้า",
  staff: "พนักงาน",
  admin: "ผู้ดูแลระบบ",
};

/* ============================================================
   DESIGN SYSTEM
============================================================ */

const EARTH_TONES = [
  "#2F5D3A",
  "#4F7D4A",
  "#7A9E5B",
  "#A66A3F",
  "#C18A5A",
  "#D4A373",
];

const CHART_GRID = "#E5E7EB";

/* ============================================================
   PAGE
============================================================ */

function AdminDashboardPage() {
  const { user, plants, getAllOrders } = useStore();

  const [users, setUsers] = useState<AppUser[]>([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [usersError, setUsersError] = useState<string | null>(null);

  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState<string | null>(null);

  const [userSearch, setUserSearch] = useState("");
  const [roleFilter, setRoleFilter] =
    useState<UserFilter>("ทั้งหมด");
  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("ทั้งหมด");

  /* ============================================================
     LOAD USERS
  ============================================================ */

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      try {
        const data = await loadAdminUsers();

        if (mounted) {
          setUsers(data);
        }
      } catch (error) {
        console.error("ADMIN USERS LOAD ERROR:", error);

        if (mounted) {
          setUsersError("ไม่สามารถโหลดข้อมูลผู้ใช้ได้");
        }
      } finally {
        if (mounted) {
          setUsersLoading(false);
        }
      }
    };

    void load();

    return () => {
      mounted = false;
    };
  }, []);

  /* ============================================================
     LOAD ORDERS
  ============================================================ */

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      try {
        const data = await getAllOrders();

        if (mounted) {
          setOrders(data);
        }
      } catch (error) {
        console.error("ADMIN ORDERS LOAD ERROR:", error);

        if (mounted) {
          setOrdersError(
            "ไม่สามารถโหลดข้อมูลคำสั่งซื้อได้",
          );
        }
      } finally {
        if (mounted) {
          setOrdersLoading(false);
        }
      }
    };

    void load();

    return () => {
      mounted = false;
    };
  }, [getAllOrders]);

  /* ============================================================
     BASIC DATA
  ============================================================ */

  const activePlants = useMemo(
    () => plants.filter((plant) => !plant.archived),
    [plants],
  );

  const nonCancelledOrders = useMemo(
    () =>
      orders.filter(
        (order) => order.status !== "ยกเลิก",
      ),
    [orders],
  );

  /* ============================================================
     BUSINESS METRICS
  ============================================================ */

  const totalRevenue = useMemo(
    () =>
      nonCancelledOrders.reduce(
        (sum, order) => sum + order.total,
        0,
      ),
    [nonCancelledOrders],
  );

  const completedOrders = useMemo(
    () =>
      orders.filter(
        (order) => order.status === "สำเร็จ",
      ),
    [orders],
  );

  const pendingOrders = useMemo(
    () =>
      orders.filter(
        (order) =>
          order.status !== "สำเร็จ" &&
          order.status !== "ยกเลิก",
      ),
    [orders],
  );

  const averageOrderValue = nonCancelledOrders.length
    ? totalRevenue / nonCancelledOrders.length
    : 0;

  const returningCustomers = useMemo(() => {
    const counts = new Map<string, number>();

    for (const order of nonCancelledOrders) {
      counts.set(
        order.user_id,
        (counts.get(order.user_id) ?? 0) + 1,
      );
    }

    return [...counts.values()].filter(
      (count) => count > 1,
    ).length;
  }, [nonCancelledOrders]);

  /* ============================================================
     STOCK
  ============================================================ */

  const lowStockPlants = activePlants.filter(
    (plant) => plant.stock <= 5,
  );

  const outOfStockPlants = activePlants.filter(
    (plant) => plant.stock <= 0,
  );

  /* ============================================================
     USER METRICS
  ============================================================ */

  const suspendedUsers = users.filter(
    (item) => item.status === "ระงับ",
  );

  const staffCount = users.filter(
    (item) => item.role === "staff",
  ).length;

  const adminCount = users.filter(
    (item) => item.role === "admin",
  ).length;

  const customerCount = users.filter(
    (item) => item.role === "customer",
  ).length;

  /* ============================================================
     REVENUE TREND
  ============================================================ */

  const revenueTrend = useMemo(() => {
    const days = Array.from(
      { length: 7 },
      (_, index) => {
        const date = new Date();

        date.setHours(0, 0, 0, 0);
        date.setDate(
          date.getDate() - (6 - index),
        );

        return date;
      },
    );

    return days.map((date) => {
      const key = date
        .toISOString()
        .slice(0, 10);

      const revenue = nonCancelledOrders
        .filter(
          (order) =>
            order.created_at.slice(0, 10) === key,
        )
        .reduce(
          (sum, order) => sum + order.total,
          0,
        );

      return {
        name: date.toLocaleDateString(
          "th-TH",
          {
            day: "numeric",
            month: "short",
          },
        ),
        revenue,
      };
    });
  }, [nonCancelledOrders]);

  /* ============================================================
     ORDER STATUS
  ============================================================ */

  const orderStatusData = useMemo(() => {
    const statuses = [
      "รอชำระเงิน",
      "ชำระเงินแล้ว",
      "กำลังเตรียมสินค้า",
      "พร้อมรับ",
      "สำเร็จ",
      "ยกเลิก",
    ] as const;

    return statuses.map((status) => ({
      name: status,
      value: orders.filter(
        (order) => order.status === status,
      ).length,
    }));
  }, [orders]);

  /* ============================================================
     TOP PRODUCTS
  ============================================================ */

  const topPlants = useMemo(() => {
    const soldMap = new Map<
      string,
      {
        quantity: number;
        name: string;
      }
    >();

    for (const order of nonCancelledOrders) {
      for (const item of order.items ?? []) {
        const current = soldMap.get(
          item.plant_id,
        );

        soldMap.set(item.plant_id, {
          name: item.name,
          quantity:
            (current?.quantity ?? 0) +
            Number(item.quantity ?? 0),
        });
      }
    }

    return [...soldMap.entries()]
      .map(([plantId, data]) => ({
        plant: activePlants.find(
          (plant) => plant.id === plantId,
        ),
        quantity: data.quantity,
        name: data.name,
      }))
      .filter(
        (
          item,
        ): item is {
          plant: NonNullable<typeof item.plant>;
          quantity: number;
          name: string;
        } => Boolean(item.plant),
      )
      .sort(
        (a, b) => b.quantity - a.quantity,
      )
      .slice(0, 5);
  }, [activePlants, nonCancelledOrders]);

  /* ============================================================
     FILTER USERS
  ============================================================ */

  const filteredUsers = useMemo(() => {
    const query = userSearch
      .trim()
      .toLowerCase();

    return users
      .filter((item) => {
        const matchesQuery =
          !query ||
          item.name
            .toLowerCase()
            .includes(query) ||
          item.email
            .toLowerCase()
            .includes(query);

        const matchesRole =
          roleFilter === "ทั้งหมด" ||
          item.role === roleFilter;

        const matchesStatus =
          statusFilter === "ทั้งหมด" ||
          item.status === statusFilter;

        return (
          matchesQuery &&
          matchesRole &&
          matchesStatus
        );
      })
      .slice(0, 8);
  }, [
    roleFilter,
    statusFilter,
    userSearch,
    users,
  ]);

  /* ============================================================
     QUICK STATS
  ============================================================ */

  const quickStats = [
    {
      label: "รายได้รวม",
      value: `฿${totalRevenue.toLocaleString()}`,
      helper: "ไม่รวมคำสั่งซื้อที่ยกเลิก",
      icon: Wallet,
      href: "/admin/analytics",
    },
    {
      label: "คำสั่งซื้อ",
      value: orders.length.toLocaleString(),
      helper: `${pendingOrders.length} รายการรอดำเนินการ`,
      icon: ShoppingCart,
      href: "/staff/orders",
    },
    {
      label: "ผู้ใช้ทั้งหมด",
      value: users.length.toLocaleString(),
      helper: `${customerCount} ลูกค้า · ${staffCount} พนักงาน`,
      icon: Users,
      href: "/admin/users",
    },
    {
      label: "สินค้าที่เปิดขาย",
      value: activePlants.length.toLocaleString(),
      helper: `${lowStockPlants.length} รายการ stock ต่ำ`,
      icon: Leaf,
      href: "/staff/products",
    },
  ];

  /* ============================================================
     RENDER
  ============================================================ */

  return (
    <RoleGuard allow={["admin"]}>
      <BackofficeShell
        title="Admin Dashboard"
        description="ศูนย์ควบคุมระบบ Campus Green"
        actions={
          <a
            href="/admin/users"
            className="hidden rounded-xl border bg-card px-3 py-2 text-xs font-semibold shadow-sm transition hover:bg-muted sm:inline-flex"
          >
            จัดการผู้ใช้
          </a>
        }
      >
        <div className="space-y-6">

          {/* ==================================================
              HERO
          ================================================== */}

          <section className="overflow-hidden rounded-3xl border bg-card shadow-sm">
            <div className="flex flex-col gap-6 p-6 lg:flex-row lg:items-center lg:justify-between lg:p-8">
              <div>
                <div className="mb-3 inline-flex items-center gap-2 rounded-full border bg-muted/50 px-3 py-1.5 text-xs font-semibold">
                  <ShieldCheck className="size-3.5" />
                  Admin Control Center
                </div>

                <h1 className="text-2xl font-bold tracking-tight lg:text-3xl">
                  สวัสดี, {user?.name ?? "ผู้ดูแลระบบ"}
                </h1>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
                  ภาพรวมธุรกิจ ผู้ใช้ สินค้า และกิจกรรมสำคัญ
                  ของ Campus Green ในหน้าเดียว
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:min-w-[430px]">
                <MiniMetric
                  label="ลูกค้า"
                  value={customerCount}
                  icon={UserRound}
                />

                <MiniMetric
                  label="พนักงาน"
                  value={staffCount}
                  icon={UserCog}
                />

                <MiniMetric
                  label="แอดมิน"
                  value={adminCount}
                  icon={ShieldCheck}
                />

                <MiniMetric
                  label="สำเร็จ"
                  value={completedOrders.length}
                  icon={PackageCheck}
                />
              </div>
            </div>
          </section>

          {/* ==================================================
              KPI
          ================================================== */}

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {quickStats.map(
              ({
                label,
                value,
                helper,
                icon: Icon,
                href,
              }) => (
                <a
                  key={label}
                  href={href}
                  className="group rounded-2xl border bg-card p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex size-10 items-center justify-center rounded-xl bg-secondary">
                      <Icon className="size-5" />
                    </div>

                    <ArrowUpRight className="size-4 text-muted-foreground transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </div>

                  <p className="mt-5 text-sm text-muted-foreground">
                    {label}
                  </p>

                  <p className="mt-1 text-2xl font-bold tracking-tight">
                    {value}
                  </p>

                  <p className="mt-1 text-xs text-muted-foreground">
                    {helper}
                  </p>
                </a>
              ),
            )}
          </section>

          {/* ==================================================
              MAIN CHARTS
          ================================================== */}

          <section className="grid gap-4 lg:grid-cols-[1.65fr_1fr]">

            {/* Revenue */}

            <DashboardChartCard
              icon={TrendingUp}
              title="แนวโน้มรายได้"
              description="รายได้จากคำสั่งซื้อในช่วง 7 วันที่ผ่านมา"
              badge={
                ordersLoading
                  ? "กำลังโหลด..."
                  : ordersError
                    ? "โหลดข้อมูลไม่สำเร็จ"
                    : "ข้อมูลจริง"
              }
            >
              {ordersError ? (
                <EmptyChart text={ordersError} />
              ) : (
                <ResponsiveContainer
                  width="100%"
                  height="100%"
                >
                  <BarChart
                    data={revenueTrend}
                    margin={{
                      top: 10,
                      right: 10,
                      left: 4,
                      bottom: 4,
                    }}
                  >
                    <CartesianGrid
                      vertical={false}
                      stroke={CHART_GRID}
                      strokeDasharray="3 3"
                    />

                    <XAxis
                      dataKey="name"
                      tickLine={false}
                      axisLine={false}
                      fontSize={12}
                      dy={8}
                    />

                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      fontSize={11}
                      width={58}
                      tickFormatter={(value) =>
                        `฿${Number(value).toLocaleString()}`
                      }
                    />

                    <Tooltip
                      cursor={{
                        fill: "rgba(47,93,58,0.06)",
                      }}
                      contentStyle={{
                        borderRadius: 12,
                        border: "1px solid #E5E7EB",
                        boxShadow:
                          "0 8px 24px rgba(0,0,0,0.08)",
                      }}
                      formatter={(value) => [
                        `฿${Number(
                          value,
                        ).toLocaleString()}`,
                        "รายได้",
                      ]}
                    />

                    <Bar
                      dataKey="revenue"
                      fill={EARTH_TONES[0]}
                      radius={[7, 7, 0, 0]}
                      maxBarSize={46}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </DashboardChartCard>

            {/* Order Status */}

            <DashboardChartCard
              icon={Activity}
              title="สถานะคำสั่งซื้อ"
              description="สัดส่วนคำสั่งซื้อทั้งหมดในระบบ"
            >
              <ResponsiveContainer
                width="100%"
                height="100%"
              >
                <PieChart>
                  <Pie
                    data={orderStatusData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={55}
                    outerRadius={82}
                    paddingAngle={3}
                    cx="50%"
                    cy="43%"
                  >
                    {orderStatusData.map(
                      (item, index) => (
                        <Cell
                          key={item.name}
                          fill={
                            EARTH_TONES[
                              index %
                                EARTH_TONES.length
                            ]
                          }
                        />
                      ),
                    )}
                  </Pie>

                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      border: "1px solid #E5E7EB",
                      boxShadow:
                        "0 8px 24px rgba(0,0,0,0.08)",
                    }}
                    formatter={(value) => [
                      `${value} คำสั่งซื้อ`,
                      "จำนวน",
                    ]}
                  />

                  <Legend
                    verticalAlign="bottom"
                    height={54}
                    iconType="circle"
                    wrapperStyle={{
                      fontSize: 11,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </DashboardChartCard>
          </section>

          {/* ==================================================
              SECONDARY METRICS
          ================================================== */}

          <section className="grid gap-4 md:grid-cols-3">
            <MetricCard
              title="มูลค่าต่อคำสั่งซื้อเฉลี่ย"
              value={`฿${averageOrderValue.toLocaleString(
                undefined,
                {
                  maximumFractionDigits: 0,
                },
              )}`}
              helper="AOV จาก Order ที่ไม่ถูกยกเลิก"
              icon={Wallet}
            />

            <MetricCard
              title="ลูกค้าที่กลับมาซื้อซ้ำ"
              value={returningCustomers.toLocaleString()}
              helper="นับจาก user ที่มีมากกว่า 1 Order"
              icon={TrendingUp}
            />

            <MetricCard
              title="สินค้าหมดสต็อก"
              value={outOfStockPlants.length.toLocaleString()}
              helper={`${lowStockPlants.length} รายการต้องติดตามทั้งหมด`}
              icon={Boxes}
              danger={outOfStockPlants.length > 0}
            />
          </section>

          {/* ==================================================
              USER MANAGEMENT + TOP PRODUCTS
          ================================================== */}

          <section className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">

            {/* User Management */}

            <div className="rounded-2xl border bg-card shadow-sm">
              <div className="flex flex-col gap-3 border-b p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <Users className="size-5" />

                    <h2 className="text-lg font-semibold">
                      User Management
                    </h2>
                  </div>

                  <p className="mt-1 text-sm text-muted-foreground">
                    ค้นหาและตรวจสอบบัญชีผู้ใช้จากหน้า Admin
                  </p>
                </div>

                <a
                  href="/admin/users"
                  className="inline-flex items-center gap-1 text-sm font-semibold hover:underline"
                >
                  ดูทั้งหมด
                  <ArrowUpRight className="size-4" />
                </a>
              </div>

              <div className="grid gap-2 border-b p-4 md:grid-cols-[1fr_auto_auto]">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                  <input
                    value={userSearch}
                    onChange={(event) =>
                      setUserSearch(
                        event.target.value,
                      )
                    }
                    placeholder="ค้นหาชื่อหรืออีเมล..."
                    className="h-10 w-full rounded-xl border bg-background pl-9 pr-3 text-sm outline-none ring-offset-background focus:ring-2 focus:ring-ring"
                  />
                </div>

                <select
                  value={roleFilter}
                  onChange={(event) =>
                    setRoleFilter(
                      event.target
                        .value as UserFilter,
                    )
                  }
                  className="h-10 rounded-xl border bg-background px-3 text-sm"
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
                      event.target
                        .value as StatusFilter,
                    )
                  }
                  className="h-10 rounded-xl border bg-background px-3 text-sm"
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

              <div className="overflow-x-auto">
                <table className="w-full min-w-[650px] text-sm">
                  <thead className="bg-muted/40 text-left text-xs text-muted-foreground">
                    <tr>
                      <th className="px-5 py-3 font-medium">
                        ผู้ใช้
                      </th>

                      <th className="px-5 py-3 font-medium">
                        บทบาท
                      </th>

                      <th className="px-5 py-3 font-medium">
                        สถานะ
                      </th>

                      <th className="px-5 py-3 text-right font-medium">
                        ดู
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y">
                    {usersLoading ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="px-5 py-10 text-center text-muted-foreground"
                        >
                          กำลังโหลดข้อมูลผู้ใช้...
                        </td>
                      </tr>
                    ) : usersError ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="px-5 py-10 text-center text-destructive"
                        >
                          {usersError}
                        </td>
                      </tr>
                    ) : (
                      filteredUsers.map((item) => (
                        <tr
                          key={item.id}
                          className="transition hover:bg-muted/30"
                        >
                          <td className="px-5 py-3">
                            <div className="font-medium">
                              {item.name}
                            </div>

                            <div className="text-xs text-muted-foreground">
                              {item.email}
                            </div>
                          </td>

                          <td className="px-5 py-3">
                            <span className="rounded-full border px-2.5 py-1 text-xs font-medium">
                              {roleLabels[item.role]}
                            </span>
                          </td>

                          <td className="px-5 py-3">
                            <span
                              className={
                                item.status ===
                                "ระงับ"
                                  ? "rounded-full bg-destructive/10 px-2.5 py-1 text-xs font-medium text-destructive"
                                  : "rounded-full bg-muted px-2.5 py-1 text-xs font-medium"
                              }
                            >
                              {statusLabels[
                                item.status
                              ]}
                            </span>
                          </td>

                          <td className="px-5 py-3 text-right">
                            <a
                              href="/admin/users"
                              className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition hover:bg-muted"
                            >
                              <Eye className="size-3.5" />
                              ดู
                            </a>
                          </td>
                        </tr>
                      ))
                    )}

                    {!usersLoading &&
                      !usersError &&
                      filteredUsers.length === 0 && (
                        <tr>
                          <td
                            colSpan={4}
                            className="px-5 py-10 text-center text-muted-foreground"
                          >
                            ไม่พบผู้ใช้ตามเงื่อนไขที่เลือก
                          </td>
                        </tr>
                      )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right Column */}

            <div className="space-y-4">

              {/* Top Products */}

              <div className="rounded-2xl border bg-card p-5 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <BarChart3 className="size-5" />

                      <h2 className="text-lg font-semibold">
                        สินค้าขายดี
                      </h2>
                    </div>

                    <p className="mt-1 text-sm text-muted-foreground">
                      Top 5 จากจำนวนที่ขายได้
                    </p>
                  </div>

                  <Leaf className="size-5 text-muted-foreground" />
                </div>

                <div className="mt-4 space-y-3">
                  {topPlants.length === 0 ? (
                    <EmptyState text="ยังไม่มีข้อมูลสินค้า" />
                  ) : (
                    topPlants.map(
                      (
                        {
                          plant,
                          quantity,
                          name,
                        },
                        index,
                      ) => (
                        <div
                          key={plant.id}
                          className="flex items-center gap-3 rounded-xl border p-3 transition hover:bg-muted/30"
                        >
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-sm font-bold">
                            {index + 1}
                          </span>

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold">
                              {plant.name || name}
                            </p>

                            <p className="text-xs text-muted-foreground">
                              ฿
                              {plant.price.toLocaleString()}
                            </p>
                          </div>

                          <div className="text-right">
                            <p className="text-sm font-bold">
                              {quantity.toLocaleString()}
                            </p>

                            <p className="text-[11px] text-muted-foreground">
                              ขายแล้ว
                            </p>
                          </div>
                        </div>
                      ),
                    )
                  )}
                </div>
              </div>

              {/* Alerts */}

              <div className="rounded-2xl border bg-card p-5 shadow-sm">
                <div className="flex items-center gap-2">
                  <ClipboardList className="size-5" />

                  <h2 className="text-lg font-semibold">
                    สิ่งที่ต้องติดตาม
                  </h2>
                </div>

                <p className="mt-1 text-sm text-muted-foreground">
                  รายการที่ควรตรวจสอบในขณะนี้
                </p>

                <div className="mt-4 space-y-3">
                  <AlertRow
                    label="คำสั่งซื้อรอดำเนินการ"
                    value={pendingOrders.length}
                    href="/staff/orders"
                  />

                  <AlertRow
                    label="สินค้า stock ต่ำ"
                    value={lowStockPlants.length}
                    href="/staff/inventory"
                  />

                  <AlertRow
                    label="บัญชีถูกระงับ"
                    value={suspendedUsers.length}
                    href="/admin/users"
                  />
                </div>
              </div>

            </div>
          </section>
        </div>
      </BackofficeShell>
    </RoleGuard>
  );
}

/* ============================================================
   COMPONENTS
============================================================ */

function DashboardChartCard({
  title,
  description,
  icon: Icon,
  badge,
  children,
}: {
  title: string;
  description: string;
  icon: typeof TrendingUp;
  badge?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border bg-card p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-secondary">
              <Icon className="size-4.5" />
            </div>

            <h2 className="text-lg font-semibold">
              {title}
            </h2>
          </div>

          <p className="mt-2 text-sm text-muted-foreground">
            {description}
          </p>
        </div>

        {badge && (
          <span className="shrink-0 rounded-full border bg-muted/40 px-3 py-1 text-[11px] font-medium text-muted-foreground">
            {badge}
          </span>
        )}
      </div>

      <div className="mt-5 h-[310px]">
        {children}
      </div>
    </div>
  );
}

function MiniMetric({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: number;
  icon: typeof Users;
}) {
  return (
    <div className="rounded-xl border bg-background/70 p-3">
      <Icon className="size-4 text-muted-foreground" />

      <p className="mt-2 text-xl font-bold">
        {value.toLocaleString()}
      </p>

      <p className="text-[11px] text-muted-foreground">
        {label}
      </p>
    </div>
  );
}

function MetricCard({
  title,
  value,
  helper,
  icon: Icon,
  danger = false,
}: {
  title: string;
  value: string;
  helper: string;
  icon: typeof Wallet;
  danger?: boolean;
}) {
  return (
    <div className="rounded-2xl border bg-card p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {title}
        </p>

        <Icon className="size-4 text-muted-foreground" />
      </div>

      <p
        className={
          danger
            ? "mt-3 text-2xl font-bold text-destructive"
            : "mt-3 text-2xl font-bold"
        }
      >
        {value}
      </p>

      <p className="mt-1 text-xs text-muted-foreground">
        {helper}
      </p>
    </div>
  );
}

function AlertRow({
  label,
  value,
  href,
}: {
  label: string;
  value: number;
  href: string;
}) {
  return (
    <a
      href={href}
      className="flex items-center justify-between rounded-xl border p-3 transition hover:bg-muted/50"
    >
      <span className="text-sm">
        {label}
      </span>

      <span className="flex items-center gap-1 text-sm font-bold">
        {value.toLocaleString()}

        {value > 0 ? (
          <ArrowDownRight className="size-3.5 text-destructive" />
        ) : null}
      </span>
    </a>
  );
}

function EmptyChart({
  text,
}: {
  text: string;
}) {
  return (
    <div className="flex h-full items-center justify-center rounded-xl bg-muted/30 text-sm text-muted-foreground">
      {text}
    </div>
  );
}

function EmptyState({
  text,
}: {
  text: string;
}) {
  return (
    <div className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
      {text}
    </div>
  );
}