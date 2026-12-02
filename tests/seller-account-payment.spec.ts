import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { expect, test } from "@playwright/test";
import prisma from "@/lib/prisma";

test.beforeAll(() => { execFileSync(process.execPath, ["scripts/validate-test-database.mjs"]); });

test("no seller account without a payment or a free package, even calling the API directly", async ({ playwright }) => {
  test.setTimeout(120_000);
  const suffix = randomUUID();
  const user = await playwright.request.newContext({ baseURL: "http://127.0.0.1:3001", extraHTTPHeaders: { Origin: "http://127.0.0.1:3001" } });
  try {
    const email = `account-pay-${suffix}@example.com`;
    expect((await user.post("/api/auth/sign-up/email", { data: { email, name: "Pay First", password: "PayFirst123!" } })).ok()).toBeTruthy();
    const seller = await prisma.user.findUniqueOrThrow({ where: { email } });

    const [paidPlan, freePlan] = await Promise.all([
      prisma.newPkgPlan.create({ data: {
        slug: `pay-first-${suffix}`, name: "Pay first plan", description: "Server payment check",
        marketplaces: ["LOCAL_B2B"], services: ["POST_PRODUCTS"], price: 1500, currency: "ETB", termMonths: 1, maxListings: 5,
      } }),
      prisma.newPkgPlan.create({ data: {
        slug: `free-start-${suffix}`, name: "Free start plan", description: "Server payment check",
        marketplaces: ["LOCAL_SHOP"], services: ["POST_PRODUCTS"], price: 0, currency: "ETB", termMonths: 1, maxListings: 1,
      } }),
    ]);
    const details = (cartPlanIds: string[]) => ({
      legalName: `Pay First ${suffix}`, displayName: "Pay First", tinNumber: `TIN-${suffix}`, countryCode: "ET", region: "Addis Ababa", city: "Addis Ababa",
      addressLine1: "Bole Road", phone: "+251911000000", email, submitForVerification: false, applyTrustBadge: false,
      businessTrack: "local_ecommerce", onboardingMode: "local", selectedMarkets: ["local_b2b"], cartPlanIds,
    });

    for (const cart of [[], [paidPlan.id]]) {
      const refused = await user.post("/api/onboarding/company", { data: details(cart) });
      expect(refused.status()).toBe(402);
      expect((await refused.json()).code).toBe("PAYMENT_REQUIRED");
    }
    expect(await prisma.companyMember.count({ where: { userId: seller.id } })).toBe(0);

    // A free package is the purchase: the account is created and the package filed for activation.
    const created = await user.post("/api/onboarding/company", { data: details([freePlan.id]) });
    expect(created.status()).toBe(201);
    const { companyId } = await created.json();
    expect(await prisma.newPkgSubscription.count({ where: { companyId, planId: freePlan.id } })).toBe(1);
  } finally {
    await user.dispose();
  }
});
