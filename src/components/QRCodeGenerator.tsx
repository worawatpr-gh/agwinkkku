import { useRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { plantQrUrl } from "@/lib/qr";

/**
 * QR ของต้นไม้รายต้น
 *
 * 1 QR = 1 Plant Instance
 * URL จะใช้ qr_token เช่น:
 * https://example.com/p/PLANT-000001
 */
export function QRCodeGenerator({
  qrToken,
  plantName,
  size = 180,
  showUrl = true,
}: {
  qrToken: string;
  plantName: string;
  size?: number;
  showUrl?: boolean;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const url = plantQrUrl(qrToken);

  const download = () => {
    const svg = wrapRef.current?.querySelector("svg");
    if (!svg) return;

    const data = new XMLSerializer().serializeToString(svg);
    const img = new Image();

    img.onload = () => {
      const canvas = document.createElement("canvas");

      canvas.width = 512;
      canvas.height = 512;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, 512, 512);

      ctx.drawImage(img, 32, 32, 448, 448);

      const a = document.createElement("a");
      a.href = canvas.toDataURL("image/png");
      a.download = `qr-${qrToken}.png`;
      a.click();
    };

    img.src = `data:image/svg+xml;base64,${btoa(
      unescape(encodeURIComponent(data)),
    )}`;
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div
        ref={wrapRef}
        className="rounded-2xl bg-card p-4 shadow-sm"
      >
        <QRCodeSVG value={url} size={size} level="M" />
      </div>

      <p className="text-center text-sm font-medium">
        {plantName}
      </p>

      {showUrl && (
        <p className="break-all text-center text-xs text-muted-foreground">
          {url}
        </p>
      )}

      <Button
        variant="outline"
        size="sm"
        className="rounded-xl"
        onClick={download}
      >
        <Download className="size-4" />
        ดาวน์โหลด QR
      </Button>
    </div>
  );
}