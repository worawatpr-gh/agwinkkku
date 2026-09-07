/**
 * QR Code — URL ของต้นไม้ต้องชี้ไปที่โดเมนของ Campus Green เท่านั้น
 * ตั้งค่า VITE_APP_URL (เช่น https://campusgreen.app) เพื่อเปลี่ยนโดเมนภายหลังได้ทันที
 * ถ้ายังไม่ตั้งค่า จะใช้โดเมนที่กำลังเปิดอยู่เป็นค่าชั่วคราว
 */

const FALLBACK = "https://campusgreen.app";

export function appUrl(): string {
  const fromEnv = import.meta.env["VITE_APP_URL"] as string | undefined;
  if (fromEnv) return fromEnv.replace(/\/$/, "");
  if (typeof window !== "undefined") return window.location.origin;
  return FALLBACK;
}

export const isAppUrlConfigured = () => Boolean(import.meta.env["VITE_APP_URL"]);

export const plantQrUrl = (plantId: string) => `${appUrl()}/plant/${plantId}`;
