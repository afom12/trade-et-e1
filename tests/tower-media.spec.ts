import { test, expect } from "@playwright/test";

test("Tower media works on desktop and mobile", async ({ page }) => {
  test.setTimeout(180000);
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/investment", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "TradeEthiopia Tower", exact: true })).toBeVisible();
    const hero = page.getByAltText("Architectural proposal for TradeEthiopia Tower at dusk");
    await expect.poll(() => hero.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    expect(await hero.evaluate(image => (image as HTMLImageElement).currentSrc)).toContain("/media/tower/optimized/");
    await expect(page.locator("video")).toHaveAttribute("preload", "none");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    // The button is on screen before its click handler is attached, so retry until it expands.
    const galleryImages = page.locator("#gallery button[aria-label^='View']");
    await expect(async () => {
      if ((await galleryImages.count()) < 12) await page.getByRole("button", { name: "Explore all 12 images" }).click();
      await expect(galleryImages).toHaveCount(12, { timeout: 3_000 });
    }).toPass({ timeout: 60_000 });
    await page.getByRole("button", { name: "View A landmark in the city", exact: true }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByRole("dialog").getByRole("heading")).toHaveText("An inviting arrival");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).not.toBeVisible();
  }
});
