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
  MOCK_ADMIN,
  MOCK_STAFF,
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
  ) => Order;

  updateOrderStatus: (
    orderId: string,
    status: OrderStatus,
  ) => void;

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

  addUserPlant: (
    plantId: string,
    nickname?: string,
  ) => UserPlant | null;

  waterPlant: (userPlantId: string) => void;
  fertilizePlant: (userPlantId: string) => void;

  addReview: (
    r: Omit<
      Review,
      "id" | "created_at" | "author" | "user_id"
    >,
  ) => void;

  saveDiagnosis: (
    d: Omit<PlantDiagnosis, "id" | "created_at">,
  ) => void;

  markAllRead: () => void;

  signOut: () => Promise<void>;

  // เก็บไว้เพื่อไม่ให้ component เดิมพัง
  // Authentication จริงใช้ Supabase
  signIn: (role?: UserRole) => AppUser;

  saveUser: (u: AppUser) => void;
  setUserRole: (
    userId: string,
    role: UserRole,
  ) => void;

  setUserStatus: (
    userId: string,
    status: AppUser["status"],
  ) => void;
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
    merged.qrCodes = seedQrCodes(merged.plants);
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
  light: "แสงน้อย" | "รำไร" | "แสงจัด";
  watering_frequency_days: number;
  watering_label: string;
  difficulty: "ง่าย" | "ปานกลาง" | "ยาก";
  size: string;
  stock: number;
  rating: number;
  review_count: number;
  sold: number;
  archived: boolean;
}

interface SupabaseCareRow {
  plant_id: string;
  watering: string;
  light: string;
  soil: string;
  fertilizer: string;
  temperature: string;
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

      /**
       * ถ้าเป็นต้นไม้เดิม
       * ใช้รูปจาก seedPlants
       *
       * ถ้าเป็นต้นไม้ใหม่
       * ใช้รูปที่บันทึกไว้ใน Supabase
       */
      image: row.image ?? seed?.image ?? "",

      category: row.category,
      description: row.description,

      light: row.light,

      watering_frequency_days: Number(
        row.watering_frequency_days ?? 7,
      ),

      watering_label: row.watering_label,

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

      care: {
        plant_id: row.id,
        watering: care?.watering ?? "",
        light:
          care?.light ??
          row.light ??
          "",
        soil: care?.soil ?? "",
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
      "id, name, email, points, status, created_at",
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
      profile?.name ||
      authUser.user_metadata?.name ||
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
        ? "ระงับ"
        : "ใช้งาน",

    created_at:
      profile?.created_at ||
      authUser.created_at,
  };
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
    useState<State>(defaultState);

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

    const loadPlants = async () => {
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
            archived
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
          (plant) => plant.id,
        );

      const {
        data: careData,
        error: careError,
      } = await supabase
        .from("plant_care_info")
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
        .in("plant_id", plantIds);

      if (careError) {
        console.error(
          "PLANT CARE LOAD ERROR:",
          careError,
        );
      }

      const mappedPlants =
        mapSupabasePlants(
          plantsData as SupabasePlantRow[],
          (careData ??
            []) as SupabaseCareRow[],
        );

      if (!mounted) return;

      setState((current) => ({
        ...current,
        plants: mappedPlants,
        qrCodes:
          seedQrCodes(mappedPlants),
      }));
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

