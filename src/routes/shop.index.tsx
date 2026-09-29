import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Leaf, Search, SlidersHorizontal } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { PlantCard } from "@/components/PlantCard";
import { EmptyState, ErrorState, LoadingGrid } from "@/components/States";
import { loadActivePlants } from "@/lib/supabase-data";
import type { Plant } from "@/lib/types";

type ShopSearch = { q?: string };

export const Route = createFileRoute("/shop/")({
  validateSearch: (s: Record<string, unknown>): ShopSearch =>
    typeof s["q"] === "string" ? { q: s["q"] } : {},
  head: () => ({
    meta: [
      { title: "ร้านต้นไม้ — AG winkkku" },
      { name: "description", content: "เลือกซื้อต้นไม้ที่เหมาะกับพื้นที่และการดูแลของคุณ กรองตามราคา แสง และความยากในการดูแล" },
      { property: "og:title", content: "ร้านต้นไม้ — AG winkkku" },
      { property: "og:description", content: "ต้นไม้พร้อมข้อมูลการดูแลครบถ้วน เพื่อช่วยให้คุณเลือกต้นไม้ที่เหมาะกับตัวเอง" },
    ],
  }),
  component: ShopPage,
});

const ALL = "ทั้งหมด";

function ShopPage() {
  const { q: initialQ } = Route.useSearch();
  const [plants, setPlants] = useState<Plant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState(initialQ ?? "");
  const [category, setCategory] = useState(ALL);
  const [difficulty, setDifficulty] = useState(ALL);
  const [light, setLight] = useState(ALL);
  const [size, setSize] = useState(ALL);
  const [maxPrice, setMaxPrice] = useState(600);
  const [sort, setSort] = useState("popular");

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const data = await loadActivePlants();
        if (mounted) setPlants(data);
      } catch (err) {
        console.error("SHOP PLANTS LOAD ERROR:", err);
        if (mounted) setError("ไม่สามารถโหลดข้อมูลต้นไม้ได้");
      } finally {
        if (mounted) setLoading(false);
      }
    };
    void load();
    return () => {
      mounted = false;
    };
  }, []);

  const categories = useMemo(() => [ALL, ...Array.from(new Set(plants.map((p) => p.category).filter(Boolean)))], [plants]);
  const sizes = useMemo(() => [ALL, ...Array.from(new Set(plants.map((p) => p.size).filter(Boolean)))], [plants]);

  const results = useMemo(() => {
    const list = plants.filter((p) => {
      if (q && !`${p.name} ${p.scientific_name} ${p.category}`.toLowerCase().includes(q.toLowerCase())) return false;
      if (category !== ALL && p.category !== category) return false;
      if (difficulty !== ALL && p.difficulty !== difficulty) return false;
      if (light !== ALL && p.light !== light) return false;
      if (size !== ALL && p.size !== size) return false;
      return p.price <= maxPrice;
    });
    const sorted = [...list];
    if (sort === "price-asc") sorted.sort((a, b) => a.price - b.price);
    if (sort === "price-desc") sorted.sort((a, b) => b.price - a.price);
    if (sort === "rating") sorted.sort((a, b) => b.rating - a.rating);
    if (sort === "popular") sorted.sort((a, b) => b.sold - a.sold);
    return sorted;
  }, [plants, q, category, difficulty, light, size, maxPrice, sort]);

  const reset = () => {
    setCategory(ALL);
    setDifficulty(ALL);
    setLight(ALL);
    setSize(ALL);
    setMaxPrice(600);
  };

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold tracking-tight">ร้านต้นไม้</h1>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหาต้นไม้ที่คุณสนใจ…" className="h-12 rounded-2xl bg-card pl-10" />
      </div>
      <div className="flex gap-2">
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="outline" className="flex-1 rounded-xl"><SlidersHorizontal className="size-4" /> ตัวกรอง</Button>
          </SheetTrigger>
          <SheetContent side="bottom" className="rounded-t-3xl">
            <SheetHeader><SheetTitle>ตัวกรองต้นไม้</SheetTitle></SheetHeader>
            <div className="space-y-4 px-4 pb-6">
              <Filter label="ประเภทต้นไม้" value={category} onChange={setCategory} options={categories} />
              <Filter label="ระดับความยาก" value={difficulty} onChange={setDifficulty} options={[ALL, "ง่าย", "ปานกลาง", "ยาก"]} />
              <Filter label="ความต้องการแสง" value={light} onChange={setLight} options={[ALL, "แสงน้อย", "รำไร", "แสงจัด"]} />
              <Filter label="ขนาด" value={size} onChange={setSize} options={sizes} />
              <div><p className="mb-2 text-xs font-medium text-muted-foreground">ราคาไม่เกิน {maxPrice} ฿</p><Slider value={[maxPrice]} min={100} max={600} step={20} onValueChange={([v]) => setMaxPrice(v ?? 600)} /></div>
              <Button variant="outline" className="w-full rounded-xl" onClick={reset}>ล้างตัวกรอง</Button>
            </div>
          </SheetContent>
        </Sheet>
        <Select value={sort} onValueChange={setSort}>
          <SelectTrigger className="h-10 flex-1 rounded-xl bg-card"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="popular">ยอดนิยม</SelectItem>
            <SelectItem value="price-asc">ราคาน้อย → มาก</SelectItem>
            <SelectItem value="price-desc">ราคามาก → น้อย</SelectItem>
            <SelectItem value="rating">คะแนนรีวิว</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {loading ? <LoadingGrid count={8} /> : error ? <ErrorState message={error} /> : results.length === 0 ? (
        <EmptyState icon={<Leaf className="size-6" />} title="ไม่พบต้นไม้ที่เปิดขาย" description="ขณะนี้ไม่มีต้นไม้ที่เปิดขายในระบบ" action={<Button variant="outline" className="rounded-xl" onClick={reset}>ล้างตัวกรอง</Button>} />
      ) : (
        <><p className="text-sm text-muted-foreground">พบ {results.length} รายการ</p><div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{results.map((p) => <PlantCard key={p.id} plant={p} />)}</div></>
      )}
    </div>
  );
}

function Filter({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: string[] }) {
  return <div><p className="mb-1.5 text-xs font-medium text-muted-foreground">{label}</p><Select value={value} onValueChange={onChange}><SelectTrigger className="h-10 w-full rounded-xl"><SelectValue /></SelectTrigger><SelectContent>{options.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select></div>;
}
