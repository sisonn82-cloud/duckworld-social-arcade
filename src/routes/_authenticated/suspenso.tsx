import { createFileRoute, redirect } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import { useMe, useSignOut } from "@/hooks/use-me";

export const Route = createFileRoute("/_authenticated/suspenso")({
  beforeLoad: ({ context }) => {
    if (!context.me.ban) throw redirect({ to: "/jogos" });
  },
  head: () => ({ meta: [{ title: "Conta suspensa — Duck" }, { name: "robots", content: "noindex" }] }),
  component: SuspendedPage,
});

function SuspendedPage() {
  const me = useMe();
  const signOut = useSignOut();
  const until = me.ban?.expiresAt ? new Date(me.ban.expiresAt).toLocaleString("pt-BR") : null;
  return (
    <main className="flex min-h-screen items-center justify-center bg-hero px-4">
      <div className="w-full max-w-md rounded-3xl border-2 border-border bg-card p-8 text-center shadow-card">
        <h1 className="text-3xl font-extrabold">Conta suspensa</h1>
        <p className="mt-3 text-muted-foreground">
          {until ? `Sua conta está suspensa até ${until}.` : "Sua conta foi suspensa pela moderação."}
        </p>
        {me.ban?.reason ? <p className="mt-2 font-semibold">Motivo: {me.ban.reason}</p> : null}
        <Button variant="outline" className="mt-6" onClick={signOut}>
          Sair
        </Button>
      </div>
    </main>
  );
}
