import { expect, test } from "@playwright/test";
import { chooseMarkets, openSellFromBottomBar, useSellerCountry, useSignedInNewSeller } from "./helpers/seller-markets";

test("admin-created Global Market package is visible in seller plan selection", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  let requestedGlobalMarket = false;
  await page.route("**/api/new-pkgcontroller**", async (route) => {
    const url = new URL(route.request().url());
    requestedGlobalMarket = url.searchParams.getAll("marketplace").includes("GLOBAL_MARKET");
    await route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({
        packages: [{
          id: "global-admin-package",
          slug: "global-admin-monthly",
          name: "Global Export Starter",
          description: "Admin-created Global Market package",
          marketplaces: ["GLOBAL_MARKET"],
          price: 99,
          currency: "USD",
          termMonths: 1,
          maxListings: 100,
          services: ["POST_PRODUCTS", "MARKETPLACE_VISIBILITY", "B2B_MATCHMAKING", "PRIORITY_SUPPORT"],
          isActive: true,
        }],
      }),
    });
  });

  // Global Market is offered to sellers based outside Ethiopia.
  await useSellerCountry(page, "KE");
  await useSignedInNewSeller(page);
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await openSellFromBottomBar(page);
  const dialog = page.getByRole("dialog", { name: "Select Market" });
  await expect(dialog.getByRole("button", { name: /^Local Market/ })).toHaveCount(0);
  await chooseMarkets(dialog, ["Global Market"]);
  await dialog.getByRole("button", { name: "Continue", exact: true }).click();

  await expect(dialog.getByText("Choose a Plan", { exact: true })).toBeVisible();
  await expect(dialog.getByText("1 package", { exact: true })).toBeVisible();
  await expect(dialog.getByText("Global Export Starter", { exact: true })).toBeVisible();
  const packageDetails = dialog.getByRole("radio", { name: "Select Global Export Starter package" });
  await expect(packageDetails).toContainText("100 listings");
  await expect(packageDetails).toContainText("Global Market");
  await expect(packageDetails).toContainText("Included services (4)");
  await expect(packageDetails.getByText("Marketplace Visibility", { exact: true })).toBeVisible();
  await expect(packageDetails.getByText("B2B Matchmaking", { exact: true })).toBeVisible();
  await expect(packageDetails.getByText("Priority Support", { exact: true })).toBeVisible();
  expect(requestedGlobalMarket).toBe(true);
});

test("seller can review independently priced marketplace plans", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const plan = (id: string, name: string, marketplace: string, price: number) => ({
    id, slug: id, name, description: "", marketplaces: [marketplace], price, currency: "USD",
    termMonths: 1, maxListings: 20, services: ["POST_PRODUCTS"], isActive: true,
  });
  await page.route("**/api/new-pkgcontroller**", route => route.fulfill({ json: { packages: [
    plan("intl-growth", "International Growth", "INTERNATIONAL_B2B", 79),
    plan("africa-starter", "Africa Starter", "AFRICA_B2B", 49),
  ] } }));
  // A cross-border seller chooses two of their three markets.
  await useSellerCountry(page, "KE");
  await useSignedInNewSeller(page);
  await page.goto("/", { waitUntil: "domcontentloaded" });

  await openSellFromBottomBar(page);
  const dialog = page.getByRole("dialog", { name: "Select Market" });
  await expect(dialog).toBeVisible();

  await chooseMarkets(dialog, ["International B2B", "Africa Regional"]);
  await dialog.getByRole("button", { name: "Continue" }).click();
  await expect(dialog.getByText("Choose a Plan")).toBeVisible();

  // The free trial is preselected on these markets, so choose the paid plans.
  await dialog.getByRole("radio", { name: "Select International Growth package" }).click();
  await dialog.getByRole("radio", { name: "Select Africa Starter package" }).click();
  await dialog.getByRole("button", { name: "Continue" }).click();

  await expect(dialog.getByText("Review Your Order")).toBeVisible();
  await expect(dialog.getByText("International B2B", { exact: true })).toBeVisible();
  await expect(dialog.getByText("Africa Regional", { exact: true })).toBeVisible();
  await expect(dialog.getByText(/USD\s*79/).last()).toBeVisible();
  await expect(dialog.getByText(/USD\s*49/).last()).toBeVisible();
  // Sellers outside Ethiopia pay by card.
  await expect(dialog.getByRole("button", { name: "Proceed to Stripe Payment" })).toBeVisible();
});

test("current marketplace is preselected and can be deselected", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await useSignedInNewSeller(page);
  await page.goto("/marketplace/local/wholesale/products", { waitUntil: "domcontentloaded" });

  await openSellFromBottomBar(page);
  const dialog = page.getByRole("dialog", { name: "Select Market" });
  const localB2B = dialog.getByRole("button", { name: "Local B2B" });

  await expect(localB2B).toHaveAttribute("aria-pressed", "true");
  await localB2B.click();
  await expect(localB2B).toHaveAttribute("aria-pressed", "false");
  await expect(dialog.getByRole("button", { name: "Continue" })).toBeDisabled();
});

test("signed-out visitors are asked to sign in before the Sell journey, then return to it", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/marketplace/b2b/products", { waitUntil: "domcontentloaded" });
  await openSellFromBottomBar(page);
  await expect(page.getByRole("heading", { name: "Sign in to start selling" })).toBeVisible();
  const signIn = page.getByRole("link", { name: "Sign in or create account" });
  const href = await signIn.getAttribute("href");
  const callback = new URL(href ?? "", "http://x").searchParams.get("callbackUrl") ?? "";
  expect(callback).toMatch(/^\/marketplace\/b2b\/products\?sell=1/);
});

test("authenticated Local seller sees the responsive product posting flow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route("**/api/auth/get-session", async (route) => {
    await route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({
        user: { id: "seller-1", name: "Local Seller", email: "seller@example.com" },
        session: { id: "session-1", userId: "seller-1", expiresAt: "2099-01-01T00:00:00.000Z" },
      }),
    });
  });
  await page.goto("/marketplace/local/post", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: "Post a Product" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Choose a Category for Your Ad" })).toBeVisible();
  await expect(page.locator("body")).not.toHaveCSS("overflow-x", "scroll");
});
