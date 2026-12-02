import { createHmac, timingSafeEqual } from "node:crypto";
import Stripe from "stripe";

export const SELLER_TEST_CHECKOUT_COOKIE = "seller_test_checkout_grant";

export type SellerTestCheckoutGrant = {
  userId: string;
  destination: string;
  sessionId: string;
  expiresAt: number;
};

export function isSellerTestCheckoutEnabled() {
  return process.env.NODE_ENV !== "production";
}

export function getSellerTestStripe() {
  if (!isSellerTestCheckoutEnabled()) throw new Error("Stripe test checkout is disabled.");
  const key = process.env.STRIPE_TEST_SECRET_KEY || process.env.STRIPE_SECRET_KEY;
  if (!key?.startsWith("sk_test_")) {
    throw new Error("STRIPE_TEST_SECRET_KEY must be a Stripe test-mode secret key.");
  }
  return new Stripe(key, { apiVersion: "2023-10-16", typescript: true });
}

function signingSecret() {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) throw new Error("BETTER_AUTH_SECRET is required to sign checkout grants.");
  return secret;
}

export function createSellerTestCheckoutGrant(grant: SellerTestCheckoutGrant) {
  const payload = Buffer.from(JSON.stringify(grant)).toString("base64url");
  const signature = createHmac("sha256", signingSecret()).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function verifySellerTestCheckoutGrant(token: string | undefined) {
  if (!token) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = createHmac("sha256", signingSecret()).update(payload).digest();
  const received = Buffer.from(signature, "base64url");
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) return null;
  try {
    const grant = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as SellerTestCheckoutGrant;
    return grant.expiresAt > Date.now() ? grant : null;
  } catch {
    return null;
  }
}
