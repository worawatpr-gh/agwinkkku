import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Activity, Bell, Check, Crown, Droplets, FileText, LockKeyhole, ShieldCheck, Sparkles, Sprout } from "lucide-react";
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
  ["AI วิเคราะห์สุขภาพต้นไม้", "อัปโหลดรูปและรับคำแนะนำเบื้องต้น", false],
  ["Plant Health Report", "สรุปสุขภาพต้นไม้รายสัปดาห์/เดือน", true],
  ["Care Analytics", "วิเคราะห์ความสม่ำเสมอในการดูแล", true],
  ["Smart Reminder", "ปรับการแจ้งเตือนให้เหมาะกับแต่ละต้น", true],
  ["Personalized Care Plan", "แนะนำตารางดูแลเฉพาะต้น", true],
  ["ประวัติการดูแลแบบละเอียด", "ดูข้อมูลและแนวโน้มย้อนหลัง", true],
] as const;

function MyPlantPlusPage() {
  const {
    subscription,
    isPremium,
    activateMyPlantPlus,
    cancelMyPlantPlus,
    loading,
    userPlants,
    careLogs,
    diagnoses,
    getPlantById,
  } = useStore();
  const [upgrading, setUpgrading] = useState(false);
  const [cancelling, setCancelling] = useState(false);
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

  const careActivityChartData = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(now);
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - (6 - index));
      return date;
    });

    return days.map((date) => {
      const dateKey = date.toISOString().slice(0, 10);
      const dayLogs = recentCareLogs.filter((log) => {
        const logDate = new Date(log.created_at);
        return logDate.toISOString().slice(0, 10) === dateKey;
      });

      return {
        date: date.toLocaleDateString("th-TH", { day: "numeric", month: "short" }),
        activity: dayLogs.length,
      };
    });
  }, [careLogs, now.getTime()]);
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

  const carePlan = userPlants.map((userPlant) => {
    const plant = getPlantById(userPlant.plant_id);
    const wateringInterval = Math.max(1, plant?.watering_frequency_days ?? 7);
    const lastWatered = new Date(userPlant.last_watered_at);
    const daysSinceWatering = Math.max(
      0,
      Math.floor((now.getTime() - lastWatered.getTime()) / 86_400_000),
    );
    const wateringStatus =
      daysSinceWatering >= wateringInterval
        ? "ถึงเวลารดน้ำ"
        : daysSinceWatering >= Math.max(1, wateringInterval - 1)
          ? "ใกล้ถึงเวลารดน้ำ"
          : "ยังไม่ถึงกำหนด";

    const plantLogs = recentCareLogs.filter((log) => log.user_plant_id === userPlant.id);
    const plantWateringCount = plantLogs.filter((log) => log.type === "รดน้ำ").length;

    return {
      id: userPlant.id,
      name: userPlant.nickname || plant?.name || "ต้นไม้ของฉัน",
      interval: wateringInterval,
      daysSinceWatering,
      wateringStatus,
      plantWateringCount,
      nextWaterAt: userPlant.next_water_at,
      health: userPlant.health,
    };
  });

  const reminderItems = carePlan
    .filter((item) => item.wateringStatus !== "ยังไม่ถึงกำหนด")
    .sort((a, b) => b.daysSinceWatering - a.daysSinceWatering);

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

  const cancelDemoPremium = async () => {
    setCancelling(true);
    setErrorMessage("");

    try {
      await cancelMyPlantPlus();
    } catch (error) {
      console.error("MY PLANT+ CANCEL ERROR:", error);
      setErrorMessage(
        error instanceof Error ? error.message : "ไม่สามารถยกเลิก My Plant+ ได้",
      );
    } finally {
      setCancelling(false);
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
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-xl"
                    disabled={cancelling}
                    onClick={() => {
                      const confirmed = window.confirm(
                        "ยืนยันการยกเลิก My Plant+?\n\nหลังยกเลิก คุณจะกลับไปใช้ My Plants แบบฟรีได้ตามปกติ",
                      );

                      if (confirmed) {
                        void cancelDemoPremium();
                      }
                    }}
                  >
                    {cancelling ? "กำลังยกเลิก..." : "ยกเลิก My Plant+"}
                  </Button>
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
          {features.map(([title, description, premium]) => (
            <div
              key={title}
              className="relative overflow-hidden rounded-2xl border bg-card p-5"
            >
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-primary/10 p-2 text-primary">
                  {premium && !isPremium ? (
                    <LockKeyhole className="size-4" />
                  ) : (
                    <Check className="size-4" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-semibold">{title}</h2>
                    {premium && !isPremium && (
                      <Badge variant="secondary" className="rounded-full text-[10px]">
                        Premium
                      </Badge>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{description}</p>
                </div>
              </div>
              {premium && !isPremium && (
                <div className="absolute inset-0 bg-background/35 backdrop-blur-[1px]" />
              )}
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
            <div className="relative overflow-hidden rounded-2xl border bg-card p-4">
              <Activity className="size-5 text-primary" />
              <p className="mt-3 text-2xl font-bold">{isPremium ? `${wateringConsistency}%` : "🔒"}</p>
              <p className="text-xs text-muted-foreground">ความสม่ำเสมอการรดน้ำ</p>
              {!isPremium && (
                <div className="absolute inset-0 flex items-center justify-center bg-background/70 backdrop-blur-[2px]">
                  <Badge variant="secondary" className="rounded-full">My Plant+</Badge>
                </div>
              )}
            </div>
            <div className="relative overflow-hidden rounded-2xl border bg-card p-4">
              <ShieldCheck className="size-5 text-primary" />
              <p className="mt-3 text-2xl font-bold">{isPremium ? healthyCount : "🔒"}</p>
              <p className="text-xs text-muted-foreground">ต้นที่สุขภาพดี</p>
              {!isPremium && (
                <div className="absolute inset-0 flex items-center justify-center bg-background/70 backdrop-blur-[2px]">
                  <Badge variant="secondary" className="rounded-full">My Plant+</Badge>
                </div>
              )}
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="relative overflow-hidden rounded-2xl border bg-card p-5">
              <div className="flex items-center gap-2">
                <Activity className="size-5 text-primary" />
                <h3 className="font-semibold">Care Analytics</h3>
              </div>
              <div className="mt-4 space-y-4">
                <div>
                  <div className="flex justify-between text-sm">
                    <span>ความสม่ำเสมอการรดน้ำ</span>
                    <span className="font-semibold">{isPremium ? `${wateringConsistency}%` : "🔒"}</span>
                  </div>
                  <div className="mt-2 h-2 rounded-full bg-muted">
                    <div
                      className="h-2 rounded-full bg-primary transition-all"
                      style={{ width: isPremium ? `${wateringConsistency}%` : "0%" }}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center text-sm">
                  <div className="rounded-xl bg-muted/50 p-3">
                    <p className="font-semibold">{isPremium ? wateringCount : "🔒"}</p>
                    <p className="text-xs text-muted-foreground">รดน้ำ</p>
                  </div>
                  <div className="rounded-xl bg-muted/50 p-3">
                    <p className="font-semibold">{isPremium ? fertilizingCount : "🔒"}</p>
                    <p className="text-xs text-muted-foreground">ใส่ปุ๋ย</p>
                  </div>
                  <div className="rounded-xl bg-muted/50 p-3">
                    <p className="font-semibold">{isPremium ? activeCareDays : "🔒"}</p>
                    <p className="text-xs text-muted-foreground">วันที่ดูแล</p>
                  </div>
                </div>
                <div className="mt-5 border-t pt-4">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <p className="text-xs font-medium text-muted-foreground">กิจกรรมการดูแล 7 วันล่าสุด</p>
                    <span className="text-[11px] text-muted-foreground">รดน้ำ + ใส่ปุ๋ย</span>
                  </div>
                  <div className="h-36 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={careActivityChartData} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
                        <CartesianGrid vertical={false} strokeDasharray="3 3" />
                        <XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fontSize: 10 }} />
                        <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 10 }} />
                        <Tooltip
                          cursor={{ fill: "hsl(var(--muted))", opacity: 0.45 }}
                          contentStyle={{ borderRadius: 12, border: "1px solid hsl(var(--border))", fontSize: 12 }}
                        />
                        <Bar dataKey="activity" radius={[5, 5, 0, 0]} maxBarSize={24}>
                          {careActivityChartData.map((entry, index) => (
                            <Cell
                              key={index}
                              fill={["#315C45", "#6F8F72", "#A67C52", "#456B52", "#8FAF8B", "#7A5C3E", "#3F7352"][index]}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
              {!isPremium && (
                <div className="absolute inset-0 flex items-center justify-center bg-background/70 backdrop-blur-[2px]">
                  <div className="text-center">
                    <Badge variant="secondary" className="rounded-full">🔒 My Plant+</Badge>
                    <p className="mt-2 text-xs text-muted-foreground">อัปเกรดเพื่อดูการวิเคราะห์การดูแล</p>
                  </div>
                </div>
              )}
            </div>

            <div className="relative overflow-hidden rounded-2xl border bg-card p-5">
              <div className="flex items-center gap-2">
                <FileText className="size-5 text-primary" />
                <h3 className="font-semibold">Plant Health Report</h3>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center text-sm">
                <div className="rounded-xl bg-muted/50 p-3">
                  <p className="font-semibold">{isPremium ? healthyCount : "🔒"}</p>
                  <p className="text-xs text-muted-foreground">สุขภาพดี</p>
                </div>
                <div className="rounded-xl bg-muted/50 p-3">
                  <p className="font-semibold">{isPremium ? needsCareCount : "🔒"}</p>
                  <p className="text-xs text-muted-foreground">ต้องดูแล</p>
                </div>
                <div className="rounded-xl bg-muted/50 p-3">
                  <p className="font-semibold">{isPremium ? poorCount : "🔒"}</p>
                  <p className="text-xs text-muted-foreground">แย่</p>
                </div>
              </div>
              <p className="mt-4 text-sm text-muted-foreground">
                วิเคราะห์จากสถานะต้นไม้และประวัติ AI ในช่วง 30 วันที่ผ่านมา
              </p>
              {isPremium && recentDiagnoses.length > 0 && (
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
              )}
              {!isPremium && (
                <div className="absolute inset-0 flex items-center justify-center bg-background/70 backdrop-blur-[2px]">
                  <div className="text-center">
                    <Badge variant="secondary" className="rounded-full">🔒 My Plant+</Badge>
                    <p className="mt-2 text-xs text-muted-foreground">อัปเกรดเพื่อดูรายงานสุขภาพแบบละเอียด</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-2xl border bg-card p-5">
              <div className="flex items-center gap-2">
                <Bell className="size-5 text-primary" />
                <h3 className="font-semibold">Smart Reminder</h3>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                วิเคราะห์จากรอบการรดน้ำล่าสุดและความถี่ที่เหมาะกับแต่ละต้น
              </p>
              {!isPremium ? (
                <div className="mt-4 rounded-xl border border-dashed p-4 text-sm">
                  <p className="font-medium">🔒 ฟีเจอร์ Premium</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    My Plant+ จะช่วยจัดลำดับว่าต้นไหนควรดูแลก่อน
                  </p>
                </div>
              ) : reminderItems.length > 0 ? (
                <div className="mt-4 space-y-2">
                  {reminderItems.slice(0, 4).map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl bg-muted/50 p-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{item.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {item.wateringStatus} · รดน้ำล่าสุด {item.daysSinceWatering} วันที่แล้ว
                        </p>
                      </div>
                      <Badge variant={item.daysSinceWatering >= item.interval ? "destructive" : "secondary"}>
                        {item.daysSinceWatering >= item.interval ? "ควรดูแล" : "ใกล้ถึง"}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-4 rounded-xl bg-muted/50 p-3 text-xs text-muted-foreground">
                  ตอนนี้ยังไม่มีต้นที่ต้องได้รับการเตือนเป็นพิเศษ
                </p>
              )}
            </div>

            <div className="rounded-2xl border bg-card p-5">
              <div className="flex items-center gap-2">
                <Sprout className="size-5 text-primary" />
                <h3 className="font-semibold">Personalized Care Plan</h3>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                ตารางดูแลที่ปรับตามชนิดต้นไม้ รอบการรดน้ำ และสุขภาพปัจจุบัน
              </p>
              {!isPremium ? (
                <div className="mt-4 rounded-xl border border-dashed p-4 text-sm">
                  <p className="font-medium">🔒 ฟีเจอร์ Premium</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    อัปเกรดเพื่อดูแผนดูแลเฉพาะต้นของคุณ
                  </p>
                </div>
              ) : carePlan.length > 0 ? (
                <div className="mt-4 space-y-2">
                  {carePlan.slice(0, 4).map((item) => (
                    <div key={item.id} className="rounded-xl border p-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-medium">{item.name}</p>
                        <Badge variant="outline">{item.health}</Badge>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        รดน้ำทุก {item.interval} วัน · ครั้งล่าสุด {item.plantWateringCount} ครั้งใน 30 วัน
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        กำหนดครั้งถัดไป {new Date(item.nextWaterAt).toLocaleDateString("th-TH")}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-4 rounded-xl bg-muted/50 p-3 text-xs text-muted-foreground">
                  เพิ่มต้นไม้ใน My Plants เพื่อสร้างแผนดูแลเฉพาะต้น
                </p>
              )}
            </div>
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
