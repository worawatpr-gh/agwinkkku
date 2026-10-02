import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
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
  PlantSubscription,
  QrCode,
  Review,
  UserPlant,
  UserRole,
  Shop,
} from "./types";

const KEY = "ag-winkkku-state-v3";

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
  subscription: PlantSubscription | null;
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

interface AdminSettings {
  id: string;
  storeName: string;
  storeLocation: string;
  contactPhone: string;
  contactEmail: string;
  pickupEnabled: boolean;
  deliveryEnabled: boolean;
  qrEnabled: boolean;
  autoOrderNotification: boolean;
  maintenanceMode: boolean;
  createdAt: string;
  updatedAt: string;
}

const defaultState: State = {
  user: null,
  users: initialUsers,
  plants: seedPlants,
  qrCodes: seedQrCodes(seedPlants),
  cart: [],
  orders: initialOrders,
  userPlants: initialUserPlants,
  careLogs: initialCareLogs,
  reviews: initialReviews,
  diagnoses: [],
  subscription: null,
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

  placeOrder: (
    info: Omit<
      Order,
      | "id"
      | "user_id"
      | "created_at"
      | "items"
      | "subtotal"
      | "shipping"
      | "total"
      | "status"
    >,
  ) => Promise<Order>;

  getAllOrders: () => Promise<Order[]>;

  getOrderById: (
    orderId: string,
  ) => Promise<Order | null>;

  updateOrderStatus: (
    orderId: string,
    status: OrderStatus,
  ) => Promise<void>;

  savePlant: (plant: Plant) => Promise<void>;

  archivePlant: (
    plantId: string,
    archived: boolean,
  ) => Promise<void>;

  getArchivedPlants: () => Promise<Plant[]>;

  setQrActive: (
    plantId: string,
    active: boolean,
  ) => void;

  updateUserPlantProfile: (
    userPlantId: string,
    profile: {
      nickname: string;
      description: string;
      image_url?: string | null;
    },
  ) => Promise<void>;

  addUserPlant: (
    plantId: string,
    nickname?: string,
  ) => Promise<UserPlant | null>;

  waterPlant: (
    userPlantId: string,
  ) => Promise<void>;

  fertilizePlant: (
    userPlantId: string,
  ) => Promise<void>;

  addReview: (
    r: Omit<
      Review,
      "id" | "created_at" | "author" | "user_id"
    >,
  ) => Promise<void>;

  subscription: PlantSubscription | null;
  isPremium: boolean;
  refreshSubscription: () => Promise<PlantSubscription | null>;
  activateMyPlantPlus: () => Promise<PlantSubscription>;
  cancelMyPlantPlus: () => Promise<PlantSubscription>;

  saveDiagnosis: (
    d: Omit<
      PlantDiagnosis,
      "id" | "created_at" | "user_id"
    >,
  ) => Promise<void>;

  markAllRead: () => void;

  signOut: () => Promise<void>;

  getSystemSettings: () => Promise<AdminSettings | null>;

  saveSystemSettings: (
    settings: Omit<
      AdminSettings,
      "id" | "createdAt" | "updatedAt"
    >,
  ) => Promise<AdminSettings>;

    updateProfile: (
    profile: Pick<
      AppUser,
      "name" | "email" | "phone" | "address" | "avatar_url"
    >,
  ) => Promise<void>;

  saveUser: (u: AppUser) => void;

  setUserRole: (
  userId: string,
  role: UserRole,
) => Promise<void>;

  setUserStatus: (
  userId: string,
  status: AppUser["status"],
) => Promise<void>;

  getMyShop: () => Promise<Shop | null>;
  applyForShop: (input: {
    name: string;
    description?: string;
    logo_url?: string;
  }) => Promise<Shop>;
}

const StoreContext = createContext<StoreValue | null>(
  null,
);

function normalize(raw: Partial<State>): State {
  const merged: State = {
    ...defaultState,
    ...raw,
    user: null,
  };

  if (!merged.plants?.length) {
    merged.plants = seedPlants;
  }

  if (!merged.qrCodes?.length) {
    merged.qrCodes = seedQrCodes(
      merged.plants,
    );
  }

  if (!merged.users?.length) {
    merged.users = initialUsers;
  }

  return merged;
}

/**
 * =========================================================
 * SUPABASE TYPES
 * =========================================================
 */

interface SupabasePlantRow {
  id: string;
  name: string;
  scientific_name: string;
  price: number | string;
  image: string;
  category: string;
  description: string;
  light: Plant["light"];
  watering_frequency_days: number;
  watering_label: string;
  difficulty: Plant["difficulty"];
  size: string;
  stock: number;
  rating: number;
  review_count: number;
  sold: number;
  archived: boolean;
  shop_id: string | null;
  shop_name?: string | null;
}

interface SupabaseCareRow {
  plant_id: string;
  watering: string;
  light: string;
  soil: string;
  fertilizer: string;
  temperature: string;
}

interface SupabaseSystemSettingsRow {
  id: string;
  store_name: string | null;
  store_location: string | null;
  contact_phone: string | null;
  contact_email: string | null;
  pickup_enabled: boolean | null;
  delivery_enabled: boolean | null;
  qr_enabled: boolean | null;
  auto_order_notification: boolean | null;
  maintenance_mode: boolean | null;
  created_at: string;
  updated_at: string;
}

/**
 * =========================================================
 * MAP SUPABASE PLANTS
 * =========================================================
 */

function mapSupabasePlants(
  plantsData: SupabasePlantRow[],
  careData: SupabaseCareRow[],
): Plant[] {
  return plantsData.map((row) => {
    const seed = seedPlants.find(
      (p) => p.id === row.id,
    );

    const care = careData.find(
      (c) => c.plant_id === row.id,
    );

    return {
      id: row.id,
      name: row.name,
      scientific_name: row.scientific_name,

      price: Number(row.price ?? 0),

      image:
        row.image ??
        seed?.image ??
        "",

      category: row.category,
      description: row.description,

      light: row.light,

      watering_frequency_days: Number(
        row.watering_frequency_days ?? 7,
      ),

      watering_label:
        row.watering_label,

      difficulty: row.difficulty,

      size: row.size,

      stock: Number(row.stock ?? 0),

      rating: Number(row.rating ?? 0),

      review_count: Number(
        row.review_count ?? 0,
      ),

      sold: Number(row.sold ?? 0),

      archived: Boolean(
        row.archived ?? false,
      ),

      shop_id: row.shop_id ?? null,
      shop_name: row.shop_name ?? null,

      care: {
        plant_id: row.id,

        watering:
          care?.watering ?? "",

        light:
          care?.light ??
          row.light ??
          "",

        soil:
          care?.soil ?? "",

        fertilizer:
          care?.fertilizer ?? "",

        temperature:
          care?.temperature ?? "",
      },
    } as Plant;
  });
}

/**
 * =========================================================
 * MAP SYSTEM SETTINGS
 * =========================================================
 */

function mapSystemSettings(
  row: SupabaseSystemSettingsRow,
): AdminSettings {
  return {
    id: row.id,

    storeName:
      row.store_name ??
      "AG winkkku",

    storeLocation:
      row.store_location ??
      "มหาวิทยาลัยขอนแก่น",

    contactPhone:
      row.contact_phone ??
      "",

    contactEmail:
      row.contact_email ??
      "",

    pickupEnabled:
      Boolean(row.pickup_enabled),

    deliveryEnabled:
      Boolean(row.delivery_enabled),

    qrEnabled:
      Boolean(row.qr_enabled),

    autoOrderNotification:
      Boolean(
        row.auto_order_notification,
      ),

    maintenanceMode:
      Boolean(row.maintenance_mode),

    createdAt:
      row.created_at,

    updatedAt:
      row.updated_at,
  };
}

/**
 * =========================================================
 * CURRENT APP USER
 * =========================================================
 */

async function getCurrentAppUser(): Promise<AppUser | null> {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.user) {
    return null;
  }

  const authUser = session.user;

  const {
    data: profile,
    error: profileError,
  } = await supabase
    .from("profiles")
    .select(
     "id, name, email, points, status, phone, address, avatar_url, created_at",
    )
    .eq("id", authUser.id)
    .maybeSingle();

  if (profileError) {
    console.error(
      "PROFILE LOAD ERROR:",
      profileError,
    );

    return null;
  }

  const {
    data: roleData,
    error: roleError,
  } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", authUser.id)
    .limit(1)
    .maybeSingle();

  if (roleError) {
    console.error(
      "ROLE LOAD ERROR:",
      roleError,
    );

    return null;
  }

  const role = (
    roleData?.role ?? "customer"
  ) as UserRole;

    return {
    id: authUser.id,

    name:
      authUser.user_metadata?.["name"] ||
      authUser.email?.split("@")[0] ||
      "ผู้ใช้",

    email:
      profile?.email ||
      authUser.email ||
      "",

    role,

    points:
      profile?.points ?? 0,

    status:
      profile?.status === "ระงับ"
        ? ("ระงับ" as AppUser["status"])
        : ("ใช้งาน" as AppUser["status"]),

    phone:
      profile?.phone ?? "",

    address:
      profile?.address ?? "",

    avatar_url:
      profile?.avatar_url ?? "",

    created_at:
      profile?.created_at ||
      authUser.created_at,
  };
}

