import { createFileRoute, redirect } from "@tanstack/react-router";

import { useMe } from "@/hooks/use-me";
import { PAYMENTS_READY, DUCKDOL_PACKS } from "@/lib/shop";

export const Route = createFileRoute("/_authenticated/_site/recebimentos")({
  beforeLoad: ({ context }) => {
    if (!context.me.isAdmin) throw redirect({ to: "/jogos" });
  },
  head: () => ({ meta: [{ title: "Recebimentos — Duck" }, { name: "robots", content: "noindex" }] }),
  component: RecebimentosPage,
});

function RecebimentosPage() {
  const me = useMe();

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <p className="font-display font-bold text-primary-deep">Área restrita · {me.username}</p>
      <h1 className="mt-1 text-4xl font-extrabold">Recebimentos e cobranças</h1>
      <p className="mt-2 text-muted-foreground">
        Painel informativo para o responsável adulto configurar pagamentos da plataforma.
      </p>

      <section className="mt-6 rounded-3xl border-2 border-border bg-card p-6 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-extrabold">Estado dos pagamentos</h2>
          <span className="rounded-full border border-border bg-muted px-3 py-1 text-sm font-bold">
            {PAYMENTS_READY ? "Ativados" : "Desativados"}
          </span>
        </div>
        <p className="mt-3 text-muted-foreground">
          {PAYMENTS_READY
            ? "O sistema indica que os pagamentos estão habilitados."
            : "As cobranças reais estão desligadas. Nenhum pagamento pode ser iniciado por esta página."}
        </p>
      </section>

      <section className="mt-5 rounded-3xl border-2 border-border bg-card p-6">
        <h2 className="text-2xl font-extrabold">Pacotes exibidos na loja</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {DUCKDOL_PACKS.map((pack) => (
            <li key={pack.id} className="rounded-2xl bg-muted p-4">
              <p className="font-bold">{pack.duckdol.toLocaleString("pt-BR")} DuckDols</p>
              <p className="text-muted-foreground">{pack.priceLabel}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-5 rounded-3xl border-2 border-border bg-muted p-6">
        <h2 className="text-xl font-extrabold">O que falta antes de cobrar</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-muted-foreground">
          <li>O responsável adulto deve escolher e administrar um provedor de pagamentos adequado.</li>
          <li>Configurar credenciais somente em ambiente seguro, nunca no código público.</li>
          <li>Implementar confirmação de pagamento no servidor por webhook validado.</li>
          <li>Definir consentimento parental verificável, reembolsos, suporte e regras de proteção ao consumidor.</li>
          <li>Testar o fluxo em ambiente de testes antes de qualquer ativação.</li>
        </ul>
        <p className="mt-4 font-semibold">
          Esta tela ainda não salva dados bancários nem altera o estado dos pagamentos.
        </p>
      </section>
    </main>
  );
}
