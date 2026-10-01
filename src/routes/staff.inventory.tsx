import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Search, Minus, Plus, Package } from "lucide-react";
import { toast } from "sonner";

import { BackofficeShell } from "@/components/BackofficeShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/staff/inventory")({
  component: StaffInventoryPage,
});

function StaffInventoryPage() {
  const { plants, savePlant, user, getMyShop } = useStore();
  const [ownShopId, setOwnShopId] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);

  useEffect(() => {
    if (user?.role !== "staff") return;
    void getMyShop().then((shop) => setOwnShopId(shop?.id ?? null));
  }, [getMyShop, user?.role]);

  const activePlants = useMemo(
    () =>
      plants.filter(
        (plant) => !plant.archived && (user?.role !== "staff" || plant.shop_id === ownShopId),
      ),
    [plants, ownShopId, user?.role],
  );

  const filteredPlants = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) {
      return activePlants;
    }

    return activePlants.filter(
      (plant) =>
        plant.name.toLowerCase().includes(keyword) ||
        plant.scientific_name
          .toLowerCase()
          .includes(keyword) ||
        plant.category
          .toLowerCase()
          .includes(keyword),
    );
  }, [activePlants, search]);

  const totalProducts = activePlants.length;

  const totalStock = activePlants.reduce(
    (sum, plant) => sum + plant.stock,
    0,
  );

  const lowStockCount = activePlants.filter(
    (plant) =>
      plant.stock > 0 &&
      plant.stock <= 5,
  ).length;

  const outOfStockCount = activePlants.filter(
    (plant) => plant.stock === 0,
  ).length;

  const changeStock = async (
    plantId: string,
    amount: number,
  ) => {
    const plant = plants.find(
      (item) => item.id === plantId,
    );

    if (!plant) {
      return;
    }

    const newStock = Math.max(
      0,
      plant.stock + amount,
    );

    try {
      setSavingId(plantId);

      await savePlant({
        ...plant,
        stock: newStock,
      });

      toast.success(
        `ปรับสต็อก ${plant.name} เป็น ${newStock} ต้นแล้ว`,
      );
    } catch (error) {
      console.error(
        "INVENTORY STOCK UPDATE ERROR:",
        error,
      );

      toast.error(
        "ไม่สามารถปรับสต็อกสินค้าได้",
      );
    } finally {
      setSavingId(null);
    }
  };

  return (
    <BackofficeShell title="คลังสินค้า">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">
            คลังสินค้า
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            ตรวจสอบและปรับจำนวนสินค้าคงเหลือของร้าน
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border bg-card p-5 shadow-sm">
            <p className="text-sm text-muted-foreground">
              สินค้าทั้งหมด
            </p>

            <p className="mt-2 text-3xl font-bold">
              {totalProducts.toLocaleString()}
            </p>

            <p className="mt-1 text-xs text-muted-foreground">
              รายการ
            </p>
          </div>

          <div className="rounded-2xl border bg-card p-5 shadow-sm">
            <p className="text-sm text-muted-foreground">
              จำนวนคงเหลือ
            </p>

            <p className="mt-2 text-3xl font-bold">
              {totalStock.toLocaleString()}
            </p>

            <p className="mt-1 text-xs text-muted-foreground">
              ต้น
            </p>
          </div>

          <div className="rounded-2xl border bg-card p-5 shadow-sm">
            <p className="text-sm text-muted-foreground">
              ใกล้หมด
            </p>

            <p className="mt-2 text-3xl font-bold">
              {lowStockCount.toLocaleString()}
            </p>

            <p className="mt-1 text-xs text-muted-foreground">
              เหลือไม่เกิน 5 ต้น
            </p>
          </div>

          <div className="rounded-2xl border bg-card p-5 shadow-sm">
            <p className="text-sm text-muted-foreground">
              สินค้าหมด
            </p>

            <p className="mt-2 text-3xl font-bold">
              {outOfStockCount.toLocaleString()}
            </p>

            <p className="mt-1 text-xs text-muted-foreground">
              ต้องเติมสินค้า
            </p>
          </div>
        </div>

        <div className="rounded-2xl border bg-card p-5 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold">
                รายการสินค้า
              </h2>

              <p className="text-sm text-muted-foreground">
                ปรับจำนวนสินค้าคงเหลือได้จากหน้านี้
              </p>
            </div>

            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

              <Input
                value={search}
                onChange={(e) =>
                  setSearch(e.target.value)
                }
                placeholder="ค้นหาสินค้า..."
                className="pl-9"
              />
            </div>
          </div>

          <div className="mt-5 overflow-x-auto">
            {filteredPlants.length === 0 ? (
              <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
                ไม่พบสินค้าที่ค้นหา
              </div>
            ) : (
              <table className="w-full min-w-[700px] text-sm">
                <thead>
                  <tr className="border-b text-left">
                    <th className="px-4 py-3 font-medium">
                      สินค้า
                    </th>

                    <th className="px-4 py-3 font-medium">
                      หมวดหมู่
                    </th>

                    <th className="px-4 py-3 font-medium">
                      ราคา
                    </th>

                    <th className="px-4 py-3 text-center font-medium">
                      จำนวนคงเหลือ
                    </th>

                    <th className="px-4 py-3 text-center font-medium">
                      สถานะ
                    </th>

                    <th className="px-4 py-3 text-right font-medium">
                      ปรับสต็อก
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {filteredPlants.map((plant) => {
                    const isSaving =
                      savingId === plant.id;

                    const stockStatus =
                      plant.stock === 0
                        ? "หมด"
                        : plant.stock <= 5
                          ? "ใกล้หมด"
                          : "มีสินค้า";

                    return (
                      <tr
                        key={plant.id}
                        className="border-b last:border-0"
                      >
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-3">
                            {plant.image ? (
                              <img
                                src={plant.image}
                                alt={plant.name}
                                className="h-12 w-12 rounded-xl object-cover"
                              />
                            ) : (
                              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted">
                                <Package className="h-5 w-5 text-muted-foreground" />
                              </div>
                            )}

                            <div>
                              <p className="font-medium">
                                {plant.name}
                              </p>

                              <p className="text-xs text-muted-foreground">
                                {plant.scientific_name}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-4">
                          {plant.category}
                        </td>

                        <td className="px-4 py-4">
                          ฿{plant.price.toLocaleString()}
                        </td>

                        <td className="px-4 py-4 text-center">
                          <span className="text-lg font-semibold">
                            {plant.stock.toLocaleString()}
                          </span>
                        </td>

                        <td className="px-4 py-4 text-center">
                          <span className="rounded-full border px-3 py-1 text-xs font-medium">
                            {stockStatus}
                          </span>
                        </td>

                        <td className="px-4 py-4">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="outline"
                              size="icon"
                              disabled={
                                isSaving ||
                                plant.stock === 0
                              }
                              onClick={() =>
                                void changeStock(
                                  plant.id,
                                  -1,
                                )
                              }
                            >
                              <Minus className="h-4 w-4" />
                            </Button>

                            <Button
                              variant="outline"
                              size="icon"
                              disabled={isSaving}
                              onClick={() =>
                                void changeStock(
                                  plant.id,
                                  1,
                                )
                              }
                            >
                              <Plus className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </BackofficeShell>
  );
}