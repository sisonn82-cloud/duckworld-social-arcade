export type DuckDolsEnvironment = {
  NODE_ENV?: string;
  DUCKDOLS_SANDBOX?: string;
};

/** Sandbox is available only when explicitly enabled outside production. */
export function isDuckDolsSandboxEnabled(env: DuckDolsEnvironment): boolean {
  return typeof env.NODE_ENV === "string" && env.NODE_ENV.length > 0 &&
    env.NODE_ENV !== "production" && env.DUCKDOLS_SANDBOX === "true";
}
