/**
 * QR Code — URL ของต้นไม้รายต้น
 *
 * QR ต้องผูกกับ Plant Instance ผ่าน qr_token
 * เช่น:
 *   /p/PLANT-000001
 *
 * ตั้งค่า VITE_APP_URL เพื่อกำหนดโดเมนของแอป
 * ถ้ายังไม่ตั้งค่า จะใช้โดเมนที่กำลังเปิดอยู่
 */

const FALLBACK = "https://agwinkkku.vercel.app";

export function appUrl(): string {
  const fromEnv = import.meta.env["VITE_APP_URL"] as string | undefined;

  if (fromEnv) {
    return fromEnv.replace(/\/$/, "");
  }

  if (typeof window !== "undefined") {
    return window.location.origin;
  }

  return FALLBACK;
}

export const isAppUrlConfigured = () =>
  Boolean(import.meta.env["VITE_APP_URL"]);

export const plantQrUrl = (qrToken: string) =>
  `${appUrl()}/p/${qrToken}`;