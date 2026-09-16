import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  MOCK_ADMIN,
  MOCK_STAFF,
  MOCK_USER,
  initialCareLogs,
  initialNotifications,
  initialOrders,
  initialReviews,
  initialUserPlants,
  initialUsers,
  plants as seedPlants,
} from "./mock-data";
import { TODAY, addDays } from "./format";
import { plantQrUrl } from "./qr";
import { supabase } from "./supabase";
import type {
  AppNotification,
  AppUser,
  CareLog,
  CartItem,
  Order,
  OrderStatus,
  Plant,
  PlantDiagnosis,
  QrCode,
  Review,
  UserPlant,
  UserRole,
} from "./types";

/**
 * Data layer สำหรับ prototype — เก็บสถานะไว้ใน localStorage
 * โครงสร้าง function ทั้งหมดออกแบบให้สลับไปเรียก Supabase ได้ภายหลัง
 * โดยไม่ต้องแก้ component ที่เรียกใช้
 */

const KEY = "campus-green-state-v2";

const seedQrCodes = (list: Plant[]): QrCode[] =>
  list.map((p) => ({
    id: `qr-${p.id}`,
    plant_id: p.id,
    qr_code_value: plantQrUrl(p.id),
    qr_url: plantQrUrl(p.id),
    is_active: true,
    created_at: "2026-08-01",
    updated_at: "2026-08-01",
  }));

interface State {
  user: AppUser | null;
  users: AppUser[];
  plants: Plant[];
  qrCodes: QrCode[];
  cart: CartItem[];
  orders: Order[];
  userPlants: UserPlant[];
  careLogs: CareLog[];
  reviews: Review[];
  diagnoses: PlantDiagnosis[];
  notifications: AppNotification[];
}

const defaultState: State = {
  user: MOCK_USER,
  users: initialUsers,
  plants: seedPlants,
  qrCodes: seedQrCodes(seedPlants),
  cart: [],
  orders: initialOrders,
  userPlants: initialUserPlants,
  careLogs: initialCareLogs,
  reviews: initialReviews,
  diagnoses: [],
  notifications: initialNotifications,
};

interface StoreValue extends State {
  loading: boolean;
  cartCount: number;
  subtotal: number;
  getPlantById: (id: string) => Plant | undefined;
  addToCart: (plantId: string, qty?: number) => void;
  setQty: (plantId: string, qty: number) => void;
  removeFromCart: (plantId: string) => void;
  clearCart: () => void;
  placeOrder: (info: Omit<Order, "id" | "user_id" | "created_at" | "items" | "subtotal" | "shipping" | "total" | "status">) => Promise<Order>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  savePlant: (plant: Plant) => void;
  archivePlant: (plantId: string, archived: boolean) => void;
  setQrActive: (plantId: string, active: boolean) => void;
  addUserPlant: (plantId: string, nickname?: string) => Promise<UserPlant | null>;
  waterPlant: (userPlantId: string) => Promise<void>;
  fertilizePlant: (userPlantId: string) => Promise<void>;
  addReview: (r: Omit<Review, "id" | "created_at" | "author" | "user_id">) => void;
  saveDiagnosis: (d: Omit<PlantDiagnosis, "id" | "created_at">) => void;
  markAllRead: () => void;
  signOut: () => void;
  signIn: (role?: UserRole) => AppUser;
  saveUser: (u: AppUser) => void;
  setUserRole: (userId: string, role: UserRole) => void;
  setUserStatus: (userId: string, status: AppUser["status"]) => void;
}

const StoreContext = createContext<StoreValue | null>(null);

