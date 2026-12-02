import { ArifpayConfigurationError, assertArifpayKeyAllowed, expectedArifpayMode, type ArifpayMode } from "./mode";

export const DEFAULT_ARIFPAY_SANDBOX_URL = "https://gateway.arifpay.org";
export const ARIFPAY_REQUEST_TIMEOUT_MS = 15_000;
export const ARIFPAY_DEFAULT_EXPIRE_HOURS = 24;

export type ArifpayConfig = {
  apiKey: string;
  apiUrl: string;
  expireHours: number;
  mode: ArifpayMode;
};

export function getArifpayConfig(env: Record<string, string | undefined> = process.env): ArifpayConfig {
  if (env.ARIFPAY_ENABLED?.trim().toLowerCase() !== "true") {
    throw new ArifpayConfigurationError("ArifPay checkout is disabled.");
  }
  const apiKey = env.ARIFPAY_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("ARIFPAY_API_KEY is required for ArifPay payments.");
  }
  assertArifpayKeyAllowed(apiKey, env);

  const mode = expectedArifpayMode(apiKey, env);
  const configuredUrl = env.ARIFPAY_API_URL?.trim();
  if (mode === "live" && !configuredUrl) {
    throw new ArifpayConfigurationError("ARIFPAY_API_URL is required in live mode; use the merchant-specific production URL issued by ArifPay.");
  }
  const apiUrl = (configuredUrl || DEFAULT_ARIFPAY_SANDBOX_URL).replace(/\/$/, "");

  const expireHoursRaw = Number(env.ARIFPAY_EXPIRE_HOURS);
  const expireHours = Number.isFinite(expireHoursRaw) && expireHoursRaw > 0 ? expireHoursRaw : ARIFPAY_DEFAULT_EXPIRE_HOURS;

  return {
    apiKey,
    apiUrl,
    expireHours,
    mode,
  };
}
