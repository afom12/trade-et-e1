import { expect, test } from "@playwright/test";

const routesToTest = [
  "/",
  "/marketplace/b2b",
  "/marketplace/local",
  "/marketplace/local/products",
  "/marketplace/africa",
];

for (const route of routesToTest) {
  test(`route ${route} hydrates cleanly without mismatch errors`, async ({ page }) => {
    const hydrationErrors: string[] = [];
    page.on("console", (message) => {
      if (
        message.type() === "error" &&
        /hydration failed|server rendered|didn't match|regenerated on the client/i.test(message.text())
      ) {
        hydrationErrors.push(message.text());
      }
    });

    await page.goto(route, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1000);

    expect(hydrationErrors).toEqual([]);
  });
}

test("mobile bottom tab bar and categories sheet hydrate and open without errors", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const hydrationErrors: string[] = [];
  page.on("console", (message) => {
    if (
      message.type() === "error" &&
      /hydration failed|server rendered|didn't match|regenerated on the client/i.test(message.text())
    ) {
      hydrationErrors.push(message.text());
    }
  });

  await page.goto("/marketplace/b2b", { waitUntil: "domcontentloaded" });

  // Bottom tab bar should be visible and fully hydrated
  const bottomNav = page.getByRole("navigation", { name: "Mobile navigation" });
  await expect(bottomNav).toBeVisible();
  await expect(bottomNav).toHaveAttribute("data-hydrated", "true", { timeout: 10000 });

  const categoriesTab = bottomNav.getByRole("button", { name: /Browse categories/i });
  await expect(categoriesTab).toBeVisible();

  // Click categories tab to open sheet
  await categoriesTab.click();
  await expect(page.getByRole("dialog", { name: "Browse categories" })).toBeVisible({ timeout: 10000 });

  // Close sheet
  await page.getByRole("button", { name: "Close categories" }).click();
  await expect(page.getByRole("dialog", { name: "Browse categories" })).not.toBeVisible();

  expect(hydrationErrors).toEqual([]);
});

