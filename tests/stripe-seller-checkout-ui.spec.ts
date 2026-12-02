import { useSignedInNewSeller } from "./helpers/seller-markets";
import { expect, test } from "@playwright/test";

test("checkout session and Stripe.js load in parallel before mounting the form", async ({ page }) => {
  let checkoutRequested = false;
  await page.addInitScript(() => {
    sessionStorage.setItem("trade_et_seller_checkout_request", JSON.stringify({
      planIds: ["plan-global"], marketIds: ["global_market"], destination: "/onboarding/international-b2b?market=global", businessCountryCode: "US",
    }));
  });
  await page.route("**/api/seller-onboarding/checkout", async route => {
    checkoutRequested = true;
    await route.fulfill({ contentType: "application/json", body: JSON.stringify({ clientSecret: "cs_test_secret", publishableKey: "pk_test_browser" }) });
  });
  await page.route("https://js.stripe.com/v3/", async route => {
    await new Promise(resolve => setTimeout(resolve, 750));
    await route.fulfill({
      contentType: "application/javascript",
      body: `window.Stripe = function () { return { initEmbeddedCheckout: async function () { return { mount: function (selector) { document.querySelector(selector).innerHTML = '<div role="form" aria-label="Secure Stripe payment form">Test payment form</div>'; }, destroy: function () {} }; } }; };`,
    });
  });

  await page.goto("/seller-package-checkout", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Pay with card" }).click();
  await expect.poll(() => checkoutRequested).toBe(true);
  await expect(page.getByRole("form", { name: "Secure Stripe payment form" })).toBeVisible();
  await expect(page.getByText("Loading the payment form…")).toHaveCount(0);
});

test("a cancelled card payment can be retried without re-choosing packages", async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("trade_et_seller_checkout_request", JSON.stringify({
      planIds: ["plan-intl"], marketIds: ["international_b2b"], destination: "/onboarding/international-b2b", businessCountryCode: "US",
    }));
    localStorage.setItem("trade_et_seller_package_cart", JSON.stringify([
      { marketId: "international_b2b", planId: "plan-intl", billingPeriod: "monthly", name: "International Starter", price: 49, currency: "USD", termMonths: 1 },
    ]));
  });
  let checkoutRequests = 0;
  await page.route("**/api/seller-onboarding/checkout", async route => {
    checkoutRequests += 1;
    await route.fulfill({ status: 502, contentType: "application/json", body: JSON.stringify({ error: "Card payment could not be started." }) });
  });

  await page.goto("/seller-package-checkout?status=cancelled", { waitUntil: "domcontentloaded" });
  await expect(page.getByText("Payment was cancelled. You have not been charged.")).toBeVisible();
  await expect(page.getByLabel("Packages to pay")).toContainText("International Starter");
  expect(checkoutRequests).toBe(0);

  await page.getByRole("button", { name: "Try again" }).click();
  // Trying again goes back to choosing a payment method; nothing opens by itself.
  expect(checkoutRequests).toBe(0);
  // Keyboard: the desktop WhatsApp help bubble can sit over this button.
  await page.getByRole("button", { name: "Pay with card" }).press("Enter");
  await expect.poll(() => checkoutRequests).toBe(1);
  await expect(page).toHaveURL(/\/seller-package-checkout$/);
});

test("the seller journey can open Chapa with only the stored multi-plan selection", async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("trade_et_seller_checkout_request", JSON.stringify({
      planIds: ["plan-intl", "plan-global"],
      marketIds: ["international_b2b", "global_market"],
      destination: "/onboarding/international-b2b?streams=international_b2b,global_market",
      businessCountryCode: "ET",
    }));
    localStorage.setItem("trade_et_seller_package_cart", JSON.stringify([
      { marketId: "international_b2b", planId: "plan-intl", name: "International", price: 49, currency: "USD" },
      { marketId: "global_market", planId: "plan-global", name: "Global", price: 69, currency: "USD" },
    ]));
  });
  await page.route("**/api/seller-onboarding/checkout", route =>
    route.fulfill({ status: 502, contentType: "application/json", body: JSON.stringify({ error: "Stripe unavailable in test." }) }),
  );
  let chapaBody: Record<string, unknown> | null = null;
  await page.route("**/api/seller-onboarding/chapa", async route => {
    chapaBody = route.request().postDataJSON();
    await route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({ checkoutUrl: "/test-chapa-hosted-checkout", transactionReference: "te-onboard-e2e" }),
    });
  });
  await page.route("**/test-chapa-hosted-checkout", route =>
    route.fulfill({ status: 200, contentType: "text/html", body: "<title>Chapa hosted checkout</title>" }),
  );

  await page.goto("/seller-package-checkout", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Pay with Chapa" }).click();
  await expect.poll(() => chapaBody).toEqual({
    planIds: ["plan-intl", "plan-global"],
    marketIds: ["international_b2b", "global_market"],
    destination: "/onboarding/international-b2b?streams=international_b2b,global_market",
    businessCountryCode: "ET",
  });
  // Chapa opens in this tab and returns through the Return URL after its receipt.
  await expect(page).toHaveURL(/\/test-chapa-hosted-checkout$/);
  // The checkout is remembered so a payer coming back with Back is checked.
  const started = await page.evaluate(() => JSON.parse(sessionStorage.getItem("trade_et_chapa_started") ?? "null"));
  expect(started).toMatchObject({ reference: "te-onboard-e2e", page: "/seller-package-checkout" });
});

