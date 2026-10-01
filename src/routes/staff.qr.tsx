import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Search, QrCode } from "lucide-react";
import { BackofficeShell } from "@/components/BackofficeShell";
import { QRCodeGenerator } from "@/components/QRCodeGenerator";
import { Input } from "@/components/ui/input";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/staff/qr")({
  component: StaffQR,
});

type PlantInstance = {
  id: string;
  plant_id: string;
  qr_token: string;
  status: string;
};

function StaffQR() {
  const { plants, user, getMyShop } = useStore();
  const [ownShopId, setOwnShopId] = useState<string | null>(null);

  const [plantInstances, setPlantInstances] = useState<PlantInstance[]>([]);
  const [search, setSearch] = useState("");
  const [selectedInstanceId, setSelectedInstanceId] = useState<string | null>(
    null,
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const loadPlantInstances = async () => {
      setLoading(true);

      try {
        const shop = await getMyShop();

        if (!mounted) return;

        if (!shop || shop.status !== "approved") {
          setOwnShopId(null);
          setPlantInstances([]);
          return;
        }

        setOwnShopId(shop.id);

        const ownPlantIds = plants
          .filter((plant) => !plant.archived && plant.shop_id === shop.id)
          .map((plant) => plant.id);

        if (ownPlantIds.length === 0) {
          setPlantInstances([]);
          return;
        }

        const { data, error } = await supabase
          .from("plant_instances")
          .select("id, plant_id, qr_token, status")
          .in("plant_id", ownPlantIds)
          .order("created_at", { ascending: false });

        if (!mounted) return;

        if (error) {
          console.error("Failed to load plant instances:", error);
          setPlantInstances([]);
        } else {
          setPlantInstances(data ?? []);
        }
      } catch (error) {
        console.error("Failed to load staff QR data:", error);
        if (mounted) {
          setOwnShopId(null);
          setPlantInstances([]);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    void loadPlantInstances();

    return () => {
      mounted = false;
    };
  }, [getMyShop, plants, user?.role]);

  const activePlants = useMemo(
    () => plants.filter((plant) => !plant.archived && (user?.role !== "staff" || plant.shop_id === ownShopId)),
    [plants, ownShopId, user?.role],
  );

  const plantMap = useMemo(
    () => new Map(activePlants.map((plant) => [plant.id, plant])),
    [activePlants],
  );

  const availableInstances = useMemo(
    () =>
      plantInstances.filter((instance) => plantMap.has(instance.plant_id)),
    [plantInstances, plantMap],
  );

  const filteredInstances = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) return availableInstances;

    return availableInstances.filter((instance) => {
      const plant = plantMap.get(instance.plant_id);

      if (!plant) return false;

      return (
        plant.name.toLowerCase().includes(keyword) ||
        plant.scientific_name.toLowerCase().includes(keyword) ||
        plant.category.toLowerCase().includes(keyword) ||
        instance.qr_token.toLowerCase().includes(keyword) ||
        instance.status.toLowerCase().includes(keyword)
      );
    });
  }, [availableInstances, plantMap, search]);

  const selectedInstance =
    availableInstances.find(
      (instance) => instance.id === selectedInstanceId,
    ) ?? null;

  const selectedPlant = selectedInstance
    ? plantMap.get(selectedInstance.plant_id) ?? null
    : null;

  return (
    <BackofficeShell title="QR Code">
      <div className="space-y-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10">
              <QrCode className="size-5 text-primary" />
            </div>

            <div>
              <h1 className="text-2xl font-semibold">QR Code</h1>
              <p className="text-sm text-muted-foreground">
                สร้าง QR Code สำหรับต้นไม้แต่ละรายต้น
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <section className="rounded-2xl border bg-card p-5">
            <div className="mb-4">
              <h2 className="font-semibold">เลือกต้นไม้รายต้น</h2>

              <p className="mt-1 text-sm text-muted-foreground">
                1 QR Code = 1 Plant Instance
              </p>
            </div>

            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="ค้นหาชื่อต้นไม้หรือ QR Token..."
                className="rounded-xl pl-9"
              />
            </div>

            <div className="space-y-2">
              {loading ? (
                <div className="rounded-xl border border-dashed p-8 text-center">
                  <p className="font-medium">กำลังโหลดต้นไม้...</p>
                </div>
              ) : (
                filteredInstances.map((instance) => {
                  const plant = plantMap.get(instance.plant_id);

                  if (!plant) return null;

                  const isSelected = instance.id === selectedInstanceId;

                  return (
                    <button
                      key={instance.id}
                      type="button"
                      onClick={() => setSelectedInstanceId(instance.id)}
                      className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                        isSelected
                          ? "border-primary bg-primary/5"
                          : "hover:bg-muted/50"
                      }`}
                    >
                      <img
                        src={plant.image}
                        alt={plant.name}
                        className="size-14 rounded-xl object-cover"
                      />

                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{plant.name}</p>

                        <p className="truncate text-sm text-muted-foreground">
                          {plant.scientific_name}
                        </p>

                        <p className="truncate text-xs text-muted-foreground">
                          QR: {instance.qr_token}
                        </p>

                        <p className="text-xs text-muted-foreground">
                          สถานะ: {instance.status}
                        </p>
                      </div>

                      <QrCode className="size-5 shrink-0 text-muted-foreground" />
                    </button>
                  );
                })
              )}

              {!loading && filteredInstances.length === 0 && (
                <div className="rounded-xl border border-dashed p-8 text-center">
                  <p className="font-medium">ไม่พบต้นไม้รายต้น</p>

                  <p className="mt-1 text-sm text-muted-foreground">
                    ลองค้นหาด้วยชื่อหรือ QR Token
                  </p>
                </div>
              )}
            </div>
          </section>

          <section className="rounded-2xl border bg-card p-5">
            <div className="mb-4">
              <h2 className="font-semibold">ตัวอย่าง QR Code</h2>

              <p className="mt-1 text-sm text-muted-foreground">
                QR จะนำไปยังหน้ารายละเอียดของ Plant Instance นี้
              </p>
            </div>

            {selectedInstance && selectedPlant ? (
              <QRCodeGenerator
                qrToken={selectedInstance.qr_token}
                plantName={selectedPlant.name}
                size={220}
                showUrl
              />
            ) : (
              <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed p-6 text-center">
                <QrCode className="mb-3 size-12 text-muted-foreground" />

                <p className="font-medium">
                  เลือกต้นไม้รายต้นเพื่อสร้าง QR Code
                </p>

                <p className="mt-1 text-sm text-muted-foreground">
                  QR Code จะใช้ Token ของ Plant Instance โดยตรง
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    </BackofficeShell>
  );
}