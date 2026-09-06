import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  MOCK_USER,
  getPlant,
  initialCareLogs,
  initialNotifications,
  initialOrders,
  initialReviews,
  initialUserPlants,
} from "./mock-data";
import { TODAY, addDays } from "./format";
import type {
  AppNotification,
  AppUser,
  CareLog,
  CartItem,
  Order,
  PlantDiagnosis,
  Review,
  UserPlant,
} from "./types";

/**
 * Data layer สำหรับ prototype — เก็บสถานะไว้ใน localStorage
 * โครงสร้าง function ทั้งหมดออกแบบให้สลับไปเรียก Supabase ได้ภายหลัง
 * โดยไม่ต้องแก้ component ที่เรียกใช้
 */

const KEY = "campus-green-state-v1";

interface State {
  user: AppUser | null;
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
  addToCart: (plantId: string, qty?: number) => void;
  setQty: (plantId: string, qty: number) => void;
  removeFromCart: (plantId: string) => void;
  clearCart: () => void;
  placeOrder: (info: Omit<Order, "id" | "user_id" | "created_at" | "items" | "subtotal" | "shipping" | "total" | "status">) => Order;
  waterPlant: (userPlantId: string) => void;
  fertilizePlant: (userPlantId: string) => void;
  addReview: (r: Omit<Review, "id" | "created_at" | "author" | "user_id">) => void;
  saveDiagnosis: (d: Omit<PlantDiagnosis, "id" | "created_at">) => void;
  markAllRead: () => void;
  signOut: () => void;
  signIn: (role?: "user" | "admin") => void;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(defaultState);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setState({ ...defaultState, ...JSON.parse(raw) });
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
    () => state.cart.reduce((sum, c) => sum + (getPlant(c.plant_id)?.price ?? 0) * c.quantity, 0),
    [state.cart],
  );

  const cartCount = useMemo(() => state.cart.reduce((n, c) => n + c.quantity, 0), [state.cart]);

  const placeOrder: StoreValue["placeOrder"] = useCallback(
    (info) => {
      const items = state.cart.map((c) => {
        const p = getPlant(c.plant_id)!;
        return { plant_id: p.id, name: p.name, price: p.price, quantity: c.quantity, image: p.image };
      });
      const sub = items.reduce((s, i) => s + i.price * i.quantity, 0);
      const shipping = info.delivery_method === "ส่งภายในมหาวิทยาลัย" ? 20 : 0;
      const order: Order = {
        ...info,
        id: `CG-${Date.now().toString().slice(-8)}`,
        user_id: state.user?.id ?? "guest",
        created_at: TODAY,
        items,
        subtotal: sub,
        shipping,
        total: sub + shipping,
        status: info.payment_method === "QR Payment" ? "กำลังเตรียมสินค้า" : "รอชำระเงิน",
      };
      const newUserPlants: UserPlant[] = items.map((i, idx) => {
        const plant = getPlant(i.plant_id)!;
        return {
          id: `up-${Date.now()}-${idx}`,
          user_id: order.user_id,
          plant_id: plant.id,
          nickname: plant.name,
          started_at: TODAY,
          health: "ดี",
          last_watered_at: TODAY,
          next_water_at: addDays(TODAY, plant.watering_frequency_days),
          last_fertilized_at: TODAY,
          next_fertilize_at: addDays(TODAY, 30),
        };
      });
      patch((s) => ({
        ...s,
        cart: [],
        orders: [order, ...s.orders],
        userPlants: [...newUserPlants, ...s.userPlants],
      }));
      return order;
    },
    [patch, state.cart, state.user],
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
                next_water_at: addDays(TODAY, getPlant(up.plant_id)?.watering_frequency_days ?? 5),
              }
            : up,
        ),
        careLogs: [{ id: `cl-${Date.now()}`, user_plant_id: id, type: "รดน้ำ", created_at: TODAY }, ...s.careLogs],
      })),
    [patch],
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
    (role: "user" | "admin" = "user") => patch((s) => ({ ...s, user: { ...MOCK_USER, role } })),
    [patch],
  );

  const value: StoreValue = {
    ...state,
    loading,
    cartCount,
    subtotal,
    addToCart,
    setQty,
    removeFromCart,
    clearCart,
    placeOrder,
    waterPlant,
    fertilizePlant,
    addReview,
    saveDiagnosis,
    markAllRead,
    signOut,
    signIn,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
