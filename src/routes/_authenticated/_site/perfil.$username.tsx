import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/_site/perfil/$username")({
  head: () => ({ meta: [{ title: "Perfil — Duck" }] }),
  component: ProfilePage,
});

function ProfilePage() {
  const { username } = Route.useParams();
  const { data, isLoading, error } = useQuery({
    queryKey: ["public-profile", username.toLowerCase()],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, username, created_at")
        .order("created_at", { ascending: true })
        .order("id", { ascending: true });
      if (error) throw error;
      const index = data.findIndex((profile) => profile.username.toLowerCase() === username.toLowerCase());
      if (index < 0) return null;
      return { profile: data[index]!, registrationNumber: index + 1 };
    },
  });

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <p className="font-display font-bold text-primary-deep">Comunidade Duck</p>
      {isLoading ? <p className="mt-4">Carregando perfil...</p> : error ? (
        <p className="mt-4 rounded-2xl bg-card p-5">Não foi possível carregar este perfil.</p>
      ) : !data ? (
        <p className="mt-4 rounded-2xl bg-card p-5">Este perfil não foi encontrado.</p>
      ) : (
        <section className="mt-4 rounded-3xl border-2 border-border bg-card p-8 shadow-card">
          <div className="flex size-20 items-center justify-center rounded-3xl bg-primary text-3xl font-black text-primary-foreground">
            {data.profile.username.slice(0, 1).toUpperCase()}
          </div>
          <h1 className="mt-4 text-4xl font-extrabold">{data.profile.username}</h1>
          <p className="mt-2 text-lg font-bold text-primary-deep">Duck #{data.registrationNumber}</p>
          <p className="mt-3 text-sm text-muted-foreground">Número em ordem crescente de cadastro, do mais antigo para o mais recente.</p>
          <Link to="/jogos" className="mt-6 inline-block font-bold text-primary-deep underline">Voltar aos jogos</Link>
        </section>
      )}
    </main>
  );
}
