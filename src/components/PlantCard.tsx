import { Link } from "@tanstack/react-router";
import { Plus, Star } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useStore } from "@/lib/store";
import { thb } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Plant } from "@/lib/types";

export function DifficultyBadge({ level }: { level: Plant["difficulty"] }) {
  return (
    <Badge
      variant="secondary"
      className={cn(
        "rounded-full border-0 font-medium",
        level === "ง่าย" && "bg-secondary text-secondary-foreground",
        level === "ปานกลาง" && "bg-[var(--warning)]/20 text-foreground",
        level === "ยาก" && "bg-destructive/15 text-destructive",
      )}
    >
      ดูแล{level}
    </Badge>
  );
}

export function PlantCard({ plant, compact = false }: { plant: Plant; compact?: boolean }) {
  const { addToCart, user } = useStore();

  return (
    <div className="group card-soft flex flex-col overflow-hidden border border-border/60 transition-transform duration-200 hover:-translate-y-0.5">
      <Link to="/shop/$plantId" params={{ plantId: plant.id }} className="block">
        <div className="aspect-square overflow-hidden bg-muted">
          <img
            src={plant.image}
            alt={plant.name}
            loading="lazy"
            width={768}
            height={768}
            className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </div>
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <Link to="/shop/$plantId" params={{ plantId: plant.id }}>
          <h3 className="line-clamp-1 font-semibold">{plant.name}</h3>
        </Link>
        {plant.shop_name && (
          <p className="line-clamp-1 text-xs text-muted-foreground">
            ร้าน {plant.shop_name}
          </p>
        )}
        {!compact && (
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Star className="size-3.5 fill-[var(--warning)] text-[var(--warning)]" />
            <span className="font-medium text-foreground">{plant.rating}</span>
            <span>({plant.review_count} รีวิว)</span>
          </div>
        )}
        <DifficultyBadge level={plant.difficulty} />
        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <span className="font-bold text-primary">{thb(plant.price)}</span>
          <Button
            size="icon"
            className="size-9 rounded-xl"
            aria-label={`เพิ่ม ${plant.name} ลงตะกร้า`}
            onClick={() => {
              if (!user) {
                window.location.href = "/login";
                return;
              }

              addToCart(plant.id);
              toast.success(`เพิ่ม ${plant.name} ลงตะกร้าแล้ว`);
            }}
          >
            <Plus className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
