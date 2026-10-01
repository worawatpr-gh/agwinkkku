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
  const { user, getAllOrders } = useStore();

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
      const orders = await getAllOrders();
      const customerIds = Array.from(new Set(orders.map((order) => order.user_id).filter((id): id is string => Boolean(id))));
      if (customerIds.length === 0) { setCustomers([]); return; }
      const { supabase } = await import("@/lib/supabase");
      const { data, error } = await supabase.from("profiles").select("id, name, email, points, status, created_at").in("id", customerIds).order("name", { ascending: true });
      if (error) throw error;
      setCustomers((data ?? []).map((customer) => ({ id: customer.id, name: customer.name ?? "ไม่ระบุชื่อ", email: customer.email ?? "-", phone: "-" })));
    } catch (error) {
      console.error("LOAD CUSTOMERS ERROR:", error);
      toast.error("ไม่สามารถโหลดข้อมูลลูกค้าได้");
    } finally { setLoading(false); }
  };}