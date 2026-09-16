import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Search, QrCode } from "lucide-react";
import { BackofficeShell } from "@/components/BackofficeShell";
import { QRCodeGenerator } from "@/components/QRCodeGenerator";
import { Input } from "@/components/ui/input";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/staff/qr")({
  component: StaffQR,
});

function StaffQR() {
  const { plants } = useStore();
  const [search, setSearch] = useState("");
  const [selectedPlantId, setSelectedPlantId] = useState<string | null>(null);

  const activePlants = useMemo(
    () => plants.filter((plant) => !plant.archived),
    [plants],
  );

  const filteredPlants = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) return activePlants;

    return activePlants.filter(
      (plant) =>
        plant.name.toLowerCase().includes(keyword) ||
        plant.scientific_name.toLowerCase().includes(keyword) ||
        plant.category.toLowerCase().includes(keyword),
    );
  }, [activePlants, search]);

  const selectedPlant =
    activePlants.find((plant) => plant.id === selectedPlantId) ?? null;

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
                สร้าง QR Code สำหรับติดป้ายหน้าต้นไม้
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <section className="rounded-2xl border bg-card p-5">
            <div className="mb-4">
              <h2 className="font-semibold">เลือกต้นไม้</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                เลือกต้นไม้ที่ต้องการสร้าง QR Code
              </p>
            </div>

            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="ค้นหาชื่อต้นไม้..."
                className="rounded-xl pl-9"
              />
            </div>

            <div className="space-y-2">
              {filteredPlants.map((plant) => {
                const isSelected = plant.id === selectedPlantId;

                return (
                  <button
                    key={plant.id}
                    type="button"
                    onClick={() => setSelectedPlantId(plant.id)}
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

                      <p className="text-xs text-muted-foreground">
                        {plant.category}
                      </p>
                    </div>

                    <QrCode className="size-5 shrink-0 text-muted-foreground" />
                  </button>
                );
              })}

              {filteredPlants.length === 0 && (
                <div className="rounded-xl border border-dashed p-8 text-center">
                  <p className="font-medium">ไม่พบต้นไม้</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    ลองค้นหาด้วยชื่อหรือหมวดหมู่สินค้า
                  </p>
                </div>
              )}
            </div>
          </section>

          <section className="rounded-2xl border bg-card p-5">
            <div className="mb-4">
              <h2 className="font-semibold">ตัวอย่าง QR Code</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                QR จะนำลูกค้าไปยังหน้ารายละเอียดต้นไม้
              </p>
            </div>

            {selectedPlant ? (
              <QRCodeGenerator
                plantId={selectedPlant.id}
                plantName={selectedPlant.name}
                size={220}
                showUrl
              />
            ) : (
              <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed p-6 text-center">
                <QrCode className="mb-3 size-12 text-muted-foreground" />

                <p className="font-medium">
                  เลือกต้นไม้เพื่อสร้าง QR Code
                </p>

                <p className="mt-1 text-sm text-muted-foreground">
                  QR Code สามารถดาวน์โหลดเป็นไฟล์ PNG ได้
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    </BackofficeShell>
  );
}