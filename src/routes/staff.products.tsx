import {
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  Archive,
  Edit,
  Plus,
  RotateCcw,
  Search,
  Package,
} from "lucide-react";
import { toast } from "sonner";

import { BackofficeShell } from "@/components/BackofficeShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { supabase } from "@/lib/supabase";
import { useStore } from "@/lib/store";
import { uploadPlantImage } from "@/lib/supabase-data";
import type {
  Difficulty,
  LightLevel,
  Plant,
} from "@/lib/types";

import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute(
  "/staff/products",
)({
  component: StaffProductsPage,
});

function StaffProductsPage() {
  const {
    plants,
    savePlant,
    getMyShop,
    user,
  } = useStore();

  const [ownShopId, setOwnShopId] = useState<string | null>(null);

  const [
    archivedPlants,
    setArchivedPlants,
  ] = useState<Plant[]>([]);

  const [
    showArchived,
    setShowArchived,
  ] = useState(false);

  const [
    search,
    setSearch,
  ] = useState("");

  const [
    editingPlant,
    setEditingPlant,
  ] = useState<Plant | null>(null);

  const [
    isDialogOpen,
    setIsDialogOpen,
  ] = useState(false);

  useEffect(() => {
    const loadShop = async () => {
      try {
        const shop = await getMyShop();
        setOwnShopId(shop?.status === "approved" ? shop.id : null);
      } catch (error) {
        console.error("LOAD STAFF SHOP ERROR:", error);
        setOwnShopId(null);
      }
    };

    void loadShop();
  }, [getMyShop]);

  /**
   * =======================================================
   * LOAD ARCHIVED PLANTS
   * =======================================================
   */

  const loadArchivedPlants =
    async () => {
      if (!ownShopId) {
        setArchivedPlants([]);
        return;
      }

      try {
        const {
          data,
          error,
        } = await supabase
          .from("plants")
          .select("*")
          .eq("archived", true)
          .eq("shop_id", ownShopId)
          .order("created_at", {
            ascending: true,
          });

        if (error) {
          console.error(
            "LOAD ARCHIVED ERROR:",
            error,
          );

          throw error;
        }

        if (!data) {
          setArchivedPlants([]);
          return;
        }

        const plantIds =
          data.map(
            (plant) => plant.id,
          );

        let careData: any[] = [];

        if (plantIds.length > 0) {
          const {
            data: care,
            error: careError,
          } = await supabase
            .from("plant_care_info")
            .select("*")
            .in(
              "plant_id",
              plantIds,
            );

          if (careError) {
            console.error(
              "LOAD CARE INFO ERROR:",
              careError,
            );
          }

          careData = care ?? [];
        }

        const mappedPlants: Plant[] =
          data.map((row) => {
            const care =
              careData.find(
                (item) =>
                  item.plant_id ===
                  row.id,
              );

            return {
              id: row.id,
              name: row.name ?? "",
              scientific_name:
                row.scientific_name ??
                "",
              price: Number(
                row.price ?? 0,
              ),
              image: row.image ?? "",
              category:
                row.category ?? "",
              description:
                row.description ?? "",
              light:
                (row.light ??
                  "รำไร") as LightLevel,
              watering_frequency_days:
                Number(
                  row.watering_frequency_days ??
                    7,
                ),
              watering_label:
                row.watering_label ??
                "",
              difficulty:
                (row.difficulty ??
                  "ง่าย") as Difficulty,
              size:
                row.size ?? "",
              stock: Number(
                row.stock ?? 0,
              ),
              rating: Number(
                row.rating ?? 0,
              ),
              review_count:
                Number(
                  row.review_count ??
                    0,
                ),
              sold: Number(
                row.sold ?? 0,
              ),
              archived:
                Boolean(
                  row.archived,
                ),
              shop_id: row.shop_id ?? null,
              care: {
                plant_id: row.id,
                watering:
                  care?.watering ??
                  "",
                light:
                  care?.light ?? "",
                soil:
                  care?.soil ?? "",
                fertilizer:
                  care?.fertilizer ??
                  "",
                temperature:
                  care?.temperature ??
                  "",
              },
            };
          });

        setArchivedPlants(
          mappedPlants,
        );
      } catch (error) {
        console.error(
          "โหลดสินค้า Archived ไม่สำเร็จ",
          error,
        );

        toast.error(
          "ไม่สามารถโหลดสินค้า Archived ได้",
        );
      }
    };

  /**
   * =======================================================
   * LOAD ARCHIVED WHEN TAB CHANGES
   * =======================================================
   */

  useEffect(() => {
    if (showArchived) {
      loadArchivedPlants();
    }
  }, [showArchived]);

  /**
   * =======================================================
   * DISPLAYED PLANTS
   * =======================================================
   */

  const displayedPlants =
    useMemo(() => {
      const source =
        showArchived
          ? archivedPlants
          : plants.filter(
              (plant) =>
                !plant.archived && (user?.role !== "staff" || plant.shop_id === ownShopId),
            );

      const keyword =
        search
          .trim()
          .toLowerCase();

      if (!keyword) {
        return source;
      }

      return source.filter(
        (plant) =>
          plant.name
            .toLowerCase()
            .includes(keyword) ||
          plant.scientific_name
            .toLowerCase()
            .includes(keyword) ||
          plant.category
            .toLowerCase()
            .includes(keyword),
      );
    }, [
      plants,
      archivedPlants,
      showArchived,
      search,
      ownShopId,
      user?.role,
    ]);

  /**
   * =======================================================
   * OPEN ADD
   * =======================================================
   */

  const handleAdd = () => {
    setEditingPlant(null);
    setIsDialogOpen(true);
  };

  /**
   * =======================================================
   * OPEN EDIT
   * =======================================================
   */

  const handleEdit = (
    plant: Plant,
  ) => {
    setEditingPlant(plant);
    setIsDialogOpen(true);
  };

  /**
   * =======================================================
   * SAVE
   * =======================================================
   */

  const handleSave = async (
    plant: Plant,
  ) => {
    try {
      await savePlant(
        plant,
      );

      setIsDialogOpen(false);

      if (showArchived) {
        await loadArchivedPlants();
      }

      toast.success(
        editingPlant
          ? "แก้ไขสินค้าเรียบร้อยแล้ว"
          : "เพิ่มสินค้าเรียบร้อยแล้ว",
      );
    } catch (error) {
      console.error(
        "Save plant ไม่สำเร็จ:",
        error,
      );

      toast.error(
        "ไม่สามารถบันทึกสินค้าได้",
      );
    }
  };

  /**
   * =======================================================
   * ARCHIVE
   * =======================================================
   */

  const handleArchive = async (
    plant: Plant,
  ) => {
    const confirmed =
      window.confirm(
        `ต้องการเก็บ "${plant.name}" เข้าคลังสินค้าที่เก็บถาวรหรือไม่?`,
      );

    if (!confirmed) {
      return;
    }

    try {
      const {
        error,
      } = await supabase
        .from("plants")
        .update({
          archived: true,
        })
        .eq("id", plant.id);

      if (error) {
        console.error(
          "ARCHIVE SUPABASE ERROR:",
          error,
        );

        throw error;
      }

      toast.success(
        "เก็บสินค้าเข้าคลังถาวรแล้ว",
      );

      window.location.reload();
    } catch (error) {
      console.error(
        "Archive ไม่สำเร็จ:",
        error,
      );

      toast.error(
        "ไม่สามารถเก็บสินค้าได้ กรุณาตรวจสอบ Supabase และ RLS",
      );
    }
  };

  /**
   * =======================================================
   * RESTORE
   * =======================================================
   */

  const handleRestore = async (
    plant: Plant,
  ) => {
    const confirmed =
      window.confirm(
        `ต้องการนำ "${plant.name}" กลับมาแสดงในร้านหรือไม่?`,
      );

    if (!confirmed) {
      return;
    }

    try {
      const {
        error,
      } = await supabase
        .from("plants")
        .update({
          archived: false,
        })
        .eq("id", plant.id);

      if (error) {
        console.error(
          "RESTORE SUPABASE ERROR:",
          error,
        );

        throw error;
      }

      toast.success(
        "นำสินค้ากลับมาแสดงในร้านแล้ว",
      );

      /*
       * Reload เพื่อให้ Store
       * โหลดข้อมูล plants ใหม่จาก Supabase
       */
      window.location.reload();
    } catch (error) {
      console.error(
        "Restore ไม่สำเร็จ:",
        error,
      );

      toast.error(
        "ไม่สามารถนำสินค้ากลับมาได้ กรุณาตรวจสอบ Supabase และ RLS",
      );
    }
  };

  /**
   * =======================================================
   * STATS
   * =======================================================
   */

  const staffPlants = useMemo(
    () =>
      plants.filter(
        (plant) =>
          !plant.archived &&
          (user?.role !== "staff" || plant.shop_id === ownShopId),
      ),
    [plants, ownShopId, user?.role],
  );

  const activeCount = staffPlants.length;

  const archivedCount = archivedPlants.length;

  const totalStock = staffPlants.reduce(
        (sum, plant) =>
          sum + plant.stock,
        0,
      );

  /**
   * =======================================================
   * RENDER
   * =======================================================
   */

  return (
    <BackofficeShell title="จัดการสินค้า">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-bold">
              จัดการสินค้า
            </h1>

            <p className="text-muted-foreground">
              เพิ่ม แก้ไข จัดการสต็อก
              และคลังสินค้าที่เก็บถาวร
            </p>
          </div>

          {!showArchived && (
            <Button
              onClick={
                handleAdd
              }
            >
              <Plus className="mr-2 h-4 w-4" />
              เพิ่มสินค้า
            </Button>
          )}
        </div>

        {/* Stats */}
        <div className="grid gap-4 md:grid-cols-3">
          <StatCard
            label="สินค้าที่กำลังแสดง"
            value={
              activeCount
            }
          />

          <StatCard
            label="สินค้า Archived"
            value={
              archivedCount
            }
          />

          <StatCard
            label="จำนวนสินค้าคงเหลือ"
            value={
              totalStock
            }
          />
        </div>

        {/* Toggle */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex gap-2">
            <Button
              variant={
                !showArchived
                  ? "default"
                  : "outline"
              }
              onClick={() =>
                setShowArchived(
                  false,
                )
              }
            >
              สินค้าที่กำลังแสดง
            </Button>

            <Button
              variant={
                showArchived
                  ? "default"
                  : "outline"
              }
              onClick={() =>
                setShowArchived(
                  true,
                )
              }
            >
              <Archive className="mr-2 h-4 w-4" />
              Archived
            </Button>
          </div>

          {/* Search */}
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

            <Input
              value={search}
              onChange={(event) =>
                setSearch(
                  event.target.value,
                )
              }
              placeholder="ค้นหาชื่อสินค้า..."
              className="pl-9"
            />
          </div>
        </div>

        {/* Products */}
        <Card>
          <CardHeader>
            <CardTitle>
              {showArchived
                ? "สินค้าที่เก็บถาวร"
                : "สินค้าที่กำลังแสดง"}
            </CardTitle>
          </CardHeader>

          <CardContent>
            {displayedPlants.length ===
            0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <Package className="mb-4 h-12 w-12 text-muted-foreground" />

                <h3 className="text-lg font-semibold">
                  ไม่พบสินค้า
                </h3>

                <p className="mt-1 text-sm text-muted-foreground">
                  {showArchived
                    ? "ยังไม่มีสินค้าในคลังถาวร"
                    : "ยังไม่มีสินค้าที่กำลังแสดง"}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b text-left text-sm text-muted-foreground">
                      <th className="px-4 py-3">
                        สินค้า
                      </th>

                      <th className="px-4 py-3">
                        หมวดหมู่
                      </th>

                      <th className="px-4 py-3">
                        ราคา
                      </th>

                      <th className="px-4 py-3">
                        สต็อก
                      </th>

                      <th className="px-4 py-3">
                        สถานะ
                      </th>

                      <th className="px-4 py-3 text-right">
                        จัดการ
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {displayedPlants.map(
                      (plant) => (
                        <tr
                          key={
                            plant.id
                          }
                          className="border-b last:border-0"
                        >
                          {/* Product */}
                          <td className="px-4 py-4">
                            <div className="flex items-center gap-3">
                              <div className="h-14 w-14 overflow-hidden rounded-lg bg-muted">
                                {plant.image ? (
                                  <img
                                    src={
                                      plant.image
                                    }
                                    alt={
                                      plant.name
                                    }
                                    className="h-full w-full object-cover"
                                    onError={(
                                      event,
                                    ) => {
                                      event.currentTarget.style.display =
                                        "none";
                                    }}
                                  />
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center">
                                    <Package className="h-6 w-6 text-muted-foreground" />
                                  </div>
                                )}
                              </div>

                              <div>
                                <p className="font-medium">
                                  {
                                    plant.name
                                  }
                                </p>

                                <p className="text-sm text-muted-foreground">
                                  {
                                    plant.scientific_name
                                  }
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* Category */}
                          <td className="px-4 py-4">
                            {
                              plant.category
                            }
                          </td>

                          {/* Price */}
                          <td className="px-4 py-4">
                            ฿
                            {plant.price.toLocaleString(
                              "th-TH",
                            )}
                          </td>

                          {/* Stock */}
                          <td className="px-4 py-4">
                            {plant.stock}
                          </td>

                          {/* Status */}
                          <td className="px-4 py-4">
                            {plant.archived ? (
                              <span className="rounded-full bg-muted px-3 py-1 text-xs">
                                Archived
                              </span>
                            ) : (
                              <span className="rounded-full bg-green-100 px-3 py-1 text-xs text-green-700">
                                กำลังแสดง
                              </span>
                            )}
                          </td>

                          {/* Actions */}
                          <td className="px-4 py-4">
                            <div className="flex justify-end gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  handleEdit(
                                    plant,
                                  )
                                }
                              >
                                <Edit className="mr-2 h-4 w-4" />
                                แก้ไข
                              </Button>

                              {showArchived ? (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    handleRestore(
                                      plant,
                                    )
                                  }
                                >
                                  <RotateCcw className="mr-2 h-4 w-4" />
                                  เรียกคืน
                                </Button>
                              ) : (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    handleArchive(
                                      plant,
                                    )
                                  }
                                >
                                  <Archive className="mr-2 h-4 w-4" />
                                  Archive
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ),
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Edit / Add Dialog */}
        <Dialog
          open={isDialogOpen}
          onOpenChange={
            setIsDialogOpen
          }
        >
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {editingPlant
                  ? "แก้ไขสินค้า"
                  : "เพิ่มสินค้า"}
              </DialogTitle>
            </DialogHeader>

            <PlantForm
              plant={
                editingPlant
              }
              onCancel={() =>
                setIsDialogOpen(
                  false,
                )
              }
              onSave={
                handleSave
              }
            />
          </DialogContent>
        </Dialog>
      </div>
    </BackofficeShell>
  );
}

