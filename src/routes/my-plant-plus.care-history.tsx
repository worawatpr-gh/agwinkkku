import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Droplets, FileText, Leaf, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RoleGuard } from "@/components/RoleGuard";
import { useStore } from "@/lib/store";
import { thaiDate } from "@/lib/format";

export const Route = createFileRoute("/my-plant-plus/care-history")({
  head: () => ({
    meta: [
      { title: "Detailed Care History — My Plant+ — AG winkkku" },
      { name: "description", content: "ประวัติการดูแลและผลวิเคราะห์ AI ย้อนหลัง" },
    ],
  }),
  component: CareHistoryPage,
});

function CareHistoryPage() {
  const { isPremium, userPlants, careLogs, diagnoses, getPlantById } = useStore();

  const entries = userPlants.flatMap((up) => {
    const plant = getPlantById(up.plant_id);
    const logs = careLogs
      .filter((log) => log.user_plant_id === up.id)
      .map((log) => ({
        id: `care-${log.id}`,
        date: log.created_at,
        plantName: up.nickname || plant?.name || "ต้นไม้ของฉัน",
        type: log.type,
        detail: log.note || (log.type === "รดน้ำ" ? "บันทึกการรดน้ำ" : "บันทึกการใส่ปุ๋ย"),
        kind: "care" as const,
      }));
    const ai = diagnoses
      .filter((diagnosis) => diagnosis.user_plant_id === up.id)
      .map((diagnosis) => ({
        id: `ai-${diagnosis.id}`,
        date: diagnosis.created_at,
        plantName: up.nickname || plant?.name || "ต้นไม้ของฉัน",
        type: "AI วิเคราะห์สุขภาพ",
        detail: diagnosis.problem,
        kind: "ai" as const,
      }));
    return [...logs, ...ai];
  }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <RoleGuard allow={["customer"]}>
      <div className="mx-auto max-w-4xl space-y-6">
        <Link to="/my-plant-plus" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> กลับไป My Plant+
        </Link>

        <section className="rounded-3xl border border-primary/20 bg-primary/5 p-6 sm:p-8">
          <div className="flex items-center gap-2 text-primary">
            <FileText className="size-5" />
            <h1 className="text-2xl font-bold">Detailed Care History</h1>
            <Badge variant="secondary">My Plant+</Badge>
          </div>
          <p className="mt-2 text-muted-foreground">
            ดูประวัติการรดน้ำ ใส่ปุ๋ย และผลวิเคราะห์ AI ของต้นไม้แต่ละต้นย้อนหลัง
          </p>
        </section>

        {!isPremium ? (
          <section className="rounded-2xl border border-dashed p-6 text-center">
            <Sparkles className="mx-auto size-7 text-primary" />
            <h2 className="mt-3 font-semibold">ฟีเจอร์นี้สำหรับ My Plant+</h2>
            <p className="mt-1 text-sm text-muted-foreground">อัปเกรดเพื่อดูประวัติการดูแลแบบละเอียด</p>
            <Button asChild className="mt-4 rounded-xl"><Link to="/my-plant-plus">ดู My Plant+</Link></Button>
          </section>
        ) : entries.length === 0 ? (
          <section className="rounded-2xl border p-6 text-center text-sm text-muted-foreground">
            ยังไม่มีประวัติการดูแล
          </section>
        ) : (
          <section className="space-y-3">
            {entries.map((entry) => (
              <div key={entry.id} className="rounded-2xl border bg-card p-4">
                <div className="flex gap-3">
                  <div className="rounded-xl bg-primary/10 p-2 text-primary">
                    {entry.kind === "ai" ? <FileText className="size-5" /> : entry.type === "รดน้ำ" ? <Droplets className="size-5" /> : <Leaf className="size-5" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold">{entry.plantName}</p>
                        <p className="text-sm">{entry.type}</p>
                      </div>
                      <Badge variant="outline">{thaiDate(entry.date)}</Badge>
                    </div>
                    <p className="mt-2 text-sm text-muted-foreground">{entry.detail}</p>
                  </div>
                </div>
              </div>
            ))}
          </section>
        )}
      </div>
    </RoleGuard>
  );
}
