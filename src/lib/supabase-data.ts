import { supabase } from "./supabase";
import type { AppUser, Plant, UserRole } from "./types";

interface SupabasePlantRow {
  id: string;
  name: string;
  scientific_name: string | null;
  price: number | string | null;
  image: string | null;
  category: string | null;
  description: string | null;
  light: Plant["light"] | null;
  watering_frequency_days: number | null;
  watering_label: string | null;
  difficulty: Plant["difficulty"] | null;
  size: string | null;
  stock: number | null;
  rating: number | null;
  review_count: number | null;
  sold: number | null;
  archived: boolean | null;
}

interface SupabaseCareRow {
  plant_id: string;
  watering: string | null;
  light: string | null;
  soil: string | null;
  fertilizer: string | null;
  temperature: string | null;
}

const PLANT_IMAGE_BUCKET = "plant-images";

export async function uploadPlantImage(file: File, plantId: string): Promise<string> {
  const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${plantId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`;
  const { error } = await supabase.storage
  .from(PLANT_IMAGE_BUCKET)
  .upload(path, file, {
    cacheControl: "3600",
    upsert: false,
    ...(file.type ? { contentType: file.type } : {}),
  });
  if (error) throw error;
  const { data } = supabase.storage.from(PLANT_IMAGE_BUCKET).getPublicUrl(path);
  if (!data.publicUrl) throw new Error("ไม่สามารถสร้าง URL รูปภาพจาก Supabase Storage ได้");
  return data.publicUrl;
}

export async function loadActivePlants(): Promise<Plant[]> {
  const { data, error } = await supabase
    .from("plants")
    .select("id,name,scientific_name,price,image,category,description,light,watering_frequency_days,watering_label,difficulty,size,stock,rating,review_count,sold,archived,shop_id")
    .eq("archived", false)
    .order("created_at", { ascending: true });
  if (error) throw error;
  const rows = (data ?? []) as SupabasePlantRow[];
  if (rows.length === 0) return [];

  const shopIds = Array.from(
    new Set(rows.map((row) => row.shop_id).filter((id): id is string => Boolean(id))),
  );
  const { data: shopRows, error: shopError } = shopIds.length
    ? await supabase.from("shops").select("id,name").in("id", shopIds).eq("status", "approved")
    : { data: [], error: null };
  if (shopError) console.error("SHOP LOAD ERROR:", shopError);
  const shopNameById = new Map((shopRows ?? []).map((shop) => [shop.id, shop.name]));

  const rowsWithShopNames = rows.map((row) => ({
    ...row,
    shop_name: row.shop_id ? shopNameById.get(row.shop_id) ?? null : null,
  }));

  const ids = rows.map((row) => row.id);
  const { data: careData, error: careError } = await supabase
    .from("plant_care_info")
    .select("plant_id,watering,light,soil,fertilizer,temperature")
    .in("plant_id", ids);
  if (careError) console.error("PLANT CARE LOAD ERROR:", careError);
  const careRows = (careData ?? []) as SupabaseCareRow[];

  return rowsWithShopNames.map((row) => {
    const care = careRows.find((item) => item.plant_id === row.id);
    return {
      id: row.id,
      name: row.name,
      scientific_name: row.scientific_name ?? "",
      price: Number(row.price ?? 0),
      image: row.image ?? "",
      category: row.category ?? "",
      description: row.description ?? "",
      light: row.light ?? "รำไร",
      watering_frequency_days: Number(row.watering_frequency_days ?? 0),
      watering_label: row.watering_label ?? "",
      difficulty: row.difficulty ?? "ง่าย",
      size: row.size ?? "",
      stock: Number(row.stock ?? 0),
      rating: Number(row.rating ?? 0),
      review_count: Number(row.review_count ?? 0),
      sold: Number(row.sold ?? 0),
      archived: Boolean(row.archived),
      shop_id: row.shop_id ?? null,
      shop_name: row.shop_name ?? null,
      care: {
        plant_id: row.id,
        watering: care?.watering ?? "",
        light: care?.light ?? row.light ?? "",
        soil: care?.soil ?? "",
        fertilizer: care?.fertilizer ?? "",
        temperature: care?.temperature ?? "",
      },
    };
  });
}

export async function loadAdminUsers(): Promise<AppUser[]> {
  const { data: profiles, error: profileError } = await supabase
    .from("profiles")
    .select("id,name,email,points,status,created_at")
    .order("created_at", { ascending: false });
  if (profileError) throw profileError;
  const { data: roles, error: roleError } = await supabase.from("user_roles").select("user_id,role");
  if (roleError) throw roleError;
  const roleByUser = new Map<string, UserRole>();
  for (const row of roles ?? []) roleByUser.set(row.user_id, row.role as UserRole);
  return (profiles ?? []).map((profile) => ({
    id: profile.id,
    name: profile.name ?? "ผู้ใช้",
    email: profile.email ?? "",
    role: roleByUser.get(profile.id) ?? "customer",
    points: Number(profile.points ?? 0),
    status: profile.status === "ระงับ" ? "ระงับ" : "ใช้งาน",
    created_at: profile.created_at,
  }));
}
