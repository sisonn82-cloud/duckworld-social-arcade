export const SLOTS = ["hair", "hat", "face", "shirt", "pants"] as const;
export type SlotName = (typeof SLOTS)[number];
export const TINTABLE_SLOTS = ["hair", "hat", "shirt", "pants"] as const;
export const BODY_PARTS = ["head", "torso", "arms", "legs"] as const;
export type BodyPart = (typeof BODY_PARTS)[number];

export type AvatarConfig = {
  body: { head: string; torso: string; arms: string; legs: string };
  slots: {
    hair: string | null;
    hat: string | null;
    face: string | null;
    shirt: string | null;
    pants: string | null;
  };
  tints: { hair: string | null; hat: string | null; shirt: string | null; pants: string | null };
};

export type ShopItem = {
  id: string;
  category: SlotName;
  name: string;
  price: number;
  style: string;
  color: string;
  sort: number;
};

export type Catalog = ReadonlyMap<string, ShopItem>;

export const DEFAULT_AVATAR: AvatarConfig = {
  body: { head: "#f5cd2f", torso: "#c4281b", arms: "#c4281b", legs: "#0d69ab" },
  slots: { hair: "hair-classic", hat: null, face: "face-smile", shirt: null, pants: null },
  tints: { hair: null, hat: null, shirt: null, pants: null },
};

const HEX = /^#[0-9a-fA-F]{6}$/;

function record(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value));
}

function color(value: unknown, fallback: string): string {
  return typeof value === "string" && HEX.test(value) ? value.toLowerCase() : fallback;
}

function tint(value: unknown): string | null {
  return typeof value === "string" && HEX.test(value) ? value.toLowerCase() : null;
}

function slot(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 && value.length < 60 ? value : null;
}

/** Reads an avatar from stored or received JSON, falling back to defaults field by field. */
export function parseAvatar(value: unknown): AvatarConfig {
  const root = record(value);
  const body = record(root["body"]);
  const slots = record(root["slots"]);
  const tints = record(root["tints"]);
  const hasSlots = Object.keys(slots).length > 0;
  return {
    body: {
      head: color(body["head"], DEFAULT_AVATAR.body.head),
      torso: color(body["torso"], DEFAULT_AVATAR.body.torso),
      arms: color(body["arms"], DEFAULT_AVATAR.body.arms),
      legs: color(body["legs"], DEFAULT_AVATAR.body.legs),
    },
    slots: hasSlots
      ? {
          hair: slot(slots["hair"]),
          hat: slot(slots["hat"]),
          face: slot(slots["face"]),
          shirt: slot(slots["shirt"]),
          pants: slot(slots["pants"]),
        }
      : { ...DEFAULT_AVATAR.slots },
    tints: {
      hair: tint(tints["hair"]),
      hat: tint(tints["hat"]),
      shirt: tint(tints["shirt"]),
      pants: tint(tints["pants"]),
    },
  };
}

export const SLOT_LABELS: Record<SlotName, string> = {
  hair: "Cabelo",
  hat: "Chapéu",
  face: "Rosto",
  shirt: "Camiseta",
  pants: "Calça",
};

export const BODY_LABELS: Record<BodyPart, string> = {
  head: "Cabeça e mãos",
  torso: "Tronco",
  arms: "Braços",
  legs: "Pernas",
};

export const PALETTE = [
  "#f5cd2f", "#f2b98f", "#c68642", "#8d5524", "#ffffff", "#c9ccd1", "#1b1b1f", "#c4281b",
  "#f2701b", "#f6c21c", "#15c21a", "#0f7a3a", "#19b6c9", "#0d69ab", "#5a3fd6", "#e0218a",
];

/** A fixed copy of a few shop items, for the public pages that show sample avatars. */
export const SHOWCASE_ITEMS: readonly ShopItem[] = [
  { id: "hair-classic", category: "hair", name: "Cabelinho Clássico", price: 0, style: "short", color: "#4a2c17", sort: 1 },
  { id: "hair-spiky", category: "hair", name: "Espetado", price: 40, style: "spiky", color: "#f2c200", sort: 2 },
  { id: "hair-long", category: "hair", name: "Cabelo Longo", price: 60, style: "long", color: "#2b1b12", sort: 3 },
  { id: "hat-cap", category: "hat", name: "Boné Duck", price: 0, style: "cap", color: "#15c21a", sort: 1 },
  { id: "hat-crown", category: "hat", name: "Coroa", price: 300, style: "crown", color: "#f6c21c", sort: 5 },
  { id: "face-smile", category: "face", name: "Sorriso", price: 0, style: "smile", color: "#1b1b1f", sort: 1 },
  { id: "face-happy", category: "face", name: "Felizão", price: 20, style: "happy", color: "#1b1b1f", sort: 2 },
  { id: "face-cool", category: "face", name: "Óculos Escuros", price: 60, style: "cool", color: "#1b1b1f", sort: 6 },
  { id: "shirt-duck", category: "shirt", name: "Camiseta Duck", price: 50, style: "duck", color: "#15c21a", sort: 3 },
  { id: "shirt-star", category: "shirt", name: "Camiseta Estrela", price: 60, style: "star", color: "#1b1b1f", sort: 4 },
  { id: "pants-jeans", category: "pants", name: "Calça Jeans", price: 0, style: "plain", color: "#2f5fa8", sort: 1 },
  { id: "pants-black", category: "pants", name: "Calça Preta", price: 30, style: "plain", color: "#1b1b1f", sort: 2 },
];

export const SHOWCASE_CATALOG: Catalog = new Map(SHOWCASE_ITEMS.map((item) => [item.id, item]));

export const SHOWCASE_AVATARS: readonly AvatarConfig[] = [
  DEFAULT_AVATAR,
  {
    body: { head: "#f2b98f", torso: "#c4281b", arms: "#f2b98f", legs: "#0d69ab" },
    slots: { hair: "hair-spiky", hat: null, face: "face-cool", shirt: "shirt-duck", pants: "pants-black" },
    tints: { hair: null, hat: null, shirt: null, pants: null },
  },
  {
    body: { head: "#8d5524", torso: "#c4281b", arms: "#8d5524", legs: "#0d69ab" },
    slots: { hair: "hair-long", hat: "hat-crown", face: "face-happy", shirt: "shirt-star", pants: "pants-jeans" },
    tints: { hair: null, hat: null, shirt: "#5a3fd6", pants: null },
  },
  {
    body: { head: "#f5cd2f", torso: "#f2701b", arms: "#f5cd2f", legs: "#15c21a" },
    slots: { hair: null, hat: "hat-cap", face: "face-smile", shirt: null, pants: null },
    tints: { hair: null, hat: null, shirt: null, pants: null },
  },
];