test("the seller journey can open feature-flagged ArifPay with the stored selection", async ({ page }) => {
  test.skip(process.env.NEXT_PUBLIC_ARIFPAY_ENABLED !== "true", "ArifPay UI is intentionally disabled for this test run.");
  await page.addInitScript(() => {
    sessionStorage.setItem("trade_et_seller_checkout_request", JSON.stringify({
      planIds: ["plan-local"],
      marketIds: ["local_market"],
      destination: "/onboarding/local-ecommerce",
      businessCountryCode: "ET",
    }));
  });
  let arifpayBody: Record<string, unknown> | null = null;
  await page.route("**/api/seller-onboarding/arifpay", async route => {
    arifpayBody = route.request().postDataJSON();
    await route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({ checkoutUrl: "/test-arifpay-hosted-checkout", nonce: "te-ob-e2e", sessionId: "session-e2e" }),
    });
  });
  await page.route("**/test-arifpay-hosted-checkout", route =>
    route.fulfill({ status: 200, contentType: "text/html", body: "<title>ArifPay hosted checkout</title>" }),
  );

  await page.goto("/seller-package-checkout", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Pay with ArifPay" }).click();
  await expect.poll(() => arifpayBody).toEqual({
    planIds: ["plan-local"],
    marketIds: ["local_market"],
    destination: "/onboarding/local-ecommerce",
    businessCountryCode: "ET",
  });
  await expect(page).toHaveURL(/\/test-arifpay-hosted-checkout$/);
});

test("business location keeps payment methods hidden until the user chooses", async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("trade_et_seller_checkout_request", JSON.stringify({
      planIds: ["plan-global"],
      marketIds: ["global_market"],
      destination: "/onboarding/global",
    }));
  });
  let checkoutBody: Record<string, unknown> | null = null;
  await page.route("**/api/seller-onboarding/checkout", async route => {
    checkoutBody = route.request().postDataJSON();
    await route.fulfill({ status: 502, contentType: "application/json", body: JSON.stringify({ error: "Card test stop." }) });
  });

  await page.goto("/seller-package-checkout", { waitUntil: "domcontentloaded" });
  await expect(page.getByLabel("Business country")).toBeVisible();
  await expect(page.getByRole("button", { name: "Pay with card" })).toHaveCount(0);
  expect(checkoutBody).toBeNull();

  await page.getByLabel("Business country").selectOption("US");
  expect(checkoutBody).toBeNull();
  await expect(page.getByRole("button", { name: "Pay with Chapa" })).toHaveCount(0);
  await page.getByRole("button", { name: "Pay with card" }).click();
  await expect.poll(() => checkoutBody).toMatchObject({ businessCountryCode: "US" });
});

test("a payer back from Chapa with Back is routed through the return check", async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("trade_et_chapa_started", JSON.stringify({
      reference: "te-onboard-back", page: "/seller-package-checkout", startedAt: Date.now(),
    }));
  });
  await page.route("**/api/payments/chapa/return/te-onboard-back", route =>
    route.fulfill({ status: 200, contentType: "text/html", body: "<title>Return check</title>" }),
  );
  await page.goto("/seller-package-checkout", { waitUntil: "domcontentloaded" });
  await expect(page).toHaveURL(/\/api\/payments\/chapa\/return\/te-onboard-back$/);
});

test("Change packages reopens the package step with the chosen packages", async ({ page }) => {
  await useSignedInNewSeller(page);
  await page.route("**/api/new-pkgcontroller**", route => route.fulfill({ json: { packages: [{
    id: "plan-intl", slug: "intl-monthly", name: "International Starter", description: "", marketplaces: ["INTERNATIONAL_B2B"],
    price: 49, currency: "USD", termMonths: 1, termDays: 0, maxListings: 10, services: ["POST_PRODUCTS"], isActive: true,
  }] } }));
  await page.addInitScript(() => {
    sessionStorage.setItem("trade_et_seller_checkout_request", JSON.stringify({
      planIds: ["plan-intl"], marketIds: ["international_b2b"], destination: "/onboarding/international-b2b", businessCountryCode: "ET",
    }));
    localStorage.setItem("trade_et_seller_package_cart", JSON.stringify([
      { marketId: "international_b2b", planId: "plan-intl", billingPeriod: "monthly", name: "International Starter", price: 49, currency: "USD", termMonths: 1 },
    ]));
  });
  await page.goto("/seller-package-checkout?status=cancelled", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Change packages" }).click();
  // The Sell journey, at the package step, not the buyer dashboard.
  await expect(page.getByText("Choose a Plan", { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/seller-package-checkout/);
});
