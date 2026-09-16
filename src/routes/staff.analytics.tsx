import { createFileRoute } from "@tanstack/react-router";
import {
  BarChart3,
  ClipboardList,
  Package,
  ShoppingCart,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useEffect, useMemo, useState } from "react";

import { BackofficeShell } from "@/components/BackofficeShell";
import { useStore } from "@/lib/store";
import type { Order } from "@/lib/types";

export const Route = createFileRoute("/staff/analytics")({
  component: StaffAnalytics,
});

function StaffAnalytics() {
  const { getAllOrders } = useStore();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      setLoading(true);

      try {
        const data = await getAllOrders();

        if (mounted) {
          setOrders(data);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    void load();

    return () => {
      mounted = false;
    };
  }, [getAllOrders]);

  const analytics = useMemo(() => {
    const totalSales = orders.reduce(
      (sum, order) => sum + Number(order.total || 0),
      0,
    );

    const totalItems = orders.reduce(
      (sum, order) =>
        sum +
        order.items.reduce(
          (itemSum, item) => itemSum + Number(item.quantity || 0),
          0,
        ),
      0,
    );

    const averageOrderValue =
      orders.length > 0 ? totalSales / orders.length : 0;

    const productSales = new Map<
      string,
      { name: string; quantity: number; sales: number }
    >();

    orders.forEach((order) => {
      order.items.forEach((item) => {
        const existing = productSales.get(item.plant_id);

        if (existing) {
          existing.quantity += Number(item.quantity || 0);
          existing.sales +=
            Number(item.price || 0) * Number(item.quantity || 0);
        } else {
          productSales.set(item.plant_id, {
            name: item.name,
            quantity: Number(item.quantity || 0),
            sales:
              Number(item.price || 0) * Number(item.quantity || 0),
          });
        }
      });
    });

    const topProducts = Array.from(productSales.values())
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);

    const statusCounts = new Map<string, number>();

    orders.forEach((order) => {
      statusCounts.set(
        order.status,
        (statusCounts.get(order.status) ?? 0) + 1,
      );
    });

    const dailySales = new Map<string, number>();

    orders.forEach((order) => {
      const date = new Date(order.created_at);

      if (Number.isNaN(date.getTime())) return;

      const key = date.toLocaleDateString("th-TH", {
        day: "2-digit",
        month: "2-digit",
      });

      dailySales.set(
        key,
        (dailySales.get(key) ?? 0) + Number(order.total || 0),
      );
    });

    const salesByDay = Array.from(dailySales.entries())
      .map(([date, sales]) => ({ date, sales }))
      .reverse()
      .slice(-7);

    return {
      totalSales,
      totalItems,
      averageOrderValue,
      topProducts,
      statusCounts: Array.from(statusCounts.entries()).map(
        ([status, count]) => ({ status, count }),
      ),
      salesByDay,
    };
  }, [orders]);

  const formatCurrency = (value: number) =>
    `฿${value.toLocaleString("th-TH", {
      maximumFractionDigits: 0,
    })}`;

  const maxDailySales = Math.max(
    ...analytics.salesByDay.map((item) => item.sales),
    1,
  );

  return (
    <BackofficeShell title="วิเคราะห์ข้อมูล">
      <div className="space-y-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10">
              <BarChart3 className="size-5 text-primary" />
            </div>

            <div>
              <h1 className="text-2xl font-semibold">
                วิเคราะห์ข้อมูล
              </h1>
              <p className="text-sm text-muted-foreground">
                ภาพรวมยอดขายและคำสั่งซื้อจากข้อมูลจริง
              </p>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="rounded-2xl border bg-card p-10 text-center text-muted-foreground">
            กำลังโหลดข้อมูล...
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <MetricCard
                icon={TrendingUp}
                label="ยอดขายรวม"
                value={formatCurrency(analytics.totalSales)}
              />

              <MetricCard
                icon={ClipboardList}
                label="คำสั่งซื้อ"
                value={orders.length.toLocaleString("th-TH")}
              />

              <MetricCard
                icon={Package}
                label="สินค้าที่ขาย"
                value={analytics.totalItems.toLocaleString("th-TH")}
              />

              <MetricCard
                icon={ShoppingCart}
                label="ค่าเฉลี่ยต่อคำสั่งซื้อ"
                value={formatCurrency(analytics.averageOrderValue)}
              />
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <section className="rounded-2xl border bg-card p-5">
                <div className="mb-5">
                  <h2 className="font-semibold">ยอดขายรายวัน</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    ยอดขายจากคำสั่งซื้อล่าสุดที่มีในระบบ
                  </p>
                </div>

                {analytics.salesByDay.length === 0 ? (
                  <EmptyState text="ยังไม่มีข้อมูลยอดขาย" />
                ) : (
                  <div className="h-72 w-full">
  <ResponsiveContainer width="100%" height="100%">
    <BarChart
      data={analytics.salesByDay}
      margin={{
        top: 10,
        right: 10,
        left: 0,
        bottom: 10,
      }}
    >
      <CartesianGrid strokeDasharray="3 3" vertical={false} />

      <XAxis
        dataKey="date"
        tickLine={false}
        axisLine={false}
      />

      <YAxis
        tickLine={false}
        axisLine={false}
        tickFormatter={(value) => `฿${value}`}
      />

      <Tooltip
        formatter={(value) => [
          formatCurrency(Number(value)),
          "ยอดขาย",
        ]}
      />

      <Bar
  dataKey="sales"
  name="ยอดขาย"
  fill="#166534"
  radius={[8, 8, 0, 0]}
/>
    </BarChart>
  </ResponsiveContainer>
</div>
                )}
              </section>

              <section className="rounded-2xl border bg-card p-5">
                <div className="mb-5">
                  <h2 className="font-semibold">สินค้าขายดี</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    เรียงตามจำนวนที่ขายได้
                  </p>
                </div>

                {analytics.topProducts.length === 0 ? (
                  <EmptyState text="ยังไม่มีข้อมูลสินค้า" />
                ) : (
                  <div className="space-y-3">
                    {analytics.topProducts.map((product, index) => (
                      <div
                        key={product.name}
                        className="flex items-center gap-3 rounded-xl border p-3"
                      >
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-sm font-semibold text-primary">
                          {index + 1}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">
                            {product.name}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            ขายได้ {product.quantity.toLocaleString("th-TH")} ชิ้น
                          </p>
                        </div>

                        <p className="text-sm font-medium">
                          {formatCurrency(product.sales)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>

            <section className="rounded-2xl border bg-card p-5">
              <div className="mb-5">
                <h2 className="font-semibold">สถานะคำสั่งซื้อ</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  จำนวนคำสั่งซื้อแยกตามสถานะปัจจุบัน
                </p>
              </div>

              {analytics.statusCounts.length === 0 ? (
                <EmptyState text="ยังไม่มีคำสั่งซื้อ" />
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {analytics.statusCounts.map((item) => (
                    <div
                      key={item.status}
                      className="rounded-xl border p-4"
                    >
                      <p className="text-sm text-muted-foreground">
                        {item.status}
                      </p>
                      <p className="mt-1 text-2xl font-semibold">
                        {item.count.toLocaleString("th-TH")}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </BackofficeShell>
  );
}

function MetricCard({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof TrendingUp;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border bg-card p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{label}</p>

        <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10">
          <Icon className="size-4 text-primary" />
        </div>
      </div>

      <p className="mt-3 text-2xl font-semibold">{value}</p>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
      {text}
    </div>
  );
}