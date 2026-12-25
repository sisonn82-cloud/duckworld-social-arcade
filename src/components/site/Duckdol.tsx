import { cn } from "@/lib/utils";

/** The duckdol coin mark. */
export function DuckdolCoin({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-coin font-display text-[0.7em] leading-none font-extrabold text-coin-foreground shadow-[0_2px_0_0_var(--coin-deep)]",
        className,
      )}
    >
      D
    </span>
  );
}

export function DuckdolAmount({ amount, className }: { amount: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 font-display font-bold", className)}>
      <DuckdolCoin />
      <span>{amount.toLocaleString("pt-BR")}</span>
      <span className="sr-only">duckdol</span>
    </span>
  );
}
