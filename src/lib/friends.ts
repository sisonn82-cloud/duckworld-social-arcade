import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import { parseAvatar, type AvatarConfig } from "@/lib/avatar";

export type Relation = "self" | "friends" | "sent" | "received" | "none";

const RELATIONS: readonly Relation[] = ["self", "friends", "sent", "received", "none"];

export function toRelation(value: string | null): Relation {
  return RELATIONS.find((r) => r === value) ?? "none";
}

export type PlayerCard = {
  userId: string;
  number: number;
  username: string;
  avatar: AvatarConfig;
  relation: Relation;
  /** Game the player is in right now; only friends get to see it. */
  playingGame: string | null;
};

export type PlayerPage = PlayerCard & { createdAt: string };

async function fetchFriends(): Promise<PlayerCard[]> {
  const { data, error } = await supabase.rpc("my_friends");
  if (error) throw new Error(error.message);
  return data.map((row) => ({
    userId: row.user_id,
    number: row.number,
    username: row.username,
    avatar: parseAvatar(row.avatar),
    relation: toRelation(row.relation),
    playingGame: row.playing_game,
  }));
}

export const friendsQuery = queryOptions({
  queryKey: ["friends"],
  queryFn: fetchFriends,
  refetchInterval: 30_000,
});

export function playerPageQuery(number: number) {
  return queryOptions({
    queryKey: ["player", number],
    queryFn: async (): Promise<PlayerPage | null> => {
      const { data, error } = await supabase.rpc("player_page", { _number: number });
      if (error) throw new Error(error.message);
      const row = data[0];
      if (!row) return null;
      return {
        userId: row.user_id,
        number: row.number,
        username: row.username,
        avatar: parseAvatar(row.avatar),
        relation: toRelation(row.relation),
        playingGame: row.playing_game,
        createdAt: row.created_at,
      };
    },
    refetchInterval: 30_000,
  });
}

export const playerCountQuery = queryOptions({
  queryKey: ["player-count"],
  queryFn: async (): Promise<number> => {
    const { data, error } = await supabase.rpc("player_count");
    if (error) throw new Error(error.message);
    return data;
  },
  staleTime: 60_000,
});
