import type { Order } from "@/lib/types";
import { createFileRoute } from "@tanstack/react-router";
import {
  BarChart3,
  Boxes,
  Leaf,
  PackageCheck,
  ShoppingCart,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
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
import type { AppUser } from "@/lib/types";

export const Route = createFileRoute("/admin/analytics")({
  component: AdminAnalyticsPage,
});

const statusOrder = [
  "รอชำระเงิน",
  "ชำระเงินแล้ว",
  "กำลังเตรียมสินค้า",
  "พร้อมรับ",
  "สำเร็จ",
  "ยกเลิก",
] as const;

const EARTH_TONES = [
  "#2F5D3A",
  "#4F7D4A",
  "#7A9E5B",
  "#A66A3F",
  "#C18A5A",
  "#D4A373",
];

function AdminAnalyticsPage() {
  const { plants, getAllOrders } = useStore();

  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    let mounted = true;

    const loadOrders = async () => {
      try {
        const data = await getAllOrders();

        if (mounted) {
          setOrders(data);
        }
      } catch (error) {
        console.error(
          "ADMIN ANALYTICS ORDERS LOAD ERROR:",
          error,
        );
      }
    };

    void loadOrders();

    return () => {
      mounted = false;
    };
  }, [getAllOrders]);

  const [users, setUsers] = useState<AppUser[]>([]);
  const [usersLoading, setUsersLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      try {
        const data = await loadAdminUsers();

        if (mounted) {
          setUsers(data);
        }
      } catch (error) {
        console.error(
          "ADMIN ANALYTICS USERS LOAD ERROR:",
          error,
        );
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

  // ------------------------------------------------------------
  // BASIC DATA
  // ------------------------------------------------------------

  const activePlants = useMemo(
    () => plants.filter((plant) => !plant.archived),
    [plants],
  );

  const validOrders = useMemo(
    () =>
      orders.filter(
        (order) => order.status !== "ยกเลิก",
      ),
    [orders],
  );

  const completedOrders = useMemo(
    () =>
      orders.filter(
        (order) => order.status === "สำเร็จ",
      ),
    [orders],
  );

  // ------------------------------------------------------------
  // KPI
  // ------------------------------------------------------------

  const revenue = useMemo(
    () =>
      validOrders.reduce(
        (sum, order) => sum + order.total,
        0,
      ),
    [validOrders],
  );

  const unitsSold = useMemo(
    () =>
      validOrders.reduce(
        (sum, order) =>
          sum +
          order.items.reduce(
            (itemSum, item) =>
              itemSum + item.quantity,
            0,
          ),
        0,
      ),
    [validOrders],
  );

  const averageOrderValue =
    validOrders.length > 0
      ? revenue / validOrders.length
      : 0;

  // ------------------------------------------------------------
  // CUSTOMER ANALYSIS
  // ------------------------------------------------------------

  const customers = useMemo(
    () =>
      users.filter(
        (user) => user.role === "customer",
      ),
    [users],
  );

  const returningCustomers = useMemo(() => {
    const customerIds = new Set(
      customers.map((customer) => customer.id),
    );

    const ordersByCustomer = new Map<
      string,
      number
    >();

    validOrders.forEach((order) => {
      if (!customerIds.has(order.user_id)) {
        return;
      }

      ordersByCustomer.set(
        order.user_id,
        (ordersByCustomer.get(order.user_id) ?? 0) + 1,
      );
    });

    return Array.from(
      ordersByCustomer.values(),
    ).filter((count) => count > 1).length;
  }, [customers, validOrders]);

  // ------------------------------------------------------------
  // REVENUE BY MONTH
  // ------------------------------------------------------------

  const revenueByMonth = useMemo(() => {
    const map = new Map<string, number>();

    for (const order of validOrders) {
      const date = new Date(order.created_at);

      if (Number.isNaN(date.getTime())) {
        continue;
      }

      const key =
        `${date.getFullYear()}-` +
        `${String(date.getMonth() + 1).padStart(2, "0")}`;

      map.set(
        key,
        (map.get(key) ?? 0) + order.total,
      );
    }

    return [...map.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([key, value]) => {
        const [year, month] = key.split("-");

        return {
          name: new Date(
            Number(year),
            Number(month) - 1,
            1,
          ).toLocaleDateString("th-TH", {
            month: "short",
            year: "2-digit",
          }),
          revenue: value,
        };
      });
  }, [validOrders]);

  // ------------------------------------------------------------
  // TOP PRODUCTS
  // ------------------------------------------------------------

  const topProducts = useMemo(() => {
    const map = new Map<
      string,
      {
        name: string;
        quantity: number;
        revenue: number;
      }
    >();

    for (const order of validOrders) {
      for (const item of order.items) {
        const current =
          map.get(item.plant_id) ?? {
            name: item.name,
            quantity: 0,
            revenue: 0,
          };

        current.quantity += item.quantity;
        current.revenue +=
          item.price * item.quantity;

        map.set(item.plant_id, current);
      }
    }

    return [...map.values()]
      .sort(
        (a, b) => b.quantity - a.quantity,
      )
      .slice(0, 5);
  }, [validOrders]);

  // ------------------------------------------------------------
  // CATEGORY ANALYSIS
  // ------------------------------------------------------------

  const categoryData = useMemo(() => {
    const plantById = new Map(
      activePlants.map((plant) => [
        plant.id,
        plant,
      ]),
    );

    const map = new Map<string, number>();

    for (const order of validOrders) {
      for (const item of order.items) {
        const category =
          plantById.get(item.plant_id)?.category ??
          "ไม่ระบุ";

        map.set(
          category,
          (map.get(category) ?? 0) +
            item.price * item.quantity,
        );
      }
    }

    return [...map.entries()]
      .sort(([, a], [, b]) => b - a)
      .slice(0, 6)
      .map(([name, value]) => ({
        name,
        value,
      }));
  }, [activePlants, validOrders]);

  // ------------------------------------------------------------
  // ORDER STATUS
  // ------------------------------------------------------------

  const orderStatusData = useMemo(
    () =>
      statusOrder.map((status) => ({
        name: status,
        value: orders.filter(
          (order) => order.status === status,
        ).length,
      })),
    [orders],
  );

  // ------------------------------------------------------------
  // DELIVERY METHOD
  // ------------------------------------------------------------

  const deliveryData = useMemo(() => {
    const map = new Map<string, number>();

    for (const order of validOrders) {
      map.set(
        order.delivery_method,
        (map.get(order.delivery_method) ?? 0) + 1,
      );
    }

    return [...map.entries()].map(
      ([name, value]) => ({
        name,
        value,
      }),
    );
  }, [validOrders]);

  // ------------------------------------------------------------
  // STOCK
  // ------------------------------------------------------------

  const lowStock = activePlants.filter(
    (plant) => plant.stock <= 5,
  );

  const outOfStock = activePlants.filter(
    (plant) => plant.stock <= 0,
  );

  // ------------------------------------------------------------
  // KPI CARDS
  // ------------------------------------------------------------

  const stats = [
    {
      label: "รายได้รวม",
      value: `฿${revenue.toLocaleString()}`,
      helper: "ไม่รวมคำสั่งซื้อที่ยกเลิก",
      icon: Wallet,
    },
    {
      label: "คำสั่งซื้อ",
      value: validOrders.length.toLocaleString(),
      helper: `${completedOrders.length} รายการสำเร็จ`,
      icon: ShoppingCart,
    },
    {
      label: "ต้นไม้ที่ขาย",
      value: unitsSold.toLocaleString(),
      helper: "จำนวนชิ้นจาก Order",
      icon: Leaf,
    },
    {
      label: "AOV",
      value: `฿${averageOrderValue.toLocaleString(
        undefined,
        {
          maximumFractionDigits: 0,
        },
      )}`,
      helper: "มูลค่าเฉลี่ยต่อคำสั่งซื้อ",
      icon: TrendingUp,
    },
  ];

  return (
    <RoleGuard allow={["admin"]}>
      <BackofficeShell
        title="วิเคราะห์เชิงลึก"
        description="ภาพรวมข้อมูลธุรกิจและการดำเนินงานของ Campus Green"
      >
        <div className="space-y-6">

          {/* ================================================== */}
          {/* HEADER */}
          {/* ================================================== */}

          <section className="rounded-3xl border bg-card p-6 shadow-sm lg:p-8">
            <div className="flex items-start gap-4">
              <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-secondary">
                <BarChart3 className="size-6" />
              </div>

              <div className="min-w-0">
                <p className="text-sm font-semibold text-muted-foreground">
                  Admin Analytics
                </p>

                <h1 className="mt-1 text-2xl font-bold tracking-tight lg:text-3xl">
                  มองภาพรวมธุรกิจจากข้อมูลจริง
                </h1>

                <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
                  วิเคราะห์ยอดขาย สินค้า ลูกค้า และคำสั่งซื้อ
                  จากข้อมูลที่ระบบมีอยู่
                  เพื่อช่วยติดตามภาพรวมและวางแผนการดำเนินงาน
                </p>
              </div>
            </div>
          </section>

          {/* ================================================== */}
          {/* KPI */}
          {/* ================================================== */}

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map(
              ({
                label,
                value,
                helper,
                icon: Icon,
              }) => (
                <div
                  key={label}
                  className="group rounded-2xl border bg-card p-5 shadow-sm transition-shadow hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex size-10 items-center justify-center rounded-xl bg-secondary">
                      <Icon className="size-5" />
                    </div>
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
                </div>
              ),
            )}
          </section>

          {/* ================================================== */}
          {/* REVENUE + ORDER STATUS */}
          {/* ================================================== */}

          <section className="grid gap-6 lg:grid-cols-[1.65fr_1fr]">
            <ChartCard
              title="แนวโน้มรายได้"
              description="รายได้จากคำสั่งซื้อที่ไม่ถูกยกเลิกในแต่ละเดือน"
            >
              {revenueByMonth.length === 0 ? (
                <EmptyChart text="ยังไม่มีข้อมูลรายได้" />
              ) : (
                <ResponsiveContainer
                  width="100%"
                  height="100%"
                >
                  <LineChart
                    data={revenueByMonth}
                    margin={{
                      top: 10,
                      right: 10,
                      left: 5,
                      bottom: 5,
                    }}
                  >
                    <CartesianGrid
                      vertical={false}
                      strokeDasharray="3 3"
                    />

                    <XAxis
                      dataKey="name"
                      tickLine={false}
                      axisLine={false}
                      fontSize={12}
                      tickMargin={8}
                    />

                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      fontSize={12}
                      tickFormatter={(value) =>
                        `฿${Number(
                          value,
                        ).toLocaleString()}`
                      }
                      width={70}
                    />

                    <Tooltip
                      formatter={(value) => [
                        `฿${Number(
                          value,
                        ).toLocaleString()}`,
                        "รายได้",
                      ]}
                    />

                    <Line
                      type="monotone"
                      dataKey="revenue"
                      stroke="#2F5D3A"
                      strokeWidth={3}
                      dot={{
                        r: 4,
                        strokeWidth: 2,
                      }}
                      activeDot={{
                        r: 6,
                      }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </ChartCard>

            <ChartCard
              title="สถานะคำสั่งซื้อ"
              description="จำนวนคำสั่งซื้อแยกตามสถานะปัจจุบัน"
            >
              {orders.length === 0 ? (
                <EmptyChart text="ยังไม่มีคำสั่งซื้อ" />
              ) : (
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
                      paddingAngle={2}
                      strokeWidth={0}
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
                      formatter={(value) => [
                        `${value} คำสั่งซื้อ`,
                        "จำนวน",
                      ]}
                    />

                    <Legend
                      verticalAlign="bottom"
                      height={36}
                      wrapperStyle={{
                        fontSize: 12,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </ChartCard>
          </section>

          {/* ================================================== */}
          {/* CATEGORY + DELIVERY */}
          {/* ================================================== */}

          <section className="grid gap-6 lg:grid-cols-2">
            <ChartCard
              title="ยอดขายตามหมวดหมู่"
              description="มูลค่าการขายรวมของสินค้าในแต่ละหมวดหมู่"
            >
              {categoryData.length === 0 ? (
                <EmptyChart text="ยังไม่มีข้อมูลหมวดหมู่" />
              ) : (
                <ResponsiveContainer
                  width="100%"
                  height="100%"
                >
                  <BarChart
                    data={categoryData}
                    layout="vertical"
                    margin={{
                      top: 5,
                      right: 20,
                      left: 10,
                      bottom: 5,
                    }}
                  >
                    <CartesianGrid
                      horizontal={false}
                      strokeDasharray="3 3"
                    />

                    <XAxis
                      type="number"
                      tickLine={false}
                      axisLine={false}
                      fontSize={12}
                      tickFormatter={(value) =>
                        `฿${Number(
                          value,
                        ).toLocaleString()}`
                      }
                    />

                    <YAxis
                      type="category"
                      dataKey="name"
                      width={90}
                      tickLine={false}
                      axisLine={false}
                      fontSize={12}
                    />

                    <Tooltip
                      formatter={(value) => [
                        `฿${Number(
                          value,
                        ).toLocaleString()}`,
                        "ยอดขาย",
                      ]}
                    />

                    <Bar
                      dataKey="value"
                      fill="#2F5D3A"
                      radius={[
                        0,
                        7,
                        7,
                        0,
                      ]}
                      barSize={24}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </ChartCard>

            <ChartCard
              title="ช่องทางการรับสินค้า"
              description="สัดส่วนคำสั่งซื้อแยกตามวิธีรับสินค้า"
            >
              {deliveryData.length === 0 ? (
                <EmptyChart text="ยังไม่มีข้อมูลการรับสินค้า" />
              ) : (
                <ResponsiveContainer
                  width="100%"
                  height="100%"
                >
                  <PieChart>
                    <Pie
                      data={deliveryData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={55}
                      outerRadius={82}
                      paddingAngle={3}
                      strokeWidth={0}
                    >
                      {deliveryData.map(
                        (item) => (
                          <Cell
                            key={item.name}
                            fill={
                              item.name ===
                              "รับที่ร้าน"
                                ? "#2F5D3A"
                                : "#A66A3F"
                            }
                          />
                        ),
                      )}
                    </Pie>

                    <Tooltip
                      formatter={(value) => [
                        `${value} คำสั่งซื้อ`,
                        "จำนวน",
                      ]}
                    />

                    <Legend
                      verticalAlign="bottom"
                      height={36}
                      wrapperStyle={{
                        fontSize: 12,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </ChartCard>
          </section>

          {/* ================================================== */}
          {/* TOP PRODUCTS */}
          {/* ================================================== */}

          <section className="rounded-2xl border bg-card shadow-sm">
            <div className="border-b p-6">
              <div className="flex items-center gap-2">
                <Leaf className="size-5" />

                <div>
                  <h2 className="text-lg font-semibold">
                    สินค้าที่ขายดี
                  </h2>

                  <p className="mt-1 text-sm text-muted-foreground">
                    จัดอันดับจากจำนวนชิ้นที่ขาย
                    ใน Order ที่ไม่ถูกยกเลิก
                  </p>
                </div>
              </div>
            </div>

            <div className="divide-y">
              {topProducts.length === 0 ? (
                <div className="p-10 text-center text-sm text-muted-foreground">
                  ยังไม่มีข้อมูลการขาย
                </div>
              ) : (
                topProducts.map(
                  (item, index) => (
                    <div
                      key={`${item.name}-${index}`}
                      className="flex items-center justify-between gap-4 px-6 py-4 transition-colors hover:bg-muted/30"
                    >
                      <div className="flex min-w-0 items-center gap-4">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-sm font-bold">
                          {index + 1}
                        </div>

                        <div className="min-w-0">
                          <p className="truncate font-medium">
                            {item.name}
                          </p>

                          <p className="mt-0.5 text-xs text-muted-foreground">
                            ยอดขาย ฿
                            {item.revenue.toLocaleString()}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        <p className="font-semibold">
                          {item.quantity.toLocaleString()} ชิ้น
                        </p>

                        <p className="text-xs text-muted-foreground">
                          อันดับ {index + 1}
                        </p>
                      </div>
                    </div>
                  ),
                )
              )}
            </div>
          </section>

          {/* ================================================== */}
          {/* STOCK + CUSTOMER */}
          {/* ================================================== */}

          <section className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
            <div className="rounded-2xl border bg-card shadow-sm">
              <div className="border-b p-6">
                <div className="flex items-center gap-2">
                  <Boxes className="size-5" />

                  <div>
                    <h2 className="text-lg font-semibold">
                      ภาพรวมสต็อก
                    </h2>

                    <p className="mt-1 text-sm text-muted-foreground">
                      สินค้าที่ควรติดตามในคลัง
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid gap-3 p-6">
                <StockMetric
                  label="สินค้าที่เปิดขาย"
                  value={activePlants.length}
                />

                <StockMetric
                  label="สต็อกต่ำ (≤ 5)"
                  value={lowStock.length}
                />

                <StockMetric
                  label="สินค้าหมด"
                  value={outOfStock.length}
                />

                {lowStock
                  .slice(0, 5)
                  .map((plant) => (
                    <div
                      key={plant.id}
                      className="flex items-center justify-between rounded-xl bg-muted/50 px-4 py-3 text-sm"
                    >
                      <span className="truncate">
                        {plant.name}
                      </span>

                      <span className="ml-3 font-semibold">
                        {plant.stock} ชิ้น
                      </span>
                    </div>
                  ))}
              </div>
            </div>

            <div className="rounded-2xl border bg-card shadow-sm">
              <div className="border-b p-6">
                <div className="flex items-center gap-2">
                  <Users className="size-5" />

                  <div>
                    <h2 className="text-lg font-semibold">
                      ภาพรวมลูกค้า
                    </h2>

                    <p className="mt-1 text-sm text-muted-foreground">
                      ข้อมูลพฤติกรรมการสั่งซื้อของลูกค้า
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid gap-3 p-6">
                <InfoMetric
                  icon={Users}
                  label="ลูกค้า"
                  value={
                    usersLoading
                      ? "…"
                      : customers.length.toLocaleString()
                  }
                  helper="บัญชีที่มีบทบาท Customer"
                />

                <InfoMetric
                  icon={TrendingUp}
                  label="ซื้อซ้ำ"
                  value={returningCustomers.toLocaleString()}
                  helper="ลูกค้าที่มีมากกว่า 1 Order"
                />

                <InfoMetric
                  icon={PackageCheck}
                  label="Order สำเร็จ"
                  value={completedOrders.length.toLocaleString()}
                  helper="สถานะสำเร็จ"
                />
              </div>
            </div>
          </section>

          {/* ================================================== */}
          {/* SUMMARY */}
          {/* ================================================== */}

          <section className="rounded-2xl border bg-card p-6 shadow-sm">
            <div className="flex items-center gap-2">
              <BarChart3 className="size-5" />

              <div>
                <h2 className="text-lg font-semibold">
                  สรุปสำหรับผู้ดูแลระบบ
                </h2>

                <p className="mt-1 text-sm text-muted-foreground">
                  ตัวชี้วัดสำคัญจากข้อมูลปัจจุบันของระบบ
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-4 md:grid-cols-3">
              <SummaryItem
                title="ยอดขาย"
                text={`ระบบมีรายได้รวม ฿${revenue.toLocaleString()} จาก ${validOrders.length.toLocaleString()} Order ที่ไม่ถูกยกเลิก`}
              />

              <SummaryItem
                title="ลูกค้า"
                text={`มีลูกค้า ${customers.length.toLocaleString()} บัญชี และพบลูกค้าที่กลับมาซื้อซ้ำ ${returningCustomers.toLocaleString()} ราย`}
              />

              <SummaryItem
                title="สินค้า"
                text={`มีสินค้าเปิดขาย ${activePlants.length.toLocaleString()} รายการ โดยมี ${lowStock.length.toLocaleString()} รายการที่ควรติดตามสต็อก`}
              />
            </div>
          </section>
        </div>
      </BackofficeShell>
    </RoleGuard>
  );
}

// ============================================================
// COMPONENTS
// ============================================================

function ChartCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border bg-card p-6 shadow-sm">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">
          {title}
        </h2>

        <p className="mt-1 text-sm leading-5 text-muted-foreground">
          {description}
        </p>
      </div>

      <div className="mt-6 h-[300px]">
        {children}
      </div>
    </div>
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

function StockMetric({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="flex items-center justify-between rounded-xl border px-4 py-3">
      <span className="text-sm text-muted-foreground">
        {label}
      </span>

      <span className="font-bold">
        {value.toLocaleString()}
      </span>
    </div>
  );
}

function InfoMetric({
  icon: Icon,
  label,
  value,
  helper,
}: {
  icon: typeof Users;
  label: string;
  value: string;
  helper: string;
}) {
  return (
    <div className="rounded-xl bg-muted/30 p-4">
      <div className="flex items-center gap-2">
        <Icon className="size-5" />

        <span className="text-sm font-medium">
          {label}
        </span>
      </div>

      <p className="mt-3 text-2xl font-bold">
        {value}
      </p>

      <p className="mt-1 text-xs text-muted-foreground">
        {helper}
      </p>
    </div>
  );
}

function SummaryItem({
  title,
  text,
}: {
  title: string;
  text: string;
}) {
  return (
    <div className="rounded-xl bg-muted/40 p-4">
      <p className="font-semibold">
        {title}
      </p>

      <p className="mt-1 text-sm leading-6 text-muted-foreground">
        {text}
      </p>
    </div>
  );
}