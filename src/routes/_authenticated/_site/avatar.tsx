import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { AvatarStage } from "@/components/site/AvatarStage";
import { ItemTile } from "@/components/site/ItemTile";
import { PageError, PageNotFound } from "@/components/site/PageStates";
import { Button } from "@/components/ui/button";
import { useMe } from "@/hooks/use-me";
import { useBuyItem } from "@/hooks/use-shop";
import { supabase } from "@/integrations/supabase/client";
import { BODY_LABELS, BODY_PARTS, PALETTE, SLOT_LABELS, SLOTS, type AvatarConfig, type SlotName } from "@/lib/avatar";
import { friendlyError, inventoryQuery, itemsQuery, toCatalog } from "@/lib/session";

export const Route = createFileRoute("/_authenticated/_site/avatar")({
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(itemsQuery),
      context.queryClient.ensureQueryData(inventoryQuery),
    ]);
  },
  head: () => ({ meta: [{ title: "Meu avatar — Duck" }, { name: "description", content: "Monte o seu avatar do Duck." }] }),
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
  component: AvatarPage,
});

function Swatches({ value, onPick, label }: { value: string | null; onPick: (color: string) => void; label: string }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>
      {PALETTE.map((color) => (
        <button
          key={color}
          type="button"
          aria-label={`${label}: ${color}`}
          aria-pressed={value === color}
          onClick={() => onPick(color)}
          className="size-8 rounded-lg border-2 border-foreground/15 aria-pressed:ring-3 aria-pressed:ring-ring"
          style={{ backgroundColor: color }}
        />
      ))}
    </div>
  );
}

function AvatarPage() {
  const me = useMe();
  const queryClient = useQueryClient();
  const { data: items } = useSuspenseQuery(itemsQuery);
  const { data: owned } = useSuspenseQuery(inventoryQuery);
  const buy = useBuyItem();
  const catalog = useMemo(() => toCatalog(items), [items]);
  const [avatar, setAvatar] = useState<AvatarConfig>(me.avatar);
  const [tab, setTab] = useState<SlotName | "body">("body");
  const [saving, setSaving] = useState(false);

  const missing = SLOTS.flatMap((slot) => {
    const item = avatar.slots[slot] ? catalog.get(avatar.slots[slot]) : undefined;
    return item && !owned.includes(item.id) ? [item] : [];
  });

  async function save() {
    setSaving(true);
    const { error } = await supabase.rpc("save_avatar", { _avatar: avatar });
    setSaving(false);
    if (error) {
      toast.error(friendlyError(error.message));
      return;
    }
    toast.success("Avatar salvo!");
    await queryClient.invalidateQueries({ queryKey: ["me"] });
  }

  const tint = tab !== "body" && tab !== "face" ? avatar.tints[tab] : null;

  return (
    <main className="mx-auto grid max-w-6xl gap-6 px-4 py-8 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <section className="studs h-fit rounded-3xl border-2 border-border bg-card p-3 shadow-card md:sticky md:top-24">
        <AvatarStage avatar={avatar} catalog={catalog} className="h-96" />
        {missing.map((item) => (
          <Button key={item.id} variant="coin" className="mt-2 w-full" disabled={buy.isPending} onClick={() => buy.mutate(item)}>
            Comprar {item.name} por {item.price} duckdol
          </Button>
        ))}
        <Button variant="brick" size="xl" className="mt-2 w-full" disabled={saving || missing.length > 0} onClick={save}>
          Salvar avatar
        </Button>
      </section>

      <section>
        <h1 className="text-4xl font-extrabold">Meu avatar</h1>
        <div className="mt-4 flex flex-wrap gap-1 rounded-2xl bg-muted p-1" role="tablist">
          {(["body", ...SLOTS] as const).map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className="rounded-xl px-3 py-2 font-display font-bold aria-selected:bg-card aria-selected:shadow-sm"
            >
              {key === "body" ? "Corpo" : SLOT_LABELS[key]}
            </button>
          ))}
        </div>

        {tab === "body" ? (
          <div className="mt-5 grid gap-5">
            {BODY_PARTS.map((part) => (
              <div key={part}>
                <h2 className="mb-2 text-lg font-bold">{BODY_LABELS[part]}</h2>
                <Swatches
                  label={BODY_LABELS[part]}
                  value={avatar.body[part]}
                  onPick={(color) => setAvatar((a) => ({ ...a, body: { ...a.body, [part]: color } }))}
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-5">
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              <button
                type="button"
                aria-pressed={avatar.slots[tab] === null}
                onClick={() => setAvatar((a) => ({ ...a, slots: { ...a.slots, [tab]: null } }))}
                className="rounded-2xl border-2 border-dashed border-border bg-card p-2 font-display font-bold aria-pressed:border-primary aria-pressed:bg-accent"
              >
                Tirar
              </button>
              {items
                .filter((item) => item.category === tab)
                .map((item) => (
                  <ItemTile
                    key={item.id}
                    item={item}
                    owned={owned.includes(item.id)}
                    selected={avatar.slots[tab] === item.id}
                    onSelect={() => setAvatar((a) => ({ ...a, slots: { ...a.slots, [tab]: item.id } }))}
                  />
                ))}
            </div>
            {tab !== "face" && avatar.slots[tab] ? (
              <div className="mt-5">
                <h2 className="mb-2 text-lg font-bold">Mudar a cor</h2>
                <Swatches
                  label={`Cor de ${SLOT_LABELS[tab]}`}
                  value={tint}
                  onPick={(color) => setAvatar((a) => ({ ...a, tints: { ...a.tints, [tab]: color } }))}
                />
                <Button variant="ghost" className="mt-2" onClick={() => setAvatar((a) => ({ ...a, tints: { ...a.tints, [tab]: null } }))}>
                  Voltar à cor original
                </Button>
              </div>
            ) : null}
          </div>
        )}
      </section>
    </main>
  );
}
