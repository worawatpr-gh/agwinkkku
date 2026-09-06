import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Bell, Droplets, Leaf, Search, Sparkles } from "lucide-react";
import { toast } from "sonner";
import banner from "@/assets/banner.jpg";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PlantCard } from "@/components/PlantCard";
import { EmptyState, LoadingGrid, SectionTitle } from "@/components/States";
import { plants, getPlant } from "@/lib/mock-data";
import { useStore } from "@/lib/store";
import { TODAY, dueLabel } from "@/lib/format";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Campus Green — ร้านต้นไม้สำหรับนักศึกษา" },
      {
        name: "description",
        content:
          "เลือกซื้อต้นไม้ ดูแลต้นไม้ในหอพัก และวิเคราะห์สุขภาพต้นไม้ด้วย AI ที่ร้าน Campus Green ในมหาวิทยาลัย",
      },
      { property: "og:title", content: "Campus Green — ร้านต้นไม้สำหรับนักศึกษา" },
      {
        property: "og:description",
        content: "เปลี่ยนห้องธรรมดาให้เป็นพื้นที่สีเขียว พร้อมระบบดูแลต้นไม้และ AI ช่วยวิเคราะห์",
      },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const navigate = useNavigate();
  const { user, userPlants, waterPlant, loading, notifications } = useStore();
  const [q, setQ] = useState("");
  const [light, setLight] = useState("รำไร");
  const [time, setTime] = useState("น้อย");
  const [budget, setBudget] = useState("300");
  const [exp, setExp] = useState("มือใหม่");

  const unread = notifications.filter((n) => !n.read).length;
  const dueToday = userPlants.filter((up) => up.next_water_at <= TODAY);

  const smartPicks = useMemo(() => {
    const maxPrice = Number(budget);
    return plants
      .filter((p) => p.light === light)
      .filter((p) => p.price <= maxPrice)
      .filter((p) => (time === "น้อย" ? p.watering_frequency_days >= 6 : true))
      .filter((p) => (exp === "มือใหม่" ? p.difficulty === "ง่าย" : true))
      .slice(0, 4);
  }, [light, time, budget, exp]);

  return (
    <div className="space-y-8">
      <header className="flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
          <Leaf className="size-6" />
        </span>
        <div className="flex-1">
          <p className="text-sm text-muted-foreground">สวัสดีครับ 👋</p>
          <h1 className="text-lg font-bold leading-tight">Campus Green</h1>
        </div>
        <Button variant="ghost" size="icon" className="relative rounded-xl" aria-label="การแจ้งเตือน" asChild>
          <Link to="/profile">
            <Bell className="size-5" />
            {unread > 0 && (
              <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-destructive" />
            )}
          </Link>
        </Button>
        <Link to="/profile" aria-label="โปรไฟล์">
          <Avatar className="size-10">
            <AvatarFallback className="bg-secondary text-secondary-foreground">
              {user?.name.slice(0, 1) ?? "G"}
            </AvatarFallback>
          </Avatar>
        </Link>
      </header>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          navigate({ to: "/shop", search: { q } });
        }}
        className="relative"
      >
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="ค้นหาต้นไม้ที่คุณสนใจ…"
          className="h-12 rounded-2xl bg-card pl-10"
        />
      </form>

      <section className="card-soft relative overflow-hidden">
        <img
          src={banner}
          alt="มุมห้องหอพักที่เต็มไปด้วยต้นไม้"
          width={1280}
          height={720}
          className="absolute inset-0 size-full object-cover"
        />
        <div className="relative bg-gradient-to-r from-primary/90 via-primary/70 to-primary/20 p-6">
          <h2 className="max-w-[16rem] text-xl font-bold text-primary-foreground">
            เปลี่ยนห้องธรรมดาให้เป็นพื้นที่สีเขียว 🌱
          </h2>
          <p className="mt-1 max-w-[16rem] text-sm text-primary-foreground/85">
            ต้นไม้เลี้ยงง่ายสำหรับหอพัก เริ่มต้นเพียง 120 บาท
          </p>
          <Button asChild variant="secondary" className="mt-4 rounded-xl">
            <Link to="/shop">เลือกซื้อต้นไม้</Link>
          </Button>
        </div>
      </section>

      <section>
        <SectionTitle
          title="ต้นไม้แนะนำ"
          action={
            <Link to="/shop" className="text-sm font-medium text-primary">
              ดูทั้งหมด
            </Link>
          }
        />
        {loading ? (
          <LoadingGrid />
        ) : (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {plants.slice(0, 4).map((p) => (
              <PlantCard key={p.id} plant={p} />
            ))}
          </div>
        )}
      </section>

      <section className="card-soft border border-border/60 p-4">
        <div className="mb-3 flex items-center gap-2">
          <Sparkles className="size-5 text-primary" />
          <h2 className="text-lg font-bold tracking-tight">ต้นไม้ที่เหมาะกับคุณ</h2>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Picker label="ระดับแสง" value={light} onChange={setLight} options={["แสงน้อย", "รำไร", "แสงจัด"]} />
          <Picker label="เวลาดูแล" value={time} onChange={setTime} options={["น้อย", "ปานกลาง"]} />
          <Picker label="งบประมาณ" value={budget} onChange={setBudget} options={["200", "300", "500", "1000"]} />
          <Picker label="ประสบการณ์" value={exp} onChange={setExp} options={["มือใหม่", "เคยเลี้ยงแล้ว"]} />
        </div>
        <div className="mt-4">
          {smartPicks.length === 0 ? (
            <EmptyState
              icon={<Leaf className="size-6" />}
              title="ยังไม่มีต้นไม้ที่ตรงเงื่อนไข"
              description="ลองเพิ่มงบประมาณหรือเปลี่ยนระดับแสงดูนะครับ"
            />
          ) : (
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {smartPicks.map((p) => (
                <PlantCard key={p.id} plant={p} compact />
              ))}
            </div>
          )}
        </div>
      </section>

      <section>
        <SectionTitle title="การดูแลวันนี้" />
        {dueToday.length === 0 ? (
          <EmptyState
            icon={<Droplets className="size-6" />}
            title="วันนี้ไม่มีต้นไม้ที่ต้องดูแล"
            description="ทุกต้นได้รับการดูแลเรียบร้อยแล้ว เยี่ยมมากครับ 🎉"
          />
        ) : (
          <>
            <p className="mb-3 text-sm text-muted-foreground">
              วันนี้คุณมีต้นไม้ที่ต้องดูแล {dueToday.length} ต้น
            </p>
            <div className="space-y-3">
              {dueToday.map((up) => {
                const plant = getPlant(up.plant_id)!;
                return (
                  <div key={up.id} className="card-soft flex items-center gap-3 border border-border/60 p-3">
                    <img
                      src={plant.image}
                      alt={plant.name}
                      loading="lazy"
                      width={768}
                      height={768}
                      className="size-16 rounded-xl object-cover"
                    />
                    <div className="flex-1">
                      <p className="font-semibold">{up.nickname}</p>
                      <p className="text-xs text-muted-foreground">{plant.name}</p>
                      <Badge variant="secondary" className="mt-1 rounded-full border-0">
                        💧 รดน้ำ · {dueLabel(up.next_water_at)}
                      </Badge>
                    </div>
                    <Button
                      className="rounded-xl"
                      onClick={() => {
                        waterPlant(up.id);
                        toast.success(`บันทึกการรดน้ำ ${up.nickname} แล้ว`);
                      }}
                    >
                      ทำแล้ว
                    </Button>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>
    </div>
  );
}

function Picker({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
}) {
  return (
    <label className="block text-xs font-medium text-muted-foreground">
      {label}
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="mt-1 h-10 w-full rounded-xl bg-background text-sm text-foreground">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o} value={o}>
              {label === "งบประมาณ" ? `ไม่เกิน ${o} ฿` : o}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </label>
  );
}
