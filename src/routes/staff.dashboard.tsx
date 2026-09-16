import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BackofficeShell } from "@/components/BackofficeShell";
import { useStore } from "@/lib/store";
import type { Order } from "@/lib/types";

export const Route = createFileRoute("/staff/dashboard")({
  component: StaffDashboardPage,
});

function StaffDashboardPage() {
  const { getAllOrders } = useStore();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getAllOrders();
      setOrders(data);
    } catch (err) {
      console.error("STAFF DASHBOARD LOAD ERROR:", err);
      setError("ไม่สามารถโหลดข้อมูลแดชบอร์ดได้");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDashboard();
  }, []);

  const totalOrders = orders.length;

  const totalSales = orders
    .filter((order) => order.status !== "ยกเลิก")
    .reduce((sum, order) => sum + order.total, 0);

  const pendingOrders = orders.filter(
    (order) =>
      order.status !== "สำเร็จ" &&
      order.status !== "ยกเลิก",
  ).length;

  const completedOrders = orders.filter(
    (order) => order.status === "สำเร็จ",
  ).length;

  const recentOrders = orders.slice(0, 5);

  return (
    <BackofficeShell title="แดชบอร์ด">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">
            แดชบอร์ด
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            ภาพรวมการขายและคำสั่งซื้อของร้าน
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl border bg-card p-8 text-center text-muted-foreground">
            กำลังโหลดข้อมูล...
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border bg-card p-5 shadow-sm">
                <p className="text-sm text-muted-foreground">
                  คำสั่งซื้อทั้งหมด
                </p>

                <p className="mt-2 text-3xl font-bold">
                  {totalOrders.toLocaleString()}
                </p>

                <p className="mt-1 text-xs text-muted-foreground">
                  รายการ
                </p>
              </div>

              <div className="rounded-2xl border bg-card p-5 shadow-sm">
                <p className="text-sm text-muted-foreground">
                  ยอดขายรวม
                </p>

                <p className="mt-2 text-3xl font-bold">
                  ฿{totalSales.toLocaleString()}
                </p>

                <p className="mt-1 text-xs text-muted-foreground">
                  ไม่รวมคำสั่งซื้อที่ยกเลิก
                </p>
              </div>

              <div className="rounded-2xl border bg-card p-5 shadow-sm">
                <p className="text-sm text-muted-foreground">
                  รอดำเนินการ
                </p>

                <p className="mt-2 text-3xl font-bold">
                  {pendingOrders.toLocaleString()}
                </p>

                <p className="mt-1 text-xs text-muted-foreground">
                  คำสั่งซื้อ
                </p>
              </div>

              <div className="rounded-2xl border bg-card p-5 shadow-sm">
                <p className="text-sm text-muted-foreground">
                  สำเร็จแล้ว
                </p>

                <p className="mt-2 text-3xl font-bold">
                  {completedOrders.toLocaleString()}
                </p>

                <p className="mt-1 text-xs text-muted-foreground">
                  คำสั่งซื้อ
                </p>
              </div>
            </div>

            <div className="rounded-2xl border bg-card p-5 shadow-sm">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-lg font-semibold">
                    คำสั่งซื้อล่าสุด
                  </h2>

                  <p className="text-sm text-muted-foreground">
                    รายการคำสั่งซื้อที่เข้ามาล่าสุด
                  </p>
                </div>
              </div>

              {recentOrders.length === 0 ? (
                <div className="mt-6 rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
                  ยังไม่มีคำสั่งซื้อ
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {recentOrders.map((order) => (
                    <div
                      key={order.id}
                      className="flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <p className="font-semibold">
                          #{order.id}
                        </p>

                        <p className="mt-1 text-sm text-muted-foreground">
                          {order.customer_name}
                        </p>
                      </div>

                      <div className="flex items-center gap-4 sm:text-right">
                        <div>
                          <p className="font-semibold">
                            ฿{order.total.toLocaleString()}
                          </p>

                          <p className="text-xs text-muted-foreground">
                            {order.delivery_method}
                          </p>
                        </div>

                        <span className="rounded-full border px-3 py-1 text-xs font-medium">
                          {order.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border bg-card p-5 shadow-sm">
                <h2 className="text-lg font-semibold">
                  สถานะคำสั่งซื้อ
                </h2>

                <div className="mt-4 space-y-3">
                  {(
                    [
                      "รอชำระเงิน",
                      "ชำระเงินแล้ว",
                      "กำลังเตรียมสินค้า",
                      "พร้อมรับ",
                      "สำเร็จ",
                      "ยกเลิก",
                    ] as const
                  ).map((status) => {
                    const count = orders.filter(
                      (order) => order.status === status,
                    ).length;

                    return (
                      <div
                        key={status}
                        className="flex items-center justify-between text-sm"
                      >
                        <span>{status}</span>

                        <span className="font-semibold">
                          {count.toLocaleString()}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl border bg-card p-5 shadow-sm">
                <h2 className="text-lg font-semibold">
                  สรุปการจัดส่ง
                </h2>

                <div className="mt-4 space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span>รับที่ร้าน</span>

                    <span className="font-semibold">
                      {orders
                        .filter(
                          (order) =>
                            order.delivery_method ===
                            "รับที่ร้าน",
                        )
                        .length.toLocaleString()}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <span>
                      ส่งภายในมหาวิทยาลัย
                    </span>

                    <span className="font-semibold">
                      {orders
                        .filter(
                          (order) =>
                            order.delivery_method ===
                            "ส่งภายในมหาวิทยาลัย",
                        )
                        .length.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </BackofficeShell>
  );
}