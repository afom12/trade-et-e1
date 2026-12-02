import Stripe from "stripe";

let client: Stripe | null = null;

/**
 * Resolve the Stripe client lazily.
 *
 * The key is read on first use rather than at module evaluation so a missing
 * `STRIPE_SECRET_KEY` fails the individual request instead of the whole
 * `next build` (page-data collection evaluates every route module, including
 * ones that are never called during the build).
 */
export function getStripe(): Stripe {
  const secretKey = process.env.STRIPE_SECRET_KEY || process.env.STRIPE_TEST_SECRET_KEY;
  if (!secretKey) {
    throw new Error("STRIPE_SECRET_KEY is required for Stripe checkout.");
  }

  client ??= new Stripe(secretKey, {
    apiVersion: "2023-10-16",
    typescript: true,
  });

  return client;
}
