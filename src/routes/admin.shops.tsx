import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, RefreshCw, Store, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { BackofficeShell } from "@/components/BackofficeShell";
import { RoleGuard } from "@/components/RoleGuard";
import { Button } from "@/components/ui/button";
import { supabase } from "@/lib/supabase";
import type { Shop } from "@/lib/types";

export const Route = createFileRoute("/admin/shops")({
  component: AdminShopsPage,
});

function AdminShopsPage() {
  const [shops, setShops] = useState<Shop[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("shops")
        .select("id,owner_id,name,description,logo_url,status,created_at,updated_at")
        .eq("status", "pending")
        .order("created_at", { ascending: true });
      if (error) throw error;
      setShops((data ?? []) as Shop[]);
    } catch (error) {
      console.error("ADMIN SHOP APPLICATIONS LOAD ERROR:", error);
      toast.error("ไม่สามารถโหลดคำขอเปิดร้านได้");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const decide = async (shopId: string, action: "approve" | "reject") => {
    try {
      setBusyId(shopId);
      const functionName = action === "approve"
        ? "approve_shop_application"
        : "reject_shop_application";
      const { error } = await supabase.rpc(functionName, { p_shop_id: shopId });
      if (error) throw error;
      toast.success(action === "approve" ? "อนุมัติร้านแล้ว" : "ปฏิเสธคำขอแล้ว");
      setShops((current) => current.filter((shop) => shop.id !== shopId));
    } catch (error) {
      console.error("SHOP APPLICATION DECISION ERROR:", error);
      toast.error(error instanceof Error ? error.message : "ดำเนินการไม่สำเร็จ");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <RoleGuard allow={["admin"]}>
      <BackofficeShell
        title="คำขอเปิดร้าน"
        description="ตรวจสอบและอนุมัติผู้ใช้ที่ต้องการเปิดร้าน"
        actions={
          <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
            <RefreshCw className={`mr-2 size-4 ${loading ? "animate-spin" : ""}`} />
            รีเฟรช
          </Button>
        }
      >
        <div className="space-y-5">
          <div className="rounded-2xl border bg-card p-5">
            <div className="flex items-center gap-3">
              <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Store className="size-5" />
              </div>
              <div>
                <h2 className="font-semibold">คำขอที่รออนุมัติ</h2>
                <p className="text-sm text-muted-foreground">{shops.length} ร้าน</p>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="rounded-2xl border bg-card p-8 text-center text-sm text-muted-foreground">กำลังโหลด...</div>
          ) : shops.length === 0 ? (
            <div className="rounded-2xl border bg-card p-8 text-center text-sm text-muted-foreground">ยังไม่มีคำขอเปิดร้าน</div>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {shops.map((shop) => (
                <article key={shop.id} className="rounded-2xl border bg-card p-5 shadow-sm">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-semibold">{shop.name}</h3>
                      <p className="mt-1 text-sm text-muted-foreground">
                        เจ้าของ: {shop.owner_id}
                      </p>
                    </div>
                    <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-700">รออนุมัติ</span>
                  </div>

                  {shop.description && (
                    <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                      {shop.description}
                    </p>
                  )}

                  <div className="mt-5 flex gap-2">
                    <Button
                      className="flex-1 rounded-xl"
                      onClick={() => void decide(shop.id, "approve")}
                      disabled={busyId === shop.id}
                    >
                      <CheckCircle2 className="mr-2 size-4" />
                      อนุมัติร้าน
                    </Button>
                    <Button
                      variant="outline"
                      className="flex-1 rounded-xl"
                      onClick={() => void decide(shop.id, "reject")}
                      disabled={busyId === shop.id}
                    >
                      <XCircle className="mr-2 size-4" />
                      ปฏิเสธ
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </BackofficeShell>
    </RoleGuard>
  );
}
