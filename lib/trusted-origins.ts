/**
 * Origins allowed to call the auth API (better-auth `trustedOrigins`, its
 * CORS/CSRF origin check). Managed without code changes:
 *
 * - built in: the production domains, and local dev servers outside production;
 * - the app's own address: NEXT_BASE_URL, NEXT_PUBLIC_APP_URL, BETTER_AUTH_URL;
 * - TRUSTED_ORIGINS: extra origins separated by commas, spaces or new lines
 *   (for example a test site or another front-end domain).
 *
 * Entries are normalized to `scheme://host[:port]`. Anything that is not a
 * plain origin is ignored with a warning, never trusted: wildcards, paths,
 * non-http(s) schemes, and plain http except for localhost. A typo therefore
 * cannot open sign-in to every site. Computed once at startup.
 */

const PRODUCTION_ORIGINS = ["https://tradethiopia.com", "https://www.tradethiopia.com"];
const LOCAL_DEV_ORIGINS = [3000, 3001].flatMap(port => [
  `http://localhost:${port}`,
  `http://127.0.0.1:${port}`,
  `http://[::1]:${port}`,
]);
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

type Env = Record<string, string | undefined>;

/** `scheme://host[:port]` for a valid entry, otherwise null with the reason. */
export function normalizeOrigin(raw: string): { origin: string } | { error: string } {
  const value = raw.trim();
  if (!value) return { error: "empty" };
  if (value.includes("*")) return { error: "wildcards are not allowed" };
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return { error: "not a URL" };
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return { error: "only http(s) origins" };
  if (url.protocol === "http:" && !LOCAL_HOSTS.has(url.hostname)) return { error: "plain http is only allowed for localhost" };
  if (url.username || url.password) return { error: "credentials are not allowed" };
  if ((url.pathname !== "/" && url.pathname !== "") || url.search || url.hash) return { error: "use the origin only, without a path" };
  return { origin: url.origin };
}

export function resolveTrustedOrigins(env: Env, warn: (message: string) => void = () => undefined): string[] {
  const origins = new Set(PRODUCTION_ORIGINS);
  if (env.NODE_ENV !== "production") LOCAL_DEV_ORIGINS.forEach(origin => origins.add(origin));

  const sources: Array<[string, string | undefined]> = [
    ["NEXT_BASE_URL", env.NEXT_BASE_URL],
    ["NEXT_PUBLIC_APP_URL", env.NEXT_PUBLIC_APP_URL],
    ["BETTER_AUTH_URL", env.BETTER_AUTH_URL],
    ...(env.TRUSTED_ORIGINS ?? "").split(/[\s,]+/).map(entry => ["TRUSTED_ORIGINS", entry] as [string, string]),
  ];
  for (const [name, value] of sources) {
    if (!value?.trim()) continue;
    const result = normalizeOrigin(value);
    if ("origin" in result) origins.add(result.origin);
    else warn(`[auth] Ignoring ${name} entry "${value.trim()}": ${result.error}.`);
  }
  return [...origins];
}

export const trustedOrigins = resolveTrustedOrigins(process.env, message => console.warn(message));
