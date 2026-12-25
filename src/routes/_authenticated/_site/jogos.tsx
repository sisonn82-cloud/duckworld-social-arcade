import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useMe } from "@/hooks/use-me";
import { GAMES, MAX_PLAYERS } from "@/game/sim/levels";
import { canPlayHere } from "@/lib/client-gate";

export const Route = createFileRoute("/_authenticated/_site/jogos")({
  head: () => ({ meta: [{ title: "Jogos — Duck" }, { name: "description", content: "Escolha um jogo do Duck." }] }),
  component: GamesPage,
});

function GamesPage() {
  const me = useMe();
  const [playable] = useState(() => canPlayHere(window.location.hostname, navigator.userAgent));
  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-4xl font-extrabold">Oi, {me.username}! O que vamos jogar?</h1>
      {!playable ? (
        <p className="mt-3 rounded-2xl border-2 border-border bg-card p-4 font-semibold">
          Os jogos abrem no Duck Player.{" "}
          <Link to="/baixar" className="text-primary-deep underline">
            Baixe o Duck Player
          </Link>{" "}
          para jogar.
        </p>
      ) : null}
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {GAMES.map((game) => (
          <article key={game.id} className="flex flex-col rounded-3xl border-2 border-border bg-card p-6 shadow-card">
            <p className="font-display text-sm font-bold text-primary-deep">{game.tagline}</p>
            <h2 className="mt-1 text-2xl font-extrabold">{game.name}</h2>
            <p className="mt-2 flex-1 text-muted-foreground">{game.description}</p>
            <p className="mt-3 text-sm text-muted-foreground">Até {MAX_PLAYERS} jogadores por sala</p>
            <Button asChild variant="brick" size="xl" className="mt-4">
              {playable ? (
                <Link to="/jogar/$gameId" params={{ gameId: game.id }}>
                  Jogar
                </Link>
              ) : (
                <Link to="/baixar">Abrir no Duck Player</Link>
              )}
            </Button>
          </article>
        ))}
      </div>
    </main>
  );
}
