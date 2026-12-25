/** Marker the Duck Player desktop client adds to its user agent. */
export const CLIENT_UA_MARKER = "DuckClient";

const PREVIEW_SUFFIXES = [".lovable.app", ".gpt-eng.com", ".gptengineer.run"];
const STATIC_PREVIEW = /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/;
const LIVE_PREVIEW = /^live--[0-9a-f-]{36}(?:-thr[_-][a-z0-9]+)?$/;
const DEV_PROJECT = /^project--[0-9a-f-]{36}-dev$/;

/** True on the editor previews and local development, false on the published site. */
export function isPreviewHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (host === "localhost" || host === "127.0.0.1") return true;
  if (host.endsWith(".lovableproject.com") || host.endsWith(".lovableproject-dev.com")) return true;
  const suffix = PREVIEW_SUFFIXES.find((s) => host.endsWith(s));
  if (!suffix) return false;
  const labels = host.slice(0, -suffix.length).split(".");
  const first = labels[0] ?? "";
  if (labels.length === 1) return STATIC_PREVIEW.test(first) || DEV_PROJECT.test(first);
  if (labels.length === 2) return STATIC_PREVIEW.test(first) || LIVE_PREVIEW.test(first);
  return false;
}

export function isDuckClient(userAgent: string): boolean {
  return userAgent.includes(CLIENT_UA_MARKER);
}

/**
 * Games run inside the Duck Player client. Previews also run them, so the owner can test
 * before publishing. This selects behaviour only; it never authorises anyone.
 */
export function canPlayHere(hostname: string, userAgent: string): boolean {
  return isDuckClient(userAgent) || isPreviewHost(hostname);
}
