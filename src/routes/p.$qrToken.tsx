import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/p/$qrToken")({
  component: PlantIdentityPage,
});

type PlantInstance = {
  id: string;
  plant_id: string;
  product_id: string;
  qr_token: string;
  status:
    | "available"
    | "reserved"
    | "owned"
    | "at_risk"
    | "inactive"
    | "deceased"
    | "retired";
  owner_id: string | null;
  purchased_at: string | null;
  sold_at: string | null;
  created_at: string;
  updated_at: string;
};

type Plant = {
  id: string;
  name: string;
  scientific_name: string;
  price: number;
  image: string;
  category: string;
  description: string;
  light: string;
  watering_frequency_days: number;
  watering_label: string;
  difficulty: string;
  size: string;
};

type Profile = {
  id: string;
  name: string;
  email: string;
};

type UserPlant = {
  id: string;
  nickname: string;
  description: string | null;
  image_url: string | null;
};

function PlantIdentityPage() {
  const { qrToken } = Route.useParams();

  const [plantInstance, setPlantInstance] =
    useState<PlantInstance | null>(null);

  const [plant, setPlant] = useState<Plant | null>(null);
  const [userPlant, setUserPlant] = useState<UserPlant | null>(null);

  const [owner, setOwner] = useState<Profile | null>(null);

const [careLogs, setCareLogs] = useState<
  {
    id: string;
    type: string;
    created_at: string;
    note: string | null;
  }[]
>([]);

const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadPlantInstance() {
      setLoading(true);
      setError(null);

      const { data, error } = await supabase
        .from("plant_instances")
        .select("*")
        .eq("qr_token", qrToken)
        .maybeSingle();

      if (error) {
        console.error("Failed to load plant instance:", error);
        setError("ไม่สามารถโหลดข้อมูลต้นไม้ได้");
        setPlantInstance(null);
        setPlant(null);
        setUserPlant(null);
        setOwner(null);
        setLoading(false);
        return;
      }

      if (!data) {
        setError("ไม่พบต้นไม้รายต้นนี้");
        setPlantInstance(null);
        setPlant(null);
        setOwner(null);
        setLoading(false);
        return;
      }

      setPlantInstance(data);

      const { data: plantData, error: plantError } = await supabase
        .from("plants")
        .select(
          `
            id,
            name,
            scientific_name,
            price,
            image,
            category,
            description,
            light,
            watering_frequency_days,
            watering_label,
            difficulty,
            size
          `,
        )
        .eq("id", data.plant_id)
        .maybeSingle();

      if (plantError) {
        console.error("Failed to load plant product:", plantError);
      }

      setPlant(plantData);

let userPlantData: UserPlant | null = null;

const {
  data: linkedUserPlants,
  error: userPlantError,
} = await supabase
  .from("user_plants")
  .select("id, nickname, description, image_url, created_at")
  .eq("plant_instance_id", data.id)
  .order("created_at", { ascending: false })
  .limit(1);

if (userPlantError) {
  console.error("Failed to load user plant:", userPlantError);
} else if (linkedUserPlants?.[0]) {
  userPlantData = linkedUserPlants[0] as UserPlant;
} else if (data.owner_id) {
  const {
    data: ownerPlants,
    error: ownerPlantError,
  } = await supabase
    .from("user_plants")
    .select("id, nickname, description, image_url, created_at")
    .eq("user_id", data.owner_id)
    .eq("plant_id", data.plant_id)
    .order("created_at", { ascending: false })
    .limit(1);

  if (ownerPlantError) {
    console.error("Failed to load owner plant:", ownerPlantError);
  } else if (ownerPlants?.[0]) {
    userPlantData = ownerPlants[0] as UserPlant;
  }
}

setUserPlant(userPlantData);

if (userPlantData) {
  const { data: careLogData, error: careLogError } = await supabase
    .from("care_logs")
    .select("id, type, created_at, note")
    .eq("user_plant_id", userPlantData.id)
    .order("created_at", { ascending: false });

  if (careLogError) {
    console.error("Failed to load care history:", careLogError);
    setCareLogs([]);
  } else {
    setCareLogs(careLogData ?? []);
  }
} else {
  setCareLogs([]);
}

      if (data.owner_id) {
        const { data: ownerData, error: ownerError } = await supabase
          .from("profiles")
          .select("id, name, email")
          .eq("id", data.owner_id)
          .maybeSingle();

        if (ownerError) {
          console.error("Failed to load owner:", ownerError);
        }

        setOwner(ownerData);
      } else {
        setOwner(null);
      }

      setLoading(false);
    }

    loadPlantInstance();
  }, [qrToken]);

  const getStatusLabel = (status: PlantInstance["status"]) => {
    switch (status) {
      case "available":
        return "พร้อมจำหน่าย";
      case "reserved":
        return "ถูกจองแล้ว";
      case "owned":
        return "มีเจ้าของแล้ว";
      case "at_risk":
        return "ต้องเฝ้าระวัง";
      case "inactive":
        return "ไม่ใช้งาน";
      case "deceased":
        return "เสียชีวิต";
      case "retired":
        return "ปลดระวาง";
      default:
        return status;
    }
  };

  const formatDate = (date: string | null) => {
    if (!date) return "-";

    return new Date(date).toLocaleDateString("th-TH", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  return (
    <main className="min-h-screen bg-background px-4 py-10">
      <div className="mx-auto max-w-xl">
        <div className="rounded-2xl border bg-card p-6 shadow-sm">
          <p className="mb-2 text-sm text-muted-foreground">
            agwinkkku · Plant Identity
          </p>

          {loading && (
            <div className="py-8 text-center text-muted-foreground">
              กำลังโหลดข้อมูลต้นไม้...
            </div>
          )}

          {!loading && error && (
            <div className="py-8 text-center">
              <h1 className="text-xl font-bold">
                ไม่พบข้อมูล
              </h1>

              <p className="mt-2 text-muted-foreground">
                {error}
              </p>
            </div>
          )}

          {!loading && plantInstance && (
            <>
              <h1 className="text-2xl font-bold">
                ต้นไม้รายต้น
              </h1>

              <p className="mt-3 text-muted-foreground">
                QR นี้เชื่อมกับต้นไม้รายต้นของ agwinkkku
              </p>

{["owned", "inactive", "deceased"].includes(
  plantInstance.status,
) && (
  <div className="mt-6 rounded-xl border p-4">
    <h2 className="text-lg font-bold">
      ประวัติการดูแล
    </h2>

    {careLogs.length === 0 ? (
      <p className="mt-3 text-sm text-muted-foreground">
        ยังไม่มีประวัติการดูแล
      </p>
    ) : (
      <>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-muted p-3">
            <p className="text-2xl font-bold">
              {careLogs.filter((log) => log.type === "รดน้ำ").length}
            </p>
            <p className="text-xs text-muted-foreground">
              ครั้งที่รดน้ำ
            </p>
          </div>

          <div className="rounded-xl bg-muted p-3">
            <p className="text-2xl font-bold">
              {careLogs.filter((log) => log.type === "ใส่ปุ๋ย").length}
            </p>
            <p className="text-xs text-muted-foreground">
              ครั้งที่ใส่ปุ๋ย
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-3">
          {careLogs.map((log) => (
            <div
              key={log.id}
              className="relative pl-6"
            >
              <span className="absolute left-1 top-2 size-2 rounded-full bg-foreground" />
              <div className="border-l border-border pl-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-medium">
                    {log.type}
                  </p>

                  <p className="text-xs text-muted-foreground">
                    {formatDate(log.created_at)}
                  </p>
                </div>

                {log.note && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    {log.note}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </>
    )}
  </div>
)}

              {plant && (
                <div className="mt-6 overflow-hidden rounded-xl border">
                  {(userPlant?.image_url || plant.image) && (
                    <img
                      src={userPlant?.image_url || plant.image}
                      alt={userPlant?.nickname || plant.name}
                      className="h-64 w-full object-cover"
                    />
                  )}

                  <div className="p-4">
                    <h2 className="text-xl font-bold">
                      {userPlant?.nickname || plant.name}
                    </h2>

                    <p className="mt-1 text-sm italic text-muted-foreground">
                      {plant.scientific_name}
                    </p>

                    {userPlant?.description ? (
                      <p className="mt-3 text-sm text-muted-foreground">
                        {userPlant.description}
                      </p>
                    ) : (
                      <p className="mt-3 text-sm text-muted-foreground">
                        {plant.description}
                      </p>
                    )}
                  </div>
                </div>
              )}

              <div className="mt-6 rounded-xl bg-muted p-4">
                <p className="text-sm font-medium">
                  Plant ID
                </p>

                <p className="mt-1 font-mono text-lg">
                  {plantInstance.plant_id}
                </p>
              </div>

              <div className="mt-4 rounded-xl bg-muted p-4">
                <p className="text-sm font-medium">
                  QR Token
                </p>

                <p className="mt-1 break-all font-mono">
                  {plantInstance.qr_token}
                </p>
              </div>

              <div className="mt-4 rounded-xl border p-4">
                <p className="text-sm font-medium">
                  สถานะ
                </p>

                <p className="mt-1 text-lg font-semibold">
                  {getStatusLabel(plantInstance.status)}
                </p>
              </div>

              {plantInstance.status === "owned" && owner && (
                <div className="mt-4 rounded-xl border p-4">
                  <p className="text-sm font-medium">
                    เจ้าของปัจจุบัน
                  </p>

                  <p className="mt-1 text-lg font-semibold">
                    {owner.name}
                  </p>

                  <p className="mt-1 text-sm text-muted-foreground">
                    {owner.email}
                  </p>

                  <div className="mt-4 border-t pt-4">
                    <p className="text-sm text-muted-foreground">
                      วันที่ซื้อ
                    </p>

                    <p className="mt-1 font-medium">
                      {formatDate(plantInstance.purchased_at)}
                    </p>
                  </div>
                </div>
              )}

              {plant && (
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border p-4">
                    <p className="text-sm text-muted-foreground">
                      แสง
                    </p>

                    <p className="mt-1 font-medium">
                      {plant.light}
                    </p>
                  </div>

                  <div className="rounded-xl border p-4">
                    <p className="text-sm text-muted-foreground">
                      การรดน้ำ
                    </p>

                    <p className="mt-1 font-medium">
                      {plant.watering_label}
                    </p>
                  </div>

                  <div className="rounded-xl border p-4">
                    <p className="text-sm text-muted-foreground">
                      ความยาก
                    </p>

                    <p className="mt-1 font-medium">
                      {plant.difficulty}
                    </p>
                  </div>

                  <div className="rounded-xl border p-4">
                    <p className="text-sm text-muted-foreground">
                      ขนาด
                    </p>

                    <p className="mt-1 font-medium">
                      {plant.size}
                    </p>
                  </div>
                </div>
              )}
            </>
          )}

          <div className="mt-6">
            {userPlant ? (
              <Link
                to="/my-plants/$userPlantId"
                params={{ userPlantId: userPlant.id }}
                className="text-sm underline underline-offset-4"
              >
                กลับไปยังต้นไม้ของฉัน
              </Link>
            ) : (
              <Link
                to="/my-plants"
                className="text-sm underline underline-offset-4"
              >
                กลับไปยังต้นไม้ของฉัน
              </Link>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}