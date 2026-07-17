import { expect, test } from "@playwright/test";

test.describe("Local marketplace", () => {
  test("renders the reference landing-page sections and product imagery", async ({ page }) => {
    await page.goto("/marketplace/local");

    await expect(
      page.getByRole("heading", { name: /Discover\. Buy Local\.\s*Grow Ethiopia\./i })
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Shop Products" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Shop by Category" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Featured Products" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Made in Ethiopia Brands" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Why Buy Local?" })).toBeVisible();
    await expect(page.getByAltText("Wooden Coffee Table Modern Design")).toBeVisible();
    await expect(page.getByAltText("Ethiopia in national flag colors")).toBeVisible();
  });
});
