import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PlantCard } from "@/components/PlantCard";
import {
  EmptyState,
  ErrorState,
  LoadingGrid,
} from "@/components/States";
import { loadActivePlants } from "@/lib/supabase-data";
import type { Plant } from "@/lib/types";

export const Route = createFileRoute("/")({
  component: HomePage,
});

function HomePage() {
  const [plants, setPlants] = useState<Plant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      try {
        const data = await loadActivePlants();
        if (mounted) setPlants(data);
      } catch (err) {
        console.error("HOME PLANTS LOAD ERROR:", err);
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

  return (
    <main className="mx-auto max-w-7xl px-4 py-8">
      <section className="mb-8">
        <h1 className="text-3xl font-bold">เลือกต้นไม้ที่เหมาะกับคุณ</h1>
        <p className="mt-2 text-muted-foreground">
          ค้นหาและเลือกต้นไม้ที่เหมาะกับพื้นที่และการดูแลของคุณ
        </p>
      </section>

      {loading ? (
        <LoadingGrid />
      ) : error ? (
        <ErrorState message={error} />
      ) : plants.length === 0 ? (
        <EmptyState
          title="ยังไม่มีต้นไม้ที่พร้อมให้เลือก"
          description="ขณะนี้ยังไม่มีต้นไม้ที่พร้อมให้เลือกในระบบ"
          icon={<span aria-hidden="true">ต้นไม้</span>}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {plants.map((plant) => (
            <PlantCard key={plant.id} plant={plant} />
          ))}
        </div>
      )}
    </main>
  );
}
