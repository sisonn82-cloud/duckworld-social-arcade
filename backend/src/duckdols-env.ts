export type DuckDolsEnvironment = {
  NODE_ENV?: string;
  DUCKDOLS_SANDBOX?: string;
};

/** Sandbox is available only when explicitly enabled outside production. */
export function isDuckDolsSandboxEnabled(env: DuckDolsEnvironment): boolean {
  return env.NODE_ENV !== "production" && env.DUCKDOLS_SANDBOX === "true";
}