/**
 * =========================================================
 * LOAD CURRENT USER ORDERS
 * =========================================================
 */

async function getCurrentUserOrders(
  userId: string,
): Promise<Order[]> {
  const {
    data: orderRows,
    error: orderError,
  } = await supabase
    .from("orders")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", {
      ascending: false,
    });

  if (orderError) {
    console.error(
      "ORDERS LOAD ERROR:",
      orderError,
    );

    return [];
  }

  if (
    !orderRows ||
    orderRows.length === 0
  ) {
    return [];
  }

  const orderIds = orderRows.map(
    (order) => order.id,
  );

  const {
    data: itemRows,
    error: itemError,
  } = await supabase
    .from("order_items")
    .select(
      "order_id, plant_id, name, price, quantity, image",
    )
    .in("order_id", orderIds);

  if (itemError) {
    console.error(
      "ORDER ITEMS LOAD ERROR:",
      itemError,
    );

    return [];
  }

  return orderRows.map(
    (order) =>
      ({
        ...order,

        subtotal:
          Number(order.subtotal),

        shipping:
          Number(order.shipping),

        total:
          Number(order.total),

        items:
          (itemRows ?? [])
            .filter(
              (item) =>
                item.order_id ===
                order.id,
            )
            .map((item) => ({
              plant_id:
                item.plant_id,

              name:
                item.name,

              price:
                Number(item.price),

              quantity:
                item.quantity,

              image:
                item.image,
            })),
      }) as Order,
  );
}

/**
 * =========================================================
 * LOAD CURRENT USER REVIEWS
 * =========================================================
 */

async function getCurrentUserReviews(
  userId: string,
): Promise<Review[]> {
  const {
    data: reviewRows,
    error: reviewError,
  } = await supabase
    .from("reviews")
    .select(
      "id, user_id, plant_id, order_id, rating, comment, image, created_at",
    )
    .eq("user_id", userId)
    .order("created_at", {
      ascending: false,
    });

  if (reviewError) {
    console.error(
      "REVIEWS LOAD ERROR:",
      reviewError,
    );

    return [];
  }

  if (
    !reviewRows ||
    reviewRows.length === 0
  ) {
    return [];
  }

  const {
    data: profileRows,
    error: profileError,
  } = await supabase
    .from("profiles")
    .select("id, name")
    .eq("id", userId);

  if (profileError) {
    console.error(
      "REVIEW PROFILE LOAD ERROR:",
      profileError,
    );
  }

  const author =
    profileRows?.[0]?.name ??
    "ผู้ใช้";

  return reviewRows.map(
    (row) => ({
      id: row.id,
      user_id: row.user_id,
      plant_id: row.plant_id,
      order_id: row.order_id,
      rating: Number(row.rating),
      comment:
        row.comment ?? "",
      image:
        row.image ??
        undefined,
      created_at:
        row.created_at,
      author,
    }),
  );
}

/**
 * =========================================================
 * LOAD CURRENT USER DIAGNOSES
 * =========================================================
 */

/**
 * =========================================================
 * LOAD CURRENT USER CARE LOGS
 * =========================================================
 */

async function getCurrentUserDiagnoses(
  userId: string,
): Promise<PlantDiagnosis[]> {
  const {
    data: diagnosisRows,
    error: diagnosisError,
  } = await supabase
    .from("plant_diagnoses")
    .select(
      "id, user_id, user_plant_id, image, detected_plant, health, problem, cause, recommendation, created_at",
    )
    .eq("user_id", userId)
    .order("created_at", {
      ascending: false,
    });

  if (diagnosisError) {
    console.error(
      "DIAGNOSES LOAD ERROR:",
      diagnosisError,
    );

    return [];
  }

  return (
    diagnosisRows ?? []
  ).map(
    (row) => ({
      id: row.id,
      user_id: row.user_id,
      user_plant_id: row.user_plant_id ?? undefined,
      image: row.image ?? "",
      detected_plant:
        row.detected_plant,
      health:
        row.health,
      problem:
        row.problem,
      cause:
        row.cause,
      recommendation:
        row.recommendation,
      created_at:
        row.created_at,
    }),
  );
}

/**
 * =========================================================
 * LOAD CURRENT USER PLANTS
 * =========================================================
 */

async function getCurrentUserPlants(
  userId: string,
): Promise<UserPlant[]> {
  const {
    data: plantRows,
    error: plantError,
  } = await supabase
    .from("user_plants")
    .select("*")
    .eq("user_id", userId)
    .order("started_at", {
      ascending: false,
    });

  if (plantError) {
    console.error(
      "USER PLANTS LOAD ERROR:",
      plantError,
    );

    return [];
  }

  return (
    (plantRows ?? []) as UserPlant[]
  );
}

/**
 * =========================================================
 * LOAD CURRENT USER CARE LOGS
 * =========================================================
 */

async function getCurrentUserCareLogs(
  userPlantIds: string[],
): Promise<CareLog[]> {
  if (userPlantIds.length === 0) {
    return [];
  }

  const {
    data: careRows,
    error: careError,
  } = await supabase
    .from("care_logs")
    .select(
      "id, user_plant_id, type, created_at, note",
    )
    .in("user_plant_id", userPlantIds)
    .order("created_at", {
      ascending: false,
    });

  if (careError) {
    console.error(
      "CARE LOGS LOAD ERROR:",
      careError,
    );

    return [];
  }

  return (careRows ?? []).map(
    (row) => ({
      id: row.id,
      user_plant_id:
        row.user_plant_id,
      type: row.type,
      created_at:
        row.created_at,
      note:
        row.note ?? undefined,
    }),
  );
}

/**
 * =========================================================
 * LOAD / SYNC CURRENT USER CART
 * =========================================================
 */

async function getCurrentUserCart(
  userId: string,
): Promise<CartItem[]> {
  const {
    data,
    error,
  } = await supabase
    .from("cart_items")
    .select("plant_id, quantity")
    .eq("user_id", userId);

  if (error) {
    console.error(
      "CART LOAD ERROR:",
      error,
    );
    return [];
  }

  return (data ?? []).map(
    (row) => ({
      plant_id: row.plant_id,
      quantity: Math.max(
        1,
        Number(row.quantity ?? 1),
      ),
    }),
  );
}

async function upsertUserCartItem(
  userId: string,
  plantId: string,
  quantity: number,
): Promise<void> {
  const {
    error,
  } = await supabase
    .from("cart_items")
    .upsert(
      {
        user_id: userId,
        plant_id: plantId,
        quantity: Math.max(1, quantity),
      },
      {
        onConflict:
          "user_id,plant_id",
      },
    );

  if (error) {
    console.error(
      "CART SAVE ERROR:",
      error,
    );
    throw error;
  }
}

async function removeUserCartItem(
  userId: string,
  plantId: string,
): Promise<void> {
  const {
    error,
  } = await supabase
    .from("cart_items")
    .delete()
    .eq("user_id", userId)
    .eq("plant_id", plantId);

  if (error) {
    console.error(
      "CART DELETE ERROR:",
      error,
    );
    throw error;
  }
}

async function clearUserCart(
  userId: string,
): Promise<void> {
  const {
    error,
  } = await supabase
    .from("cart_items")
    .delete()
    .eq("user_id", userId);

  if (error) {
    console.error(
      "CART CLEAR ERROR:",
      error,
    );
    throw error;
  }
}

/**
 * =========================================================
 * STORE PROVIDER
 * =========================================================
 */