    const loadUser = async () => {
      try {
        const appUser =
          await getCurrentAppUser();

        if (!mounted) return;

        setState((current) => ({
          ...current,
          user: appUser,
        }));
      } catch (error) {
        console.error(
          "AUTH LOAD ERROR:",
          error,
        );

        if (mounted) {
          setState((current) => ({
            ...current,
            user: null,
          }));
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    void loadUser();

    const {
      data: { subscription },
    } =
      supabase.auth.onAuthStateChange(
        (event) => {
          if (event === "SIGNED_OUT") {
            if (mounted) {
              setState((current) => ({
                ...current,
                user: null,
              }));
            }

            return;
          }

          if (
            event === "SIGNED_IN" ||
            event ===
              "TOKEN_REFRESHED" ||
            event === "USER_UPDATED"
          ) {
            setTimeout(() => {
              if (!mounted) return;

              getCurrentAppUser()
                .then((appUser) => {
                  if (!mounted) return;

                  setState(
                    (current) => ({
                      ...current,
                      user: appUser,
                    }),
                  );
                })
                .catch((error) => {
                  console.error(
                    "AUTH STATE LOAD ERROR:",
                    error,
                  );
                });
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
    if (loading) return;

    try {
      const stateToSave = {
        ...state,
        user: null,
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
      setState((s) => fn(s));
    },
    [],
  );

  /**
   * =======================================================
   * GET PLANT
   * =======================================================
   */

  const getPlantById = useCallback(
    (id: string) =>
      state.plants.find(
        (p) => p.id === id,
      ) ??
      seedPlants.find(
        (p) => p.id === id,
      ),
    [state.plants],
  );

  /**
   * =======================================================
   * CART
   * =======================================================
   */

  const addToCart: StoreValue["addToCart"] =
    useCallback(
      (plantId, qty = 1) =>
        patch((s) => {
          const existing =
            s.cart.find(
              (c) =>
                c.plant_id ===
                plantId,
            );

          return {
            ...s,

            cart: existing
              ? s.cart.map((c) =>
                  c.plant_id ===
                  plantId
                    ? {
                        ...c,
                        quantity:
                          c.quantity +
                          qty,
                      }
                    : c,
                )
              : [
                  ...s.cart,
                  {
                    plant_id:
                      plantId,
                    quantity: qty,
                  },
                ],
          };
        }),
      [patch],
    );

  const setQty: StoreValue["setQty"] =
    useCallback(
      (plantId, qty) =>
        patch((s) => ({
          ...s,

          cart: s.cart
            .map((c) =>
              c.plant_id ===
              plantId
                ? {
                    ...c,
                    quantity:
                      Math.max(
                        1,
                        qty,
                      ),
                  }
                : c,
            )
            .filter(
              (c) => c.quantity > 0,
            ),
        })),
      [patch],
    );

  const removeFromCart:
    StoreValue["removeFromCart"] =
    useCallback(
      (plantId) =>
        patch((s) => ({
          ...s,

          cart: s.cart.filter(
            (c) =>
              c.plant_id !==
              plantId,
          ),
        })),
      [patch],
    );

  const clearCart = useCallback(
    () =>
      patch((s) => ({
        ...s,
        cart: [],
      })),
    [patch],
  );

  const subtotal = useMemo(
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
    [state.cart, getPlantById],
  );

  const cartCount = useMemo(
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

  const placeOrder: StoreValue["placeOrder"] =
    useCallback(
      (info) => {
        const items =
          state.cart.map((c) => {
            const p =
              getPlantById(
                c.plant_id,
              )!;

            return {
              plant_id: p.id,
              name: p.name,
              price: p.price,
              quantity:
                c.quantity,
              image: p.image,
            };
          });

        const sub =
          items.reduce(
            (s, i) =>
              s +
              i.price *
                i.quantity,
            0,
          );

        const shipping =
          info.delivery_method ===
          "ส่งภายในมหาวิทยาลัย"
            ? 20
            : 0;

        const order: Order = {
          ...info,

          id: `CG-${Date.now()
            .toString()
            .slice(-8)}`,

          user_id:
            state.user?.id ??
            "guest",

          created_at: TODAY,

          items,

          subtotal: sub,

          shipping,

          total:
            sub + shipping,

          status:
            info.payment_method ===
            "QR Payment"
              ? "กำลังเตรียมสินค้า"
              : "รอชำระเงิน",
        };

        const newUserPlants:
          UserPlant[] =
          items.map(
            (i, idx) => {
              const plant =
                getPlantById(
                  i.plant_id,
                )!;

              return {
                id: `up-${Date.now()}-${idx}`,

                user_id:
                  order.user_id,

                plant_id:
                  plant.id,

                nickname:
                  plant.name,

                started_at: TODAY,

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
            },
          );

        patch((s) => ({
          ...s,

          cart: [],

          orders: [
            order,
            ...s.orders,
          ],

          userPlants: [
            ...newUserPlants,
            ...s.userPlants,
          ],

          plants: s.plants.map(
            (p) => {
              const line =
                items.find(
                  (i) =>
                    i.plant_id ===
                    p.id,
                );

              return line
                ? {
                    ...p,

                    stock:
                      Math.max(
                        0,
                        p.stock -
                          line.quantity,
                      ),

                    sold:
                      p.sold +
                      line.quantity,
                  }
                : p;
            },
          ),
        }));

        return order;
      },
      [
        patch,
        state.cart,
        state.user,
        getPlantById,
      ],
    );

  const updateOrderStatus:
    StoreValue["updateOrderStatus"] =
    useCallback(
      (orderId, status) =>
        patch((s) => ({
          ...s,

          orders:
            s.orders.map(
              (o) =>
                o.id === orderId
                  ? {
                      ...o,
                      status,
                    }
                  : o,
            ),
        })),
      [patch],
    );

  /**
   * =======================================================
   * SAVE PLANT
   * =======================================================
   */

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
        console.log(
          "SAVE PLANT START:",
          plant,
        );

        const plantData = {
          id: plant.id,
          name: plant.name,
          scientific_name:
            plant.scientific_name ?? "",
          price: Number(
            plant.price ?? 0,
          ),
          image: plant.image ?? "",
          category:
            plant.category ?? "",
          description:
            plant.description ?? "",
          light:
            plant.light ?? "รำไร",
          watering_frequency_days:
            Number(
              plant.watering_frequency_days ??
                7,
            ),
          watering_label:
            plant.watering_label ?? "",
          difficulty:
            plant.difficulty ?? "ง่าย",
          size: plant.size ?? "",
          stock: Number(
            plant.stock ?? 0,
          ),
          rating: Number(
            plant.rating ?? 0,
          ),
          review_count: Number(
            plant.review_count ?? 0,
          ),
          sold: Number(
            plant.sold ?? 0,
          ),
          archived:
            Boolean(
              plant.archived ?? false,
            ),
        };

        /**
         * =================================================
         * CHECK EXISTING PLANT
         * =================================================
         */

        const {
          data: existingPlant,
          error: checkError,
        } = await supabase
          .from("plants")
          .select("id")
          .eq("id", plant.id)
          .maybeSingle();

        if (checkError) {
          console.error(
            "CHECK PLANT ERROR:",
            checkError,
          );

          throw checkError;
        }

        /**
         * =================================================
         * INSERT / UPDATE PLANT
         * =================================================
         */

        if (existingPlant) {
          const {
            error: updateError,
          } = await supabase
            .from("plants")
            .update(plantData)
            .eq("id", plant.id);

          if (updateError) {
            console.error(
              "UPDATE PLANT ERROR:",
              updateError,
            );

            throw updateError;
          }

          console.log(
            "PLANT UPDATED:",
            plantData,
          );
        } else {
          const {
            error: insertError,
          } = await supabase
            .from("plants")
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

          console.log(
            "PLANT INSERTED:",
            plantData,
          );
        }

        /**
         * =================================================
         * SAVE CARE INFO
         * =================================================
         */

        const careData = {
          plant_id: plant.id,
          watering:
            plant.care?.watering ??
            "",
          light:
            plant.care?.light ??
            "",
          soil:
            plant.care?.soil ?? "",
          fertilizer:
            plant.care?.fertilizer ??
            "",
          temperature:
            plant.care?.temperature ??
            "",
        };

        const {
          error: careError,
        } = await supabase
          .from("plant_care_info")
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

        /**
         * =================================================
         * UPDATE LOCAL STORE
         * =================================================
         */

        patch((s) => {
          const exists =
            s.plants.some(
              (p) =>
                p.id ===
                plant.id,
            );

          const updatedPlant: Plant = {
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

        /**
         * =================================================
         * VERIFY FROM SUPABASE
         * =================================================
         */

        const {
          data: verifyData,
          error: verifyError,
        } = await supabase
          .from("plants")
          .select(
            "id, name, archived",
          )
          .eq("id", plant.id)
          .maybeSingle();

        if (verifyError) {
          console.error(
            "VERIFY PLANT ERROR:",
            verifyError,
          );

          throw verifyError;
        }

        console.log(
          "SAVE PLANT VERIFIED:",
          verifyData,
        );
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

  const getArchivedPlants =
    useCallback(
      async (): Promise<
        Plant[]
      > => {
        const {
          data: plantRows,
          error: plantError,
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
              archived
            `,
          )
          .eq("archived", true)
          .order(
            "created_at",
            {
              ascending: false,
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
          plantRows.length === 0
        ) {
          return [];
        }

        const plantIds =
          plantRows.map(
            (row) => row.id,
          );

        const {
          data: careRows,
          error: careError,
        } = await supabase
          .from("plant_care_info")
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
        const { error } =
          await supabase
            .from("plants")
            .update({
              archived,
            })
            .eq("id", plantId);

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
          data: plantData,
          error: loadError,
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
              archived
            `,
          )
          .eq("id", plantId)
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
          data: careData,
          error: careError,
        } = await supabase
          .from("plant_care_info")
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
      (plantId, active) =>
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
      (plantId, nickname) => {
        const plant =
          getPlantById(
            plantId,
          );

        if (!plant) {
          return null;
        }

        const up: UserPlant = {
          id: `up-${Date.now()}`,

          user_id:
            state.user?.id ??
            "guest",

          plant_id: plant.id,

          nickname:
            nickname ||
            plant.name,

          started_at: TODAY,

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

  /**
   * =======================================================
   * WATER
   * =======================================================
   */

  const waterPlant:
    StoreValue["waterPlant"] =
    useCallback(
      (id) =>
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
                        addDays(
                          TODAY,
                          getPlantById(
                            up.plant_id,
                          )
                            ?.watering_frequency_days ??
                            5,
                        ),
                    }
                  : up,
            ),

          careLogs: [
            {
              id: `cl-${Date.now()}`,

              user_plant_id:
                id,

              type: "รดน้ำ",

              created_at:
                TODAY,
            },

            ...s.careLogs,
          ],
        })),
      [patch, getPlantById],
    );

  /**
   * =======================================================
   * FERTILIZE
   * =======================================================
   */

  const fertilizePlant:
    StoreValue["fertilizePlant"] =
    useCallback(
      (id) =>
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
                        addDays(
                          TODAY,
                          30,
                        ),
                    }
                  : up,
            ),

          careLogs: [
            {
              id: `cl-${Date.now()}`,

              user_plant_id:
                id,

              type: "ใส่ปุ๋ย",

              created_at:
                TODAY,
            },

            ...s.careLogs,
          ],
        })),
      [patch],
    );

  /**
   * =======================================================
   * REVIEW
   * =======================================================
   */

  const addReview:
    StoreValue["addReview"] =
    useCallback(
      (r) =>
        patch((s) => ({
          ...s,

          reviews: [
            {
              ...r,

              id: `rv-${Date.now()}`,

              user_id:
                s.user?.id ??
                "guest",

              author:
                s.user?.name ??
                "ผู้ใช้",

              created_at:
                TODAY,
            },

            ...s.reviews,
          ],
        })),
      [patch],
    );

  /**
   * =======================================================
   * DIAGNOSIS
   * =======================================================
   */

  const saveDiagnosis:
    StoreValue["saveDiagnosis"] =
    useCallback(
      (d) =>
        patch((s) => ({
          ...s,

          diagnoses: [
            {
              ...d,

              id: `dg-${Date.now()}`,

              created_at:
                TODAY,
            },

            ...s.diagnoses,
          ],
        })),
      [patch],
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
    useCallback(async () => {
      const { error } =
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
      }));
    }, []);

  /**
   * =======================================================
   * COMPATIBILITY SIGN IN
   * =======================================================
   */

  const signIn =
    useCallback(
      (
        role: UserRole = "customer",
      ) => {
        const account =
          role === "admin"
            ? MOCK_ADMIN
            : role === "staff"
              ? MOCK_STAFF
              : {
                  ...initialUsers[0],
                  role: "customer",
                };

        return account;
      },
      [],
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

          users: s.users.some(
            (x) => x.id === u.id,
          )
            ? s.users.map((x) =>
                x.id === u.id
                  ? u
                  : x,
              )
            : [...s.users, u],

          user:
            s.user?.id === u.id
              ? u
              : s.user,
        })),
      [patch],
    );

  const setUserRole:
    StoreValue["setUserRole"] =
    useCallback(
      (userId, role) =>
        patch((s) => ({
          ...s,

          users:
            s.users.map((u) =>
              u.id === userId
                ? {
                    ...u,
                    role,
                  }
                : u,
            ),

          user:
            s.user?.id === userId
              ? {
                  ...s.user,
                  role,
                }
              : s.user,
        })),
      [patch],
    );

  const setUserStatus:
    StoreValue["setUserStatus"] =
    useCallback(
      (userId, status) =>
        patch((s) => ({
          ...s,

          users:
            s.users.map((u) =>
              u.id === userId
                ? {
                    ...u,
                    status,
                  }
                : u,
            ),
        })),
      [patch],
    );

  /**
   * =======================================================
   * STORE VALUE
   * =======================================================
   */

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

    getArchivedPlants,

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
    useContext(StoreContext);

  if (!ctx) {
    throw new Error(
      "useStore must be used inside StoreProvider",
    );
  }

  return ctx;
}