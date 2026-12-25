import type { AvatarConfig } from "@/lib/avatar";

/** One player's position packet, sent a few times a second. */
export type NetState = {
  id: string;
  x: number;
  y: number;
  z: number;
  ry: number;
  mv: number;
  air: boolean;
  /** Pega-pega only: who this player believes is the tagger, and since when. */
  it: string | null;
  itAt: number;
};

export type RosterEntry = { id: string; name: string; avatar: AvatarConfig };

export type ChatLine = { id: string; from: string | null; name: string; text: string };

export type TagEvent = { from: string; target: string; at: number };

/** Live, per-frame network data kept outside React. */
export type NetStore = {
  states: Map<string, NetState>;
  roster: Map<string, RosterEntry>;
  tagger: { id: string | null; at: number };
};

export function createNetStore(): NetStore {
  return { states: new Map(), roster: new Map(), tagger: { id: null, at: 0 } };
}

function rec(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value));
}

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const str = (v: unknown) => (typeof v === "string" ? v : "");

/** Packets come from other players' browsers, so every field is checked. */
export function readNetState(payload: unknown): NetState | null {
  const p = rec(payload);
  const id = str(p["id"]);
  if (!id) return null;
  const it = p["it"];
  return {
    id,
    x: num(p["x"]),
    y: num(p["y"]),
    z: num(p["z"]),
    ry: num(p["ry"]),
    mv: Math.min(Math.max(num(p["mv"]), 0), 1),
    air: p["air"] === true,
    it: typeof it === "string" ? it : null,
    itAt: num(p["itAt"]),
  };
}

export function readChatLine(payload: unknown): ChatLine | null {
  const p = rec(payload);
  const id = str(p["id"]);
  const text = str(p["text"]).slice(0, 200);
  if (!id || !text) return null;
  const from = p["from"];
  return { id, from: typeof from === "string" ? from : null, name: str(p["name"]).slice(0, 24), text };
}

export function readTagEvent(payload: unknown): TagEvent | null {
  const p = rec(payload);
  const from = str(p["from"]);
  const target = str(p["target"]);
  if (!from || !target) return null;
  return { from, target, at: num(p["at"]) };
}

export function readPresence(value: unknown): { name: string; avatar: unknown } {
  const p = rec(value);
  return { name: str(p["name"]).slice(0, 24) || "jogador", avatar: p["avatar"] };
}
