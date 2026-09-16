import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Search, Users, Mail, Phone } from "lucide-react";
import { toast } from "sonner";

import { BackofficeShell } from "@/components/BackofficeShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/staff/customers")({
  component: StaffCustomersPage,
});

function StaffCustomersPage() {
  const { user } = useStore();

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);

  const [customers, setCustomers] = useState<
    Array<{
      id: string;
      name: string;
      email: string;
      phone: string;
    }>
  >([]);

  const loadCustomers = async () => {
    try {
      setLoading(true);

      const { supabase } = await import("@/lib/supabase");

      const { data: roles, error: rolesError } = await supabase
  .from("user_roles")
  .select("user_id, role")
  .eq("role", "customer");

if (rolesError) {
  throw rolesError;
}

const customerIds = (roles ?? []).map((role) => role.user_id);

const { data, error } = await supabase
  .from("profiles")
  .select("id, name, email, points, status, created_at")
  .in("id", customerIds)
  .order("name", { ascending: true });

if (error) {
  throw error;
}

      if (error) {
        throw error;
      }

      setCustomers(
        (data ?? []).map((customer) => ({
          id: customer.id,
          name: customer.name ?? "ไม่ระบุชื่อ",
          email: customer.email ?? "-",
          phone: "-",
        })),
      );
    } catch (error) {
      console.error("LOAD CUSTOMERS ERROR:", error);
      toast.error("ไม่สามารถโหลดข้อมูลลูกค้าได้");
    } finally {
      setLoading(false);
    }
  };

  useMemo(() => {
    if (user?.role === "staff" || user?.role === "admin") {
      void loadCustomers();
    }
  }, [user?.role]);

  const filteredCustomers = customers.filter((customer) => {
    const keyword = search.toLowerCase().trim();

    if (!keyword) return true;

    return (
      customer.name.toLowerCase().includes(keyword) ||
      customer.email.toLowerCase().includes(keyword) ||
      customer.phone.toLowerCase().includes(keyword)
    );
  });

  return (
    <BackofficeShell title="จัดการลูกค้า">
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold">ลูกค้า</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            ดูข้อมูลลูกค้าที่ลงทะเบียนในระบบ
          </p>
        </div>

        {/* Stats */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border bg-card p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-muted p-3">
                <Users className="h-5 w-5" />
              </div>

              <div>
                <p className="text-sm text-muted-foreground">
                  ลูกค้าทั้งหมด
                </p>
                <p className="text-2xl font-bold">
                  {customers.length}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border bg-card p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-muted p-3">
                <Users className="h-5 w-5" />
              </div>

              <div>
                <p className="text-sm text-muted-foreground">
                  ผลการค้นหา
                </p>
                <p className="text-2xl font-bold">
                  {filteredCustomers.length}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="flex gap-3">
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="ค้นหาชื่อ อีเมล หรือเบอร์โทร..."
            className="rounded-xl"
          />

          <Button
            variant="outline"
            className="rounded-xl"
            onClick={() => void loadCustomers()}
            disabled={loading}
          >
            {loading ? "กำลังโหลด..." : "รีเฟรช"}
          </Button>
        </div>

        {/* Customer list */}
        <div className="overflow-hidden rounded-2xl border bg-card">
          {loading ? (
            <div className="p-10 text-center text-muted-foreground">
              กำลังโหลดข้อมูลลูกค้า...
            </div>
          ) : filteredCustomers.length === 0 ? (
            <div className="p-10 text-center">
              <Users className="mx-auto h-10 w-10 text-muted-foreground" />
              <p className="mt-3 font-medium">
                ไม่พบข้อมูลลูกค้า
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                ลองเปลี่ยนคำค้นหาหรือรีเฟรชข้อมูล
              </p>
            </div>
          ) : (
            <div className="divide-y">
              {filteredCustomers.map((customer) => (
                <div
                  key={customer.id}
                  className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-semibold">
                      {customer.name}
                    </p>

                    <div className="mt-2 space-y-1 text-sm text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4" />
                        <span>{customer.email}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Phone className="h-4 w-4" />
                        <span>{customer.phone}</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-xs text-muted-foreground">
                    ID: {customer.id}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </BackofficeShell>
  );
}