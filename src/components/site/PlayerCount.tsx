import { useQuery } from "@tanstack/react-query";
import { Users } from "lucide-react";

import { playerCountQuery } from "@/lib/friends";

/** How many accounts exist on Duck. */
export function PlayerCount({ className }: { className?: string }) {
  const { data } = useQuery(playerCountQuery);
  if (data === undefined) return null;
  return (
    <p className={className} data-testid="player-count">
      <Users className="mr-1.5 inline size-5 text-primary-deep" aria-hidden="true" />
      <strong>{data.toLocaleString("pt-BR")}</strong> {data === 1 ? "jogador no Duck" : "jogadores no Duck"}
    </p>
  );
}
