import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Camera, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/ai")({
  head: () => ({
    meta: [
      { title: "AI วิเคราะห์ต้นไม้ — Campus Green" },
      { name: "description", content: "ถ่ายรูปต้นไม้ของคุณ แล้วให้ AI ช่วยวิเคราะห์สุขภาพ ปัญหา และวิธีดูแลที่เหมาะสม" },
      { property: "og:title", content: "AI วิเคราะห์ต้นไม้ — Campus Green" },
      { property: "og:description", content: "อัปโหลดรูปต้นไม้แล้วให้ AI ช่วยวิเคราะห์สุขภาพและวิธีดูแล" },
    ],
  }),
  component: AiPage,
});

const MOCK_RESULT = {
  detected_plant: "มอนสเตอร่า (Monstera deliciosa)",
  health: "ดี",
  problem: "ใบเริ่มเหลืองเล็กน้อยบริเวณขอบใบล่าง",
  cause: "ได้รับน้ำมากเกินไป ดินระบายน้ำไม่ทัน",
  recommendation: "ลดความถี่การรดน้ำเหลือสัปดาห์ละ 1–2 ครั้ง และตรวจสอบความชื้นดินก่อนรดทุกครั้ง",
};

function AiPage() {
  const inputRef = useRef<HTMLInputElement>(null);
  const { saveDiagnosis } = useStore();
  const [image, setImage] = useState<string>("");
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<typeof MOCK_RESULT | null>(null);

  const onPick = (file: File) => {
    const url = URL.createObjectURL(file);
    setImage(url);
    setResult(null);
    setAnalyzing(true);
    setTimeout(() => {
      setResult(MOCK_RESULT);
      setAnalyzing(false);
    }, 1200);
  };

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold tracking-tight">AI วิเคราะห์ต้นไม้</h1>

      <section className="card-soft flex flex-col items-center gap-3 border border-dashed border-border p-6 text-center">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-secondary text-primary">
          <Sparkles className="size-6" />
        </span>
        <p className="text-sm text-muted-foreground">ถ่ายรูปต้นไม้ของคุณ แล้วให้ AI ช่วยวิเคราะห์</p>
        {image && <img src={image} alt="รูปต้นไม้ที่อัปโหลด" className="max-h-64 w-full rounded-2xl object-cover" />}
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onPick(f);
          }}
        />
        <Button className="rounded-xl" onClick={() => inputRef.current?.click()}>
          <Camera className="size-4" /> 📷 อัปโหลดรูป
        </Button>
      </section>

      {analyzing && (
        <p className="text-center text-sm text-muted-foreground">กำลังวิเคราะห์รูปภาพ…</p>
      )}

      {result && (
        <section className="card-soft space-y-3 border border-border/60 p-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">ผลการวิเคราะห์</h2>
            <Badge variant="secondary">สุขภาพ: {result.health}</Badge>
          </div>
          <Separator />
          <Row label="ต้นไม้ที่ตรวจพบ" value={result.detected_plant} />
          <Row label="ปัญหาที่พบ" value={result.problem} />
          <Row label="สาเหตุ" value={result.cause} />
          <Row label="คำแนะนำ" value={result.recommendation} />
          <Button
            variant="outline"
            className="w-full rounded-xl"
            onClick={() => {
              saveDiagnosis({ image, ...result });
              toast.success("บันทึกผลการวิเคราะห์แล้ว");
            }}
          >
            บันทึกผลการวิเคราะห์
          </Button>
        </section>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-0.5">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-sm">{value}</p>
    </div>
  );
}
