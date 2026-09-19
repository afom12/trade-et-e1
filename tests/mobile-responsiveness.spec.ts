import { expect, test } from "@playwright/test";

const publicRoutes = [
  "/",
  "/sign-in",
  "/terms",
  "/commercial-policy",
  "/privacy",
  "/marketplace/local/products",
  "/marketplace/b2b/products",
  "/global/products",
] as const;

for (const viewport of [
  { name: "small phone", width: 320, height: 568 },
  { name: "modern phone", width: 390, height: 844 },
]) {
  test.describe(viewport.name, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    for (const route of publicRoutes) {
      test(`${route} does not create page-level horizontal overflow`, async ({ page }) => {
        await page.goto(route, { waitUntil: "domcontentloaded" });

        await expect
          .poll(() =>
            page.evaluate(() => ({
              clientWidth: document.documentElement.clientWidth,
              scrollWidth: document.documentElement.scrollWidth,
            })),
          )
          .toEqual({ clientWidth: viewport.width, scrollWidth: viewport.width });
      });
    }
  });
}

test("mobile bottom navigation stays above the device safe area", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  const navigation = page.getByRole("navigation", { name: "Mobile navigation" });
  await expect(navigation).toBeVisible();
  await expect(navigation).toHaveCSS("position", "fixed");
});

test("terms page sidebar does not stick over agreement content on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await page.goto("/terms");

  const sidebar = page.getByTestId("terms-sidebar");
  await expect(sidebar).toHaveCSS("position", "static");

  await page.locator("#acceptance").scrollIntoViewIfNeeded();
  const overlapsAcceptance = await page.evaluate(() => {
    const helpDesk = document.querySelector('[data-testid="terms-sidebar"] > div:last-child')?.getBoundingClientRect();
    const acceptance = document.querySelector("#acceptance")?.getBoundingClientRect();
    if (!helpDesk || !acceptance) return true;
    return helpDesk.bottom > acceptance.top && helpDesk.top < acceptance.bottom;
  });
  expect(overlapsAcceptance).toBe(false);
});

test("commercial-policy page sidebar does not stick over policy content on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await page.goto("/commercial-policy");

  const sidebar = page.getByTestId("commercial-policy-sidebar");
  await expect(sidebar).toHaveCSS("position", "static");

  await page.locator("#quotations").scrollIntoViewIfNeeded();
  const overlapsContent = await page.evaluate(() => {
    const helpDesk = document.querySelector('[data-testid="commercial-policy-sidebar"] > div:last-child')?.getBoundingClientRect();
    const section = document.querySelector("#quotations")?.getBoundingClientRect();
    if (!helpDesk || !section) return true;
    return helpDesk.bottom > section.top && helpDesk.top < section.bottom;
  });
  expect(overlapsContent).toBe(false);
});

test("privacy page sidebar does not stick over privacy content on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await page.goto("/privacy");

  const sidebar = page.getByTestId("privacy-sidebar");
  await expect(sidebar).toHaveCSS("position", "static");

  await page.locator("#retention").scrollIntoViewIfNeeded();
  const overlapsContent = await page.evaluate(() => {
    const helpDesk = document.querySelector('[data-testid="privacy-sidebar"] > div:last-child')?.getBoundingClientRect();
    const section = document.querySelector("#retention")?.getBoundingClientRect();
    if (!helpDesk || !section) return true;
    return helpDesk.bottom > section.top && helpDesk.top < section.bottom;
  });
  expect(overlapsContent).toBe(false);
});

test("local catalog exposes one contextual mobile search", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await page.goto("/marketplace/local/products");

  await expect(page.getByTestId("local-marketplace-summary")).toBeHidden();
  await expect(page.getByLabel("Search local marketplace listings")).toBeVisible();
  await expect(page.getByRole("button", { name: /Open listing filters/ })).toBeVisible();

  await page.getByLabel("Search local marketplace listings").fill("Toyota");
  await page.getByLabel("Search local marketplace listings").press("Enter");
  await expect(page).toHaveURL(/q=Toyota/);
  await page.waitForLoadState("domcontentloaded");
  await page.waitForTimeout(500);

  await page.getByRole("button", { name: /Open listing filters/ }).click();
  await expect(page.getByText("Smart Filters", { exact: true }).last()).toBeVisible();

  const drawer = page.getByTestId("mobile-filter-drawer");
  const categoryRail = drawer.getByTestId("mobile-category-rail");
  await expect(categoryRail).toBeVisible();
  await expect.poll(() => categoryRail.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);

  await drawer.getByRole("button", { name: "Vehicles & Cars", exact: true }).click();
  await expect(drawer.getByTestId("mobile-subcategory-rail")).toBeVisible();
  await expect(drawer.getByRole("region", { name: "Active filters" })).toContainText("Vehicles & Cars");
  await expect(drawer.getByText("Price range", { exact: true })).toBeVisible();
  await expect(drawer.getByText("Condition", { exact: true })).toBeVisible();
  await expect(drawer.getByText("Location", { exact: true })).toBeVisible();
});

test("local catalog mobile toolbar uses one compact row", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await page.goto("/marketplace/local/products");

  const toolbar = page.getByTestId("local-catalog-toolbar");
  await expect(toolbar).toBeVisible();
  await expect(toolbar.getByText(/Showing .* listings/)).toHaveCount(0);

  const sort = page.getByLabel("Sort local marketplace listings");
  const grid = page.getByRole("button", { name: "Show listings as a grid" });
  const [sortBox, gridBox] = await Promise.all([sort.boundingBox(), grid.boundingBox()]);
  expect(sortBox).not.toBeNull();
  expect(gridBox).not.toBeNull();
  const sortCenter = sortBox!.y + sortBox!.height / 2;
  const gridCenter = gridBox!.y + gridBox!.height / 2;
  expect(Math.abs(sortCenter - gridCenter)).toBeLessThan(2);
});

test("local ecommerce mobile catalog hides the Local B2B discovery card", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/marketplace/local/products");

  await expect(page.getByTestId("local-b2b-discovery-banner")).toBeHidden();
  await expect(page.getByRole("button", { name: /Open listing filters/ })).toBeVisible();
});