/**
 * =======================================================
 * STAT CARD
 * =======================================================
 */

function StatCard({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <Card>
      <CardContent className="p-6">
        <p className="text-sm text-muted-foreground">
          {label}
        </p>

        <p className="mt-2 text-3xl font-bold">
          {value.toLocaleString(
            "th-TH",
          )}
        </p>
      </CardContent>
    </Card>
  );
}

/**
 * =======================================================
 * PLANT FORM
 * =======================================================
 */

function PlantForm({
  plant,
  onCancel,
  onSave,
}: {
  plant: Plant | null;
  onCancel: () => void;
  onSave: (
    plant: Plant,
  ) => Promise<void>;
}) {
  const [
    form,
    setForm,
  ] = useState<Plant>(() => {
    if (plant) {
      return plant;
    }

    return {
      id: crypto.randomUUID(),
      name: "",
      scientific_name: "",
      price: 0,
      image: "",
      category: "",
      description: "",
      light: "รำไร",
      watering_frequency_days: 7,
      watering_label: "",
      difficulty: "ง่าย",
      size: "",
      stock: 0,
      rating: 0,
      review_count: 0,
      sold: 0,
      archived: false,
      shop_id: null,
      care: {
        plant_id: "",
        watering: "",
        light: "",
        soil: "",
        fertilizer: "",
        temperature: "",
      },
    };
  });

  const [
    imageFile,
    setImageFile,
  ] = useState<File | null>(null);

  const [
    imagePreview,
    setImagePreview,
  ] = useState(plant?.image ?? "");

  const [
    isUploading,
    setIsUploading,
  ] = useState(false);

  useEffect(() => {
    return () => {
      if (imagePreview.startsWith("blob:")) {
        URL.revokeObjectURL(
          imagePreview,
        );
      }
    };
  }, [imagePreview]);

  const updateField = <
    K extends keyof Plant
  >(
    key: K,
    value: Plant[K],
  ) => {
    setForm(
      (current) => ({
        ...current,
        [key]: value,
      }),
    );
  };

  const updateCareField = <
    K extends keyof Plant["care"]
  >(
    key: K,
    value: Plant["care"][K],
  ) => {
    setForm(
      (current) => ({
        ...current,
        care: {
          ...current.care,
          plant_id:
            current.id,
          [key]: value,
        },
      }),
    );
  };

  const handleImageChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    if (!file.type.startsWith("image/")) {
      toast.error(
        "กรุณาเลือกไฟล์รูปภาพเท่านั้น",
      );
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error(
        "ขนาดรูปภาพต้องไม่เกิน 5 MB",
      );
      event.target.value = "";
      return;
    }

    setImageFile(file);
    setImagePreview(
      URL.createObjectURL(file),
    );
  };

  const submit = async (
    event: React.FormEvent,
  ) => {
    event.preventDefault();

    if (!form.name.trim()) {
      toast.error(
        "กรุณากรอกชื่อสินค้า",
      );
      return;
    }

    if (!form.category.trim()) {
      toast.error(
        "กรุณากรอกหมวดหมู่",
      );
      return;
    }

        let imageUrl = form.image.trim();

    if (imageFile) {
      setIsUploading(true);

      try {
        imageUrl = await uploadPlantImage(
          imageFile,
          form.id,
        );
      } catch (error) {
        console.error(
          "Upload plant image ไม่สำเร็จ:",
          error,
        );

        toast.error(
          "อัปโหลดรูปภาพไม่สำเร็จ",
        );

        return;
      } finally {
        setIsUploading(false);
      }
    }

    await onSave({
      ...form,
      name: form.name.trim(),
      scientific_name:
        form.scientific_name.trim(),
      category:
        form.category.trim(),
      description:
        form.description.trim(),
      image: imageUrl,
      watering_label:
        form.watering_label.trim(),
      size:
        form.size.trim(),
      care: {
        ...form.care,
        plant_id: form.id,
      },
    });
  };

  return (
    <form
      onSubmit={submit}
      className="space-y-6"
    >
      {/* Basic Information */}
      <div className="space-y-4">
        <h3 className="font-semibold">
          ข้อมูลสินค้า
        </h3>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <label className="text-sm font-medium">
              ชื่อสินค้า
            </label>

            <Input
              value={form.name}
              onChange={(event) =>
                updateField(
                  "name",
                  event.target.value,
                )
              }
              placeholder="เช่น มอนสเตอร่า"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">
              ชื่อวิทยาศาสตร์
            </label>

            <Input
              value={
                form.scientific_name
              }
              onChange={(event) =>
                updateField(
                  "scientific_name",
                  event.target.value,
                )
              }
              placeholder="Monstera deliciosa"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">
              ราคา
            </label>

            <Input
              type="number"
              min="0"
              value={form.price}
              onChange={(event) =>
                updateField(
                  "price",
                  Number(
                    event.target.value,
                  ),
                )
              }
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">
              สต็อก
            </label>

            <Input
              type="number"
              min="0"
              value={form.stock}
              onChange={(event) =>
                updateField(
                  "stock",
                  Number(
                    event.target.value,
                  ),
                )
              }
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">
              หมวดหมู่
            </label>

            <Input
              value={
                form.category
              }
              onChange={(event) =>
                updateField(
                  "category",
                  event.target.value,
                )
              }
              placeholder="เช่น ไม้ใบ"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">
              ขนาด
            </label>

            <Input
              value={form.size}
              onChange={(event) =>
                updateField(
                  "size",
                  event.target.value,
                )
              }
              placeholder="เช่น กลาง"
            />
          </div>
        </div>

        <div className="space-y-3">
  <label className="text-sm font-medium">
    รูปต้นไม้
  </label>

  {imagePreview ? (
    <div className="overflow-hidden rounded-lg border bg-muted">
      <img
        src={imagePreview}
        alt={
          form.name ||
          "ตัวอย่างรูปสินค้า"
        }
        className="h-48 w-full object-cover"
      />
    </div>
  ) : (
    <div className="flex h-48 items-center justify-center rounded-lg border bg-muted text-sm text-muted-foreground">
      ยังไม่มีรูปต้นไม้
    </div>
  )}

  <Input
    type="file"
    accept="image/jpeg,image/png,image/webp"
    onChange={
      handleImageChange
    }
    disabled={isUploading}
  />

  <p className="text-xs text-muted-foreground">
    รองรับ JPG, PNG และ WebP ขนาดไม่เกิน 5 MB
  </p>
</div>

        <div className="space-y-2">
          <label className="text-sm font-medium">
            รายละเอียด
          </label>

          <textarea
            value={
              form.description
            }
            onChange={(event) =>
              updateField(
                "description",
                event.target.value,
              )
            }
            className="min-h-24 w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
            placeholder="รายละเอียดสินค้า..."
          />
        </div>
      </div>

      {/* Plant Characteristics */}
      <div className="space-y-4">
        <h3 className="font-semibold">
          ข้อมูลการดูแล
        </h3>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <label className="text-sm font-medium">
              แสง
            </label>

            <Select
              value={form.light}
              onValueChange={(
                value,
              ) =>
                updateField(
                  "light",
                  value as LightLevel,
                )
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="แสงน้อย">
                  แสงน้อย
                </SelectItem>

                <SelectItem value="รำไร">
                  รำไร
                </SelectItem>

                <SelectItem value="แสงจัด">
                  แสงจัด
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">
              ความยาก
            </label>

            <Select
              value={
                form.difficulty
              }
              onValueChange={(
                value,
              ) =>
                updateField(
                  "difficulty",
                  value as Difficulty,
                )
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="ง่าย">
                  ง่าย
                </SelectItem>

                <SelectItem value="ปานกลาง">
                  ปานกลาง
                </SelectItem>

                <SelectItem value="ยาก">
                  ยาก
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">
              รดน้ำทุกกี่วัน
            </label>

            <Input
              type="number"
              min="1"
              value={
                form.watering_frequency_days
              }
              onChange={(event) =>
                updateField(
                  "watering_frequency_days",
                  Number(
                    event.target.value,
                  ),
                )
              }
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">
              คำอธิบายการรดน้ำ
            </label>

            <Input
              value={
                form.watering_label
              }
              onChange={(event) =>
                updateField(
                  "watering_label",
                  event.target.value,
                )
              }
              placeholder="เช่น ทุก 7 วัน"
            />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <label className="text-sm font-medium">
              การรดน้ำ
            </label>

            <Input
              value={
                form.care.watering
              }
              onChange={(event) =>
                updateCareField(
                  "watering",
                  event.target.value,
                )
              }
              placeholder="รายละเอียดการรดน้ำ"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">
              แสงที่เหมาะสม
            </label>

            <Input
              value={
                form.care.light
              }
              onChange={(event) =>
                updateCareField(
                  "light",
                  event.target.value,
                )
              }
              placeholder="รายละเอียดแสง"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">
              ดิน
            </label>

            <Input
              value={
                form.care.soil
              }
              onChange={(event) =>
                updateCareField(
                  "soil",
                  event.target.value,
                )
              }
              placeholder="ชนิดดินที่เหมาะสม"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">
              ปุ๋ย
            </label>

            <Input
              value={
                form.care.fertilizer
              }
              onChange={(event) =>
                updateCareField(
                  "fertilizer",
                  event.target.value,
                )
              }
              placeholder="คำแนะนำการใส่ปุ๋ย"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">
              อุณหภูมิ
            </label>

            <Input
              value={
                form.care.temperature
              }
              onChange={(event) =>
                updateCareField(
                  "temperature",
                  event.target.value,
                )
              }
              placeholder="เช่น 18-30°C"
            />
          </div>
        </div>
      </div>

      {/* Buttons */}
      <div className="flex justify-end gap-2 border-t pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={
            onCancel
          }
        >
          ยกเลิก
        </Button>

        <Button
  type="submit"
  disabled={isUploading}
>
  {isUploading
    ? "กำลังอัปโหลดรูป..."
    : plant
      ? "บันทึกการแก้ไข"
      : "เพิ่มสินค้า"}
</Button>
      </div>
    </form>
  );
}