export function StoreProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [state, setState] =
    useState<State>(
      defaultState,
    );

  const [loading, setLoading] =
    useState(true);

  /**
   * =======================================================
   * LOAD PROTOTYPE LOCAL STORAGE
   * =======================================================
   */

  useEffect(() => {
    try {
      const raw =
        localStorage.getItem(KEY);

      if (raw) {
        setState(
          normalize(
            JSON.parse(raw) as Partial<State>,
          ),
        );
      }
    } catch {
      /* ignore */
    }
  }, []);

  /**
   * =======================================================
   * LOAD ACTIVE PLANTS FROM SUPABASE
   * =======================================================
   */

  useEffect(() => {
    let mounted = true;

    const loadPlants =
      async () => {
        const {
          data: plantsData,
          error: plantsError,
        } = await supabase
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
              size,
              stock,
              rating,
              review_count,
              sold,
              archived,
              shop_id
            `,
          )
          .eq("archived", false)
          .order("created_at", {
            ascending: true,
          });

        if (plantsError) {
          console.error(
            "PLANTS LOAD ERROR:",
            plantsError,
          );

          return;
        }

        if (!plantsData?.length) {
          return;
        }

        const plantIds =
          plantsData.map(
            (plant) =>
              plant.id,
          );

        const shopIds = Array.from(
          new Set(
            plantsData
              .map((plant) => plant.shop_id)
              .filter((id): id is string => Boolean(id)),
          ),
        );

        const { data: shopData, error: shopError } = shopIds.length
          ? await supabase
              .from("shops")
              .select("id,name")
              .in("id", shopIds)
              .eq("status", "approved")
          : { data: [], error: null };

        if (shopError) {
          console.error("PLANT SHOPS LOAD ERROR:", shopError);
        }

        const shopNameById = new Map(
          (shopData ?? []).map((shop) => [shop.id, shop.name]),
        );

        const plantsWithShopNames = plantsData.map((plant) => ({
          ...plant,
          shop_name: plant.shop_id
            ? shopNameById.get(plant.shop_id) ?? null
            : null,
        }));

        const {
          data: careData,
          error: careError,
        } = await supabase
          .from(
            "plant_care_info",
          )
          .select(
            `
              plant_id,
              watering,
              light,
              soil,
              fertilizer,
              temperature
            `,
          )
          .in(
            "plant_id",
            plantIds,
          );

        if (careError) {
          console.error(
            "PLANT CARE LOAD ERROR:",
            careError,
          );
        }

        const mappedPlants =
          mapSupabasePlants(
            plantsWithShopNames as SupabasePlantRow[],
            (careData ??
              []) as SupabaseCareRow[],
          );

        if (!mounted) {
          return;
        }

        setState(
          (current) => ({
            ...current,
            plants:
              mappedPlants,
          }),
        );
      };

    void loadPlants();

    return () => {
      mounted = false;
    };
  }, []);

  /**
   * =======================================================
   * LOAD SUPABASE USER
   * =======================================================
   */

  useEffect(() => {
    let mounted = true;

    const loadUser =
      async () => {
        try {
          const appUser =
            await getCurrentAppUser();

          if (!mounted) {
            return;
          }

          const userOrders =
            appUser?.id
              ? await getCurrentUserOrders(
                  appUser.id,
                )
              : [];

          const serverCart =
            appUser?.id
              ? await getCurrentUserCart(
                  appUser.id,
                )
              : [];

          const localCart =
            appUser?.id
              ? normalize(
                  JSON.parse(
                    localStorage.getItem(KEY) || "{}",
                  ) as Partial<State>,
                ).cart
              : [];

          // Supabase is the source of truth for an authenticated user's cart.
          // The previous implementation added localStorage quantities to the
          // server quantities on every refresh. Because normal cart updates
          // are already persisted to Supabase, that caused 2 -> 4 -> 8 growth.
          // Only migrate a legacy local cart when the server cart is empty.
          let mergedCart = serverCart;

          if (
            appUser?.id &&
            serverCart.length === 0 &&
            localCart.length > 0
          ) {
            mergedCart = localCart.map((item) => ({
              ...item,
              quantity: Math.max(1, item.quantity),
            }));

            await Promise.all(
              mergedCart.map((item) =>
                upsertUserCartItem(
                  appUser.id,
                  item.plant_id,
                  item.quantity,
                ),
              ),
            );
          }

          const userSubscription = appUser?.id
            ? await supabase.from("user_subscriptions")
                .select("id,user_id,plan,status,started_at,expires_at,created_at,updated_at")
                .eq("user_id", appUser.id).maybeSingle()
            : { data: null, error: null };
          if (userSubscription.error) console.error("SUBSCRIPTION LOAD ERROR:", userSubscription.error);

          const userDiagnoses =
            appUser?.id
              ? await getCurrentUserDiagnoses(
                  appUser.id,
                )
              : [];

          const userPlants =
            appUser?.id
              ? await getCurrentUserPlants(
                  appUser.id,
                )
              : [];

          const careLogs =
            userPlants.length > 0
              ? await getCurrentUserCareLogs(
                  userPlants.map((plant) => plant.id),
                )
              : [];

          const userReviews =
            appUser?.id
              ? await getCurrentUserReviews(
                  appUser.id,
                )
              : [];

          const userCareLogs =
            await getCurrentUserCareLogs(
              userPlants.map(
                (up) => up.id,
              ),
            );

          if (!mounted) {
            return;
          }

          setState(
            (current) => ({
              ...current,
              user: appUser,
              cart:
                mergedCart,
              orders:
                userOrders,
              userPlants:
                userPlants,
              reviews:
                userReviews,
              diagnoses:
                userDiagnoses,
              subscription: (userSubscription.data ?? null) as PlantSubscription | null,
              careLogs:
                userCareLogs,
            }),
          );
        } catch (error) {
          console.error(
            "AUTH LOAD ERROR:",
            error,
          );

          if (mounted) {
            setState(
              (current) => ({
                ...current,
                user: null,
              }),
            );
          }
        } finally {
          if (mounted) {
            setLoading(false);
          }
        }
      };

    void loadUser();

    const {
      data: {
        subscription,
      },
    } =
      supabase.auth.onAuthStateChange(
        (event) => {
          if (
            event ===
            "SIGNED_OUT"
          ) {
            if (mounted) {
              setState(
                (current) => ({
                  ...current,
                  user: null,
                  cart: [],
                  reviews: [],
                  diagnoses: [],
                  orders: [],
                  userPlants: [],
                  careLogs: [],
                }),
              );
            }

            return;
          }

          if (
            event ===
              "SIGNED_IN" ||
            event ===
              "TOKEN_REFRESHED" ||
            event ===
              "USER_UPDATED"
          ) {
            setTimeout(() => {
              if (!mounted) {
                return;
              }

              getCurrentAppUser()
                .then(
                  async (
                    appUser,
                  ) => {
                    if (
                      !mounted
                    ) {
                      return;
                    }

                    const userOrders =
                      appUser?.id
                        ? await getCurrentUserOrders(
                            appUser.id,
                          )
                        : [];

                    const serverCart =
                      appUser?.id
                        ? await getCurrentUserCart(
                            appUser.id,
                          )
                        : [];

                    const userDiagnoses =
                      appUser?.id
                        ? await getCurrentUserDiagnoses(
                            appUser.id,
                          )
                        : [];

                    const userPlants =
                      appUser?.id
                        ? await getCurrentUserPlants(
                            appUser.id,
                          )
                        : [];

                    const userReviews =
                      appUser?.id
                        ? await getCurrentUserReviews(
                            appUser.id,
                          )
                        : [];

                    const userCareLogs =
                      await getCurrentUserCareLogs(
                        userPlants.map(
                          (up) => up.id,
                        ),
                      );

                    if (
                      !mounted
                    ) {
                      return;
                    }

                    setState(
                      (current) => ({
                        ...current,
                        user:
                          appUser,
                        cart:
                          serverCart,
                        orders:
                          userOrders,
                        userPlants:
                          userPlants,
                        reviews:
                          userReviews,
                        diagnoses:
                          userDiagnoses,
                        careLogs:
                          userCareLogs,
                      }),
                    );
                  },
                )
                .catch(
                  (error) => {
                    console.error(
                      "AUTH STATE LOAD ERROR:",
                      error,
                    );
                  },
                );
            }, 0);
          }
        },
      );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  /**
   * =======================================================
   * LOCAL STORAGE
   * =======================================================
   */

  useEffect(() => {
  if (loading) {
    return;
  }

  try {
    const stateToSave = {
      ...state,
      user: null,
      cart: state.cart,
    };

    localStorage.setItem(
      KEY,
      JSON.stringify(stateToSave),
    );
  } catch {
    /* ignore */
  }
}, [state, loading]);

  /**
   * =======================================================
   * PATCH
   * =======================================================
   */

  const patch = useCallback(
    (fn: (s: State) => State) => {
      setState(
        (s) => fn(s),
      );
    },
    [],
  );

  /**
   * =======================================================
   * LOAD ALL ORDERS
   * =======================================================
   */

  const getAllOrders =
    useCallback(
      async (): Promise<Order[]> => {
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError) {
          console.error(
            "STAFF USER LOAD ERROR:",
            userError,
          );
          return [];
        }

        if (!user) {
          return [];
        }

        // Staff should only see orders belonging to their own shop.
        // Resolve the shop from the authenticated staff account first,
        // then scope the order query by that shop_id.
        const {
          data: shop,
          error: shopError,
        } = await supabase
          .from("shops")
          .select("id")
          .eq("owner_id", user.id)
          .eq("status", "approved")
          .maybeSingle();

        if (shopError) {
          console.error(
            "STAFF SHOP LOAD ERROR:",
            shopError,
          );
          throw shopError;
        }

        if (!shop) {
          return [];
        }

        const {
          data: orderRows,
          error: orderError,
        } = await supabase
          .from("orders")
          .select("*")
          .eq("shop_id", shop.id)
          .order("created_at", {
            ascending: false,
          });

        if (orderError) {
          console.error(
            "ALL ORDERS LOAD ERROR:",
            orderError,
          );

          return [];
        }

        if (
          !orderRows ||
          orderRows.length === 0
        ) {
          return [];
        }

        const orderIds =
          orderRows.map(
            (order) =>
              order.id,
          );

        const {
          data: itemRows,
          error: itemError,
        } = await supabase
          .from("order_items")
          .select(
            "order_id, plant_id, name, price, quantity, image",
          )
          .in(
            "order_id",
            orderIds,
          );

        if (itemError) {
          console.error(
            "ALL ORDER ITEMS LOAD ERROR:",
            itemError,
          );

          throw itemError;
        }

        return orderRows.map(
          (order) =>
            ({
              ...order,

              subtotal:
                Number(
                  order.subtotal,
                ),

              shipping:
                Number(
                  order.shipping,
                ),

              total:
                Number(
                  order.total,
                ),

              items:
                (itemRows ?? [])
                  .filter(
                    (item) =>
                      item.order_id ===
                      order.id,
                  )
                  .map(
                    (item) => ({
                      plant_id:
                        item.plant_id,

                      name:
                        item.name,

                      price:
                        Number(
                          item.price,
                        ),

                      quantity:
                        item.quantity,

                      image:
                        item.image,
                    }),
                  ),
            }) as Order,
        );
      },
      [],
    );

  /**
   * =======================================================
   * GET PLANT
   * =======================================================
   */

  const getPlantById =
    useCallback(
      (id: string) =>
        state.plants.find(
          (p) =>
            p.id === id,
        ) ??
        seedPlants.find(
          (p) =>
            p.id === id,
        ),
      [state.plants],
    );

  /**
   * =======================================================
   * GET ORDER BY ID
   * =======================================================
   */

  const getOrderById =
    useCallback(
      async (
        orderId: string,
      ): Promise<Order | null> => {
        const userId =
          state.user?.id;

        if (!userId) {
          return null;
        }

        const {
          data: orderRow,
          error: orderError,
        } = await supabase
          .from("orders")
          .select("*")
          .eq("id", orderId)
          .eq(
            "user_id",
            userId,
          )
          .maybeSingle();

        if (orderError) {
          console.error(
            "ORDER LOAD ERROR:",
            orderError,
          );

          throw orderError;
        }

        if (!orderRow) {
          return null;
        }

        const {
          data: itemRows,
          error: itemError,
        } = await supabase
          .from("order_items")
          .select(
            "order_id, plant_id, name, price, quantity, image",
          )
          .eq(
            "order_id",
            orderId,
          );

        if (itemError) {
          console.error(
            "ORDER ITEMS LOAD ERROR:",
            itemError,
          );

          throw itemError;
        }

        return {
          ...orderRow,

          subtotal:
            Number(
              orderRow.subtotal,
            ),

          shipping:
            Number(
              orderRow.shipping,
            ),

          total:
            Number(
              orderRow.total,
            ),

          items:
            (itemRows ?? []).map(
              (item) => ({
                plant_id:
                  item.plant_id,

                name:
                  item.name,

                price:
                  Number(
                    item.price,
                  ),

                quantity:
                  item.quantity,

                image:
                  item.image,
              }),
            ),
        } as Order;
      },
      [state.user],
    );

  /**
   * =======================================================
   * CART
   * =======================================================
   */

  const addToCart:
    StoreValue["addToCart"] =
    useCallback(
      (
        plantId,
        qty = 1,
      ) => {
        const userId =
          state.user?.id;

        const existing =
          state.cart.find(
            (c) =>
              c.plant_id ===
              plantId,
          );

        const nextQuantity =
          (existing?.quantity ?? 0) +
          qty;

        patch((s) => ({
          ...s,
          cart: existing
            ? s.cart.map(
                (c) =>
                  c.plant_id ===
                  plantId
                    ? {
                        ...c,
                        quantity:
                          nextQuantity,
                      }
                    : c,
              )
            : [
                ...s.cart,
                {
                  plant_id:
                    plantId,
                  quantity:
                    qty,
                },
              ],
        }));

        if (userId) {
          void upsertUserCartItem(
            userId,
            plantId,
            nextQuantity,
          ).catch((error) => {
            console.error(
              "ADD CART SYNC ERROR:",
              error,
            );
          });
        }
      },
      [patch, state.cart, state.user],
    );

  const setQty:
    StoreValue["setQty"] =
    useCallback(
      (
        plantId,
        qty,
      ) => {
        const userId =
          state.user?.id;
        const nextQuantity =
          Math.max(1, qty);

        patch((s) => ({
          ...s,

          cart: s.cart.map(
            (c) =>
              c.plant_id ===
              plantId
                ? {
                    ...c,
                    quantity:
                      nextQuantity,
                  }
                : c,
          ),
        }));

        if (userId) {
          void upsertUserCartItem(
            userId,
            plantId,
            nextQuantity,
          ).catch((error) => {
            console.error(
              "SET CART SYNC ERROR:",
              error,
            );
          });
        }
      },
      [patch, state.user],
    );

  const removeFromCart:
    StoreValue["removeFromCart"] =
    useCallback(
      (plantId) => {
        const userId =
          state.user?.id;

        patch((s) => ({
          ...s,

          cart: s.cart.filter(
            (c) =>
              c.plant_id !==
              plantId,
          ),
        }));

        if (userId) {
          void removeUserCartItem(
            userId,
            plantId,
          ).catch((error) => {
            console.error(
              "REMOVE CART SYNC ERROR:",
              error,
            );
          });
        }
      },
      [patch, state.user],
    );

  const clearCart =
    useCallback(
      () => {
        const userId =
          state.user?.id;

        patch((s) => ({
          ...s,
          cart: [],
        }));

        if (userId) {
          void clearUserCart(
            userId,
          ).catch((error) => {
            console.error(
              "CLEAR CART SYNC ERROR:",
              error,
            );
          });
        }
      },
      [patch, state.user],
    );

  const subtotal =
    useMemo(
      () =>
        state.cart.reduce(
          (sum, c) =>
            sum +
            (getPlantById(
              c.plant_id,
            )?.price ?? 0) *
              c.quantity,
          0,
        ),
      [
        state.cart,
        getPlantById,
      ],
    );

  const cartCount =
    useMemo(
      () =>
        state.cart.reduce(
          (n, c) =>
            n + c.quantity,
          0,
        ),
      [state.cart],
    );

  /**
   * =======================================================
   * ORDER
   * =======================================================
   */

  const placeOrder:
    StoreValue["placeOrder"] =
    useCallback(
      async (info) => {
        if (!state.user?.id) {
          throw new Error(
            "กรุณาเข้าสู่ระบบก่อนสั่งซื้อ",
          );
        }

        const items =
          state.cart.map(
            (c) => {
              const plant =
                getPlantById(
                  c.plant_id,
                );

              if (!plant) {
                throw new Error(
                  `ไม่พบข้อมูลต้นไม้ ${c.plant_id}`,
                );
              }

              return {
                plant_id:
                  plant.id,

                name:
                  plant.name,

                price:
                  plant.price,

                quantity:
                  c.quantity,

                image:
                  plant.image,
              };
            },
          );

        if (
          items.length ===
          0
        ) {
          throw new Error(
            "ไม่มีสินค้าในตะกร้า",
          );
        }

        const shopIds = Array.from(
          new Set(
            items.map((item) => getPlantById(item.plant_id)?.shop_id),
          ),
        );

        if (
          shopIds.length !== 1 ||
          shopIds[0] == null ||
          items.some((item) => getPlantById(item.plant_id)?.shop_id == null)
        ) {
          throw new Error(
            "ตะกร้าต้องมีสินค้าจากร้านเดียวกันก่อนสั่งซื้อ",
          );
        }

        const {
          data,
          error,
        } =
          await supabase.rpc(
            "create_order",
            {
              p_user_id:
                state.user.id,

              p_customer_name:
                info.customer_name,

              p_phone:
                info.phone,

              p_location:
                info.location,

              p_delivery_method:
                info.delivery_method,

              p_payment_method:
                info.payment_method,

              p_items:
                items.map(
                  (item) => ({
                    plant_id:
                      item.plant_id,

                    quantity:
                      item.quantity,
                  }),
                ),
            },
          );

        if (error) {
          console.error(
            "CREATE ORDER ERROR:",
            JSON.stringify(
              {
                code: error?.code,
                message: error?.message,
                details: error?.details,
                hint: error?.hint,
              },
              null,
              2,
            ),
          );

          throw error;
        }

        if (!data) {
          throw new Error(
            "Supabase ไม่ได้ส่งข้อมูล Order กลับมา",
          );
        }

        // create_order() creates the order and clears stock,
        // but it does not remove the customer's cart rows.
        // Clear the server-side cart only after the order was created successfully.
        await clearUserCart(state.user.id);

        const order: Order =
          {
            id: data.id,

            user_id:
              data.user_id ??
              state.user.id,

            created_at:
              data.created_at ??
              new Date().toISOString(),

            items,

            subtotal:
              Number(
                data.subtotal ??
                  0,
              ),

            shipping:
              Number(
                data.shipping ??
                  0,
              ),

            total:
              Number(
                data.total ??
                  0,
              ),

            status:
              data.status as OrderStatus,

            customer_name:
              data.customer_name,

            phone:
              data.phone,

            location:
              data.location,

            delivery_method:
              data.delivery_method,

            payment_method:
              data.payment_method,

            shop_id:
              data.shop_id ?? shopIds[0] ?? null,
          };

        patch((s) => {
  console.log("BEFORE CLEAR CART:", s.cart);

  const nextState = {
    ...s,

    cart: [],

    orders: [
      order,
      ...s.orders,
    ],

    userPlants: s.userPlants,

    plants: s.plants.map(
      (plant) => {
        const line = items.find(
          (item) =>
            item.plant_id === plant.id,
        );

        return line
          ? {
              ...plant,
              stock: Math.max(
                0,
                plant.stock - line.quantity,
              ),
              sold:
                plant.sold +
                line.quantity,
            }
          : plant;
      },
    ),
  };

  localStorage.setItem(
  KEY,
  JSON.stringify({
    ...nextState,
    user: null,
  }),
);

  console.log("AFTER CLEAR CART:", nextState.cart);

  return nextState;
});
return order;
      },
      [patch, getPlantById, state.cart, state.user],
      );
  /**
   * =======================================================
   * UPDATE ORDER STATUS
   * =======================================================
   */

    const updateOrderStatus:
    StoreValue["updateOrderStatus"] =
    useCallback(
      async (
        orderId,
        status,
      ) => {
        if (status === "สำเร็จ") {
          const {
            data,
            error,
          } = await supabase.rpc(
            "complete_order",
            {
              p_order_id:
                orderId,
            },
          );

          if (error) {
            console.error(
              "COMPLETE ORDER ERROR:",
              error,
            );

            throw error;
          }

          if (!data) {
            throw new Error(
              "Supabase ไม่ได้ส่งข้อมูล Order กลับมา",
            );
          }

          patch((s) => ({
            ...s,

            orders:
              s.orders.map(
                (o) =>
                  o.id ===
                  orderId
                    ? {
                        ...o,
                        status:
                          "สำเร็จ",
                      }
                    : o,
              ),
          }));

          return;
        }

        const {
          error,
        } = await supabase
          .from("orders")
          .update({
            status,
          })
          .eq(
            "id",
            orderId,
          );

        if (error) {
          console.error(
            "UPDATE ORDER STATUS ERROR:",
            error,
          );

          throw error;
        }

        patch((s) => ({
          ...s,

          orders:
            s.orders.map(
              (o) =>
                o.id ===
                orderId
                  ? {
                      ...o,
                      status,
                    }
                  : o,
            ),
        }));
      },
      [patch],
    );

  /**
   * =======================================================
   * SAVE PLANT
   * =======================================================
   */

  const savePlant:
    StoreValue["savePlant"] =
    useCallback(
      async (plant) => {
        try {
          const { data: sessionData } = await supabase.auth.getUser();
          const currentUserId = sessionData.user?.id;
          let shopId: string | null = null;

          if (currentUserId) {
            const { data: ownShop } = await supabase
              .from("shops")
              .select("id,status")
              .eq("owner_id", currentUserId)
              .eq("status", "approved")
              .maybeSingle();
            shopId = ownShop?.id ?? null;
          }

          const plantData = {
            id: plant.id,

            name: plant.name,

            scientific_name:
              plant.scientific_name ??
              "",

            price: Number(
              plant.price ??
                0,
            ),

            image:
              plant.image ??
              "",

            category:
              plant.category ??
              "",

            description:
              plant.description ??
              "",

            light:
              plant.light ??
              "รำไร",

            watering_frequency_days:
              Number(
                plant.watering_frequency_days ??
                  7,
              ),

            watering_label:
              plant.watering_label ??
              "",

            difficulty:
              plant.difficulty ??
              "ง่าย",

            size:
              plant.size ??
              "",

            stock:
              Number(
                plant.stock ??
                  0,
              ),

            rating:
              Number(
                plant.rating ??
                  0,
              ),

            review_count:
              Number(
                plant.review_count ??
                  0,
              ),

            sold:
              Number(
                plant.sold ??
                  0,
              ),

            archived:
              Boolean(
                plant.archived ??
                  false,
              ),
            ...(shopId ? { shop_id: shopId } : {}),
          };

          const {
            data:
              existingPlant,
            error:
              checkError,
          } =
            await supabase
              .from(
                "plants",
              )
              .select("id")
              .eq(
                "id",
                plant.id,
              )
              .maybeSingle();

          if (checkError) {
            console.error(
              "CHECK PLANT ERROR:",
              checkError,
            );

            throw checkError;
          }

          if (
            existingPlant
          ) {
            const {
              error:
                updateError,
            } =
              await supabase
                .from(
                  "plants",
                )
                .update(
                  plantData,
                )
                .eq(
                  "id",
                  plant.id,
                );

            if (updateError) {
              console.error(
                "UPDATE PLANT ERROR:",
                updateError,
              );

              throw updateError;
            }
          } else {
            const {
              error:
                insertError,
            } =
              await supabase
                .from(
                  "plants",
                )
                .insert(
                  plantData,
                );

            if (insertError) {
              console.error(
                "INSERT PLANT ERROR:",
                insertError,
              );

              throw insertError;
            }
          }

          const careData = {
            plant_id:
              plant.id,

            watering:
              plant.care
                ?.watering ??
              "",

            light:
              plant.care
                ?.light ??
              "",

            soil:
              plant.care
                ?.soil ??
              "",

            fertilizer:
              plant.care
                ?.fertilizer ??
              "",

            temperature:
              plant.care
                ?.temperature ??
              "",
          };

          const {
            error:
              careError,
          } =
            await supabase
              .from(
                "plant_care_info",
              )
              .upsert(
                careData,
                {
                  onConflict:
                    "plant_id",
                },
              );

          if (careError) {
            console.error(
              "SAVE PLANT CARE ERROR:",
              careError,
            );

            throw careError;
          }

          patch((s) => {
            const exists =
              s.plants.some(
                (p) =>
                  p.id ===
                  plant.id,
              );

            const updatedPlant:
              Plant = {
              ...plant,

              archived:
                Boolean(
                  plant.archived ??
                    false,
                ),
            };

            return {
              ...s,

              plants: exists
                ? s.plants.map(
                    (p) =>
                      p.id ===
                      plant.id
                        ? updatedPlant
                        : p,
                  )
                : [
                    ...s.plants,
                    updatedPlant,
                  ],

              qrCodes:
                s.qrCodes.some(
                  (q) =>
                    q.plant_id ===
                    plant.id,
                )
                  ? s.qrCodes
                  : [
                      ...s.qrCodes,
                      ...seedQrCodes([
                        updatedPlant,
                      ]),
                    ],
            };
          });

          const {
            data:
              verifyData,
            error:
              verifyError,
          } =
            await supabase
              .from(
                "plants",
              )
              .select(
                "id, name, archived",
              )
              .eq(
                "id",
                plant.id,
              )
              .maybeSingle();

          if (verifyError) {
            console.error(
              "VERIFY PLANT ERROR:",
              verifyError,
            );

            throw verifyError;
          }

          if (!verifyData) {
            throw new Error(
              "ไม่พบข้อมูลต้นไม้หลังจากบันทึก",
            );
          }
        } catch (error) {
          console.error(
            "SAVE PLANT FAILED:",
            error,
          );

          throw error;
        }
      },
      [patch],
    );

  /**
   * =======================================================
   * GET ARCHIVED PLANTS
   * =======================================================
   */

  const getArchivedPlants =
    useCallback(
      async (): Promise<
        Plant[]
      > => {
        const {
          data:
            plantRows,
          error:
            plantError,
        } =
          await supabase
            .from(
              "plants",
            )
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
                size,
                stock,
                rating,
                review_count,
                sold,
                archived
              `,
            )
            .eq(
              "archived",
              true,
            )
            .order(
              "created_at",
              {
                ascending:
                  false,
              },
            );

        if (plantError) {
          console.error(
            "ARCHIVED PLANTS LOAD ERROR:",
            plantError,
          );

          throw plantError;
        }

        if (
          !plantRows ||
          plantRows.length ===
            0
        ) {
          return [];
        }

        const plantIds =
          plantRows.map(
            (row) =>
              row.id,
          );

        const {
          data:
            careRows,
          error:
            careError,
        } =
          await supabase
            .from(
              "plant_care_info",
            )
            .select(
              `
                plant_id,
                watering,
                light,
                soil,
                fertilizer,
                temperature
              `,
            )
            .in(
              "plant_id",
              plantIds,
            );

        if (careError) {
          console.error(
            "ARCHIVED CARE LOAD ERROR:",
            careError,
          );

          throw careError;
        }

        return mapSupabasePlants(
          plantRows as SupabasePlantRow[],
          (careRows ??
            []) as SupabaseCareRow[],
        );
      },
      [],
    );

  /**
   * =======================================================
   * ARCHIVE / UNARCHIVE
   * =======================================================
   */

  const archivePlant:
    StoreValue["archivePlant"] =
    useCallback(
      async (
        plantId,
        archived,
      ) => {
        const {
          error,
        } = await supabase
          .from("plants")
          .update({
            archived,
          })
          .eq(
            "id",
            plantId,
          );

        if (error) {
          console.error(
            "ARCHIVE PLANT ERROR:",
            error,
          );

          throw error;
        }

        if (archived) {
          patch((s) => ({
            ...s,

            plants:
              s.plants.filter(
                (p) =>
                  p.id !==
                  plantId,
              ),
          }));

          return;
        }

        const {
          data:
            plantData,
          error:
            loadError,
        } =
          await supabase
            .from(
              "plants",
            )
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
                size,
                stock,
                rating,
                review_count,
                sold,
                archived
              `,
            )
            .eq(
              "id",
              plantId,
            )
            .maybeSingle();

        if (loadError) {
          console.error(
            "UNARCHIVE LOAD ERROR:",
            loadError,
          );

          throw loadError;
        }

        if (!plantData) {
          return;
        }

        const {
          data:
            careData,
          error:
            careError,
        } =
          await supabase
            .from(
              "plant_care_info",
            )
            .select(
              `
                plant_id,
                watering,
                light,
                soil,
                fertilizer,
                temperature
              `,
            )
            .eq(
              "plant_id",
              plantId,
            );

        if (careError) {
          console.error(
            "UNARCHIVE CARE LOAD ERROR:",
            careError,
          );
        }

        const mapped =
          mapSupabasePlants(
            [
              plantData as SupabasePlantRow,
            ],
            (careData ??
              []) as SupabaseCareRow[],
          )[0];

        if (!mapped) {
          return;
        }

        patch((s) => ({
          ...s,

          plants:
            s.plants.some(
              (p) =>
                p.id ===
                mapped.id,
            )
              ? s.plants.map(
                  (p) =>
                    p.id ===
                    mapped.id
                      ? mapped
                      : p,
                )
              : [
                  ...s.plants,
                  mapped,
                ],
        }));
      },
      [patch],
    );

  /**
   * =======================================================
   * QR
   * =======================================================
   */

  const setQrActive:
    StoreValue["setQrActive"] =
    useCallback(
      (
        plantId,
        active,
      ) =>
        patch((s) => ({
          ...s,

          qrCodes:
            s.qrCodes.map(
              (q) =>
                q.plant_id ===
                plantId
                  ? {
                      ...q,
                      is_active:
                        active,
                      updated_at:
                        TODAY,
                    }
                  : q,
            ),
        })),
      [patch],
    );

  /**
   * =======================================================
   * MY PLANTS
   * =======================================================
   */

  const addUserPlant:
    StoreValue["addUserPlant"] =
    useCallback(
      async (
        plantId,
        nickname,
      ) => {
        const plant =
          getPlantById(
            plantId,
          );

        if (!plant) {
          return null;
        }

        const userId =
          state.user?.id;

        if (!userId) {
          console.error(
            "ADD USER PLANT ERROR: USER NOT LOGGED IN",
          );

          return null;
        }

        const up: UserPlant =
          {
            id: `up-${Date.now()}`,

            user_id:
              userId,

            plant_id:
              plant.id,

            nickname:
              nickname ||
              plant.name,

            description: null,

            image_url: null,

            started_at:
              TODAY,

            health: "ดี",

            last_watered_at:
              TODAY,

            next_water_at:
              addDays(
                TODAY,
                plant.watering_frequency_days,
              ),

            last_fertilized_at:
              TODAY,

            next_fertilize_at:
              addDays(
                TODAY,
                30,
              ),
          };

        const {
          error,
        } =
          await supabase
            .from(
              "user_plants",
            )
            .insert({
              id: up.id,
              user_id:
                up.user_id,
              plant_id:
                up.plant_id,
              nickname:
                up.nickname,
              description:
                up.description ?? null,
              image_url:
                up.image_url ?? null,
              started_at:
                up.started_at,
              health:
                up.health,
              last_watered_at:
                up.last_watered_at,
              next_water_at:
                up.next_water_at,
              last_fertilized_at:
                up.last_fertilized_at,
              next_fertilize_at:
                up.next_fertilize_at,
            });

        if (error) {
          console.error(
            "ADD USER PLANT SUPABASE ERROR:",
            error,
          );

          throw error;
        }

        patch((s) => ({
          ...s,

          userPlants: [
            up,
            ...s.userPlants,
          ],
        }));

        return up;
      },
      [
        patch,
        getPlantById,
        state.user,
      ],
    );

  const updateUserPlantProfile:
    StoreValue["updateUserPlantProfile"] =
    useCallback(
      async (
        userPlantId,
        profile,
      ) => {
        const userId = state.user?.id;

        if (!userId) {
          throw new Error("กรุณาเข้าสู่ระบบก่อนแก้ไขข้อมูลต้นไม้");
        }

        const existing = state.userPlants.find(
          (item) => item.id === userPlantId && item.user_id === userId,
        );

        if (!existing) {
          throw new Error("ไม่พบต้นไม้ของคุณ");
        }

        const nickname = profile.nickname.trim();

        if (!nickname) {
          throw new Error("กรุณาระบุชื่อต้นไม้");
        }

        const { data, error } = await supabase
          .from("user_plants")
          .update({
            nickname,
            description: profile.description.trim() || null,
            image_url: profile.image_url ?? existing.image_url ?? null,
          })
          .eq("id", userPlantId)
          .eq("user_id", userId)
          .select("*")
          .maybeSingle();

        if (error) {
          console.error("UPDATE USER PLANT PROFILE ERROR:", error);
          throw error;
        }

        if (!data) {
          throw new Error("ไม่สามารถบันทึกข้อมูลต้นไม้ได้");
        }

        patch((s) => ({
          ...s,
          userPlants: s.userPlants.map((item) =>
            item.id === userPlantId
              ? {
                  ...item,
                  nickname: data.nickname,
                  description: data.description ?? null,
                  image_url: data.image_url ?? null,
                }
              : item,
          ),
        }));
      },
      [patch, state.user, state.userPlants],
    );

  /**
   * =======================================================
   * WATER
   * =======================================================
   */
  
  const waterPlant:
    StoreValue["waterPlant"] =
    useCallback(
      async (id) => {
        const userPlant =
          state.userPlants.find(
            (up) =>
              up.id === id,
          );

        if (!userPlant) {
          return;
        }

        const wateringDays =
          getPlantById(
            userPlant.plant_id,
          )
            ?.watering_frequency_days ??
          5;

        const nextWaterAt =
          addDays(
            TODAY,
            wateringDays,
          );

        const {
          error:
            updateError,
        } =
          await supabase
            .from(
              "user_plants",
            )
            .update({
              health: "ดี",
              last_watered_at:
                TODAY,
              next_water_at:
                nextWaterAt,
            })
            .eq(
              "id",
              id,
            )
            .eq(
              "user_id",
              state.user?.id ??
                "",
            );

        if (updateError) {
  console.error(
    "WATER PLANT UPDATE ERROR:",
    updateError,
  );

  throw updateError;
}

const {
  data: careLog,
  error: careLogError,
} = await supabase
  .from("care_logs")
  .insert({
    id: `cl-${Date.now()}`,
    user_plant_id: id,
    type: "รดน้ำ",
    created_at: new Date().toISOString(),
    note: "รดน้ำตามรอบ",
  })
  .select(
    "id, user_plant_id, type, created_at, note",
  )
  .single();

if (careLogError) {
  console.error(
    "WATER CARE LOG ERROR:",
    careLogError,
  );

  throw careLogError;
}

if (!careLog) {
  throw new Error(
    "ไม่สามารถโหลดประวัติการรดน้ำที่เพิ่งบันทึกได้",
  );
}

patch((s) => ({
          ...s,

          userPlants:
            s.userPlants.map(
              (up) =>
                up.id === id
                  ? {
                      ...up,
                      health:
                        "ดี",
                      last_watered_at:
                        TODAY,
                      next_water_at:
                        nextWaterAt,
                    }
                  : up,
            ),

          careLogs: [
            {
              id: careLog.id,

              user_plant_id:
                careLog.user_plant_id,

              type:
                careLog.type,

              created_at:
                careLog.created_at,

              note:
                careLog.note ??
                undefined,
            },

            ...s.careLogs.filter(
              (log) =>
                log.id !==
                careLog.id,
            ),
          ],
        }));
      },
      [
        patch,
        getPlantById,
        state.userPlants,
        state.user,
      ],
    );

  /**
   * =======================================================
   * FERTILIZE
   * =======================================================
   */

  const fertilizePlant:
    StoreValue["fertilizePlant"] =
    useCallback(
      async (id) => {
        const userPlant =
          state.userPlants.find(
            (up) =>
              up.id === id,
          );

        if (!userPlant) {
          return;
        }

        const nextFertilizeAt =
          addDays(
            TODAY,
            30,
          );

        const {
          error:
            updateError,
        } =
          await supabase
            .from(
              "user_plants",
            )
            .update({
              last_fertilized_at:
                TODAY,
              next_fertilize_at:
                nextFertilizeAt,
            })
            .eq(
              "id",
              id,
            )
            .eq(
              "user_id",
              state.user?.id ??
                "",
            );

        if (updateError) {
  console.error(
    "FERTILIZE PLANT UPDATE ERROR:",
    updateError,
  );

  throw updateError;
}

const {
  error: careLogError,
} = await supabase
  .from("care_logs")
  .insert({
    id: `cl-${Date.now()}`,
    user_plant_id: id,
    type: "ใส่ปุ๋ย",
    created_at: new Date().toISOString(),
    note: "ใส่ปุ๋ยตามรอบ",
  });

if (careLogError) {
  console.error(
    "FERTILIZE CARE LOG ERROR:",
    careLogError,
  );

  throw careLogError;
}

patch((s) => ({
          ...s,

          userPlants:
            s.userPlants.map(
              (up) =>
                up.id === id
                  ? {
                      ...up,
                      last_fertilized_at:
                        TODAY,
                      next_fertilize_at:
                        nextFertilizeAt,
                    }
                  : up,
            ),

          careLogs: [
            {
              id: `cl-${Date.now()}`,

              user_plant_id:
                id,

              type:
                "ใส่ปุ๋ย",

              created_at:
                TODAY,
            },

            ...s.careLogs,
          ],
        }));
      },
      [
        patch,
        state.userPlants,
        state.user,
      ],
    );

  /**
   * =======================================================
   * REVIEW
   * =======================================================
   */

  const addReview:
    StoreValue["addReview"] =
    useCallback(
      async (r) => {
        const userId =
          state.user?.id;

        if (!userId) {
          throw new Error(
            "กรุณาเข้าสู่ระบบก่อนรีวิว",
          );
        }

        const {
          data,
          error,
        } = await supabase
          .from("reviews")
          .insert({
            user_id:
              userId,

            order_id:
              r.order_id,

            plant_id:
              r.plant_id,

            rating:
              r.rating,

            comment:
              r.comment,

            image:
              r.image ??
              null,
          })
          .select(
            "id, user_id, plant_id, order_id, rating, comment, image, created_at",
          )
          .single();

        if (error) {
          console.error(
            "ADD REVIEW ERROR:",
            error,
          );

          throw error;
        }

        const review:
          Review =
          {
            id:
              data.id,

            user_id:
              data.user_id,

            plant_id:
              data.plant_id,

            order_id:
              data.order_id,

            rating:
              Number(
                data.rating,
              ),

            comment:
              data.comment ??
              "",

            image:
              data.image ??
              undefined,

            created_at:
              data.created_at,

            author:
              state.user?.name ||
              "ผู้ใช้",
          };

        patch(
          (s) => ({
            ...s,

            reviews: [
              review,

              ...s.reviews.filter(
                (existing) =>
                  !(
                    existing.order_id ===
                      review.order_id &&
                    existing.plant_id ===
                      review.plant_id
                  ),
              ),
            ],
          }),
        );
      },
      [
        patch,
        state.user,
      ],
    );

  /**
   * =======================================================
   * DIAGNOSIS
   * =======================================================
   */

  const saveDiagnosis:
    StoreValue["saveDiagnosis"] =
    useCallback(
      async (d) => {
        const {
          data: {
            user: currentUser,
          },
          error: userError,
        } =
          await supabase.auth.getUser();

        if (
          userError ||
          !currentUser
        ) {
          throw new Error(
            "กรุณาเข้าสู่ระบบก่อนบันทึกผลการวิเคราะห์",
          );
        }

        const {
          data,
          error,
        } = await supabase
          .from(
            "plant_diagnoses",
          )
          .insert({
            user_id:
              currentUser.id,

            image:
              d.image,

            user_plant_id:
              d.user_plant_id ?? null,

            detected_plant:
              d.detected_plant,

            health:
              d.health,

            problem:
              d.problem,

            cause:
              d.cause,

            recommendation:
              d.recommendation,
          })
          .select(
            "id, user_id, user_plant_id, image, detected_plant, health, problem, cause, recommendation, created_at",
          )
          .single();

        if (error) {
          console.error(
            "SAVE DIAGNOSIS ERROR:",
            error,
          );

          throw error;
        }

        const savedDiagnosis:
          PlantDiagnosis =
          {
            id:
              data.id,

            user_id:
              data.user_id,

            user_plant_id:
              data.user_plant_id ?? undefined,

            image:
              data.image ?? "",

            detected_plant:
              data.detected_plant,

            health:
              data.health,

            problem:
              data.problem,

            cause:
              data.cause,

            recommendation:
              data.recommendation,

            created_at:
              data.created_at,
          };

        patch((s) => ({
          ...s,

          diagnoses: [
            savedDiagnosis,
            ...s.diagnoses,
          ],
        }));
      },
      [patch],
    );

  /**
   * =======================================================
   * SYSTEM SETTINGS
   * =======================================================
   */

  const getSystemSettings =
    useCallback(
      async (): Promise<
        AdminSettings | null
      > => {
        const {
          data,
          error,
        } = await supabase
          .from("system_settings")
          .select("*")
          .limit(1)
          .maybeSingle();

        if (error) {
          console.error(
            "SYSTEM SETTINGS LOAD ERROR:",
            error,
          );

          throw error;
        }

        if (!data) {
          return null;
        }

        return mapSystemSettings(
          data as SupabaseSystemSettingsRow,
        );
      },
      [],
    );

  const saveSystemSettings =
    useCallback(
      async (
        settings: Omit<
          AdminSettings,
          "id" |
            "createdAt" |
            "updatedAt"
        >,
      ): Promise<AdminSettings> => {
        const {
          data: existing,
          error: existingError,
        } = await supabase
          .from("system_settings")
          .select("id")
          .limit(1)
          .maybeSingle();

        if (existingError) {
          console.error(
            "SYSTEM SETTINGS CHECK ERROR:",
            existingError,
          );

          throw existingError;
        }

        const payload = {
          store_name:
            settings.storeName,

          store_location:
            settings.storeLocation,

          contact_phone:
            settings.contactPhone,

          contact_email:
            settings.contactEmail,

          pickup_enabled:
            settings.pickupEnabled,

          delivery_enabled:
            settings.deliveryEnabled,

          qr_enabled:
            settings.qrEnabled,

          auto_order_notification:
            settings.autoOrderNotification,

          maintenance_mode:
            settings.maintenanceMode,

          updated_at:
            new Date().toISOString(),
        };

        /**
         * UPDATE EXISTING SETTINGS
         */

        if (existing?.id) {
          const {
            data,
            error,
          } = await supabase
            .from(
              "system_settings",
            )
            .update(
              payload,
            )
            .eq(
              "id",
              existing.id,
            )
            .select("*")
            .single();

          if (error) {
            console.error(
              "SYSTEM SETTINGS UPDATE ERROR:",
              error,
            );

            throw error;
          }

          if (!data) {
            throw new Error(
              "Supabase ไม่ได้ส่งข้อมูล System Settings กลับมา",
            );
          }

          return mapSystemSettings(
            data as SupabaseSystemSettingsRow,
          );
        }

        /**
         * INSERT FIRST SETTINGS
         */

        const {
          data,
          error,
        } = await supabase
          .from(
            "system_settings",
          )
          .insert(
            payload,
          )
          .select("*")
          .single();

        if (error) {
          console.error(
            "SYSTEM SETTINGS INSERT ERROR:",
            error,
          );

          throw error;
        }

        if (!data) {
          throw new Error(
            "Supabase ไม่ได้ส่งข้อมูล System Settings กลับมา",
          );
        }

        return mapSystemSettings(
          data as SupabaseSystemSettingsRow,
        );
      },
      [],
    );

  /**
   * =======================================================
   * NOTIFICATION
   * =======================================================
   */

  const markAllRead =
    useCallback(
      () =>
        patch((s) => ({
          ...s,

          notifications:
            s.notifications.map(
              (n) => ({
                ...n,
                read: true,
              }),
            ),
        })),
      [patch],
    );

  /**
   * =======================================================
   * SIGN OUT
   * =======================================================
   */

  const signOut =
    useCallback(
      async () => {
        const {
          error,
        } =
          await supabase.auth.signOut();

        if (error) {
          console.error(
            "SIGN OUT ERROR:",
            error,
          );

          throw error;
        }

        setState((s) => ({
          ...s,

          user: null,

          reviews: [],

          diagnoses: [],

          orders: [],

          userPlants: [],
        }));
      },
      [],
    );

  /**
 * =======================================================
 * UPDATE PROFILE
 * =======================================================
 */

  const updateProfile:
    StoreValue["updateProfile"] =
    useCallback(
      async (profile) => {
        const userId =
          state.user?.id;

        if (!userId) {
          throw new Error(
            "กรุณาเข้าสู่ระบบก่อนแก้ไขโปรไฟล์",
          );
        }

        const {
          data,
          error,
        } = await supabase
          .from("profiles")
          .update({
            name:
              profile.name,

            email:
              profile.email,

            phone:
              profile.phone ?? "",

            address:
              profile.address ?? "",

            avatar_url:
              profile.avatar_url ?? "",
          })
          .eq(
            "id",
            userId,
          )
          .select(
            "id, name, email, points, status, phone, address, avatar_url, created_at",
          )
          .single();

        if (error) {
          console.error(
            "UPDATE PROFILE ERROR:",
            error,
          );

          throw error;
        }

        if (!data) {
          throw new Error(
            "ไม่พบข้อมูลโปรไฟล์หลังจากบันทึก",
          );
        }

        patch((s) => ({
          ...s,

          user:
            s.user?.id === userId
              ? {
                  ...s.user,

                  name:
                    data.name ??
                    profile.name,

                  email:
                    data.email ??
                    profile.email,

                  phone:
                    data.phone ??
                    "",

                  address:
                    data.address ??
                    "",

                  avatar_url:
                    data.avatar_url ??
                    "",
                }
              : s.user,
        }));
      },
      [
        patch,
        state.user,
      ],
    );

  /**
   * =======================================================
   * USER
   * =======================================================
   */

  const saveUser:
    StoreValue["saveUser"] =
    useCallback(
      (u) =>
        patch((s) => ({
          ...s,

          users:
            s.users.some(
              (x) =>
                x.id === u.id,
            )
              ? s.users.map(
                  (x) =>
                    x.id === u.id
                      ? u
                      : x,
                )
              : [
                  ...s.users,
                  u,
                ],

          user:
            s.user?.id ===
            u.id
              ? u
              : s.user,
        })),
      [patch],
    );

  const setUserRole:
  StoreValue["setUserRole"] =
  useCallback(
    async (
      userId,
      role,
    ) => {
      // ตรวจสอบว่ามีผู้ใช้ที่กำลัง Login อยู่หรือไม่
      const {
        data: {
          user: currentUser,
        },
        error: authError,
      } =
        await supabase.auth.getUser();

      if (
        authError ||
        !currentUser
      ) {
        throw new Error(
          "กรุณาเข้าสู่ระบบก่อนเปลี่ยนสิทธิ์ผู้ใช้",
        );
      }

      // ป้องกันการเปลี่ยน Role ของตัวเอง
      // เพราะ Admin ต้องยังคงมีสิทธิ์ Admin
      if (
        currentUser.id === userId
      ) {
        throw new Error(
          "ไม่สามารถเปลี่ยน Role ของตัวเองได้",
        );
      }

      // ตรวจสอบว่าเป็น Admin จริง
      const {
        data: adminRole,
        error:
          adminRoleError,
      } =
        await supabase
          .from("user_roles")
          .select("role")
          .eq(
            "user_id",
            currentUser.id,
          )
          .eq(
            "role",
            "admin",
          )
          .maybeSingle();

      if (
        adminRoleError ||
        !adminRole
      ) {
        throw new Error(
          "คุณไม่มีสิทธิ์เปลี่ยน Role ผู้ใช้",
        );
      }

      // ลบ Role เดิมของผู้ใช้
      const {
        error:
          deleteError,
      } =
        await supabase
          .from("user_roles")
          .delete()
          .eq(
            "user_id",
            userId,
          );

      if (deleteError) {
        console.error(
          "DELETE OLD ROLE ERROR:",
          deleteError,
        );

        throw deleteError;
      }

      // เพิ่ม Role ใหม่
      const {
        error:
          insertError,
      } =
        await supabase
          .from("user_roles")
          .insert({
            user_id:
              userId,
            role,
          });

      if (insertError) {
        console.error(
          "INSERT NEW ROLE ERROR:",
          insertError,
        );

        throw insertError;
      }

      // อัปเดต React state หลังจาก Supabase สำเร็จแล้วเท่านั้น
      patch((s) => ({
        ...s,

        users:
          s.users.map(
            (u) =>
              u.id ===
              userId
                ? {
                    ...u,
                    role,
                  }
                : u,
          ),

        user:
          s.user?.id ===
          userId
            ? {
                ...s.user,
                role,
              }
            : s.user,
      }));
    },
    [patch],
  );

  const setUserStatus:
  StoreValue["setUserStatus"] =
  useCallback(
    async (
      userId,
      status,
    ) => {
      // ตรวจสอบว่ามีผู้ใช้ที่กำลัง Login อยู่หรือไม่
      const {
        data: {
          user: currentUser,
        },
        error: authError,
      } =
        await supabase.auth.getUser();

      if (
        authError ||
        !currentUser
      ) {
        throw new Error(
          "กรุณาเข้าสู่ระบบก่อนเปลี่ยนสถานะผู้ใช้",
        );
      }

      // ป้องกันไม่ให้เปลี่ยนสถานะของตัวเอง
      if (
        currentUser.id === userId
      ) {
        throw new Error(
          "ไม่สามารถเปลี่ยนสถานะของตัวเองได้",
        );
      }

      // ตรวจสอบว่าเป็น Admin จริง
      const {
        data: adminRole,
        error:
          adminRoleError,
      } =
        await supabase
          .from("user_roles")
          .select("role")
          .eq(
            "user_id",
            currentUser.id,
          )
          .eq(
            "role",
            "admin",
          )
          .maybeSingle();

      if (
        adminRoleError ||
        !adminRole
      ) {
        throw new Error(
          "คุณไม่มีสิทธิ์เปลี่ยนสถานะผู้ใช้",
        );
      }

      // บันทึกสถานะลง Supabase
      const {
        error:
          updateError,
      } =
        await supabase
          .from("profiles")
          .update({
            status,
          })
          .eq(
            "id",
            userId,
          );

      if (updateError) {
        console.error(
          "UPDATE USER STATUS ERROR:",
          updateError,
        );

        throw updateError;
      }

      // อัปเดต React state หลังจาก Supabase สำเร็จแล้วเท่านั้น
      patch((s) => ({
        ...s,

        users:
          s.users.map(
            (u) =>
              u.id ===
              userId
                ? {
                    ...u,
                    status,
                  }
                : u,
          ),

        user:
          s.user?.id ===
          userId
            ? {
                ...s.user,
                status,
              }
            : s.user,
      }));
    },
    [patch],
  );

  const refreshSubscription = useCallback(async () => {
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) {
      patch((s) => ({ ...s, subscription: null }));
      return null;
    }
    const { data, error } = await supabase
      .from("user_subscriptions")
      .select("id,user_id,plan,status,started_at,expires_at,created_at,updated_at")
      .eq("user_id", authData.user.id)
      .maybeSingle();
    if (error) throw error;
    const subscription = (data ?? null) as PlantSubscription | null;
    patch((s) => ({ ...s, subscription }));
    return subscription;
  }, [patch]);

  const activateMyPlantPlus = useCallback(async () => {
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) throw new Error("กรุณาเข้าสู่ระบบก่อนใช้งาน My Plant+");
    const startedAt = new Date();
    const expiresAt = new Date(startedAt);
    expiresAt.setDate(expiresAt.getDate() + 30);
    const { data, error } = await supabase
      .from("user_subscriptions")
      .upsert({
        user_id: authData.user.id,
        plan: "premium",
        status: "active",
        started_at: startedAt.toISOString(),
        expires_at: expiresAt.toISOString(),
        updated_at: new Date().toISOString(),
      }, { onConflict: "user_id" })
      .select("id,user_id,plan,status,started_at,expires_at,created_at,updated_at")
      .single();
    if (error) throw error;
    const subscription = data as PlantSubscription;
    patch((s) => ({ ...s, subscription }));
    return subscription;
  }, [patch]);

  const cancelMyPlantPlus = useCallback(async () => {
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) {
      throw new Error("กรุณาเข้าสู่ระบบก่อนยกเลิก My Plant+");
    }

    const { data, error } = await supabase
      .from("user_subscriptions")
      .update({
        plan: "premium",
        status: "cancelled",
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", authData.user.id)
      .select("id,user_id,plan,status,started_at,expires_at,created_at,updated_at")
      .single();

    if (error) throw error;

    const subscription = data as PlantSubscription;
    patch((s) => ({ ...s, subscription }));
    return subscription;
  }, [patch]);

  const getMyShop = useCallback(async () => {
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) return null;
    const { data, error } = await supabase
      .from("shops")
      .select("id,owner_id,name,description,logo_url,status,created_at,updated_at")
      .eq("owner_id", authData.user.id)
      .maybeSingle();
    if (error) throw error;
    return (data ?? null) as import("./types").Shop | null;
  }, []);

  const applyForShop = useCallback(async (input: { name: string; description?: string; logo_url?: string }) => {
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) throw new Error("กรุณาเข้าสู่ระบบก่อนสมัครเปิดร้าน");
    const { data: existing } = await supabase
      .from("shops")
      .select("id,status")
      .eq("owner_id", authData.user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existing?.status === "pending") {
      throw new Error("คำขอเปิดร้านของคุณกำลังรอการอนุมัติ");
    }
    if (existing?.status === "approved") {
      throw new Error("บัญชีนี้มีร้านที่อนุมัติแล้ว");
    }

    if (existing?.status === "rejected") {
      const { data, error } = await supabase
        .from("shops")
        .update({
          name: input.name.trim(),
          description: input.description?.trim() ?? "",
          logo_url: input.logo_url?.trim() ?? "",
          status: "pending",
          updated_at: new Date().toISOString(),
        })
        .eq("id", existing.id)
        .eq("owner_id", authData.user.id)
        .select("id,owner_id,name,description,logo_url,status,created_at,updated_at")
        .single();
      if (error) throw error;
      return data as import("./types").Shop;
    }

    const { data, error } = await supabase
      .from("shops")
      .insert({ owner_id: authData.user.id, name: input.name.trim(), description: input.description?.trim() ?? "", logo_url: input.logo_url?.trim() ?? "", status: "pending" })
      .select("id,owner_id,name,description,logo_url,status,created_at,updated_at")
      .single();
    if (error) throw error;
    return data as import("./types").Shop;
  }, []);


  /**
   * =======================================================
   * STORE VALUE
   * =======================================================
   */

  const value: StoreValue =
    {
      ...state,
      subscription: state.subscription,
      isPremium: Boolean(state.subscription?.plan === "premium" && state.subscription?.status === "active" && (!state.subscription.expires_at || new Date(state.subscription.expires_at) > new Date())),
      refreshSubscription,
      activateMyPlantPlus,
      cancelMyPlantPlus,

      loading,

      cartCount,

      subtotal,

      getPlantById,

      addToCart,

      setQty,

      removeFromCart,

      clearCart,

      placeOrder,

      getAllOrders,

      getOrderById,

      updateOrderStatus,

      savePlant,

      archivePlant,

      getArchivedPlants,

      setQrActive,

      addUserPlant,

      updateUserPlantProfile,

      waterPlant,

      fertilizePlant,

      addReview,

      saveDiagnosis,

      markAllRead,

      signOut,

      getSystemSettings,

      saveSystemSettings,

      updateProfile,

      saveUser,

      setUserRole,

      setUserStatus,
      getMyShop,
      applyForShop,
    };

  return (
    <StoreContext.Provider
      value={value}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx =
    useContext(
      StoreContext,
    );

  if (!ctx) {
    throw new Error(
      "useStore must be used inside StoreProvider",
    );
  }

  return ctx;
}