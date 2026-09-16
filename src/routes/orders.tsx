import { RoleGuard } from "@/components/RoleGuard";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Package, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import {
Dialog,
DialogContent,
DialogHeader,
DialogTitle,
DialogTrigger,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/States";
import { useStore } from "@/lib/store";
import { thb, thaiDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/orders")({
head: () => ({
meta: [
{
title: "คำสั่งซื้อของฉัน — Campus Green",
},
{
name: "description",
content:
"ดูประวัติคำสั่งซื้อต้นไม้ สถานะการจัดเตรียม และเขียนรีวิวสินค้าที่ได้รับแล้ว",
},
{
property: "og:title",
content:
"คำสั่งซื้อของฉัน — Campus Green",
},
{
property: "og:description",
content:
"ประวัติคำสั่งซื้อ สถานะ และการรีวิวต้นไม้ที่คุณซื้อ",
},
],
}),

component: OrdersPage,
});

function OrdersPage() {
return (
<RoleGuard allow={["customer"]}>
<OrdersContent />
</RoleGuard>
);
}

function OrdersContent() {
const { orders } = useStore();

if (orders.length === 0) {
return (
<EmptyState
icon={<Package className="size-6" />}
title="ยังไม่มีคำสั่งซื้อ"
description="เมื่อคุณสั่งซื้อต้นไม้ ประวัติคำสั่งซื้อจะแสดงที่นี่"
action={
<Button asChild className="rounded-xl" >
<Link to="/shop">
ไปที่ร้านต้นไม้
</Link>
</Button>
}
/>
);
}

return (
<div className="space-y-4">
<h1 className="text-2xl font-bold tracking-tight">
คำสั่งซื้อของฉัน
</h1>
  {orders.map((o) => (
    <section
      key={o.id}
      className="card-soft space-y-3 border border-border/60 p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="font-semibold">
            {o.id}
          </p>

          <p className="text-xs text-muted-foreground">
            {thaiDate(o.created_at)}
          </p>
        </div>

        <Badge
          variant="secondary"
          className={cn(
            o.status === "ยกเลิก" &&
              "bg-destructive/10 text-destructive",
          )}
        >
          {o.status}
        </Badge>
      </div>

      <Separator />

      {o.items.map((i) => (
        <div
          key={i.plant_id}
          className="flex items-center gap-3"
        >
          <img
            src={i.image}
            alt={i.name}
            loading="lazy"
            className="size-14 rounded-xl object-cover"
          />

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">
              {i.name}
            </p>

            <p className="text-xs text-muted-foreground">
              {thb(i.price)} ×{" "}
              {i.quantity}
            </p>
          </div>

          {o.status === "สำเร็จ" && (
            <ReviewDialog
              orderId={o.id}
              plantId={i.plant_id}
              name={i.name}
            />
          )}
        </div>
      ))}

      <Separator />

      <div className="flex justify-between font-bold">
        <span>ยอดรวม</span>

        <span className="text-primary">
          {thb(o.total)}
        </span>
      </div>
    </section>
  ))}
</div>
);
}

function ReviewDialog({
orderId,
plantId,
name,
}: {
orderId: string;
plantId: string;
name: string;
}) {
const {
addReview,
reviews,
} = useStore();

const [open, setOpen] =
useState(false);

const [rating, setRating] =
useState(5);

const [comment, setComment] =
useState("");

const [image, setImage] =
useState("");

const reviewed = reviews.some(
(r) =>
r.order_id === orderId &&
r.plant_id === plantId,
);

if (reviewed) {
return (
<span className="shrink-0 text-xs text-muted-foreground">
รีวิวแล้ว
</span>
);
}

return (
<Dialog open={open} onOpenChange={setOpen} >
<DialogTrigger asChild>
<Button variant="outline" size="sm" className="shrink-0 rounded-xl" >
รีวิว
</Button>
</DialogTrigger>
  <DialogContent className="rounded-3xl">
    <DialogHeader>
      <DialogTitle>
        รีวิว {name}
      </DialogTitle>
    </DialogHeader>

    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map(
        (n) => (
          <button
            key={n}
            type="button"
            onClick={() =>
              setRating(n)
            }
            aria-label={`ให้ ${n} ดาว`}
          >
            <Star
              className={cn(
                "size-7",
                n <= rating
                  ? "fill-warning text-warning"
                  : "text-muted-foreground",
              )}
            />
          </button>
        ),
      )}
    </div>

    <Textarea
      value={comment}
      onChange={(e) =>
        setComment(
          e.target.value,
        )
      }
      placeholder="เล่าประสบการณ์การเลี้ยงต้นไม้ต้นนี้…"
      className="rounded-2xl"
    />

    <input
      type="file"
      accept="image/*"
      className="text-sm"
      onChange={(e) => {
        const f =
          e.target.files?.[0];

        if (f) {
          setImage(
            URL.createObjectURL(f),
          );
        }
      }}
    />

    {image && (
      <img
        src={image}
        alt="รูปรีวิว"
        className="max-h-40 rounded-2xl object-cover"
      />
    )}

    <Button
      className="rounded-xl"
      onClick={async () => {
        try {
          await addReview(
            image
              ? {
                  plant_id:
                    plantId,
                  order_id:
                    orderId,
                  rating,
                  comment,
                  image,
                }
              : {
                  plant_id:
                    plantId,
                  order_id:
                    orderId,
                  rating,
                  comment,
                },
          );

          toast.success(
            "ขอบคุณสำหรับรีวิว 🌟",
          );

          setOpen(false);
        } catch (error) {
          console.error(
            "SUBMIT REVIEW ERROR:",
            error,
          );

          toast.error(
            "ไม่สามารถบันทึกรีวิวได้",
          );
        }
      }}
    >
      ส่งรีวิว
    </Button>
  </DialogContent>
</Dialog>
);
}