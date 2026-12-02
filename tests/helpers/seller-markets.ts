import type { Locator, Page } from "@playwright/test";

/**
 * Marketplace buttons in the "Select Market" dialog. Which ones are offered
 * depends on the seller's country (lib/seller-country-markets.ts): Ethiopian
 * sellers get every market; others get only the cross-border markets.
 */
const MARKET_TITLES = ["Local Market", "Local B2B", "International B2B", "Africa Regional", "Global Market"] as const;
export type MarketTitle = (typeof MARKET_TITLES)[number];

/** Sets the seller's country before the page loads (the journey reads it from storage). */
export async function useSellerCountry(page: Page, countryCode: string) {
  await page.addInitScript(code => {
    try {
      window.localStorage.setItem("trade_et_seller_country", code);
    } catch {
      // storage unavailable
    }
  }, countryCode);
}

/**
 * Browser-only signed-in user with no seller company. The Sell journey asks
 * signed-out visitors to sign in first, so journey tests start signed in.
 * Mocked responses only: nothing is written to the database.
 */
export async function useSignedInNewSeller(page: Page) {
  const now = new Date().toISOString();
  const expires = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  await page.route("**/api/auth/get-session**", route => route.fulfill({
    json: {
      session: { id: "e2e-session", userId: "e2e-new-seller", token: "e2e", expiresAt: expires, createdAt: now, updatedAt: now },
      user: { id: "e2e-new-seller", name: "New Seller", email: "new-seller@example.com", emailVerified: true, role: "user", createdAt: now, updatedAt: now },
    },
  }));
  await page.route("**/api/user/seller-status", route => route.fulfill({
    json: { authenticated: true, isSeller: false, isBuyer: true, hasCompany: false, onboardingResumePath: null },
  }));
  await page.route("**/api/packages/me", route => route.fulfill({ json: { subscriptions: [] } }));
}

/**
 * Taps Sell in the mobile bottom bar once it is interactive. Before hydration
 * the tab is a plain link, so an early tap navigates instead of opening.
 */
export async function openSellFromBottomBar(page: Page) {
  const bar = page.locator('nav[aria-label="Mobile navigation"][data-hydrated="true"]');
  await bar.waitFor();
  await bar.getByLabel("Sell on TradeEthiopia").click();
}

/** Leaves exactly `wanted` selected, whatever the dialog preselected. */
export async function chooseMarkets(dialog: Locator, wanted: MarketTitle[]) {
  // Wait until the dialog shows its market buttons; checking earlier finds none.
  await dialog.locator("button[aria-pressed]").first().waitFor();
  for (const title of MARKET_TITLES) {
    const button = dialog.getByRole("button", { name: new RegExp(`^${title}`) });
    if ((await button.count()) === 0) continue;
    const pressed = (await button.first().getAttribute("aria-pressed")) === "true";
    if (pressed !== wanted.includes(title)) await button.first().click();
  }
}
