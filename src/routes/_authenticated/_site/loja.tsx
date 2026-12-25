import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { DuckdolAmount } from "@/components/site/Duckdol";
import { ItemSwatch } from "@/components/site/ItemTile";
import { PageError, PageNotFound } from "@/components/site/PageStates";
import { Button } from "@/components/ui/button";
import { useMe } from "@/hooks/use-me";
import { useBuyItem } from "@/hooks/use-shop";
import { SLOT_LABELS, SLOTS } from "@/lib/avatar";
import { inventoryQuery, itemsQuery } from "@/lib/session";
import { DUCKDOL_PACKS, PAYMENTS_READY } from "@/lib/shop";

export const Route = createFileRoute("/_authenticated/_site/loja")({
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(itemsQuery),
      context.queryClient.ensureQueryData(inventoryQuery),
    ]);
  },
  head: () => ({ meta: [{ title: "Loja — Duck" }, { name: "description", content: "Itens de avatar e duckdol." }] }),
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
  component: ShopPage,
});

function ShopPage() {
  const me = useMe();
  const { data: items } = useSuspenseQuery(itemsQuery);
  const { data: owned } = useSuspenseQuery(inventoryQuery);
  const buy = useBuyItem();
  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-4xl font-extrabold">Loja</h1>
        <p className="rounded-full border-2 border-border bg-card px-4 py-2 text-lg">
          Seu saldo: <DuckdolAmount amount={me.balance} />
        </p>
      </div>

      <section className="mt-6 rounded-3xl bg-ink-gradient p-6 text-ink-foreground">
        <h2 className="text-2xl font-extrabold">Comprar duckdol</h2>
        {!PAYMENTS_READY ? (
          <p className="mt-1 text-ink-foreground/80">A compra com dinheiro ainda não está ativa.</p>
        ) : null}
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {DUCKDOL_PACKS.map((pack) => (
            <div key={pack.id} className="rounded-2xl bg-card p-4 text-card-foreground">
              <DuckdolAmount amount={pack.duckdol} className="text-2xl" />
              <p className="mt-1 text-muted-foreground">{pack.priceLabel}</p>
              <Button variant="coin" className="mt-3 w-full" disabled={!PAYMENTS_READY}>
                {PAYMENTS_READY ? "Comprar" : "Em breve"}
              </Button>
            </div>
          ))}
        </div>
      </section>

      {SLOTS.map((slot) => (
        <section key={slot} className="mt-8">
          <h2 className="text-2xl font-extrabold">{SLOT_LABELS[slot]}</h2>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {items
              .filter((item) => item.category === slot)
              .map((item) => {
                const has = owned.includes(item.id);
                return (
                  <article key={item.id} className="flex flex-col gap-2 rounded-2xl border-2 border-border bg-card p-3 shadow-card">
                    <ItemSwatch item={item} />
                    <h3 className="truncate font-display font-bold">{item.name}</h3>
                    {has ? (
                      <p className="font-semibold text-primary-deep">Você já tem</p>
                    ) : (
                      <Button
                        variant="brick"
                        disabled={buy.isPending || me.balance < item.price}
                        onClick={() => buy.mutate(item)}
                        aria-label={`Comprar ${item.name} por ${item.price} duckdol`}
                      >
                        {item.price === 0 ? "Pegar grátis" : <DuckdolAmount amount={item.price} />}
                      </Button>
                    )}
                  </article>
                );
              })}
          </div>
        </section>
      ))}
    </main>
  );
}
