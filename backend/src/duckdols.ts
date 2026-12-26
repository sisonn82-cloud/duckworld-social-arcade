export const DUCKDOLS_PACKS = {
  starter: 100n,
  plus: 500n,
  mega: 1200n,
  ultra: 3000n,
} as const;

export type DuckDolsPackCode = keyof typeof DUCKDOLS_PACKS;

export function getDuckDolsPackAmount(code: unknown): bigint | null {
  if (typeof code !== "string" || !Object.hasOwn(DUCKDOLS_PACKS, code)) return null;
  return DUCKDOLS_PACKS[code as DuckDolsPackCode];
}
