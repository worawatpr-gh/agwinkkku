import { RoleGuard } from "@/components/RoleGuard";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Sprout } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState, LoadingGrid } from "@/components/States";
import { useStore } from "@/lib/store";
import { getPlant } from "@/lib/mock-data";
import { dueLabel, thaiDate } from "@/lib/format";

export const Route = createFileRoute("/my-plants/")({
  head: () => ({
    meta: [
      { title: "ต้นไม้ของฉัน — Campus Green" },
      { name: "description", content: "ติดตามสุขภาพต้นไม้ วันรดน้ำล่าสุด และวันรดน้ำครั้งถัดไปของต้นไม้ทุกต้นของคุณ" },
      { property: "og:title", content: "ต้นไม้ของฉัน — Campus Green" },
      { property: "og:description", content: "ติดตามสุขภาพและตารางดูแลต้นไม้ของคุณ" },
    ],
  }),
  component: MyPlantsPage,
});

function MyPlantsPage() {
  const { userPlants, loading } = useStore();

  return (
    <RoleGuard allow={["customer"]}>
      {loading ? (
        <LoadingGrid count={4} />
      ) : userPlants.length === 0 ? (
        <EmptyState
          icon={<Sprout className="size-6" />}
          title="ยังไม่มีต้นไม้ในคอลเลกชัน"
          description="เลือกซื้อต้นไม้สักต้น แล้วเราจะช่วยเตือนคุณดูแลมันเอง"
          action={
            <Button asChild className="rounded-xl">
              <Link to="/shop">ไปที่ร้านต้นไม้</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          <h1 className="text-2xl font-bold tracking-tight">
            ต้นไม้ของฉัน
          </h1>

          <div className="grid gap-3 sm:grid-cols-2">
            {userPlants.map((up) => {
              const p = getPlant(up.plant_id);

              return (
                <div
                  key={up.id}
                  className="card-soft flex gap-3 border border-border/60 p-3"
                >
                  {p && (
                    <img
                      src={p.image}
                      alt={p.name}
                      loading="lazy"
                      className="size-24 rounded-2xl object-cover"
                    />
                  )}

                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate font-semibold">
                        {up.nickname}
                      </p>

                      <Badge
                        variant="secondary"
                        className="shrink-0"
                      >
                        {up.health}
                      </Badge>
                    </div>

                    <p className="text-xs text-muted-foreground">
                      เริ่มเลี้ยง {thaiDate(up.started_at)}
                    </p>

                    <p className="text-xs text-muted-foreground">
                      รดน้ำล่าสุด {thaiDate(up.last_watered_at)}
                    </p>

                    <p className="text-xs text-primary">
                      รดน้ำครั้งถัดไป {dueLabel(up.next_water_at)}
                    </p>

                    <Button
                      asChild
                      size="sm"
                      className="mt-auto w-fit rounded-xl"
                    >
                      <Link
                        to="/my-plants/$userPlantId"
                        params={{ userPlantId: up.id }}
                      >
                        ดูแลต้นไม้
                      </Link>
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </RoleGuard>
  );
}
