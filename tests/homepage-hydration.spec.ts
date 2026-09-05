import { expect, test } from "@playwright/test";

test("homepage seller CTA hydrates without changing its initial markup", async ({ page }) => {
  const hydrationErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" && /hydration failed|server rendered text didn't match/i.test(message.text())) {
      hydrationErrors.push(message.text());
    }
  });

  await page.goto("/");
  await expect(page.getByRole("link", { name: /Join to Sell|Seller Dashboard/ }).first()).toBeVisible();
  await page.waitForTimeout(500);

  expect(hydrationErrors).toEqual([]);
});
