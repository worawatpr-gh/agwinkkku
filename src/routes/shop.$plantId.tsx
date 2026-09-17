import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, Droplets, QrCode, Ruler, Star, Sun } from "lucide-react";
import { toast } from "sonner";
import { QRCodeSVG } from "qrcode.react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { DifficultyBadge } from "@/components/PlantCard";
import { ErrorState } from "@/components/States";
import { getPlant } from "@/lib/mock-data";
import { useStore } from "@/lib/store";
import { thb, thaiDate } from "@/lib/format";

export const Route = createFileRoute("/shop/$plantId")({
  loader: ({ params }) => {
    const plant = getPlant(params.plantId);
    if (!plant) throw notFound();
    return { plant };
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return {
        meta: [{ title: "ไม่พบต้นไม้ — Campus Green" }, { name: "robots", content: "noindex" }],
      };
    }
    const { plant } = loaderData;
    return {
      meta: [
        { title: `${plant.name} — Campus Green` },
        { name: "description", content: plant.description },
        { property: "og:title", content: `${plant.name} ${thb(plant.price)} — Campus Green` },
        { property: "og:description", content: plant.description },
      ],
    };
  },
  errorComponent: () => <ErrorState message="โหลดข้อมูลต้นไม้ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" />,
  notFoundComponent: () => <ErrorState message="ไม่พบต้นไม้ที่คุณกำลังหา" />,
  component: PlantDetail,
});

function PlantDetail() {
  const { plant } = Route.useLoaderData();
  const { addToCart, reviews, userPlants, user } = useStore();
  const plantReviews = reviews.filter((r) => r.plant_id === plant.id);
  const myPlant = userPlants.find((up) => up.plant_id === plant.id);
  const careUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}${myPlant ? `/my-plants/${myPlant.id}` : `/shop/${plant.id}`}`
      : "";

  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      <Button asChild variant="ghost" size="sm" className="-ml-2 rounded-xl">
        <Link to="/shop">
          <ArrowLeft className="size-4" /> กลับไปที่ร้าน
        </Link>
      </Button>

      <div className="overflow-hidden rounded-3xl bg-muted">
        <img
          src={plant.image}
          alt={plant.name}
          width={768}
          height={768}
          className="size-full object-cover"
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{plant.name}</h1>
            <p className="text-sm italic text-muted-foreground">{plant.scientific_name}</p>
          </div>
          <span className="text-2xl font-bold text-primary">{thb(plant.price)}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="flex items-center gap-1">
            <Star className="size-4 fill-[var(--warning)] text-[var(--warning)]" />
            <b>{plant.rating}</b>
            <span className="text-muted-foreground">({plant.review_count} รีวิว)</span>
          </span>
          <DifficultyBadge level={plant.difficulty} />
          {plant.stock < 5 && (
            <Badge variant="outline" className="rounded-full text-destructive">
              เหลือ {plant.stock} ต้น
            </Badge>
          )}
        </div>
        <p className="text-sm leading-relaxed text-muted-foreground">{plant.description}</p>
      </div>

      <section className="card-soft grid grid-cols-2 gap-3 border border-border/60 p-4">
        <Info icon={<Sun className="size-4" />} label="แสง" value={`${plant.light} ☀️`} />
        <Info
          icon={<Droplets className="size-4" />}
          label="การรดน้ำ"
          value={`${plant.watering_label} 💧`}
        />
        <Info icon={<span>🌱</span>} label="ความยาก" value={plant.difficulty} />
        <Info icon={<Ruler className="size-4" />} label="ขนาด" value={plant.size} />
      </section>

      <section>
        <h2 className="mb-2 text-lg font-bold tracking-tight">คู่มือการดูแล</h2>
        <Accordion type="single" collapsible className="card-soft border border-border/60 px-4">
          <Row label="การรดน้ำ" value={plant.care.watering} />
          <Row label="แสง" value={plant.care.light} />
          <Row label="ดิน" value={plant.care.soil} />
          <Row label="ปุ๋ย" value={plant.care.fertilizer} />
          <Row label="อุณหภูมิ" value={plant.care.temperature} />
        </Accordion>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-bold tracking-tight">รีวิวจากผู้ซื้อ</h2>
        {plantReviews.length === 0 ? (
          <p className="text-sm text-muted-foreground">ยังไม่มีรีวิวสำหรับต้นไม้นี้</p>
        ) : (
          <div className="space-y-3">
            {plantReviews.map((r) => (
              <div key={r.id} className="card-soft border border-border/60 p-3">
                <div className="flex items-center justify-between">
                  <span className="font-medium">{r.author}</span>
                  <span className="text-xs text-muted-foreground">{thaiDate(r.created_at)}</span>
                </div>
                <div className="my-1 flex gap-0.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={
                        i < r.rating
                          ? "size-4 fill-[var(--warning)] text-[var(--warning)]"
                          : "size-4 text-muted-foreground/40"
                      }
                    />
                  ))}
                </div>
                <p className="text-sm text-muted-foreground">{r.comment}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="fixed inset-x-0 bottom-16 z-30 flex gap-2 border-t border-border bg-card/95 p-3 backdrop-blur lg:static lg:border-0 lg:bg-transparent lg:p-0">
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="outline" className="rounded-xl">
              <QrCode className="size-4" /> ดูแลต้นไม้นี้ด้วย QR
            </Button>
          </DialogTrigger>
          <DialogContent className="rounded-3xl">
            <DialogHeader>
              <DialogTitle>QR สำหรับ {plant.name}</DialogTitle>
            </DialogHeader>
            <div className="flex flex-col items-center gap-3 pb-2">
              <div className="rounded-2xl bg-card p-4">
                <QRCodeSVG value={careUrl || plant.id} size={180} />
              </div>
              <p className="text-center text-sm text-muted-foreground">
                สแกนเพื่อเปิดหน้าดูแลต้นไม้ต้นนี้
                {!myPlant && " (จะพร้อมใช้งานเต็มรูปแบบเมื่อคุณมีต้นไม้ต้นนี้ในระบบ)"}
              </p>
            </div>
          </DialogContent>
        </Dialog>
        <Button
          className="flex-1 rounded-xl"
          onClick={() => {
            if (!user) {
              window.location.href = "/login";
              return;
            }

            addToCart(plant.id);
            toast.success(`เพิ่ม ${plant.name} ลงตะกร้าแล้ว`);
          }}
        >
          เพิ่มลงตะกร้า
        </Button>
      </div>
    </div>
  );
}

function Info({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-muted/60 p-3">
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        {icon} {label}
      </p>
      <p className="mt-0.5 text-sm font-semibold">{value}</p>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <AccordionItem value={label}>
      <AccordionTrigger className="text-sm font-semibold">{label}</AccordionTrigger>
      <AccordionContent className="text-sm text-muted-foreground">{value}</AccordionContent>
    </AccordionItem>
  );
}
