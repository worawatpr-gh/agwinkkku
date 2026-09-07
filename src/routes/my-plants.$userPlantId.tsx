import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Droplets, Leaf, Sprout } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/States";
import { useStore } from "@/lib/store";
import { getPlant } from "@/lib/mock-data";
import { dueLabel, thaiDate, shortDate } from "@/lib/format";

export const Route = createFileRoute("/my-plants/$userPlantId")({
  head: () => ({
    meta: [
      { title: "ดูแลต้นไม้ — Campus Green" },
      { name: "description", content: "บันทึกการรดน้ำ ใส่ปุ๋ย และดูประวัติการดูแลต้นไม้ของคุณย้อนหลัง" },
      { property: "og:title", content: "ดูแลต้นไม้ — Campus Green" },
      { property: "og:description", content: "บันทึกการรดน้ำ ใส่ปุ๋ย และประวัติการดูแลต้นไม้" },
    ],
  }),
  component: PlantCarePage,
});

function PlantCarePage() {
  const { userPlantId } = Route.useParams();
  const { userPlants, careLogs, waterPlant, fertilizePlant } = useStore();
  const up = userPlants.find((x) => x.id === userPlantId);

  if (!up) {
    return (
      <EmptyState
        icon={<Sprout className="size-6" />}
        title="ไม่พบต้นไม้ต้นนี้"
        description="ต้นไม้อาจถูกลบไปแล้ว ลองกลับไปดูรายการต้นไม้ของคุณ"
        action={
          <Button asChild className="rounded-xl">
            <Link to="/my-plants">ต้นไม้ของฉัน</Link>
          </Button>
        }
      />
    );
  }

  const plant = getPlant(up.plant_id);
  const logs = careLogs.filter((l) => l.user_plant_id === up.id);

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        {plant && <img src={plant.image} alt={plant.name} className="size-20 rounded-2xl object-cover" />}
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{up.nickname}</h1>
          <p className="text-sm text-muted-foreground">{plant?.name}</p>
          <Badge variant="secondary" className="mt-1">
            สุขภาพ: {up.health}
          </Badge>
        </div>
      </div>

      <section className="card-soft space-y-3 border border-border/60 p-4">
        <div className="flex items-center gap-2 font-semibold">
          <Droplets className="size-4 text-info" /> การรดน้ำ
        </div>
        <p className="text-sm text-muted-foreground">รดน้ำล่าสุด {thaiDate(up.last_watered_at)}</p>
        <p className="text-sm text-primary">ครั้งถัดไป {dueLabel(up.next_water_at)}</p>
        <Button
          className="w-full rounded-xl"
          onClick={() => {
            waterPlant(up.id);
            toast.success("บันทึกการรดน้ำแล้ว 💧");
          }}
        >
          💧 รดน้ำแล้ว
        </Button>
      </section>

      <section className="card-soft space-y-3 border border-border/60 p-4">
        <div className="flex items-center gap-2 font-semibold">
          <Leaf className="size-4 text-primary" /> การใส่ปุ๋ย
        </div>
        <p className="text-sm text-muted-foreground">ใส่ปุ๋ยล่าสุด {thaiDate(up.last_fertilized_at)}</p>
        <p className="text-sm text-primary">ครั้งถัดไป {dueLabel(up.next_fertilize_at)}</p>
        <Button
          variant="outline"
          className="w-full rounded-xl"
          onClick={() => {
            fertilizePlant(up.id);
            toast.success("บันทึกการใส่ปุ๋ยแล้ว 🌿");
          }}
        >
          ใส่ปุ๋ยแล้ว
        </Button>
      </section>

      <section className="card-soft space-y-3 border border-border/60 p-4">
        <h2 className="font-semibold">ประวัติการดูแล</h2>
        {logs.length === 0 ? (
          <p className="text-sm text-muted-foreground">ยังไม่มีประวัติการดูแล</p>
        ) : (
          <ol className="space-y-3">
            {logs.map((l) => (
              <li key={l.id} className="flex items-center gap-3 text-sm">
                <span className="w-12 shrink-0 text-muted-foreground">{shortDate(l.created_at)}</span>
                <span className="size-2 shrink-0 rounded-full bg-primary" />
                <span>{l.type}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
