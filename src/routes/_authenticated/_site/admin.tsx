import { createFileRoute, Link, redirect } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import { PageError, PageNotFound } from "@/components/site/PageStates";
import { PAYMENTS_READY } from "@/lib/shop";

export const Route = createFileRoute("/_authenticated/_site/admin")({
  beforeLoad: ({ context }) => {
    if (!context.me.isAdmin) throw redirect({ to: "/jogos" });
  },
  head: () => ({
    meta: [
      { title: "Administração — Duck" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
  component: AdminPage,
});

function AdminPage() {
  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      <header>
        <p className="font-display text-sm font-bold uppercase tracking-wide text-muted-foreground">
          Área restrita
        </p>
        <h1 className="mt-1 text-4xl font-extrabold">Administração do Duck</h1>
        <p className="mt-2 text-muted-foreground">
          Painel exclusivo para contas com a função de administrador.
        </p>
      </header>

      <section className="rounded-2xl border-2 border-border bg-card p-5">
        <h2 className="text-2xl font-bold">Recebimentos e DuckDols</h2>
        <p className="mt-2 text-muted-foreground">
          Estado do checkout: {PAYMENTS_READY ? "configurado" : "desativado"}.
        </p>
        <p className="mt-2">
          Os dados bancários e de transferência devem permanecer no painel seguro
          do provedor de pagamentos, em uma conta administrada pelo responsável adulto.
          Eles não devem ser gravados no navegador, no código público ou em campos
          acessíveis à equipe de moderação.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Nenhuma informação de recebimento está sendo coletada ou salva por esta
          página. A ativação depende de integração no servidor, autorização parental
          verificável e confirmação de pagamentos por webhook.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link to="/loja">Ver loja de DuckDols</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/recebimentos">Configurações de recebimento</Link>
          </Button>
        </div>
      </section>

      <section className="rounded-2xl border-2 border-border bg-card p-5">
        <h2 className="text-2xl font-bold">Equipe e segurança</h2>
        <p className="mt-2 text-muted-foreground">
          A moderação continua separada da administração. Moderadores podem cuidar
          das denúncias, mas não podem acessar configurações de recebimento nem
          conceder a si mesmos permissões administrativas.
        </p>
        <div className="mt-4">
          <Button asChild variant="outline">
            <Link to="/moderacao">Abrir moderação</Link>
          </Button>
        </div>
      </section>
    </main>
  );
}
