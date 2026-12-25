import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import { parseAvatar, SLOTS, type AvatarConfig, type ShopItem } from "@/lib/avatar";

export type Sanction = { kind: "mute" | "ban"; reason: string; expiresAt: string | null };

export type Me = {
  userId: string;
  email: string | null;
  username: string;
  onboarded: boolean;
  avatar: AvatarConfig;
  balance: number;
  isStaff: boolean;
  isAdmin: boolean;
  ban: Sanction | null;
  mute: Sanction | null;
};

async function fetchMe(): Promise<Me | null> {
  const { data: sessionData } = await supabase.auth.getSession();
  const user = sessionData.session?.user;
  if (!user) return null;
  const nowIso = new Date().toISOString();
  const [profile, wallet, roles, sanctions] = await Promise.all([
    supabase.from("profiles").select("username, onboarded, avatar").eq("id", user.id).maybeSingle(),
    supabase.from("wallets").select("balance").eq("user_id", user.id).maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", user.id),
    supabase
      .from("sanctions")
      .select("kind, reason, expires_at")
      .eq("user_id", user.id)
      .or(`expires_at.is.null,expires_at.gt.${nowIso}`),
  ]);
  if (profile.error) throw new Error(profile.error.message);
  const roleNames = (roles.data ?? []).map((r) => r.role);
  const active = (sanctions.data ?? []).map(
    (s): Sanction => ({
      kind: s.kind === "ban" ? "ban" : "mute",
      reason: s.reason,
      expiresAt: s.expires_at,
    }),
  );
  return {
    userId: user.id,
    email: user.email ?? null,
    username: profile.data?.username ?? "jogador",
    onboarded: profile.data?.onboarded ?? false,
    avatar: parseAvatar(profile.data?.avatar),
    balance: wallet.data?.balance ?? 0,
    isStaff: roleNames.includes("admin") || roleNames.includes("moderator"),
    isAdmin: roleNames.includes("admin"),
    ban: active.find((s) => s.kind === "ban") ?? null,
    mute: active.find((s) => s.kind === "mute") ?? null,
  };
}

export const meQuery = queryOptions({ queryKey: ["me"], queryFn: fetchMe, staleTime: 30_000 });

function isSlot(value: string): value is ShopItem["category"] {
  return SLOTS.some((s) => s === value);
}

async function fetchItems(): Promise<ShopItem[]> {
  const { data, error } = await supabase
    .from("items")
    .select("id, category, name, price, style, color, sort")
    .order("sort");
  if (error) throw new Error(error.message);
  return data.flatMap((row) => (isSlot(row.category) ? [{ ...row, category: row.category }] : []));
}

export const itemsQuery = queryOptions({
  queryKey: ["items"],
  queryFn: fetchItems,
  staleTime: 5 * 60_000,
});

async function fetchInventory(): Promise<string[]> {
  const { data: sessionData } = await supabase.auth.getSession();
  const user = sessionData.session?.user;
  if (!user) return [];
  const { data, error } = await supabase.from("inventory").select("item_id").eq("user_id", user.id);
  if (error) throw new Error(error.message);
  return data.map((row) => row.item_id);
}

export const inventoryQuery = queryOptions({ queryKey: ["inventory"], queryFn: fetchInventory });

export function toCatalog(items: readonly ShopItem[]): Map<string, ShopItem> {
  return new Map(items.map((item) => [item.id, item]));
}

/** Friendly Portuguese text for errors raised by the database rules. */
export function friendlyError(message: string): string {
  const table: Array<[string, string]> = [
    ["too_young", "A idade mínima para jogar no Duck é 5 anos."],
    ["Idade minima", "A idade mínima para jogar no Duck é 5 anos."],
    ["username_taken", "Esse nome de usuário já está em uso."],
    ["invalid_username", "Use de 3 a 20 letras, números ou _ no nome de usuário."],
    ["invalid_birth_date", "Data de nascimento inválida."],
    ["insufficient_duckdol", "Você não tem duckdol suficiente."],
    ["already_owned", "Você já tem esse item."],
    ["item_not_owned", "Compre os itens que está experimentando antes de salvar."],
    ["chat_blocked", "Você está silenciado e não pode enviar mensagens agora."],
    ["invalid_message", "A mensagem precisa ter de 1 a 200 caracteres."],
    ["Invalid login credentials", "E-mail ou senha incorretos."],
    ["Email not confirmed", "Confirme seu e-mail antes de entrar."],
    ["User already registered", "Já existe uma conta com esse e-mail."],
    ["Password should be", "A senha precisa ter pelo menos 6 caracteres."],
  ];
  const hit = table.find(([key]) => message.includes(key));
  return hit ? hit[1] : "Algo deu errado. Tente de novo.";
}
