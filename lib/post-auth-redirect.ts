const DEFAULT_POST_AUTH_REDIRECT = "/mydashboard";
const AUTH_ENTRY_PATHS = ["/sign-in", "/admin/login"];

/**
 * Only allow same-origin application paths after authentication.
 * External/protocol-relative values fall back to the server-side dashboard resolver.
 */
export function resolvePostAuthRedirect(callbackUrl: unknown): string {
  if (
    typeof callbackUrl !== "string" ||
    callbackUrl === "/" ||
    !callbackUrl.startsWith("/") ||
    callbackUrl.startsWith("//") ||
    AUTH_ENTRY_PATHS.some(
      (path) => callbackUrl === path || callbackUrl.startsWith(`${path}?`)
    )
  ) {
    return DEFAULT_POST_AUTH_REDIRECT;
  }

  return callbackUrl;
}
