import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Check, Crown, Sparkles } from "lucide-react";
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
  const { subscription, isPremium, activateMyPlantPlus, loading } = useStore();
  const [upgrading, setUpgrading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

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
