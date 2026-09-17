import { test, expect } from "@playwright/test";

test("SmartLeadModal is centered on mobile viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/marketplace/b2b/products", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1000);

  // Click Get Quote button
  const getQuoteBtn = page.getByRole("button", { name: /Get Quote/i }).first();
  await expect(getQuoteBtn).toBeVisible();
  await getQuoteBtn.click();

  // Dialog heading should appear
  const heading = page.getByRole("heading", { name: /What Item or Service/i });
  await expect(heading).toBeVisible({ timeout: 15000 });

  // Dialog content container
  const dialog = page.locator("[data-slot='alert-dialog-content']");
  await expect(dialog).toBeVisible();

  // Check bounding box
  const box = await dialog.boundingBox();
  console.log("Dialog bounding box:", box);

  expect(box).not.toBeNull();
  if (box) {
    console.log(`Viewport width: 390. Dialog width: ${box.width}, left: ${box.x}`);
    // Should be centered: margin on left should be approximately margin on right
    const leftMargin = box.x;
    const rightMargin = 390 - (box.x + box.width);
    console.log(`leftMargin: ${leftMargin}, rightMargin: ${rightMargin}`);
    expect(Math.abs(leftMargin - rightMargin)).toBeLessThan(15);
    expect(box.x).toBeGreaterThan(5);
    expect(box.x).toBeLessThan(50);
  }
});
