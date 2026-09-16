import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BackofficeShell } from "@/components/BackofficeShell";
import { useStore } from "@/lib/store";
import type { Order, OrderStatus } from "@/lib/types";

export const Route = createFileRoute("/staff/orders")({
  component: StaffOrdersPage,
});

const ORDER_STATUSES: OrderStatus[] = [
  "รอชำระเงิน",
  "ชำระเงินแล้ว",
  "กำลังเตรียมสินค้า",
  "พร้อมรับ",
  "สำเร็จ",
  "ยกเลิก",
];

function StaffOrdersPage() {
  const {
    getAllOrders,
    updateOrderStatus,
  } = useStore();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOrders = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getAllOrders();

      setOrders(data);
    } catch (err) {
      console.error("STAFF ORDERS LOAD ERROR:", err);
      setError("ไม่สามารถโหลดคำสั่งซื้อได้");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOrders();
  }, []);

  const handleStatusChange = async (
    orderId: string,
    status: OrderStatus,
  ) => {
    try {
      await updateOrderStatus(orderId, status);

      setOrders((current) =>
        current.map((order) =>
          order.id === orderId
            ? { ...order, status }
            : order,
        ),
      );
    } catch (err) {
      console.error("STAFF ORDER STATUS ERROR:", err);
      setError("ไม่สามารถเปลี่ยนสถานะคำสั่งซื้อได้");
    }
  };

  return (
    <BackofficeShell title="จัดการคำสั่งซื้อ">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">
            คำสั่งซื้อ
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            ตรวจสอบและจัดการคำสั่งซื้อของลูกค้า
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl border bg-card p-8 text-center text-muted-foreground">
            กำลังโหลดคำสั่งซื้อ...
          </div>
        ) : orders.length === 0 ? (
          <div className="rounded-2xl border bg-card p-8 text-center text-muted-foreground">
            ยังไม่มีคำสั่งซื้อ
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div
                key={order.id}
                className="rounded-2xl border bg-card p-5 shadow-sm"
              >
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div>
                    <p className="font-semibold">
                      #{order.id}
                    </p>

                    <p className="mt-1 text-sm text-muted-foreground">
                      {order.customer_name}
                    </p>

                    <p className="text-sm text-muted-foreground">
                      {order.phone}
                    </p>

                    <p className="text-sm text-muted-foreground">
                      {order.location}
                    </p>
                  </div>

                  <div className="text-left md:text-right">
                    <p className="text-lg font-bold">
                      ฿{order.total.toLocaleString()}
                    </p>

                    <p className="text-sm text-muted-foreground">
                      {order.delivery_method}
                    </p>

                    <p className="text-sm text-muted-foreground">
                      {order.payment_method}
                    </p>
                  </div>
                </div>

                <div className="mt-4 border-t pt-4">
                  <p className="mb-2 text-sm font-medium">
                    รายการสินค้า
                  </p>

                  <div className="space-y-2">
                    {order.items.map((item) => (
                      <div
                        key={`${order.id}-${item.plant_id}`}
                        className="flex items-center justify-between gap-4 text-sm"
                      >
                        <span>
                          {item.name} × {item.quantity}
                        </span>

                        <span className="font-medium">
                          ฿
                          {(
                            item.price *
                            item.quantity
                          ).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-4 flex flex-col gap-2 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <span className="text-sm font-medium">
                    สถานะคำสั่งซื้อ
                  </span>

                  <select
                    value={order.status}
                    onChange={(e) =>
                      void handleStatusChange(
                        order.id,
                        e.target.value as OrderStatus,
                      )
                    }
                    className="rounded-xl border bg-background px-3 py-2 text-sm"
                  >
                    {ORDER_STATUSES.map((status) => (
                      <option
                        key={status}
                        value={status}
                      >
                        {status}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </BackofficeShell>
  );
}