import { createFileRoute, Link, redirect } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import { PageError, PageNotFound } from "@/components/site/PageStates";
import { PAYMENTS_READY } from "@/lib/shop";

export const Route = createFileRoute("/_authenticated/_site/recebimentos")({
  beforeLoad: ({ context }) => {
    if (!context.me.isAdmin) throw redirect({ to: "/jogos" });
  },
  head: () => ({
    meta: [
      { title: "Recebimentos — Duck" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
  component: RecebimentosPage,
});

function RecebimentosPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <header>
        <p className="font-display text-sm font-bold uppercase tracking-wide text-muted-foreground">
          Administração
        </p>
        <h1 className="mt-1 text-4xl font-extrabold">Configurações de recebimento</h1>
        <p className="mt-2 text-muted-foreground">
          Área restrita ao administrador do Duck.
        </p>
      </header>

      <section className="rounded-2xl border-2 border-border bg-card p-5">
        <h2 className="text-2xl font-bold">Situação atual</h2>
        <p className="mt-2">
          Pagamentos reais: <strong>{PAYMENTS_READY ? "habilitados" : "desativados"}</strong>
        </p>
        <p className="mt-3 text-muted-foreground">
          Esta versão não armazena chave Pix, número de conta, CPF, cartão ou outros
          dados financeiros. Como o repositório é público, salvar esses dados aqui
          poderia expô-los. O responsável adulto deve cadastrar e atualizar os dados
          de recebimento diretamente no painel privado do provedor escolhido.
        </p>
      </section>

      <section className="rounded-2xl border-2 border-border bg-card p-5">
        <h2 className="text-2xl font-bold">Antes de ativar cobranças</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5">
          <li>O responsável adulto configura a conta e os dados de recebimento no provedor.</li>
          <li>O servidor valida pagamentos por notificações assinadas do provedor.</li>
          <li>DuckDols só são creditados após confirmação do servidor, nunca por imagem de comprovante.</li>
          <li>Compras de menores exigem autorização parental verificável.</li>
        </ul>
      </section>

      <Button asChild variant="outline">
        <Link to="/admin">Voltar à administração</Link>
      </Button>
    </main>
  );
}
