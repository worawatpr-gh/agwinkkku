import { RoleGuard } from "@/components/RoleGuard";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { EmptyState } from "@/components/States";
import { ShoppingCart } from "lucide-react";
import { useStore } from "@/lib/store";
import { thb } from "@/lib/format";

export const Route = createFileRoute("/checkout")({
head: () => ({
meta: [
{ title: "ชำระเงิน — AG winkkku" },
{
name: "description",
content:
"กรอกที่อยู่จัดส่ง เลือกวิธีชำระเงิน และยืนยันคำสั่งซื้อ",
},
{
property: "og:title",
content: "ชำระเงิน — AG winkkku",
},
{
property: "og:description",
content:
"กรอกที่อยู่จัดส่ง เลือกวิธีชำระเงิน และยืนยันคำสั่งซื้อ",
},
],
}),
component: CheckoutPage,
});

function CheckoutPage() {
return (
<RoleGuard allow={["customer"]}> <CheckoutContent /> </RoleGuard>
);
}

function CheckoutContent() {
const navigate = useNavigate();

const {
cart,
subtotal,
placeOrder,
user,
getSystemSettings,
getPlantById,
} = useStore();

const [name, setName] = useState(user?.name ?? "");
const [phone, setPhone] = useState("");
const [location, setLocation] = useState("");

const [pickupEnabled, setPickupEnabled] = useState(true);
const [deliveryEnabled, setDeliveryEnabled] = useState(true);
const [settingsLoading, setSettingsLoading] = useState(true);

const [delivery, setDelivery] =
useState<"รับที่ร้าน" | "ส่งภายในมหาวิทยาลัย">(
"รับที่ร้าน",
);

const [payment, setPayment] =
useState<"QR Payment" | "เงินสด">("QR Payment");

const [submitting, setSubmitting] = useState(false);
const [error, setError] = useState("");

/* การจัดส่งเป็นแบบจัดส่งถึงที่อยู่ผู้รับเท่านั้น */

const shipping =
delivery === "ส่งภายในมหาวิทยาลัย" ? 20 : 0;

if (cart.length === 0) {
return (
<EmptyState
icon={<ShoppingCart className="size-6" />}
title="ยังไม่มีสินค้าให้ชำระเงิน"
description="เพิ่มต้นไม้ลงตะกร้าก่อนดำเนินการชำระเงินนะครับ"
action={ <Button asChild className="rounded-xl"> <Link to="/shop">ไปที่ร้านต้นไม้</Link> </Button>
}
/>
);
}

/* =============================================================
SUBMIT ORDER
============================================================= */

const submit = async (e: React.FormEvent) => {
e.preventDefault();

if (!name.trim() || !phone.trim() || !location.trim()) {
  setError("กรุณากรอกชื่อ เบอร์โทร และที่อยู่จัดส่งให้ครบถ้วน");
  return;
}

setError("");
setSubmitting(true);

try {
  const order = await placeOrder({
    customer_name: name,
    phone,
    location,
    delivery_method: delivery,
    payment_method: payment,
  });

  toast.success("สั่งซื้อสำเร็จ 🎉");

  navigate({
    to: "/order-success/$orderId",
    params: { orderId: order.id },
  });
} catch (error) {
  console.error(
    "CHECKOUT ORDER ERROR:",
    error,
  );

  setSubmitting(false);
  setError(
    "ไม่สามารถสร้างคำสั่งซื้อได้ กรุณาลองใหม่อีกครั้ง",
  );
}

};

return ( <form onSubmit={submit} className="space-y-5"> <h1 className="text-2xl font-bold tracking-tight">
ชำระเงิน </h1>

  {/* =========================================================
      CUSTOMER INFORMATION
  ========================================================== */}

  <section className="card-soft space-y-3 border border-border/60 p-4">
    <h2 className="font-semibold">
      ข้อมูลผู้ซื้อ
    </h2>

    <Field
      label="ชื่อ-นามสกุล"
      value={name}
      onChange={setName}
      placeholder="ชื่อของคุณ"
    />

    <Field
      label="เบอร์โทร"
      value={phone}
      onChange={setPhone}
      placeholder="08X-XXX-XXXX"
    />

    <Field
      label="สถานที่รับสินค้าในมหาวิทยาลัย"
      value={location}
      onChange={setLocation}
      placeholder="เช่น หอพักหญิง อาคาร A / คณะวิทยาศาสตร์"
    />
  </section>

  {/* =========================================================
      DELIVERY
  ========================================================== */}

  <section className="card-soft space-y-3 border border-border/60 p-4">
    <h2 className="font-semibold">วิธีจัดส่ง</h2>
    <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 text-sm">
      🚚 จัดส่งถึงที่อยู่ผู้รับ
      <div className="mt-1 text-xs text-muted-foreground">
        ค่าจัดส่ง {thb(20)}
      </div>
    </div>
  </section>

  {/* =========================================================
      PAYMENT METHOD
  ========================================================== */}

  <section className="card-soft space-y-3 border border-border/60 p-4">
    <h2 className="font-semibold">
      วิธีชำระเงิน
    </h2>

    <RadioGroup
      value={payment}
      onValueChange={(v) =>
        setPayment(v as typeof payment)
      }
      className="gap-2"
    >
      <Option
        value="เก็บเงินปลายทาง"
        label="เก็บเงินปลายทาง"
        hint="ชำระเมื่อได้รับสินค้า"
      />
      <Option
        value="โอนเงิน / QR Payment"
        label="โอนเงิน / QR Payment"
        hint="ชำระล่วงหน้า"
      />
    </RadioGroup>
  </section>

  {/* =========================================================
      ORDER SUMMARY
  ========================================================== */}

  <section className="card-soft space-y-2 border border-border/60 p-4">
    <h2 className="font-semibold">
      สรุปคำสั่งซื้อ
    </h2>

    {cart.map((c) => {
      const p = getPlantById(c.plant_id);

      if (!p) return null;

      return (
        <div
          key={c.plant_id}
          className="flex justify-between text-sm"
        >
          <span className="text-muted-foreground">
            {p.name} × {c.quantity}
          </span>

          <span>
            {thb(
              p.price * c.quantity,
            )}
          </span>
        </div>
      );
    })}

    <Separator />

    <div className="flex justify-between text-sm">
      <span className="text-muted-foreground">
        ค่าจัดส่ง
      </span>

      <span>
        {thb(shipping)}
      </span>
    </div>

    <div className="flex justify-between font-bold">
      <span>ยอดรวม</span>

      <span className="text-primary">
        {thb(subtotal + shipping)}
      </span>
    </div>
  </section>

  {/* =========================================================
      ERROR
  ========================================================== */}

  {error && (
    <p className="rounded-2xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
      {error}
    </p>
  )}

  {/* =========================================================
      SUBMIT
  ========================================================== */}

  <Button
    type="submit"
    disabled={submitting}
    className="h-12 w-full rounded-xl text-base"
  >
    {submitting
      ? "กำลังยืนยัน…"
      : "ยืนยันคำสั่งซื้อ"}
  </Button>
</form>

);
}

/* ===============================================================
INPUT FIELD
================================================================ */

function Field({
label,
value,
onChange,
placeholder,
}: {
label: string;
value: string;
onChange: (v: string) => void;
placeholder: string;
}) {
return ( <div className="space-y-1.5"> <Label className="text-xs text-muted-foreground">
{label} </Label>

  <Input
    value={value}
    onChange={(e) =>
      onChange(e.target.value)
    }
    placeholder={placeholder}
    className="h-11 rounded-xl"
  />
</div>

);
}

/* ===============================================================
DELIVERY / PAYMENT OPTION
================================================================ */

function Option({
value,
label,
hint,
}: {
value: string;
label: string;
hint: string;
}) {
return ( <Label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-border p-3 has-[button[data-state=checked]]:border-primary has-[button[data-state=checked]]:bg-secondary/50"> <RadioGroupItem value={value} />

  <span className="flex-1 text-sm font-medium">
    {label}
  </span>

  <span className="text-xs text-muted-foreground">
    {hint}
  </span>
</Label>

);
}
