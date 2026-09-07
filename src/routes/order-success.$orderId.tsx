import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useStore } from "@/lib/store";
import { thb } from "@/lib/format";

export const Route = createFileRoute("/order-success/$orderId")({
  head: () => ({
    meta: [
      { title: "สั่งซื้อสำเร็จ — Campus Green" },
      { name: "description", content: "ยืนยันคำสั่งซื้อต้นไม้ของคุณเรียบร้อยแล้ว พร้อมหมายเลขคำสั่งซื้อ" },
      { property: "og:title", content: "สั่งซื้อสำเร็จ — Campus Green" },
      { property: "og:description", content: "ยืนยันคำสั่งซื้อต้นไม้ของคุณเรียบร้อยแล้ว" },
    ],
  }),
  component: OrderSuccessPage,
});

function OrderSuccessPage() {
  const { orderId } = Route.useParams();
  const { orders } = useStore();
  const order = orders.find((o) => o.id === orderId);

  return (
    <div className="mx-auto max-w-md space-y-5 py-8 text-center">
      <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-secondary text-primary">
        <CheckCircle2 className="size-8" />
      </span>
      <div>
        <h1 className="text-2xl font-bold tracking-tight">สั่งซื้อสำเร็จ 🎉</h1>
        <p className="mt-1 text-sm text-muted-foreground">ขอบคุณที่อุดหนุนต้นไม้จาก Campus Green</p>
      </div>

      <div className="card-soft space-y-2 border border-border/60 p-4 text-left">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">หมายเลขคำสั่งซื้อ</span>
          <span className="font-semibold">{orderId}</span>
        </div>
        {order && (
          <>
            <Separator />
            {order.items.map((i) => (
              <div key={i.plant_id} className="flex justify-between text-sm">
                <span className="text-muted-foreground">
                  {i.name} × {i.quantity}
                </span>
                <span>{thb(i.price * i.quantity)}</span>
              </div>
            ))}
            <Separator />
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">สถานะ</span>
              <span>{order.status}</span>
            </div>
            <div className="flex justify-between font-bold">
              <span>ยอดรวม</span>
              <span className="text-primary">{thb(order.total)}</span>
            </div>
          </>
        )}
      </div>

      <div className="flex gap-2">
        <Button asChild variant="outline" className="flex-1 rounded-xl">
          <Link to="/orders">ดูคำสั่งซื้อ</Link>
        </Button>
        <Button asChild className="flex-1 rounded-xl">
          <Link to="/shop">เลือกซื้อต่อ</Link>
        </Button>
      </div>
    </div>
  );
}
