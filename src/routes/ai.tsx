import { createFileRoute, Link } from "@tanstack/react-router";
import { Sprout } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/ai")({
  head: () => ({
    meta: [
      { title: "AI ดูแลต้นไม้ — AG winkkku" },
      {
        name: "description",
        content:
          "AI ของ AG winkkku ทำงานร่วมกับข้อมูลและประวัติการดูแลของต้นไม้แต่ละต้น",
      },
    ],
  }),
  component: AiRedirectPage,
});

function AiRedirectPage() {
  return (
    <div className="space-y-5">
      <div className="card-soft space-y-3 border border-primary/20 bg-primary/5 p-6 text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-secondary text-primary">
          <Sprout className="size-7" />
        </span>

        <h1 className="text-2xl font-bold tracking-tight">
          AI ดูแลต้นไม้
        </h1>

        <p className="text-sm text-muted-foreground">
          เลือกต้นไม้จาก “ต้นไม้ของฉัน” เพื่อให้ AI วิเคราะห์ต้นนั้นโดยใช้รูปภาพและประวัติการดูแลเฉพาะต้น
        </p>

        <Button asChild className="w-full rounded-xl">
          <Link to="/my-plants">ไปที่ต้นไม้ของฉัน</Link>
        </Button>
      </div>
    </div>
  );
}
