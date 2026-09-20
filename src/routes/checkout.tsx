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
import { getPlant } from "@/lib/mock-data";
import { useStore } from "@/lib/store";
import { thb } from "@/lib/format";

export const Route = createFileRoute("/checkout")({
head: () => ({
meta: [
{ title: "ชำระเงิน — Campus Green" },
{
name: "description",
content:
"กรอกข้อมูลผู้ซื้อ เลือกวิธีรับสินค้าและชำระเงินภายในมหาวิทยาลัย",
},
{
property: "og:title",
content: "ชำระเงิน — Campus Green",
},
{
property: "og:description",
content:
"กรอกข้อมูลผู้ซื้อ เลือกวิธีรับสินค้าและชำระเงินภายในมหาวิทยาลัย",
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

/* =============================================================
LOAD ORDER SETTINGS
============================================================= */

useEffect(() => {
let mounted = true;

const loadSettings = async () => {
  try {
    const settings = await getSystemSettings();

    if (!mounted) return;

    if (settings) {
      setPickupEnabled(settings.pickupEnabled);
      setDeliveryEnabled(settings.deliveryEnabled);

      /*
       * เลือกวิธีรับสินค้าเริ่มต้นตามที่ Admin เปิดใช้งาน
       */
      if (
        settings.pickupEnabled &&
        !settings.deliveryEnabled
      ) {
        setDelivery("รับที่ร้าน");
      } else if (
        !settings.pickupEnabled &&
        settings.deliveryEnabled
      ) {
        setDelivery("ส่งภายในมหาวิทยาลัย");
      }
    }
  } catch (error) {
    console.error(
      "CHECKOUT SETTINGS LOAD ERROR:",
      error,
    );
  } finally {
    if (mounted) {
      setSettingsLoading(false);
    }
  }
};

void loadSettings();

return () => {
  mounted = false;
};

}, []);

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

const submit = (e: React.FormEvent) => {
e.preventDefault();

if (!name.trim() || !phone.trim() || !location.trim()) {
  setError(
    "กรุณากรอกชื่อ เบอร์โทร และสถานที่รับสินค้าให้ครบถ้วน",
  );
  return;
}

if (!pickupEnabled && !deliveryEnabled) {
  setError(
    "ขณะนี้ร้านยังไม่เปิดช่องทางรับสินค้า กรุณาติดต่อผู้ดูแลระบบ",
  );
  return;
}

if (
  delivery === "รับที่ร้าน" &&
  !pickupEnabled
) {
  setError(
    "ขณะนี้ร้านไม่เปิดให้รับสินค้าที่ร้าน",
  );
  return;
}

if (
  delivery === "ส่งภายในมหาวิทยาลัย" &&
  !deliveryEnabled
) {
  setError(
    "ขณะนี้ร้านไม่เปิดให้จัดส่งภายในมหาวิทยาลัย",
  );
  return;
}

setError("");
setSubmitting(true);

setTimeout(async () => {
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
}, 700);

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
      DELIVERY METHOD
  ========================================================== */}

  <section className="card-soft space-y-3 border border-border/60 p-4">
    <h2 className="font-semibold">
      วิธีรับสินค้า
    </h2>

    {settingsLoading ? (
      <div className="rounded-xl bg-muted px-4 py-3 text-sm text-muted-foreground">
        กำลังตรวจสอบช่องทางรับสินค้า...
      </div>
    ) : !pickupEnabled && !deliveryEnabled ? (
      <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
        ขณะนี้ร้านยังไม่เปิดช่องทางรับสินค้า
      </div>
    ) : (
      <RadioGroup
        value={delivery}
        onValueChange={(v) =>
          setDelivery(
            v as typeof delivery,
          )
        }
        className="gap-2"
      >
        {pickupEnabled && (
          <Option
            value="รับที่ร้าน"
            label="รับที่ร้าน"
            hint="ฟรี"
          />
        )}

        {deliveryEnabled && (
          <Option
            value="ส่งภายในมหาวิทยาลัย"
            label="ส่งภายในมหาวิทยาลัย"
            hint="+20 ฿"
          />
        )}
      </RadioGroup>
    )}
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
        setPayment(
          v as typeof payment,
        )
      }
      className="gap-2"
    >
      <Option
        value="QR Payment"
        label="QR Payment"
        hint="สแกนจ่ายทันที"
      />

      <Option
        value="เงินสด"
        label="เงินสด"
        hint="ชำระตอนรับสินค้า"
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
      const p = getPlant(c.plant_id);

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
    disabled={
      submitting ||
      settingsLoading ||
      (!pickupEnabled && !deliveryEnabled)
    }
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
