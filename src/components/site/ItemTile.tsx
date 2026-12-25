import { Crown, Lock, Scissors, Shirt, Smile, RectangleVertical } from "lucide-react";

import { DuckdolAmount } from "@/components/site/Duckdol";
import type { ShopItem, SlotName } from "@/lib/avatar";
import { cn } from "@/lib/utils";

const ICONS: Record<SlotName, typeof Smile> = {
  hair: Scissors,
  hat: Crown,
  face: Smile,
  shirt: Shirt,
  pants: RectangleVertical,
};

function isDark(hex: string): boolean {
  const n = Number.parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return r * 0.299 + g * 0.587 + b * 0.114 < 140;
}

export function ItemSwatch({ item, className }: { item: ShopItem; className?: string }) {
  const Icon = ICONS[item.category];
  const color = item.category === "face" ? "#f5cd2f" : item.color;
  return (
    <span
      className={cn("flex aspect-square items-center justify-center rounded-xl border-2 border-foreground/10", className)}
      style={{ backgroundColor: color, color: isDark(color) ? "#ffffff" : "#1b1b1f" }}
    >
      <Icon className="size-1/2" aria-hidden="true" />
    </span>
  );
}

type TileProps = {
  item: ShopItem;
  owned: boolean;
  selected: boolean;
  onSelect: () => void;
};

/** A pickable item in the avatar editor. */
export function ItemTile({ item, owned, selected, onSelect }: TileProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={cn(
        "relative flex flex-col gap-1.5 rounded-2xl border-2 bg-card p-2 text-left transition-colors hover:border-primary",
        selected ? "border-primary bg-accent" : "border-border",
      )}
    >
      <ItemSwatch item={item} />
      <span className="truncate font-display text-sm leading-tight font-bold">{item.name}</span>
      {owned ? (
        <span className="text-xs font-semibold text-primary-deep">Seu</span>
      ) : (
        <span className="flex items-center gap-1 text-xs">
          <Lock className="size-3" aria-hidden="true" />
          <DuckdolAmount amount={item.price} />
        </span>
      )}
    </button>
  );
}
