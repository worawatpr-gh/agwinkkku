// Domain types — ตรงกับโครงสร้างตารางที่เตรียมไว้สำหรับ Supabase
// (users, plants, plant_care_info, orders, order_items, user_plants,
//  care_logs, reviews, plant_diagnoses, notifications)

export type Difficulty = "ง่าย" | "ปานกลาง" | "ยาก";

export type LightLevel = "แสงน้อย" | "รำไร" | "แสงจัด";

export interface PlantCareInfo {
  plant_id: string;
  watering: string;
  light: string;
  soil: string;
  fertilizer: string;
  temperature: string;
}

export interface Plant {
  id: string;
  name: string;
  scientific_name: string;
  price: number;
  image: string;
  category: string;
  description: string;
  light: LightLevel;
  watering_frequency_days: number;
  watering_label: string;
  difficulty: Difficulty;
  size: string;
  stock: number;
  rating: number;
  review_count: number;
  sold: number;
  archived: boolean;
  shop_id: string | null;
  shop_name?: string | null;
  care: PlantCareInfo;
}

export interface CartItem {
  plant_id: string;
  quantity: number;
}

export type OrderStatus =
  | "รอชำระเงิน"
  | "ชำระเงินแล้ว"
  | "กำลังเตรียมสินค้า"
  | "พร้อมรับ"
  | "สำเร็จ"
  | "ยกเลิก";

export interface OrderItem {
  plant_id: string;
  name: string;
  price: number;
  quantity: number;
  image: string;
}

export interface Order {
  id: string;
  user_id: string;
  created_at: string;
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  total: number;
  status: OrderStatus;
  customer_name: string;
  phone: string;
  location: string;
  delivery_method: "จัดส่งถึงที่อยู่ผู้รับ";
  payment_method: "เก็บเงินปลายทาง" | "โอนเงิน / QR Payment";
  shop_id?: string | null;
}

export type HealthStatus = "ดี" | "ต้องดูแล" | "แย่";

export interface UserPlant {
  id: string;
  user_id: string;
  plant_id: string;
  plant_instance_id?: string | null;
  nickname: string;
  description?: string | null;
  image_url?: string | null;
  started_at: string;
  health: HealthStatus;
  last_watered_at: string;
  next_water_at: string;
  last_fertilized_at: string;
  next_fertilize_at: string;
}

export interface CareLog {
  id: string;
  user_plant_id: string;
  type: "รดน้ำ" | "ใส่ปุ๋ย" | "เปลี่ยนกระถาง";
  created_at: string;
  note?: string;
}

export interface Review {
  id: string;
  user_id: string;
  plant_id: string;
  order_id: string;
  rating: number;
  comment: string;
  image?: string;
  created_at: string;
  author: string;
}

export interface PlantSubscription {
  id: string;
  user_id: string;
  plan: "free" | "premium";
  status: "active" | "cancelled" | "expired";
  started_at: string;
  expires_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface PlantDiagnosis {
  id: string;
  user_id: string;
  user_plant_id?: string;
  image: string;
  detected_plant: string;
  health: string;
  problem: string;
  cause: string;
  recommendation: string;
  created_at: string;
}

export interface AppNotification {
  id: string;
  user_id: string;
  title: string;
  body: string;
  created_at: string;
  read: boolean;
}

export type UserRole = "customer" | "staff" | "admin";

export type UserStatus = "ใช้งาน" | "ระงับ";

export type ShopStatus = "pending" | "approved" | "rejected" | "suspended";

export interface Shop {
  id: string;
  owner_id: string;
  name: string;
  description: string;
  logo_url: string;
  status: ShopStatus;
  created_at: string;
  updated_at: string;
}

export interface AppUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  points: number;
  status: UserStatus;

  // ข้อมูลสำหรับหน้า Profile
  phone?: string;
  address?: string;
  avatar_url?: string;

  created_at: string;
}

export interface QrCode {
  id: string;
  plant_id: string;
  qr_code_value: string;
  qr_url: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type PlantInstanceStatus =
  | "available"
  | "reserved"
  | "owned"
  | "at_risk"
  | "inactive"
  | "deceased"
  | "retired";

export interface PlantInstance {
  id: string;

  // รหัสต้นไม้จริง เช่น PLANT-000001
  plant_id: string;

  // อ้างอิง product/ชนิดต้นไม้จากตาราง plants
  product_id: string;

  // Token ที่ใช้สร้าง URL ของ QR
  qr_token: string;

  status: PlantInstanceStatus;

  owner_id?: string | null;

  purchased_at?: string | null;

  sold_at?: string | null;

  created_at: string;

  updated_at: string;
}