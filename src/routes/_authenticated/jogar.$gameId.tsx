import { createFileRoute, notFound } from "@tanstack/react-router";

import { findGame } from "@/game/sim/levels";

export const Route = createFileRoute("/_authenticated/jogar/$gameId")({
  loader: ({ params }) => {
    if (!findGame(params.gameId)) throw notFound();
  },
  head: () => ({ meta: [{ title: "Duck Player — Duck" }, { name: "robots", content: "noindex" }] }),
  component: PlayPage,
});

function PlayPage() {
  const { gameId } = Route.useParams();
  const game = findGame(gameId);

  if (!game) return <main className="mx-auto max-w-3xl px-4 py-16">Jogo não encontrado.</main>;

  return (
    <main className="mx-auto max-w-3xl px-4 py-16 text-center">
      <div className="rounded-3xl border-2 border-border bg-card p-8 shadow-card">
        <p className="font-display font-bold text-primary-deep">Duck Player</p>
        <h1 className="mt-2 text-3xl font-extrabold">{game.name}</h1>
        <p className="mt-4 text-muted-foreground">
          Os jogos Duck não são executados no navegador. O runtime local do Duck Client está em desenvolvimento.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Quando o Client estiver pronto, esta página abrirá o jogo instalado no computador.
        </p>
        <a href="/baixar" className="mt-6 inline-flex rounded-xl bg-primary px-6 py-3 font-bold text-primary-foreground">
          Ver Duck Player
        </a>
        <p className="mt-4 text-xs text-muted-foreground">Código do jogo: {gameId}</p>
      </div>
    </main>
  );
}
