import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/hooks/use-me";

export const Route = createFileRoute("/_authenticated/_site/identidade")({
  head: () => ({ meta: [{ title: "Meu ID — Duck" }, { name: "robots", content: "noindex" }] }),
  component: IdentityPage,
});

function IdentityPage() {
  const me = useMe();
  const { data, isLoading, error } = useQuery({
    queryKey: ["my-account-identity", me.userId],
    enabled: Boolean(me.userId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, created_at")
        .order("created_at", { ascending: true })
        .order("id", { ascending: true });
      if (error) throw error;
      const index = data.findIndex((profile) => profile.id === me.userId);
      return { registrationNumber: index >= 0 ? index + 1 : null };
    },
  });

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <p className="font-display font-bold text-primary-deep">Sua conta</p>
      <h1 className="mt-1 text-4xl font-extrabold">Meu ID no Duck</h1>
      <p className="mt-2 text-muted-foreground">
        Aqui você pode consultar os identificadores da sua própria conta.
      </p>

      <section className="mt-6 rounded-3xl border-2 border-border bg-card p-6 shadow-card">
        <h2 className="text-xl font-extrabold">Número de cadastro</h2>
        {isLoading ? (
          <p className="mt-2 text-muted-foreground">Carregando seu número...</p>
        ) : error ? (
          <p className="mt-2 text-destructive">Não foi possível carregar seu número agora.</p>
        ) : (
          <p className="mt-2 text-4xl font-black tabular-nums">
            {data?.registrationNumber ? `#${data.registrationNumber}` : "Ainda indisponível"}
          </p>
        )}
        <p className="mt-2 text-sm text-muted-foreground">
          Calculado pela ordem de criação das contas: o cadastro mais antigo aparece primeiro.
        </p>
      </section>

      <section className="mt-4 rounded-3xl border-2 border-border bg-card p-6 shadow-card">
        <h2 className="text-xl font-extrabold">UID da conta</h2>
        <p className="mt-2 break-all rounded-xl bg-muted p-3 font-mono text-sm">{me.userId}</p>
        <p className="mt-2 text-sm text-muted-foreground">
          Este é o identificador técnico da sua conta. Não é sua senha; mesmo assim, compartilhe apenas quando um administrador confiável precisar dele.
        </p>
      </section>
    </main>
  );
}
