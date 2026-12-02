/**
 * Test/live mode guard. Chapa test keys accept test cards and phone numbers
 * that move no money, so a test key or a test-mode payment must never grant
 * access in production.
 */

export type ChapaMode = "test" | "live";

export class ChapaConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ChapaConfigurationError";
  }
}

/** Chapa test secret keys are prefixed CHASECK_TEST; live keys are CHASECK-. */
export function chapaKeyMode(secretKey: string): ChapaMode {
  return /^CHASECK_TEST/i.test(secretKey.trim()) ? "test" : "live";
}

/**
 * Production must only take live payments. Vercel production deployments are
 * detected automatically; any other host can opt in with CHAPA_REQUIRE_LIVE=true.
 */
export function chapaLiveModeRequired(env: Record<string, string | undefined> = process.env): boolean {
  if (env.CHAPA_REQUIRE_LIVE?.trim().toLowerCase() === "true") return true;
  if (env.CHAPA_REQUIRE_LIVE?.trim().toLowerCase() === "false") return false;
  return env.VERCEL_ENV === "production";
}

/** Throws when the configured key cannot be used in this environment. */
export function assertChapaKeyAllowed(secretKey: string, env: Record<string, string | undefined> = process.env) {
  if (chapaLiveModeRequired(env) && chapaKeyMode(secretKey) === "test") {
    throw new ChapaConfigurationError(
      "CHAPA_SECRET_KEY is a test key, but this environment requires live Chapa payments.",
    );
  }
}

/**
 * Mode a verified payment must report. Live-only environments always expect
 * "live"; elsewhere the payment must match the configured key.
 */
export function expectedChapaMode(secretKey: string, env: Record<string, string | undefined> = process.env): ChapaMode {
  return chapaLiveModeRequired(env) ? "live" : chapaKeyMode(secretKey);
}
