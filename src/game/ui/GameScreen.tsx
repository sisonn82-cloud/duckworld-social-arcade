import { Link } from "@tanstack/react-router";
import { ArrowLeft, Users } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { createNetStore, type ChatLine, type RosterEntry } from "@/game/net/types";
import { useGameChannel } from "@/game/net/useGameChannel";
import { GameCanvas } from "@/game/scene/GameCanvas";
import type { GameInput, SceneHooks } from "@/game/scene/GameScene";
import { buildLevel, MAX_PLAYERS, type GameDef } from "@/game/sim/levels";
import { ChatPanel } from "@/game/ui/ChatPanel";
import { supabase } from "@/integrations/supabase/client";
import type { AvatarConfig, Catalog } from "@/lib/avatar";
import { friendlyError } from "@/lib/session";

export type Identity = {
  id: string;
  name: string;
  avatar: AvatarConfig;
  /** False for the development-only guest, whose messages are never stored. */
  account: boolean;
  muted: boolean;
};

type Props = { game: GameDef; identity: Identity; catalog: Catalog; privateRoom: string | null };

const MOVE_KEYS = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"]);

function isTyping(target: EventTarget | null): boolean {
  return target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;
}

export function GameScreen({ game, identity, catalog, privateRoom }: Props) {
  const wrapper = useRef<HTMLDivElement>(null);
  const timerRef = useRef<HTMLSpanElement>(null);
  const firstSync = useRef(true);
  const level = useMemo(() => buildLevel(game.kind), [game.kind]);
  const netRef = useRef(createNetStore());
  const inputRef = useRef<GameInput>({
    keys: new Set<string>(),
    cam: { yaw: 0, pitch: 0.32, dist: 9 },
    restart: false,
  });
  const [roomIndex, setRoomIndex] = useState(1);
  const [roster, setRoster] = useState<RosterEntry[]>([]);
  const [lines, setLines] = useState<ChatLine[]>([]);
  const [tagger, setTagger] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const room = privateRoom ? `duck:${game.id}:sala-${privateRoom}` : `duck:${game.id}:publica-${roomIndex}`;
  const roomLabel = privateRoom ? `Sala privada ${privateRoom}` : `Sala ${roomIndex}`;
  const me = useMemo(
    () => ({ id: identity.id, name: identity.name, avatar: identity.avatar }),
    [identity.id, identity.name, identity.avatar],
  );

  function addLine(line: ChatLine) {
    setLines((current) => [...current.slice(-49), line]);
  }
  function systemLine(text: string) {
    addLine({ id: crypto.randomUUID(), from: null, name: "", text });
  }
  function adoptTagger(id: string | null, at: number) {
    if (at > netRef.current.tagger.at) netRef.current.tagger = { id, at };
  }

  const channelRef = useGameChannel(room, me, {
    onRoster: (list) => {
      const others = list.filter((entry) => entry.id !== identity.id);
      if (firstSync.current && !privateRoom && others.length >= MAX_PLAYERS) {
        setRoomIndex((index) => index + 1);
        return;
      }
      firstSync.current = false;
      netRef.current.roster = new Map(others.map((entry) => [entry.id, entry]));
      for (const id of netRef.current.states.keys()) if (!netRef.current.roster.has(id)) netRef.current.states.delete(id);
      setRoster(list);
    },
    onState: (state) => {
      if (!netRef.current.roster.has(state.id)) return;
      netRef.current.states.set(state.id, state);
      if (state.it) adoptTagger(state.it, state.itAt);
    },
    onChat: addLine,
    onTag: (event) => adoptTagger(event.target, event.at),
  });

  useEffect(() => {
    firstSync.current = true;
    netRef.current.states.clear();
    netRef.current.roster.clear();
  }, [room]);

  // Event handlers only record input; the game loop reads it every frame.
  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (isTyping(event.target)) return;
      if (event.code === "Enter") {
        document.querySelector<HTMLInputElement>("[data-chat-input]")?.focus();
        event.preventDefault();
        return;
      }
      if (event.code === "KeyR") inputRef.current.restart = true;
      if (MOVE_KEYS.has(event.code)) {
        inputRef.current.keys.add(event.code);
        event.preventDefault();
      }
    };
    const up = (event: KeyboardEvent) => inputRef.current.keys.delete(event.code);
    const blur = () => inputRef.current.keys.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, []);

  useEffect(() => {
    const element = wrapper.current;
    if (!element) return;
    let dragging = false;
    const down = (event: PointerEvent) => {
      if (event.target instanceof HTMLCanvasElement) {
        dragging = true;
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      }
    };
    const move = (event: PointerEvent) => {
      if (!dragging) return;
      inputRef.current.cam.yaw -= event.movementX * 0.006;
      inputRef.current.cam.pitch = Math.min(Math.max(inputRef.current.cam.pitch + event.movementY * 0.005, -0.1), 1.3);
    };
    const upHandler = () => {
      dragging = false;
    };
    const wheel = (event: WheelEvent) => {
      if (!(event.target instanceof HTMLCanvasElement)) return;
      event.preventDefault();
      inputRef.current.cam.dist = Math.min(Math.max(inputRef.current.cam.dist * Math.exp(event.deltaY * 0.001), 4), 18);
    };
    element.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", upHandler);
    element.addEventListener("wheel", wheel, { passive: false });
    return () => {
      element.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", upHandler);
      element.removeEventListener("wheel", wheel);
    };
  }, []);

  const hooks = useMemo<SceneHooks>(
    () => ({
      onReady: () => {
        if (wrapper.current) wrapper.current.dataset["sceneReady"] = "1";
        setReady(true);
      },
      onTagger: setTagger,
      onFinish: (seconds) => {
        const text = `${identity.name} chegou ao topo em ${seconds.toFixed(1)} s!`;
        setLines((current) => [...current.slice(-49), { id: crypto.randomUUID(), from: null, name: "", text }]);
        toast.success(`Você chegou em ${seconds.toFixed(1)} s! Aperte R para tentar de novo.`);
        void channelRef.current?.send({
          type: "broadcast",
          event: "chat",
          payload: { id: crypto.randomUUID(), from: null, name: "", text },
        });
      },
      onCheckpoint: () => toast("Progresso salvo!"),
    }),
    [identity.name, channelRef],
  );

  async function sendChat(text: string) {
    let line: ChatLine;
    if (identity.account) {
      const { data, error } = await supabase
        .from("chat_messages")
        .insert({ user_id: identity.id, room, content: text })
        .select("id, content, username")
        .single();
      if (error) {
        toast.error(friendlyError(error.message));
        return;
      }
      line = { id: data.id, from: identity.id, name: data.username, text: data.content };
    } else {
      line = { id: crypto.randomUUID(), from: identity.id, name: identity.name, text };
    }
    addLine(line);
    void channelRef.current?.send({ type: "broadcast", event: "chat", payload: line });
  }

  async function report(line: ChatLine, reason: string) {
    if (!identity.account || !line.from) return;
    const { error } = await supabase.from("reports").insert({
      reporter_id: identity.id,
      reported_user_id: line.from,
      reported_text: line.text,
      reason,
    });
    if (error) toast.error("Não foi possível enviar a denúncia.");
    else {
      toast.success("Denúncia enviada. Obrigado por ajudar!");
      systemLine("Sua denúncia foi enviada para a moderação.");
    }
  }

  const taggerName = tagger === identity.id ? "Você" : roster.find((entry) => entry.id === tagger)?.name;

  return (
    <div ref={wrapper} className="fixed inset-0 touch-none overflow-hidden bg-ink select-none" data-game={game.id}>
      <GameCanvas
        game={game}
        level={level}
        me={me}
        catalog={catalog}
        roster={roster}
        netRef={netRef}
        channelRef={channelRef}
        inputRef={inputRef}
        timerRef={timerRef}
        hooks={hooks}
      />

      {!ready ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-ink-gradient text-ink-foreground">
          <div className="size-12 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="font-display text-xl font-bold">Carregando {game.name}…</p>
        </div>
      ) : null}

      <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-3 select-text">
        <div className="flex items-start justify-between gap-3">
          <div className="pointer-events-auto flex items-center gap-2 rounded-2xl bg-ink/75 py-1.5 pr-4 pl-1.5 text-ink-foreground backdrop-blur-sm">
            <Link
              to="/jogos"
              aria-label="Sair do jogo"
              className="flex size-9 items-center justify-center rounded-xl bg-ink-foreground/15 hover:bg-ink-foreground/25"
            >
              <ArrowLeft className="size-5" aria-hidden="true" />
            </Link>
            <div className="min-w-0 leading-tight">
              <h1 className="truncate font-display text-lg font-extrabold">{game.name}</h1>
              <p className="text-xs text-ink-foreground/75">{roomLabel}</p>
            </div>
            {game.kind === "obby" ? (
              <span ref={timerRef} className="ml-2 rounded-lg bg-primary px-2 py-1 font-display font-bold text-primary-foreground tabular-nums">
                0.0 s
              </span>
            ) : null}
          </div>

          {game.kind === "tag" && taggerName ? (
            <p role="status" className="rounded-2xl bg-destructive px-4 py-2 font-display text-lg font-extrabold text-destructive-foreground">
              {tagger === identity.id ? "Você é o pegador! Corra atrás de alguém!" : `Pegador: ${taggerName}. Fuja!`}
            </p>
          ) : null}

          <aside aria-label="Jogadores" className="pointer-events-auto w-48 rounded-2xl bg-ink/75 p-3 text-ink-foreground backdrop-blur-sm">
            <h2 className="flex items-center gap-1.5 font-display font-bold">
              <Users className="size-4" aria-hidden="true" />
              Jogadores ({Math.max(roster.length, 1)}/{MAX_PLAYERS})
            </h2>
            <ul className="mt-1 text-sm">
              {(roster.length > 0 ? roster : [{ id: identity.id, name: identity.name }]).map((entry) => (
                <li key={entry.id} className="truncate">
                  {entry.name}
                  {entry.id === identity.id ? " (você)" : ""}
                  {entry.id === tagger ? " · pegador" : ""}
                </li>
              ))}
            </ul>
          </aside>
        </div>

        <div className="flex items-end justify-between gap-3">
          <ChatPanel
            lines={lines}
            myId={identity.id}
            disabledReason={identity.muted ? "Você está silenciado pela moderação." : null}
            onSend={sendChat}
            onReport={report}
          />
          <div className="hidden rounded-2xl bg-ink/75 px-4 py-3 text-sm text-ink-foreground backdrop-blur-sm sm:block">
            <p className="font-display font-bold">{game.howTo}</p>
            <p className="mt-1 text-ink-foreground/80">
              WASD ou setas: andar · Espaço: pular · Arraste o mouse: girar a câmera · Enter: chat
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
