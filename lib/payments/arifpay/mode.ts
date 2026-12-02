/**
 * Test/live mode guard for ArifPay.
 * In sandbox/test mode ArifPay accepts test transactions that move no real money,
 * so a test key or sandbox-mode payment must never grant access in production.
 */

export type ArifpayMode = "test" | "live";

export class ArifpayConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ArifpayConfigurationError";
  }
}

/** ArifPay test API keys typically contain "test" or start with "test_" / "sandbox_". */
export function arifpayKeyMode(apiKey: string): ArifpayMode {
  const normalized = apiKey.trim().toLowerCase();
  return /test|sandbox/i.test(normalized) ? "test" : "live";
}

/**
 * Production must only take live payments. Vercel production deployments are
 * detected automatically; any other host can opt in with ARIFPAY_REQUIRE_LIVE=true.
 */
export function arifpayLiveModeRequired(env: Record<string, string | undefined> = process.env): boolean {
  if (env.ARIFPAY_REQUIRE_LIVE?.trim().toLowerCase() === "true") return true;
  if (env.ARIFPAY_REQUIRE_LIVE?.trim().toLowerCase() === "false") return false;
  return env.VERCEL_ENV === "production";
}

/** Throws when the configured key cannot be used in this environment. */
export function assertArifpayKeyAllowed(apiKey: string, env: Record<string, string | undefined> = process.env): void {
  if (arifpayLiveModeRequired(env) && arifpayKeyMode(apiKey) === "test") {
    throw new ArifpayConfigurationError(
      "ARIFPAY_API_KEY is a test key, but this environment requires live ArifPay payments.",
    );
  }
}

/**
 * Mode a verified payment must report. Live-only environments always expect
 * "live"; elsewhere the payment must match the configured key.
 */
export function expectedArifpayMode(apiKey: string, env: Record<string, string | undefined> = process.env): ArifpayMode {
  return arifpayLiveModeRequired(env) ? "live" : arifpayKeyMode(apiKey);
}
