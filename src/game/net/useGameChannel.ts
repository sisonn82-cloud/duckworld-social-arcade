import { REALTIME_SUBSCRIBE_STATES, type RealtimeChannel } from "@supabase/supabase-js";
import { useEffect, useRef } from "react";

import {
  readChatLine,
  readNetState,
  readPresence,
  readTagEvent,
  type ChatLine,
  type NetState,
  type RosterEntry,
  type TagEvent,
} from "@/game/net/types";
import { supabase } from "@/integrations/supabase/client";
import { parseAvatar, type AvatarConfig } from "@/lib/avatar";

type Handlers = {
  onState: (state: NetState) => void;
  onRoster: (roster: RosterEntry[]) => void;
  onChat: (line: ChatLine) => void;
  onTag: (event: TagEvent) => void;
};

type Self = { id: string; name: string; avatar: AvatarConfig };

/** One realtime channel per room: subscribed once, always torn down. */
export function useGameChannel(room: string, self: Self, handlers: Handlers) {
  const channelRef = useRef<RealtimeChannel | null>(null);
  const h = useRef(handlers);
  const me = useRef(self);
  useEffect(() => {
    h.current = handlers;
    me.current = self;
  });

  useEffect(() => {
    const channel = supabase.channel(room, {
      config: { broadcast: { self: false }, presence: { key: me.current.id } },
    });
    channel
      .on("broadcast", { event: "state" }, ({ payload }) => {
        const state = readNetState(payload);
        if (state && state.id !== me.current.id) h.current.onState(state);
      })
      .on("broadcast", { event: "chat" }, ({ payload }) => {
        const line = readChatLine(payload);
        if (line) h.current.onChat(line);
      })
      .on("broadcast", { event: "tag" }, ({ payload }) => {
        const event = readTagEvent(payload);
        if (event) h.current.onTag(event);
      })
      .on("presence", { event: "sync" }, () => {
        const roster = Object.entries(channel.presenceState()).map(([id, metas]) => {
          const meta = readPresence(metas[0]);
          return { id, name: meta.name, avatar: parseAvatar(meta.avatar) };
        });
        h.current.onRoster(roster);
      })
      .subscribe((status) => {
        console.log("[net] channel:", status);
        if (status === REALTIME_SUBSCRIBE_STATES.SUBSCRIBED) {
          void channel.track({ name: me.current.name, avatar: me.current.avatar });
        }
      });
    channelRef.current = channel;
    return () => {
      channelRef.current = null;
      void supabase.removeChannel(channel);
    };
  }, [room]);

  return channelRef;
}
