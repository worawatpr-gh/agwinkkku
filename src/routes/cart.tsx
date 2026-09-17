import { createFileRoute, Link } from "@tanstack/react-router";
import { Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { EmptyState } from "@/components/States";
import { getPlant } from "@/lib/mock-data";
import { useStore } from "@/lib/store";
import { thb } from "@/lib/format";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "ตะกร้าสินค้า — Campus Green" },
      { name: "description", content: "ตรวจสอบรายการต้นไม้ในตะกร้าก่อนดำเนินการชำระเงิน" },
      { property: "og:title", content: "ตะกร้าสินค้า — Campus Green" },
      { property: "og:description", content: "ตรวจสอบรายการต้นไม้ในตะกร้าก่อนดำเนินการชำระเงิน" },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const { cart, setQty, removeFromCart, subtotal, user } = useStore();
  const shipping = subtotal > 0 ? 20 : 0;
  if (!user) {
    return (
      <div className="p-10 text-center">
        <h1 className="text-2xl font-bold">403</h1>
        <p className="mt-2 text-sm text-muted-foreground">คุณไม่มีสิทธิ์เข้าถึงหน้านี้</p>
        <p className="mt-1 text-sm text-muted-foreground">กรุณาเข้าสู่ระบบด้วยบัญชีที่มีสิทธิ์</p>
        <div className="mt-5 flex justify-center gap-3">
          <Button asChild variant="outline" className="rounded-xl">
            <Link to="/">กลับหน้าหลักของคุณ</Link>
          </Button>
          <Button asChild className="rounded-xl">
            <Link to="/login">เข้าสู่ระบบ</Link>
          </Button>
        </div>
      </div>
    );
  }
  if (cart.length === 0) {
    return (
      <div className="space-y-5">
        <h1 className="text-2xl font-bold tracking-tight">ตะกร้าสินค้า</h1>
        <EmptyState
          icon={<ShoppingCart className="size-6" />}
          title="ตะกร้าของคุณยังว่างอยู่"
          description="ลองเลือกต้นไม้ที่ถูกใจจากร้านของเราดูนะครับ"
          action={
            <Button asChild className="rounded-xl">
              <Link to="/shop">เลือกซื้อต้นไม้</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-24 lg:pb-0">
      <h1 className="text-2xl font-bold tracking-tight">ตะกร้าสินค้า</h1>

      <div className="space-y-3">
        {cart.map((item) => {
          const plant = getPlant(item.plant_id);
          if (!plant) return null;
          return (
            <div key={item.plant_id} className="card-soft flex gap-3 border border-border/60 p-3">
              <img
                src={plant.image}
                alt={plant.name}
                loading="lazy"
                width={768}
                height={768}
                className="size-20 rounded-xl object-cover"
              />
              <div className="flex flex-1 flex-col">
                <div className="flex justify-between gap-2">
                  <p className="font-semibold">{plant.name}</p>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 rounded-lg text-muted-foreground"
                        aria-label="ลบสินค้า"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent className="rounded-3xl">
                      <AlertDialogHeader>
                        <AlertDialogTitle>ลบ {plant.name} ออกจากตะกร้า?</AlertDialogTitle>
                        <AlertDialogDescription>
                          คุณสามารถเพิ่มกลับเข้ามาใหม่ได้ทุกเมื่อ
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel className="rounded-xl">ยกเลิก</AlertDialogCancel>
                        <AlertDialogAction
                          className="rounded-xl"
                          onClick={() => {
                            removeFromCart(item.plant_id);
                            toast.success("ลบสินค้าออกจากตะกร้าแล้ว");
                          }}
                        >
                          ลบสินค้า
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
                <p className="text-sm text-primary">{thb(plant.price)}</p>
                <div className="mt-auto flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-8 rounded-lg"
                    aria-label="ลดจำนวน"
                    onClick={() => setQty(item.plant_id, item.quantity - 1)}
                  >
                    <Minus className="size-4" />
                  </Button>
                  <span className="w-6 text-center font-medium">{item.quantity}</span>
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-8 rounded-lg"
                    aria-label="เพิ่มจำนวน"
                    onClick={() => setQty(item.plant_id, item.quantity + 1)}
                  >
                    <Plus className="size-4" />
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="card-soft space-y-2 border border-border/60 p-4">
        <Line label="ยอดรวมสินค้า" value={thb(subtotal)} />
        <Line label="ค่าจัดส่ง (โดยประมาณ)" value={thb(shipping)} />
        <Separator />
        <div className="flex justify-between text-base font-bold">
          <span>ยอดรวมทั้งหมด</span>
          <span className="text-primary">{thb(subtotal + shipping)}</span>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-16 z-30 border-t border-border bg-card/95 p-3 backdrop-blur lg:static lg:border-0 lg:bg-transparent lg:p-0">
        <Button asChild className="h-12 w-full rounded-xl text-base">
          <Link to="/checkout">ดำเนินการชำระเงิน</Link>
        </Button>
      </div>
    </div>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span>{value}</span>
    </div>
  );
}
