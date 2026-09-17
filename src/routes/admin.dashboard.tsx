import { createFileRoute } from "@tanstack/react-router";
import { useStore } from "@/lib/store";
import { BackofficeShell } from "@/components/BackofficeShell";

export const Route = createFileRoute("/admin/dashboard")({
  component: AdminDashboardPage,
});

function AdminDashboardPage() {
  const { users, plants, orders } = useStore();

  const totalUsers = users.length;

  const totalStaff = users.filter(
    (user) => user.role === "staff",
  ).length;

  const suspendedUsers = users.filter(
    (user) => user.status === "ระงับ",
  ).length;

  const activePlants = plants.filter(
    (plant) => !plant.archived,
  );

  const lowStockPlants = activePlants.filter(
    (plant) => plant.stock <= 5,
  );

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

  const orderStatuses = [
    "รอชำระเงิน",
    "ชำระเงินแล้ว",
    "กำลังเตรียมสินค้า",
    "พร้อมรับ",
    "สำเร็จ",
    "ยกเลิก",
  ] as const;

  const topPlants = [...activePlants]
    .sort((a, b) => b.sold - a.sold)
    .slice(0, 5);

  return (
    <BackofficeShell
      title="แดชบอร์ด"
      description="ภาพรวมการจัดการระบบ Campus Green"
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">
            ภาพรวมระบบ
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            ข้อมูลสำคัญสำหรับผู้ดูแลระบบ
          </p>
        </div>

        {/* KPI */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border bg-card p-5 shadow-sm">
            <p className="text-sm text-muted-foreground">
              ผู้ใช้ทั้งหมด
            </p>

            <p className="mt-2 text-3xl font-bold">
              {totalUsers.toLocaleString()}
            </p>

            <p className="mt-1 text-xs text-muted-foreground">
              บัญชีผู้ใช้งาน
            </p>
          </div>

          <div className="rounded-2xl border bg-card p-5 shadow-sm">
            <p className="text-sm text-muted-foreground">
              พนักงาน
            </p>

            <p className="mt-2 text-3xl font-bold">
              {totalStaff.toLocaleString()}
            </p>

            <p className="mt-1 text-xs text-muted-foreground">
              Staff ในระบบ
            </p>
          </div>

          <div className="rounded-2xl border bg-card p-5 shadow-sm">
            <p className="text-sm text-muted-foreground">
              สินค้า
            </p>

            <p className="mt-2 text-3xl font-bold">
              {activePlants.length.toLocaleString()}
            </p>

            <p className="mt-1 text-xs text-muted-foreground">
              สินค้าที่เปิดขาย
            </p>
          </div>

          <div className="rounded-2xl border bg-card p-5 shadow-sm">
            <p className="text-sm text-muted-foreground">
              คำสั่งซื้อ
            </p>

            <p className="mt-2 text-3xl font-bold">
              {totalOrders.toLocaleString()}
            </p>

            <p className="mt-1 text-xs text-muted-foreground">
              คำสั่งซื้อทั้งหมด
            </p>
          </div>
        </div>

        {/* Sales + Order summary */}
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border bg-card p-5 shadow-sm">
            <h2 className="text-lg font-semibold">
              ยอดขายรวม
            </h2>

            <p className="mt-3 text-4xl font-bold">
              ฿{totalSales.toLocaleString()}
            </p>

            <p className="mt-2 text-sm text-muted-foreground">
              ไม่รวมคำสั่งซื้อที่ยกเลิก
            </p>

            <div className="mt-6 grid grid-cols-2 gap-4">
              <div className="rounded-xl bg-muted/50 p-4">
                <p className="text-sm text-muted-foreground">
                  รอดำเนินการ
                </p>

                <p className="mt-1 text-2xl font-bold">
                  {pendingOrders.toLocaleString()}
                </p>

                <p className="text-xs text-muted-foreground">
                  คำสั่งซื้อ
                </p>
              </div>

              <div className="rounded-xl bg-muted/50 p-4">
                <p className="text-sm text-muted-foreground">
                  สำเร็จแล้ว
                </p>

                <p className="mt-1 text-2xl font-bold">
                  {completedOrders.toLocaleString()}
                </p>

                <p className="text-xs text-muted-foreground">
                  คำสั่งซื้อ
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border bg-card p-5 shadow-sm">
            <h2 className="text-lg font-semibold">
              สถานะคำสั่งซื้อ
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              ภาพรวมสถานะ Order ในระบบ
            </p>

            <div className="mt-5 space-y-3">
              {orderStatuses.map((status) => {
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
        </div>

        {/* Top products */}
        <div className="rounded-2xl border bg-card p-5 shadow-sm">
          <div>
            <h2 className="text-lg font-semibold">
              สินค้าขายดี
            </h2>

            <p className="text-sm text-muted-foreground">
              จัดอันดับจากจำนวนสินค้าที่ขายได้
            </p>
          </div>

          {topPlants.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
              ยังไม่มีข้อมูลสินค้า
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {topPlants.map((plant, index) => (
                <div
                  key={plant.id}
                  className="flex items-center justify-between rounded-xl border p-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-sm font-bold">
                      {index + 1}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate font-semibold">
                        {plant.name}
                      </p>

                      <p className="text-xs text-muted-foreground">
                        ฿{plant.price.toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="font-semibold">
                      {plant.sold.toLocaleString()}
                    </p>

                    <p className="text-xs text-muted-foreground">
                      ขายแล้ว
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* System alerts */}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border bg-card p-5 shadow-sm">
            <h2 className="text-lg font-semibold">
              สินค้าที่ต้องติดตาม
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              สินค้าที่มีจำนวนคงเหลือน้อย
            </p>

            {lowStockPlants.length === 0 ? (
              <div className="mt-5 rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                ยังไม่มีสินค้าที่ต้องติดตาม
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {lowStockPlants.slice(0, 5).map((plant) => (
                  <div
                    key={plant.id}
                    className="flex items-center justify-between rounded-xl border p-3"
                  >
                    <span className="truncate text-sm font-medium">
                      {plant.name}
                    </span>

                    <span className="ml-3 shrink-0 text-sm font-semibold">
                      เหลือ {plant.stock}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border bg-card p-5 shadow-sm">
            <h2 className="text-lg font-semibold">
              บัญชีที่ต้องติดตาม
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              บัญชีผู้ใช้ที่ถูกระงับ
            </p>

            <div className="mt-5 rounded-xl border p-5">
              <p className="text-3xl font-bold">
                {suspendedUsers.toLocaleString()}
              </p>

              <p className="mt-1 text-sm text-muted-foreground">
                บัญชีที่ถูกระงับ
              </p>
            </div>
          </div>
        </div>
      </div>
    </BackofficeShell>
  );
}