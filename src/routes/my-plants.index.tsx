import { RoleGuard } from "@/components/RoleGuard";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRightLeft, Sprout, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState, LoadingGrid } from "@/components/States";
import { useStore } from "@/lib/store";
import { dueLabel, thaiDate } from "@/lib/format";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/my-plants/")({
  head: () => ({
    meta: [
      { title: "ต้นไม้ของฉัน — AG winkkku" },
      {
        name: "description",
        content:
          "ดูแลและติดตามต้นไม้ที่คุณซื้อจาก AG winkkku พร้อมติดตามสุขภาพ การรดน้ำ และประวัติการดูแล",
      },
      {
        property: "og:title",
        content: "ต้นไม้ของฉัน — AG winkkku",
      },
      {
        property: "og:description",
        content: "ดูแลและติดตามต้นไม้ของคุณหลังการซื้อ",
      },
    ],
  }),
  component: MyPlantsPage,
});

type PendingTransfer = {
  id: string;
  plant_instance_id: string;
  from_user_id: string;
  to_user_id: string;
  status: string;
  created_at: string;
};

type PlantInstanceInfo = {
  id: string;
  plant_id: string;
  qr_token: string;
};

function MyPlantsPage() {
  const { userPlants, loading, getPlantById } = useStore();

  const [transfers, setTransfers] = useState<PendingTransfer[]>([]);
  const [plantInstances, setPlantInstances] = useState<
    PlantInstanceInfo[]
  >([]);
  const [transferLoading, setTransferLoading] = useState(true);
  const [transferError, setTransferError] = useState("");
  const [actionLoading, setActionLoading] = useState("");

  const ownedUserPlants = userPlants.filter(
    (up) => up.plant_instance_id,
  );

  const loadTransfers = async () => {
    try {
      setTransferLoading(true);
      setTransferError("");

      const {
        data: {
          user,
        },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) {
        throw userError;
      }

      if (!user) {
        setTransfers([]);
        setPlantInstances([]);
        return;
      }

      const {
        data,
        error,
      } = await supabase
        .from("plant_transfers")
        .select(
          "id, plant_instance_id, from_user_id, to_user_id, status, created_at",
        )
        .eq("to_user_id", user.id)
        .eq("status", "pending")
        .order("created_at", {
          ascending: false,
        });

      if (error) {
        throw error;
      }

      const pendingTransfers =
        (data ?? []) as PendingTransfer[];

      setTransfers(pendingTransfers);

      if (pendingTransfers.length === 0) {
        setPlantInstances([]);
        return;
      }

      const instanceIds = pendingTransfers.map(
        (transfer) => transfer.plant_instance_id,
      );

      const {
        data: instances,
        error: instancesError,
      } = await supabase
        .from("plant_instances")
        .select("id, plant_id, qr_token")
        .in("id", instanceIds);

      if (instancesError) {
        throw instancesError;
      }

      setPlantInstances(
        (instances ?? []) as PlantInstanceInfo[],
      );
    } catch (err) {
      console.error(
        "MY PLANT TRANSFERS LOAD ERROR:",
        err,
      );

      setTransferError(
        "ไม่สามารถโหลดคำขอโอนต้นไม้ได้",
      );
    } finally {
      setTransferLoading(false);
    }
  };

  useEffect(() => {
    void loadTransfers();
  }, []);

  const handleAcceptTransfer = async (
    transferId: string,
  ) => {
    try {
      setActionLoading(transferId);
      setTransferError("");

      const {
        error,
      } = await supabase.rpc(
        "accept_plant_transfer",
        {
          p_transfer_id: transferId,
        },
      );

      if (error) {
        throw error;
      }

      window.location.reload();
    } catch (err) {
      console.error(
        "ACCEPT PLANT TRANSFER ERROR:",
        err,
      );

      setTransferError(
        err instanceof Error
          ? err.message
          : "ไม่สามารถยอมรับคำขอโอนได้",
      );
    } finally {
      setActionLoading("");
    }
  };

  const handleRejectTransfer = async (
    transferId: string,
  ) => {
    try {
      setActionLoading(transferId);
      setTransferError("");

      const {
        error,
      } = await supabase.rpc(
        "reject_plant_transfer",
        {
          p_transfer_id: transferId,
        },
      );

      if (error) {
        throw error;
      }

      setTransfers((current) =>
        current.filter(
          (transfer) =>
            transfer.id !== transferId,
        ),
      );
    } catch (err) {
      console.error(
        "REJECT PLANT TRANSFER ERROR:",
        err,
      );

      setTransferError(
        err instanceof Error
          ? err.message
          : "ไม่สามารถปฏิเสธคำขอโอนได้",
      );
    } finally {
      setActionLoading("");
    }
  };

  return (
    <RoleGuard allow={["customer"]}>
      {loading ? (
        <LoadingGrid count={4} />
      ) : (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              ต้นไม้ของฉัน
            </h1>
          </div>

          {transferError && (
            <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
              {transferError}
            </div>
          )}

          {!transferLoading &&
            transfers.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <ArrowRightLeft className="size-5 text-primary" />

                  <div>
                    <h2 className="font-semibold">
                      คำขอโอนต้นไม้
                    </h2>

                    <p className="text-sm text-muted-foreground">
                      มีผู้ใช้ส่งคำขอโอนต้นไม้มาให้คุณ
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  {transfers.map((transfer) => {
                    const instance =
                      plantInstances.find(
                        (item) =>
                          item.id ===
                          transfer.plant_instance_id,
                      );

                    const plant = instance
                      ? getPlantById(instance.plant_id)
                      : undefined;

                    const isProcessing =
                      actionLoading === transfer.id;

                    return (
                      <div
                        key={transfer.id}
                        className="card-soft border border-border/60 p-4"
                      >
                        <div className="flex gap-3">
                          {plant && (
                            <img
                              src={plant.image}
                              alt={plant.name}
                              loading="lazy"
                              className="size-20 shrink-0 rounded-2xl object-cover"
                            />
                          )}

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="font-semibold">
                                {plant?.name ??
                                  "ต้นไม้"}
                              </p>

                              <Badge variant="secondary">
                                รอการตอบรับ
                              </Badge>
                            </div>

                            {instance && (
                              <p className="mt-1 text-xs text-muted-foreground">
                                QR:{" "}
                                {instance.qr_token}
                              </p>
                            )}

                            <p className="mt-1 text-xs text-muted-foreground">
                              มีคำขอโอนเข้ามา
                            </p>

                            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                              <Button
                                type="button"
                                size="sm"
                                className="rounded-xl"
                                disabled={
                                  isProcessing
                                }
                                onClick={() => {
                                  void handleAcceptTransfer(
                                    transfer.id,
                                  );
                                }}
                              >
                                {isProcessing
                                  ? "กำลังดำเนินการ..."
                                  : "ยอมรับ"}
                              </Button>

                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="rounded-xl"
                                disabled={
                                  isProcessing
                                }
                                onClick={() => {
                                  void handleRejectTransfer(
                                    transfer.id,
                                  );
                                }}
                              >
                                ปฏิเสธ
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

          <section className="rounded-2xl border border-primary/20 bg-primary/5 p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <Sparkles className="size-5 text-primary" />
                  <h2 className="font-semibold">My Plant+</h2>
                  <Badge variant="secondary">29 บาท/เดือน</Badge>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  ผู้ช่วยดูแลต้นไม้แบบฉลาดขึ้น ด้วย AI และข้อมูลเชิงลึกเฉพาะต้น
                </p>
              </div>
              <Button asChild className="rounded-xl">
                <Link to="/my-plant-plus">ดู My Plant+</Link>
              </Button>
            </div>
          </section>

          {ownedUserPlants.length === 0 ? (
            <EmptyState
              icon={<Sprout className="size-6" />}
              title="ยังไม่มีต้นไม้ของคุณ"
              description="เลือกซื้อต้นไม้จาก AG winkkku แล้วเริ่มดูแลต้นไม้ของคุณได้ทันที"
              action={
                <Button
                  asChild
                  className="rounded-xl"
                >
                  <Link to="/shop">
                    เลือกซื้อต้นไม้
                  </Link>
                </Button>
              }
            />
          ) : (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                {ownedUserPlants.map((up) => {
                  const p = getPlantById(up.plant_id);

                  return (
                    <div
                      key={up.id}
                      className="card-soft flex gap-3 border border-border/60 p-3"
                    >
                      {p && (
                        <img
                          src={up.image_url ?? p.image}
                          alt={up.nickname || p.name}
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
                          เริ่มเลี้ยง{" "}
                          {thaiDate(
                            up.started_at,
                          )}
                        </p>

                        <p className="text-xs text-muted-foreground">
                          Plant Instance:{" "}
                          {up.plant_instance_id}
                        </p>

                        <p className="text-xs text-muted-foreground">
                          รดน้ำล่าสุด{" "}
                          {thaiDate(
                            up.last_watered_at,
                          )}
                        </p>

                        <p className="text-xs text-primary">
                          รดน้ำครั้งถัดไป{" "}
                          {dueLabel(
                            up.next_water_at,
                          )}
                        </p>

                        <Button
                          asChild
                          size="sm"
                          className="mt-auto w-fit rounded-xl"
                        >
                          <Link
                            to="/my-plants/$userPlantId"
                            params={{
                              userPlantId: up.id,
                            }}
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
        </div>
      )}
    </RoleGuard>
  );
}