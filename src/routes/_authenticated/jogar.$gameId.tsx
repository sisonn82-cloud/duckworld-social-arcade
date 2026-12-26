import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";

import { PageError, PageNotFound } from "@/components/site/PageStates";
import { Button } from "@/components/ui/button";
import { findGame } from "@/game/sim/levels";
import { GameScreen } from "@/game/ui/GameScreen";
import { useMe } from "@/hooks/use-me";
import { itemsQuery, toCatalog } from "@/lib/session";

export const Route = createFileRoute("/_authenticated/jogar/$gameId")({
  validateSearch: (s: Record<string, unknown>): { sala?: string } => {
    const sala = s["sala"];
    return typeof sala === "string" && /^[A-Za-z0-9]{3,8}$/.test(sala) ? { sala: sala.toUpperCase() } : {};
  },
  loader: async ({ context, params }) => {
    if (!findGame(params.gameId)) throw notFound();
    await context.queryClient.ensureQueryData(itemsQuery);
  },
  head: () => ({ meta: [{ title: "Jogando — Duck" }, { name: "robots", content: "noindex" }] }),
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
  component: PlayPage,
});

function PlayPage() {
  const { gameId } = Route.useParams();
  const { sala } = Route.useSearch();
  const me = useMe();
  const { data: items } = useSuspenseQuery(itemsQuery);
  const [catalog] = useState(() => toCatalog(items));
  const game = findGame(gameId);
  if (!game) return <PageNotFound />;
  return (
    <GameScreen
      game={game}
      identity={{ id: me.userId, name: me.username, avatar: me.avatar, account: true, muted: me.mute !== null }}
      catalog={catalog}
      privateRoom={sala ?? null}
    />
  );
}
