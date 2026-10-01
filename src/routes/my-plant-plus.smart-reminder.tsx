import { createFileRoute, Link } from "@tanstack/react-router";
import { Bell, Droplets, ArrowLeft, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RoleGuard } from "@/components/RoleGuard";
import { useStore } from "@/lib/store";
import { thaiDate } from "@/lib/format";

export const Route = createFileRoute("/my-plant-plus/smart-reminder")({
  head: () => ({
    meta: [
      { title: "Smart Reminder — My Plant+ — AG winkkku" },
      { name: "description", content: "การแจ้งเตือนการดูแลต้นไม้ที่ปรับตามพฤติกรรมการดูแล" },
    ],
  }),
  component: SmartReminderPage,
});

function SmartReminderPage() {
  const { isPremium, userPlants, careLogs, getPlantById } = useStore();

  const now = new Date();
  const recentStart = new Date(now);
  recentStart.setDate(recentStart.getDate() - 30);

  const reminders = userPlants.map((up) => {
    const plant = getPlantById(up.plant_id);
    const interval = Math.max(1, plant?.watering_frequency_days ?? 7);
    const logs = careLogs.filter(
      (log) =>
        log.user_plant_id === up.id &&
        new Date(log.created_at).getTime() >= recentStart.getTime(),
    );
    const wateringCount = logs.filter((log) => log.type === "รดน้ำ").length;
    const expected = Math.max(1, Math.ceil(30 / interval));
    const consistency = Math.min(100, Math.round((wateringCount / expected) * 100));
    const lastWatered = new Date(up.last_watered_at);
    const daysSince = Math.max(
      0,
      Math.floor((now.getTime() - lastWatered.getTime()) / 86_400_000),
    );
    const overdueDays = Math.max(0, daysSince - interval);

    let priority = "ปกติ";
    if (overdueDays >= 2 || consistency < 40) priority = "ควรดูแลก่อน";
    else if (overdueDays > 0 || consistency < 70) priority = "ใกล้ถึงกำหนด";

    return {
      id: up.id,
      name: up.nickname || plant?.name || "ต้นไม้ของฉัน",
      interval,
      wateringCount,
      consistency,
      daysSince,
      overdueDays,
      priority,
      nextWaterAt: up.next_water_at,
    };
  }).sort((a, b) => {
    const priorityRank = { "ควรดูแลก่อน": 2, "ใกล้ถึงกำหนด": 1, "ปกติ": 0 };
    return priorityRank[b.priority as keyof typeof priorityRank] -
      priorityRank[a.priority as keyof typeof priorityRank] ||
      b.overdueDays - a.overdueDays;
  });

  return (
    <RoleGuard allow={["customer"]}>
      <div className="mx-auto max-w-4xl space-y-6">
        <Link to="/my-plant-plus" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> กลับไป My Plant+
        </Link>

        <section className="rounded-3xl border border-primary/20 bg-primary/5 p-6 sm:p-8">
          <div className="flex items-center gap-2 text-primary">
            <Bell className="size-5" />
            <h1 className="text-2xl font-bold">Smart Reminder</h1>
            <Badge variant="secondary">My Plant+</Badge>
          </div>
          <p className="mt-2 text-muted-foreground">
            จัดลำดับการเตือนจากรอบรดน้ำของแต่ละต้น เวลาที่รดน้ำล่าสุด และพฤติกรรมการดูแลใน 30 วันที่ผ่านมา
          </p>
        </section>

        {!isPremium ? (
          <section className="rounded-2xl border border-dashed p-6 text-center">
            <Sparkles className="mx-auto size-7 text-primary" />
            <h2 className="mt-3 font-semibold">ฟีเจอร์นี้สำหรับ My Plant+</h2>
            <p className="mt-1 text-sm text-muted-foreground">อัปเกรดเพื่อดูการจัดลำดับการเตือนเฉพาะต้น</p>
            <Button asChild className="mt-4 rounded-xl">
              <Link to="/my-plant-plus">ดู My Plant+</Link>
            </Button>
          </section>
        ) : reminders.length === 0 ? (
          <section className="rounded-2xl border p-6 text-center text-sm text-muted-foreground">
            ยังไม่มีต้นไม้ใน My Plants
          </section>
        ) : (
          <section className="space-y-3">
            {reminders.map((item) => (
              <div key={item.id} className="rounded-2xl border bg-card p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-primary/10 p-2 text-primary">
                      <Droplets className="size-5" />
                    </div>
                    <div>
                      <h2 className="font-semibold">{item.name}</h2>
                      <p className="text-xs text-muted-foreground">
                        รดน้ำทุก {item.interval} วัน · ล่าสุด {item.daysSince} วันที่แล้ว
                      </p>
                    </div>
                  </div>
                  <Badge variant={item.priority === "ควรดูแลก่อน" ? "destructive" : item.priority === "ใกล้ถึงกำหนด" ? "secondary" : "outline"}>
                    {item.priority}
                  </Badge>
                </div>
                <div className="mt-4 grid gap-2 sm:grid-cols-3">
                  <div className="rounded-xl bg-muted/50 p-3">
                    <p className="text-lg font-bold">{item.consistency}%</p>
                    <p className="text-xs text-muted-foreground">ความสม่ำเสมอ 30 วัน</p>
                  </div>
                  <div className="rounded-xl bg-muted/50 p-3">
                    <p className="text-lg font-bold">{item.wateringCount}</p>
                    <p className="text-xs text-muted-foreground">รดน้ำใน 30 วัน</p>
                  </div>
                  <div className="rounded-xl bg-muted/50 p-3">
                    <p className="text-lg font-bold">{thaiDate(item.nextWaterAt)}</p>
                    <p className="text-xs text-muted-foreground">กำหนดครั้งถัดไป</p>
                  </div>
                </div>
              </div>
            ))}
          </section>
        )}

        <div className="rounded-2xl border p-5 text-sm text-muted-foreground">
          <p className="font-medium text-foreground">หลักการเตือน</p>
          <p className="mt-1">ระบบใช้ข้อมูลจริงของแต่ละต้น ไม่ใช้รายการเตือนแบบตายตัว และจะให้ความสำคัญกับต้นที่เลยรอบหรือมีความสม่ำเสมอในการดูแลต่ำกว่า</p>
        </div>
      </div>
    </RoleGuard>
  );
}
