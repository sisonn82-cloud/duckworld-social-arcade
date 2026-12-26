import { createFileRoute, Link, redirect } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import { useMe } from "@/hooks/use-me";

export const Route = createFileRoute("/_authenticated/_site/admin")({
  beforeLoad: ({ context }) => {
    if (!context.me.isAdmin) throw redirect({ to: "/jogos" });
  },
  head: () => ({ meta: [{ title: "Administração — Duck" }, { name: "robots", content: "noindex" }] }),
  component: AdminPage,
});

function AdminPage() {
  const me = useMe();

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <p className="font-display font-bold text-primary-deep">Área restrita</p>
      <h1 className="mt-1 text-4xl font-extrabold">Painel administrativo</h1>
      <p className="mt-2 text-muted-foreground">
        Olá, {me.username}. Aqui ficam os atalhos de gestão da plataforma Duck.
      </p>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <section className="rounded-3xl border-2 border-border bg-card p-6 shadow-card">
          <h2 className="text-2xl font-extrabold">Moderação</h2>
          <p className="mt-2 text-muted-foreground">
            Consulte denúncias e ferramentas de segurança da comunidade.
          </p>
          <Button asChild variant="brick" className="mt-4">
            <Link to="/moderacao">Abrir moderação</Link>
          </Button>
        </section>

        <section className="rounded-3xl border-2 border-border bg-card p-6 shadow-card">
          <h2 className="text-2xl font-extrabold">Recebimentos e cobranças</h2>
          <p className="mt-2 text-muted-foreground">
            Consulte o estado da área de pagamentos e as próximas etapas de configuração.
          </p>
          <Button asChild variant="brick" className="mt-4">
            <Link to="/recebimentos">Abrir recebimentos</Link>
          </Button>
        </section>
      </div>

      <section className="mt-6 rounded-3xl border-2 border-border bg-muted p-5">
        <h2 className="text-xl font-extrabold">Segurança da administração</h2>
        <p className="mt-2 text-muted-foreground">
          O acesso a este painel depende da função admin registrada na conta autenticada.
          Não compartilhe senhas, chaves Pix, documentos ou credenciais financeiras no código
          ou em repositórios públicos.
        </p>
      </section>
    </main>
  );
}
