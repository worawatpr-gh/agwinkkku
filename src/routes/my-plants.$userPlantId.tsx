import { supabase } from "@/lib/supabase";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Droplets,
  Leaf,
  Sprout,
  ArrowRightLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/States";
import { useStore } from "@/lib/store";
import { dueLabel, thaiDate, shortDate } from "@/lib/format";

export const Route = createFileRoute("/my-plants/$userPlantId")({
  head: () => ({
    meta: [
      { title: "ดูแลต้นไม้ — Campus Green" },
      {
        name: "description",
        content:
          "บันทึกการรดน้ำ ใส่ปุ๋ย และดูประวัติการดูแลต้นไม้ของคุณย้อนหลัง",
      },
      {
        property: "og:title",
        content: "ดูแลต้นไม้ — Campus Green",
      },
      {
        property: "og:description",
        content:
          "บันทึกการรดน้ำ ใส่ปุ๋ย และประวัติการดูแลต้นไม้",
      },
    ],
  }),
  component: PlantCarePage,
});

type PendingTransfer = {
  id: string;
  plant_instance_id: string;
  from_user_id: string;
  to_user_id: string;
  status: string;
};

function PlantCarePage() {
  const { userPlantId } = Route.useParams();

  const {
    userPlants,
    careLogs,
    waterPlant,
    fertilizePlant,
    getPlantById,
    updateUserPlantProfile,
  } = useStore();

  const up = userPlants.find(
    (x) => x.id === userPlantId,
  );

  const [qrToken, setQrToken] =
    useState<string | null>(null);

  const [transferEmail, setTransferEmail] =
    useState("");

  const [transferLoading, setTransferLoading] =
    useState(false);

  const [pendingTransfer, setPendingTransfer] =
    useState<PendingTransfer | null>(null);

  const [pendingTransferLoading, setPendingTransferLoading] =
    useState(true);

  const [editingProfile, setEditingProfile] = useState(false);
  const [profileNickname, setProfileNickname] = useState("");
  const [profileDescription, setProfileDescription] = useState("");
  const [profileFile, setProfileFile] = useState<File | null>(null);
  const [profilePreview, setProfilePreview] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);

  useEffect(() => {
    if (!up) return;
    setProfileNickname(up.nickname);
    setProfileDescription(up.description ?? "");
    setProfilePreview(up.image_url ?? "");
  }, [up?.id, up?.nickname, up?.description, up?.image_url]);

  useEffect(() => {
    if (!up?.plant_instance_id) {
      setQrToken(null);
      setPendingTransfer(null);
      setPendingTransferLoading(false);
      return;
    }

    const loadPlantData = async () => {
      setPendingTransferLoading(true);

      const {
        data: qrData,
        error: qrError,
      } = await supabase
        .from("plant_instances")
        .select("qr_token")
        .eq("id", up.plant_instance_id)
        .maybeSingle();

      if (qrError) {
        console.error(
          "QR TOKEN LOAD ERROR:",
          qrError,
        );
        setQrToken(null);
      } else {
        setQrToken(qrData?.qr_token ?? null);
      }

      const {
        data: transferData,
        error: transferError,
      } = await supabase
        .from("plant_transfers")
        .select(
          "id, plant_instance_id, from_user_id, to_user_id, status",
        )
        .eq(
          "plant_instance_id",
          up.plant_instance_id,
        )
        .eq("status", "pending")
        .maybeSingle();

      if (transferError) {
        console.error(
          "PENDING TRANSFER LOAD ERROR:",
          transferError,
        );
        setPendingTransfer(null);
      } else {
        setPendingTransfer(
          transferData as PendingTransfer | null,
        );
      }

      setPendingTransferLoading(false);
    };

    void loadPlantData();
  }, [up?.plant_instance_id]);

  if (!up) {
    return (
      <EmptyState
        icon={<Sprout className="size-6" />}
        title="ไม่พบต้นไม้ต้นนี้"
        description="ต้นไม้อาจถูกลบไปแล้ว ลองกลับไปดูรายการต้นไม้ของคุณ"
        action={
          <Button asChild className="rounded-xl">
            <Link to="/my-plants">
              ต้นไม้ของฉัน
            </Link>
          </Button>
        }
      />
    );
  }

  const plant = getPlantById(up.plant_id);

  const logs = careLogs.filter(
    (l) => l.user_plant_id === up.id,
  );

  const onPickProfileImage = (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("กรุณาเลือกไฟล์รูปภาพ");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("รูปภาพต้องมีขนาดไม่เกิน 5 MB");
      return;
    }
    setProfileFile(file);
    setProfilePreview(URL.createObjectURL(file));
  };

  const savePlantProfile = async () => {
    if (!profileNickname.trim()) {
      toast.error("กรุณาระบุชื่อต้นไม้");
      return;
    }
    try {
      setProfileSaving(true);
      let imageUrl = up.image_url ?? null;
      if (profileFile) {
        const extension = profileFile.name.split(".").pop()?.toLowerCase() || "jpg";
        const path = "user-plants/" + up.id + "/" + Date.now() + "-" +
          Math.random().toString(36).slice(2) + "." + extension;
        const { error: uploadError } = await supabase.storage
          .from("plant-images")
          .upload(path, profileFile, { cacheControl: "3600", upsert: false,
            ...(profileFile.type ? { contentType: profileFile.type } : {}) });
        if (uploadError) throw uploadError;
        const { data: publicData } = supabase.storage.from("plant-images").getPublicUrl(path);
        if (!publicData.publicUrl) throw new Error("ไม่สามารถสร้าง URL รูปภาพได้");
        imageUrl = publicData.publicUrl;
      }
      await updateUserPlantProfile(up.id, {
        nickname: profileNickname,
        description: profileDescription,
        image_url: imageUrl,
      });
      setProfileFile(null);
      setEditingProfile(false);
      toast.success("บันทึกข้อมูลต้นไม้แล้ว");
    } catch (error) {
      console.error("SAVE PLANT PROFILE ERROR:", error);
      toast.error(error instanceof Error ? error.message : "บันทึกข้อมูลต้นไม้ไม่สำเร็จ");
    } finally {
      setProfileSaving(false);
    }
  };

  const handleTransfer = async () => {
    const email = transferEmail.trim().toLowerCase();

    if (!email) {
      toast.error("กรุณากรอกอีเมลของผู้รับโอน");
      return;
    }

    if (!up.plant_instance_id) {
      toast.error(
        "ต้นไม้นี้ยังไม่ได้เชื่อมกับ Plant Instance",
      );
      return;
    }

    if (pendingTransfer) {
      toast.info(
        "ต้นไม้นี้มีคำขอโอนที่รอการตอบรับอยู่แล้ว",
      );
      return;
    }

    try {
      setTransferLoading(true);

      const {
        data: receiver,
        error: receiverError,
      } = await supabase.rpc(
        "find_transfer_recipient",
        {
          p_email: email,
        },
      );

      if (receiverError) {
        console.error(
          "TRANSFER RECEIVER LOOKUP ERROR:",
          receiverError,
        );

        toast.error(
          receiverError.message ||
            "ไม่สามารถตรวจสอบผู้รับโอนได้",
        );
        return;
      }

      const recipient =
        Array.isArray(receiver)
          ? receiver[0]
          : receiver;

      if (!recipient) {
        toast.error(
          "ไม่พบผู้ใช้ที่ใช้อีเมลนี้ในระบบ",
        );
        return;
      }

      const {
        error: transferError,
      } = await supabase.rpc(
        "transfer_plant",
        {
          p_plant_instance_id:
            up.plant_instance_id,
          p_to_user_id: recipient.id,
        },
      );

      if (transferError) {
        console.error(
          "TRANSFER PLANT ERROR:",
          transferError,
        );

        toast.error(
          transferError.message ||
            "ส่งคำขอโอนไม่สำเร็จ",
        );
        return;
      }

      setPendingTransfer({
        id: "",
        plant_instance_id:
          up.plant_instance_id,
        from_user_id: up.user_id,
        to_user_id: recipient.id,
        status: "pending",
      });

      setTransferEmail("");

      toast.success(
        `ส่งคำขอโอนให้ ${email} แล้ว`,
      );

      toast.info(
        "ต้นไม้จะยังอยู่ในบัญชีของคุณจนกว่าผู้รับจะยอมรับ",
      );
    } catch (error) {
      console.error(
        "TRANSFER BUTTON ERROR:",
        error,
      );

      toast.error(
        "เกิดข้อผิดพลาดในการส่งคำขอโอน",
      );
    } finally {
      setTransferLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <section className="card-soft space-y-4 border border-border/60 p-4">
        <div className="flex items-start gap-3">
          <img src={up.image_url || plant?.image} alt={up.nickname}
            className="size-24 shrink-0 rounded-2xl object-cover" />
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold tracking-tight">{up.nickname}</h1>
            <p className="text-sm text-muted-foreground">{plant?.name}</p>
            <Badge variant="secondary" className="mt-1">สุขภาพ: {up.health}</Badge>
          </div>
        </div>
        {up.description && <p className="text-sm text-muted-foreground">{up.description}</p>}
        {!editingProfile ? (
          <Button type="button" variant="outline" className="w-full rounded-xl"
            onClick={() => {
              setProfileNickname(up.nickname);
              setProfileDescription(up.description ?? "");
              setProfilePreview(up.image_url ?? "");
              setProfileFile(null);
              setEditingProfile(true);
            }}>
            แก้ไขข้อมูลต้นไม้
          </Button>
        ) : (
          <div className="space-y-3 rounded-2xl border border-border/60 p-4">
            <div>
              <label className="text-sm font-medium">ชื่อต้นไม้</label>
              <input value={profileNickname} onChange={(e) => setProfileNickname(e.target.value)}
                className="mt-1 w-full rounded-xl border bg-background px-3 py-2 text-sm outline-none" maxLength={80} />
            </div>
            <div>
              <label className="text-sm font-medium">คำอธิบายของต้นนี้</label>
              <textarea value={profileDescription} onChange={(e) => setProfileDescription(e.target.value)}
                className="mt-1 min-h-24 w-full resize-y rounded-xl border bg-background px-3 py-2 text-sm outline-none"
                maxLength={500} placeholder="เช่น วางไว้ข้างหน้าต่าง ได้รับแสงช่วงเช้า" />
            </div>
            <div>
              <label className="text-sm font-medium">รูปของต้นนี้</label>
              <input type="file" accept="image/*" className="mt-2 block w-full text-sm"
                onChange={(e) => { const file = e.target.files?.[0]; if (file) onPickProfileImage(file); e.currentTarget.value = ""; }} />
              {profilePreview && <img src={profilePreview} alt="ตัวอย่างรูปต้นไม้" className="mt-3 h-48 w-full rounded-2xl object-cover" />}
            </div>
            <div className="flex gap-2">
              <Button type="button" className="flex-1 rounded-xl" disabled={profileSaving}
                onClick={() => void savePlantProfile()}>
                {profileSaving ? "กำลังบันทึก..." : "บันทึก"}
              </Button>
              <Button type="button" variant="outline" className="rounded-xl" disabled={profileSaving}
                onClick={() => { setEditingProfile(false); setProfileFile(null); setProfilePreview(up.image_url ?? ""); }}>
                ยกเลิก
              </Button>
            </div>
          </div>
        )}
      </section>
        {plant && (
          <img
            src={plant.image}
            alt={plant.name}
            className="size-20 rounded-2xl object-cover"
          />
        )}

        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            TEST-QR-PAGE-{up.nickname}
          </h1>

          <p className="text-sm text-muted-foreground">
            {plant?.name}
          </p>

          <Badge
            variant="secondary"
            className="mt-1"
          >
            สุขภาพ: {up.health}
          </Badge>
        </div>
      </div>

      {qrToken && (
        <Button
          asChild
          className="w-full rounded-xl"
        >
          <Link
            to="/p/$qrToken"
            params={{ qrToken }}
          >
            ดู QR ของต้นไม้นี้
          </Link>
        </Button>
      )}

      <section className="card-soft space-y-3 border border-border/60 p-4">
        <div className="flex items-center gap-2 font-semibold">
          <Droplets className="size-4 text-info" />
          การรดน้ำ
        </div>

        <p className="text-sm text-muted-foreground">
          รดน้ำล่าสุด {thaiDate(up.last_watered_at)}
        </p>

        <p className="text-sm text-primary">
          ครั้งถัดไป {dueLabel(up.next_water_at)}
        </p>

        <Button
          type="button"
          className="w-full rounded-xl"
          onClick={() => {
            waterPlant(up.id);
            toast.success(
              "บันทึกการรดน้ำแล้ว 💧",
            );
          }}
        >
          💧 รดน้ำแล้ว
        </Button>
      </section>

      <section className="card-soft space-y-3 border border-border/60 p-4">
        <div className="flex items-center gap-2 font-semibold">
          <Leaf className="size-4 text-primary" />
          การใส่ปุ๋ย
        </div>

        <p className="text-sm text-muted-foreground">
          ใส่ปุ๋ยล่าสุด{" "}
          {thaiDate(up.last_fertilized_at)}
        </p>

        <p className="text-sm text-primary">
          ครั้งถัดไป{" "}
          {dueLabel(up.next_fertilize_at)}
        </p>

        <Button
          type="button"
          variant="outline"
          className="w-full rounded-xl"
          onClick={async () => {
            try {
              await fertilizePlant(up.id);

              toast.success(
                "บันทึกการใส่ปุ๋ยแล้ว 🌿",
              );
            } catch (error) {
              console.error(
                "FERTILIZE BUTTON ERROR:",
                error,
              );

              toast.error(
                "บันทึกการใส่ปุ๋ยไม่สำเร็จ",
              );
            }
          }}
        >
          ใส่ปุ๋ยแล้ว
        </Button>
      </section>

      <section className="card-soft space-y-3 border border-border/60 p-4">
        <div className="flex items-center gap-2 font-semibold">
          <ArrowRightLeft className="size-4 text-primary" />
          โอนต้นไม้
        </div>

        <p className="text-sm text-muted-foreground">
          ส่งคำขอโอนต้นไม้ให้ผู้ใช้คนอื่นในระบบ
          โดย QR และประวัติการดูแลจะยังคงเดิม
          และต้นไม้จะเปลี่ยนเจ้าของเมื่อผู้รับยอมรับคำขอ
        </p>

        {pendingTransferLoading ? (
          <div className="rounded-xl border bg-muted/30 p-3 text-sm text-muted-foreground">
            กำลังตรวจสอบคำขอโอน...
          </div>
        ) : pendingTransfer ? (
          <div className="space-y-3 rounded-xl border border-primary/20 bg-primary/5 p-3">
            <div className="flex items-center gap-2">
              <Badge variant="secondary">
                รอการตอบรับ
              </Badge>
            </div>

            <p className="text-sm text-muted-foreground">
              มีคำขอโอนต้นไม้นี้ที่กำลังรอผู้รับยอมรับ
            </p>

            <p className="text-xs text-muted-foreground">
              ต้นไม้ยังเป็นของคุณอยู่จนกว่าผู้รับจะยอมรับ
            </p>
          </div>
        ) : (
          <>
            <input
              type="email"
              value={transferEmail}
              onChange={(e) =>
                setTransferEmail(e.target.value)
              }
              placeholder="อีเมลของผู้รับโอน"
              disabled={transferLoading}
              className="w-full rounded-xl border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/20"
            />

            <Button
              type="button"
              className="w-full rounded-xl"
              disabled={
                transferLoading ||
                !transferEmail.trim()
              }
              onClick={() => {
                void handleTransfer();
              }}
            >
              {transferLoading
                ? "กำลังส่งคำขอโอน..."
                : "ส่งคำขอโอน"}
            </Button>
          </>
        )}
      </section>

      <section className="card-soft space-y-3 border border-border/60 p-4">
        <h2 className="font-semibold">
          สถานะต้นไม้
        </h2>

        <p className="text-sm text-muted-foreground">
          หากคุณไม่ได้เลี้ยงต้นไม้นี้แล้ว
          สามารถเปลี่ยนสถานะได้
        </p>

        <Button
          type="button"
          variant="outline"
          className="w-full rounded-xl"
          onClick={async () => {
            console.log(
              "INACTIVE BUTTON CLICKED",
            );

            if (!up.plant_instance_id) {
              toast.error(
                "ต้นไม้นี้ยังไม่ได้เชื่อมกับ Plant Instance",
              );
              return;
            }

            console.log(
              "INACTIVE DEBUG",
              {
                userPlantId: up.id,
                userId: up.user_id,
                plantInstanceId:
                  up.plant_instance_id,
              },
            );

            const {
              data: authData,
            } = await supabase.auth.getUser();

            console.log("AUTH DEBUG", {
              authUserId:
                authData.user?.id,
              authEmail:
                authData.user?.email,
            });

            console.log(
              "INACTIVE RPC START",
            );

            const { error } =
              await supabase.rpc(
                "set_my_plant_instance_status",
                {
                  p_plant_instance_id:
                    up.plant_instance_id,
                  p_status: "inactive",
                },
              );

            console.log(
              "INACTIVE RPC FINISHED",
              { error },
            );

            if (error) {
              console.error(
                "SET PLANT STATUS ERROR:",
                error,
              );

              toast.error(
                "เปลี่ยนสถานะต้นไม้ไม่สำเร็จ",
              );
              return;
            }

            toast.success(
              "เปลี่ยนสถานะเป็นไม่ได้เลี้ยงแล้ว",
            );
          }}
        >
          ไม่ได้เลี้ยงแล้ว
        </Button>

        <Button
          type="button"
          variant="outline"
          style={{
            position: "relative",
            zIndex: 9999,
          }}
          className="w-full rounded-xl"
          onPointerDown={() => {
            console.log(
              "DECEASED POINTER DOWN",
            );

            toast.info(
              "POINTER DOWN TEST",
            );
          }}
          onPointerUp={() => {
            console.log(
              "DECEASED POINTER UP",
            );

            toast.info(
              "POINTER UP TEST",
            );
          }}
          onClick={async () => {
            console.log(
              "DECEASED CLICK START",
            );

            toast.info(
              "DECEASED BUTTON CLICKED",
            );

            if (!up.plant_instance_id) {
              toast.error(
                "ต้นไม้นี้ยังไม่ได้เชื่อมกับ Plant Instance",
              );
              return;
            }

            console.log(
              "DECEASED RPC START",
              {
                plantInstanceId:
                  up.plant_instance_id,
                userPlantId: up.id,
                userId: up.user_id,
              },
            );

            const { error } =
              await supabase.rpc(
                "set_my_plant_instance_status",
                {
                  p_plant_instance_id:
                    up.plant_instance_id,
                  p_status: "deceased",
                },
              );

            console.log(
              "DECEASED RPC FINISHED",
              { error },
            );

            if (error) {
              console.error(
                "SET PLANT STATUS ERROR:",
                error,
              );

              toast.error(
                "เปลี่ยนสถานะต้นไม้ไม่สำเร็จ",
              );
              return;
            }

            toast.success(
              "บันทึกว่าต้นไม้เสียชีวิตแล้ว",
            );
          }}
        >
          ต้นไม้เสียชีวิต
        </Button>
      </section>

      <section className="card-soft space-y-3 border border-border/60 p-4">
        <h2 className="font-semibold">
          ประวัติการดูแล
        </h2>

        {logs.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            ยังไม่มีประวัติการดูแล
          </p>
        ) : (
          <ol className="space-y-3">
            {logs.map((l) => (
              <li
                key={l.id}
                className="flex items-center gap-3 text-sm"
              >
                <span className="w-12 shrink-0 text-muted-foreground">
                  {shortDate(l.created_at)}
                </span>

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