import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { friendlyError } from "@/lib/session";

function useRefreshFriends() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["friends"] }),
      queryClient.invalidateQueries({ queryKey: ["player"] }),
    ]);
}

/** Ask a player, by account number, to be friends (or accept their pending request). */
export function useRequestFriend() {
  const refresh = useRefreshFriends();
  return useMutation({
    mutationFn: async (number: number) => {
      const { data, error } = await supabase.rpc("request_friend", { _number: number });
      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: async (result) => {
      toast.success(result === "friends" ? "Agora vocês são amigos!" : "Pedido de amizade enviado!");
      await refresh();
    },
    onError: (error) => toast.error(friendlyError(error.message)),
  });
}

export function useAnswerFriend() {
  const refresh = useRefreshFriends();
  return useMutation({
    mutationFn: async (input: { userId: string; accept: boolean }) => {
      const { error } = await supabase.rpc("answer_friend", { _user_id: input.userId, _accept: input.accept });
      if (error) throw new Error(error.message);
      return input.accept;
    },
    onSuccess: async (accepted) => {
      toast.success(accepted ? "Agora vocês são amigos!" : "Pedido recusado.");
      await refresh();
    },
    onError: (error) => toast.error(friendlyError(error.message)),
  });
}

export function useRemoveFriend() {
  const refresh = useRefreshFriends();
  return useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase.rpc("remove_friend", { _user_id: userId });
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      await refresh();
    },
    onError: (error) => toast.error(friendlyError(error.message)),
  });
}

async function reportPlaying(gameId: string | null) {
  const { error } = gameId
    ? await supabase.rpc("set_playing", { _game_id: gameId })
    : await supabase.rpc("set_playing");
  if (error) console.warn("[friends] playing status:", error.message);
}

/** Tells friends which game this player is in, while the game is open. */
export function usePlayingStatus(gameId: string, enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    void reportPlaying(gameId);
    const timer = window.setInterval(() => void reportPlaying(gameId), 45_000);
    return () => {
      window.clearInterval(timer);
      void reportPlaying(null);
    };
  }, [gameId, enabled]);
}