function normalize(raw: Partial<State>): State {
  const merged = { ...defaultState, ...raw };
  const legacyRole = merged.user?.role as string | undefined;
  if (merged.user && (legacyRole === "user" || !legacyRole)) {
    merged.user = { ...merged.user, role: "customer" };
  }
  if (!merged.plants?.length) merged.plants = seedPlants;
  if (!merged.qrCodes?.length) merged.qrCodes = seedQrCodes(merged.plants);
  if (!merged.users?.length) merged.users = initialUsers;
  return merged;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(defaultState);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setState(normalize(JSON.parse(raw) as Partial<State>));
    } catch {
      /* ignore */
    }
    const t = setTimeout(() => setLoading(false), 350);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (loading) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* ignore */
    }
  }, [state, loading]);

  const patch = useCallback((fn: (s: State) => State) => setState((s) => fn(s)), []);

  const getPlantById = useCallback(
    (id: string) => state.plants.find((p) => p.id === id) ?? seedPlants.find((p) => p.id === id),
    [state.plants],
  );

  const addToCart: StoreValue["addToCart"] = useCallback(
    (plantId, qty = 1) =>
      patch((s) => {
        const existing = s.cart.find((c) => c.plant_id === plantId);
        return {
          ...s,
          cart: existing
            ? s.cart.map((c) => (c.plant_id === plantId ? { ...c, quantity: c.quantity + qty } : c))
            : [...s.cart, { plant_id: plantId, quantity: qty }],
        };
      }),
    [patch],
  );

  const setQty: StoreValue["setQty"] = useCallback(
    (plantId, qty) =>
      patch((s) => ({
        ...s,
        cart: s.cart
          .map((c) => (c.plant_id === plantId ? { ...c, quantity: Math.max(1, qty) } : c))
          .filter((c) => c.quantity > 0),
      })),
    [patch],
  );

  const removeFromCart: StoreValue["removeFromCart"] = useCallback(
    (plantId) => patch((s) => ({ ...s, cart: s.cart.filter((c) => c.plant_id !== plantId) })),
    [patch],
  );

  const clearCart = useCallback(() => patch((s) => ({ ...s, cart: [] })), [patch]);

  const subtotal = useMemo(
    () => state.cart.reduce((sum, c) => sum + (getPlantById(c.plant_id)?.price ?? 0) * c.quantity, 0),
    [state.cart, getPlantById],
  );

  const cartCount = useMemo(() => state.cart.reduce((n, c) => n + c.quantity, 0), [state.cart]);

  const placeOrder: StoreValue["placeOrder"] = useCallback(
  async (info) => {
    if (!state.user) {
      throw new Error("กรุณาเข้าสู่ระบบก่อนสั่งซื้อ");
    }

    if (state.cart.length === 0) {
      throw new Error("ไม่มีสินค้าในตะกร้า");
    }

    const items = state.cart.map((c) => ({
      plant_id: c.plant_id,
      quantity: c.quantity,
    }));

    const { data, error } = await supabase.rpc("create_order", {
      p_user_id: state.user.id,
      p_customer_name: info.customer_name,
      p_phone: info.phone,
      p_location: info.location,
      p_delivery_method: info.delivery_method,
      p_payment_method: info.payment_method,
      p_items: items,
    });

    if (error) {
      console.error("CREATE ORDER ERROR:", error);
      throw new Error(error.message);
    }

    if (!data) {
      throw new Error("ไม่สามารถสร้างคำสั่งซื้อได้");
    }

    const orderRow = data as {
      id: string;
      user_id: string;
      created_at: string;
      subtotal: number;
      shipping: number;
      total: number;
      status: OrderStatus;
      customer_name: string;
      phone: string;
      location: string;
      delivery_method: Order["delivery_method"];
      payment_method: Order["payment_method"];
    };

    const { data: itemRows, error: itemError } = await supabase
      .from("order_items")
      .select("plant_id, name, price, quantity, image")
      .eq("order_id", orderRow.id);

    if (itemError) {
      console.error("ORDER ITEMS LOAD ERROR:", itemError);
      throw new Error(itemError.message);
    }

    const order: Order = {
      id: orderRow.id,
      user_id: orderRow.user_id,
      created_at: orderRow.created_at,
      items: (itemRows ?? []).map((item) => ({
        plant_id: item.plant_id,
        name: item.name,
        price: Number(item.price),
        quantity: item.quantity,
        image: item.image,
      })),
      subtotal: Number(orderRow.subtotal),
      shipping: Number(orderRow.shipping),
      total: Number(orderRow.total),
      status: orderRow.status,
      customer_name: orderRow.customer_name,
      phone: orderRow.phone,
      location: orderRow.location,
      delivery_method: orderRow.delivery_method,
      payment_method: orderRow.payment_method,
    };

    patch((s) => ({
      ...s,
      cart: [],
      orders: [order, ...s.orders.filter((o) => o.id !== order.id)],
      plants: s.plants.map((plant) => {
        const item = order.items.find((i) => i.plant_id === plant.id);

        return item
          ? {
              ...plant,
              stock: Math.max(0, plant.stock - item.quantity),
              sold: plant.sold + item.quantity,
            }
          : plant;
      }),
    }));

    return order;
  },
  [patch, state.cart, state.user],
);

  const updateOrderStatus: StoreValue["updateOrderStatus"] = useCallback(
    (orderId, status) =>
      patch((s) => ({
        ...s,
        orders: s.orders.map((o) => (o.id === orderId ? { ...o, status } : o)),
      })),
    [patch],
  );

  const savePlant: StoreValue["savePlant"] = useCallback(
    (plant) =>
      patch((s) => {
        const exists = s.plants.some((p) => p.id === plant.id);
        const plants = exists ? s.plants.map((p) => (p.id === plant.id ? plant : p)) : [...s.plants, plant];
        const qrCodes = s.qrCodes.some((q) => q.plant_id === plant.id)
          ? s.qrCodes
          : [...s.qrCodes, ...seedQrCodes([plant])];
        return { ...s, plants, qrCodes };
      }),
    [patch],
  );

  const archivePlant: StoreValue["archivePlant"] = useCallback(
    (plantId, archived) =>
      patch((s) => ({
        ...s,
        plants: s.plants.map((p) => (p.id === plantId ? { ...p, archived } : p)),
      })),
    [patch],
  );

  const setQrActive: StoreValue["setQrActive"] = useCallback(
    (plantId, active) =>
      patch((s) => ({
        ...s,
        qrCodes: s.qrCodes.map((q) =>
          q.plant_id === plantId ? { ...q, is_active: active, updated_at: TODAY } : q,
        ),
      })),
    [patch],
  );

  const addUserPlant: StoreValue["addUserPlant"] = useCallback(
    (plantId, nickname) => {
      const plant = getPlantById(plantId);
      if (!plant) return null;
      const up: UserPlant = {
        id: `up-${Date.now()}`,
        user_id: state.user?.id ?? "guest",
        plant_id: plant.id,
        nickname: nickname || plant.name,
        started_at: TODAY,
        health: "ดี",
        last_watered_at: TODAY,
        next_water_at: addDays(TODAY, plant.watering_frequency_days),
        last_fertilized_at: TODAY,
        next_fertilize_at: addDays(TODAY, 30),
      };
      patch((s) => ({ ...s, userPlants: [up, ...s.userPlants] }));
      return up;
    },
    [patch, getPlantById, state.user],
  );

  const waterPlant: StoreValue["waterPlant"] = useCallback(
    (id) =>
      patch((s) => ({
        ...s,
        userPlants: s.userPlants.map((up) =>
          up.id === id
            ? {
                ...up,
                health: "ดี",
                last_watered_at: TODAY,
                next_water_at: addDays(TODAY, getPlantById(up.plant_id)?.watering_frequency_days ?? 5),
              }
            : up,
        ),
        careLogs: [{ id: `cl-${Date.now()}`, user_plant_id: id, type: "รดน้ำ", created_at: TODAY }, ...s.careLogs],
      })),
    [patch, getPlantById],
  );

  const fertilizePlant: StoreValue["fertilizePlant"] = useCallback(
    (id) =>
      patch((s) => ({
        ...s,
        userPlants: s.userPlants.map((up) =>
          up.id === id
            ? { ...up, last_fertilized_at: TODAY, next_fertilize_at: addDays(TODAY, 30) }
            : up,
        ),
        careLogs: [{ id: `cl-${Date.now()}`, user_plant_id: id, type: "ใส่ปุ๋ย", created_at: TODAY }, ...s.careLogs],
      })),
    [patch],
  );

  const addReview: StoreValue["addReview"] = useCallback(
    (r) =>
      patch((s) => ({
        ...s,
        reviews: [
          {
            ...r,
            id: `rv-${Date.now()}`,
            user_id: s.user?.id ?? "guest",
            author: s.user?.name ?? "ผู้ใช้",
            created_at: TODAY,
          },
          ...s.reviews,
        ],
      })),
    [patch],
  );

  const saveDiagnosis: StoreValue["saveDiagnosis"] = useCallback(
    (d) =>
      patch((s) => ({
        ...s,
        diagnoses: [{ ...d, id: `dg-${Date.now()}`, created_at: TODAY }, ...s.diagnoses],
      })),
    [patch],
  );

  const markAllRead = useCallback(
    () => patch((s) => ({ ...s, notifications: s.notifications.map((n) => ({ ...n, read: true })) })),
    [patch],
  );

  const signOut = useCallback(() => patch((s) => ({ ...s, user: null })), [patch]);

  const signIn = useCallback(
    (role: UserRole = "customer") => {
      const account = role === "admin" ? MOCK_ADMIN : role === "staff" ? MOCK_STAFF : MOCK_USER;
      patch((s) => ({ ...s, user: account }));
      return account;
    },
    [patch],
  );

  const saveUser: StoreValue["saveUser"] = useCallback(
    (u) =>
      patch((s) => ({
        ...s,
        users: s.users.some((x) => x.id === u.id) ? s.users.map((x) => (x.id === u.id ? u : x)) : [...s.users, u],
        user: s.user?.id === u.id ? u : s.user,
      })),
    [patch],
  );

  const setUserRole: StoreValue["setUserRole"] = useCallback(
    (userId, role) =>
      patch((s) => ({
        ...s,
        users: s.users.map((u) => (u.id === userId ? { ...u, role } : u)),
        user: s.user?.id === userId ? { ...s.user, role } : s.user,
      })),
    [patch],
  );

  const setUserStatus: StoreValue["setUserStatus"] = useCallback(
    (userId, status) =>
      patch((s) => ({
        ...s,
        users: s.users.map((u) => (u.id === userId ? { ...u, status } : u)),
      })),
    [patch],
  );

  const value: StoreValue = {
    ...state,
    loading,
    cartCount,
    subtotal,
    getPlantById,
    addToCart,
    setQty,
    removeFromCart,
    clearCart,
    placeOrder,
    updateOrderStatus,
    savePlant,
    archivePlant,
    setQrActive,
    addUserPlant,
    waterPlant,
    fertilizePlant,
    addReview,
    saveDiagnosis,
    markAllRead,
    signOut,
    signIn,
    saveUser,
    setUserRole,
    setUserStatus,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
