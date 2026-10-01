import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Activity, Bell, Check, Crown, Droplets, FileText, ShieldCheck, Sparkles, Sprout } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RoleGuard } from "@/components/RoleGuard";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/my-plant-plus")({
  head: () => ({
    meta: [
      { title: "My Plant+ — AG winkkku" },
      {
        name: "description",
        content: "ผู้ช่วยดูแลต้นไม้แบบฉลาดขึ้น ราคา 29 บาทต่อเดือน",
      },
    ],
  }),
  component: MyPlantPlusPage,
});

const features = [
  ["AI วิเคราะห์สุขภาพต้นไม้", "อัปโหลดรูปและรับคำแนะนำเบื้องต้น"],
  ["Plant Health Report", "สรุปสุขภาพต้นไม้รายสัปดาห์/เดือน"],
  ["Care Analytics", "วิเคราะห์ความสม่ำเสมอในการดูแล"],
  ["Smart Reminder", "ปรับการแจ้งเตือนให้เหมาะกับแต่ละต้น"],
  ["Personalized Care Plan", "แนะนำตารางดูแลเฉพาะต้น"],
  ["ประวัติการดูแลแบบละเอียด", "ดูข้อมูลและแนวโน้มย้อนหลัง"],
] as const;

function MyPlantPlusPage() {
  const {
    subscription,
    isPremium,
    activateMyPlantPlus,
    loading,
    userPlants,
    careLogs,
    diagnoses,
    getPlantById,
  } = useStore();
  const [upgrading, setUpgrading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const now = new Date();
  const last30Days = new Date(now);
  last30Days.setDate(last30Days.getDate() - 30);

  const recentCareLogs = careLogs.filter(
    (log) => new Date(log.created_at).getTime() >= last30Days.getTime(),
  );
  const wateringCount = recentCareLogs.filter((log) => log.type === "รดน้ำ").length;
  const fertilizingCount = recentCareLogs.filter((log) => log.type === "ใส่ปุ๋ย").length;
  const activeCareDays = new Set(
    recentCareLogs.map((log) => new Date(log.created_at).toISOString().slice(0, 10)),
  ).size;

  const expectedWateringCount = userPlants.reduce((total, userPlant) => {
    const plant = getPlantById(userPlant.plant_id);
    const interval = Math.max(1, plant?.watering_frequency_days ?? 7);
    return total + Math.max(1, Math.ceil(30 / interval));
  }, 0);

  const wateringConsistency =
    expectedWateringCount === 0
      ? 0
      : Math.min(100, Math.round((wateringCount / expectedWateringCount) * 100));

  const healthyCount = userPlants.filter((plant) => plant.health === "ดี").length;
  const needsCareCount = userPlants.filter((plant) => plant.health === "ต้องดูแล").length;
  const poorCount = userPlants.filter((plant) => plant.health === "แย่").length;
  const recentDiagnoses = diagnoses
    .filter((diagnosis) => new Date(diagnosis.created_at).getTime() >= last30Days.getTime())
    .slice(0, 3);

  const activateDemoPremium = async () => {
    setUpgrading(true);
    setErrorMessage("");

    try {
      await activateMyPlantPlus();
    } catch (error) {
      console.error("MY PLANT+ UPGRADE ERROR:", error);
      setErrorMessage(
        error instanceof Error ? error.message : "ไม่สามารถเปิดใช้งาน My Plant+ ได้",
      );
    } finally {
      setUpgrading(false);
    }
  };

  return (
    <RoleGuard allow={["customer"]}>
      <div className="mx-auto max-w-4xl space-y-6">
        <Link to="/my-plants" className="text-sm text-muted-foreground hover:text-foreground">
          ← กลับไปต้นไม้ของฉัน
        </Link>

        <section className="rounded-3xl border border-primary/20 bg-primary/5 p-6 sm:p-8">
          <div className="flex items-center gap-2 text-primary">
            <Crown className="size-5" />
            <span className="font-semibold">My Plant+</span>
            <Badge variant="secondary">Premium</Badge>
          </div>
          <h1 className="mt-3 text-3xl font-bold tracking-tight">
            ผู้ช่วยดูแลต้นไม้แบบฉลาดขึ้น
          </h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            จากการบันทึกและแจ้งเตือน สู่การวิเคราะห์และคำแนะนำเฉพาะต้น
          </p>
          <div className="mt-5 flex items-end gap-2">
            <span className="text-4xl font-bold">29</span>
            <span className="pb-1 text-muted-foreground">บาท / เดือน</span>
          </div>
          {!loading && (
            <div className="mt-5">
              {isPremium ? (
                <div className="space-y-2">
                  <Badge className="rounded-full px-4 py-2">
                    ✓ My Plant+ เปิดใช้งานอยู่
                  </Badge>
                  {subscription?.expires_at && (
                    <p className="text-xs text-muted-foreground">
                      ใช้งานได้ถึง {new Date(subscription.expires_at).toLocaleDateString("th-TH")}
                    </p>
                  )}
                </div>
              ) : (
                <Button
                  type="button"
                  size="lg"
                  className="rounded-xl"
                  disabled={upgrading}
                  onClick={() => void activateDemoPremium()}
                >
                  <Sparkles className="mr-2 size-4" />
                  {upgrading ? "กำลังเปิดใช้งาน..." : "เริ่มใช้ My Plant+"}
                </Button>
              )}
            </div>
          )}
          {errorMessage && (
            <p className="mt-3 text-sm text-destructive">{errorMessage}</p>
          )}
        </section>

        <section className="grid gap-3 sm:grid-cols-2">
          {features.map(([title, description]) => (
            <div key={title} className="rounded-2xl border bg-card p-5">
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-primary/10 p-2 text-primary">
                  <Check className="size-4" />
                </div>
                <div>
                  <h2 className="font-semibold">{title}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{description}</p>
                </div>
              </div>
            </div>
          ))}
        </section>

        <section className="space-y-4">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">My Plant+ Dashboard</h2>
              <p className="text-sm text-muted-foreground">
                สรุปการดูแลและสุขภาพต้นไม้จากข้อมูลจริงของคุณ
              </p>
            </div>
            {isPremium ? (
              <Badge variant="secondary" className="rounded-full">Premium</Badge>
            ) : (
              <Badge variant="outline" className="rounded-full">ตัวอย่าง Premium</Badge>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border bg-card p-4">
              <Sprout className="size-5 text-primary" />
              <p className="mt-3 text-2xl font-bold">{userPlants.length}</p>
              <p className="text-xs text-muted-foreground">ต้นไม้ทั้งหมด</p>
            </div>
            <div className="rounded-2xl border bg-card p-4">
              <Droplets className="size-5 text-primary" />
              <p className="mt-3 text-2xl font-bold">{wateringCount}</p>
              <p className="text-xs text-muted-foreground">รดน้ำใน 30 วัน</p>
            </div>
            <div className="rounded-2xl border bg-card p-4">
              <Activity className="size-5 text-primary" />
              <p className="mt-3 text-2xl font-bold">{wateringConsistency}%</p>
              <p className="text-xs text-muted-foreground">ความสม่ำเสมอการรดน้ำ</p>
            </div>
            <div className="rounded-2xl border bg-card p-4">
              <ShieldCheck className="size-5 text-primary" />
              <p className="mt-3 text-2xl font-bold">{healthyCount}</p>
              <p className="text-xs text-muted-foreground">ต้นที่สุขภาพดี</p>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-2xl border bg-card p-5">
              <div className="flex items-center gap-2">
                <Activity className="size-5 text-primary" />
                <h3 className="font-semibold">Care Analytics</h3>
              </div>
              <div className="mt-4 space-y-4">
                <div>
                  <div className="flex justify-between text-sm">
                    <span>ความสม่ำเสมอการรดน้ำ</span>
                    <span className="font-semibold">{wateringConsistency}%</span>
                  </div>
                  <div className="mt-2 h-2 rounded-full bg-muted">
                    <div
                      className="h-2 rounded-full bg-primary transition-all"
                      style={{ width: `${wateringConsistency}%` }}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center text-sm">
                  <div className="rounded-xl bg-muted/50 p-3">
                    <p className="font-semibold">{wateringCount}</p>
                    <p className="text-xs text-muted-foreground">รดน้ำ</p>
                  </div>
                  <div className="rounded-xl bg-muted/50 p-3">
                    <p className="font-semibold">{fertilizingCount}</p>
                    <p className="text-xs text-muted-foreground">ใส่ปุ๋ย</p>
                  </div>
                  <div className="rounded-xl bg-muted/50 p-3">
                    <p className="font-semibold">{activeCareDays}</p>
                    <p className="text-xs text-muted-foreground">วันที่ดูแล</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border bg-card p-5">
              <div className="flex items-center gap-2">
                <FileText className="size-5 text-primary" />
                <h3 className="font-semibold">Plant Health Report</h3>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center text-sm">
                <div className="rounded-xl bg-muted/50 p-3">
                  <p className="font-semibold">{healthyCount}</p>
                  <p className="text-xs text-muted-foreground">สุขภาพดี</p>
                </div>
                <div className="rounded-xl bg-muted/50 p-3">
                  <p className="font-semibold">{needsCareCount}</p>
                  <p className="text-xs text-muted-foreground">ต้องดูแล</p>
                </div>
                <div className="rounded-xl bg-muted/50 p-3">
                  <p className="font-semibold">{poorCount}</p>
                  <p className="text-xs text-muted-foreground">แย่</p>
                </div>
              </div>
              <p className="mt-4 text-sm text-muted-foreground">
                วิเคราะห์จากสถานะต้นไม้และประวัติ AI ในช่วง 30 วันที่ผ่านมา
              </p>
              {recentDiagnoses.length > 0 ? (
                <div className="mt-4 space-y-2">
                  {recentDiagnoses.map((diagnosis) => (
                    <div key={diagnosis.id} className="rounded-xl border p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium">{diagnosis.detected_plant}</span>
                        <span className="text-xs text-muted-foreground">
                          {new Date(diagnosis.created_at).toLocaleDateString("th-TH")}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">{diagnosis.problem}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-4 rounded-xl bg-muted/50 p-3 text-xs text-muted-foreground">
                  ยังไม่มีผลวิเคราะห์ AI ในช่วง 30 วันที่ผ่านมา
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {[
              ["Smart Reminder", "ปรับเตือนตามพฤติกรรมการดูแล", Bell],
              ["Personalized Care Plan", "วางแผนดูแลแยกตามต้น", Sprout],
              ["Detailed Care History", "ดูประวัติและแนวโน้มย้อนหลัง", FileText],
            ].map(([title, description, Icon]) => (
              <div key={title as string} className="relative overflow-hidden rounded-2xl border bg-card p-4">
                <Icon className="size-5 text-primary" />
                <h3 className="mt-3 text-sm font-semibold">{title as string}</h3>
                <p className="mt-1 text-xs text-muted-foreground">{description as string}</p>
                {!isPremium && (
                  <div className="absolute inset-0 flex items-center justify-center bg-background/70 backdrop-blur-[2px]">
                    <Badge variant="secondary" className="rounded-full">🔒 My Plant+</Badge>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border p-5">
          <h2 className="font-semibold">My Plants ฟรียังใช้งานได้ตามปกติ</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            การดูต้นไม้ บันทึกการรดน้ำ ใส่ปุ๋ย และการแจ้งเตือนพื้นฐานยังเป็นฟีเจอร์ฟรี
          </p>
        </section>
      </div>
    </RoleGuard>
  );
}
