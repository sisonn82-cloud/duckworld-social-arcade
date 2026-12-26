import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { toast } from "sonner";

import { PageError, PageNotFound } from "@/components/site/PageStates";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

async function fetchReports() {
  const { data, error } = await supabase
    .from("reports")
    .select("id, reporter_id, reported_user_id, reported_text, reason, created_at")
    .eq("status", "open")
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw new Error(error.message);
  const ids = [...new Set(data.flatMap((r) => [r.reporter_id, r.reported_user_id]))];
  const { data: profiles } = await supabase.from("profiles").select("id, username").in("id", ids);
  const names = new Map((profiles ?? []).map((p) => [p.id, p.username]));
  return data.map((r) => ({
    ...r,
    reporter: names.get(r.reporter_id) ?? "?",
    reported: names.get(r.reported_user_id) ?? "?",
  }));
}

const reportsQuery = queryOptions({ queryKey: ["mod", "reports"], queryFn: fetchReports });

export const Route = createFileRoute("/_authenticated/_site/moderacao")({
  beforeLoad: ({ context }) => {
    if (!context.me.isStaff) throw redirect({ to: "/jogos" });
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(reportsQuery),
  head: () => ({ meta: [{ title: "Moderação — Duck" }, { name: "robots", content: "noindex" }] }),
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
  component: ModerationPage,
});

function ModerationPage() {
  const queryClient = useQueryClient();
  const { data: reports } = useSuspenseQuery(reportsQuery);

  async function resolve(id: string) {
    const { error } = await supabase.from("reports").update({ status: "resolved" }).eq("id", id);
    if (error) toast.error("Não foi possível resolver.");
    await queryClient.invalidateQueries({ queryKey: ["mod"] });
  }

  async function punish(reportId: string, userId: string, kind: "mute" | "ban", hours: number, reason: string) {
    const expires = new Date(Date.now() + hours * 3_600_000).toISOString();
    const { error } = await supabase.from("sanctions").insert({ user_id: userId, kind, reason, expires_at: expires });
    if (error) {
      toast.error("Não foi possível aplicar a punição.");
      return;
    }
    toast.success(kind === "mute" ? "Jogador silenciado." : "Jogador banido.");
    await resolve(reportId);
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-4xl font-extrabold">Moderação</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Esta área é para denúncias e segurança da comunidade. Configurações de
        administração e recebimentos são separadas e não ficam disponíveis para
        moderadores.
      </p>
      <h2 className="mt-6 text-2xl font-bold">Denúncias abertas ({reports.length})</h2>
      {reports.length === 0 ? <p className="mt-3 text-muted-foreground">Nenhuma denúncia aberta.</p> : null}
      <ul className="mt-3 grid gap-3">
        {reports.map((r) => (
          <li key={r.id} className="rounded-2xl border-2 border-border bg-card p-4">
            <p className="text-sm text-muted-foreground">
              {new Date(r.created_at).toLocaleString("pt-BR")} · {r.reporter} denunciou <strong>{r.reported}</strong> · {r.reason}
            </p>
            <p className="mt-1 font-semibold">“{r.reported_text}”</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => punish(r.id, r.reported_user_id, "mute", 24, r.reason)}>
                Silenciar 24 h
              </Button>
              <Button variant="destructive" onClick={() => punish(r.id, r.reported_user_id, "ban", 24 * 7, r.reason)}>
                Banir 7 dias
              </Button>
              <Button variant="ghost" onClick={() => resolve(r.id)}>
                Só resolver
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
