import { expect, test } from "@playwright/test";

test.describe("slide bar standardization & active page exclusion", () => {
  test.describe("desktop slide bar", () => {
    test.use({ viewport: { width: 1280, height: 800 } });

    test("home page shows all 6 marketplaces and green categories button", async ({ page }) => {
      await page.goto("/", { waitUntil: "domcontentloaded" });

      // Categories button is visible
      const categoriesBtn = page.getByRole("button", { name: "Categories" }).first();
      await expect(categoriesBtn).toBeVisible();

      // All 6 marketplace slide bar links should be visible
      const slideBar = page.locator("nav.fixed, nav").locator(".overflow-x-auto");
      await expect(page.getByRole("link", { name: "Local Market" }).first()).toBeVisible();
      await expect(page.getByRole("link", { name: "Local B2B" }).first()).toBeVisible();
      await expect(page.getByRole("link", { name: "African Market" }).first()).toBeVisible();
      await expect(page.getByRole("link", { name: "Global Market" }).first()).toBeVisible();
      await expect(page.getByRole("link", { name: "International B2B" }).first()).toBeVisible();
      await expect(page.getByRole("link", { name: "Consultancy" }).first()).toBeVisible();
    });

    test("local retail page excludes Local Market from slide bar but shows Local B2B", async ({ page }) => {
      await page.goto("/marketplace/local/products", { waitUntil: "domcontentloaded" });

      // In the slide bar, Local Market should NOT be present
      const slideLinks = page.locator(".relative.hidden.border-t.border-gray-100.lg\\:block").getByRole("link");
      const linkTexts = await slideLinks.allInnerTexts();
      const cleanTexts = linkTexts.map((t) => t.trim());

      expect(cleanTexts).not.toContain("Local Market");
      expect(cleanTexts).toContain("Local B2B");
      expect(cleanTexts).toContain("African Market");
      expect(cleanTexts).toContain("Global Market");
      expect(cleanTexts).toContain("International B2B");
      expect(cleanTexts).toContain("Consultancy");
    });

    test("local wholesale page excludes Local B2B from slide bar but shows Local Market", async ({ page }) => {
      await page.goto("/marketplace/local/wholesale/products", { waitUntil: "domcontentloaded" });

      const slideLinks = page.locator(".relative.hidden.border-t.border-gray-100.lg\\:block").getByRole("link");
      const linkTexts = await slideLinks.allInnerTexts();
      const cleanTexts = linkTexts.map((t) => t.trim());

      expect(cleanTexts).not.toContain("Local B2B");
      expect(cleanTexts).toContain("Local Market");
      expect(cleanTexts).toContain("African Market");
      expect(cleanTexts).toContain("Global Market");
      expect(cleanTexts).toContain("International B2B");
      expect(cleanTexts).toContain("Consultancy");
    });

    test("african market page excludes African Market from slide bar", async ({ page }) => {
      await page.goto("/marketplace/africa/products", { waitUntil: "domcontentloaded" });

      const slideLinks = page.locator(".relative.hidden.border-t.border-gray-100.lg\\:block").getByRole("link");
      const linkTexts = await slideLinks.allInnerTexts();
      const cleanTexts = linkTexts.map((t) => t.trim());

      expect(cleanTexts).not.toContain("African Market");
      expect(cleanTexts).toContain("Local Market");
      expect(cleanTexts).toContain("Local B2B");
      expect(cleanTexts).toContain("Global Market");
      expect(cleanTexts).toContain("International B2B");
      expect(cleanTexts).toContain("Consultancy");
    });

    test("global market page excludes Global Market from slide bar", async ({ page }) => {
      await page.goto("/global/products", { waitUntil: "domcontentloaded" });

      const slideLinks = page.locator(".relative.hidden.border-t.border-gray-100.lg\\:block").getByRole("link");
      const linkTexts = await slideLinks.allInnerTexts();
      const cleanTexts = linkTexts.map((t) => t.trim());

      expect(cleanTexts).not.toContain("Global Market");
      expect(cleanTexts).toContain("Local Market");
      expect(cleanTexts).toContain("Local B2B");
      expect(cleanTexts).toContain("African Market");
      expect(cleanTexts).toContain("International B2B");
      expect(cleanTexts).toContain("Consultancy");
    });

    test("international b2b page excludes International B2B from slide bar", async ({ page }) => {
      await page.goto("/marketplace/b2b/products", { waitUntil: "domcontentloaded" });

      const slideLinks = page.locator(".relative.hidden.border-t.border-gray-100.lg\\:block").getByRole("link");
      const linkTexts = await slideLinks.allInnerTexts();
      const cleanTexts = linkTexts.map((t) => t.trim());

      expect(cleanTexts).not.toContain("International B2B");
      expect(cleanTexts).toContain("Local Market");
      expect(cleanTexts).toContain("Local B2B");
      expect(cleanTexts).toContain("African Market");
      expect(cleanTexts).toContain("Global Market");
      expect(cleanTexts).toContain("Consultancy");
    });

    test("consultancy page excludes Consultancy from slide bar", async ({ page }) => {
      await page.goto("/consultancy", { waitUntil: "domcontentloaded" });

      const slideLinks = page.locator(".relative.hidden.border-t.border-gray-100.lg\\:block").getByRole("link");
      const linkTexts = await slideLinks.allInnerTexts();
      const cleanTexts = linkTexts.map((t) => t.trim());

      expect(cleanTexts).not.toContain("Consultancy");
      expect(cleanTexts).toContain("Local Market");
      expect(cleanTexts).toContain("Local B2B");
      expect(cleanTexts).toContain("African Market");
      expect(cleanTexts).toContain("Global Market");
      expect(cleanTexts).toContain("International B2B");
    });
  });

  test.describe("mobile drawer slide bar", () => {
    test.use({ viewport: { width: 390, height: 844 } });

    test("mobile drawer on local retail page excludes Local Market", async ({ page }) => {
      await page.goto("/marketplace/local/products", { waitUntil: "domcontentloaded" });

      const menuBtn = page.getByRole("button", { name: /Open navigation menu|menu/i }).first();
      await menuBtn.click();

      const drawer = page.locator("aside").first();
      await expect(drawer).toBeVisible();

      // Marketplaces section in drawer should NOT contain Local Market
      const drawerLinks = drawer.getByRole("link");
      const linkTexts = await drawerLinks.allInnerTexts();
      const cleanTexts = linkTexts.map((t) => t.trim());

      expect(cleanTexts).not.toContain("Local Market");
      expect(cleanTexts).toContain("Local B2B");
      expect(cleanTexts).toContain("African Market");
      expect(cleanTexts).toContain("Global Market");
      expect(cleanTexts).toContain("International B2B");
      expect(cleanTexts).toContain("Consultancy");
    });

    test("mobile drawer on local wholesale page excludes Local B2B", async ({ page }) => {
      await page.goto("/marketplace/local/wholesale/products", { waitUntil: "domcontentloaded" });

      const menuBtn = page.getByRole("button", { name: /Open navigation menu|menu/i }).first();
      await menuBtn.click();

      const drawer = page.locator("aside").first();
      await expect(drawer).toBeVisible();

      const drawerLinks = drawer.getByRole("link");
      const linkTexts = await drawerLinks.allInnerTexts();
      const cleanTexts = linkTexts.map((t) => t.trim());

      expect(cleanTexts).not.toContain("Local B2B");
      expect(cleanTexts).toContain("Local Market");
      expect(cleanTexts).toContain("African Market");
      expect(cleanTexts).toContain("Global Market");
      expect(cleanTexts).toContain("International B2B");
      expect(cleanTexts).toContain("Consultancy");
    });

    test("mobile drawer removes Seller section for unauthenticated guest on /global/products", async ({ page }) => {
      await page.goto("/global/products", { waitUntil: "domcontentloaded" });

      const menuBtn = page.getByRole("button", { name: /Open navigation menu|menu/i }).first();
      await menuBtn.click();

      const drawer = page.locator("aside").first();
      await expect(drawer).toBeVisible();

      // Ensure the seller section is NOT in the drawer for non-buyers / guests
      const sellerSection = drawer.locator('[data-testid="nav-drawer-seller-section"]');
      await expect(sellerSection).toHaveCount(0);

      // Verify "Sell on TradeEthiopia" button is not present
      await expect(drawer.getByRole("button", { name: "Sell on TradeEthiopia" })).toHaveCount(0);
    });

    test("mobile drawer removes Seller section for unauthenticated guest on home", async ({ page }) => {
      await page.goto("/", { waitUntil: "domcontentloaded" });

      const menuBtn = page.getByRole("button", { name: /Open navigation menu|menu/i }).first();
      await menuBtn.click();

      const drawer = page.locator("aside").first();
      await expect(drawer).toBeVisible();

      const sellerSection = drawer.locator('[data-testid="nav-drawer-seller-section"]');
      await expect(sellerSection).toHaveCount(0);
      await expect(drawer.getByRole("button", { name: "Sell on TradeEthiopia" })).toHaveCount(0);
    });
  });
});
