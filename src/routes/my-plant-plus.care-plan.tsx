import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, CalendarDays, Droplets, Leaf, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RoleGuard } from "@/components/RoleGuard";
import { useStore } from "@/lib/store";
import { thaiDate } from "@/lib/format";

export const Route = createFileRoute("/my-plant-plus/care-plan")({
  head: () => ({
    meta: [
      { title: "Personalized Care Plan — My Plant+ — AG winkkku" },
      { name: "description", content: "แผนดูแลต้นไม้เฉพาะต้นจากข้อมูลจริง" },
    ],
  }),
  component: CarePlanPage,
});

function CarePlanPage() {
  const { isPremium, userPlants, getPlantById, diagnoses } = useStore();

  return (
    <RoleGuard allow={["customer"]}>
      <div className="mx-auto max-w-4xl space-y-6">
        <Link to="/my-plant-plus" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> กลับไป My Plant+
        </Link>

        <section className="rounded-3xl border border-primary/20 bg-primary/5 p-6 sm:p-8">
          <div className="flex items-center gap-2 text-primary">
            <CalendarDays className="size-5" />
            <h1 className="text-2xl font-bold">Personalized Care Plan</h1>
            <Badge variant="secondary">My Plant+</Badge>
          </div>
          <p className="mt-2 text-muted-foreground">
            วางแผนดูแลแยกตามชนิดต้น รอบการรดน้ำ สุขภาพ และข้อมูลการวิเคราะห์ล่าสุด
          </p>
        </section>

        {!isPremium ? (
          <section className="rounded-2xl border border-dashed p-6 text-center">
            <Sparkles className="mx-auto size-7 text-primary" />
            <h2 className="mt-3 font-semibold">ฟีเจอร์นี้สำหรับ My Plant+</h2>
            <p className="mt-1 text-sm text-muted-foreground">อัปเกรดเพื่อดูแผนดูแลเฉพาะต้นของคุณ</p>
            <Button asChild className="mt-4 rounded-xl"><Link to="/my-plant-plus">ดู My Plant+</Link></Button>
          </section>
        ) : userPlants.length === 0 ? (
          <section className="rounded-2xl border p-6 text-center text-sm text-muted-foreground">
            เพิ่มต้นไม้ใน My Plants เพื่อสร้างแผนดูแลเฉพาะต้น
          </section>
        ) : (
          <section className="grid gap-4 sm:grid-cols-2">
            {userPlants.map((up) => {
              const plant = getPlantById(up.plant_id);
              const latestDiagnosis = diagnoses.find((d) => d.user_plant_id === up.id);
              const interval = Math.max(1, plant?.watering_frequency_days ?? 7);

              return (
                <div key={up.id} className="rounded-2xl border bg-card p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-semibold">{up.nickname || plant?.name || "ต้นไม้ของฉัน"}</h2>
                      <p className="text-xs text-muted-foreground">{plant?.scientific_name ?? "ไม่ทราบชื่อวิทยาศาสตร์"}</p>
                    </div>
                    <Badge variant="outline">{up.health}</Badge>
                  </div>

                  <div className="mt-4 space-y-3 text-sm">
                    <div className="flex gap-3 rounded-xl bg-muted/50 p-3">
                      <Droplets className="mt-0.5 size-4 text-primary" />
                      <div>
                        <p className="font-medium">รดน้ำ</p>
                        <p className="text-xs text-muted-foreground">ทุก {interval} วัน · ครั้งถัดไป {thaiDate(up.next_water_at)}</p>
                      </div>
                    </div>
                    <div className="flex gap-3 rounded-xl bg-muted/50 p-3">
                      <Leaf className="mt-0.5 size-4 text-primary" />
                      <div>
                        <p className="font-medium">ใส่ปุ๋ย</p>
                        <p className="text-xs text-muted-foreground">ครั้งถัดไป {thaiDate(up.next_fertilize_at)}</p>
                      </div>
                    </div>
                    <div className="rounded-xl border p-3">
                      <p className="font-medium">ดูแลตามชนิดต้น</p>
                      <p className="mt-1 text-xs text-muted-foreground">{plant?.light ?? "แสง: ไม่ทราบ"} · {plant?.care?.soil ?? "ดิน: ไม่ทราบ"}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{plant?.care?.fertilizer ?? "ปุ๋ย: ไม่ทราบ"}</p>
                    </div>
                    {latestDiagnosis && (
                      <div className="rounded-xl border border-primary/20 bg-primary/5 p-3">
                        <p className="font-medium">จาก AI ล่าสุด</p>
                        <p className="mt-1 text-xs text-muted-foreground">{latestDiagnosis.recommendation}</p>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </section>
        )}

        <div className="rounded-2xl border p-5 text-sm text-muted-foreground">
          แผนนี้คำนวณจากข้อมูลประจำต้นและข้อมูลที่มีอยู่ในระบบ ณ ปัจจุบัน จึงเปลี่ยนตามการดูแลและสถานะของแต่ละต้น
        </div>
      </div>
    </RoleGuard>
  );
}
