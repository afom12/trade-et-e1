import { expect, test } from "@playwright/test";

test.describe("Service Packages and Smart Lead Capture Flow", () => {
  test("renders service packages page and displays tier options", async ({ page }) => {
    await page.goto("/packages");

    await expect(
      page.getByRole("heading", { name: /Choose Your Service Package Before Ordering/i })
    ).toBeVisible();

    await expect(page.getByText("Starter Lead Package")).toBeVisible();
    await expect(page.getByText("Silver B2B Trader Package")).toBeVisible();
    await expect(page.getByText("Gold Global Enterprise Package")).toBeVisible();
    await expect(page.getByRole("button", { name: /Contact Sales Sourcing Desk/i })).toBeVisible();
  });

  test("opens smart lead modal and allows submitting buyer request", async ({ page }) => {
    await page.goto("/packages");

    // Click the button that opens the lead capture modal
    await page.getByRole("button", { name: /Contact Sales Sourcing Desk/i }).click();

    // Verify modal header is visible
    await expect(
      page.getByRole("heading", { name: /What Item or Service Do You Need\?/i })
    ).toBeVisible();

    // Fill form
    await page.getByLabel(/Full Name/i).fill("Tadesse Bekele");
    await page.getByLabel(/Phone Number/i).fill("+251911223344");
    await page.getByLabel(/Item \/ Product Wanted/i).fill("100 Industrial Water Pumps");
    await page.getByLabel(/Desired Quantity /i).fill("100 Units");

    // Submit form
    await page.getByRole("button", { name: "Submit Request" }).click();

    // Expect success message
    await expect(page.getByText(/Request Received!/i)).toBeVisible({ timeout: 10000 });
  });
});
