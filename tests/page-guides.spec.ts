import { expect, test } from "@playwright/test";

test("shows the buyer guide once and keeps the replay control available", async ({ page }) => {
  const email = `e2e-guide-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
  const hydrationErrors: string[] = [];
  page.on("console", (message) => {
    if (
      message.type() === "error" &&
      message.text().toLowerCase().includes("hydration")
    ) {
      hydrationErrors.push(message.text());
    }
  });

  await page.goto("/sign-in");
  await page.getByText("Sign up", { exact: true }).click();
  await page.locator("#input-first-name").fill("Guide");
  await page.locator("#input-last-name").fill("Tester");
  await page.locator("#input-email").fill(email);
  await page.locator("#input-password").fill("Password123");
  await page.locator("#input-confirm-password").fill("Password123");
  const closeTooltip = page.getByRole("button", { name: "Close tooltip" });
  if (await closeTooltip.isVisible()) await closeTooltip.click();
  await page.locator("#btn-email-submit").click();
  await page.waitForURL(/\/mydashboard(?:\/|$)/, { timeout: 30_000 });

  await page.goto("/mydashboard/buyer");
  await expect(page.getByRole("dialog", { name: /Find what you need/i })).toBeVisible();
  await page.getByRole("button", { name: "Skip guide" }).click();

  await page.reload();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Show dashboard guide" })).toBeVisible();

  await page.getByRole("button", { name: "Show dashboard guide" }).click();
  await expect(page.getByRole("dialog", { name: /Find what you need/i })).toBeVisible();
  expect(hydrationErrors).toEqual([]);
});

test("on phones the guide opens from the account menu instead of a floating button", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const email = `e2e-guide-m-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;

  await page.goto("/sign-in");
  await page.getByText("Sign up", { exact: true }).click();
  await page.locator("#input-first-name").fill("Guide");
  await page.locator("#input-last-name").fill("Mobile");
  await page.locator("#input-email").fill(email);
  await page.locator("#input-password").fill("Password123");
  await page.locator("#input-confirm-password").fill("Password123");
  const closeTooltip = page.getByRole("button", { name: "Close tooltip" });
  if (await closeTooltip.isVisible()) await closeTooltip.click();
  await page.locator("#btn-email-submit").click();
  await page.waitForURL(/\/mydashboard(?:\/|$)/, { timeout: 30_000 });

  await page.goto("/mydashboard/buyer");
  await expect(page.getByRole("dialog", { name: /Find what you need/i })).toBeVisible();
  await page.getByRole("button", { name: "Skip guide" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // No floating help button covering the page on a phone.
  await expect(page.getByRole("button", { name: "Show dashboard guide" })).toBeHidden();

  await page.getByRole("button", { name: "Open user profile menu" }).click();
  await page.getByRole("menuitem", { name: "Show Page Guide" }).click();
  await expect(page.getByRole("dialog", { name: /Find what you need/i })).toBeVisible();
});
