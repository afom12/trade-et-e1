import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { createSellerTestCheckoutGrant, SELLER_TEST_CHECKOUT_COOKIE } from "@/lib/stripe-test-checkout";

async function signUpAndGrant(page: Page, context: BrowserContext, destination: string) {
  const email = `e2e-onboard-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
  await page.goto("/sign-in");
  // A click before the page hydrates is lost; retry until the sign-up form shows.
  await expect(async () => {
    await page.getByText("Sign up", { exact: true }).click();
    await expect(page.locator("#input-first-name")).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 30_000 });
  await page.locator("#input-first-name").fill("Onboard");
  await page.locator("#input-last-name").fill("Tester");
  await page.locator("#input-email").fill(email);
  await page.locator("#input-password").fill("Password123");
  await page.locator("#input-confirm-password").fill("Password123");
  if (!(await page.locator("#terms").isChecked())) await page.locator("#terms").check();
  await page.getByRole("button", { name: "Create account", exact: true }).click();
  // New accounts land on the buyer dashboard; there is no role step.
  await page.waitForURL(/\/mydashboard\/buyer$/);
  const session = await (await page.request.get("/api/auth/get-session")).json();
  const token = createSellerTestCheckoutGrant({
    userId: session.user.id,
    destination,
    sessionId: `cs_test_onboarding_${Date.now()}`,
    expiresAt: Date.now() + 60 * 60 * 1000,
  });
  await context.addCookies([{ name: SELLER_TEST_CHECKOUT_COOKIE, value: token, url: new URL(page.url()).origin, httpOnly: true, sameSite: "Lax" }]);
}

/** A free package needs no payment, so business details open straight away. */
async function chooseFreePackage(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem("trade_et_seller_package_cart", JSON.stringify([
      { marketId: "local_market", planId: "plan-free", billingPeriod: "monthly", name: "Free Starter", price: 0, currency: "ETB", termMonths: 1 },
    ]));
  });
}

test("business details stay closed until the package is paid", async ({ page, context }) => {
  const destination = "/onboarding/local-ecommerce";
  await signUpAndGrant(page, context, destination);
  await page.goto(destination);
  await expect(page.getByRole("heading", { name: "Pay for your package first" })).toBeVisible();
  await expect(page.getByLabel("Legal Name *")).toHaveCount(0);
});

test("local selections open the 3-step company form", async ({ page, context }) => {
  const destination = "/onboarding/local-ecommerce?streams=local_market,local_b2b";
  await signUpAndGrant(page, context, destination);
  await chooseFreePackage(page);
  await page.goto(destination);
  await expect(page.getByRole("heading", { name: "Local seller setup" })).toBeVisible();
  await expect(page.getByLabel("Selected marketplaces")).toContainText("Local Market");
  await expect(page.getByLabel("Selected marketplaces")).toContainText("Local B2B");
  for (const step of ["Company Identity", "Location & Contact", "Verification"]) {
    await expect(page.getByRole("button", { name: step })).toBeVisible();
  }
  await expect(page.getByText("Step 1 of 3")).toBeVisible();
});

test("global selections use the Global title", async ({ page, context }) => {
  const destination = "/onboarding/international-b2b?streams=africa_regional,international_b2b,global_market";
  await signUpAndGrant(page, context, destination);
  await chooseFreePackage(page);
  await page.goto(destination);
  await expect(page.getByRole("heading", { name: "Global seller setup" })).toBeVisible();
});

test("step validation blocks an empty Company Identity step", async ({ page, context }) => {
  const destination = "/onboarding/local-ecommerce";
  await signUpAndGrant(page, context, destination);
  await chooseFreePackage(page);
  await page.goto(destination);
  await page.getByRole("button", { name: "Continue" }).click();
  // Next.js also renders an (empty) route announcer with role="alert".
  await expect(page.getByRole("alert").filter({ hasText: "Legal company name is required." })).toBeVisible();
});

test("a paid package is confirmed on the form and Create Company opens the seller dashboard", async ({ page, context }) => {
  const destination = "/onboarding/international-b2b";
  await signUpAndGrant(page, context, destination);
  let submitted: Record<string, unknown> | null = null;
  await page.route("**/api/seller-onboarding/checkout?session_id=*", route =>
    route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({
        sessionId: "cs_test_paidSession123456",
        claimed: false,
        amountTotal: 49,
        currency: "USD",
        packages: [{ id: "plan-intl", name: "International Starter" }],
      }),
    }),
  );
  await page.route("**/api/onboarding/company", async route => {
    submitted = route.request().postDataJSON();
    await route.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify({ companyId: "company-1" }) });
  });

  await page.goto(`${destination}?checkout_session=cs_test_paidSession123456`);
  await expect(page.getByText(/Payment received/)).toBeVisible();
  await expect(page).not.toHaveURL(/checkout_session=/);

  await page.getByLabel("Legal Name *").fill("Acme Trading PLC");
  await page.getByLabel("Display Name *").fill("Acme Trading");
  await page.getByLabel("TIN Number *").fill("0012345678");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Region *").fill("Addis Ababa");
  await page.getByLabel("City *").fill("Addis Ababa");
  await page.getByLabel("Address Line 1 *").fill("Bole Road");
  await page.getByLabel("Phone *").fill("+251911000000");
  await page.getByLabel("Email *").fill("sales@acme.example");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByText("Submit for verification now", { exact: true }).click();
  await page.getByRole("button", { name: "Create Company" }).click();

  // The company is mocked, so only the navigation commit is asserted.
  await page.waitForURL(/\/mydashboard\/seller\?tab=international/, { waitUntil: "commit" });
  expect(submitted).toMatchObject({ checkoutSessionId: "cs_test_paidSession123456", region: "Addis Ababa", addressLine1: "Bole Road" });
});
