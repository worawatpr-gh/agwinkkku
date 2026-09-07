import type { UserRole } from "./types";

/**
 * Role-Based Access Control — ใช้ร่วมกันทั้งฝั่ง UI (ซ่อนเมนู) และ Route Guard
 * เมื่อย้ายไป Supabase ให้เก็บ role ในตาราง user_roles และใช้ has_role() ใน RLS
 */

export const ROLE_LABEL: Record<UserRole, string> = {
  customer: "ลูกค้า",
  staff: "พนักงาน",
  admin: "ผู้ดูแลระบบ",
};

export const ROLE_HOME: Record<UserRole, string> = {
  customer: "/",
  staff: "/staff/dashboard",
  admin: "/admin/dashboard",
};

/** สิทธิ์ตามบทบาท (superset: admin ⊃ staff) */
export const PERMISSIONS: Record<UserRole, string[]> = {
  customer: ["shop", "cart", "checkout", "orders", "my-plants", "plant-care", "ai", "profile"],
  staff: [
    "staff.dashboard",
    "staff.orders",
    "staff.products",
    "staff.inventory",
    "staff.customers",
    "staff.qr",
    "staff.analytics",
    "staff.settings",
  ],
  admin: [],
};
PERMISSIONS.admin = [
  ...PERMISSIONS.staff,
  "admin.dashboard",
  "admin.staff",
  "admin.users",
  "admin.analytics",
  "admin.settings",
];

export const can = (role: UserRole | undefined, permission: string) =>
  !!role && PERMISSIONS[role].includes(permission);

/** ใช้กับ Route Guard: customer เข้า /staff/* หรือ /admin/* ไม่ได้, staff เข้า /admin/* ไม่ได้ */
export const canAccessPath = (role: UserRole | undefined, pathname: string) => {
  if (pathname.startsWith("/admin")) return role === "admin";
  if (pathname.startsWith("/staff")) return role === "staff" || role === "admin";
  return true;
};
