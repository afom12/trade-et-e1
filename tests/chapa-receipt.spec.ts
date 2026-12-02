import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { expect, test } from "@playwright/test";
import prisma from "@/lib/prisma";

test.beforeAll(() => { execFileSync(process.execPath, ["scripts/validate-test-database.mjs"]); });

test("after Chapa: a receipt and the right next step; a cancelled payment goes back to payment", async ({ page }) => {
  test.setTimeout(120_000);
  const suffix = randomUUID();
  const email = `receipt-${suffix}@example.com`;
  expect((await page.request.post("/api/auth/sign-up/email", {
    data: { email, name: "Receipt Tester", password: "Receipt123!" },
    headers: { Origin: "http://127.0.0.1:3001" },
  })).ok()).toBeTruthy();
  const user = await prisma.user.findUniqueOrThrow({ where: { email } });

  const snapshot = [{
    id: "plan-local", name: "Local Shop Starter", marketplaces: ["LOCAL_SHOP"], price: "1", currency: "ETB",
    termMonths: 0, termDays: 7, maxListings: 5, services: ["POST_PRODUCTS"],
  }];
  const intent = (status: "SUCCEEDED" | "CANCELLED", reference: string) => prisma.chapaPaymentIntent.create({ data: {
    transactionReference: reference, status, purpose: "SELLER_ONBOARDING", userId: user.id,
    newPkgPlanIds: ["plan-local"], onboardingDestination: "/onboarding/local-ecommerce", onboardingPlanSnapshot: snapshot,
    amount: 1, currency: "ETB", returnPath: "/onboarding/local-ecommerce", checkoutUrl: "https://checkout.chapa.co/test",
    ...(status === "SUCCEEDED" ? { paidAt: new Date(), providerReference: `AP${suffix.slice(0, 8)}` } : {}),
  } });
  const paidRef = `te-onboard-paid-${suffix}`;
  const cancelledRef = `te-onboard-cancel-${suffix}`;
  await intent("SUCCEEDED", paidRef);
  await intent("CANCELLED", cancelledRef);

  // Paid: a clean receipt and one button to business details.
  await page.goto(`/payment/success?ref=${paidRef}`);
  await expect(page.getByRole("heading", { name: "Payment successful" })).toBeVisible();
  await expect(page.getByText("Local Shop Starter")).toBeVisible();
  await expect(page.getByText(paidRef)).toBeVisible();
  const next = page.getByRole("link", { name: /Add your business details/ });
  await expect(next).toHaveAttribute("href", new RegExp(`chapa_tx_ref=${paidRef}`));

  // The fixed Return URL from the Chapa dashboard, with Chapa's reference added.
  await page.goto(`/api/payments/chapa/return?trx_ref=${paidRef}&status=success`);
  await expect(page).toHaveURL(new RegExp(`/payment/success\\?ref=${paidRef}$`));

  // Cancelled: back to the payment step with the selection kept, never a receipt.
  await page.goto(`/payment/success?ref=${cancelledRef}`);
  // The return check asks Chapa first; without a live key that can take a while to fail.
  await expect(page).toHaveURL(/\/seller-package-checkout\?status=cancelled$/, { timeout: 45_000 });
});
